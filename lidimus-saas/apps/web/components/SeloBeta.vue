<script setup lang="ts">
// Selo "Versão BETA" ao lado da marca, na landing e no painel.
//
// É um botão, não um enfeite: quem vê "BETA" num produto que analisa documento
// jurídico precisa saber o que isso significa antes de confiar no resultado.
// O modal responde as três perguntas que o selo levanta — o que pode dar
// errado, o que fazer quando der, e com quem falar.
//
// Em telas estreitas sobra só "BETA". O rótulo longo compete com a marca e com
// a navegação justamente onde há menos espaço, e "BETA" sozinho já carrega o
// aviso; o modal continua a um toque de distância nos dois tamanhos.
//
// Design system Lidimus (DESIGN.md) desde a fase 2 do rebrand (14/12/2026).
// O z-index e a duração das transições seguem os tokens estruturais --ld-z-* e
// --ld-dur-*, que o design system não tem.

const CONTATO = EMAIL_CONTATO

const dialogo = ref<HTMLDialogElement | null>(null)

function abrir() {
  dialogo.value?.showModal()
}

function fechar() {
  dialogo.value?.close()
}
</script>

<template>
  <button type="button" class="sb-selo" aria-haspopup="dialog" @click="abrir">
    <!-- O rótulo curto e o longo convivem no DOM e alternam por CSS. Trocar o
         texto por JS exigiria observar a largura da janela e ainda pisaria na
         hidratação do SSR, que não sabe o tamanho da tela. -->
    <span class="sb-selo-curto" aria-hidden="true">BETA</span>
    <span class="sb-selo-longo">Versão BETA</span>
  </button>

  <dialog ref="dialogo" class="sb" aria-labelledby="sb-titulo">
    <div class="sb-folha">
      <header class="sb-topo">
        <div>
          <p class="rotulo sb-marca">Lidimus</p>
          <h2 id="sb-titulo" class="titulo-2 sb-titulo">Versão BETA</h2>
        </div>
        <button type="button" class="sb-fechar" aria-label="Fechar aviso" @click="fechar">
          <DsIcone nome="fechar" :tamanho="18" />
        </button>
      </header>

      <div class="sb-corpo">
        <p>
          A Lidimus está em <strong>fase de testes</strong>. A plataforma já é usada em
          trabalho real, mas ainda está sendo ajustada: pode haver
          <strong>inconsistências nos resultados</strong> e
          <strong>interrupções momentâneas de funcionamento</strong>.
        </p>
        <p>
          Trate cada análise como apoio ao seu trabalho, não como palavra final — confira
          o resultado contra o documento original antes de usá-lo em decisão.
        </p>
        <p>
          Encontrou um problema, um resultado estranho ou algo fora do ar? Escreva para
          <a :href="`mailto:${CONTATO}?subject=Lidimus%20BETA%20%E2%80%94%20problema`" class="sb-email">{{ CONTATO }}</a>.
          Relato de erro é o que faz a versão seguinte ser melhor.
        </p>
      </div>

      <footer class="sb-rodape">
        <button type="button" class="ld-btn ld-btn--primary" autofocus @click="fechar">Entendi</button>
      </footer>
    </div>
  </dialog>
</template>

<style scoped>
/* ── Selo ───────────────────────────────────────────────── */
.sb-selo {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  padding: 4px 8px;
  border: 1.5px solid var(--petroleo);
  border-radius: var(--raio-de-canto);
  background: transparent;
  color: var(--petroleo);
  font-family: var(--font-texto);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  line-height: 1;
  cursor: pointer;
  transition:
    background var(--ld-dur-estado) var(--ld-ease),
    color var(--ld-dur-estado) var(--ld-ease);
}
.sb-selo:hover {
  background: var(--petroleo);
  color: var(--sobre-petroleo);
}

/* Só um dos dois rótulos ocupa espaço; o curto some acima do breakpoint. */
.sb-selo-curto {
  display: none;
}
@media (max-width: 640px) {
  .sb-selo-curto {
    display: inline;
  }
  /* Fora do fluxo e do alcance do leitor de tela: o rótulo curto já está
     visível e anunciá-lo duas vezes seria ruído. */
  .sb-selo-longo {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
}

/* ── Modal ──────────────────────────────────────────────── */
.sb {
  /* dialog nativo sobe para a top layer; o z-index só ordena contra camadas
     próprias, mas manter a escala evita número mágico. */
  z-index: var(--ld-z-modal);
  width: min(34rem, calc(100vw - 2 * var(--espaco-4)));
  max-height: calc(100dvh - 2 * var(--espaco-6));
  padding: 0;
  border: none;
  border-radius: var(--raio-cartao);
  background: transparent;
  color: var(--texto);
  font-family: var(--font-texto);
  overflow: visible;
}
.sb::backdrop {
  background: color-mix(in srgb, var(--marinho) 62%, transparent);
}

.sb-folha {
  max-height: inherit;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: var(--fundo-elevado);
  border-radius: var(--raio-cartao);
  box-shadow: var(--ld-shadow-sobreposto);
}

.sb-topo {
  flex-shrink: 0;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--espaco-4);
  padding: var(--espaco-6) var(--espaco-6) var(--espaco-2);
}
.sb-marca {
  margin: 0 0 var(--espaco-1);
  text-transform: uppercase;
  color: var(--petroleo);
}
.sb-titulo {
  margin: 0;
  color: var(--texto);
}
.sb-fechar {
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
.sb-fechar:hover {
  background: var(--fundo);
  border-color: var(--texto);
}

.sb-corpo {
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 0 var(--espaco-6) var(--espaco-4);
}
.sb-corpo p {
  margin: 0 0 var(--espaco-2);
  font-size: 15px;
  line-height: 23px;
  text-wrap: pretty;
}
.sb-corpo p:last-child {
  margin-bottom: 0;
}
.sb-email {
  color: var(--petroleo);
  font-weight: 600;
  word-break: break-word;
}

.sb-rodape {
  flex-shrink: 0;
  display: flex;
  justify-content: flex-end;
  padding: var(--espaco-4) var(--espaco-6);
  border-top: 1px solid var(--linha);
}

@keyframes sb-sobe {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
@keyframes sb-vela {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
.sb[open] .sb-folha {
  animation: sb-sobe var(--ld-dur-superficie) var(--ld-ease) both;
}
.sb[open]::backdrop {
  animation: sb-vela var(--ld-dur-superficie) var(--ld-ease) both;
}
@media (prefers-reduced-motion: reduce) {
  .sb[open] .sb-folha {
    animation: sb-vela 1ms linear both;
  }
}
</style>
