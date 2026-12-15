<script setup lang="ts">
// Régua de etapas do pipeline — componente único para as telas de espera.
//
// Antes existia uma cópia em cada laudo (matrícula e croqui), e elas divergiram:
// tamanhos de marco, espessura de filete e até a animação da etapa ativa eram
// diferentes. A sequência de etapas é informação do produto, não decoração de
// página; mora num lugar só.
const props = withDefaults(
  defineProps<{
    etapas: readonly { key: string; label: string }[]
    /** Índice da etapa em andamento */
    indice: number
    /** Job concluído: todas as etapas viram vistos */
    tudoConcluido?: boolean
    /** Índice que acabou de ser concluído — recebe o carimbo por um instante */
    carimbando?: number | null
    rotulo?: string
  }>(),
  { tudoConcluido: false, carimbando: null, rotulo: 'Etapas' },
)

type Estado = 'done' | 'active' | 'pending'

function estado(i: number): Estado {
  if (props.tudoConcluido) return 'done'
  if (i < props.indice) return 'done'
  if (i === props.indice) return 'active'
  return 'pending'
}
</script>

<template>
  <div class="etapas" role="list" :aria-label="rotulo">
    <template v-for="(s, i) in etapas" :key="s.key">
      <div
        class="etapa"
        role="listitem"
        :class="[`etapa--${estado(i)}`, { 'etapa--carimbo': carimbando === i }]"
      >
        <span class="etapa-marco" aria-hidden="true">
          <svg v-if="estado(i) === 'done'" width="13" height="13" viewBox="0 0 12 12">
            <path d="M2 6.5 5 9.5 10 3" fill="none" stroke="currentColor" stroke-width="2" />
          </svg>
          <span v-else>{{ i + 1 }}</span>
        </span>
        <span class="etapa-label">
          {{ s.label }}
          <span v-if="estado(i) === 'active'" class="sr-only">(em andamento)</span>
        </span>
      </div>
      <span
        v-if="i < etapas.length - 1"
        class="etapa-regua"
        :class="{
          'etapa-regua--vencida': estado(i) === 'done',
          'etapa-regua--corrente': estado(i) === 'active',
        }"
        aria-hidden="true"
      />
    </template>
  </div>
</template>

<style scoped>
/* Régua de etapas: marcos ligados por linha, o ativo em petróleo e os concluídos em verde */
.etapas {
  display: flex;
  align-items: center;
  gap: var(--espaco-4);
  flex-wrap: wrap;
  padding: var(--espaco-4) var(--espaco-6);
  background: var(--fundo-elevado);
  border: 1px solid var(--texto);
  font-family: var(--font-texto);
}

.etapa {
  display: flex;
  align-items: center;
  gap: 10px;
}

/* Marco quadrado — raio 0 em todo lugar (A Regra do Raio Zero) */
.etapa-marco {
  width: 26px;
  height: 26px;
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-texto);
  font-size: 0.8125rem;
  font-weight: 700;
  border: 1px solid var(--linha);
  background: color-mix(in srgb, var(--linha) 40%, var(--fundo));
  color: var(--texto-suave);
  transition:
    background var(--ld-dur-estado) var(--ld-ease),
    color var(--ld-dur-estado) var(--ld-ease),
    border-color var(--ld-dur-estado) var(--ld-ease);
}
.etapa--done .etapa-marco {
  /* Etapa concluída é resultado: verde, como a Saída do design system */
  background: var(--verde);
  border-color: var(--verde);
  color: var(--sobre-verde);
}
/* O acento marca só o que está acontecendo agora — em repouso ele é ruído */
.etapa--active .etapa-marco {
  background: var(--petroleo);
  border-color: var(--petroleo);
  color: var(--sobre-petroleo);
  animation: etapa-pulso 1.8s var(--ld-ease) infinite;
}

/* Carimbo: a etapa que acabou de fechar bate na folha. É a recompensa visível
   de quem esperou um minuto olhando para a tela. */
.etapa--carimbo .etapa-marco {
  animation: etapa-carimbo 260ms var(--ld-ease) 1;
}

.etapa-label {
  font-family: var(--font-texto);
  font-size: 12px;
  line-height: 16px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--texto-suave);
}
.etapa--active .etapa-label,
.etapa--done .etapa-label {
  color: var(--texto);
  font-weight: 700;
}

.etapa-regua {
  flex: 1;
  min-width: 24px;
  height: 1px;
  background: var(--linha);
}
.etapa-regua--vencida {
  background: var(--texto);
}
/* Trecho em curso: um quadrado de acento caminha para a próxima etapa. É
   indeterminado de propósito — o pipeline não reporta percentual, e uma barra
   que se enche sozinha seria progresso inventado. */
.etapa-regua--corrente {
  position: relative;
  overflow: hidden;
}
.etapa-regua--corrente::after {
  content: '';
  position: absolute;
  top: -2px;
  bottom: -2px;
  left: -18px;
  width: 18px;
  background: var(--petroleo);
  animation: etapa-cometa 1.9s var(--ld-ease) infinite;
}

@keyframes etapa-pulso {
  0%,
  100% {
    box-shadow: 0 0 0 0 color-mix(in srgb, var(--petroleo) 45%, transparent);
  }
  55% {
    box-shadow: 0 0 0 7px color-mix(in srgb, var(--petroleo) 0%, transparent);
  }
}

@keyframes etapa-carimbo {
  0% {
    transform: scale(0.86);
  }
  60% {
    transform: scale(1.14);
  }
  100% {
    transform: scale(1);
  }
}

/* `left: 100%` resolve na largura da régua — o quadrado atravessa exatamente o
   vão entre uma etapa e a seguinte, seja qual for a largura da tela */
@keyframes etapa-cometa {
  from {
    left: -18px;
  }
  to {
    left: 100%;
  }
}

/* O reset global de motion só encurta durações (`animation-duration !important`),
   o que não desliga animação nenhuma: quem precisa parar, para aqui. */
@media (prefers-reduced-motion: reduce) {
  .etapa--active .etapa-marco,
  .etapa--carimbo .etapa-marco {
    animation: none;
  }
  .etapa-regua--corrente::after {
    animation: none;
    left: 0;
    width: 100%;
    opacity: 0.35;
  }
}

@media (max-width: 640px) {
  .etapas {
    gap: var(--espaco-2);
    padding: var(--espaco-4);
  }
  /* Em coluna a régua horizontal não liga nada — vira só um traço solto */
  .etapa-regua {
    display: none;
  }
  .etapa {
    width: 100%;
  }
}
</style>
