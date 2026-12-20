// E-mail de contato mostrado ao cliente: comercial e Termos (suporte: EMAIL_SUPORTE, abaixo).
// Desde 15/12/2026 é o endereço do domínio próprio (antes, um Gmail pessoal).
//
// Era o mesmo literal repetido em sete componentes. Mora aqui para que a troca
// por um endereço do domínio próprio (docs/27-troca-de-dominio.md) seja uma
// linha, e não uma caça a mailto espalhado pelo app.
export const EMAIL_CONTATO = 'contato@lidimus.com.br'

// Assunto e corpo chegam já codificados (percent-encoding), como estavam nos
// links originais — assim a troca não altera nenhum texto que o cliente vê.
export function mailtoContato(assunto: string, corpo = ''): string {
  return `mailto:${EMAIL_CONTATO}?subject=${assunto}${corpo ? `&body=${corpo}` : ''}`
}

// Desde 19/12/2026 o suporte técnico (selo BETA, falha de análise, rodapé do
// painel, "Ficou alguma dúvida?" das docs) tem caixa própria, separada do
// contato comercial e dos Termos, que seguem em EMAIL_CONTATO.
export const EMAIL_SUPORTE = 'suporte@lidimus.com.br'

// Link de login do portal do cliente do Stripe (modo real), criado no painel em
// Configurações → Billing → Portal do cliente. Desde 20/12/2026 a página de
// Assinatura o mostra para o cliente acompanhar faturas e recibos. Ao contrário
// do botão "Gerenciar assinatura" (/api/billing/portal), não depende de
// stripeCustomerId nem de assinatura ativa: o cliente entra com o e-mail da
// cobrança e recebe um código. Por isso serve também a quem já cancelou. No
// sandbox (área restrita do Stripe) o link continua sendo o da conta real.
export const STRIPE_PORTAL_LOGIN_URL = 'https://billing.stripe.com/p/login/cNi5kE7wG3l68o6c8XgnK00'

export function mailtoSuporte(assunto: string, corpo = ''): string {
  return `mailto:${EMAIL_SUPORTE}?subject=${assunto}${corpo ? `&body=${corpo}` : ''}`
}
