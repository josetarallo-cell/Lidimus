<script setup lang="ts">
import {
  FEEDBACK_BLOCOS_ANALISE,
  FEEDBACK_CATEGORIAS,
  FEEDBACK_CONFIANCA,
  FEEDBACK_DESTINOS,
  FEEDBACK_GENERALIZA,
  FEEDBACK_IMPACTO,
  FEEDBACK_SECOES,
  FEEDBACK_STATUS,
} from '@lidimus/db/feedback'
import type { FeedbackCategoria } from '@lidimus/db/feedback'

// Triagem do feedback dos Sócios Fundadores (18/12/2026;
// docs/35-feedback-fundadores.md). Cada apontamento é conferido contra o
// texto lido do documento e recebe um destino: leitura, parser, classificador,
// jurídico, base legal, extração, integridade, redação ou produto. O que
// procede vira caso de regressão; o que foi corrigido volta ao fundador com a
// resposta da equipe.
useHead({ title: 'Feedback — Lidimus' })

const { data: me } = await useFetch('/api/me')
if (!me.value?.isPlatformAdmin) {
  await navigateTo('/ferramentas')
}

type Linha = {
  id: string
  secao: string
  referencia: string | null
  valorRelatorio: unknown
  categoria: string
  valorCorreto: string
  trechoDocumento: string | null
  impacto: string
  generaliza: string
  fundamento: string | null
  status: string
  destino: string | null
  notaInterna: string | null
  refCorrecao: string | null
  respostaAoFundador: string | null
  createdAt: string
  jobId: string | null
  confianca: string | null
  comentario: string | null
  contexto: Record<string, any>
  temTexto: boolean
  orgNome: string
  fundadorNumero: number | null
  autorNome: string
  autorEmail: string
}
type Fundador = { orgId: string; nome: string; numero: number; desde: string; concluidas: number; avaliadas: number }

const filtroStatus = ref('novo')
const filtroCategoria = ref('')
const filtroSecao = ref('')
const query = computed(() => ({
  status: filtroStatus.value || undefined,
  categoria: filtroCategoria.value || undefined,
  secao: filtroSecao.value || undefined,
}))

const { data, refresh } = await useFetch<{
  apontamentos: Linha[]
  fundadores: Fundador[]
  porStatus: Record<string, number>
}>('/api/admin/feedback', { query })

const apontamentos = computed(() => data.value?.apontamentos ?? [])
const fundadores = computed(() => data.value?.fundadores ?? [])

function dataFmt(iso: string | null | undefined): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })
}

function lugarDo(a: Linha): string {
  const secao = FEEDBACK_SECOES[a.secao as keyof typeof FEEDBACK_SECOES] ?? a.secao
  if (!a.referencia) return secao
  const bloco = FEEDBACK_BLOCOS_ANALISE[a.referencia as keyof typeof FEEDBACK_BLOCOS_ANALISE]
  return `${secao} · ${bloco ?? a.referencia}`
}

function pct(f: Fundador): string {
  return f.concluidas ? `${Math.round((f.avaliadas / f.concluidas) * 100)}%` : '—'
}

// Formulário de triagem: um rascunho por apontamento, começando no que está
// gravado; o destino vazio começa na sugestão da categoria.
type Rascunho = {
  status: string
  destino: string
  categoria: string
  refCorrecao: string
  notaInterna: string
  respostaAoFundador: string
}
function montarRascunho(a: Linha): Rascunho {
  return {
    status: a.status,
    destino: a.destino ?? FEEDBACK_CATEGORIAS[a.categoria as FeedbackCategoria]?.destino ?? '',
    categoria: a.categoria,
    refCorrecao: a.refCorrecao ?? '',
    notaInterna: a.notaInterna ?? '',
    respostaAoFundador: a.respostaAoFundador ?? '',
  }
}
// Criados fora do render (watch), e só para quem ainda não tem: recarregar a
// fila depois de salvar um item não apaga o que se digitou em outro.
const rascunhos = reactive<Record<string, Rascunho>>({})
watch(
  apontamentos,
  (lista) => {
    for (const a of lista) if (!rascunhos[a.id]) rascunhos[a.id] = montarRascunho(a)
  },
  { immediate: true },
)
function rascunhoDe(a: Linha): Rascunho {
  return rascunhos[a.id] ?? montarRascunho(a)
}

const salvandoId = ref<string | null>(null)
const erro = ref<string | null>(null)
async function salvar(a: Linha) {
  const r = rascunhoDe(a)
  salvandoId.value = a.id
  erro.value = null
  try {
    await $fetch(`/api/admin/feedback/${a.id}`, {
      method: 'PATCH',
      body: { ...r, destino: r.destino || null },
    })
    await refresh()
    const gravado = apontamentos.value.find((x) => x.id === a.id)
    if (gravado) rascunhos[a.id] = montarRascunho(gravado)
  } catch (e: unknown) {
    erro.value =
      (e as { data?: { statusMessage?: string } })?.data?.statusMessage ?? 'Não foi possível salvar a triagem.'
  } finally {
    salvandoId.value = null
  }
}

// Texto lido do documento, sob demanda (pode ter centenas de KB).
const textos = reactive<Record<string, string | null>>({})
async function carregarTexto(a: Linha) {
  if (a.id in textos) return
  const { texto } = await $fetch<{ texto: string | null }>(`/api/admin/feedback/${a.id}/texto`)
  textos[a.id] = texto
}

function seloDo(status: string): string {
  if (status === 'corrigido') return 'ld-selo--verde'
  if (status === 'nao_procede') return 'ld-selo--neutro'
  if (status === 'novo') return 'ld-selo--ocre'
  return 'ld-selo--neutro'
}
</script>

<template>
  <div>
    <header class="admin-cabecalho">
      <h1 class="titulo-1">Feedback</h1>
    </header>

    <AdminNav />

    <section class="ld-painel bloco">
      <h2 class="bloco-titulo">Membros Fundadores</h2>
      <p v-if="!fundadores.length" class="bloco-vazio">
        Nenhuma organização marcada ainda. Dê a vaga em Clientes → + Fundador.
      </p>
      <div v-else class="tabela-rolagem">
        <table class="tabela">
          <thead>
            <tr>
              <th scope="col">Vaga</th>
              <th scope="col">Organização</th>
              <th scope="col">Desde</th>
              <th scope="col" class="th-num">Avaliadas</th>
              <th scope="col" class="th-num">Taxa</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="f in fundadores" :key="f.orgId">
              <td class="celula-num-esq">{{ f.numero }}</td>
              <td>{{ f.nome }}</td>
              <td class="celula-data">{{ dataFmt(f.desde) }}</td>
              <td class="celula-num">{{ f.avaliadas }} de {{ f.concluidas }}</td>
              <td class="celula-num">{{ pct(f) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="ld-painel bloco">
      <div class="fila-topo">
        <h2 class="bloco-titulo bloco-titulo--sem-borda">Apontamentos</h2>
        <div class="filtros">
          <label class="filtro">
            <span class="rotulo">Status</span>
            <select v-model="filtroStatus" class="ld-input filtro-campo">
              <option value="">Todos</option>
              <option v-for="(rotulo, chave) in FEEDBACK_STATUS" :key="chave" :value="chave">
                {{ rotulo }} ({{ data?.porStatus?.[chave] ?? 0 }})
              </option>
            </select>
          </label>
          <label class="filtro">
            <span class="rotulo">Categoria</span>
            <select v-model="filtroCategoria" class="ld-input filtro-campo">
              <option value="">Todas</option>
              <option v-for="(c, chave) in FEEDBACK_CATEGORIAS" :key="chave" :value="chave">{{ c.rotulo }}</option>
            </select>
          </label>
          <label class="filtro">
            <span class="rotulo">Seção</span>
            <select v-model="filtroSecao" class="ld-input filtro-campo">
              <option value="">Todas</option>
              <option v-for="(rotulo, chave) in FEEDBACK_SECOES" :key="chave" :value="chave">{{ rotulo }}</option>
            </select>
          </label>
        </div>
      </div>

      <p v-if="erro" class="ld-erro fila-erro" role="alert">{{ erro }}</p>
      <p v-if="!apontamentos.length" class="bloco-vazio">Nenhum apontamento com esses filtros.</p>

      <ul v-else class="fila">
        <li v-for="a in apontamentos" :key="a.id" class="item">
          <details>
            <summary class="item-resumo">
              <span class="item-linha">
                <span class="item-matricula">
                  Matrícula {{ a.contexto?.numeroMatricula ?? '—' }}
                  <span class="item-cartorio">{{ a.contexto?.cartorioCurto ?? a.contexto?.cartorio ?? '' }}</span>
                </span>
                <span class="ld-selo" :class="seloDo(a.status)">{{ FEEDBACK_STATUS[a.status as keyof typeof FEEDBACK_STATUS] ?? a.status }}</span>
              </span>
              <span class="item-lugar">{{ lugarDo(a) }} — {{ FEEDBACK_CATEGORIAS[a.categoria as FeedbackCategoria]?.rotulo ?? a.categoria }}</span>
              <span class="item-meta">
                {{ FEEDBACK_IMPACTO[a.impacto as keyof typeof FEEDBACK_IMPACTO] ?? a.impacto }}
                · {{ a.orgNome }}<template v-if="a.fundadorNumero"> (nº {{ a.fundadorNumero }})</template>
                · {{ a.autorNome }} · {{ dataFmt(a.createdAt) }}
              </span>
            </summary>

            <div class="item-corpo">
              <div class="item-colunas">
                <div>
                  <h3 class="rotulo item-rotulo">O relatório mostrou</h3>
                  <pre class="item-json">{{ JSON.stringify(a.valorRelatorio, null, 2) }}</pre>
                </div>
                <div>
                  <h3 class="rotulo item-rotulo">Como deveria estar</h3>
                  <p class="item-texto">{{ a.valorCorreto }}</p>
                  <template v-if="a.trechoDocumento">
                    <h3 class="rotulo item-rotulo">Trecho da matrícula</h3>
                    <blockquote class="item-trecho">{{ a.trechoDocumento }}</blockquote>
                  </template>
                  <template v-if="a.fundamento">
                    <h3 class="rotulo item-rotulo">Fundamento</h3>
                    <p class="item-texto">{{ a.fundamento }}</p>
                  </template>
                  <h3 class="rotulo item-rotulo">Generaliza?</h3>
                  <p class="item-texto">{{ FEEDBACK_GENERALIZA[a.generaliza as keyof typeof FEEDBACK_GENERALIZA] ?? a.generaliza }}</p>
                  <h3 class="rotulo item-rotulo">Avaliação geral</h3>
                  <p class="item-texto">
                    {{ a.confianca ? FEEDBACK_CONFIANCA[a.confianca as keyof typeof FEEDBACK_CONFIANCA] : 'Sem resposta de confiança' }}
                    <template v-if="a.comentario"> — “{{ a.comentario }}”</template>
                  </p>
                </div>
              </div>

              <dl class="item-contexto">
                <div><dt>Job</dt><dd class="mono">{{ a.jobId ?? 'apagado' }}</dd></div>
                <div><dt>Páginas</dt><dd>{{ a.contexto?.totalPaginas ?? '—' }}</dd></div>
                <div><dt>Risco</dt><dd>{{ a.contexto?.classificacaoRisco ?? '—' }}</dd></div>
                <div><dt>Incompleta</dt><dd>{{ a.contexto?.matriculaIncompleta ? 'sim' : 'não' }}</dd></div>
                <div><dt>Corretor de leitura</dt><dd>{{ a.contexto?.corretorDeLeitura ? `${a.contexto.corretorDeLeitura.correcoes?.length ?? 0} correção(ões)` : 'não passou' }}</dd></div>
                <div><dt>Autor</dt><dd>{{ a.autorEmail }}</dd></div>
              </dl>

              <details v-if="a.temTexto" class="item-ocr" @toggle="carregarTexto(a)">
                <summary>Texto lido do documento</summary>
                <pre class="item-json item-json--alto">{{ textos[a.id] ?? 'Carregando…' }}</pre>
              </details>

              <form class="triagem" @submit.prevent="salvar(a)">
                <label class="filtro">
                  <span class="rotulo">Status</span>
                  <select v-model="rascunhoDe(a).status" class="ld-input filtro-campo">
                    <option v-for="(rotulo, chave) in FEEDBACK_STATUS" :key="chave" :value="chave">{{ rotulo }}</option>
                  </select>
                </label>
                <label class="filtro">
                  <span class="rotulo">Destino</span>
                  <select v-model="rascunhoDe(a).destino" class="ld-input filtro-campo">
                    <option value="">—</option>
                    <option v-for="(rotulo, chave) in FEEDBACK_DESTINOS" :key="chave" :value="chave">{{ rotulo }}</option>
                  </select>
                </label>
                <label class="filtro">
                  <span class="rotulo">Categoria</span>
                  <select v-model="rascunhoDe(a).categoria" class="ld-input filtro-campo">
                    <option v-for="(c, chave) in FEEDBACK_CATEGORIAS" :key="chave" :value="chave">{{ c.rotulo }}</option>
                  </select>
                </label>
                <label class="filtro">
                  <span class="rotulo">Correção (commit, execução, script)</span>
                  <input v-model="rascunhoDe(a).refCorrecao" class="ld-input filtro-campo" maxlength="500" />
                </label>
                <label class="filtro filtro--largo">
                  <span class="rotulo">Nota interna</span>
                  <textarea v-model="rascunhoDe(a).notaInterna" class="ld-input" rows="2" maxlength="4000" />
                </label>
                <label class="filtro filtro--largo">
                  <span class="rotulo">Resposta ao fundador (ele lê isto)</span>
                  <textarea v-model="rascunhoDe(a).respostaAoFundador" class="ld-input" rows="2" maxlength="2000" />
                </label>
                <div class="triagem-acoes">
                  <button type="submit" class="ld-btn ld-btn--primary ld-btn--sm" :disabled="salvandoId === a.id">
                    {{ salvandoId === a.id ? 'Salvando…' : 'Salvar triagem' }}
                  </button>
                </div>
              </form>
            </div>
          </details>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
.admin-cabecalho {
  margin-bottom: var(--espaco-6);
}
.admin-cabecalho h1 {
  margin: 0;
  color: var(--texto);
}
.bloco {
  margin-bottom: var(--espaco-6);
}
.bloco-titulo {
  margin: 0;
  padding: var(--espaco-4) var(--espaco-6);
  border-bottom: 1px solid var(--linha);
  font-size: 20px;
  font-weight: 600;
  line-height: 26px;
}
.bloco-titulo--sem-borda {
  padding: 0;
  border: 0;
}
.bloco-vazio {
  margin: 0;
  padding: var(--espaco-8) var(--espaco-6);
  text-align: center;
  color: var(--texto-suave);
}

.tabela-rolagem {
  overflow-x: auto;
}
.tabela {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9375rem;
}
.tabela th {
  text-align: left;
  background: var(--fundo);
  color: var(--texto-suave);
  font-size: 12px;
  line-height: 16px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  padding: 10px var(--espaco-6);
  border-bottom: 1px solid var(--linha);
}
.tabela td {
  padding: 12px var(--espaco-6);
  border-bottom: 1px solid var(--linha);
}
.tabela tbody tr:last-child td {
  border-bottom: none;
}
.th-num,
.celula-num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.celula-num-esq {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
}
.celula-data {
  color: var(--texto-suave);
  white-space: nowrap;
}

.fila-topo {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--espaco-4);
  padding: var(--espaco-4) var(--espaco-6);
  border-bottom: 1px solid var(--linha);
}
.filtros {
  display: flex;
  flex-wrap: wrap;
  gap: var(--espaco-3);
}
.filtro {
  display: flex;
  flex-direction: column;
  gap: var(--espaco-1);
  color: var(--texto-suave);
}
.filtro .rotulo {
  text-transform: uppercase;
}
.filtro-campo {
  min-width: 12rem;
  height: 36px;
  padding: 0 10px;
}
.filtro--largo {
  grid-column: 1 / -1;
}
.fila-erro {
  margin: var(--espaco-3) var(--espaco-6) 0;
}

.fila {
  list-style: none;
  margin: 0;
  padding: 0;
}
.item + .item {
  border-top: 1px solid var(--linha);
}
.item-resumo {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: var(--espaco-4) var(--espaco-6);
  cursor: pointer;
  list-style: none;
}
.item-resumo::-webkit-details-marker {
  display: none;
}
.item-resumo:hover {
  background: var(--fundo);
}
.item-resumo:focus-visible {
  outline: 2px solid var(--foco);
  outline-offset: -2px;
}
.item-linha {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--espaco-3);
}
.item-matricula {
  font-weight: 600;
}
.item-cartorio {
  margin-left: var(--espaco-2);
  font-weight: 400;
  color: var(--texto-suave);
}
.item-lugar {
  font-size: 0.9375rem;
}
.item-meta {
  font-size: 0.8125rem;
  color: var(--texto-suave);
}
.item-corpo {
  padding: 0 var(--espaco-6) var(--espaco-6);
}
.item-colunas {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: var(--espaco-6);
}
.item-rotulo {
  margin: var(--espaco-3) 0 var(--espaco-1);
  text-transform: uppercase;
  color: var(--petroleo);
}
.item-texto {
  margin: 0;
  white-space: pre-line;
}
.item-trecho {
  margin: 0;
  padding: var(--espaco-2) var(--espaco-3);
  border-left: 2px solid var(--petroleo);
  background: var(--fundo);
  white-space: pre-line;
}
.item-json {
  max-height: 18rem;
  overflow: auto;
  margin: 0;
  padding: var(--espaco-3);
  border: 1px solid var(--linha);
  border-radius: var(--raio-de-canto);
  background: var(--fundo);
  font-family: var(--ld-font-mono);
  font-size: 0.75rem;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-word;
}
.item-json--alto {
  max-height: 32rem;
}
.item-contexto {
  display: flex;
  flex-wrap: wrap;
  gap: var(--espaco-2) var(--espaco-6);
  margin: var(--espaco-4) 0 0;
  font-size: 0.8125rem;
}
.item-contexto dt {
  color: var(--texto-suave);
}
.item-contexto dd {
  margin: 0;
}
.mono {
  font-family: var(--ld-font-mono);
}
.item-ocr {
  margin-top: var(--espaco-4);
}
.item-ocr summary {
  cursor: pointer;
  font-weight: 600;
  color: var(--petroleo);
}
.item-ocr pre {
  margin-top: var(--espaco-2);
}
.triagem {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr));
  gap: var(--espaco-3);
  margin-top: var(--espaco-4);
  padding-top: var(--espaco-4);
  border-top: 1px solid var(--linha);
}
.triagem textarea {
  resize: vertical;
  font-family: inherit;
}
.triagem-acoes {
  grid-column: 1 / -1;
  display: flex;
  justify-content: flex-end;
}

@media (max-width: 760px) {
  .item-colunas {
    grid-template-columns: 1fr;
  }
}
</style>
