import type { H3Event } from 'h3'
import { and, eq } from 'drizzle-orm'
import { orgMembers, relatorioAvaliacoes } from '@lidimus/db'
import type { Db } from '@lidimus/db'
import { useDb } from './db'
import { requireAuth } from './requireAuth'
import { getJobForUser } from './getJobForUser'
import { socioFundadorDaOrg } from './socioFundador'
import { montarContexto } from './feedbackRelatorio'

// Porta de entrada das rotas de feedback de um relatório (18/12/2026).
//
// Três condições para escrever, conferidas aqui e não em cada rota:
//   • a organização DONA do job é Sócia Fundadora (não a org ativa de quem
//     pede — mesmo raciocínio do DOCX em getJobForUser);
//   • quem pede não é "somente consulta" (mesma regra do corretor de leitura);
//   • o relatório está pronto: avaliar análise em andamento ou com erro não
//     ensina nada sobre o relatório.
// Para ler, as mesmas condições só decidem o `habilitado` que a tela usa para
// mostrar ou esconder a interface — sem 403, para a tela de todo mundo poder
// perguntar sem gerar erro no console.

export async function feedbackDoJob(event: H3Event, jobId: string | undefined, escrever: boolean) {
  const user = requireAuth(event)
  const db = useDb()
  if (!jobId) throw createError({ statusCode: 400 })

  const job = await getJobForUser(db, jobId, user.id)
  if (!job || job.type !== 'matricula') {
    throw createError({ statusCode: 404, statusMessage: 'Análise não encontrada.' })
  }

  const [fundador, [vinculo]] = await Promise.all([
    socioFundadorDaOrg(db, job.orgId),
    db
      .select({ role: orgMembers.role })
      .from(orgMembers)
      .where(and(eq(orgMembers.orgId, job.orgId), eq(orgMembers.userId, user.id)))
      .limit(1),
  ])

  const somenteConsulta = vinculo?.role === 'reader'
  const pronto = job.status === 'done'
  const habilitado = !!fundador && !somenteConsulta && pronto

  if (escrever && !habilitado) {
    if (!fundador) {
      throw createError({
        statusCode: 403,
        statusMessage: 'A avaliação de relatórios é exclusiva dos Membros Fundadores.',
      })
    }
    if (somenteConsulta) {
      throw createError({
        statusCode: 403,
        statusMessage: 'Seu acesso é somente de leitura e não permite avaliar o relatório.',
      })
    }
    throw createError({ statusCode: 409, statusMessage: 'O relatório ainda não está pronto.' })
  }

  return { db, user, job, fundador, habilitado }
}

// A avaliação da pessoa para este job, criada na primeira interação. O
// `contexto` é gravado só na criação: é o retrato do relatório que a pessoa
// estava olhando quando começou a avaliar.
export async function avaliacaoGarantida(
  db: Db,
  job: Parameters<typeof montarContexto>[0] & { orgId: string },
  userId: string,
): Promise<string> {
  await db
    .insert(relatorioAvaliacoes)
    .values({ jobId: job.id, orgId: job.orgId, userId, contexto: montarContexto(job) })
    .onConflictDoNothing({ target: [relatorioAvaliacoes.jobId, relatorioAvaliacoes.userId] })

  const [linha] = await db
    .select({ id: relatorioAvaliacoes.id })
    .from(relatorioAvaliacoes)
    .where(and(eq(relatorioAvaliacoes.jobId, job.id), eq(relatorioAvaliacoes.userId, userId)))
    .limit(1)
  if (!linha) throw createError({ statusCode: 500, statusMessage: 'Não foi possível registrar a avaliação.' })
  return linha.id
}
