#!/usr/bin/env node
// Gera assets/css/tokens.css a partir de design-system/tokens.json.
//
// Por que existe (14/12/2026): a marca nova nasceu no design system "Lidimus"
// do Claude (https://claude.ai/artifact/CBpji3PdhbwnondxWrm8qn), e o tokens.json
// daqui é cópia fiel do de lá. Valor de cor, fonte, espaço e raio nunca é
// digitado à mão no CSS do app: muda-se o tokens.json (lá e aqui) e roda-se
// `pnpm ds:tokens`. O CSS gerado segue o mesmo formato do tokens.css do design
// system, para que os nomes (`--marinho`, `.titulo-1`...) sejam os mesmos que
// qualquer agente lê no README de lá.
//
// Uso: node design-system/gerar-tokens.mjs [--verificar]
//   --verificar  não escreve; sai com 1 se o tokens.css estiver defasado.

import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const aqui = dirname(fileURLToPath(import.meta.url))
const origem = join(aqui, 'tokens.json')
const destino = join(aqui, '..', 'assets', 'css', 'tokens.css')

const t = JSON.parse(readFileSync(origem, 'utf8'))
const temas = t.color.themes.map((x) => x.id)
const primeiro = temas[0]

const valorNoTema = (tok, tema) =>
  typeof tok.value === 'string' ? tok.value : (tok.value[tema] ?? tok.value[primeiro])

const kebab = (s) => s.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase())

const linhas = []
linhas.push(`/* ${t.name} — gerado de design-system/tokens.json por \`pnpm ds:tokens\`. NÃO EDITE À MÃO. */`)

// Cores: o primeiro tema é o :root; os outros entram por data-theme.
for (const tema of temas) {
  linhas.push(tema === primeiro ? `:root, [data-theme="${tema}"] {` : `[data-theme="${tema}"] {`)
  for (const tok of t.color.tokens) {
    // Token de valor único só precisa aparecer no primeiro tema.
    if (tema !== primeiro && typeof tok.value === 'string') continue
    linhas.push(`  --${tok.name}: ${valorNoTema(tok, tema)};`)
  }
  linhas.push('}')
}

// Espaço, raio e famílias tipográficas.
linhas.push(':root {')
for (const fam of ['spacing', 'radius', 'shadow']) {
  for (const tok of t[fam]?.tokens ?? []) linhas.push(`  --${tok.name}: ${tok.value};`)
}
for (const [chave, pilha] of Object.entries(t.type.families)) linhas.push(`  --font-${chave}: ${pilha};`)
linhas.push('}')

// Estilos de texto como classes, com os nomes do design system.
for (const grupo of t.type.groups) {
  for (const s of grupo.styles) {
    linhas.push(`.${s.name} {`)
    linhas.push(`  font-family: var(--font-${s.family ?? grupo.family});`)
    for (const k of ['fontSize', 'lineHeight', 'fontWeight', 'letterSpacing']) {
      if (s[k] !== undefined) linhas.push(`  ${kebab(k)}: ${s[k]};`)
    }
    linhas.push('}')
  }
}

const css = linhas.join('\n') + '\n'

if (process.argv.includes('--verificar')) {
  const atual = existsSync(destino) ? readFileSync(destino, 'utf8') : ''
  if (atual !== css) {
    console.error('assets/css/tokens.css está defasado em relação a design-system/tokens.json. Rode `pnpm ds:tokens`.')
    process.exit(1)
  }
  console.log('tokens.css em dia.')
} else {
  writeFileSync(destino, css)
  console.log(`tokens.css gerado (${t.color.tokens.length} cores, ${temas.length} temas).`)
}
