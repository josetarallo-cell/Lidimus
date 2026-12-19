import { z } from 'zod'
import { eq } from 'drizzle-orm'
import {
  FEEDBACK_CATEGORIAS,
  FEEDBACK_DESTINOS,
  FEEDBACK_STATUS,
  chavesDe,
  relatorioApontamentos,
} from '@lidimus/db'
import { useDb } from '../../../lib/db'
import { requirePlatformAdmin } from '../../../lib/requirePlatformAdmin'

// Triagem de um apontamento. A categoria pode ser corrigida pela equipe (o
// fundador escolheu "leitura" e era classificação), mas o que ele escreveu —
// valor correto, trecho, fundamento — não muda: é o depoimento dele.
const texto = (max: number) =>
  z.string().trim().max(max).nullable().optional().transform((v) => (v === undefined ? undefined : v || null))

const bodySchema = z.object({
  status: z.enum(chavesDe(FEEDBACK_STATUS)).optional(),
  destino: z.enum(chavesDe(FEEDBACK_DESTINOS)).nullable().optional(),
  categoria: z.enum(chavesDe(FEEDBACK_CATEGORIAS)).optional(),
  notaInterna: texto(4000),
  refCorrecao: texto(500),
  respostaAoFundador: texto(2000),
})

const FINAIS = new Set(['corrigido', 'nao_procede'])

export default defineEventHandler(async (event) => {
  const admin = requirePlatformAdmin(event)
  const db = useDb()
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400 })

  const dados = await readValidatedBody(event, (b) => bodySchema.parse(b ?? {}))

  const set: Partial<typeof relatorioApontamentos.$inferInsert> = { triadoPor: admin.id, updatedAt: new Date() }
  for (const [k, v] of Object.entries(dados)) if (v !== undefined) (set as Record<string, unknown>)[k] = v
  if (dados.status) set.resolvidoEm = FINAIS.has(dados.status) ? new Date() : null

  const [apontamento] = await db
    .update(relatorioApontamentos)
    .set(set)
    .where(eq(relatorioApontamentos.id, id))
    .returning()
  if (!apontamento) throw createError({ statusCode: 404, statusMessage: 'Apontamento não encontrado.' })
  return { apontamento }
})
