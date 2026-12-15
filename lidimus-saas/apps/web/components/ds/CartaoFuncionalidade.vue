<script setup lang="ts">
// CartaoFuncionalidade do design system: círculo petróleo de 64px com o ícone,
// título e uma lista curta. No material comercial o título vai em caixa-alta;
// no app, em caixa normal (Regra da Caixa), então a caixa-alta é opcional.
withDefaults(
  defineProps<{ icone?: string; titulo: string; itens?: string[]; caixaAlta?: boolean; nivel?: 'h2' | 'h3' }>(),
  { icone: 'documento', itens: () => [], caixaAlta: false, nivel: 'h3' },
)
</script>

<template>
  <article class="ds-func">
    <span class="ds-func-circ"><DsIcone :nome="icone" :tamanho="28" /></span>
    <div class="ds-func-corpo">
      <component :is="nivel" class="ds-func-titulo" :class="{ 'ds-func-titulo--caixa': caixaAlta }">
        {{ titulo }}
      </component>
      <ul v-if="itens.length" class="ds-func-lista">
        <li v-for="t in itens" :key="t">{{ t }}</li>
      </ul>
      <slot />
    </div>
  </article>
</template>

<style scoped>
.ds-func {
  display: flex;
  gap: var(--espaco-4);
  align-items: flex-start;
  font-family: var(--font-texto);
  color: var(--texto);
}
.ds-func-circ {
  flex: none;
  width: 64px;
  height: 64px;
  border-radius: var(--raio-pilula);
  background: var(--petroleo);
  color: var(--sobre-petroleo);
  display: flex;
  align-items: center;
  justify-content: center;
}
.ds-func-corpo {
  min-width: 0;
}
.ds-func-titulo {
  margin: 0 0 var(--espaco-1);
  font-family: var(--font-texto);
  font-weight: 600;
  font-size: 20px;
  line-height: 26px;
  color: var(--texto);
}
.ds-func-titulo--caixa {
  text-transform: uppercase;
}
.ds-func-lista {
  margin: 0;
  padding-left: 18px;
  font-size: 14px;
  line-height: 20px;
  color: var(--texto-suave);
}
</style>
