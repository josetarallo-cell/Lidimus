import type Stripe from 'stripe'
import { eq } from 'drizzle-orm'
import { useDb } from '../../lib/db'
import { useStripe } from '../../lib/stripe'
import {
  getOrgOwnerContact,
  sendPaymentFailedEmail,
  sendSubscriptionCanceledEmail,
  sendSubscriptionRenewedEmail,
  sendSubscriptionStartedEmail,
} from '../../lib/subscriptionEmails'
import { fatosDoBeneficio, planoIncluiMatricula } from '../../lib/beneficioDoCadastro'
import { beneficioDepoisDePagarTxt } from '../../../shared/beneficioDoCadastro'
import { plans, subscriptions, creditTransactions } from '@lidimus/db'
import { marcarFundador } from '../../lib/vagasFundador'

// Sincroniza assinaturas e credita compras a partir dos eventos do Stripe.
// Autenticação: assinatura nativa do Stripe (constructEvent) — nunca aceitar
// o corpo sem validar, o endpoint é público.

type SubStatus = 'trialing' | 'active' | 'past_due' | 'canceled'

function mapStatus(s: Stripe.Subscription.Status): SubStatus {
  if (s === 'trialing') return 'trialing'
  if (s === 'active') return 'active'
  if (s === 'past_due' || s === 'unpaid' || s === 'incomplete') return 'past_due'
  return 'canceled'
}

// current_period_end saiu da subscription e foi para os items em versões novas
// da API — ler dos dois lugares.
function periodEnd(sub: Stripe.Subscription): Date | null {
  const raw =
    (sub as unknown as { current_period_end?: number }).current_period_end ??
    sub.items?.data?.[0]?.current_period_end
  return typeof raw === 'number' ? new Date(raw * 1000) : null
}

// invoice.subscription (API antiga) vs. invoice.parent.subscription_details (basil)
function invoiceSubscriptionId(inv: Stripe.Invoice): string | null {
  const legacy = (inv as unknown as { subscription?: string | { id: string } }).subscription
  if (typeof legacy === 'string') return legacy
  if (legacy?.id) return legacy.id
  const parent = (inv as unknown as {
    parent?: { subscription_details?: { subscription?: string | { id: string } } }
  }).parent?.subscription_details?.subscription
  if (typeof parent === 'string') return parent
  return parent?.id ?? null
}

// A fatura saiu com desconto? Só quem pagou com o cupom vira Membro Fundador:
// a metadata diz que a pessoa veio pelo botão, a fatura diz se o Stripe deu o
// desconto de fato (o cupom pode ter acabado entre abrir o checkout e pagar).
function faturaComDesconto(inv: Stripe.Invoice): boolean {
  const i = inv as unknown as {
    discounts?: unknown[]
    total_discount_amounts?: { amount: number }[] | null
  }
  return (i.total_discount_amounts ?? []).some((d) => d.amount > 0) || (i.discounts?.length ?? 0) > 0
}

function invoiceSubscriptionMetadata(inv: Stripe.Invoice): Record<string, string> {
  const legacy = (inv as unknown as { subscription_details?: { metadata?: Record<string, string> } })
    .subscription_details?.metadata
  const parent = (inv as unknown as {
    parent?: { subscription_details?: { metadata?: Record<string, string> } }
  }).parent?.subscription_details?.metadata
  return legacy ?? parent ?? {}
}

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig()
  const stripe = useStripe()

  const signature = getHeader(event, 'stripe-signature')
  const rawBody = await readRawBody(event)
  if (!signature || !rawBody) throw createError({ statusCode: 400 })

  let stripeEvent: Stripe.Event
  try {
    stripeEvent = stripe.webhooks.constructEvent(rawBody, signature, config.stripeWebhookSecret)
  } catch {
    throw createError({ statusCode: 401, statusMessage: 'Invalid signature' })
  }

  const db = useDb()

  // ── Assinatura criada via checkout ─────────────────────────────────────────
  if (stripeEvent.type === 'checkout.session.completed') {
    const session = stripeEvent.data.object
    if (session.mode !== 'subscription') return { received: true }

    const orgId = session.metadata?.orgId
    const planId = session.metadata?.planId
    const providerSubscriptionId =
      typeof session.subscription === 'string' ? session.subscription : session.subscription?.id
    const providerCustomerId =
      typeof session.customer === 'string' ? session.customer : session.customer?.id

    if (!orgId || !planId || !providerSubscriptionId) return { received: true }

    const [existing] = await db
      .select({ id: subscriptions.id })
      .from(subscriptions)
      .where(eq(subscriptions.providerSubscriptionId, providerSubscriptionId))
      .limit(1)

    if (!existing) {
      // Até 19/12/2026 nascia sempre 'active'. Com Pix o checkout pode fechar
      // antes de o pagamento cair (payment_status 'unpaid', assinatura
      // 'incomplete'), e o customer.subscription.updated que a ativaria pode
      // chegar ANTES deste evento, quando ainda não há linha para atualizar.
      // Por isso o status vem da própria assinatura no Stripe, lida agora.
      let status: SubStatus = session.payment_status === 'unpaid' ? 'past_due' : 'active'
      let currentPeriodEnd: Date | null = null
      try {
        const stripeSub = await stripe.subscriptions.retrieve(providerSubscriptionId)
        status = mapStatus(stripeSub.status)
        currentPeriodEnd = periodEnd(stripeSub)
      } catch (err) {
        console.error('stripe-webhook: não foi possível ler a assinatura no checkout', err)
      }
      await db.insert(subscriptions).values({
        orgId,
        planId,
        status,
        providerCustomerId,
        providerSubscriptionId,
        ...(currentPeriodEnd ? { currentPeriodEnd } : {}),
      })
    }
    return { received: true }
  }

  // ── Status/renovação sincronizados pelo próprio Stripe ─────────────────────
  if (
    stripeEvent.type === 'customer.subscription.updated' ||
    stripeEvent.type === 'customer.subscription.deleted'
  ) {
    const sub = stripeEvent.data.object
    const newStatus = mapStatus(sub.status)

    const [local] = await db
      .select({
        orgId: subscriptions.orgId,
        status: subscriptions.status,
        planId: subscriptions.planId,
      })
      .from(subscriptions)
      .where(eq(subscriptions.providerSubscriptionId, sub.id))
      .limit(1)

    // Troca de plano feita fora do app (ex.: Customer Portal) muda o preço no
    // Stripe sem passar pelo change-plan — reconcilia o planId local pelo preço
    // do item, senão a próxima renovação creditaria a quantidade errada.
    let reconciledPlanId: string | undefined
    const price = sub.items?.data?.[0]?.price
    if (local && stripeEvent.type === 'customer.subscription.updated' && price?.unit_amount != null) {
      const allPlans = await db.select().from(plans)
      const matches = allPlans.filter((p) =>
        price.recurring?.interval === 'year'
          ? p.annualPriceCents === price.unit_amount
          : p.monthlyPriceCents === price.unit_amount,
      )
      if (matches.length === 1 && matches[0].id !== local.planId) {
        reconciledPlanId = matches[0].id
      }
    }

    await db
      .update(subscriptions)
      .set({
        status: newStatus,
        currentPeriodEnd: periodEnd(sub),
        ...(reconciledPlanId ? { planId: reconciledPlanId } : {}),
      })
      .where(eq(subscriptions.providerSubscriptionId, sub.id))

    // Notifica só na transição (o status local ainda era o antigo) — reenvio
    // do mesmo webhook não dispara e-mail duplicado
    if (local && local.status !== newStatus) {
      const owner = await getOrgOwnerContact(db, local.orgId)
      if (owner) {
        if (newStatus === 'past_due') await sendPaymentFailedEmail(owner.email, owner.name)
        if (newStatus === 'canceled') await sendSubscriptionCanceledEmail(owner.email, owner.name)
      }
    }
    return { received: true }
  }

  // ── Pagamento confirmado → credita o ciclo ──────────────────────────────────
  if (stripeEvent.type === 'invoice.paid') {
    const invoice = stripeEvent.data.object

    // Só faturas de assinatura nova ou renovação creditam o ciclo. A fatura
    // proporcional de troca de plano (subscription_update) é tratada pelo
    // endpoint de migração, que credita apenas a DIFERENÇA — creditar aqui
    // permitiria upgrade no fim do ciclo pagando centavos por um ciclo cheio.
    const billingReason = (invoice as unknown as { billing_reason?: string }).billing_reason
    if (billingReason && billingReason !== 'subscription_create' && billingReason !== 'subscription_cycle') {
      return { received: true }
    }

    const providerSubscriptionId = invoiceSubscriptionId(invoice)
    if (!providerSubscriptionId) return { received: true }

    const [sub] = await db
      .select({ orgId: subscriptions.orgId, planId: subscriptions.planId })
      .from(subscriptions)
      .where(eq(subscriptions.providerSubscriptionId, providerSubscriptionId))
      .limit(1)

    const meta = invoiceSubscriptionMetadata(invoice)
    const orgId = sub?.orgId ?? meta.orgId
    const planId = sub?.planId ?? meta.planId
    if (!orgId || !planId) return { received: true }

    const [plan] = await db.select().from(plans).where(eq(plans.id, planId)).limit(1)
    if (!plan) return { received: true }

    // Ciclo anual paga 12 meses de uma vez — credita os 12 meses juntos
    const cycle = meta.cycle ?? (invoice.amount_paid >= plan.annualPriceCents ? 'anual' : 'mensal')
    const delta = plan.creditsPerCycle * (cycle === 'anual' ? 12 : 1)

    // provider_ref UNIQUE + onConflictDoNothing = reenvio do webhook não credita duas vezes
    const inserted = await db
      .insert(creditTransactions)
      .values({ orgId, delta, reason: 'purchase', providerRef: invoice.id })
      .onConflictDoNothing({ target: creditTransactions.providerRef })
      .returning({ id: creditTransactions.id })

    // E-mail de renovação só quando o crédito entrou agora — reenvio do webhook
    // não duplica o aviso. A primeira fatura tem o e-mail de boas-vindas, logo abaixo.
    if (billingReason === 'subscription_cycle' && inserted.length > 0) {
      const owner = await getOrgOwnerContact(db, orgId)
      if (owner) {
        await sendSubscriptionRenewedEmail(owner.email, owner.name, {
          planName: plan.name,
          credits: delta,
        })
      }
    }

    // Membro Fundador (20/12/2026): a primeira fatura paga com o cupom dá a vaga
    // numerada, que abre a avaliação de relatórios. Na fatura paga, e não no
    // checkout, porque com Pix o checkout fecha antes de o dinheiro cair.
    // Idempotente: reenvio do webhook devolve o mesmo número.
    let fundadorNumero: number | null = null
    if (billingReason === 'subscription_create' && meta.fundador === '1') {
      try {
        if (faturaComDesconto(invoice)) {
          fundadorNumero = await marcarFundador(db, orgId)
        } else {
          console.warn(`stripe-webhook: org ${orgId} veio como fundadora, mas a fatura ${invoice.id} saiu sem desconto`)
        }
      } catch (err) {
        console.error('stripe-webhook: falha ao marcar o Membro Fundador', err)
      }
    }

    // Boas-vindas na primeira fatura paga (20/12/2026), com o saldo já somado e
    // a análise grátis, se ainda estiver de pé. Mesma idempotência da
    // renovação: só quando o crédito entrou agora. Best-effort: nada aqui pode
    // fazer o webhook falhar e o Stripe reenviar.
    if (billingReason === 'subscription_create' && inserted.length > 0) {
      try {
        const owner = await getOrgOwnerContact(db, orgId)
        if (owner) {
          const incluiMatricula = planoIncluiMatricula(plan)
          const fatos = await fatosDoBeneficio(db, orgId)
          await sendSubscriptionStartedEmail(owner.email, owner.name, {
            planName: plan.name,
            creditsAdded: delta,
            beneficio: beneficioDepoisDePagarTxt({ ...fatos, incluiMatricula }),
            incluiMatricula,
            fundadorNumero,
          })
        }
      } catch (err) {
        console.error('stripe-webhook: falha no e-mail de boas-vindas da assinatura', err)
      }
    }

    return { received: true }
  }

  return { received: true }
})
