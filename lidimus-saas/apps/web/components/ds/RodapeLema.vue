<script setup lang="ts">
// RodapeLema do design system: faixa marinho com o escudo em turquesa e o lema
// em rótulo. "LIDIMUS" e a palavra-chave (`destaque`) saem em turquesa, que
// só é permitida aqui por estar sobre marinho (Regra do Fundo Escuro).
const props = withDefaults(
  defineProps<{ lema?: string; destaque?: string; complemento?: string; icone?: string }>(),
  {
    lema: 'Informação que protege. Confiança que gera valor.',
    destaque: 'protege',
    complemento: undefined,
    icone: 'escudo',
  },
)

const partes = computed(() => {
  const i = props.destaque ? props.lema.indexOf(props.destaque) : -1
  if (i < 0) return { antes: props.lema, meio: '', depois: '' }
  return {
    antes: props.lema.slice(0, i),
    meio: props.destaque,
    depois: props.lema.slice(i + props.destaque.length),
  }
})
</script>

<template>
  <div class="ds-rodape">
    <DsIcone :nome="icone" :tamanho="28" />
    <p class="ds-rodape-lema">
      {{ partes.antes }}<strong v-if="partes.meio">{{ partes.meio }}</strong>{{ partes.depois }}
    </p>
    <span v-if="complemento" class="ds-rodape-comp">{{ complemento }}</span>
  </div>
</template>

<style scoped>
.ds-rodape {
  display: flex;
  align-items: center;
  gap: var(--espaco-4);
  background: var(--marinho);
  color: var(--sobre-marinho);
  border-radius: var(--raio-cartao);
  padding: var(--espaco-3) var(--espaco-6);
  font-family: var(--font-texto);
}
.ds-rodape .ds-icone {
  color: var(--turquesa);
}
.ds-rodape-lema {
  margin: 0;
  font-size: 14px;
  line-height: 20px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}
.ds-rodape-lema strong {
  color: var(--turquesa);
  font-weight: 600;
}
.ds-rodape-comp {
  margin-left: auto;
  padding-left: var(--espaco-4);
  border-left: 1px solid var(--sobre-marinho);
  font-size: 14px;
  line-height: 20px;
}
@media (max-width: 640px) {
  .ds-rodape {
    flex-wrap: wrap;
  }
  /* O lema ocupa o resto da linha ao lado do escudo; só o complemento desce. */
  .ds-rodape-lema {
    flex: 1 1 0;
    min-width: 0;
  }
  .ds-rodape-comp {
    flex-basis: 100%;
    margin-left: 0;
    padding-left: 0;
    border-left: 0;
  }
}
</style>
