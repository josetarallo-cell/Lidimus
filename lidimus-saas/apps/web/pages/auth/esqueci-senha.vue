<script setup lang="ts">
definePageMeta({ layout: false })

useHead({ title: 'Esqueci minha senha — Lidimus' })

const email = ref('')
const enviado = ref(false)
const loading = ref(false)
const error = ref('')

async function solicitar() {
  loading.value = true
  error.value = ''
  try {
    await $fetch('/api/auth/request-password-reset', {
      method: 'POST',
      body: { email: email.value, redirectTo: '/auth/redefinir-senha' },
    })
    // Sempre mostra sucesso — não revelar se o e-mail existe ou não na base
    enviado.value = true
  } catch {
    error.value = 'Não foi possível enviar o e-mail agora. Tente novamente em instantes.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <AuthMoldura largura="24rem">
    <section class="ld-painel auth-painel">
      <h1 class="titulo-2">Recuperar acesso</h1>

      <template v-if="!enviado">
        <p class="auth-instrucao">
          Informe o e-mail da sua conta. Enviaremos um link para você definir uma nova senha.
        </p>
        <form class="auth-form" novalidate @submit.prevent="solicitar">
          <label class="ld-campo">
            <span class="ld-label">E-mail</span>
            <input
              v-model="email"
              class="ld-input"
              :class="{ 'ld-input--erro': error }"
              type="email"
              autocomplete="email"
              placeholder="voce@escritorio.com.br"
              required
            />
          </label>

          <p v-if="error" class="ld-erro" role="alert">{{ error }}</p>

          <button type="submit" class="ld-btn ld-btn--primary auth-cta" :disabled="loading">
            <span v-if="loading" class="ld-spinner" aria-hidden="true" />
            {{ loading ? 'Enviando…' : 'Enviar link de recuperação' }}
          </button>
        </form>
      </template>

      <p v-else class="auth-confirmacao" role="status">
        Se existir uma conta com esse e-mail, o link de redefinição chega em instantes.
        Confira também a caixa de spam.
      </p>
    </section>

    <p class="auth-troca">
      Lembrou a senha?
      <NuxtLink to="/auth/login">Entrar</NuxtLink>
    </p>
  </AuthMoldura>
</template>

<style scoped>
/* A moldura e as peças comuns vêm de components/AuthMoldura.vue. */
.auth-confirmacao {
  margin: 0;
  color: var(--texto);
}
</style>
