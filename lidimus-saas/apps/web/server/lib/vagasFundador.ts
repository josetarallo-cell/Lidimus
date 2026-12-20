import type Stripe from 'stripe'
import { and, eq, isNotNull, isNull, sql } from 'drizzle-orm'
import type { Db } from '@lidimus/db'
import { organizations } from '@lidimus/db'
import { FUNDADORES_VAGAS } from '../../shared/fundadores'

// Vagas de Membro Fundador e a marcação automática de quem paga com o cupom
// (20/12/2026, quando a reserva por e-mail deu lugar ao cadastro direto).
//
// Duas contagens, e vale a menor:
// - no banco, as organizações marcadas como fundadoras. Inclui quem o admin
//   marcou à mão antes do checkout existir (a fundadora nº 1, reservada por
//   e-mail em 19/12/2026, ainda sem assinatura): a vaga dela já está tomada;
// - no Stripe, os resgates que o cupom ainda aceita. É o teto de verdade, o
//   que o próprio Stripe recusa no pagamento quando acaba.
// Quando a fundadora reservada assinar, as duas andam juntas e a menor segue
// certa. Com só uma delas, a página prometeria vaga que o Stripe já recusa, ou
// esconderia a que a reserva tomou.

export type CupomFundador = {
  promoId: string
  // Quantos resgates o Stripe ainda aceita (Infinity sem limite configurado).
  restantes: number
}

// O código vem da configuração para o sandbox poder apontar para um código de
// teste; em produção é o LIDIMUS001 cadastrado no painel.
function codigoDoCupom(): string {
  return useRuntimeConfig().stripeFundadorCodigo || 'LIDIMUS001'
}

// A página de planos pergunta as vagas a cada 30 segundos para cada visitante.
// Sem cache, cada visita viraria uma chamada ao Stripe; com ele, a contagem
// atrasa no máximo isso, e a marcação de um fundador novo a renova na hora.
const VALIDADE_MS = 30_000
let cache: { em: number; valor: CupomFundador | null } | null = null

export function esquecerCupomFundador() {
  cache = null
}

function restantesDe(max: number | null | undefined, usados: number | null | undefined): number {
  return typeof max === 'number' ? Math.max(0, max - (usados ?? 0)) : Infinity
}

// null = o código não existe ou foi desativado: a oferta está fechada.
// Exceção = o Stripe não respondeu, e quem chama decide o que fazer.
export async function cupomFundador(stripe: Stripe): Promise<CupomFundador | null> {
  if (cache && Date.now() - cache.em < VALIDADE_MS) return cache.valor

  const lista = await stripe.promotionCodes.list({ code: codigoDoCupom(), active: true, limit: 1 })
  const promo = lista.data[0]
  let valor: CupomFundador | null = null
  if (promo) {
    // A API dahlia guarda o cupom em promotion.coupon; as anteriores, em
    // coupon. Pode vir só o id, e aí ele é lido à parte.
    const p = promo as unknown as {
      promotion?: { coupon?: string | Stripe.Coupon }
      coupon?: string | Stripe.Coupon
      max_redemptions?: number | null
      times_redeemed?: number
    }
    const ref = p.promotion?.coupon ?? p.coupon
    const cupom = typeof ref === 'string' ? await stripe.coupons.retrieve(ref) : ref
    if (cupom?.valid) {
      valor = {
        promoId: promo.id,
        restantes: Math.min(
          restantesDe(cupom.max_redemptions, cupom.times_redeemed),
          restantesDe(p.max_redemptions, p.times_redeemed),
        ),
      }
    }
  }
  cache = { em: Date.now(), valor }
  return valor
}

// Pura, para os testes: junta as duas contagens.
export function calcularVagas(f: {
  marcadas: number
  // undefined = o Stripe não respondeu; null = oferta fechada no Stripe.
  cupom: CupomFundador | null | undefined
}): { total: number; restantes: number } {
  const noBanco = Math.max(0, FUNDADORES_VAGAS - f.marcadas)
  if (f.cupom === null) return { total: FUNDADORES_VAGAS, restantes: 0 }
  // Sem resposta do Stripe, a página mostra a contagem do banco: dizer
  // "esgotado" por um soluço da API espantaria quem está decidindo agora. O
  // checkout, que precisa do código, recusa com aviso próprio.
  if (f.cupom === undefined) return { total: FUNDADORES_VAGAS, restantes: noBanco }
  return { total: FUNDADORES_VAGAS, restantes: Math.min(noBanco, f.cupom.restantes) }
}

export async function fundadoresMarcados(db: Db): Promise<number> {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(organizations)
    .where(isNotNull(organizations.socioFundadorNumero))
  return row?.n ?? 0
}

export async function vagasDeFundador(db: Db, stripe: Stripe) {
  let cupom: CupomFundador | null | undefined
  try {
    cupom = await cupomFundador(stripe)
  } catch (err) {
    console.warn('[fundador] Stripe não respondeu ao consultar o cupom:', err)
    cupom = undefined
  }
  return calcularVagas({ marcadas: await fundadoresMarcados(db), cupom })
}

// Dá à organização a menor vaga livre, se ela ainda não tiver uma. Idempotente:
// o webhook pode chegar duas vezes, e quem já é fundador mantém número e data
// (a fundadora reservada à mão continua com a vaga que o admin lhe deu).
//
// Duas marcações simultâneas podem escolher o mesmo número; o índice único do
// banco recusa a segunda, que tenta de novo com a lista atualizada.
export async function marcarFundador(db: Db, orgId: string): Promise<number | null> {
  for (let tentativa = 0; tentativa < 3; tentativa++) {
    const [atual] = await db
      .select({ numero: organizations.socioFundadorNumero })
      .from(organizations)
      .where(eq(organizations.id, orgId))
      .limit(1)
    if (!atual) return null
    if (atual.numero) return atual.numero

    const ocupadas = new Set(
      (
        await db
          .select({ numero: organizations.socioFundadorNumero })
          .from(organizations)
          .where(isNotNull(organizations.socioFundadorNumero))
      ).map((r) => r.numero),
    )
    let livre: number | null = null
    for (let n = 1; n <= FUNDADORES_VAGAS; n++) {
      if (!ocupadas.has(n)) {
        livre = n
        break
      }
    }
    if (livre === null) {
      // O cupom do Stripe tem o mesmo teto, então isto só acontece se alguém
      // aumentar o limite lá sem aumentar aqui. O desconto já foi dado; a vaga
      // numerada fica para o admin resolver.
      console.error(`[fundador] org ${orgId} pagou com o cupom, mas as ${FUNDADORES_VAGAS} vagas estão ocupadas`)
      return null
    }

    try {
      const [marcada] = await db
        .update(organizations)
        .set({
          socioFundadorNumero: livre,
          socioFundadorDesde: sql`coalesce(${organizations.socioFundadorDesde}, now())`,
        })
        .where(and(eq(organizations.id, orgId), isNull(organizations.socioFundadorNumero)))
        .returning({ numero: organizations.socioFundadorNumero })
      esquecerCupomFundador()
      if (marcada?.numero) return marcada.numero
      // Ninguém atualizado: outra entrega do webhook marcou primeiro. Relê.
    } catch (err: unknown) {
      // Drizzle 0.45 embrulha o erro do Postgres: o código vem em `cause`.
      const e = err as { code?: string; cause?: { code?: string } }
      if ((e?.code ?? e?.cause?.code) !== '23505') throw err
    }
  }
  return null
}
