<script setup lang="ts">
// FaixaBeneficios do design system: quatro a cinco itens lado a lado, ícone
// petróleo, título em rótulo e descrição curta, separados por linha. Em tela
// estreita os itens empilham (o artefato só desenha a versão larga).
withDefaults(
  defineProps<{ titulo?: string; itens: { icone?: string; titulo: string; descricao?: string }[] }>(),
  { titulo: undefined },
)
</script>

<template>
  <section class="ds-faixa">
    <h3 v-if="titulo" class="ds-faixa-titulo">{{ titulo }}</h3>
    <ul class="ds-faixa-lista">
      <li v-for="it in itens" :key="it.titulo" class="ds-faixa-item">
        <DsIcone :nome="it.icone ?? 'validado'" :tamanho="32" />
        <div>
          <span class="ds-faixa-item-tit">{{ it.titulo }}</span>
          <span v-if="it.descricao" class="ds-faixa-item-desc">{{ it.descricao }}</span>
        </div>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.ds-faixa {
  background: var(--fundo-elevado);
  border: 1px solid var(--linha);
  border-radius: var(--raio-cartao);
  padding: var(--espaco-6);
  font-family: var(--font-texto);
  color: var(--texto);
}
.ds-faixa-titulo {
  margin: 0 0 var(--espaco-4);
  text-align: center;
  font-size: 12px;
  line-height: 16px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--marinho);
}
.ds-faixa-lista {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
}
.ds-faixa-item {
  flex: 1 1 0;
  display: flex;
  gap: var(--espaco-3);
  align-items: flex-start;
  padding: 0 var(--espaco-4);
  border-left: 1px solid var(--linha);
}
.ds-faixa-item:first-child {
  border-left: 0;
  padding-left: 0;
}
.ds-faixa-item .ds-icone {
  color: var(--petroleo);
}
.ds-faixa-item-tit {
  display: block;
  font-size: 12px;
  line-height: 16px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--petroleo);
}
.ds-faixa-item-desc {
  display: block;
  margin-top: var(--espaco-1);
  font-size: 14px;
  line-height: 20px;
  color: var(--texto-suave);
}
@media (max-width: 860px) {
  .ds-faixa-lista {
    flex-direction: column;
    gap: var(--espaco-4);
  }
  .ds-faixa-item,
  .ds-faixa-item:first-child {
    padding: var(--espaco-4) 0 0;
    border-left: 0;
    border-top: 1px solid var(--linha);
  }
  .ds-faixa-item:first-child {
    padding-top: 0;
    border-top: 0;
  }
}
</style>
