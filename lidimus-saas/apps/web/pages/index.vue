<script setup lang="ts">
// Raiz do site: a tela de entrar. Desde 17/12/2026 é a primeira coisa que o
// visitante vê, a pedido do produto: quem chega a lidimus.com.br quase sempre
// já é cliente e quer trabalhar. Quem ainda não tem conta tem, no painel
// marinho, "Ferramentas" (a apresentação completa, que até então era esta
// página e agora está em /conheca), "Planos" (/planos, só os planos) e
// "Documentação" (/docs).
//
// 20/12/2026: saiu o "Começar agora". O cadastro já tem o "Criar conta" do
// formulário, logo acima dos botões no celular; dois caminhos para o mesmo
// lugar só disputavam a atenção.
definePageMeta({
  layout: false,
  // Quem já tem sessão não precisa ver a tela de entrar: vai direto às
  // ferramentas. useRequestFetch leva o cookie no SSR (ver auth.global.ts).
  // O nuxtApp é capturado antes do await porque o middleware inline não passa
  // pelo transform de contexto assíncrono que os arquivos de middleware/ têm:
  // sem o runWithContext, o navigateTo depois do await respondia 500
  // "[nuxt] instance unavailable" (visto no sandbox em 17/12/2026).
  middleware: [
    async () => {
      const nuxtApp = useNuxtApp()
      const logado = await useRequestFetch()('/api/me').then(
        () => true,
        () => false,
      )
      if (logado) return nuxtApp.runWithContext(() => navigateTo('/ferramentas', { replace: true }))
    },
  ],
})

const url = useRequestURL()
const SITE_TITLE = 'Lidimus — Inteligência documental jurídica e técnica'
const SITE_DESC =
  'Relatórios técnicos de matrícula imobiliária, memoriais descritivos a partir de KML e detecção de ' +
  'manipulação em PDFs — para advogados, engenheiros, arquitetos e cartórios. A primeira análise de ' +
  'matrícula é grátis, mais 150 créditos para as demais ferramentas.'

// A raiz é o endereço que circula em link e mensagem: a prévia continua sendo a
// da marca, não a de uma tela de login.
useHead({
  title: SITE_TITLE,
  meta: [
    { name: 'description', content: SITE_DESC },
    { property: 'og:type', content: 'website' },
    { property: 'og:title', content: SITE_TITLE },
    { property: 'og:description', content: SITE_DESC },
    { property: 'og:url', content: url.origin },
    { property: 'og:image', content: `${url.origin}/og.png` },
    { property: 'og:locale', content: 'pt_BR' },
    { name: 'twitter:card', content: 'summary_large_image' },
    { name: 'twitter:title', content: SITE_TITLE },
    { name: 'twitter:description', content: SITE_DESC },
    { name: 'twitter:image', content: `${url.origin}/og.png` },
  ],
  link: [{ rel: 'canonical', href: url.origin }],
})
</script>

<template>
  <AuthMoldura largura="24rem">
    <FormularioEntrar />

    <template #acoes>
      <div class="auth-moldura-acoes-botoes">
        <NuxtLink to="/conheca#ferramentas" class="ld-btn ld-btn--secondary">Ferramentas</NuxtLink>
        <NuxtLink to="/planos" class="ld-btn ld-btn--secondary">Planos</NuxtLink>
        <NuxtLink to="/docs" class="ld-btn ld-btn--secondary">Documentação</NuxtLink>
      </div>
      <p class="auth-moldura-acoes-nota">
        <DsIcone nome="validado" :tamanho="18" />
        A primeira análise de matrícula é por nossa conta, sem cartão de crédito.
      </p>
    </template>
  </AuthMoldura>
</template>
