import { and, eq } from 'drizzle-orm'
import { relatorioApontamentos } from '@lidimus/db'
import { useDb } from '../../lib/db'
import { requireAuth } from '../../lib/requireAuth'
import { apontamentoDoUsuario } from '../../lib/feedbackSchemas'

// Retira um apontamento enviado por engano — só enquanto está "novo". O status
// entra no WHERE para que a triagem que começou no meio do caminho vença.
export default defineEventHandler(async (event) => {
  const user = requireAuth(event)
  const db = useDb()
  const id = getRouterParam(event, 'id')
  if (!id) throw createError({ statusCode: 400 })

  const linha = await apontamentoDoUsuario(db, id, user.id)
  if (!linha) throw createError({ statusCode: 404, statusMessage: 'Apontamento não encontrado.' })

  const apagados = await db
    .delete(relatorioApontamentos)
    .where(and(eq(relatorioApontamentos.id, id), eq(relatorioApontamentos.status, 'novo')))
    .returning({ id: relatorioApontamentos.id })
  if (!apagados.length) {
    throw createError({ statusCode: 409, statusMessage: 'Este apontamento já está em análise e não pode mais ser retirado.' })
  }
  return { ok: true }
})
