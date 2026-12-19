import { z } from 'zod'
import { eq, sql } from 'drizzle-orm'
import { organizations, SOCIOS_FUNDADORES_VAGAS } from '@lidimus/db'
import { useDb } from '../../../../lib/db'
import { requirePlatformAdmin } from '../../../../lib/requirePlatformAdmin'

// Marca (ou desmarca) uma organização como Sócia Fundadora (18/12/2026).
//
// A vaga é escolhida pelo admin, de 1 a 30, e o índice único do banco impede
// duas organizações na mesma vaga. `desde` só é gravado na primeira marcação:
// trocar a vaga de quem já é fundador não zera a contagem da contrapartida.
// Desmarcar apaga os dois; as avaliações já feitas continuam no banco.
const bodySchema = z.object({
  numero: z.number().int().min(1).max(SOCIOS_FUNDADORES_VAGAS).nullable(),
})

export default defineEventHandler(async (event) => {
  requirePlatformAdmin(event)
  const db = useDb()

  const orgId = getRouterParam(event, 'orgId')
  if (!orgId) throw createError({ statusCode: 400 })

  // readValidatedBody: entrada inválida é 400, não 500.
  const { numero } = await readValidatedBody(event, (b) => bodySchema.parse(b ?? {}))

  try {
    const [org] = await db
      .update(organizations)
      .set(
        numero === null
          ? { socioFundadorNumero: null, socioFundadorDesde: null }
          : {
              socioFundadorNumero: numero,
              socioFundadorDesde: sql`coalesce(${organizations.socioFundadorDesde}, now())`,
            },
      )
      .where(eq(organizations.id, orgId))
      .returning({
        numero: organizations.socioFundadorNumero,
        desde: organizations.socioFundadorDesde,
      })
    if (!org) throw createError({ statusCode: 404, statusMessage: 'Organização não encontrada.' })
    return { ok: true, ...org }
  } catch (err: unknown) {
    // O Drizzle 0.45 embrulha o erro do Postgres (DrizzleQueryError): o código
    // vem em `cause`. Medido em 18/12/2026 — conferir só `err.code` deixava a
    // vaga ocupada sair como 500.
    const e = err as { code?: string; cause?: { code?: string } }
    if ((e?.code ?? e?.cause?.code) === '23505') {
      throw createError({ statusCode: 409, statusMessage: `A vaga ${numero} já é de outra organização.` })
    }
    throw err
  }
})
