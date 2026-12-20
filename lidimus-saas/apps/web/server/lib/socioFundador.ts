import { eq } from 'drizzle-orm'
import { organizations } from '@lidimus/db'
import type { Db } from '@lidimus/db'

// Sócio Fundador: quem decide se uma organização é fundadora (18/12/2026).
//
// A interface de feedback do relatório é só dos fundadores — a avaliação é a
// contrapartida do desconto, e o volume pequeno é o que permite triar cada
// apontamento à mão. Como em planAccess.ts, a decisão mora num lugar só: tela
// nenhuma decide sozinha, e esconder o botão não é a proteção — as rotas
// recusam de todo jeito.

export type SocioFundador = { numero: number; desde: Date }

export async function socioFundadorDaOrg(db: Db, orgId: string): Promise<SocioFundador | null> {
  const [org] = await db
    .select({
      numero: organizations.socioFundadorNumero,
      desde: organizations.socioFundadorDesde,
    })
    .from(organizations)
    .where(eq(organizations.id, orgId))
    .limit(1)
  if (!org?.numero || !org.desde) return null
  return { numero: org.numero, desde: org.desde }
}

export async function exigirSocioFundador(db: Db, orgId: string): Promise<SocioFundador> {
  const fundador = await socioFundadorDaOrg(db, orgId)
  if (!fundador) {
    throw createError({
      statusCode: 403,
      statusMessage: 'A avaliação de relatórios é exclusiva dos Membros Fundadores.',
    })
  }
  return fundador
}
