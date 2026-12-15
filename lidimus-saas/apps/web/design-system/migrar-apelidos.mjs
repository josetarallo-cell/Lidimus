#!/usr/bin/env node
// Troca os apelidos legados (--ld-* da "Prancha Viva" e --color-*/--font-*/
// --space-* do "Modernista") pelos nomes do design system Lidimus, arquivo a
// arquivo. É a parte mecânica da fase 2 do rebrand de 14/12/2026 (DESIGN.md):
// o valor que a tela mostra não muda, porque cada apelido já resolvia para o
// mesmo token em assets/css/lidimus.css. O que muda é que a tela deixa de
// depender dos apelidos, e a fase 3 pode apagá-los.
//
// Ficam de fora, de propósito, os tokens estruturais que o design system não
// tem: --ld-font-mono, --ld-shadow-*, --ld-ease, --ld-dur-*, --ld-z-* e
// --ld-largura-*. O DESIGN.md os nomeia e eles sobrevivem à fase 3.
//
// O ajuste de layout (caixa-alta, réguas de 2px, cantos retos) não é mecânico
// e continua sendo feito à mão, tela a tela.
//
// Uso: node design-system/migrar-apelidos.mjs <arquivo.vue> [...] [--dry-run]

import { readFileSync, writeFileSync } from 'node:fs'

const MIX = (token, pct, base = 'fundo-elevado') => `color-mix(in srgb, var(--${token}) ${pct}%, var(--${base}))`
const SUPERFICIE = 'color-mix(in srgb, var(--linha) 40%, var(--fundo))'

// var(--apelido) → expressão nova. A ordem importa só para prefixos comuns,
// e por isso a troca casa o nome inteiro (ver regex abaixo).
const TROCAS = {
  // "A Prancha Viva"
  'ld-verde': 'var(--petroleo)',
  'ld-verde-profundo': 'var(--marinho)',
  'ld-verde-selo': MIX('petroleo', 10),
  'ld-tinta': 'var(--texto)',
  'ld-tinta-suave': 'var(--texto-suave)',
  'ld-papel': 'var(--fundo)',
  'ld-bancada': SUPERFICIE,
  'ld-filete': 'var(--linha)',
  'ld-carimbo': 'var(--perigo)',
  'ld-carimbo-tinta': 'var(--perigo)',
  'ld-carimbo-selo': MIX('perigo', 9),
  'ld-ocre': 'var(--alerta)',
  'ld-ocre-selo': MIX('alerta', 8),
  'ld-folha': 'var(--fundo-elevado)',
  'ld-anil': 'var(--marinho)',
  'ld-certidao-papel': 'var(--fundo)',
  'ld-certidao-conteudo': MIX('petroleo', 6),
  'ld-certidao-filete': 'var(--linha)',
  'ld-font-serif': 'var(--font-texto)',
  'ld-font-sans': 'var(--font-texto)',
  'ld-space-xs': 'var(--espaco-1)',
  'ld-space-sm': 'var(--espaco-2)',
  'ld-space-md': 'var(--espaco-4)',
  'ld-space-lg': 'var(--espaco-6)',
  'ld-space-xl': 'calc(var(--espaco-8) + var(--espaco-2))',
  'ld-space-2xl': 'calc(var(--espaco-8) * 2)',
  'ld-r-xs': 'var(--raio-de-canto)',
  'ld-r-sm': 'var(--raio-de-canto)',
  'ld-r-md': 'var(--raio-cartao)',
  // "Modernista"
  'color-bg': 'var(--fundo)',
  'color-surface': SUPERFICIE,
  'color-text': 'var(--texto)',
  'color-text-muted': 'var(--texto-suave)',
  'color-accent': 'var(--petroleo)',
  'color-divider': 'var(--linha)',
  'color-accent-100': MIX('petroleo', 8),
  'color-accent-300': MIX('petroleo', 30),
  'color-accent-400': MIX('petroleo', 55),
  'color-accent-500': MIX('petroleo', 80),
  'color-accent-600': 'var(--marinho)',
  'color-accent-700': 'var(--marinho)',
  'color-accent-800': 'var(--marinho)',
  'color-accent-900': 'var(--marinho)',
  'color-folha': 'var(--fundo-elevado)',
  'font-heading': 'var(--font-texto)',
  'font-body': 'var(--font-texto)',
  'font-cond': 'var(--font-texto)',
  'font-mono': 'var(--ld-font-mono)',
  'space-xs': 'var(--espaco-1)',
  'space-sm': 'var(--espaco-2)',
  'space-md': 'var(--espaco-4)',
  'space-lg': 'var(--espaco-6)',
  'space-xl': 'calc(var(--espaco-8) + var(--espaco-2))',
  'space-2xl': 'calc(var(--espaco-8) * 2)',
  // A régua grossa e a sombra sólida eram do Cartaz; a marca nova é plana e fina.
  rule: '1px',
  'rule-fina': '1px',
  'shadow-cartaz': 'none',
  'shadow-cartaz-curto': 'none',
  'motion-ease': 'var(--ld-ease)',
  'motion-dur': 'var(--ld-dur-estado)',
  'motion-dur-superficie': 'var(--ld-dur-superficie)',
}

const args = process.argv.slice(2)
const ensaio = args.includes('--dry-run')
const arquivos = args.filter((a) => !a.startsWith('--'))
if (!arquivos.length) {
  console.error('uso: node design-system/migrar-apelidos.mjs <arquivo> [...] [--dry-run]')
  process.exit(2)
}

const nomes = Object.keys(TROCAS).sort((a, b) => b.length - a.length).map((n) => n.replace(/-/g, '\\-'))
const re = new RegExp(`var\\(--(${nomes.join('|')})\\)`, 'g')

// Texto em `color-mix(--texto N%, transparent)` era o jeito do Modernista de
// fazer o cinza; o design system tem o tom pronto. Só na propriedade `color`:
// em `background` a mesma expressão é um véu translúcido (o backdrop de um
// modal), e trocar por um tom sólido apagaria a tela de trás.
const reCinza = /(^|[;{\s])(color:\s*)color-mix\(in srgb, var\(--texto\) (5\d|6\d|7\d|8\d)%, transparent\)/gm

let total = 0
for (const arq of arquivos) {
  const orig = readFileSync(arq, 'utf8')
  let n = 0
  let s = orig.replace(re, (_, nome) => {
    n++
    return TROCAS[nome]
  })
  s = s.replace(reCinza, (_, antes, prop) => {
    n++
    return `${antes}${prop}var(--texto-suave)`
  })
  total += n
  const resto = (s.match(/var\(--(ld-(?!font-mono|shadow-|ease|dur-|z-|largura-)[a-z0-9-]+|color-[a-z0-9-]+|font-(heading|body|cond|mono)|space-[a-z0-9]+)\)/g) || [])
  console.log(`${n.toString().padStart(4)} trocas  ${arq}${resto.length ? `  (sobrou: ${[...new Set(resto)].join(' ')})` : ''}`)
  if (!ensaio && s !== orig) writeFileSync(arq, s)
}
console.log(`${total} trocas${ensaio ? ' (ensaio, nada gravado)' : ''}`)
