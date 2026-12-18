<script setup lang="ts">
definePageMeta({ layout: false })

useHead({ title: 'Convite — Lidimus' })

const route = useRoute()
const token = String(route.params.token)
const voltarPara = `/convite/${token}`

// O convite é público: quem ainda não tem conta precisa saber para onde está
// sendo chamado antes de decidir se cria uma.
const { data: convite, error: conviteErro } = await useFetch(`/api/invites/${token}`)

// A sessão pode não existir — 401 aqui é resposta esperada, não falha.
const { data: me } = await useFetch('/api/me', { key: `convite-me-${token}` })

const emailDivergente = computed(
  () =>
    !!me.value &&
    !!convite.value &&
    me.value.email.toLowerCase() !== convite.value.email.toLowerCase(),
)

const motivo = computed(() => {
  const e = conviteErro.value as { statusMessage?: string; data?: { message?: string } } | null
  return e?.data?.message ?? e?.statusMessage ?? 'Este convite não é mais válido.'
})

const aceitando = ref(false)
const erro = ref('')

async function aceitar() {
  erro.value = ''
  aceitando.value = true
  try {
    await $fetch(`/api/invites/${token}/accept`, { method: 'POST' })
    await navigateTo('/ferramentas')
  } catch (e: unknown) {
    erro.value =
      (e as { data?: { message?: string } })?.data?.message ??
      'Não foi possível aceitar o convite. Tente novamente.'
  } finally {
    aceitando.value = false
  }
}
</script>

<template>
  <AuthMoldura>
    <section v-if="conviteErro" class="ld-painel auth-painel">
      <h1 class="titulo-2">Convite indisponível</h1>
      <p class="auth-nota">{{ motivo }}</p>
      <NuxtLink to="/auth/login" class="ld-btn ld-btn--secondary auth-cta">Ir para o login</NuxtLink>
    </section>

    <section v-else class="ld-painel auth-painel">
      <h1 class="titulo-2">Convite para {{ convite?.orgName }}</h1>
      <p class="auth-nota">
        <strong>{{ convite?.convidadoPor }}</strong> convidou <strong>{{ convite?.email }}</strong>
        para usar a Lidimus junto com a equipe. As análises e os créditos são compartilhados —
        você não precisa assinar nada.
      </p>

      <!-- Sem sessão: cria conta ou entra, e volta para cá -->
      <template v-if="!me">
        <NuxtLink
          :to="{ path: '/auth/register', query: { redirect: voltarPara } }"
          class="ld-btn ld-btn--primary auth-cta"
        >
          Criar conta e entrar na equipe
        </NuxtLink>
        <p class="auth-troca">
          Já tem conta?
          <NuxtLink :to="{ path: '/auth/login', query: { redirect: voltarPara } }">Entrar</NuxtLink>
        </p>
      </template>

      <!-- Logado com outro e-mail: o convite é nominal -->
      <template v-else-if="emailDivergente">
        <p class="ld-erro" role="alert">
          Você está conectado como <strong>{{ me.email }}</strong>, mas este convite é para
          <strong>{{ convite?.email }}</strong>. Saia da conta atual e entre com o e-mail
          convidado para aceitá-lo.
        </p>
        <NuxtLink
          :to="{ path: '/auth/login', query: { redirect: voltarPara } }"
          class="ld-btn ld-btn--secondary auth-cta"
        >
          Entrar com outra conta
        </NuxtLink>
      </template>

      <!-- Logado com o e-mail certo -->
      <template v-else>
        <p v-if="erro" class="ld-erro" role="alert">{{ erro }}</p>
        <button
          type="button"
          class="ld-btn ld-btn--primary auth-cta"
          :disabled="aceitando"
          @click="aceitar"
        >
          <span v-if="aceitando" class="ld-spinner" aria-hidden="true" />
          {{ aceitando ? 'Entrando…' : 'Entrar na equipe' }}
        </button>
      </template>
    </section>
  </AuthMoldura>
</template>
