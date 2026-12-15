<script setup lang="ts">
// Aviso de cookies — informativo, um botão.
//
// Deliberadamente NÃO é o banner de "aceitar todos / rejeitar todos /
// configurar". A Lidimus não define nenhum cookie não-necessário: só sessão,
// CSRF do login Google, aceite dos Termos e os cookies de borda da Cloudflare.
// Para cookie necessário a base legal é legítimo interesse ou execução de
// contrato (Guia Orientativo da ANPD, 18/10/2022) — consentimento seria
// inadequado, porque não há escolha real a oferecer. Oferecer "rejeitar todos"
// sem nada para rejeitar é afirmar ao titular algo falso.
//
// O que a lei exige aqui é transparência (art. 9º): que o titular saiba, em
// linguagem clara, o que é guardado e onde ler o detalhe. É isso que este
// componente faz.
//
// Quando o primeiro rastreador entrar, este aviso vira o banner de duas
// camadas — a decisão e o estado já moram em useConsentimento().

const { decidiu, registrarCiencia } = useConsentimento()

// SSR renderizaria o aviso antes de o cookie ser lido no cliente, e ele
// piscaria para quem já o dispensou. Montado no cliente, aparece só uma vez.
const montado = ref(false)
onMounted(() => {
  montado.value = true
})

const visivel = computed(() => montado.value && !decidiu.value)
</script>

<template>
  <Transition name="ac">
    <aside v-if="visivel" class="ac" role="note" aria-label="Aviso sobre cookies">
      <p class="ac-texto">
        Usamos apenas cookies necessários para manter seu login e proteger a plataforma —
        nenhum de publicidade ou de rastreamento.
        <NuxtLink to="/privacidade#cookies" class="ac-link">Saiba o que guardamos</NuxtLink>.
      </p>
      <button type="button" class="ld-btn ld-btn--primary ld-btn--sm ac-cta" @click="registrarCiencia">
        Entendi
      </button>
    </aside>
  </Transition>
</template>

<style scoped>
/* Design system Lidimus desde a fase 2 do rebrand (14/12/2026): cartão
   flutuante (o único caso em que a sombra é permitida) com a ação primária. */
.ac {
  position: fixed;
  z-index: var(--ld-z-modal);
  left: var(--espaco-4);
  right: var(--espaco-4);
  bottom: var(--espaco-4);
  margin-inline: auto;
  max-width: 46rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--espaco-4);
  flex-wrap: wrap;
  padding: var(--espaco-3) var(--espaco-4);
  background: var(--fundo-elevado);
  border: 1px solid var(--linha);
  border-radius: var(--raio-cartao);
  box-shadow: var(--ld-shadow-flutuante);
  font-family: var(--font-texto);
}
.ac-texto {
  margin: 0;
  flex: 1 1 28ch;
  font-size: 13px;
  line-height: 19px;
  color: var(--texto-suave);
  text-wrap: pretty;
}
.ac-link {
  color: var(--petroleo);
  font-weight: 600;
  text-underline-offset: 2px;
}
.ac-cta {
  flex-shrink: 0;
}

.ac-enter-active,
.ac-leave-active {
  transition:
    opacity var(--ld-dur-superficie) var(--ld-ease),
    transform var(--ld-dur-superficie) var(--ld-ease);
}
.ac-enter-from,
.ac-leave-to {
  opacity: 0;
  transform: translateY(8px);
}
@media (prefers-reduced-motion: reduce) {
  .ac-enter-active,
  .ac-leave-active {
    transition: opacity 1ms linear;
  }
  .ac-enter-from,
  .ac-leave-to {
    transform: none;
  }
}
</style>
