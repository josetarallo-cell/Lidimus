<script setup lang="ts">
// Ícones de linha do design system Lidimus (componente `Icone` do artefato):
// 24×24, traço de 2px, cantos arredondados, sem preenchimento, cor herdada
// (currentColor). Os desenhos do primeiro bloco são cópia dos de lá; os do
// segundo não existem no design system e seguem o equivalente do Lucide,
// como o DESIGN.md manda quando falta um desenho.
type Parte = [tag: 'path' | 'circle' | 'rect', attrs: Record<string, string | number>]

const ICONES: Record<string, Parte[]> = {
  // ── design system ──
  documento: [['path', { d: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z' }], ['path', { d: 'M14 3v5h5' }], ['path', { d: 'M9 13h6' }], ['path', { d: 'M9 17h6' }]],
  escudo: [['path', { d: 'M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6z' }], ['path', { d: 'M9 12l2 2 4-4' }]],
  alerta: [['path', { d: 'M12 4L2.5 20h19z' }], ['path', { d: 'M12 10v4' }], ['path', { d: 'M12 17h.01' }]],
  balanca: [['path', { d: 'M12 4v16' }], ['path', { d: 'M8 20h8' }], ['path', { d: 'M5 8h14' }], ['path', { d: 'M5 8l-3 6a3 3 0 0 0 6 0z' }], ['path', { d: 'M19 8l-3 6a3 3 0 0 0 6 0z' }]],
  relogio: [['circle', { cx: 12, cy: 12, r: 9 }], ['path', { d: 'M12 7v5l3 2' }]],
  alvo: [['circle', { cx: 12, cy: 12, r: 9 }], ['circle', { cx: 12, cy: 12, r: 5 }], ['circle', { cx: 12, cy: 12, r: 1 }]],
  cadeado: [['rect', { x: 5, y: 11, width: 14, height: 10, rx: 2 }], ['path', { d: 'M8 11V7a4 4 0 0 1 8 0v4' }]],
  validado: [['circle', { cx: 12, cy: 12, r: 9 }], ['path', { d: 'M8 12l3 3 5-6' }]],
  lupa: [['circle', { cx: 11, cy: 11, r: 7 }], ['path', { d: 'M20 20l-4-4' }]],
  cadeia: [['circle', { cx: 12, cy: 5, r: 2 }], ['circle', { cx: 6, cy: 19, r: 2 }], ['circle', { cx: 18, cy: 19, r: 2 }], ['path', { d: 'M12 7v5M12 12l-4.6 5.4M12 12l4.6 5.4' }]],
  seta: [['path', { d: 'M5 12h14' }], ['path', { d: 'M13 6l6 6-6 6' }]],
  // ── fora do design system: equivalentes do Lucide ──
  'seta-baixo': [['path', { d: 'M12 5v14' }], ['path', { d: 'M6 13l6 6 6-6' }]],
  mapa: [['path', { d: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z' }], ['path', { d: 'M9 3v15' }], ['path', { d: 'M15 6v15' }]],
  check: [['path', { d: 'M5 12l5 5L20 7' }]],
  chevron: [['path', { d: 'M6 9l6 6 6-6' }]],
  menos: [['path', { d: 'M5 12h14' }]],
  mais: [['path', { d: 'M12 5v14' }], ['path', { d: 'M5 12h14' }]],
  menu: [['path', { d: 'M4 6h16' }], ['path', { d: 'M4 12h16' }], ['path', { d: 'M4 18h16' }]],
  fechar: [['path', { d: 'M6 6l12 12' }], ['path', { d: 'M18 6L6 18' }]],
  // Lucide "flag": apontar um problema num item do relatório (feedback dos
  // Sócios Fundadores, 18/12/2026). O alerta do sistema já significa risco.
  bandeira: [['path', { d: 'M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z' }], ['path', { d: 'M4 22v-7' }]],
}

const props = withDefaults(defineProps<{ nome?: string; tamanho?: number; rotulo?: string }>(), {
  nome: 'documento',
  tamanho: 24,
  rotulo: undefined,
})

const partes = computed(() => ICONES[props.nome] ?? ICONES.documento)
</script>

<template>
  <svg
    class="ds-icone"
    :width="tamanho"
    :height="tamanho"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
    :aria-hidden="rotulo ? undefined : 'true'"
    :role="rotulo ? 'img' : undefined"
    :aria-label="rotulo"
  >
    <component :is="tag" v-for="([tag, attrs], i) in partes" :key="i" v-bind="attrs" />
  </svg>
</template>

<style scoped>
.ds-icone {
  flex: none;
  display: block;
}
</style>
