import { eq, sql } from 'drizzle-orm'
import { relatorioApontamentos, relatorioAvaliacoes } from '@lidimus/db'
import { useDb } from '../../../../lib/db'
import { requirePlatformAdmin } from '../../../../lib/requirePlatformAdmin'

// O texto lido do documento, copiado na avaliação, para conferir o
// apontamento lado a lado com o que a matrícula diz. Sob demanda porque pode
// ter centenas de KB.
export default defineEventHandler(async (event) => {
  requirePlatformAdmin(event)
  const db = useDb()
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400 })

  const [linha] = await db
    .select({ texto: sql<string | null>`${relatorioAvaliacoes.contexto}->>'textoOcr'` })
    .from(relatorioApontamentos)
    .innerJoin(relatorioAvaliacoes, eq(relatorioAvaliacoes.id, relatorioApontamentos.avaliacaoId))
    .where(eq(relatorioApontamentos.id, id))
    .limit(1)
  if (!linha) throw createError({ statusCode: 404, statusMessage: 'Apontamento não encontrado.' })
  return { texto: linha.texto }
})
