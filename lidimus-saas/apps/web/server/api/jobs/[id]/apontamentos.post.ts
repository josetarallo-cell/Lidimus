import { count, eq } from 'drizzle-orm'
import { categoriasDoLugar, relatorioApontamentos } from '@lidimus/db'
import { avaliacaoGarantida, feedbackDoJob } from '../../../lib/feedbackAcesso'
import { itemDoRelatorio } from '../../../lib/feedbackRelatorio'
import {
  MAX_APONTAMENTOS_POR_AVALIACAO,
  apontamentoNovoSchema,
  apontamentoParaFundador,
} from '../../../lib/feedbackSchemas'

// Um problema apontado num item do relatório (Sócios Fundadores, 18/12/2026).
//
// O cliente diz ONDE (seção + referência); o QUE o relatório mostrou ali o
// servidor copia do próprio job — ver feedbackRelatorio.ts. A categoria é
// conferida contra as que fazem sentido naquele lugar, a mesma lista que a
// tela oferece.
export default defineEventHandler(async (event) => {
  const { db, user, job } = await feedbackDoJob(event, getRouterParam(event, 'id'), true)
  const dados = await readValidatedBody(event, apontamentoNovoSchema.parse)

  if (!categoriasDoLugar(dados.secao, dados.referencia).includes(dados.categoria)) {
    throw createError({ statusCode: 400, statusMessage: 'Categoria não se aplica a este item.' })
  }

  const valorRelatorio = itemDoRelatorio(job, dados.secao, dados.referencia)
  if (valorRelatorio === undefined) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Este item não existe no relatório. Recarregue a página e tente de novo.',
    })
  }

  const avaliacaoId = await avaliacaoGarantida(db, job, user.id)

  const [{ total }] = await db
    .select({ total: count() })
    .from(relatorioApontamentos)
    .where(eq(relatorioApontamentos.avaliacaoId, avaliacaoId))
  if (total >= MAX_APONTAMENTOS_POR_AVALIACAO) {
    throw createError({
      statusCode: 429,
      statusMessage: 'Limite de apontamentos deste relatório atingido. Escreva para o contato.',
    })
  }

  const [apontamento] = await db
    .insert(relatorioApontamentos)
    .values({
      avaliacaoId,
      secao: dados.secao,
      referencia: dados.referencia,
      valorRelatorio,
      categoria: dados.categoria,
      valorCorreto: dados.valorCorreto,
      trechoDocumento: dados.trechoDocumento,
      impacto: dados.impacto,
      generaliza: dados.generaliza,
      fundamento: dados.fundamento,
    })
    .returning()

  setResponseStatus(event, 201)
  return { apontamento: apontamentoParaFundador(apontamento) }
})
