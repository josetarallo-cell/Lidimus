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
//   --verificar  não escreve; sai com 1 se o tokens.css estiver defasado ou se
//                algum .vue/.css usar um apelido legado (ver APELIDO abaixo).

import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs'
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

// Apelidos legados que a fase 3 do rebrand (15/12/2026) apagou de lidimus.css:
// --ld-* da "Prancha Viva" e --color-*/--font-*/--space-* do "Modernista".
// Uma tela que volte a usá-los perde a cor ou a fonte sem erro nenhum (var()
// de nome inexistente vale vazio), então a verificação os procura. Os --ld-*
// estruturais (mono, sombra, ease, dur, z, largura) continuam valendo e não casam aqui.
const APELIDO =
  /var\(--(?:ld-(?!font-mono\b|shadow-|ease\b|dur-|z-|largura-)[a-z0-9-]+|color-[a-z0-9-]+|font-(?!texto\b)[a-z-]+|space-[a-z0-9-]+|rule(?:-fina)?|shadow-cartaz[a-z-]*|motion-[a-z-]+)\b/

function arquivosDoApp(dir, saida = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.nuxt', '.output', 'public'].includes(e.name)) continue
    const p = join(dir, e.name)
    if (e.isDirectory()) arquivosDoApp(p, saida)
    else if (/\.(vue|css)$/.test(e.name)) saida.push(p)
  }
  return saida
}

if (process.argv.includes('--verificar')) {
  const atual = existsSync(destino) ? readFileSync(destino, 'utf8') : ''
  if (atual !== css) {
    console.error('assets/css/tokens.css está defasado em relação a design-system/tokens.json. Rode `pnpm ds:tokens`.')
    process.exit(1)
  }
  const raiz = join(aqui, '..')
  const achados = []
  for (const arq of arquivosDoApp(raiz)) {
    readFileSync(arq, 'utf8').split(/\r?\n/).forEach((linha, i) => {
      const m = linha.match(APELIDO)
      if (m) achados.push(`${arq.slice(raiz.length + 1)}:${i + 1}  ${m[0]})`)
    })
  }
  if (achados.length) {
    console.error('Apelido legado em uso (troque pelo token do design system, ver DESIGN.md):')
    for (const a of achados) console.error('  ' + a)
    process.exit(1)
  }
  console.log('tokens.css em dia; nenhum apelido legado em uso.')
} else {
  writeFileSync(destino, css)
  console.log(`tokens.css gerado (${t.color.tokens.length} cores, ${temas.length} temas).`)
}
