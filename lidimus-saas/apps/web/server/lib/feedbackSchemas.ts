import { z } from 'zod'
import { and, eq } from 'drizzle-orm'
import {
  FEEDBACK_CATEGORIAS,
  FEEDBACK_CONFIANCA,
  FEEDBACK_GENERALIZA,
  FEEDBACK_IMPACTO,
  FEEDBACK_SECOES,
  FEEDBACK_TEMPO_POUPADO,
  FEEDBACK_STATUS_FUNDADOR,
  apontamentoEditavel,
  chavesDe,
  relatorioApontamentos,
  relatorioAvaliacoes,
} from '@lidimus/db'
import type { Db, FeedbackStatus } from '@lidimus/db'

// Validação e leitura comuns às rotas de feedback (18/12/2026). Os domínios
// vêm de packages/db/src/feedback.ts — a mesma lista que a tela mostra.

// Texto opcional: string vazia vira nulo, para o banco não guardar "" no lugar
// de "não informado".
const textoOpcional = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .nullable()
    .transform((v) => (v ? v : null))

export const avaliacaoSchema = z.object({
  confianca: z.enum(chavesDe(FEEDBACK_CONFIANCA)),
  tempoPoupado: z.enum(chavesDe(FEEDBACK_TEMPO_POUPADO)).optional().nullable(),
  comentario: textoOpcional(4000),
})

// O que pode mudar num apontamento já enviado: tudo menos o lugar.
export const apontamentoCamposSchema = z.object({
  categoria: z.enum(chavesDe(FEEDBACK_CATEGORIAS)),
  valorCorreto: z.string().trim().min(3, 'Diga como deveria estar.').max(2000),
  trechoDocumento: textoOpcional(4000),
  impacto: z.enum(chavesDe(FEEDBACK_IMPACTO)),
  generaliza: z.enum(chavesDe(FEEDBACK_GENERALIZA)).default('nao_sei'),
  fundamento: textoOpcional(1000),
})

export const apontamentoNovoSchema = apontamentoCamposSchema.extend({
  secao: z.enum(chavesDe(FEEDBACK_SECOES)),
  referencia: z.string().trim().max(40).optional().nullable().transform((v) => (v ? v : null)),
})

// Um relatório tem dezenas de itens, não centenas: o teto protege a fila de
// triagem de um formulário disparado em laço.
export const MAX_APONTAMENTOS_POR_AVALIACAO = 60

// O apontamento como o fundador o vê: sem nota interna, destino nem quem triou.
export function apontamentoParaFundador(a: typeof relatorioApontamentos.$inferSelect) {
  return {
    id: a.id,
    secao: a.secao,
    referencia: a.referencia,
    categoria: a.categoria,
    valorCorreto: a.valorCorreto,
    trechoDocumento: a.trechoDocumento,
    impacto: a.impacto,
    generaliza: a.generaliza,
    fundamento: a.fundamento,
    status: a.status,
    statusRotulo: FEEDBACK_STATUS_FUNDADOR[a.status as FeedbackStatus] ?? 'Recebido',
    respostaAoFundador: a.respostaAoFundador,
    editavel: apontamentoEditavel(a.status),
    createdAt: a.createdAt,
  }
}

// O apontamento com a avaliação a que pertence, se for de quem pede.
export async function apontamentoDoUsuario(db: Db, id: string, userId: string) {
  const [linha] = await db
    .select({ apontamento: relatorioApontamentos, avaliacao: relatorioAvaliacoes })
    .from(relatorioApontamentos)
    .innerJoin(relatorioAvaliacoes, eq(relatorioAvaliacoes.id, relatorioApontamentos.avaliacaoId))
    .where(and(eq(relatorioApontamentos.id, id), eq(relatorioAvaliacoes.userId, userId)))
    .limit(1)
  return linha ?? null
}
