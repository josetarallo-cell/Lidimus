// Nome dos arquivos que o cliente baixa — PDF impresso pela tela e .docx montado
// pelo servidor seguem a mesma regra, e por isso ela mora aqui e não em cada ponta.
//
// O padrão pedido pelo cliente (23/11/2026) é o número da matrícula sem
// pontuação: a matrícula 43.622 vira "Lidimus - matricula 43622.pdf" (ou .docx).
// Sem número identificado, entra a data e hora só em dígitos. Sem acento de
// propósito: o nome passa por e-mail, WhatsApp e pasta de rede, e é nesses
// caminhos que "matrícula" vira "matr?cula".

export type TipoArquivo = 'matricula' | 'croqui' | 'lote'

/** "43.622" → "43622". Só letras e dígitos: nada que um sistema de arquivos recuse. */
function soNumero(numero: unknown): string {
  return String(numero ?? '').replace(/[^0-9A-Za-z]/g, '')
}

/**
 * Data e hora só em dígitos, no fuso do cartório: 23/11/2026 14:05 → "202611231405".
 *
 * Ano primeiro para que a pasta ordenada por nome fique em ordem cronológica.
 * Data inválida ou ausente cai na hora atual — o nome nunca sai vazio.
 */
export function carimboNumerico(quando: Date | string | null | undefined = new Date()): string {
  const data = quando ? new Date(quando) : new Date()
  const valida = Number.isNaN(data.getTime()) ? new Date() : data
  const partes = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'America/Sao_Paulo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(valida)
      .map((p) => [p.type, p.value]),
  )
  return `${partes.year}${partes.month}${partes.day}${partes.hour}${partes.minute}`
}

/**
 * Nome do arquivo, sem extensão: "Lidimus - matricula 43622".
 *
 * `quando` é a data da análise (ou do envio do lote), usada só quando não há
 * número — o lote não tem número próprio e sempre cai nela.
 */
export function nomeLidimus(tipo: TipoArquivo, numero: unknown, quando?: Date | string | null): string {
  return `Lidimus - ${tipo} ${soNumero(numero) || carimboNumerico(quando)}`
}
