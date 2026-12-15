<script setup lang="ts">
const route = useRoute()
const jobId = ref(route.params.id as string)
const { job } = useJobPoller(jobId)

const result = computed(() => job.value?.result as Record<string, any> | undefined)

const processando = computed(
  () => !job.value || (job.value.status !== 'done' && job.value.status !== 'error'),
)

// O guilhoché de segurança forra o corpo da página (ver lidimus.css); a folha do
// memorial repousa limpa sobre ele. Entra junto com o memorial: durante a espera
// não há folha, e o papel verde brigaria com a tela de espera.
useHead({
  title: 'Memorial descritivo — Lidimus',
  bodyAttrs: { class: computed(() => (processando.value ? '' : 'ld-pagina-certidao')) },
})

// O pipeline do KML não reporta etapa; a espera se conta pelo que ele faz.
// Medida em produção: mediana 48s.
const TITULOS_ESPERA: Record<string, string> = { _: 'Redigindo o memorial' }
const MENSAGENS_ESPERA: Record<string, string[]> = {
  _: [
    'Lendo os pontos do arquivo',
    'Calculando distâncias e azimutes',
    'Conferindo o fechamento do perímetro',
    'Redigindo o memorial descritivo',
  ],
}

const protocolo = computed(() => String(jobId.value ?? '').slice(0, 8).toUpperCase())

const emitidoEm = computed(() => {
  const ts = job.value?.completedAt as string | undefined
  return ts
    ? new Date(ts).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
    : '—'
})

// Croqui do terreno: desenha o polígono real a partir das coordenadas UTM
// já calculadas no memorial (utm_e/utm_n são planas, então plotam direto sem
// projeção esférica) — mesmo padrão visual do "mapa" da landing page.
const CROQUI_VIEWBOX = { w: 160, h: 120, pad: 16 }

const croqui = computed(() => {
  const vertices = result.value?.vertices as
    | Array<{ utm_e: number; utm_n: number; label?: string }>
    | undefined
  if (!vertices?.length) return null
  if (vertices.some((v) => typeof v.utm_e !== 'number' || typeof v.utm_n !== 'number')) return null

  const xs = vertices.map((v) => v.utm_e)
  const ys = vertices.map((v) => v.utm_n)
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minY = Math.min(...ys)
  const maxY = Math.max(...ys)
  const spanX = maxX - minX || 1
  const spanY = maxY - minY || 1

  const { w, h, pad } = CROQUI_VIEWBOX
  const scale = Math.min((w - pad * 2) / spanX, (h - pad * 2) / spanY)
  const offX = (w - spanX * scale) / 2
  const offY = (h - spanY * scale) / 2

  const pontos = vertices.map((v) => ({
    x: offX + (v.utm_e - minX) * scale,
    // eixo Y invertido: norte (utm_n maior) fica no topo, como num mapa
    y: h - (offY + (v.utm_n - minY) * scale),
  }))

  // Frente do imóvel: por convenção do levantamento, o vértice P-01 é o marco
  // da frente, então o lado P-01→P-02 confronta com o logradouro informado.
  // A linha e o rótulo da rua ficam deslocados para fora do polígono, ao
  // longo desse lado.
  let frente: {
    linhaAttr: string
    labelX: number
    labelY: number
    angulo: number
  } | null = null
  if (pontos.length >= 2) {
    const [p1, p2] = pontos
    const dx = p2.x - p1.x
    const dy = p2.y - p1.y
    const comprimento = Math.hypot(dx, dy) || 1
    let nx = -dy / comprimento
    let ny = dx / comprimento

    // A normal aponta para fora do polígono: escolhe o sentido que se afasta
    // do centroide dos vértices.
    const cx = pontos.reduce((s, p) => s + p.x, 0) / pontos.length
    const cy = pontos.reduce((s, p) => s + p.y, 0) / pontos.length
    const midX = (p1.x + p2.x) / 2
    const midY = (p1.y + p2.y) / 2
    if (nx * (midX - cx) + ny * (midY - cy) < 0) {
      nx = -nx
      ny = -ny
    }

    const offsetLinha = 5
    const lx1 = p1.x + nx * offsetLinha
    const ly1 = p1.y + ny * offsetLinha
    const lx2 = p2.x + nx * offsetLinha
    const ly2 = p2.y + ny * offsetLinha

    // Ângulo do texto: acompanha o lado, mas nunca fica de cabeça para baixo.
    let angulo = (Math.atan2(dy, dx) * 180) / Math.PI
    if (angulo > 90) angulo -= 180
    else if (angulo < -90) angulo += 180

    frente = {
      linhaAttr: `${lx1.toFixed(1)},${ly1.toFixed(1)} ${lx2.toFixed(1)},${ly2.toFixed(1)}`,
      labelX: (lx1 + lx2) / 2 + nx * 7,
      labelY: (ly1 + ly2) / 2 + ny * 7,
      angulo,
    }
  }

  return {
    pontos,
    pontosAttr: pontos.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
    frente,
  }
})

const ruaFrente = computed(() => {
  const r = result.value?.logradouro
  return typeof r === 'string' && r.trim() ? r.trim() : ''
})

const arquivoOriginal = computed(() => {
  const meta = job.value?.inputMeta as Record<string, any> | undefined
  return meta?.originalName ?? 'poligonal.kml'
})

// ── Estrutura do memorial ────────────────────────────────────────────────
// O modelo devolve o memorial como um bloco de texto único, com seções
// numeradas ("1. IDENTIFICAÇÃO DO IMÓVEL", "2. DESCRIÇÃO DOS VÉRTICES"...).
// Quebramos esse bloco em seções para dar a cada uma seu próprio tratamento
// tipográfico; se o formato fugir do esperado, caímos no texto corrido.
type SecaoMemorial = { titulo: string; corpo: string }

const secoes = computed<SecaoMemorial[]>(() => {
  const texto = result.value?.memorial_descritivo
  if (typeof texto !== 'string' || !texto.trim()) return []
  const out: SecaoMemorial[] = []
  let atual: SecaoMemorial | null = null
  // Cabeçalho de seção: "N. TÍTULO" — exige letra no início do título para não
  // confundir com uma linha de coordenada ("1.234,56").
  const reHeader = /^\s*\d+\.\s+([A-Za-zÀ-ÿ].*?)\s*$/
  for (const linha of texto.split(/\r?\n/)) {
    const m = linha.match(reHeader)
    if (m) {
      if (atual) out.push(atual)
      atual = { titulo: m[1].trim(), corpo: '' }
    } else if (atual) {
      atual.corpo += (atual.corpo ? '\n' : '') + linha
    }
    // linhas antes da 1ª seção (ex.: o título "MEMORIAL DESCRITIVO") caem fora
  }
  if (atual) out.push(atual)
  return out.map((s) => ({ ...s, corpo: s.corpo.replace(/^\n+|\n+$/g, '') }))
})

const acharSecao = (re: RegExp) => secoes.value.find((s) => re.test(s.titulo))
const secIdentificacao = computed(() => acharSecao(/identifica/i))
const secVertices = computed(() => acharSecao(/v[eé]rtice/i))
const secPerimetro = computed(() => acharSecao(/per[ií]metro/i))
const secResumo = computed(() => acharSecao(/resumo/i))
const secEncerramento = computed(() => acharSecao(/encerra/i))

// A "Identificação do imóvel" vira um cartão chave→valor no cabeçalho.
const identLinhas = computed(() =>
  (secIdentificacao.value?.corpo ?? '')
    .split(/\r?\n/)
    .filter((l) => l.trim())
    .map((l) => {
      const i = l.indexOf(':')
      return i === -1
        ? { chave: '', valor: l.trim() }
        : { chave: l.slice(0, i).trim(), valor: l.slice(i + 1).trim() }
    }),
)

// A narrativa do perímetro é o destaque cartorial; prefere a seção parseada,
// mas aceita o campo dedicado `descricao_perimetro` quando disponível.
const perimetroTexto = computed(() => {
  if (secPerimetro.value?.corpo) return secPerimetro.value.corpo
  const dp = result.value?.descricao_perimetro
  return typeof dp === 'string' ? dp.trim() : ''
})

// Seções fora das categorias conhecidas — renderizadas ao fim como notas,
// para nunca descartar conteúdo do memorial.
const secoesExtras = computed(() =>
  secoes.value.filter(
    (s) => !/identifica|v[eé]rtice|per[ií]metro|resumo|encerra/i.test(s.titulo),
  ),
)

const copiado = ref(false)
async function copiarMemorial() {
  if (!result.value?.memorial_descritivo) return
  await navigator.clipboard.writeText(String(result.value.memorial_descritivo))
  copiado.value = true
  setTimeout(() => (copiado.value = false), 2000)
}

function exportarPdf() {
  window.print()
}
</script>

<template>
  <div>
    <!-- Barra de ações -->
    <div class="acoes print-hidden">
      <NuxtLink to="/dashboard" class="ld-btn ld-btn--ghost">← Painel</NuxtLink>
      <template v-if="job?.status === 'done' && result?.memorial_descritivo">
        <button class="ld-btn ld-btn--secondary acoes-copiar" @click="copiarMemorial">
          {{ copiado ? 'Copiado ✓' : 'Copiar texto' }}
        </button>
        <button class="ld-btn ld-btn--primary" @click="exportarPdf">Exportar PDF</button>
      </template>
    </div>

    <!-- Processando -->
    <EstadoProcessando
      v-if="processando"
      :job="job"
      :titulos="TITULOS_ESPERA"
      :mensagens="MENSAGENS_ESPERA"
      estimativa="cerca de 1 minuto"
      :limite-atraso="180"
    />

    <!-- Erro -->
    <PranchaFalha
      v-else-if="job?.status === 'error'"
      titulo="Não foi possível gerar o memorial"
      :mensagem="String(job.errorMessage ?? 'Ocorreu um erro inesperado durante o processamento.')"
      retry-to="/kml"
      retry-label="enviar o KML novamente"
    />

    <!-- A prancha: o memorial -->
    <article v-else-if="result" id="documento-memorial" class="prancha">
      <BlocoCarimbo
        analise="Memorial descritivo"
        documento-label="Protocolo"
        :documento="protocolo"
        :emitido="emitidoEm"
      >
        <span class="ld-selo ld-selo--verde">Concluído</span>
      </BlocoCarimbo>

      <div class="prancha-cabecalho-grade">
        <div class="prancha-titulo">
          <p class="prancha-eyebrow">Identificação do imóvel</p>
          <h1 class="titulo-2">Memorial descritivo</h1>
          <dl class="meta-grid">
            <div v-if="result.area_m2">
              <dt>Área</dt>
              <dd class="dd-num">{{ Number(result.area_m2).toLocaleString('pt-BR') }} m²</dd>
            </div>
            <div v-if="result.perimetro_m">
              <dt>Perímetro</dt>
              <dd class="dd-num">{{ Number(result.perimetro_m).toLocaleString('pt-BR') }} m</dd>
            </div>
            <div v-if="result.vertices?.length">
              <dt>Vértices</dt>
              <dd class="dd-num">{{ result.vertices.length }}</dd>
            </div>
          </dl>
        </div>

        <!-- Identificação do imóvel: ocupa o lugar antes reservado ao croqui,
             que desce para o rodapé da folha (ver seção). -->
        <aside v-if="identLinhas.length" class="ident-bloco" aria-label="Identificação do imóvel">
          <dl class="ident-lista">
            <div v-for="(l, i) in identLinhas" :key="i" class="ident-item">
              <dt v-if="l.chave">{{ l.chave }}</dt>
              <dd>{{ l.valor }}</dd>
            </div>
          </dl>
        </aside>
        <div v-else-if="croqui && !secoes.length" class="croqui-mapa" aria-hidden="true">
          <svg viewBox="0 0 160 120" width="180" height="132">
            <polygon :points="croqui.pontosAttr" class="croqui-poligono" stroke-width="1.5" />
            <circle v-for="(p, i) in croqui.pontos" :key="i" :cx="p.x" :cy="p.y" r="2.5" class="croqui-vertice" />
            <template v-if="croqui.frente && ruaFrente">
              <polyline :points="croqui.frente.linhaAttr" fill="none" class="croqui-frente" stroke-width="1.5" stroke-linecap="round" />
              <text
                :x="croqui.frente.labelX"
                :y="croqui.frente.labelY"
                :transform="`rotate(${croqui.frente.angulo} ${croqui.frente.labelX} ${croqui.frente.labelY})`"
                text-anchor="middle"
                class="croqui-rua-texto"
              >{{ ruaFrente }}</text>
            </template>
          </svg>
          <span class="croqui-arquivo">{{ arquivoOriginal }}</span>
        </div>
      </div>

      <section class="secao" aria-labelledby="sec-memorial">
        <h2 id="sec-memorial" class="sr-only">Texto do memorial</h2>

        <template v-if="secoes.length">
          <!-- Descrição dos vértices (corpo miúdo) à esquerda;
               o croqui gerado à direita, no rodapé da folha. -->
          <div class="vertices-linha">
            <div v-if="secVertices" class="vertices-bloco">
              <h3 class="bloco-titulo">{{ secVertices.titulo }}</h3>
              <p class="vertices-corpo">{{ secVertices.corpo }}</p>
            </div>
            <div v-if="croqui" class="croqui-mapa croqui-mapa--rodape" aria-hidden="true">
              <svg viewBox="0 0 160 120" width="180" height="132">
                <polygon :points="croqui.pontosAttr" class="croqui-poligono" stroke-width="1.5" />
                <circle v-for="(p, i) in croqui.pontos" :key="i" :cx="p.x" :cy="p.y" r="2.5" class="croqui-vertice" />
                <template v-if="croqui.frente && ruaFrente">
                  <polyline :points="croqui.frente.linhaAttr" fill="none" class="croqui-frente" stroke-width="1.5" stroke-linecap="round" />
                  <text
                    :x="croqui.frente.labelX"
                    :y="croqui.frente.labelY"
                    :transform="`rotate(${croqui.frente.angulo} ${croqui.frente.labelX} ${croqui.frente.labelY})`"
                    text-anchor="middle"
                    class="croqui-rua-texto"
                  >{{ ruaFrente }}</text>
                </template>
              </svg>
              <span class="croqui-arquivo">{{ arquivoOriginal }}</span>
            </div>
          </div>

          <!-- Descrição do perímetro: a representação cartorial do imóvel, o
               trecho mais importante — em destaque, em corpo maior. -->
          <div v-if="perimetroTexto" class="perimetro-bloco">
            <h3 class="bloco-titulo bloco-titulo--destaque">
              {{ secPerimetro?.titulo ?? 'Descrição do perímetro' }}
            </h3>
            <p class="perimetro-corpo">{{ perimetroTexto }}</p>
          </div>

          <!-- Resumo geométrico e encerramento legal: notas em corpo miúdo. -->
          <div v-if="secResumo" class="nota-bloco">
            <h3 class="bloco-titulo">{{ secResumo.titulo }}</h3>
            <p class="nota-corpo">{{ secResumo.corpo }}</p>
          </div>
          <div v-if="secEncerramento" class="nota-bloco">
            <h3 class="bloco-titulo">{{ secEncerramento.titulo }}</h3>
            <p class="nota-corpo">{{ secEncerramento.corpo }}</p>
          </div>
          <div v-for="(s, i) in secoesExtras" :key="i" class="nota-bloco">
            <h3 class="bloco-titulo">{{ s.titulo }}</h3>
            <p class="nota-corpo">{{ s.corpo }}</p>
          </div>
        </template>

        <p v-else-if="result.memorial_descritivo" class="memorial-texto">{{ result.memorial_descritivo }}</p>
        <p v-else class="vazio">O memorial não foi retornado para esta análise. Confira os dados completos abaixo.</p>
      </section>

      <footer class="prancha-rodape">
        <p>
          Documento gerado automaticamente pela Lidimus a partir do arquivo KML enviado. É uma
          ferramenta de apoio e não substitui a responsabilidade técnica de profissional habilitado.
        </p>
      </footer>
    </article>

    <details v-if="result" class="depuracao print-hidden">
      <summary>Dados completos da análise (JSON)</summary>
      <pre>{{ JSON.stringify(job?.result, null, 2) }}</pre>
    </details>
  </div>
</template>

<style scoped>
.acoes {
  display: flex;
  align-items: center;
  gap: var(--espaco-4);
  margin-bottom: var(--espaco-6);
  flex-wrap: wrap;
}
.acoes-copiar {
  margin-left: auto;
}

/* A tela de espera vive em EstadoProcessando.vue */

/* Prancha — a folha do memorial repousa sobre o papel de segurança da página,
   branca e plana como as demais folhas de resultado (DESIGN.md). */
.prancha {
  background: var(--fundo-elevado);
  border: 1px solid var(--linha);
  border-radius: var(--raio-cartao);
  overflow: hidden;
}
.prancha-cabecalho-grade {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: calc(var(--espaco-8) + var(--espaco-2));
  padding: calc(var(--espaco-8) + var(--espaco-2)) calc(var(--espaco-8) + var(--espaco-2)) var(--espaco-6);
  flex-wrap: wrap;
}
.prancha-titulo {
  flex: 1 1 320px;
  min-width: 0;
}
.prancha-titulo h1 {
  margin: 0;
  color: var(--texto);
  text-wrap: balance;
}
/* Sobretítulo em petróleo, como a fonte do relatório de matrícula */
.prancha-eyebrow {
  margin: 0 0 var(--espaco-2);
  font-size: 12px;
  line-height: 16px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--petroleo);
}

/* Croqui: o mesmo padrão visual do "mapa" da landing page, em escala de relatório */
.croqui-mapa {
  position: relative;
  flex: none;
  width: 200px;
  min-height: 148px;
  background: var(--marinho);
  border-radius: var(--raio-cartao);
  display: flex;
  align-items: center;
  justify-content: center;
  background-image: linear-gradient(color-mix(in srgb, var(--sobre-marinho) 10%, transparent) 1px, transparent 1px),
    linear-gradient(90deg, color-mix(in srgb, var(--sobre-marinho) 10%, transparent) 1px, transparent 1px);
  background-size: 24px 24px;
}
.croqui-mapa svg {
  max-width: 100%;
  height: auto;
}
.croqui-poligono {
  fill: color-mix(in srgb, var(--turquesa) 14%, transparent);
  stroke: var(--turquesa);
}
.croqui-vertice {
  fill: var(--turquesa);
}
.croqui-frente {
  stroke: var(--celeste);
}
.croqui-rua-texto {
  font-family: var(--font-texto);
  font-size: 5.5px;
  font-weight: 600;
  fill: var(--celeste);
  letter-spacing: 0.01em;
}
.croqui-arquivo {
  position: absolute;
  bottom: 10px;
  left: 12px;
  font-family: var(--ld-font-mono);
  font-size: 0.6875rem;
  color: var(--turquesa);
}
.meta-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(140px, 100%), 1fr));
  gap: var(--espaco-4) var(--espaco-6);
  margin: var(--espaco-6) 0 0;
}
.meta-grid dt {
  font-size: 12px;
  line-height: 16px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--texto-suave);
  margin-bottom: var(--espaco-1);
}
.meta-grid dd {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 500;
}
.dd-num {
  font-variant-numeric: tabular-nums;
}

/* Identificação do imóvel — cartão chave→valor no cabeçalho,
   em corpo miúdo, no espaço antes ocupado pelo croqui. */
.ident-bloco {
  flex: 0 1 320px;
  min-width: 220px;
}
/* Uma grade só para todas as linhas: a coluna da chave tem a largura da maior
   (os rótulos em caixa-alta variam muito), e os valores começam alinhados. */
.ident-lista {
  margin: 0;
  display: grid;
  grid-template-columns: max-content 1fr;
  gap: 6px var(--espaco-3);
  align-items: baseline;
}
.ident-item {
  display: contents;
}
.ident-item dd:only-child {
  grid-column: 1 / -1;
}
.ident-item dt {
  font-size: 12px;
  line-height: 16px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--texto-suave);
}
.ident-item dd {
  margin: 0;
  font-family: var(--font-texto);
  font-size: 0.8125rem;
  line-height: 1.4;
  color: var(--texto);
  overflow-wrap: break-word;
}

/* Rótulo de seção — sem numeração, em petróleo como os rótulos de análise do
   relatório de matrícula. Serve todas as seções do corpo. */
.bloco-titulo {
  margin: 0 0 var(--espaco-2);
  font-size: 12px;
  line-height: 16px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--petroleo);
}
.bloco-titulo--destaque {
  color: var(--marinho);
}

/* Vértices (esquerda) + croqui (direita) */
.vertices-linha {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: calc(var(--espaco-8) + var(--espaco-2));
  flex-wrap: wrap;
}
.vertices-bloco {
  flex: 1 1 320px;
  min-width: 0;
}
.vertices-corpo {
  margin: 0;
  font-family: var(--font-texto);
  font-size: 0.75rem;
  line-height: 1.55;
  color: var(--texto);
  white-space: pre-wrap;
  overflow-wrap: break-word;
  font-variant-numeric: tabular-nums;
}
.croqui-mapa--rodape {
  align-self: flex-start;
  margin-left: auto;
  flex: 0 0 auto;
  width: min(360px, 100%);
  min-height: 260px;
}
/* No rodapé o croqui cresce para preencher a coluna à direita dos vértices;
   o polígono já traz recuo interno (CROQUI_VIEWBOX.pad), então o SVG pode
   ocupar toda a largura da caixa. */
.croqui-mapa--rodape svg {
  width: 100%;
  height: auto;
}

/* Descrição do perímetro — o destaque cartorial: uma caixa em `fundo` sobre a
   folha branca. O contraste do fundo e o corpo maior são o destaque; sem barra
   lateral e sem itálico (o sistema varia só peso e tamanho). */
.perimetro-bloco {
  margin-top: calc(var(--espaco-8) + var(--espaco-2));
  padding: var(--espaco-6);
  background: var(--fundo);
  border: 1px solid var(--linha);
  border-radius: var(--raio-de-canto);
}
.perimetro-corpo {
  margin: 0;
  font-family: var(--font-texto);
  font-size: 17px;
  line-height: 28px;
  color: var(--texto);
  max-width: 72ch;
  white-space: pre-wrap;
  overflow-wrap: break-word;
  text-wrap: pretty;
}

/* Resumo geométrico e encerramento legal — notas em corpo miúdo. */
.nota-bloco {
  margin-top: calc(var(--espaco-8) + var(--espaco-2));
}
.nota-corpo {
  margin: 0;
  font-family: var(--font-texto);
  font-size: 0.8125rem;
  line-height: 1.65;
  color: var(--texto-suave);
  max-width: 80ch;
  white-space: pre-wrap;
  overflow-wrap: break-word;
  font-variant-numeric: tabular-nums;
}

.secao {
  border-top: 1px solid var(--linha);
  padding: var(--espaco-8) calc(var(--espaco-8) + var(--espaco-2));
  background: var(--fundo-elevado);
}
.memorial-texto {
  margin: 0;
  font-family: var(--font-texto);
  font-size: 1.0625rem;
  line-height: 1.75;
  max-width: 72ch;
  white-space: pre-wrap;
  overflow-wrap: break-word;
  text-wrap: pretty;
}
.vazio {
  margin: 0;
  color: var(--texto-suave);
  font-size: 0.9375rem;
}

.prancha-rodape {
  border-top: 1px solid var(--linha);
  padding: var(--espaco-4) calc(var(--espaco-8) + var(--espaco-2)) var(--espaco-6);
  font-size: 0.8125rem;
  color: var(--texto-suave);
}
.prancha-rodape p {
  margin: 0;
  max-width: 90ch;
}

.depuracao {
  margin-top: var(--espaco-6);
}
.depuracao summary {
  cursor: pointer;
  font-size: 0.875rem;
  color: var(--texto-suave);
}
.depuracao summary:hover {
  color: var(--texto);
}
.depuracao pre {
  margin-top: var(--espaco-2);
  font-family: var(--ld-font-mono);
  font-size: 0.75rem;
  background: color-mix(in srgb, var(--linha) 40%, var(--fundo));
  border: 1px solid var(--linha);
  border-radius: var(--raio-de-canto);
  padding: var(--espaco-4);
  overflow: auto;
  max-height: 24rem;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}


@media (max-width: 640px) {
  .prancha-cabecalho-grade,
  .secao {
    padding-left: var(--espaco-4);
    padding-right: var(--espaco-4);
  }
  .prancha-cabecalho-grade {
    padding-top: var(--espaco-6);
  }
  .croqui-mapa {
    width: 100%;
  }
  .perimetro-bloco {
    padding: var(--espaco-4);
  }
  /* "← Painel" na primeira linha e as ações dividindo a largura, como no
     relatório de matrícula. */
  .acoes {
    gap: var(--espaco-3);
  }
  .acoes .ld-btn:not(.ld-btn--ghost) {
    flex: 1 1 40%;
    margin-left: 0;
  }
  .acoes .ld-btn--ghost {
    flex: 1 1 100%;
    justify-content: flex-start;
  }
}
</style>

<style>
@media print {
  @page {
    size: A4;
    margin: 14mm;
  }
  .print-hidden {
    display: none !important;
  }
  #documento-memorial {
    border: none !important;
    border-radius: 0 !important;
    box-shadow: none !important;
    font-size: 12px;
  }
  #documento-memorial,
  #documento-memorial .secao,
  #documento-memorial .carimbo,
  #documento-memorial .ld-selo,
  #documento-memorial .croqui-mapa,
  #documento-memorial .perimetro-bloco {
    print-color-adjust: exact;
    -webkit-print-color-adjust: exact;
  }
  #documento-memorial .prancha-titulo h1 {
    font-size: 20px;
  }
  #documento-memorial .memorial-texto {
    font-size: 12.5px;
  }
  #documento-memorial .perimetro-corpo {
    font-size: 12px;
  }
  #documento-memorial .vertices-corpo {
    font-size: 10px;
  }
  #documento-memorial .nota-corpo,
  #documento-memorial .ident-item dd {
    font-size: 10.5px;
  }
  /* Não fragmentar o destaque cartorial entre páginas. */
  #documento-memorial .perimetro-bloco,
  #documento-memorial .croqui-mapa {
    break-inside: avoid;
  }
}
</style>
