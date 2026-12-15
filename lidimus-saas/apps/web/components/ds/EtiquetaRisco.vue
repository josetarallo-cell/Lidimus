<script setup lang="ts">
// EtiquetaRisco do design system: a cor nunca aparece sem o nível escrito
// (Regra do Rótulo, DESIGN.md). O slot troca o texto padrão "RISCO <NÍVEL>",
// por exemplo pelo nome do ônus.
const NIVEIS = { baixo: 'BAIXO', medio: 'MÉDIO', alto: 'ALTO' } as const

const props = withDefaults(defineProps<{ nivel?: keyof typeof NIVEIS }>(), { nivel: 'baixo' })
</script>

<template>
  <span class="ds-risco" :class="`ds-risco--${props.nivel}`">
    <span class="ds-risco-ponto" aria-hidden="true" />
    <slot>RISCO {{ NIVEIS[props.nivel] }}</slot>
  </span>
</template>

<style scoped>
.ds-risco {
  display: inline-flex;
  align-items: center;
  gap: var(--espaco-2);
  padding: var(--espaco-1) var(--espaco-3);
  border: 1.5px solid currentColor;
  border-radius: var(--raio-de-canto);
  background: var(--fundo-elevado);
  font-family: var(--font-texto);
  font-size: 12px;
  line-height: 16px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  white-space: nowrap;
}
.ds-risco-ponto {
  width: 8px;
  height: 8px;
  border-radius: var(--raio-pilula);
  background: currentColor;
}
.ds-risco--baixo {
  color: var(--verde);
}
.ds-risco--medio {
  color: var(--alerta);
}
.ds-risco--alto {
  color: var(--perigo);
}
</style>
