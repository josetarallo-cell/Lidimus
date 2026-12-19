import { z } from 'zod'
import { and, desc, eq, isNotNull, sql, type SQL } from 'drizzle-orm'
import {
  FEEDBACK_CATEGORIAS,
  FEEDBACK_SECOES,
  FEEDBACK_STATUS,
  chavesDe,
  organizations,
  relatorioApontamentos,
  relatorioAvaliacoes,
  users,
} from '@lidimus/db'
import { useDb } from '../../../lib/db'
import { requirePlatformAdmin } from '../../../lib/requirePlatformAdmin'

// Fila de triagem do feedback dos Sócios Fundadores (18/12/2026;
// docs/35-feedback-fundadores.md). O texto lido do documento fica de fora da
// lista — é grande — e vem sob demanda em /api/admin/feedback/:id/texto.
const querySchema = z.object({
  status: z.enum(chavesDe(FEEDBACK_STATUS)).optional(),
  categoria: z.enum(chavesDe(FEEDBACK_CATEGORIAS)).optional(),
  secao: z.enum(chavesDe(FEEDBACK_SECOES)).optional(),
})

export default defineEventHandler(async (event) => {
  requirePlatformAdmin(event)
  const db = useDb()
  const filtro = await getValidatedQuery(event, querySchema.parse)

  const condicoes: SQL[] = []
  if (filtro.status) condicoes.push(eq(relatorioApontamentos.status, filtro.status))
  if (filtro.categoria) condicoes.push(eq(relatorioApontamentos.categoria, filtro.categoria))
  if (filtro.secao) condicoes.push(eq(relatorioApontamentos.secao, filtro.secao))

  const apontamentos = await db
    .select({
      apontamento: relatorioApontamentos,
      jobId: relatorioAvaliacoes.jobId,
      confianca: relatorioAvaliacoes.confianca,
      comentario: relatorioAvaliacoes.comentario,
      // O contexto sem o texto lido, que pode ter centenas de KB.
      contexto: sql<Record<string, unknown>>`${relatorioAvaliacoes.contexto} - 'textoOcr'`,
      temTexto: sql<boolean>`${relatorioAvaliacoes.contexto} ? 'textoOcr' and ${relatorioAvaliacoes.contexto}->>'textoOcr' is not null`,
      orgNome: organizations.name,
      fundadorNumero: organizations.socioFundadorNumero,
      autorNome: users.name,
      autorEmail: users.email,
    })
    .from(relatorioApontamentos)
    .innerJoin(relatorioAvaliacoes, eq(relatorioAvaliacoes.id, relatorioApontamentos.avaliacaoId))
    .innerJoin(organizations, eq(organizations.id, relatorioAvaliacoes.orgId))
    .innerJoin(users, eq(users.id, relatorioAvaliacoes.userId))
    .where(condicoes.length ? and(...condicoes) : undefined)
    .orderBy(desc(relatorioApontamentos.createdAt))
    .limit(300)

  // Quanto cada fundador cumpre da contrapartida: análises concluídas desde
  // que virou fundador × quantas delas têm resposta de confiança. Informa, não
  // cobra (decisão de 18/12/2026).
  const fundadores = await db
    .select({
      orgId: organizations.id,
      nome: organizations.name,
      numero: organizations.socioFundadorNumero,
      desde: organizations.socioFundadorDesde,
      // "organizations"."…" por extenso: num select de uma tabela só o Drizzle
      // omite o nome da tabela, e `${organizations.id}` viraria `"id"` — que
      // dentro da subconsulta é o id do job (contagem zerada, 18/12/2026).
      concluidas: sql<number>`(
        select count(*) from jobs j
        where j.org_id = "organizations"."id" and j.type = 'matricula' and j.status = 'done'
          and j.completed_at >= "organizations"."socio_fundador_desde"
      )::int`,
      avaliadas: sql<number>`(
        select count(*) from jobs j
        where j.org_id = "organizations"."id" and j.type = 'matricula' and j.status = 'done'
          and j.completed_at >= "organizations"."socio_fundador_desde"
          and exists (
            select 1 from relatorio_avaliacoes a
            where a.job_id = j.id and a.confianca is not null
          )
      )::int`,
    })
    .from(organizations)
    .where(isNotNull(organizations.socioFundadorNumero))
    .orderBy(organizations.socioFundadorNumero)

  const porStatus = await db
    .select({ status: relatorioApontamentos.status, total: sql<number>`count(*)::int` })
    .from(relatorioApontamentos)
    .groupBy(relatorioApontamentos.status)

  return {
    apontamentos: apontamentos.map(({ apontamento, ...resto }) => ({ ...apontamento, ...resto })),
    fundadores,
    porStatus: Object.fromEntries(porStatus.map((s) => [s.status, s.total])),
  }
})
