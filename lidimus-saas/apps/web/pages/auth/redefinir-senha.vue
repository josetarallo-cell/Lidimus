<script setup lang="ts">
definePageMeta({ layout: false })

useHead({ title: 'Redefinir senha — Lidimus' })

const route = useRoute()
const token = computed(() => (route.query.token as string) || '')
// better-auth redireciona com ?error=INVALID_TOKEN quando o link expirou/foi usado
const tokenInvalido = computed(() => Boolean(route.query.error) || !token.value)

const senha = ref('')
const confirmacao = ref('')
const concluido = ref(false)
const loading = ref(false)
const error = ref('')

async function redefinir() {
  error.value = ''
  if (senha.value.length < 8) {
    error.value = 'A senha precisa de pelo menos 8 caracteres.'
    return
  }
  if (senha.value !== confirmacao.value) {
    error.value = 'As senhas não conferem.'
    return
  }
  loading.value = true
  try {
    await $fetch('/api/auth/reset-password', {
      method: 'POST',
      body: { newPassword: senha.value, token: token.value },
    })
    concluido.value = true
  } catch {
    error.value = 'Não foi possível redefinir. O link pode ter expirado — peça um novo.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <AuthMoldura largura="24rem">
    <section class="ld-painel auth-painel">
      <h1 class="titulo-2">Definir nova senha</h1>

      <p v-if="tokenInvalido" class="ld-erro" role="alert">
        Este link de redefinição é inválido ou expirou.
        <NuxtLink to="/auth/esqueci-senha">Peça um novo link</NuxtLink>.
      </p>

      <template v-else-if="!concluido">
        <form class="auth-form" novalidate @submit.prevent="redefinir">
          <label class="ld-campo">
            <span class="ld-label">Nova senha</span>
            <input
              v-model="senha"
              class="ld-input"
              :class="{ 'ld-input--erro': error }"
              type="password"
              autocomplete="new-password"
              required
            />
          </label>
          <label class="ld-campo">
            <span class="ld-label">Confirmar nova senha</span>
            <input
              v-model="confirmacao"
              class="ld-input"
              :class="{ 'ld-input--erro': error }"
              type="password"
              autocomplete="new-password"
              required
            />
          </label>

          <p v-if="error" class="ld-erro" role="alert">{{ error }}</p>

          <button type="submit" class="ld-btn ld-btn--primary auth-cta" :disabled="loading">
            <span v-if="loading" class="ld-spinner" aria-hidden="true" />
            {{ loading ? 'Salvando…' : 'Salvar nova senha' }}
          </button>
        </form>
      </template>

      <template v-else>
        <p class="auth-confirmacao" role="status">Senha redefinida com sucesso.</p>
        <NuxtLink to="/auth/login" class="ld-btn ld-btn--primary auth-cta">Entrar</NuxtLink>
      </template>
    </section>
  </AuthMoldura>
</template>

<style scoped>
/* A moldura e as peças comuns vêm de components/AuthMoldura.vue. */
.auth-confirmacao {
  margin: var(--espaco-4) 0;
  color: var(--texto);
}
</style>
