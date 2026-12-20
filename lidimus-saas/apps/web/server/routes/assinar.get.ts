import { and, eq } from 'drizzle-orm'
import { plans, termsAcceptances } from '@lidimus/db'
import type { Db } from '@lidimus/db'
import { useDb } from '../lib/db'
import { useStripe } from '../lib/stripe'
import { vinculoDoUsuario } from '../lib/orgAtiva'
import { abrirCheckout, temAssinaturaVigente } from '../lib/abrirCheckout'
import { decidirDestinoAssinar, telaDeAssinatura, telaDeFundador, type AvisoAssinar } from '../lib/destinoAssinar'
import {
  COOKIE_AUTORIZACAO_FUNDADOR,
  VERSAO_AUTORIZACAO_FUNDADOR,
  planoDeFundador,
} from '../../shared/fundadores'

// Registra a autorização LGPD do Membro Fundador junto dos aceites dos Termos
// (mesma prova: versão, data, IP e navegador), uma vez por versão. É gravada
// antes do checkout, que é quando a pessoa a deu; quem desiste no Stripe fica
// com a autorização registrada e sem vaga, o que não autoriza nada sozinho: a
// avaliação de relatórios só abre para organização marcada como fundadora.
async function registrarAutorizacaoFundador(db: Db, userId: string, headers: Headers) {
  const [ja] = await db
    .select({ id: termsAcceptances.id })
    .from(termsAcceptances)
    .where(and(eq(termsAcceptances.userId, userId), eq(termsAcceptances.version, VERSAO_AUTORIZACAO_FUNDADOR)))
    .limit(1)
  if (ja) return
  const ip = headers.get('x-forwarded-for')?.split(',')[0]?.trim() || headers.get('cf-connecting-ip')?.trim() || null
  await db.insert(termsAcceptances).values({
    userId,
    version: VERSAO_AUTORIZACAO_FUNDADOR,
    via: 'fundador',
    ip,
    userAgent: headers.get('user-agent')?.slice(0, 500) ?? null,
  })
}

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
  // ?fundador=1: botão "Membro Fundador" da página de planos (20/12/2026).
  const fundador = query.fundador === '1'
  const urlAtual = `/assinar?${new URLSearchParams({ plano: nomePlano, ciclo, ...(fundador ? { fundador: '1' } : {}) }).toString()}`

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
    fundador,
    planoDeFundador: planoDeFundador(plan?.name),
    autorizouFundador: getCookie(event, COOKIE_AUTORIZACAO_FUNDADOR) === VERSAO_AUTORIZACAO_FUNDADOR,
  })

  if (destino.tipo === 'redirecionar') return sendRedirect(event, destino.url, 302)

  if (fundador) {
    try {
      await registrarAutorizacaoFundador(db, user.id, event.headers)
    } catch (err) {
      // Sem o registro, a autorização não se prova depois: melhor não cobrar
      // e mandar a pessoa tentar de novo do que dar a vaga sem a prova.
      console.error('[assinar] falha ao registrar a autorização do Membro Fundador:', err)
      return sendRedirect(event, telaDeFundador(nomePlano, ciclo, { aviso: 'erro' }), 302)
    }
  }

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
      fundador,
    })
    return sendRedirect(event, url, 303)
  } catch (err) {
    // A conta acabou de nascer (ou a pessoa acabou de entrar): um 500 aqui
    // seria a primeira impressão. A tela de assinatura abre com o plano marcado
    // e o motivo, e o botão "Assinar" de lá tenta de novo. Só códigos fixos vão
    // na URL — texto livre do erro ali viraria vitrine para quem montasse o link.
    const status = (err as { statusCode?: number }).statusCode
    const motivo = (err as { data?: { aviso?: AvisoAssinar } }).data?.aviso
    const aviso: AvisoAssinar = motivo ?? (status === 400 ? 'equipe' : status === 409 ? 'ja-assinante' : 'erro')
    if (aviso === 'erro') console.error('[assinar] falha ao abrir o checkout:', err)
    // Falha passageira do Stripe: a vaga pode existir, então volta para a tela
    // do fundador, onde o botão tenta de novo. Esgotado ou plano errado vão
    // para a tela de assinatura comum, que oferece o preço cheio.
    if (fundador && (aviso === 'fundador-indisponivel' || aviso === 'erro')) {
      return sendRedirect(event, telaDeFundador(nomePlano, ciclo, { aviso }), 302)
    }
    return sendRedirect(event, telaDeAssinatura(nomePlano, ciclo, { aviso }), 302)
  }
})
