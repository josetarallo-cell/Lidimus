// Números no formato brasileiro: ponto separa milhar, vírgula separa decimal.
//
// Dois estragos chegavam ao relatório até 23/11/2026, e os dois apareceram de
// uma vez nas matrículas 43.617 a 43.621:
//
// 1. O `fmtArea` do lidimus-Doc fazia `String(v).replace('.', ',')`, que troca
//    só o PRIMEIRO ponto. Toda área de quatro dígitos para cima, já escrita
//    certo pela matrícula, saía estragada: "1.009,12" virava "1,009,12 m²", e
//    "108.003,00" virava "108,003,00 m²". De quebra, o sufixo " m²" ia colado
//    em cima da unidade que o próprio documento escreveu ("968,75m2 m²") e
//    rotulava hectare como metro quadrado ("110,8605ha m²").
//
// 2. O Document AI lê a vírgula datilografada como ponto: "1.078,67" chega
//    "1.078.67" e "R$ 1,47" chega "R$ 1.47". O corretor de leitura apontava, e
//    o usuário corrigia à mão, um por um.
//
// A regra que resolve o segundo sem estragar o primeiro: no Brasil o ponto só
// separa grupos de TRÊS dígitos. Um ponto seguido de 1, 2 ou 4+ dígitos no fim
// do número não pode ser milhar — é a vírgula decimal lida errado. Já "1.035"
// continua mil e trinta e cinco: três dígitos depois do ponto é milhar.
//
// O lidimus-Doc (n8n) tem uma cópia desta regra no `fmtArea` do nó Montar
// Documento. Mudou aqui, muda lá.

/** Agrupa a parte inteira de três em três: "385415" → "385.415". */
function agrupar(inteiro: string): string {
  const semZeros = inteiro.replace(/^0+(?=\d)/, '')
  return semZeros.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

/**
 * Reescreve um numeral no formato brasileiro, sem mudar a ordem de grandeza.
 *
 * Devolve `null` quando o que veio não é um numeral (tem letra, vem vazio).
 * Não inventa casas: "1.035" sai "1.035", não "1.035,00".
 */
export function numeroBr(bruto: unknown): string | null {
  const s = String(bruto ?? '').replace(/\s+/g, '')
  if (!/^\d[\d.,]*$/.test(s)) return null
  const limpo = s.replace(/[.,]+$/, '')

  let inteiro: string
  let decimal: string | null = null

  const ultimaVirgula = limpo.lastIndexOf(',')
  if (ultimaVirgula >= 0) {
    // Havendo vírgula, a última é a decimal, e tudo antes dela é milhar. Cobre
    // também a troca do OCR no meio do número ("17,525.225,23").
    inteiro = limpo.slice(0, ultimaVirgula).replace(/[.,]/g, '')
    decimal = limpo.slice(ultimaVirgula + 1)
  } else {
    const ultimoPonto = limpo.lastIndexOf('.')
    const cauda = ultimoPonto >= 0 ? limpo.slice(ultimoPonto + 1) : ''
    if (ultimoPonto >= 0 && cauda.length !== 3) {
      // "1.078.67", "26646.85", "110.8605": o último ponto é a vírgula lida errado.
      inteiro = limpo.slice(0, ultimoPonto).replace(/\./g, '')
      decimal = cauda
    } else {
      inteiro = limpo.replace(/\./g, '')
    }
  }

  if (!inteiro) inteiro = '0'
  return decimal ? `${agrupar(inteiro)},${decimal}` : agrupar(inteiro)
}

// O m² escrito de todos os jeitos que as matrículas do banco escrevem:
// "m2", "m²", "ms2", "mts2", "m.q.", "metros quadrados".
const RE_M2 = /^(?:m\.?\s*[²2]|ms\.?\s*[²2]|mts?\.?\s*[²2]|m\.?\s*q\.?|metros?\s+quadrados?)\.?$/i
const RE_HA = /^(?:ha|has|hectares?)\.?$/i

/**
 * Área pronta para exibir: "1.009,12m2" → "1.009,12 m²".
 *
 * Unidade que não é m² nem hectare sai como o documento escreveu ("232,3 hs",
 * "2 alqueires") — trocar por m² seria afirmar uma medida que ninguém mediu.
 * O que não tem forma de número (texto livre, "a apurar") volta intacto.
 */
export function formatarArea(bruto: unknown): string | null {
  const s = String(bruto ?? '').trim()
  if (!s) return null

  const m = s.match(/^(\d[\d.,\s]*?)\s*([A-Za-zÀ-ÿ²][A-Za-zÀ-ÿ²2.\s]*)?$/)
  const numero = m ? numeroBr(m[1]) : null
  if (!m || !numero) return s

  const unidade = (m[2] ?? '').trim()
  if (!unidade || RE_M2.test(unidade)) return `${numero} m²`
  if (RE_HA.test(unidade)) return `${numero} ha`
  return `${numero} ${unidade}`
}

/**
 * A área do imóvel como a tela e o Word mostram.
 *
 * Parte do valor bruto (`area_total_m2`), e não do `area_total_display` que o
 * lidimus-Doc grava: assim os relatórios emitidos antes da correção também saem
 * certos na releitura. O display só entra quando o bruto falta.
 */
export function areaDoImovel(
  imovel: Record<string, unknown> | null | undefined,
  qual: 'total' | 'construida',
): string | null {
  const bruto = imovel?.[`area_${qual}_m2`]
  const exibido = imovel?.[`area_${qual}_display`]
  return formatarArea(bruto) ?? (String(exibido ?? '').trim() || null)
}
