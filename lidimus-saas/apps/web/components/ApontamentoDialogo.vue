<script setup lang="ts">
import {
  FEEDBACK_CATEGORIAS,
  FEEDBACK_GENERALIZA,
  FEEDBACK_IMPACTO,
  FEEDBACK_SECOES,
  categoriasDoLugar,
} from '@lidimus/db/feedback'
import type { CamposApontamento } from '~/composables/useFeedbackRelatorio'

// Diálogo de apontamento de problema num item do relatório (Sócios
// Fundadores, 18/12/2026; docs/35-feedback-fundadores.md).
//
// Cada pergunta existe porque responde uma dúvida da triagem: o QUE está
// errado decide para qual parte do sistema o caso vai; COMO deveria estar é o
// valor esperado do caso de regressão; o TRECHO é a prova (o PDF não existe
// mais depois da leitura); o IMPACTO é a prioridade; e "acontece em outras
// matrículas?" é o que separa uma correção pontual de uma regra nova.
//
// Moldura do modal BETA (SeloBeta.vue), no design system Lidimus.
const feedback = useFeedbackRelatorio()
const dialogo = ref<HTMLDialogElement | null>(null)

const vazio = (): CamposApontamento => ({
  categoria: '',
  valorCorreto: '',
  trechoDocumento: '',
  impacto: '',
  generaliza: 'nao_sei',
  fundamento: '',
})
const campos = reactive<CamposApontamento>(vazio())
const enviando = ref(false)
const erro = ref<string | null>(null)

const alvo = computed(() => feedback?.alvo.value ?? null)
const editando = computed(() => !!alvo.value?.apontamento)
const categorias = computed(() =>
  alvo.value ? categoriasDoLugar(alvo.value.secao, alvo.value.referencia) : [],
)
const lugar = computed(() => {
  const a = alvo.value
  if (!a) return ''
  const secao = FEEDBACK_SECOES[a.secao]
  // O item já diz onde está ("Ato AV-1", "Proprietário 2"); repetir a seção
  // só alongava o título no celular. Os blocos da análise ("Riscos") são a
  // exceção: sozinhos, não dizem de que parte do relatório são.
  if (!a.referencia || !a.rotulo) return secao
  return a.secao === 'analise' ? `${secao} · ${a.rotulo}` : a.rotulo
})

watch(alvo, (a) => {
  if (!a) {
    dialogo.value?.open && dialogo.value.close()
    return
  }
  const existente = a.apontamento
  Object.assign(
    campos,
    existente
      ? {
          categoria: existente.categoria,
          valorCorreto: existente.valorCorreto,
          trechoDocumento: existente.trechoDocumento ?? '',
          impacto: existente.impacto,
          generaliza: existente.generaliza,
          fundamento: existente.fundamento ?? '',
        }
      : vazio(),
  )
  // Uma categoria só: não há o que escolher, e a pergunta vazia só atrasa.
  if (!existente && categorias.value.length === 1) campos.categoria = categorias.value[0]!
  erro.value = null
  enviando.value = false
  nextTick(() => dialogo.value?.showModal())
})

// Esc e o botão de fechar passam por aqui: o estado é quem manda no diálogo.
function fechar() {
  feedback?.fechar()
}

async function enviar() {
  if (!feedback || enviando.value) return
  enviando.value = true
  erro.value = null
  try {
    await feedback.enviarApontamento({ ...campos })
    fechar()
  } catch (e) {
    erro.value = mensagemDeErroFeedback(e, 'Não foi possível enviar o apontamento. Tente novamente.')
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <dialog
    v-if="feedback?.habilitado.value"
    ref="dialogo"
    class="ad"
    aria-labelledby="ad-titulo"
    @close="fechar"
    @cancel.prevent="fechar"
  >
    <form class="ad-folha" @submit.prevent="enviar">
      <header class="ad-topo">
        <div>
          <p class="rotulo ad-marca">{{ editando ? 'Corrigir apontamento' : 'Apontar problema' }}</p>
          <h2 id="ad-titulo" class="titulo-3 ad-titulo">{{ lugar }}</h2>
        </div>
        <button type="button" class="ad-fechar" aria-label="Fechar sem enviar" @click="fechar">
          <DsIcone nome="fechar" :tamanho="18" />
        </button>
      </header>

      <div class="ad-corpo">
        <fieldset v-if="categorias.length > 1" class="ad-grupo">
          <legend class="ad-pergunta">O que está errado?</legend>
          <label v-for="c in categorias" :key="c" class="ad-opcao">
            <input v-model="campos.categoria" type="radio" name="ad-categoria" :value="c" required />
            <span>{{ FEEDBACK_CATEGORIAS[c].rotulo }}</span>
          </label>
        </fieldset>

        <div class="ld-campo">
          <label for="ad-correto" class="ad-pergunta">Como deveria estar?</label>
          <p id="ad-correto-dica" class="ad-dica">
            Escreva o dado ou a conclusão correta, como você a daria ao seu cliente.
          </p>
          <textarea
            id="ad-correto"
            v-model="campos.valorCorreto"
            class="ld-input ad-texto"
            rows="3"
            required
            minlength="3"
            maxlength="2000"
            aria-describedby="ad-correto-dica"
          />
        </div>

        <div class="ld-campo">
          <label for="ad-trecho" class="ad-pergunta">
            Trecho da matrícula que mostra isso <span class="ad-opcional">(opcional)</span>
          </label>
          <p id="ad-trecho-dica" class="ad-dica">
            Copie as palavras do documento. Elas são a prova do apontamento e nos ajudam a separar
            erro de leitura de erro de interpretação.
          </p>
          <textarea
            id="ad-trecho"
            v-model="campos.trechoDocumento"
            class="ld-input ad-texto"
            rows="3"
            maxlength="4000"
            aria-describedby="ad-trecho-dica"
          />
        </div>

        <fieldset class="ad-grupo">
          <legend class="ad-pergunta">Qual o impacto?</legend>
          <label v-for="(rotulo, chave) in FEEDBACK_IMPACTO" :key="chave" class="ad-opcao">
            <input v-model="campos.impacto" type="radio" name="ad-impacto" :value="chave" required />
            <span>{{ rotulo }}</span>
          </label>
        </fieldset>

        <fieldset class="ad-grupo">
          <legend class="ad-pergunta">Isso costuma acontecer em outras matrículas?</legend>
          <label v-for="(rotulo, chave) in FEEDBACK_GENERALIZA" :key="chave" class="ad-opcao">
            <input v-model="campos.generaliza" type="radio" name="ad-generaliza" :value="chave" />
            <span>{{ rotulo }}</span>
          </label>
        </fieldset>

        <div class="ld-campo">
          <label for="ad-fundamento" class="ad-pergunta">
            Fundamento <span class="ad-opcional">(opcional)</span>
          </label>
          <p id="ad-fundamento-dica" class="ad-dica">
            Lei, provimento, item das Normas da Corregedoria ou prática do cartório.
          </p>
          <input
            id="ad-fundamento"
            v-model="campos.fundamento"
            class="ld-input"
            type="text"
            maxlength="1000"
            aria-describedby="ad-fundamento-dica"
          />
        </div>

        <p v-if="erro" class="ld-erro" role="alert">{{ erro }}</p>
      </div>

      <footer class="ad-rodape">
        <button type="button" class="ld-btn ld-btn--secondary" @click="fechar">Cancelar</button>
        <button type="submit" class="ld-btn ld-btn--primary" :disabled="enviando">
          <span v-if="enviando" class="ld-spinner" aria-hidden="true" />
          {{ enviando ? 'Enviando…' : editando ? 'Salvar correção' : 'Enviar apontamento' }}
        </button>
      </footer>
    </form>
  </dialog>
</template>

<style scoped>
.ad {
  z-index: var(--ld-z-modal);
  width: min(38rem, calc(100vw - 2 * var(--espaco-4)));
  max-height: calc(100dvh - 2 * var(--espaco-6));
  padding: 0;
  border: none;
  border-radius: var(--raio-cartao);
  background: transparent;
  color: var(--texto);
  font-family: var(--font-texto);
  overflow: visible;
}
.ad::backdrop {
  background: color-mix(in srgb, var(--marinho) 62%, transparent);
}
.ad-folha {
  max-height: inherit;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--fundo-elevado);
  border-radius: var(--raio-cartao);
  box-shadow: var(--ld-shadow-sobreposto);
}
.ad-topo {
  flex-shrink: 0;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--espaco-4);
  padding: var(--espaco-6) var(--espaco-6) var(--espaco-4);
  border-bottom: 1px solid var(--linha);
}
.ad-marca {
  margin: 0 0 var(--espaco-1);
  text-transform: uppercase;
  color: var(--petroleo);
}
.ad-titulo {
  margin: 0;
  color: var(--texto);
}
.ad-fechar {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: 1px solid var(--texto-suave);
  border-radius: var(--raio-de-canto);
  background: transparent;
  color: var(--texto);
  cursor: pointer;
  transition:
    background var(--ld-dur-estado) var(--ld-ease),
    border-color var(--ld-dur-estado) var(--ld-ease);
}
.ad-fechar:hover {
  background: var(--fundo);
  border-color: var(--texto);
}
.ad-corpo {
  display: flex;
  flex-direction: column;
  gap: var(--espaco-6);
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: var(--espaco-6);
}
.ad-grupo {
  display: flex;
  flex-direction: column;
  gap: var(--espaco-1);
  margin: 0;
  padding: 0;
  border: 0;
}
.ad-pergunta {
  margin: 0 0 var(--espaco-1);
  padding: 0;
  font-size: 15px;
  font-weight: 600;
  line-height: 22px;
  color: var(--texto);
}
.ad-opcional {
  font-weight: 400;
  color: var(--texto-suave);
}
.ad-dica {
  margin: 0 0 var(--espaco-2);
  font-size: 14px;
  line-height: 20px;
  color: var(--texto-suave);
}
.ad-opcao {
  display: flex;
  align-items: flex-start;
  gap: var(--espaco-2);
  padding: var(--espaco-2) var(--espaco-3);
  border: 1px solid var(--linha);
  border-radius: var(--raio-de-canto);
  font-size: 15px;
  line-height: 22px;
  cursor: pointer;
  transition:
    border-color var(--ld-dur-estado) var(--ld-ease),
    background var(--ld-dur-estado) var(--ld-ease);
}
.ad-opcao:hover {
  border-color: var(--texto-suave);
}
.ad-opcao:has(input:checked) {
  border-color: var(--petroleo);
  background: color-mix(in srgb, var(--petroleo) 6%, var(--fundo-elevado));
}
.ad-opcao:has(input:focus-visible) {
  outline: 2px solid var(--foco);
  outline-offset: 2px;
}
.ad-opcao input {
  margin: 4px 0 0;
  accent-color: var(--petroleo);
}
.ad-texto {
  resize: vertical;
  min-height: 80px;
  font-family: inherit;
}
.ad-rodape {
  flex-shrink: 0;
  display: flex;
  justify-content: flex-end;
  gap: var(--espaco-3);
  padding: var(--espaco-4) var(--espaco-6);
  border-top: 1px solid var(--linha);
}
@media (max-width: 640px) {
  .ad-rodape .ld-btn {
    flex: 1;
  }
}

@keyframes ad-sobe {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
@keyframes ad-vela {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
.ad[open] .ad-folha {
  animation: ad-sobe var(--ld-dur-superficie) var(--ld-ease) both;
}
.ad[open]::backdrop {
  animation: ad-vela var(--ld-dur-superficie) var(--ld-ease) both;
}
@media (prefers-reduced-motion: reduce) {
  .ad[open] .ad-folha {
    animation: ad-vela 1ms linear both;
  }
}
</style>
