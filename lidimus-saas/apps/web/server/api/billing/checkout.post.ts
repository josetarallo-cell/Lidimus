import { z } from 'zod'
import { eq, desc } from 'drizzle-orm'
import { useDb } from '../../lib/db'
import { useStripe } from '../../lib/stripe'
import { itemDoPlano } from '../../lib/precoDoPlano'
import { requireAuth } from '../../lib/requireAuth'
import { exigirDono, vinculoDoUsuario } from '../../lib/orgAtiva'
import { exigirPlanoComportaEquipe, exigirPlanoDeAutoatendimento } from '../../lib/orgSeats'
import { plans, subscriptions } from '@lidimus/db'

const bodySchema = z.object({
  planId: z.string().uuid(),
  cycle: z.enum(['mensal', 'anual']),
})

// Cria uma Checkout Session de assinatura no Stripe e devolve a URL de pagamento.
// O item usa o produto e o preço cadastrados no painel quando batem com a
// tabela `plans`, que segue sendo a fonte da verdade (lib/precoDoPlano.ts).
export default defineEventHandler(async (event) => {
  const user = requireAuth(event)
  const config = useRuntimeConfig()
  const db = useDb()
  const stripe = useStripe()

  const { planId, cycle } = bodySchema.parse(await readBody(event))

  const [plan] = await db.select().from(plans).where(eq(plans.id, planId)).limit(1)
  if (!plan) throw createError({ statusCode: 404, statusMessage: 'Plano não encontrado.' })

  const orgId = exigirDono(await vinculoDoUsuario(db, user.id, user.name))

  exigirPlanoDeAutoatendimento(plan)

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

  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    ...(existing?.providerCustomerId
      ? { customer: existing.providerCustomerId }
      : { customer_email: user.email }),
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
    metadata,
    subscription_data: { metadata },
    success_url: `${config.publicBaseUrl}/conta/assinatura?checkout=sucesso`,
    cancel_url: `${config.publicBaseUrl}/conta/assinatura?checkout=cancelado`,
  })

  if (!session.url) throw createError({ statusCode: 502, statusMessage: 'Stripe não retornou URL de pagamento.' })
  return { url: session.url }
})
