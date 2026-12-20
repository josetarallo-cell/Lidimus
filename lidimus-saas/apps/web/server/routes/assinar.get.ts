import { eq } from 'drizzle-orm'
import { plans } from '@lidimus/db'
import { useDb } from '../lib/db'
import { useStripe } from '../lib/stripe'
import { vinculoDoUsuario } from '../lib/orgAtiva'
import { abrirCheckout, temAssinaturaVigente } from '../lib/abrirCheckout'
import { decidirDestinoAssinar, telaDeAssinatura, type AvisoAssinar } from '../lib/destinoAssinar'

// GET /assinar?plano=<nome>&ciclo=<mensal|anual>: destino dos botões "Assinar …"
// da página de planos, desde 20/12/2026.
//
// Rota de servidor, e não página: entre o cadastro (ou a volta do Google, ou o
// link de verificação de e-mail) e o Stripe não pisca tela nenhuma, é um 302
// atrás do outro. A decisão mora em lib/destinoAssinar.ts.
//
// Abrir um checkout por GET é seguro: a sessão do Stripe não cobra nada sem a
// pessoa confirmar o pagamento lá, e é isso que permite usar este endereço
// como `redirect` do cadastro e `callbackURL` do Google.
export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const nomePlano = typeof query.plano === 'string' ? query.plano : ''
  const ciclo = query.ciclo === 'anual' ? 'anual' : 'mensal'
  const urlAtual = `/assinar?${new URLSearchParams({ plano: nomePlano, ciclo }).toString()}`

  const user = event.context.user as { id: string; name: string; email: string } | null
  if (!user) {
    const d = decidirDestinoAssinar({ urlAtual, logado: false, nomePlano, ciclo })
    return sendRedirect(event, d.tipo === 'redirecionar' ? d.url : '/', 302)
  }

  const db = useDb()
  const [plan] = nomePlano
    ? await db.select().from(plans).where(eq(plans.name, nomePlano)).limit(1)
    : []
  const vinculo = await vinculoDoUsuario(db, user.id, user.name)

  const destino = decidirDestinoAssinar({
    urlAtual,
    logado: true,
    nomePlano,
    ciclo,
    plano: plan ? { sobContrato: !!plan.features?.sobContrato } : undefined,
    ehDono: vinculo.ehDono,
    assinante: vinculo.ehDono ? await temAssinaturaVigente(db, vinculo.orgId) : false,
  })

  if (destino.tipo === 'redirecionar') return sendRedirect(event, destino.url, 302)

  try {
    const url = await abrirCheckout({
      db,
      stripe: useStripe(),
      publicBaseUrl: useRuntimeConfig().publicBaseUrl,
      user,
      orgId: vinculo.orgId,
      plan: plan!,
      cycle: ciclo,
      cancelPath: destino.cancelPath,
    })
    return sendRedirect(event, url, 303)
  } catch (err) {
    // A conta acabou de nascer (ou a pessoa acabou de entrar): um 500 aqui
    // seria a primeira impressão. A tela de assinatura abre com o plano marcado
    // e o motivo, e o botão "Assinar" de lá tenta de novo. Só códigos fixos vão
    // na URL — texto livre do erro ali viraria vitrine para quem montasse o link.
    const status = (err as { statusCode?: number }).statusCode
    const aviso: AvisoAssinar = status === 400 ? 'equipe' : status === 409 ? 'ja-assinante' : 'erro'
    if (aviso === 'erro') console.error('[assinar] falha ao abrir o checkout:', err)
    return sendRedirect(event, telaDeAssinatura(nomePlano, ciclo, { aviso }), 302)
  }
})
