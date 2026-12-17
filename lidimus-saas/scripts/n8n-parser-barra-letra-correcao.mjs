// Barra entre a letra e o número: o parser passa a ler "R/3/5.065, em".
//
// SOMENTE TRANSFORMAÇÃO — nenhum efeito colateral, nenhuma chamada de rede.
// Separado do publicador para que o mesmo texto que vai para o ar possa ser
// medido no corpus de OCR real antes de publicar (padrão do
// n8n-parser-prefixo-matricula-correcao.mjs).
//
// O caso (17/12/2026, execuções 12629 OCR / 12633 jurídico): a matrícula 5.065
// do 1º RI de Osasco, certidão inteira de 6 páginas, saiu "incompleta" com
// "falta o ato 3" e causa provável "páginas ausentes". O ato estava no texto. A
// ficha datilografada de 1980 traz "R.3/5.065, em 04 de novembro de 1980." e o
// OCR leu o ponto depois do R como barra:
//
//   R/3/5.065, em 04 de novembro de 1980.
//
// Nenhum dos padrões casava: o actPattern e o RE_CABECALHO aceitam só "-" ou "."
// entre a letra e o número, e o RE_ANCORA (letra ilegível) recusa número
// precedido de "/" para não ler "14/5.065" como ato 4. Sem o R.3, o relatório
// perdeu a venda de RAFAEL ANNUNZIATO para CEIR RIBEIRO DE CASTRO, que é o
// título dos alienantes do R.5.
//
// A barra entra só no resgate ancorado na matrícula (RE_CABECALHO), não no
// actPattern: "R/3" solto pode ser outra coisa, mas "R/3/5.065" numa certidão
// da 5.065 é cabeçalho de ato.

export function corrigirJsCode(js) {
  function trocar(de, para, rotulo) {
    if (!js.includes(de)) throw new Error('âncora não encontrada em Processar Atos e Coords: ' + rotulo)
    js = js.replace(de, para)
  }

  trocar(
    String.raw`  const RE_CABECALHO=new RegExp('\\b(R|AV|Av|r|av)\\s*[-.]?\\s*(\\d{1,3})(?:\\s*[-–—/1|]\\s*|\\s+)'+PREFIXO_MAT+padraoMat+'\\b','g');` + '\n',
    String.raw`  //
  // Na 5.065 do 1º RI de Osasco o OCR leu o ponto de "R.3/5.065" como barra
  // ("R/3/5.065, em"), e o ato sumiu. A barra entre a letra e o número só vale
  // aqui, com a própria matrícula logo depois servindo de âncora.
  const RE_CABECALHO=new RegExp('\\b(R|AV|Av|r|av)\\s*[-./]?\\s*(\\d{1,3})(?:\\s*[-–—/1|]\\s*|\\s+)'+PREFIXO_MAT+padraoMat+'\\b','g');` + '\n',
    'RE_CABECALHO do separador perdido',
  )

  return js
}
