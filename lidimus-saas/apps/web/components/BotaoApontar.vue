<script setup lang="ts">
import type { FeedbackSecao } from '@lidimus/db/feedback'

// "Apontar problema" num item do relatório — feedback dos Sócios Fundadores
// (18/12/2026). Só aparece para quem pode avaliar (useFeedbackRelatorio); para
// todo o resto o relatório fica exatamente como era.
//
// Compacto (só o ícone) nas linhas de ato, ônus e proprietário, que se repetem
// às dezenas; com rótulo nos títulos de seção, onde aparece uma vez. O nome
// acessível sempre diz o item ("Apontar problema em Ato R-4"), porque o ícone
// sozinho não diz nada a quem usa leitor de tela.
const props = withDefaults(
  defineProps<{ secao: FeedbackSecao; referencia?: string | null; rotulo: string; compacto?: boolean }>(),
  { referencia: null, compacto: false },
)

const feedback = useFeedbackRelatorio()
const apontados = computed(() => feedback?.apontadosEm(props.secao, props.referencia) ?? 0)
const nome = computed(
  () => `Apontar problema em ${props.rotulo}` + (apontados.value ? ` (${apontados.value} já apontado)` : ''),
)

function abrir() {
  feedback?.abrir({ secao: props.secao, referencia: props.referencia, rotulo: props.rotulo })
}
</script>

<template>
  <button
    v-if="feedback?.habilitado.value"
    type="button"
    class="ba print-hidden"
    :class="{ 'ba--compacto': compacto, 'ba--marcado': apontados > 0 }"
    :aria-label="nome"
    :title="nome"
    @click="abrir"
  >
    <DsIcone nome="bandeira" :tamanho="compacto ? 16 : 14" />
    <span v-if="!compacto" class="ba-texto">Apontar</span>
    <span v-if="apontados" class="ba-contagem" aria-hidden="true">{{ apontados }}</span>
  </button>
</template>

<style scoped>
.ba {
  display: inline-flex;
  align-items: center;
  gap: var(--espaco-1);
  flex-shrink: 0;
  height: 28px;
  padding: 0 var(--espaco-2);
  border: 1px solid transparent;
  border-radius: var(--raio-de-canto);
  background: transparent;
  color: var(--texto-suave);
  font-family: var(--font-texto);
  font-size: 13px;
  font-weight: 600;
  line-height: 1;
  cursor: pointer;
  vertical-align: middle;
  transition:
    background var(--ld-dur-estado) var(--ld-ease),
    color var(--ld-dur-estado) var(--ld-ease),
    border-color var(--ld-dur-estado) var(--ld-ease);
}
.ba:hover {
  border-color: var(--texto-suave);
  color: var(--petroleo);
  background: var(--fundo-elevado);
}
.ba:focus-visible {
  outline: 2px solid var(--foco);
  outline-offset: 2px;
}
/* Alvo de toque de 32px no ícone sozinho: abaixo de 24px o dedo erra a linha. */
.ba--compacto {
  width: 32px;
  height: 32px;
  justify-content: center;
  padding: 0;
}
.ba--marcado {
  color: var(--petroleo);
}
.ba--compacto.ba--marcado {
  width: auto;
  padding: 0 var(--espaco-2);
}
.ba-contagem {
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: var(--raio-pilula);
  background: var(--petroleo);
  color: var(--sobre-petroleo);
  font-size: 11px;
  line-height: 16px;
  text-align: center;
}
</style>
