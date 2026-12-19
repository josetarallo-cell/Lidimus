import { and, eq } from 'drizzle-orm'
import { apontamentoEditavel, categoriasDoLugar, relatorioApontamentos } from '@lidimus/db'
import type { FeedbackSecao } from '@lidimus/db'
import { useDb } from '../../lib/db'
import { requireAuth } from '../../lib/requireAuth'
import { exigirSocioFundador } from '../../lib/socioFundador'
import {
  apontamentoCamposSchema,
  apontamentoDoUsuario,
  apontamentoParaFundador,
} from '../../lib/feedbackSchemas'

// Corrige um apontamento enquanto ninguém da equipe o tocou. Depois da triagem
// ele é prova de um caso e não muda mais (apontamentoEditavel).
export default defineEventHandler(async (event) => {
  const user = requireAuth(event)
  const db = useDb()
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400 })

  const linha = await apontamentoDoUsuario(db, id, user.id)
  if (!linha) throw createError({ statusCode: 404, statusMessage: 'Apontamento não encontrado.' })
  await exigirSocioFundador(db, linha.avaliacao.orgId)
  if (!apontamentoEditavel(linha.apontamento.status)) {
    throw createError({ statusCode: 409, statusMessage: 'Este apontamento já está em análise e não pode mais mudar.' })
  }

  const dados = await readValidatedBody(event, apontamentoCamposSchema.parse)
  const { secao, referencia } = linha.apontamento
  if (!categoriasDoLugar(secao as FeedbackSecao, referencia).includes(dados.categoria)) {
    throw createError({ statusCode: 400, statusMessage: 'Categoria não se aplica a este item.' })
  }

  const [apontamento] = await db
    .update(relatorioApontamentos)
    .set({ ...dados, updatedAt: new Date() })
    // O status no WHERE: se a triagem começou entre a leitura e esta escrita,
    // ela vence.
    .where(and(eq(relatorioApontamentos.id, id), eq(relatorioApontamentos.status, 'novo')))
    .returning()
  if (!apontamento) {
    throw createError({ statusCode: 409, statusMessage: 'Este apontamento já está em análise e não pode mais mudar.' })
  }

  return { apontamento: apontamentoParaFundador(apontamento) }
})
