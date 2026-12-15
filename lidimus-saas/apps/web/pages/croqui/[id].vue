<script setup lang="ts">
import DOMPurify from 'isomorphic-dompurify'
import { gerarCroqui, fmtNum } from '@lidimus/croqui'

const route = useRoute()
const jobId = ref(route.params.id as string)
const { job } = useJobPoller(jobId)

// Upload avulso passa pela leitura (ocr) antes do desenho; croqui gerado de uma
// matrícula já analisada pula direto para o desenho
const veioDeMatricula = computed(() => {
  const meta = job.value?.inputMeta as Record<string, any> | undefined
  return !!meta?.origem
})

// Matrícula de origem, quando o croqui veio de uma análise já feita — o croqui
// leva de volta ao parecer ("Visualizar matrícula"). Não há caminho daqui para
// disparar a análise jurídica: essa é a ferramenta principal, não a secundária.
const matriculaOrigemId = computed(() => {
  const origem = (job.value?.inputMeta as Record<string, any> | undefined)?.origem
  return origem?.tipo === 'matricula' && origem?.jobId ? String(origem.jobId) : null
})

const STAGES = computed(() =>
  veioDeMatricula.value
    ? [{ key: 'croqui', label: 'Desenho do croqui' }]
    : [
        { key: 'ocr', label: 'Leitura do documento' },
        { key: 'croqui', label: 'Desenho do croqui' },
      ],
)

// O que a tela de espera conta enquanto o pipeline roda
const TITULOS_ESPERA: Record<string, string> = {
  ocr: 'Lendo o documento',
  croqui: 'Desenhando o croqui',
}

const MENSAGENS_ESPERA: Record<string, string[]> = {
  ocr: [
    'Separando as páginas',
    'Reconhecendo o texto do cartório',
    'Procurando a descrição do perímetro',
  ],
  croqui: [
    'Lendo o memorial descritivo',
    'Convertendo rumos e distâncias',
    'Fechando o polígono',
    'Desenhando o lote e as confrontações',
  ],
}

// Texto lido do documento — vira o fundo da tela de espera. Só existe no croqui
// de upload avulso, depois que o OCR fecha: croqui gerado a partir de uma
// matrícula recebe o texto pela fila, sem gravá-lo no próprio job, e nesse caso
// a cena cai no esqueleto.
const textoOcr = computed(() => {
  const stageData = job.value?.stageData as Record<string, any> | undefined
  return stageData?.ocr?.texto_ocr ?? null
})

const processando = computed(
  () => !job.value || (job.value.status !== 'done' && job.value.status !== 'error'),
)

// O guilhoché entra junto com a folha do croqui: durante a espera não há folha,
// e o papel verde brigaria com a tela de espera.
useHead({
  title: 'Croqui do terreno — Lidimus',
  bodyAttrs: { class: computed(() => (processando.value ? '' : 'ld-pagina-certidao')) },
})

// ─── O croqui: extração (LLM, no n8n) + desenho (determinístico, aqui) ────────
// Fuso informado na tela, para os documentos que trazem a coordenada de
// amarração mas não dizem em que fuso ela está (comum em memorial descritivo)
const fusoEscolhido = ref<number | null>(null)
const hemisferioEscolhido = ref<'N' | 'S'>('S')

const resultado = computed(() => {
  if (job.value?.status !== 'done') return null
  return gerarCroqui(job.value.result, {
    fusoUtm: fusoEscolhido.value,
    hemisferioUtm: hemisferioEscolhido.value,
  })
})

// O desenho é gerado por código próprio, mas os rótulos (confrontantes, rua)
// vêm do texto extraído pelo LLM — sanitizar antes de injetar
const svgSanitizado = computed(() => {
  const svg = resultado.value?.svg
  return svg
    ? DOMPurify.sanitize(svg, { USE_PROFILES: { svg: true, svgFilters: true } })
    : ''
})

const extracao = computed(() => (job.value?.result ?? {}) as Record<string, any>)

const FORMATO_LABEL: Record<string, string> = {
  retangular: 'Retangular (testada × profundidade)',
  retangular_4lados: 'Quatro lados medidos',
  deflexao: 'Levantamento por deflexões',
  azimute: 'Levantamento por azimutes',
  rumo: 'Levantamento por rumos',
  utm: 'Coordenadas UTM',
  confrontantes: 'Confrontantes com medidas',
  irregular: 'Polígono irregular',
  nao_identificado: 'Não identificado',
}

const PRECISAO_LABEL: Record<string, string> = {
  exata: 'Exata',
  aproximada: 'Aproximada',
  esquematica: 'Esquemática',
}

const avisos = computed(() => {
  const lista = [...(resultado.value?.avisos ?? [])]
  const obs = String(extracao.value.observacoes ?? '').trim()
  if (obs) lista.push(obs)
  return lista
})

// Por que o KML não saiu — a tela explica em vez de só omitir o botão
const motivoSemKml = computed(() =>
  resultado.value?.ok && !resultado.value.kml ? resultado.value.kmlMotivo : null,
)

const protocolo = computed(() => String(jobId.value ?? '').slice(0, 8).toUpperCase())

const emitidoEm = computed(() => {
  const ts = job.value?.completedAt as string | undefined
  return ts
    ? new Date(ts).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
    : '—'
})

const arquivoOriginal = computed(() => {
  const meta = job.value?.inputMeta as Record<string, any> | undefined
  return meta?.originalName ?? 'matricula.pdf'
})

// Número da matrícula, quando a extração o identificou no cabeçalho do documento
const numeroMatricula = computed(() => {
  const n = extracao.value?.numero_matricula
  const texto = n == null ? '' : String(n).trim()
  return texto || null
})

const mensagemFalha = computed(() => {
  const msg = job.value?.errorMessage as string | undefined
  if (!msg) return 'Ocorreu um erro inesperado durante o processamento.'
  const m = msg.match(/^\[(\w+)\]\s*(.*)$/)
  if (!m) return msg
  const etapa = STAGES.value.find((s) => s.key === m[1])?.label
  return etapa ? `${etapa}: ${m[2]}` : m[2]
})

function baixarSvg() {
  const svg = resultado.value?.svg
  if (!svg) return
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `croqui-${protocolo.value.toLowerCase()}.svg`
  a.click()
  URL.revokeObjectURL(url)
}

// KML só existe quando o perímetro pôde ser amarrado ao globo (azimute/rumo com
// coordenada de origem, ou coordenadas UTM) — ver packages/croqui/src/kml.ts
const kmlDisponivel = computed(() => !!resultado.value?.kml)

// Fuso ausente no documento: em vez de esconder a exportação, a tela pede o
// fuso. Fusos 18 a 25 cobrem o território brasileiro.
const pedeFuso = computed(() => resultado.value?.kmlPendeFuso === true)
const FUSOS = [18, 19, 20, 21, 22, 23, 24, 25]

// Onde a amarração caiu no fuso em uso — a conferência que evita o chute cego
const conferencia = computed(() => resultado.value?.kmlAncora ?? null)

const linkMapa = computed(() =>
  conferencia.value
    ? `https://www.google.com/maps?q=${conferencia.value.lat.toFixed(6)},${conferencia.value.lon.toFixed(6)}`
    : null,
)

const coord = (n: number, pos: string, neg: string) =>
  `${Math.abs(n).toFixed(5)}° ${n >= 0 ? pos : neg}`

function baixarKml() {
  const kml = resultado.value?.kml
  if (!kml) return
  const blob = new Blob([kml], { type: 'application/vnd.google-earth.kml+xml;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `croqui-${protocolo.value.toLowerCase()}.kml`
  a.click()
  URL.revokeObjectURL(url)
}

// "Lidimus - croqui 43622.pdf"; sem número lido, a data e hora do croqui em
// dígitos — ver utils/nomeArquivoPdf.ts
function exportarPdf() {
  imprimirComo(nomePdfCroqui(numeroMatricula.value, job.value?.completedAt as string | undefined))
}
</script>

<template>
  <div>
    <!-- Barra de ações -->
    <div class="acoes print-hidden">
      <NuxtLink to="/dashboard" class="ld-btn ld-btn--ghost">← Painel</NuxtLink>
      <NuxtLink
        v-if="matriculaOrigemId"
        :to="`/matriculas/${matriculaOrigemId}`"
        class="ld-btn ld-btn--secondary"
      >
        Visualizar matrícula
      </NuxtLink>
      <template v-if="job?.status === 'done' && resultado?.ok">
        <button class="ld-btn ld-btn--secondary acoes-baixar" @click="baixarSvg">Baixar SVG</button>
        <button
          v-if="kmlDisponivel"
          class="ld-btn ld-btn--secondary"
          @click="baixarKml"
        >
          Baixar KML
        </button>
        <button class="ld-btn ld-btn--primary" @click="exportarPdf">Exportar PDF</button>
      </template>
    </div>

    <!-- Amarração UTM sem fuso declarado: o usuário informa, e confere onde caiu
         antes de baixar — o croqui em si não depende disto. -->
    <section v-if="pedeFuso || (kmlDisponivel && fusoEscolhido)" class="fuso print-hidden">
      <div class="fuso-linha">
        <p class="fuso-texto">
          O documento traz a coordenada de amarração, mas não diz o fuso UTM.
          Informe o fuso para gerar o KML:
        </p>
        <label class="fuso-campo">
          <span>Fuso</span>
          <select v-model.number="fusoEscolhido" class="ld-input">
            <option :value="null">—</option>
            <option v-for="f in FUSOS" :key="f" :value="f">{{ f }}</option>
          </select>
        </label>
        <label class="fuso-campo">
          <span>Hemisfério</span>
          <select v-model="hemisferioEscolhido" class="ld-input">
            <option value="S">Sul</option>
            <option value="N">Norte</option>
          </select>
        </label>
      </div>
      <p v-if="conferencia" class="fuso-confere">
        Com o fuso {{ fusoEscolhido }}{{ hemisferioEscolhido }}, o primeiro vértice cai em
        <strong>{{ coord(conferencia.lat, 'N', 'S') }}, {{ coord(conferencia.lon, 'L', 'O') }}</strong>
        —
        <a :href="linkMapa" target="_blank" rel="noopener">conferir no mapa</a>
        antes de baixar.
      </p>
    </section>

    <!-- Processando -->
    <EstadoProcessando
      v-if="processando"
      :job="job"
      :etapas="STAGES"
      :titulos="TITULOS_ESPERA"
      :mensagens="MENSAGENS_ESPERA"
      :texto="textoOcr"
      estimativa="menos de 1 minuto"
      :limite-atraso="120"
      rotulo="Etapas do croqui"
    />

    <!-- Erro de processamento -->
    <PranchaFalha
      v-else-if="job?.status === 'error'"
      titulo="Não foi possível gerar o croqui"
      :mensagem="mensagemFalha"
      retry-to="/croqui"
      retry-label="tentar novamente"
    />

    <!-- Croqui pronto -->
    <article v-else-if="resultado" id="documento-croqui" class="prancha">
      <BlocoCarimbo
        analise="Croqui do terreno"
        documento-label="Protocolo"
        :documento="protocolo"
        :emitido="emitidoEm"
      >
        <span v-if="resultado.ok" class="ld-selo ld-selo--verde">Concluído</span>
        <span v-else class="ld-selo ld-selo--ocre">Croqui não viável</span>
      </BlocoCarimbo>

      <div class="prancha-cabecalho-grade">
        <div class="prancha-titulo">
          <h1 class="titulo-2">Croqui do terreno</h1>
          <p class="prancha-eyebrow">{{ arquivoOriginal }}</p>
          <p v-if="numeroMatricula" class="prancha-matricula">Matrícula nº {{ numeroMatricula }}</p>
          <dl v-if="resultado.ok" class="meta-grid">
            <div v-if="resultado.areaCalculadaM2 != null">
              <dt>Área do desenho</dt>
              <dd class="dd-num">{{ fmtNum(resultado.areaCalculadaM2) }} m²</dd>
            </div>
            <div v-if="resultado.areaDescritaM2 != null">
              <dt>Área na matrícula</dt>
              <dd class="dd-num">{{ fmtNum(resultado.areaDescritaM2) }} m²</dd>
            </div>
            <div v-if="resultado.precisao">
              <dt>Precisão</dt>
              <dd>{{ PRECISAO_LABEL[resultado.precisao] ?? resultado.precisao }}</dd>
            </div>
            <div v-if="extracao.formato">
              <dt>Descrição</dt>
              <dd>{{ FORMATO_LABEL[extracao.formato] ?? extracao.formato }}</dd>
            </div>
            <div v-if="extracao.rua_frente">
              <dt>Frente para</dt>
              <dd>{{ extracao.rua_frente }}</dd>
            </div>
          </dl>
        </div>
      </div>

      <!-- O desenho -->
      <section v-if="resultado.ok" class="secao" aria-labelledby="sec-desenho">
        <h2 id="sec-desenho" class="sr-only">Desenho do lote</h2>
        <figure class="croqui-figura">
          <div class="croqui-svg" v-html="svgSanitizado" />
        </figure>
      </section>

      <!-- Croqui não viável: o motivo, sem desenho -->
      <section v-else class="secao" aria-labelledby="sec-inviavel">
        <h2 id="sec-inviavel" class="inviavel-titulo">Por que o croqui não pôde ser desenhado</h2>
        <p class="inviavel-motivo">{{ resultado.motivo }}</p>
        <p class="inviavel-nota">
          Isso costuma acontecer quando a matrícula não descreve as medidas do perímetro (comum em
          matrículas antigas) ou quando a descrição está incompleta. A análise jurídica do
          documento não é afetada.
        </p>
      </section>

      <!-- Avisos da geometria e observações da extração -->
      <section v-if="avisos.length || motivoSemKml" class="secao secao-avisos" aria-labelledby="sec-avisos">
        <h2 id="sec-avisos">Observações</h2>
        <ul class="avisos-lista">
          <li v-for="(a, i) in avisos" :key="i">{{ a }}</li>
          <li v-if="motivoSemKml">Sem exportação em KML: {{ motivoSemKml }}</li>
        </ul>
      </section>

      <footer class="prancha-rodape">
        <p>
          Croqui gerado automaticamente a partir da descrição do perímetro na matrícula. É um
          desenho de conferência — não substitui levantamento topográfico nem a responsabilidade
          técnica de profissional habilitado.
        </p>
      </footer>
    </article>

    <details v-if="job?.status === 'done'" class="depuracao print-hidden">
      <summary>Dados completos da extração (JSON)</summary>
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
.acoes-baixar {
  margin-left: auto;
}

.fuso {
  margin-bottom: var(--espaco-6);
  padding: var(--espaco-4) var(--espaco-6);
  background: var(--fundo);
  border: 1px solid var(--linha);
  border-radius: var(--raio-cartao);
}
.fuso-linha {
  display: flex;
  align-items: flex-end;
  gap: var(--espaco-4);
  flex-wrap: wrap;
}
.fuso-texto {
  margin: 0;
  flex: 1 1 22rem;
  font-size: 0.9375rem;
  color: var(--texto-suave);
}
.fuso-campo {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 0.8125rem;
  color: var(--texto-suave);
}
.fuso-campo select {
  min-width: 6rem;
}
.fuso-confere {
  margin: var(--espaco-2) 0 0;
  font-size: 0.875rem;
}
.fuso-confere a {
  color: var(--petroleo);
  font-weight: 600;
}

/* A régua de etapas e a tela de espera vivem em EstadoProcessando.vue — esta
   página tinha uma cópia que já havia divergido da de matrícula. */

/* Prancha sobre o guilhoché, como as demais folhas de resultado: branca e
   plana, sem sombra em repouso (DESIGN.md). */
.prancha {
  background: var(--fundo-elevado);
  border: 1px solid var(--linha);
  border-radius: var(--raio-cartao);
  overflow: hidden;
}
.prancha-cabecalho-grade {
  padding: calc(var(--espaco-8) + var(--espaco-2)) calc(var(--espaco-8) + var(--espaco-2)) var(--espaco-6);
}
.prancha-titulo h1 {
  margin: 0;
  color: var(--texto);
  text-wrap: balance;
}
.prancha-eyebrow {
  margin: 6px 0 0;
  font-size: 0.8125rem;
  font-weight: 500;
  color: var(--texto-suave);
  overflow-wrap: anywhere;
}
.prancha-matricula {
  margin: 4px 0 0;
  font-size: 0.9375rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}
.meta-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(150px, 100%), 1fr));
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

.secao {
  border-top: 1px solid var(--linha);
  padding: var(--espaco-6) calc(var(--espaco-8) + var(--espaco-2)) calc(var(--espaco-8) + var(--espaco-2));
  background: var(--fundo-elevado);
}
/* O desenho fica numa mesa em `fundo`, separado das seções de texto. */
.croqui-figura {
  margin: 0;
  padding: var(--espaco-6);
  background: var(--fundo);
  border: 1px solid var(--linha);
  border-radius: var(--raio-de-canto);
}
/* Lotes estreitos e compridos geram SVG mais alto que largo — limitar pela
   altura e centrar, senão os rótulos escalam gigantes na largura da folha */
.croqui-svg :deep(svg) {
  display: block;
  width: auto;
  max-width: 100%;
  height: auto;
  max-height: 72vh;
  margin-inline: auto;
}

.inviavel-titulo {
  margin: 0 0 var(--espaco-2);
  font-size: 20px;
  font-weight: 600;
  line-height: 26px;
  color: var(--texto);
}
.inviavel-motivo {
  margin: 0 0 var(--espaco-2);
  font-family: var(--font-texto);
  font-size: 1.0625rem;
  line-height: 1.6;
  max-width: 70ch;
}
.inviavel-nota {
  margin: 0;
  font-size: 0.9375rem;
  color: var(--texto-suave);
  max-width: 70ch;
}

.secao-avisos h2 {
  margin: 0 0 var(--espaco-2);
  font-size: 12px;
  line-height: 16px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--petroleo);
}
.avisos-lista {
  margin: 0;
  padding-left: 1.25rem;
  font-size: 0.9375rem;
  color: var(--texto-suave);
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-width: 80ch;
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
  .croqui-figura {
    padding: var(--espaco-3);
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
  #documento-croqui {
    border: none !important;
    border-radius: 0 !important;
    box-shadow: none !important;
    font-size: 12px;
  }
  #documento-croqui,
  #documento-croqui .secao,
  #documento-croqui .carimbo,
  #documento-croqui .ld-selo {
    print-color-adjust: exact;
    -webkit-print-color-adjust: exact;
  }
  #documento-croqui .prancha-titulo h1 {
    font-size: 20px;
  }
  #documento-croqui .croqui-svg svg {
    max-height: none;
  }
}
</style>
