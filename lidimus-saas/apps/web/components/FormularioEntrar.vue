<script setup lang="ts">
// Formulário de entrar (e-mail/senha e Google). Vive num componente desde
// 17/12/2026, quando a tela de entrar passou a ser também a raiz do site: `/`
// e `/auth/login` mostram o mesmo formulário e não podem divergir. Só funciona
// dentro da <AuthMoldura>, que dá o estilo das peças comuns.
const email = ref('')
const password = ref('')
const error = ref('')
const loading = ref(false)

const { data: providers } = await useFetch('/api/auth-providers')

const route = useRoute()

// Para onde ir depois de entrar. Só caminhos internos: um `redirect` absoluto
// transformaria a tela de login num trampolim para fora do domínio.
const destino = computed(() => {
  const r = route.query.redirect
  return typeof r === 'string' && r.startsWith('/') && !r.startsWith('//') ? r : '/ferramentas'
})

// Quem já tem conta e chegou pelo "Assinar …" da página de planos (20/12/2026)
// vê o plano escolhido aqui também, e entrar leva direto ao pagamento.
const assinatura = computed(() => planoDoDestino(destino.value))

// /assinar é rota de servidor, não página: a navegação do Nuxt daria 404.
async function irParaDestino() {
  if (assinatura.value) {
    window.location.href = destino.value
    return
  }
  await navigateTo(destino.value)
}

// Volta do callback do Google quando o Better Auth recusa o login
// state_* = a volta do Google chegou depois do prazo (ver register.vue)
if (route.query.erro === 'google') {
  error.value = String(route.query.error ?? '').startsWith('state')
    ? 'O login com o Google expirou antes de voltar para a Lidimus. É só tentar de novo.'
    : 'Não foi possível entrar com o Google. Tente novamente ou use e-mail e senha.'
}

async function entrarComGoogle() {
  error.value = ''
  try {
    const { url } = await $fetch<{ url: string }>('/api/auth/sign-in/social', {
      method: 'POST',
      // Sem errorCallbackURL, uma falha no callback do Google devolve o usuário
      // para a landing sem sessão e sem explicação nenhuma.
      body: {
        provider: 'google',
        callbackURL: destino.value,
        errorCallbackURL: `/auth/login?erro=google&redirect=${encodeURIComponent(destino.value)}`,
      },
    })
    window.location.href = url
  } catch {
    error.value = 'Não foi possível iniciar o login com Google. Tente novamente.'
  }
}

async function login() {
  loading.value = true
  error.value = ''
  try {
    await $fetch('/api/auth/sign-in/email', {
      method: 'POST',
      body: { email: email.value, password: password.value, callbackURL: destino.value },
    })
    await irParaDestino()
  } catch (e: unknown) {
    const dados = (e as { data?: { message?: string; code?: string } })?.data
    // O Better Auth recusa a sessão enquanto o e-mail não for confirmado e
    // reenvia o link nesta mesma tentativa (emailVerification.sendOnSignIn).
    error.value =
      dados?.code === 'EMAIL_NOT_VERIFIED'
        ? 'Confirme seu e-mail antes de entrar. Acabamos de reenviar o link — confira sua caixa de entrada e o spam.'
        : (dados?.message ?? 'E-mail ou senha incorretos. Confira os dados e tente novamente.')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <!-- Fundador que já tem conta dá a autorização na tela seguinte
       (/membro-fundador), para onde o /assinar o leva ao entrar. -->
  <ResumoPlanoEscolhido
    v-if="assinatura"
    :plano="assinatura.plano"
    :ciclo="assinatura.ciclo"
    :fundador="assinatura.fundador"
  />

  <section class="ld-painel auth-painel">
    <h1 class="titulo-2">
      {{
        assinatura?.fundador
          ? 'Entre para ser Membro Fundador'
          : assinatura
            ? `Entre para assinar o ${assinatura.plano.nome}`
            : 'Entrar'
      }}
    </h1>
    <form class="auth-form" novalidate @submit.prevent="login">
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
      <label class="ld-campo">
        <span class="ld-label">Senha</span>
        <input
          v-model="password"
          class="ld-input"
          :class="{ 'ld-input--erro': error }"
          type="password"
          autocomplete="current-password"
          required
        />
      </label>

      <p v-if="error" class="ld-erro" role="alert">{{ error }}</p>

      <button type="submit" class="ld-btn ld-btn--primary auth-cta" :disabled="loading">
        <span v-if="loading" class="ld-spinner" aria-hidden="true" />
        {{ loading ? 'Entrando…' : assinatura ? 'Entrar e ir para o pagamento' : 'Entrar' }}
      </button>

      <NuxtLink to="/auth/esqueci-senha" class="auth-esqueci">Esqueci minha senha</NuxtLink>
    </form>

    <template v-if="providers?.google">
      <div class="auth-separador" role="separator">ou</div>
      <button type="button" class="ld-btn ld-btn--secondary auth-cta" @click="entrarComGoogle">
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.66-.22-2.45H12v4.64h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.09 3.57-5.16 3.57-8.81Z"/><!-- ds:permitido: logo do Google -->
          <path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.87-3c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.72-4.96H1.29v3.1A12 12 0 0 0 12 24Z"/><!-- ds:permitido: logo do Google -->
          <path fill="#FBBC05" d="M5.28 14.28a7.2 7.2 0 0 1 0-4.56v-3.1H1.29a12 12 0 0 0 0 10.76l3.99-3.1Z"/><!-- ds:permitido: logo do Google -->
          <path fill="#EA4335" d="M12 4.76c1.76 0 3.34.6 4.59 1.79l3.44-3.44A11.98 11.98 0 0 0 1.29 6.62l3.99 3.1C6.22 6.87 8.87 4.76 12 4.76Z"/><!-- ds:permitido: logo do Google -->
        </svg>
        Entrar com Google
      </button>
    </template>
  </section>

  <p class="auth-troca">
    Não tem conta?
    <NuxtLink :to="{ path: '/auth/register', query: route.query }">Criar conta</NuxtLink>
  </p>
</template>

<style scoped>
/* A moldura e as peças comuns (painel, formulário, separador, troca) vêm de
   components/AuthMoldura.vue, que estiliza pelo seletor `.auth-moldura …`. */
.auth-esqueci {
  align-self: center;
  font-size: 14px;
  color: var(--texto-suave);
  text-decoration: none;
}
.auth-esqueci:hover {
  color: var(--marinho);
  text-decoration: underline;
}
</style>
