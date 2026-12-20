// Membros Fundadores: o que o navegador e o servidor precisam dizer igual.
//
// Desde 20/12/2026 a vaga se garante assinando: o botão da página de planos
// leva ao cadastro e ao Stripe, que aplica o código promocional LIDIMUS001
// (cupom de 50%, vitalício, limitado a 30 resgates, só nos produtos Essencial e
// Profissional). Antes a vaga era reservada por e-mail, e o atrito do e-mail
// derrubava a conversão.
//
// O texto da autorização e a versão dela moram aqui pelo mesmo motivo do
// shared/termos.ts: a tela mostra o texto e o servidor grava a versão no
// registro. Se cada lado tivesse a sua cópia, o registro diria que a pessoa
// autorizou um texto diferente do que leu.

import { SOCIOS_FUNDADORES_VAGAS } from '@lidimus/db/feedback'

export const FUNDADORES_VAGAS = SOCIOS_FUNDADORES_VAGAS
export const FUNDADORES_DESCONTO = 0.5
export const FUNDADORES_PLANOS = ['Essencial', 'Profissional'] as const

export function planoDeFundador(nome: string | null | undefined): boolean {
  return !!nome && (FUNDADORES_PLANOS as readonly string[]).includes(nome)
}

// Autorização LGPD da avaliação de relatórios (docs/55, pendência 11).
//
// A avaliação guarda cópia do relatório e do texto lido, que trazem dados de
// terceiros, para melhorar o sistema. É uma finalidade nova, que a Política
// não cobria: a Lidimus só executava a análise, como operadora. Por isso o
// Membro Fundador autoriza antes de pagar, numa caixa própria, e a autorização
// fica registrada em terms_acceptances com esta versão.
//
// Texto da minuta da docs/35, com "Membro Fundador" e uma correção: a minuta
// prometia apagar tudo quando o fundador deixasse a oferta, e o sistema não
// faz isso sozinho (desmarcar mantém as avaliações). A Política descreve o
// que o código faz, então a promessa ficou com o que de fato acontece.
//
// Mudou o texto? Mude a versão. As autorizações antigas continuam apontando
// para o texto que a pessoa leu.
export const VERSAO_AUTORIZACAO_FUNDADOR = 'fundador-2026-12-20'
export const TEXTO_AUTORIZACAO_FUNDADOR =
  'Ao avaliar um relatório, o Membro Fundador autoriza a Lidimus a guardar a avaliação, os ' +
  'apontamentos e uma cópia do relatório e do texto extraído do documento avaliado, com a ' +
  'finalidade exclusiva de corrigir e aprimorar a leitura e a análise da plataforma. Esses ' +
  'dados não são compartilhados com terceiros nem usados para outra finalidade, e são ' +
  'excluídos a pedido do Membro Fundador ou junto com a conta.'

// Leva a autorização da tela até o /assinar, que a registra antes de abrir o
// checkout. Cookie, e não corpo de requisição, pelo mesmo motivo do aceite dos
// Termos: no caminho há a ida ao Google e redirecionamentos sem corpo.
export const COOKIE_AUTORIZACAO_FUNDADOR = 'ld_autorizacao_fundador'
