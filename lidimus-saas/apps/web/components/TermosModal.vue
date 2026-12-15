<script setup lang="ts">
// Termos e Condições de Uso. Vive num modal porque o momento de ler é o do
// cadastro — mandar a pessoa para outra página ali significaria perder o
// formulário já preenchido. Quem quiser a versão navegável, com URL própria
// para citar ou arquivar, tem /termos — que renderiza o mesmo TermosTexto.
//
// Este arquivo é só a moldura: cabeçalho, rolagem e saída. O texto das 12
// cláusulas mora em TermosTexto.vue, para que modal e página não possam
// divergir — ver a justificativa lá.
//
// A moldura é a mesma do modal BETA (SeloBeta.vue), no design system Lidimus.

import { VIGENCIA_TERMOS } from '~/shared/termos'

const dialogo = ref<HTMLDialogElement | null>(null)

function abrir() {
  dialogo.value?.showModal()
}

function fechar() {
  dialogo.value?.close()
}

defineExpose({ abrir, fechar })
</script>

<template>
  <dialog ref="dialogo" class="tm" aria-labelledby="tm-titulo">
    <div class="tm-folha">
      <header class="tm-topo">
        <div>
          <p class="rotulo tm-marca">Lidimus</p>
          <h2 id="tm-titulo" class="titulo-2 tm-titulo">Termos e Condições de Uso</h2>
          <p class="tm-vigencia">Vigentes desde {{ VIGENCIA_TERMOS }}</p>
        </div>
        <button type="button" class="tm-fechar" aria-label="Fechar termos" @click="fechar">
          <DsIcone nome="fechar" :tamanho="18" />
        </button>
      </header>

      <div class="tm-corpo">
        <TermosTexto />
      </div>

      <footer class="tm-rodape">
        <p class="tm-nota">
          Leia com atenção: o aceite no cadastro se refere a esta versão dos Termos.
        </p>
        <button type="button" class="ld-btn ld-btn--primary tm-cta" autofocus @click="fechar">Fechar</button>
      </footer>
    </div>
  </dialog>
</template>

<style scoped>
.tm {
  /* dialog nativo sobe para a top layer; o z-index só ordena contra camadas
     próprias, mas manter a escala evita número mágico. */
  z-index: var(--ld-z-modal);
  width: min(46rem, calc(100vw - 2 * var(--espaco-4)));
  max-height: calc(100dvh - 2 * var(--espaco-6));
  padding: 0;
  border: none;
  border-radius: var(--raio-cartao);
  background: transparent;
  color: var(--texto);
  font-family: var(--font-texto);
  overflow: visible;
}
.tm::backdrop {
  background: color-mix(in srgb, var(--marinho) 62%, transparent);
}

.tm-folha {
  max-height: inherit;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--fundo-elevado);
  border-radius: var(--raio-cartao);
  box-shadow: var(--ld-shadow-sobreposto);
}

/* ── Cabeçalho ──────────────────────────────────────────── */
.tm-topo {
  flex-shrink: 0;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--espaco-4);
  padding: var(--espaco-6) var(--espaco-6) var(--espaco-4);
  border-bottom: 1px solid var(--linha);
}
.tm-marca {
  margin: 0 0 var(--espaco-1);
  text-transform: uppercase;
  color: var(--petroleo);
}
.tm-titulo {
  margin: 0;
  color: var(--texto);
  text-wrap: balance;
}
.tm-vigencia {
  margin: var(--espaco-1) 0 0;
  font-size: 13px;
  color: var(--texto-suave);
}
.tm-fechar {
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
.tm-fechar:hover {
  background: var(--fundo);
  border-color: var(--texto);
}

/* ── Corpo ──────────────────────────────────────────────── */
/* O texto é longo por natureza: rola só o corpo, para que título e botão de
   saída continuem à vista durante a leitura. A formatação das cláusulas vem
   de TermosTexto.vue — `scoped` não atravessa para o filho. */
.tm-corpo {
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: var(--espaco-2) var(--espaco-6) var(--espaco-4);
}

/* ── Rodapé ─────────────────────────────────────────────── */
.tm-rodape {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--espaco-4);
  flex-wrap: wrap;
  padding: var(--espaco-4) var(--espaco-6);
  border-top: 1px solid var(--linha);
  background: var(--fundo-elevado);
}
.tm-nota {
  margin: 0;
  flex: 1 1 22ch;
  font-size: 13px;
  line-height: 1.45;
  color: var(--texto-suave);
  max-width: 52ch;
  text-wrap: pretty;
}
.tm-cta {
  flex-shrink: 0;
}

/* ── Entrada ────────────────────────────────────────────── */
@keyframes tm-sobe {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
@keyframes tm-vela {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
.tm[open] .tm-folha {
  animation: tm-sobe var(--ld-dur-superficie) var(--ld-ease) both;
}
.tm[open]::backdrop {
  animation: tm-vela var(--ld-dur-superficie) var(--ld-ease) both;
}
@media (prefers-reduced-motion: reduce) {
  .tm[open] .tm-folha {
    animation: tm-vela 1ms linear both;
  }
}
</style>
