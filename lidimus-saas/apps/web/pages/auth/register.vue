<script setup lang="ts">
import { COOKIE_ACEITE, VERSAO_TERMOS } from '~/shared/termos'
import {
  COOKIE_AUTORIZACAO_FUNDADOR,
  TEXTO_AUTORIZACAO_FUNDADOR,
  VERSAO_AUTORIZACAO_FUNDADOR,
} from '~/shared/fundadores'

definePageMeta({ layout: false })

useHead({ title: 'Criar conta — Lidimus' })

const name = ref('')
const company = ref('')
const email = ref('')
const password = ref('')
const aceitouTermos = ref(false)
const autorizouFundador = ref(false)
const error = ref('')
// Qual campo destacar em vermelho, para o erro não acender campos que estão
// certos.
const erroCampo = ref<'credenciais' | 'termos' | 'fundador' | ''>('')

const termos = ref<{ abrir: () => void } | null>(null)
const loading = ref(false)
const aguardandoVerificacao = ref(false)

const { data: providers } = await useFetch('/api/auth-providers')

const route = useRoute()

// Quem chega por um convite volta para a tela do convite depois de criar a
// conta. Só caminhos internos — `redirect` absoluto viraria trampolim externo.
const destino = computed(() => {
  const r = route.query.redirect
  return typeof r === 'string' && r.startsWith('/') && !r.startsWith('//') ? r : '/ferramentas'
})

// Quem veio do "Assinar …" da página de planos (20/12/2026) traz o destino
// /assinar?plano=…&ciclo=…: o plano fica à vista durante o cadastro, e criar a
// conta leva direto ao pagamento. null para qualquer outro destino.
const assinatura = computed(() => planoDoDestino(destino.value))

// Membro Fundador (20/12/2026): a autorização LGPD da avaliação de relatórios
// é pedida aqui, ao lado dos Termos, para quem cria a conta não passar por uma
// tela a mais antes do pagamento. Quem já tem conta a dá em /membro-fundador.
const fundador = computed(() => !!assinatura.value?.fundador)

// /assinar é rota de servidor (server/routes/assinar.get.ts), não página: a
// navegação do Nuxt procuraria uma página com esse nome e daria 404. Por isso
// a ida para lá é uma navegação de verdade do navegador.
async function irParaDestino() {
  if (assinatura.value) {
    window.location.href = destino.value
    return
  }
  await navigateTo(destino.value)
}

// Quem foi convidado já tem organização esperando: perguntar a empresa aqui
// criaria uma segunda, e o convite é justamente para entrar na de outra pessoa.
const veioDeConvite = computed(() => destino.value.startsWith('/convite/'))

// Volta do callback do Google quando o Better Auth recusa o cadastro
// O better-auth acrescenta ?error=<código>. Os state_* querem dizer que a volta
// do Google chegou depois do prazo (ex.: confirmação de identidade por SMS).
if (route.query.erro === 'google') {
  error.value = String(route.query.error ?? '').startsWith('state')
    ? 'O login com o Google expirou antes de voltar para a Lidimus. É só tentar de novo.'
    : 'Não foi possível criar a conta com o Google. Tente novamente ou use e-mail e senha.'
}

// O aceite viaja num cookie porque precisa sobreviver à ida ao Google e voltar
// no callback, onde a conta de fato nasce e não existe corpo de requisição para
// carregá-lo. SameSite=Lax é o que permite essa volta; 30 minutos bastam para
// preencher o formulário e não deixam a marca envelhecendo no navegador.
function gravarCookieAceite(aceitou: boolean) {
  const base = `${COOKIE_ACEITE}=${aceitou ? VERSAO_TERMOS : ''}; Path=/; SameSite=Lax`
  const seguro = window.location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = aceitou ? `${base}; Max-Age=1800${seguro}` : `${base}; Max-Age=0${seguro}`
}

// Mesmo caminho do aceite dos Termos: cookie de 30 minutos, que o /assinar lê
// e registra antes de abrir o checkout (server/routes/assinar.get.ts).
watch(autorizouFundador, (autorizou) => {
  const base = `${COOKIE_AUTORIZACAO_FUNDADOR}=${autorizou ? VERSAO_AUTORIZACAO_FUNDADOR : ''}; Path=/; SameSite=Lax`
  const seguro = window.location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = autorizou ? `${base}; Max-Age=1800${seguro}` : `${base}; Max-Age=0${seguro}`
  if (autorizou && erroCampo.value === 'fundador') {
    error.value = ''
    erroCampo.value = ''
  }
})

watch(aceitouTermos, (aceitou) => {
  gravarCookieAceite(aceitou)
  // Marcar a caixa já resolve a pendência: manter "é preciso aceitar" na tela
  // depois disso faria a cobrança sobreviver ao seu próprio motivo.
  if (aceitou && erroCampo.value === 'termos') {
    error.value = ''
    erroCampo.value = ''
  }
})

// O aceite vale para os dois caminhos de cadastro: pelo Google a conta nasce
// no callback, então a checagem precisa acontecer antes de sair da página.
function faltaAceitarTermos() {
  if (!aceitouTermos.value) {
    error.value = 'Para criar a conta, é preciso aceitar os Termos e Condições de Uso.'
    erroCampo.value = 'termos'
    return true
  }
  if (fundador.value && !autorizouFundador.value) {
    error.value = 'Para ser Membro Fundador, é preciso autorizar o uso das avaliações.'
    erroCampo.value = 'fundador'
    return true
  }
  return false
}

async function entrarComGoogle() {
  error.value = ''
  erroCampo.value = ''
  if (faltaAceitarTermos()) return
  try {
    const { url } = await $fetch<{ url: string }>('/api/auth/sign-in/social', {
      method: 'POST',
      body: {
        provider: 'google',
        callbackURL: destino.value,
        errorCallbackURL: `/auth/register?erro=google&redirect=${encodeURIComponent(destino.value)}`,
      },
    })
    window.location.href = url
  } catch {
    error.value = 'Não foi possível iniciar o cadastro com Google. Tente novamente.'
  }
}

async function register() {
  error.value = ''
  erroCampo.value = ''
  if (faltaAceitarTermos()) return
  loading.value = true
  try {
    // Com verificação de e-mail ligada, o cadastro não abre sessão: a resposta
    // vem com token null e o usuário precisa confirmar o e-mail antes de entrar.
    const { token } = await $fetch<{ token: string | null }>('/api/auth/sign-up/email', {
      method: 'POST',
      body: {
        name: name.value,
        // `undefined` e não string vazia: é `users.company` nulo que marca a
        // conta como individual e faz as boas-vindas perguntarem a empresa a
        // quem entrou pelo Google.
        company: company.value.trim() || undefined,
        email: email.value,
        password: password.value,
        callbackURL: destino.value,
      },
    })
    if (!token) {
      aguardandoVerificacao.value = true
      return
    }
    await irParaDestino()
  } catch (e: unknown) {
    error.value =
      (e as { data?: { message?: string } })?.data?.message ??
      'Não foi possível criar a conta. Confira os dados e tente novamente.'
    erroCampo.value = 'credenciais'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <AuthMoldura>
    <ResumoPlanoEscolhido
      v-if="assinatura"
      :plano="assinatura.plano"
      :ciclo="assinatura.ciclo"
      :fundador="assinatura.fundador"
    />

    <section v-if="aguardandoVerificacao" class="ld-painel auth-painel">
      <h1 class="titulo-2">Confirme seu e-mail</h1>
      <p class="auth-nota">
        Enviamos um link de confirmação para <strong>{{ email }}</strong>. Abra o link para
        ativar sua conta<template v-if="assinatura"> e seguir direto para o pagamento do
        {{ assinatura.plano.nome }}</template><template v-else> e entrar</template> — ele vale por 1 hora.
      </p>
      <p class="auth-nota">
        Não chegou? Confira a caixa de spam ou
        <NuxtLink :to="{ path: '/auth/login', query: route.query }">tente entrar</NuxtLink> para
        receber um novo link.
      </p>
    </section>

    <section v-else class="ld-painel auth-painel">
      <h1 class="titulo-2">
        {{
          fundador
            ? 'Crie sua conta de Membro Fundador'
            : assinatura
              ? `Crie sua conta para assinar o ${assinatura.plano.nome}`
              : 'Criar conta'
        }}
      </h1>
      <p v-if="assinatura" class="auth-nota">
        Em seguida você vai para o pagamento seguro, com cartão ou Pix.
      </p>
      <p v-else class="auth-nota">
        A primeira análise de matrícula é grátis, e você ainda ganha 150 créditos para as demais
        ferramentas — sem cartão de crédito.
      </p>
      <form class="auth-form" novalidate @submit.prevent="register">
        <label class="ld-campo">
          <span class="ld-label">Nome</span>
          <input
            v-model="name"
            class="ld-input"
            type="text"
            autocomplete="name"
            placeholder="Seu nome completo"
            required
          />
        </label>
        <label v-if="!veioDeConvite" class="ld-campo">
          <span class="ld-label">Empresa <span class="auth-opcional">(opcional)</span></span>
          <input
            v-model="company"
            class="ld-input"
            type="text"
            autocomplete="organization"
            maxlength="120"
            placeholder="Nome do seu escritório ou cartório"
          />
          <span class="auth-dica">
            Deixe em branco se você usa a Lidimus sozinho — dá para criar uma equipe depois.
          </span>
        </label>
        <label class="ld-campo">
          <span class="ld-label">E-mail</span>
          <input
            v-model="email"
            class="ld-input"
            :class="{ 'ld-input--erro': erroCampo === 'credenciais' }"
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
            :class="{ 'ld-input--erro': erroCampo === 'credenciais' }"
            type="password"
            autocomplete="new-password"
            minlength="8"
            required
          />
          <span class="auth-dica">Mínimo de 8 caracteres.</span>
        </label>

        <!-- O aceite fica acima do botão: é a última coisa lida antes da
             ação, e não uma letra miúda depois dela. -->
        <label class="auth-termos" :class="{ 'auth-termos--erro': erroCampo === 'termos' }">
          <input v-model="aceitouTermos" type="checkbox" class="auth-termos-check" />
          <span>
            Li e compreendi os
            <button type="button" class="auth-termos-link" @click="termos?.abrir()">
              Termos e Condições de Uso
            </button>
            e concordo com eles.
          </span>
        </label>

        <label
          v-if="fundador"
          class="auth-termos"
          :class="{ 'auth-termos--erro': erroCampo === 'fundador' }"
        >
          <input v-model="autorizouFundador" type="checkbox" class="auth-termos-check" />
          <span>{{ TEXTO_AUTORIZACAO_FUNDADOR }}</span>
        </label>

        <p v-if="error" class="ld-erro" role="alert">{{ error }}</p>

        <button type="submit" class="ld-btn ld-btn--primary auth-cta" :disabled="loading">
          <span v-if="loading" class="ld-spinner" aria-hidden="true" />
          {{
            loading
              ? 'Criando conta…'
              : assinatura
                ? 'Criar conta e ir para o pagamento'
                : 'Criar conta'
          }}
        </button>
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
          {{ assinatura ? 'Continuar com Google e pagar' : 'Continuar com Google' }}
        </button>
      </template>
    </section>

    <p class="auth-troca">
      Já tem conta?
      <NuxtLink :to="{ path: '/auth/login', query: route.query }">Entrar</NuxtLink>
    </p>
  <TermosModal ref="termos" />
  </AuthMoldura>
</template>

<style scoped>
/* A moldura e as peças comuns (painel, formulário, dica, separador, troca)
   vêm de components/AuthMoldura.vue. */

/* "(opcional)" é qualificador do rótulo, não parte dele: peso e cor abaixo do
   nome do campo para não competir com ele na varredura vertical do formulário. */
.auth-opcional {
  font-weight: 400;
  color: var(--texto-suave);
}
/* ── Aceite dos termos ──────────────────────────────────── */
.auth-termos {
  display: flex;
  align-items: flex-start;
  gap: var(--espaco-2);
  font-size: 13px;
  line-height: 19px;
  color: var(--texto-suave);
  cursor: pointer;
}
.auth-termos-check {
  flex-shrink: 0;
  /* Alinha a caixa à primeira linha do texto, não ao topo da caixa de texto */
  margin-top: 1px;
  width: 1rem;
  height: 1rem;
  accent-color: var(--petroleo);
  cursor: pointer;
}
/* Abre o modal, então é botão — mas lê como link, que é o que a pessoa procura
   ao lado de "Li e compreendi". */
.auth-termos-link {
  padding: 0;
  border: none;
  background: none;
  font: inherit;
  color: var(--petroleo);
  font-weight: 600;
  text-decoration: underline;
  cursor: pointer;
}
.auth-termos-link:hover {
  color: var(--marinho);
}
/* Mesma cor de .ld-erro e .ld-input--erro: perigo no texto e na moldura. */
.auth-termos--erro,
.auth-termos--erro .auth-termos-link {
  color: var(--perigo);
}
.auth-termos--erro .auth-termos-check {
  outline: 2px solid var(--perigo);
  outline-offset: 2px;
}
</style>
