<script setup lang="ts">
// A aba Assinatura só existe para quem paga a conta. Membro e leitor
// acompanham saldo e extrato em Créditos, mas plano e cobrança são do dono.
const { data: me } = await useFetch('/api/me')

// A aba API depende de duas coisas: ser o dono (quem emite credencial que gasta
// o saldo é quem paga a conta) e o plano incluir API. Esconder não é a proteção —
// os endpoints recusam de todo jeito; é só não oferecer o que levaria 403.
const { data: acesso } = await useAcesso()
const mostrarApi = computed(() => me.value?.donoDaOrg === true && acesso.value?.api === true)
</script>

<template>
  <nav class="conta-nav" aria-label="Seções da conta">
    <NuxtLink to="/conta" class="conta-nav-link" exact-active-class="conta-nav-link--ativa">Perfil</NuxtLink>
    <NuxtLink to="/conta/equipe" class="conta-nav-link" active-class="conta-nav-link--ativa">Equipe</NuxtLink>
    <NuxtLink to="/conta/creditos" class="conta-nav-link" active-class="conta-nav-link--ativa">Créditos</NuxtLink>
    <NuxtLink
      v-if="me?.donoDaOrg"
      to="/conta/assinatura"
      class="conta-nav-link"
      active-class="conta-nav-link--ativa"
    >
      Assinatura
    </NuxtLink>
    <NuxtLink
      v-if="mostrarApi"
      to="/conta/api"
      class="conta-nav-link"
      active-class="conta-nav-link--ativa"
    >
      API
    </NuxtLink>
    <!-- Sócios Fundadores (18/12/2026): a contrapartida do desconto é avaliar
         os relatórios, e é aqui que a equipe acompanha o que falta e o que foi
         feito com cada apontamento. -->
    <NuxtLink
      v-if="me?.socioFundadorNumero"
      to="/conta/fundador"
      class="conta-nav-link"
      active-class="conta-nav-link--ativa"
    >
      Membro Fundador
    </NuxtLink>
  </nav>
</template>

<style scoped>
/* No celular as abas rolam na horizontal em vez de quebrar a linha: cinco
   abas da conta não cabem em 390px. */
.conta-nav {
  display: flex;
  gap: var(--espaco-6);
  border-bottom: 1px solid var(--linha);
  margin-bottom: var(--espaco-6);
  overflow-x: auto;
  scrollbar-width: none;
}
.conta-nav-link {
  color: var(--texto-suave);
  text-decoration: none;
  font-size: 0.9375rem;
  font-weight: 500;
  padding: 10px 0 12px;
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
  white-space: nowrap;
  transition: color var(--ld-dur-estado) var(--ld-ease);
}
.conta-nav-link:hover {
  color: var(--texto);
}
.conta-nav-link--ativa {
  color: var(--texto);
  font-weight: 600;
  border-bottom-color: var(--petroleo);
}
</style>
