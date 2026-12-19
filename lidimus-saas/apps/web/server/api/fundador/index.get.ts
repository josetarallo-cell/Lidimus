import { and, desc, eq, gte, isNotNull, sql } from 'drizzle-orm'
import { jobs, relatorioApontamentos, relatorioAvaliacoes, users } from '@lidimus/db'
import { useDb } from '../../lib/db'
import { requireAuth } from '../../lib/requireAuth'
import { vinculoDoUsuario } from '../../lib/orgAtiva'
import { socioFundadorDaOrg } from '../../lib/socioFundador'
import { apontamentoParaFundador } from '../../lib/feedbackSchemas'

// Conta → Sócio Fundador: o que falta avaliar e o que foi feito com cada
// apontamento (18/12/2026).
//
// A contrapartida é da organização, não da pessoa: no Profissional três
// pessoas dividem a conta, e o relatório conta como avaliado quando qualquer
// uma delas respondeu a pergunta de confiança. Só entram as análises
// concluídas depois que a organização virou fundadora.
//
// Sem cobrança automática (decisão de 18/12/2026): esta rota informa, não
// bloqueia nada.
export default defineEventHandler(async (event) => {
  const user = requireAuth(event)
  const db = useDb()
  const vinculo = await vinculoDoUsuario(db, user.id, user.name)
  const fundador = await socioFundadorDaOrg(db, vinculo.orgId)
  if (!fundador) return { socioFundador: null }

  // Referência externa escrita por extenso ("jobs"."id"): num select de uma
  // tabela só o Drizzle omite o nome da tabela, e `${jobs.id}` viraria `"id"`
  // — que dentro da subconsulta é o id da avaliação. Medido em 18/12/2026: a
  // contagem saía zero com a avaliação gravada.
  const avaliada = sql<boolean>`exists (
    select 1 from relatorio_avaliacoes a
    where a.job_id = "jobs"."id" and a.confianca is not null
  )`

  const analises = await db
    .select({
      jobId: jobs.id,
      numeroMatricula: sql<string | null>`${jobs.result}->'documento'->'cabecalho'->>'numero_matricula'`,
      cartorio: sql<string | null>`${jobs.result}->'documento'->'cabecalho'->>'cartorio_curto'`,
      completedAt: jobs.completedAt,
      avaliada,
    })
    .from(jobs)
    .where(
      and(
        eq(jobs.orgId, vinculo.orgId),
        eq(jobs.type, 'matricula'),
        eq(jobs.status, 'done'),
        isNotNull(jobs.completedAt),
        gte(jobs.completedAt, fundador.desde),
      ),
    )
    .orderBy(desc(jobs.completedAt))

  const apontamentos = await db
    .select({
      apontamento: relatorioApontamentos,
      jobId: relatorioAvaliacoes.jobId,
      numeroMatricula: sql<string | null>`${relatorioAvaliacoes.contexto}->>'numeroMatricula'`,
      autor: users.name,
    })
    .from(relatorioApontamentos)
    .innerJoin(relatorioAvaliacoes, eq(relatorioAvaliacoes.id, relatorioApontamentos.avaliacaoId))
    .innerJoin(users, eq(users.id, relatorioAvaliacoes.userId))
    .where(eq(relatorioAvaliacoes.orgId, vinculo.orgId))
    .orderBy(desc(relatorioApontamentos.createdAt))
    .limit(200)

  return {
    socioFundador: { numero: fundador.numero, desde: fundador.desde },
    totalConcluidas: analises.length,
    totalAvaliadas: analises.filter((a) => a.avaliada).length,
    pendentes: analises
      .filter((a) => !a.avaliada)
      .map(({ avaliada: _a, ...resto }) => resto),
    apontamentos: apontamentos.map((l) => ({
      ...apontamentoParaFundador(l.apontamento),
      jobId: l.jobId,
      numeroMatricula: l.numeroMatricula,
      autor: l.autor,
    })),
  }
})
