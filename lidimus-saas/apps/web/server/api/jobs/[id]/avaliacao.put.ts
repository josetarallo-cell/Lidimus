import { relatorioAvaliacoes } from '@lidimus/db'
import { feedbackDoJob } from '../../../lib/feedbackAcesso'
import { montarContexto } from '../../../lib/feedbackRelatorio'
import { avaliacaoSchema } from '../../../lib/feedbackSchemas'

// Avaliação geral do relatório: "você usaria este relatório para decidir?",
// tempo poupado e comentário. É a resposta de confiança que faz o relatório
// contar como avaliado para a contrapartida do Sócio Fundador.
//
// Upsert pela chave (job, pessoa): responder de novo corrige a resposta. O
// `contexto` só é gravado na criação — se a avaliação já nasceu num
// apontamento, o retrato do relatório é o daquele momento.
export default defineEventHandler(async (event) => {
  const { db, user, job } = await feedbackDoJob(event, getRouterParam(event, 'id'), true)
  const dados = await readValidatedBody(event, avaliacaoSchema.parse)

  const [avaliacao] = await db
    .insert(relatorioAvaliacoes)
    .values({
      jobId: job.id,
      orgId: job.orgId,
      userId: user.id,
      contexto: montarContexto(job),
      confianca: dados.confianca,
      tempoPoupado: dados.tempoPoupado ?? null,
      comentario: dados.comentario,
    })
    .onConflictDoUpdate({
      target: [relatorioAvaliacoes.jobId, relatorioAvaliacoes.userId],
      set: {
        confianca: dados.confianca,
        tempoPoupado: dados.tempoPoupado ?? null,
        comentario: dados.comentario,
        updatedAt: new Date(),
      },
    })
    .returning({
      id: relatorioAvaliacoes.id,
      confianca: relatorioAvaliacoes.confianca,
      tempoPoupado: relatorioAvaliacoes.tempoPoupado,
      comentario: relatorioAvaliacoes.comentario,
      updatedAt: relatorioAvaliacoes.updatedAt,
    })

  return { avaliacao }
})
