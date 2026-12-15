<script setup lang="ts">
// Bloco "Na imprensa" da landing: três recortes de notícia que mostram por que
// a ferramenta ao lado importa. O primeiro é o principal (com foto) e ocupa
// duas colunas; os outros dois são notas curtas.
interface Clipe {
  cat: string
  manchete: string
  chamada?: string
  fonte: string
  foto?: string
}

defineProps<{ tema: string; clipes: Clipe[] }>()
</script>

<template>
  <div class="imp">
    <div class="imp-cab">
      <span class="rotulo imp-titulo">Na imprensa</span>
      <span class="corpo-pequeno imp-tema">Por que importa · {{ tema }}</span>
    </div>
    <div class="imp-grade">
      <article
        v-for="(n, i) in clipes"
        :key="n.manchete"
        class="imp-clipe"
        :class="{ 'imp-clipe--principal': i === 0 }"
      >
        <div v-if="n.foto" class="imp-foto">
          <img :src="n.foto" alt="" loading="lazy" />
        </div>
        <div class="imp-texto">
          <span class="rotulo imp-cat">{{ n.cat }}</span>
          <h3 class="imp-manchete" :class="i === 0 ? 'titulo-2' : 'titulo-3'">{{ n.manchete }}</h3>
          <p v-if="n.chamada" class="corpo-pequeno imp-chamada">{{ n.chamada }}</p>
          <p class="imp-fonte">{{ n.fonte }}</p>
        </div>
      </article>
    </div>
  </div>
</template>

<style scoped>
.imp-cab {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--espaco-2) var(--espaco-4);
  padding-bottom: var(--espaco-4);
  margin-bottom: var(--espaco-6);
  border-bottom: 1px solid var(--linha);
}
.imp-titulo {
  text-transform: uppercase;
  color: var(--marinho);
}
.imp-tema {
  color: var(--texto-suave);
}
.imp-grade {
  display: grid;
  grid-template-columns: 2fr 1fr 1fr;
  gap: var(--espaco-6);
}
.imp-clipe {
  display: flex;
  flex-direction: column;
  background: var(--fundo-elevado);
  border: 1px solid var(--linha);
  border-radius: var(--raio-cartao);
  overflow: hidden;
}
.imp-clipe--principal {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
}
.imp-foto {
  min-height: 180px;
  background: var(--linha);
}
.imp-foto img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  /* Fotos de banco de imagem em cor competiam com a paleta da marca; em tons
     de cinza ficam no papel de ilustração. */
  filter: grayscale(1) contrast(1.05);
}
.imp-texto {
  display: flex;
  flex-direction: column;
  gap: var(--espaco-2);
  padding: var(--espaco-4);
}
.imp-cat {
  text-transform: uppercase;
  color: var(--petroleo);
}
.imp-manchete {
  margin: 0;
  color: var(--texto);
  text-wrap: balance;
}
.imp-chamada {
  margin: 0;
  color: var(--texto-suave);
}
.imp-fonte {
  margin: auto 0 0;
  padding-top: var(--espaco-2);
  font-size: 12px;
  line-height: 16px;
  color: var(--texto-suave);
}
@media (max-width: 1000px) {
  .imp-grade {
    grid-template-columns: 1fr 1fr;
  }
  .imp-clipe--principal {
    grid-column: 1 / -1;
  }
}
@media (max-width: 640px) {
  .imp-grade,
  .imp-clipe--principal {
    grid-template-columns: 1fr;
  }
}
</style>
