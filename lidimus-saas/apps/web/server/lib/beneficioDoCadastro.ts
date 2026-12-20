import type { Db } from '@lidimus/db'
import { getOrgCreditBalance } from '@lidimus/db'
import { cortesiasDisponiveis } from './planAccess'

// Os fatos de que dependem os avisos ao assinante (shared/beneficioDoCadastro.ts):
// o saldo de agora e se a análise de cortesia ainda está de pé.
//
// A cortesia é contada sem IP de propósito. Estes avisos falam da organização
// como assinante, e assinante passa por cima do teto por endereço
// (cortesiasRestantes); perguntar com o IP de quem está no checkout, que ainda
// não assinou, esconderia uma cortesia que vai valer assim que o pagamento cair.
export async function fatosDoBeneficio(
  db: Db,
  orgId: string,
): Promise<{ saldo: number; cortesia: boolean }> {
  const [saldo, cortesias] = await Promise.all([
    getOrgCreditBalance(db, orgId),
    cortesiasDisponiveis(db, orgId),
  ])
  return { saldo, cortesia: cortesias > 0 }
}

// O plano tem a análise de matrícula na franquia? Mesma leitura de
// ferramentasDoPlano: a lista de ferramentas mora em `features`.
export function planoIncluiMatricula(plan: { features: { ferramentas?: string[] } | null }): boolean {
  return plan.features?.ferramentas?.includes('matricula') ?? false
}
