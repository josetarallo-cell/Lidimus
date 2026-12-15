// E-mail de contato mostrado ao cliente: suporte, comercial, rodapé, selo BETA.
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
