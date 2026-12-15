<script setup lang="ts">
// Quadro Entrada / núcleo / Saída do design system: o raciocínio do produto
// (o que entra → o que a Lidimus faz → o que sai) desenhado como três quadros.
// O cabeçalho é a cor do papel do quadro: petróleo (entrada), marinho
// (núcleo), verde (saída).
type Item = string | { texto: string; icone?: string }

const props = withDefaults(
  defineProps<{
    tipo?: 'entrada' | 'nucleo' | 'saida'
    titulo: string
    subtitulo?: string
    itens?: Item[]
  }>(),
  { tipo: 'entrada', subtitulo: undefined, itens: () => [] },
)

const lista = computed(() =>
  props.itens.map((it) => (typeof it === 'string' ? { texto: it, icone: undefined } : it)),
)
</script>

<template>
  <section class="ds-quadro" :class="`ds-quadro--${tipo}`">
    <header class="ds-quadro-cab">
      <span class="ds-quadro-titulo">{{ titulo }}</span>
      <span v-if="subtitulo" class="ds-quadro-sub">{{ subtitulo }}</span>
    </header>
    <ul class="ds-quadro-lista">
      <li v-for="(item, i) in lista" :key="i">
        <DsIcone v-if="item.icone" :nome="item.icone" :tamanho="20" />
        <span>{{ item.texto }}</span>
      </li>
    </ul>
    <footer v-if="$slots.rodape" class="ds-quadro-rod"><slot name="rodape" /></footer>
  </section>
</template>

<style scoped>
.ds-quadro {
  background: var(--fundo-elevado);
  border: 1px solid var(--linha);
  border-radius: var(--raio-cartao);
  overflow: hidden;
  font-family: var(--font-texto);
  color: var(--texto);
}
.ds-quadro-cab {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: var(--espaco-2) var(--espaco-4);
  text-align: center;
  font-size: 12px;
  line-height: 16px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.ds-quadro-sub {
  font-weight: 500;
  letter-spacing: 0.04em;
  opacity: 0.9;
}
.ds-quadro--entrada .ds-quadro-cab {
  background: var(--petroleo);
  color: var(--sobre-petroleo);
}
.ds-quadro--nucleo .ds-quadro-cab {
  background: var(--marinho);
  color: var(--sobre-marinho);
}
.ds-quadro--saida .ds-quadro-cab {
  background: var(--verde);
  color: var(--sobre-verde);
}
.ds-quadro-lista {
  list-style: none;
  margin: 0;
  padding: var(--espaco-2) var(--espaco-4);
}
.ds-quadro-lista li {
  display: flex;
  align-items: center;
  gap: var(--espaco-3);
  padding: var(--espaco-2) 0;
  font-size: 14px;
  line-height: 20px;
  border-bottom: 1px solid var(--linha);
}
.ds-quadro-lista li:last-child {
  border-bottom: 0;
}
.ds-quadro-lista .ds-icone {
  color: var(--petroleo);
}
.ds-quadro-rod {
  padding: var(--espaco-3) var(--espaco-4);
  border-top: 1px solid var(--linha);
  font-size: 14px;
  line-height: 20px;
  color: var(--texto-suave);
}
</style>
