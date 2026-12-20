import type Stripe from 'stripe'
import { and, desc, eq, inArray } from 'drizzle-orm'
import type { Db } from '@lidimus/db'
import { plans, subscriptions, STATUS_COM_ACESSO } from '@lidimus/db'
import { itemDoPlano } from './precoDoPlano'
import { exigirPlanoComportaEquipe, exigirPlanoDeAutoatendimento } from './orgSeats'
import { fatosDoBeneficio, planoIncluiMatricula } from './beneficioDoCadastro'
import { beneficioAntesDePagarTxt } from '../../shared/beneficioDoCadastro'

type Plano = typeof plans.$inferSelect
export type Ciclo = 'mensal' | 'anual'

// A organização já tem assinatura que dá acesso? Quem assina de novo por cima
// dela ficaria com duas cobranças no Stripe; a troca de plano tem caminho
// próprio (change-plan), com proporcional e crédito da diferença.
export async function temAssinaturaVigente(db: Db, orgId: string): Promise<boolean> {
  const [row] = await db
    .select({ id: subscriptions.id })
    .from(subscriptions)
    .where(and(eq(subscriptions.orgId, orgId), inArray(subscriptions.status, STATUS_COM_ACESSO)))
    .limit(1)
  return !!row
}

// Cria a Checkout Session de assinatura e devolve a URL de pagamento.
//
// Função, e não rota, desde 20/12/2026: o botão "Assinar" de /conta/assinatura
// (POST /api/billing/checkout) e o "Assinar …" da página de planos (rota de
// servidor /assinar, que redireciona direto ao Stripe depois do cadastro)
// abrem o mesmo checkout. Duas cópias desta regra divergiriam no Pix, no
// customer ou na trava de equipe.
//
// O item usa o produto e o preço cadastrados no painel quando batem com a
// tabela `plans`, que segue sendo a fonte da verdade (lib/precoDoPlano.ts).
export async function abrirCheckout(o: {
  db: Db
  stripe: Stripe
  publicBaseUrl: string
  user: { email: string }
  orgId: string
  plan: Plano
  cycle: Ciclo
  // Para onde volta quem desiste no Stripe. O /assinar volta com o plano e o
  // ciclo na URL, para a tela de assinatura abrir com ele marcado.
  cancelPath?: string
}): Promise<string> {
  const { db, stripe, orgId, plan, cycle } = o

  exigirPlanoDeAutoatendimento(plan)

  if (await temAssinaturaVigente(db, orgId)) {
    throw createError({
      statusCode: 409,
      statusMessage: 'Sua organização já tem uma assinatura ativa. Para mudar de plano, use "Alterar plano".',
    })
  }

  // Quem cancelou um plano grande e volta num menor cairia com a equipe acima
  // do teto — a mesma trava do change-plan, antes de abrir o checkout.
  await exigirPlanoComportaEquipe(db, orgId, plan)

  // Reutiliza o customer do Stripe se a org já assinou antes (evita duplicar clientes)
  const [existing] = await db
    .select({ providerCustomerId: subscriptions.providerCustomerId })
    .from(subscriptions)
    .where(eq(subscriptions.orgId, orgId))
    .orderBy(desc(subscriptions.createdAt))
    .limit(1)

  const metadata = { orgId, planId: plan.id, cycle }

  // Aviso do que o cadastro acrescenta, logo acima do botão de pagar (20/12/2026).
  // A pessoa que veio da página de planos não viu a análise grátis nem os
  // créditos de boas-vindas, e decide pagar sem saber que eles não se perdem.
  // Falha aqui não pode impedir a venda: sem os fatos, o checkout sai sem aviso.
  let aviso: string | null = null
  try {
    const fatos = await fatosDoBeneficio(db, orgId)
    aviso = beneficioAntesDePagarTxt({
      ...fatos,
      incluiMatricula: planoIncluiMatricula(plan),
      creditosDoCiclo: plan.creditsPerCycle * (cycle === 'anual' ? 12 : 1),
    })
  } catch (err) {
    console.warn('[checkout] não foi possível montar o aviso do benefício do cadastro:', err)
  }

  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    ...(existing?.providerCustomerId
      ? { customer: existing.providerCustomerId }
      : { customer_email: o.user.email }),
    client_reference_id: orgId,
    line_items: [{ quantity: 1, ...(await itemDoPlano(stripe, plan, cycle)) }],
    // Pix recorrente (Pix Automático) desde 19/12/2026, no lugar do Asaas. Com a
    // seleção automática o Stripe NÃO oferece Pix no modo assinatura, nem com o
    // mandato informado: a lista precisa ser explícita (cartão inclui Apple Pay).
    // `payment_method_types` vale na versão dahlia que o stripe-node 22 fixa; a
    // endive (2026-09-30) o removeu em favor de `allowed_payment_method_types`,
    // então trocar ao subir o SDK.
    payment_method_types: ['card', 'pix'],
    payment_method_options: {
      pix: {
        // O cliente autoriza no app do banco um teto por ciclo igual ao preço
        // do plano. Cobrança acima do teto falha: um upgrade pago com Pix
        // exige mandato novo (cancelar e assinar de novo), não o change-plan.
        mandate_options: {
          amount: cycle === 'anual' ? plan.annualPriceCents : plan.monthlyPriceCents,
          payment_schedule: cycle === 'anual' ? 'yearly' : 'monthly',
        },
      },
    },
    // O Stripe aceita até 1.200 caracteres; o aviso tem menos de 250.
    ...(aviso ? { custom_text: { submit: { message: aviso } } } : {}),
    metadata,
    subscription_data: { metadata },
    success_url: `${o.publicBaseUrl}/conta/assinatura?checkout=sucesso`,
    cancel_url: `${o.publicBaseUrl}${o.cancelPath ?? '/conta/assinatura?checkout=cancelado'}`,
  })

  if (!session.url) throw createError({ statusCode: 502, statusMessage: 'Stripe não retornou URL de pagamento.' })
  return session.url
}
