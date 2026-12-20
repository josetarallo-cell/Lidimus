// Oferta de lançamento "Sócios Fundadores" (18/12/2026): as 30 primeiras
// assinaturas do Essencial e do Profissional pagam metade do preço enquanto a
// assinatura estiver ativa. A única contrapartida é o Sócio Fundador dar o
// feedback das análises que fizer, para a melhoria do sistema.
//
// Nome ao cliente: "Membro Fundador" desde 20/12/2026 (antes, "Sócio
// Fundador"). Só o texto visível mudou: identificadores, colunas
// (socio_fundador_*) e a API continuam com "socio". Texto novo que o cliente
// leia usa sempre "Membro Fundador".
//
// A landing (seção de planos) e o modal BETA anunciam a mesma oferta. Os
// números moram aqui para que os dois nunca digam coisas diferentes: mudar as
// vagas ou o desconto é uma linha.
//
// É só vitrine. A assinatura paga abriu em 19/12/2026, mas o desconto não
// existe no Stripe nem em packages/db/src/credits.ts: o checkout cobra o preço
// cheio, e por isso a landing pede para reservar a vaga ANTES de assinar. O
// cupom vitalício (duration "forever") e o limite de 30 resgates ainda precisam
// nascer lá.

import { SOCIOS_FUNDADORES_VAGAS } from '@lidimus/db/feedback'
import { mailtoContato } from './contato'

// O número de vagas vem do pacote do banco porque o servidor também o usa (teto
// da vaga que o admin pode dar a uma organização).
export const FUNDADORES_VAGAS = SOCIOS_FUNDADORES_VAGAS
export const FUNDADORES_DESCONTO = 0.5
export const FUNDADORES_PLANOS = ['Essencial', 'Profissional'] as const

// "50%", para o texto ao cliente.
export const FUNDADORES_DESCONTO_TXT = `${Math.round(FUNDADORES_DESCONTO * 100)}%`

export function precoFundador(preco: number): number {
  return Math.round(preco * (1 - FUNDADORES_DESCONTO) * 100) / 100
}

export const fundadoresMailto = mailtoContato(
  'Quero%20ser%20Membro%20Fundador%20da%20Lidimus',
  'Ol%C3%A1%2C%20quero%20reservar%20uma%20vaga%20de%20Membro%20Fundador.%0APlano%20de%20interesse%20(Essencial%20ou%20Profissional)%3A%20%0ANome%3A%20%0AProfiss%C3%A3o%3A%20%0AEscrit%C3%B3rio%2Fempresa%3A%20',
)
