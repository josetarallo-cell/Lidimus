import { and, asc, eq } from 'drizzle-orm'
import { relatorioApontamentos, relatorioAvaliacoes } from '@lidimus/db'
import { feedbackDoJob } from '../../../lib/feedbackAcesso'
import { apontamentoParaFundador } from '../../../lib/feedbackSchemas'

// Avaliação do relatório pela pessoa que pede, com os apontamentos dela.
// Responde para qualquer membro (sem 403): `habilitado` é o que a tela usa para
// mostrar ou esconder a interface dos Sócios Fundadores.
export default defineEventHandler(async (event) => {
  const { db, user, job, fundador, habilitado } = await feedbackDoJob(
    event,
    getRouterParam(event, 'id'),
    false,
  )
  if (!fundador) return { habilitado: false, fundador: null, avaliacao: null, apontamentos: [] }

  const [avaliacao] = await db
    .select({
      id: relatorioAvaliacoes.id,
      confianca: relatorioAvaliacoes.confianca,
      tempoPoupado: relatorioAvaliacoes.tempoPoupado,
      comentario: relatorioAvaliacoes.comentario,
      updatedAt: relatorioAvaliacoes.updatedAt,
    })
    .from(relatorioAvaliacoes)
    .where(and(eq(relatorioAvaliacoes.jobId, job.id), eq(relatorioAvaliacoes.userId, user.id)))
    .limit(1)

  const apontamentos = avaliacao
    ? await db
        .select()
        .from(relatorioApontamentos)
        .where(eq(relatorioApontamentos.avaliacaoId, avaliacao.id))
        .orderBy(asc(relatorioApontamentos.createdAt))
    : []

  return {
    habilitado,
    fundador: { numero: fundador.numero },
    avaliacao: avaliacao ?? null,
    apontamentos: apontamentos.map(apontamentoParaFundador),
  }
})
