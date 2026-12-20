// Oferta de lançamento "Membros Fundadores" (18/12/2026; até 20/12/2026 se
// chamava "Sócios Fundadores" ao cliente): as 30 primeiras assinaturas do
// Essencial e do Profissional pagam metade do preço enquanto a assinatura
// estiver ativa. A única contrapartida é o Membro Fundador dar o feedback das
// análises que fizer, para a melhoria do sistema.
//
// Nome ao cliente: "Membro Fundador". Identificadores, colunas
// (socio_fundador_*) e a API continuam com "socio".
//
// Desde 20/12/2026 a vaga se garante assinando. Os botões da faixa de
// fundadores levam a /assinar?…&fundador=1, que passa pelo cadastro e aplica o
// cupom LIDIMUS001 no Stripe; a primeira fatura paga dá a vaga numerada
// (server/lib/vagasFundador.ts). Antes a vaga era reservada por e-mail, e o
// e-mail atrapalhava a conversão. Os números e o texto da autorização moram em
// shared/fundadores.ts, que o servidor também lê.

import { FUNDADORES_DESCONTO, FUNDADORES_PLANOS, FUNDADORES_VAGAS } from '~/shared/fundadores'

export { FUNDADORES_DESCONTO, FUNDADORES_PLANOS, FUNDADORES_VAGAS }

// "50%", para o texto ao cliente.
export const FUNDADORES_DESCONTO_TXT = `${Math.round(FUNDADORES_DESCONTO * 100)}%`

export function precoFundador(preco: number): number {
  return Math.round(preco * (1 - FUNDADORES_DESCONTO) * 100) / 100
}

// Destino dos botões "Membro Fundador": rota de servidor, como o "Assinar"
// comum (links com `external`, porque o roteador do Nuxt não a conhece).
export function linkFundador(nome: string, ciclo: CicloPlano): string {
  return `/assinar?${new URLSearchParams({ plano: nome, ciclo, fundador: '1' }).toString()}`
}

// "Restam 12 de 30 vagas", "Resta 1 vaga", "Vagas esgotadas".
export function vagasTxt(restantes: number, total: number = FUNDADORES_VAGAS): string {
  if (restantes <= 0) return 'Vagas esgotadas'
  if (restantes === 1) return `Resta 1 de ${total} vagas`
  return `Restam ${restantes} de ${total} vagas`
}
