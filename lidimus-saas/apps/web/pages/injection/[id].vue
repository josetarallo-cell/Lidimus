<script setup lang="ts">
const route = useRoute()
const jobId = ref(route.params.id as string)
const { job } = useJobPoller(jobId)

const result = computed(() => job.value?.result as Record<string, any> | undefined)

const processando = computed(
  () => !job.value || (job.value.status !== 'done' && job.value.status !== 'error'),
)

// O guilhoché de segurança forra o corpo da página (ver lidimus.css); a folha do
// laudo repousa limpa sobre ele. Entra junto com o laudo: durante a espera não
// há folha, e o papel verde brigaria com a tela de espera.
useHead({
  title: 'Laudo de verificação — Lidimus',
  bodyAttrs: { class: computed(() => (processando.value ? '' : 'ld-pagina-certidao')) },
})

// A varredura fecha em segundos (mediana medida: 4s), então a tela de espera
// aqui não anuncia estimativa — só diz o que está sendo feito enquanto passa.
const TITULOS_ESPERA: Record<string, string> = { _: 'Varrendo o documento' }
const MENSAGENS_ESPERA: Record<string, string[]> = {
  _: [
    'Extraindo o texto e as camadas ocultas',
    'Procurando texto invisível e metadados',
    'Avaliando o risco do que foi encontrado',
  ],
}

const protocolo = computed(() => String(jobId.value ?? '').slice(0, 8).toUpperCase())

const arquivo = computed(() => {
  const meta = job.value?.inputMeta as Record<string, any> | undefined
  const nome = meta?.originalName
  return typeof nome === 'string' && nome.trim() ? nome : undefined
})

const emitidoEm = computed(() => {
  const ts = job.value?.completedAt as string | undefined
  return ts
    ? new Date(ts).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
    : '—'
})

// Camadas de detecção × conteúdo do que foi encontrado: os dois eixos da escala
// de sete níveis do medidor (ver utils/riscoInjecao.ts). O `risk_level` do
// pipeline entra como piso, nunca como teto — mensagem que instrui uma IA não
// desce de Alto, e a camada em que ela estava decide entre Alto e Crítico.
const analise = computed(() => (result.value ? classificarInjecao(result.value) : null))

// A Regra do Carimbo: vermelho somente onde há risco real. O carimbo estampa
// o veredito em destaque no bloco de identificação — a faixa do nível, para
// que carimbo, medidor e listagem do painel digam sempre a mesma coisa.
const risco = computed(() => {
  const faixa = analise.value?.nivel.faixa
  if (!faixa) return { classe: 'ld-carimbo--neutro', texto: 'Não classificado' }
  return { classe: FAIXA_CARIMBO[faixa], texto: `Risco ${FAIXA_ROTULO[faixa].toLowerCase()}` }
})

const temAchados = computed(() => (result.value?.findings?.length ?? 0) > 0)

// Alguns achados citam o trecho oculto entre aspas. Quando esse trecho está em
// tags Unicode (sem glifo), a citação crua renderiza como um par de aspas vazio
// — o achado anuncia a fraude sem mostrá-la. Revelar aqui, na exibição, também
// conserta os laudos já gravados, sem reprocessar job nenhum.
const achados = computed(() =>
  ((result.value?.findings ?? []) as string[]).map((f) => revelarTextoOculto(f)),
)

// Evidências: cada bloco só aparece quando a análise correspondente encontrou
// material para demonstrar — o laudo mostra a fraude, não apenas a anuncia
const evidenciaTexto = computed(() => {
  const a = result.value?.hiddenTextAnalysis as Record<string, any> | undefined
  return a?.hiddenTextFound && a.hiddenItems?.length ? a : null
})

const evidenciaImagem = computed(() => {
  const a = result.value?.imageAnalysis as Record<string, any> | undefined
  if (!a?.imagePreviews?.length) return null
  return a.suspicious || a.imageTexts?.length ? a : null
})

const evidenciaMetadados = computed(() => {
  const a = result.value?.metadataAnalysis as Record<string, any> | undefined
  return a?.isSuspicious || a?.aiAnalysis?.isInjection ? a : null
})

const evidenciaEstrutura = computed(() => {
  const a = result.value?.structuralAnalysis as Record<string, any> | undefined
  if (!a?.available) return null
  const relevantes = (a.structuralItems ?? []).filter((it: any) => it.severity !== 'baixa')
  return relevantes.length ? a : null
})

// Integridade do arquivo — eixo próprio, fora do risco de injeção. A perícia já
// roda no upload (analisarPdf, gravada em inputMeta.autenticidade); aqui é só
// exibição. Assinar um PDF *é* uma atualização incremental, então isto vale como
// informação ao advogado, não como indício de fraude: por isso não toca o carimbo.
const integridade = computed(() => {
  const pericia = (job.value?.inputMeta as Record<string, any> | undefined)?.autenticidade
  const contagens = pericia?.contagens
  if (!contagens) return null
  if (!(contagens.eof > 1 || contagens.prev > 0)) return null
  const indicio = (pericia.indicios ?? []).find((i: any) => i.codigo === 'updates_incrementais')
  return {
    gravacoes: Math.max(Number(contagens.eof) || 0, (Number(contagens.prev) || 0) + 1),
    evidencia: indicio?.evidencia as string | undefined,
  }
})

// O alarme sem orientação abandona o usuário no pico da ansiedade — o que o
// achado significa e o que fazer agora vive no resumo de cada nível da escala
// (NIVEIS_INJECAO), exibido pelo bloco de risco em linguagem leiga.

function exportarPdf() {
  window.print()
}
</script>

<template>
  <div>
    <!-- Barra de ações -->
    <div class="acoes print-hidden">
      <NuxtLink to="/dashboard" class="ld-btn ld-btn--ghost">← Painel</NuxtLink>
      <button
        v-if="job?.status === 'done' && result"
        class="ld-btn ld-btn--primary acoes-exportar"
        @click="exportarPdf"
      >
        Exportar PDF
      </button>
    </div>

    <!-- Processando -->
    <EstadoProcessando
      v-if="processando"
      :job="job"
      :titulos="TITULOS_ESPERA"
      :mensagens="MENSAGENS_ESPERA"
      :limite-atraso="60"
    />

    <!-- Erro -->
    <PranchaFalha
      v-else-if="job?.status === 'error'"
      titulo="Não foi possível concluir a verificação"
      :mensagem="String(job.errorMessage ?? 'Ocorreu um erro inesperado durante o processamento.')"
      retry-to="/injection"
      retry-label="enviar o PDF novamente"
    />

    <!-- A prancha: o laudo -->
    <article v-else-if="result" id="documento-laudo" class="prancha">
      <BlocoCarimbo
        analise="Verificação de integridade"
        documento-label="Protocolo"
        :documento="protocolo"
        :arquivo="arquivo"
        :emitido="emitidoEm"
      >
        <span class="ld-carimbo" :class="risco.classe">{{ risco.texto }}</span>
      </BlocoCarimbo>

      <div class="prancha-titulo">
        <h1 class="titulo-2">Laudo de verificação</h1>
        <p class="prancha-sub">
          Varredura de instruções ocultas: texto invisível, fontes minúsculas, imagens, metadados
          e a estrutura interna do arquivo.
        </p>
      </div>

      <BlocoRiscoInjecao v-if="analise" :analise="analise" />

      <section class="secao" aria-labelledby="sec-achados">
        <h2 id="sec-achados">
          Achados
          <span v-if="temAchados" class="contagem">({{ result.findings.length }})</span>
        </h2>
        <ul v-if="temAchados" class="achados">
          <li v-for="(f, i) in achados" :key="i" class="achado">{{ f }}</li>
        </ul>
        <p v-else>
          <span class="ld-selo ld-selo--verde">Nenhum conteúdo oculto identificado</span>
        </p>
      </section>

      <section v-if="evidenciaTexto" class="secao" aria-labelledby="sec-ev-texto">
        <h2 id="sec-ev-texto">Demonstração — texto oculto no corpo do documento</h2>
        <EvidenciaTextoOculto :analysis="evidenciaTexto" />
      </section>

      <section v-if="evidenciaImagem" class="secao" aria-labelledby="sec-ev-imagem">
        <h2 id="sec-ev-imagem">Demonstração — imagem com texto oculto</h2>
        <EvidenciaImagemOculta :analysis="evidenciaImagem" />
      </section>

      <section v-if="evidenciaMetadados" class="secao" aria-labelledby="sec-ev-metadados">
        <h2 id="sec-ev-metadados">Demonstração — texto oculto nos metadados</h2>
        <EvidenciaMetadados :analysis="evidenciaMetadados" />
      </section>

      <section v-if="evidenciaEstrutura" class="secao" aria-labelledby="sec-ev-estrutura">
        <h2 id="sec-ev-estrutura">Demonstração — texto na estrutura interna do arquivo</h2>
        <EvidenciaEstrutura :analysis="evidenciaEstrutura" />
      </section>

      <section v-if="integridade" class="secao" aria-labelledby="sec-integridade">
        <h2 id="sec-integridade">Integridade do arquivo</h2>
        <p class="integridade-texto">
          Este PDF foi gravado {{ integridade.gravacoes }} vezes: além da versão original, o
          arquivo carrega alterações anexadas depois. É o mecanismo normal de assinar
          digitalmente um documento — e também o de editar um PDF já assinado sem reescrevê-lo.
          As versões anteriores continuam dentro do arquivo.
        </p>
        <p class="integridade-nota">
          Por si só isto não indica fraude e não entra no risco acima. Vale conferir se a data e o
          conteúdo batem com a versão que o emissor do documento entregou.
        </p>
      </section>

      <footer class="prancha-rodape">
        <p>
          Laudo gerado automaticamente pela Lidimus. É uma ferramenta de apoio e não substitui a
          análise de profissional habilitado.
        </p>
      </footer>
    </article>

    <details v-if="result?.fullText" class="depuracao print-hidden">
      <summary>
        Texto completo do documento<template v-if="temAchados"> (inclui o conteúdo oculto encontrado)</template>
      </summary>
      <pre>{{ result.fullText }}</pre>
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
.acoes-exportar {
  margin-left: auto;
}

/* A tela de espera vive em EstadoProcessando.vue */

/* Prancha — a folha do laudo repousa sobre o papel de segurança da página,
   branca e plana como as demais folhas de resultado (DESIGN.md). */
.prancha {
  background: var(--fundo-elevado);
  border: 1px solid var(--linha);
  border-radius: var(--raio-cartao);
  overflow: hidden;
}
.prancha :deep(.carimbo) {
  background: transparent;
}
.prancha-titulo {
  padding: calc(var(--espaco-8) + var(--espaco-2)) calc(var(--espaco-8) + var(--espaco-2)) var(--espaco-6);
}
.prancha-titulo h1 {
  margin: 0;
  color: var(--texto);
  text-wrap: balance;
}
.prancha-sub {
  margin: var(--espaco-2) 0 0;
  color: var(--texto-suave);
  font-size: 16px;
  line-height: 24px;
  max-width: 60ch;
}

.secao {
  border-top: 1px solid var(--linha);
  padding: var(--espaco-8) calc(var(--espaco-8) + var(--espaco-2));
  background: var(--fundo-elevado);
}
.secao h2 {
  margin: 0 0 var(--espaco-4);
  font-size: 20px;
  font-weight: 600;
  line-height: 26px;
  color: var(--texto);
}
.contagem {
  color: var(--texto-suave);
  font-weight: 400;
}


/* Integridade: eixo informativo, não alarme — sem o vermelho do carimbo */
.integridade-texto {
  margin: 0 0 var(--espaco-2);
  max-width: 72ch;
  font-size: 0.9375rem;
  line-height: 1.6;
  text-wrap: pretty;
}
.integridade-nota {
  margin: 0;
  max-width: 72ch;
  font-size: 0.8125rem;
  line-height: 1.55;
  color: var(--texto-suave);
  text-wrap: pretty;
}

/* Achados: conteúdo oculto real — o vermelho é o alarme */
.achados {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--espaco-2);
}
.achado {
  border: 1px solid var(--perigo);
  background: color-mix(in srgb, var(--perigo) 9%, var(--fundo-elevado));
  border-radius: var(--raio-de-canto);
  padding: 12px var(--espaco-4);
  font-size: 0.9375rem;
  color: var(--texto);
  line-height: 1.5;
  overflow-wrap: anywhere;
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
  /* Texto extraído tem linhas longas — quebrar em vez de rolar na horizontal */
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

@media (max-width: 640px) {
  .prancha-titulo,
  .secao {
    padding-left: var(--espaco-4);
    padding-right: var(--espaco-4);
  }
  .prancha-titulo {
    padding-top: var(--espaco-6);
  }
  .secao {
    padding-top: var(--espaco-6);
    padding-bottom: var(--espaco-6);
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
  #documento-laudo {
    border: none !important;
    border-radius: 0 !important;
    box-shadow: none !important;
    font-size: 12px;
  }
  #documento-laudo,
  #documento-laudo .secao,
  #documento-laudo .carimbo,
  #documento-laudo .ld-selo,
  #documento-laudo .ld-carimbo,
  #documento-laudo .achado,
  #documento-laudo .quadro-folha,
  #documento-laudo .quadro-moldura,
  #documento-laudo .ficha-linha {
    print-color-adjust: exact;
    -webkit-print-color-adjust: exact;
  }
  #documento-laudo .prancha-titulo h1 {
    font-size: 20px;
  }
}
</style>
