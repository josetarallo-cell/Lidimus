<script setup lang="ts">
import {
  FEEDBACK_BLOCOS_ANALISE,
  FEEDBACK_CATEGORIAS,
  FEEDBACK_CONFIANCA,
  FEEDBACK_SECOES,
  FEEDBACK_TEMPO_POUPADO,
} from '@lidimus/db/feedback'
import type { FeedbackCategoria, FeedbackSecao } from '@lidimus/db/feedback'
import type { Apontamento } from '~/composables/useFeedbackRelatorio'

// Avaliação do relatório pelo Sócio Fundador (18/12/2026). Fica fora da
// prancha, depois dela: não é parte do documento, não sai na impressão, e só
// existe para quem pode avaliar.
//
// A pergunta de confiança é a métrica-mãe (PRODUCT.md: sucesso é o
// profissional confiar no relatório o suficiente para decidir) e é ela que faz
// o relatório contar como avaliado na contrapartida. Os apontamentos item a
// item são o que vira correção; ficam listados aqui com o andamento de cada um.
const feedback = useFeedbackRelatorio()

const confianca = ref('')
const tempoPoupado = ref('')
const comentario = ref('')
const salvando = ref(false)
const erro = ref<string | null>(null)
const salvoAgora = ref(false)

const avaliacao = computed(() => feedback?.avaliacao.value ?? null)
const apontamentos = computed(() => feedback?.apontamentos.value ?? [])

// Carrega o que já foi respondido; a pessoa corrige em vez de recomeçar.
watch(
  avaliacao,
  (a) => {
    confianca.value = a?.confianca ?? ''
    tempoPoupado.value = a?.tempoPoupado ?? ''
    comentario.value = a?.comentario ?? ''
  },
  { immediate: true },
)

const respondidaEm = computed(() => {
  const a = avaliacao.value
  if (!a?.confianca) return null
  return new Date(a.updatedAt).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })
})

async function salvar() {
  if (!feedback || !confianca.value || salvando.value) return
  salvando.value = true
  erro.value = null
  salvoAgora.value = false
  try {
    await feedback.salvarAvaliacao({
      confianca: confianca.value,
      tempoPoupado: tempoPoupado.value || null,
      comentario: comentario.value,
    })
    salvoAgora.value = true
  } catch (e) {
    erro.value = mensagemDeErroFeedback(e, 'Não foi possível salvar a avaliação. Tente novamente.')
  } finally {
    salvando.value = false
  }
}

function lugarDo(a: Apontamento): string {
  const secao = FEEDBACK_SECOES[a.secao as FeedbackSecao] ?? a.secao
  if (!a.referencia) return secao
  if (a.secao === 'analise') {
    return `${secao} · ${FEEDBACK_BLOCOS_ANALISE[a.referencia as keyof typeof FEEDBACK_BLOCOS_ANALISE] ?? a.referencia}`
  }
  if (a.secao === 'proprietarios') {
    return a.referencia.startsWith('pc-')
      ? `Promitente comprador ${a.referencia.slice(3)}`
      : `Proprietário ${a.referencia}`
  }
  return `${a.secao === 'onus' ? 'Ônus' : 'Ato'} ${a.referencia}`
}

function categoriaDo(a: Apontamento): string {
  return FEEDBACK_CATEGORIAS[a.categoria as FeedbackCategoria]?.rotulo ?? a.categoria
}

// Corrigido em verde, não procede em neutro, o resto em andamento.
function seloDo(a: Apontamento): string {
  if (a.status === 'corrigido') return 'ld-selo--verde'
  if (a.status === 'nao_procede') return 'ld-selo--neutro'
  return 'ld-selo--ocre'
}

function editar(a: Apontamento) {
  feedback?.abrir({
    secao: a.secao as FeedbackSecao,
    referencia: a.referencia,
    rotulo: lugarDo(a).split(' · ').at(-1) ?? '',
    apontamento: a,
  })
}

const retirando = ref<string | null>(null)
async function retirar(a: Apontamento) {
  if (!feedback || retirando.value) return
  retirando.value = a.id
  erro.value = null
  try {
    await feedback.retirarApontamento(a.id)
  } catch (e) {
    erro.value = mensagemDeErroFeedback(e, 'Não foi possível retirar o apontamento.')
  } finally {
    retirando.value = null
  }
}

function apontarGeral() {
  feedback?.abrir({ secao: 'geral', referencia: null, rotulo: '' })
}
</script>

<template>
  <section
    v-if="feedback?.habilitado.value"
    class="ar print-hidden"
    aria-labelledby="ar-titulo"
  >
    <header class="ar-topo">
      <p class="rotulo ar-marca">
        <DsIcone nome="escudo" :tamanho="16" />
        Membro Fundador nº {{ feedback.fundador.value?.numero }}
      </p>
      <h2 id="ar-titulo" class="titulo-2 ar-titulo">Avalie este relatório</h2>
      <p class="corpo ar-intro">
        Sua avaliação é o que ensina a Lidimus a acertar nas próximas matrículas. Encontrou algo
        errado num item? Use a bandeira <DsIcone nome="bandeira" :tamanho="14" /> ao lado dele.
      </p>
    </header>

    <form class="ar-form" @submit.prevent="salvar">
      <fieldset class="ar-grupo">
        <legend class="ar-pergunta">Você usaria este relatório para decidir?</legend>
        <div class="ar-escolhas">
          <label v-for="(rotulo, chave) in FEEDBACK_CONFIANCA" :key="chave" class="ar-escolha">
            <input v-model="confianca" type="radio" name="ar-confianca" :value="chave" required />
            <span>{{ rotulo }}</span>
          </label>
        </div>
      </fieldset>

      <fieldset class="ar-grupo">
        <legend class="ar-pergunta">
          Quanto tempo ele poupou? <span class="ar-opcional">(opcional)</span>
        </legend>
        <div class="ar-escolhas">
          <label v-for="(rotulo, chave) in FEEDBACK_TEMPO_POUPADO" :key="chave" class="ar-escolha">
            <input v-model="tempoPoupado" type="radio" name="ar-tempo" :value="chave" />
            <span>{{ rotulo }}</span>
          </label>
        </div>
      </fieldset>

      <div class="ld-campo">
        <label for="ar-comentario" class="ar-pergunta">
          Comentário <span class="ar-opcional">(opcional)</span>
        </label>
        <textarea
          id="ar-comentario"
          v-model="comentario"
          class="ld-input ar-texto"
          rows="3"
          maxlength="4000"
          placeholder="O que faltou, o que sobrou, o que você faria diferente."
        />
      </div>

      <div class="ar-acoes">
        <button type="submit" class="ld-btn ld-btn--primary" :disabled="!confianca || salvando">
          <span v-if="salvando" class="ld-spinner" aria-hidden="true" />
          {{ salvando ? 'Salvando…' : respondidaEm ? 'Atualizar avaliação' : 'Enviar avaliação' }}
        </button>
        <p v-if="respondidaEm" class="ar-situacao" role="status">
          <DsIcone nome="validado" :tamanho="16" />
          {{ salvoAgora ? 'Avaliação salva. Obrigado!' : `Avaliado em ${respondidaEm}.` }}
        </p>
      </div>
      <p v-if="erro" class="ld-erro" role="alert">{{ erro }}</p>
    </form>

    <div class="ar-apontamentos">
      <div class="ar-apontamentos-topo">
        <h3 class="titulo-3 ar-subtitulo">
          Seus apontamentos <span class="ar-contagem">({{ apontamentos.length }})</span>
        </h3>
        <button type="button" class="ld-btn ld-btn--secondary ld-btn--sm" @click="apontarGeral">
          <DsIcone nome="bandeira" :tamanho="14" /> Apontar outro problema
        </button>
      </div>
      <p v-if="!apontamentos.length" class="ar-vazio">
        Nenhum ainda. Cada apontamento chega à equipe com o item exato do relatório, e você acompanha
        aqui e em Conta → Membro Fundador o que foi feito com ele.
      </p>
      <ul v-else class="ar-lista">
        <li v-for="a in apontamentos" :key="a.id" class="ar-item">
          <div class="ar-item-topo">
            <span class="ar-item-lugar">{{ lugarDo(a) }}</span>
            <span class="ld-selo" :class="seloDo(a)">{{ a.statusRotulo }}</span>
          </div>
          <p class="ar-item-categoria">{{ categoriaDo(a) }}</p>
          <p class="ar-item-correto">{{ a.valorCorreto }}</p>
          <p v-if="a.respostaAoFundador" class="ar-item-resposta">
            <strong>Resposta da equipe:</strong> {{ a.respostaAoFundador }}
          </p>
          <div v-if="a.editavel" class="ar-item-acoes">
            <button type="button" class="ld-btn ld-btn--ghost ld-btn--sm" @click="editar(a)">Corrigir</button>
            <button
              type="button"
              class="ld-btn ld-btn--ghost ld-btn--sm"
              :disabled="retirando === a.id"
              @click="retirar(a)"
            >
              Retirar
            </button>
          </div>
        </li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
.ar {
  margin-top: var(--espaco-6);
  padding: var(--espaco-8) calc(var(--espaco-8) + var(--espaco-2));
  background: var(--fundo-elevado);
  border: 1px solid var(--linha);
  border-radius: var(--raio-cartao);
}
.ar-marca {
  display: inline-flex;
  align-items: center;
  gap: var(--espaco-2);
  margin: 0 0 var(--espaco-2);
  text-transform: uppercase;
  color: var(--petroleo);
}
.ar-titulo {
  margin: 0 0 var(--espaco-2);
  color: var(--texto);
}
.ar-intro {
  max-width: 44rem;
  margin: 0;
  color: var(--texto-suave);
  text-wrap: pretty;
}
.ar-intro .ds-icone {
  display: inline-block;
  vertical-align: -2px;
  color: var(--petroleo);
}
.ar-form {
  display: flex;
  flex-direction: column;
  gap: var(--espaco-6);
  margin-top: var(--espaco-6);
  padding-top: var(--espaco-6);
  border-top: 1px solid var(--linha);
}
.ar-grupo {
  margin: 0;
  padding: 0;
  border: 0;
}
.ar-pergunta {
  display: block;
  margin: 0 0 var(--espaco-2);
  padding: 0;
  font-size: 15px;
  font-weight: 600;
  line-height: 22px;
  color: var(--texto);
}
.ar-opcional {
  font-weight: 400;
  color: var(--texto-suave);
}
.ar-escolhas {
  display: flex;
  flex-wrap: wrap;
  gap: var(--espaco-2);
}
/* Escolha única em forma de botão: o rádio fica, porque é ele que dá ao
   teclado e ao leitor de tela o grupo e a seleção. */
.ar-escolha {
  position: relative;
  display: inline-flex;
  align-items: center;
  min-height: 40px;
  padding: 0 var(--espaco-4);
  border: 1px solid var(--texto-suave);
  border-radius: var(--raio-de-canto);
  font-size: 15px;
  font-weight: 500;
  color: var(--texto);
  cursor: pointer;
  transition:
    background var(--ld-dur-estado) var(--ld-ease),
    border-color var(--ld-dur-estado) var(--ld-ease),
    color var(--ld-dur-estado) var(--ld-ease);
}
.ar-escolha input {
  position: absolute;
  opacity: 0;
  inset: 0;
  margin: 0;
  cursor: pointer;
}
.ar-escolha:hover {
  border-color: var(--texto);
}
.ar-escolha:has(input:checked) {
  border-color: var(--petroleo);
  background: var(--petroleo);
  color: var(--sobre-petroleo);
}
.ar-escolha:has(input:focus-visible) {
  outline: 2px solid var(--foco);
  outline-offset: 2px;
}
.ar-texto {
  max-width: 44rem;
  resize: vertical;
  font-family: inherit;
}
.ar-acoes {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--espaco-4);
}
.ar-situacao {
  display: inline-flex;
  align-items: center;
  gap: var(--espaco-2);
  margin: 0;
  font-size: 14px;
  color: var(--verde);
}

.ar-apontamentos {
  margin-top: var(--espaco-8);
  padding-top: var(--espaco-6);
  border-top: 1px solid var(--linha);
}
.ar-apontamentos-topo {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: var(--espaco-3);
  margin-bottom: var(--espaco-4);
}
.ar-subtitulo {
  margin: 0;
  color: var(--texto);
}
.ar-contagem {
  font-weight: 400;
  color: var(--texto-suave);
}
.ar-vazio {
  max-width: 44rem;
  margin: 0;
  font-size: 14px;
  line-height: 20px;
  color: var(--texto-suave);
}
.ar-lista {
  list-style: none;
  margin: 0;
  padding: 0;
}
.ar-item {
  padding: var(--espaco-4) 0;
  border-bottom: 1px solid var(--linha);
}
.ar-item:first-child {
  padding-top: 0;
}
.ar-item:last-child {
  border-bottom: none;
  padding-bottom: 0;
}
.ar-item-topo {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--espaco-3);
}
.ar-item-lugar {
  font-weight: 600;
  font-size: 15px;
}
.ar-item-categoria {
  margin: 2px 0 0;
  font-size: 14px;
  color: var(--texto-suave);
}
.ar-item-correto {
  margin: var(--espaco-2) 0 0;
  font-size: 15px;
  line-height: 22px;
  white-space: pre-line;
}
.ar-item-resposta {
  margin: var(--espaco-2) 0 0;
  padding: var(--espaco-2) var(--espaco-3);
  border-left: 2px solid var(--petroleo);
  font-size: 14px;
  line-height: 20px;
  background: color-mix(in srgb, var(--petroleo) 6%, var(--fundo-elevado));
}
.ar-item-acoes {
  display: flex;
  gap: var(--espaco-2);
  margin-top: var(--espaco-2);
}

@media (max-width: 640px) {
  .ar {
    padding: var(--espaco-6) var(--espaco-4);
  }
  .ar-escolha {
    flex: 1 1 100%;
  }
}
</style>
