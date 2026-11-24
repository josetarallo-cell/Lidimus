// O "Salvar como PDF" do navegador sugere o nome do arquivo a partir do título
// da aba. Sem título próprio, todo laudo baixado saía "Relatório técnico de
// matrícula — Lidimus.pdf" e todo croqui "Croqui do terreno — Lidimus.pdf", e a
// pasta do cliente virava uma pilha de homônimos.
//
// A regra do nome ("Lidimus - matricula 43622") é a mesma do .docx e vive em
// @lidimus/docx (nomeLidimus); aqui só a troca do título durante a impressão.
import { nomeLidimus } from '@lidimus/docx'

/** Título da aba durante a impressão do relatório de matrícula. */
export function nomePdfMatricula(numero: unknown, quando?: Date | string | null): string {
  return nomeLidimus('matricula', numero, quando)
}

/** Título da aba durante a impressão do croqui; mesma regra do relatório. */
export function nomePdfCroqui(numero: unknown, quando?: Date | string | null): string {
  return nomeLidimus('croqui', numero, quando)
}

/**
 * Troca o título da aba só enquanto o diálogo de impressão está aberto.
 *
 * O `afterprint` devolve o título original. O useHead da página não é
 * reaplicado no meio do diálogo porque nada reativo muda enquanto ele está
 * aberto.
 */
export function imprimirComo(titulo: string) {
  const tituloOriginal = document.title
  document.title = titulo
  window.addEventListener('afterprint', () => (document.title = tituloOriginal), { once: true })
  window.print()
}
