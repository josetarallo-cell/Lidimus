import { z } from 'zod'
import { eq } from 'drizzle-orm'
import { useDb } from '../../lib/db'
import { useStripe } from '../../lib/stripe'
import { requireAuth } from '../../lib/requireAuth'
import { exigirDono, vinculoDoUsuario } from '../../lib/orgAtiva'
import { abrirCheckout } from '../../lib/abrirCheckout'
import { plans } from '@lidimus/db'

const bodySchema = z.object({
  planId: z.string().uuid(),
  cycle: z.enum(['mensal', 'anual']),
})

// Botão "Assinar" de /conta/assinatura: abre o checkout de assinatura no Stripe
// e devolve a URL de pagamento. A regra do checkout mora em lib/abrirCheckout.ts,
// compartilhada com o /assinar da página de planos.
export default defineEventHandler(async (event) => {
  const user = requireAuth(event)
  const config = useRuntimeConfig()
  const db = useDb()
  const stripe = useStripe()

  const { planId, cycle } = bodySchema.parse(await readBody(event))

  const [plan] = await db.select().from(plans).where(eq(plans.id, planId)).limit(1)
  if (!plan) throw createError({ statusCode: 404, statusMessage: 'Plano não encontrado.' })

  const orgId = exigirDono(await vinculoDoUsuario(db, user.id, user.name))

  const url = await abrirCheckout({
    db,
    stripe,
    publicBaseUrl: config.publicBaseUrl,
    user,
    orgId,
    plan,
    cycle,
  })
  return { url }
})
