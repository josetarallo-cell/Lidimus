<script setup lang="ts">
// Confirmação do Membro Fundador antes do pagamento (20/12/2026).
//
// Quem cria a conta pelo botão de fundador dá a autorização LGPD no próprio
// cadastro. Esta tela atende quem chega sem ela: quem já tinha conta (entrou
// pelo login, pelo Google ou já estava com a sessão aberta) e quem desistiu no
// Stripe e voltou. O /assinar manda para cá sempre que o cookie da autorização
// não chega; daqui, o botão volta para o /assinar com o cookie gravado.
//
// Pública, como o cadastro: o botão leva ao /assinar, que pede a conta se
// ainda não houver sessão.
import {
  COOKIE_AUTORIZACAO_FUNDADOR,
  TEXTO_AUTORIZACAO_FUNDADOR,
  VERSAO_AUTORIZACAO_FUNDADOR,
} from '~/shared/fundadores'

definePageMeta({ layout: false })
useHead({ title: 'Membro Fundador — Lidimus' })

const route = useRoute()
const ciclo = computed<CicloPlano>(() => (route.query.ciclo === 'anual' ? 'anual' : 'mensal'))
const plano = computed(() => {
  const p = planoPublico(typeof route.query.plano === 'string' ? route.query.plano : null)
  return p && (FUNDADORES_PLANOS as readonly string[]).includes(p.nome) ? p : null
})

const { esgotado } = useVagasFundador()

const AVISOS: Record<string, string> = {
  'fundador-indisponivel':
    'Não conseguimos confirmar a sua vaga com o sistema de pagamento agora. Tente de novo em instantes.',
  erro: 'Não foi possível abrir o pagamento. Tente de novo em instantes.',
}
const aviso = computed(() => {
  const a = route.query.aviso
  return typeof a === 'string' ? (AVISOS[a] ?? '') : ''
})
const cancelado = computed(() => route.query.checkout === 'cancelado')

const autorizou = ref(false)
const erro = ref('')
const indo = ref(false)

function irParaPagamento() {
  erro.value = ''
  if (!plano.value) return
  if (!autorizou.value) {
    erro.value = 'Para ser Membro Fundador, é preciso autorizar o uso das avaliações.'
    return
  }
  const seguro = window.location.protocol === 'https:' ? '; Secure' : ''
  document.cookie =
    `${COOKIE_AUTORIZACAO_FUNDADOR}=${VERSAO_AUTORIZACAO_FUNDADOR}; Path=/; SameSite=Lax; Max-Age=1800${seguro}`
  indo.value = true
  // /assinar é rota de servidor: navegação de verdade, não do roteador.
  window.location.href = linkFundador(plano.value.nome, ciclo.value)
}

watch(autorizou, (sim) => {
  if (sim) erro.value = ''
})
</script>

<template>
  <AuthMoldura>
    <ResumoPlanoEscolhido v-if="plano" :plano="plano" :ciclo="ciclo" :fundador="!esgotado" />

    <section class="ld-painel auth-painel">
      <template v-if="!plano">
        <h1 class="titulo-2">Membro Fundador</h1>
        <p class="auth-nota">
          O desconto de Membro Fundador vale para o Essencial e o Profissional. Escolha um deles
          na página de planos.
        </p>
        <NuxtLink to="/planos#fundadores" class="ld-btn ld-btn--primary auth-cta">
          Ver a oferta
        </NuxtLink>
      </template>

      <template v-else-if="esgotado">
        <h1 class="titulo-2">As vagas se esgotaram</h1>
        <p class="auth-nota">
          As {{ FUNDADORES_VAGAS }} vagas de Membro Fundador já foram ocupadas. Você ainda pode
          assinar o {{ plano.nome }} pelo preço normal.
        </p>
        <a :href="linkAssinar(plano.nome, ciclo)" class="ld-btn ld-btn--primary auth-cta">
          Assinar o {{ plano.nome }}
        </a>
      </template>

      <template v-else>
        <h1 class="titulo-2">Confirme sua vaga de Membro Fundador</h1>
        <p v-if="cancelado" class="auth-nota">
          O pagamento não foi concluído, e a vaga ainda não é sua. Quando quiser, é só seguir de
          novo.
        </p>
        <p v-else class="auth-nota">
          Falta só autorizar o uso das avaliações. Em seguida você vai para o pagamento seguro,
          com cartão ou Pix.
        </p>

        <p v-if="aviso" class="ld-erro" role="alert">{{ aviso }}</p>

        <label class="mf-autorizacao" :class="{ 'mf-autorizacao--erro': !!erro }">
          <input v-model="autorizou" type="checkbox" class="mf-autorizacao-check" />
          <span>{{ TEXTO_AUTORIZACAO_FUNDADOR }}</span>
        </label>

        <p v-if="erro" class="ld-erro" role="alert">{{ erro }}</p>

        <button type="button" class="ld-btn ld-btn--primary auth-cta" :disabled="indo" @click="irParaPagamento">
          <span v-if="indo" class="ld-spinner" aria-hidden="true" />
          {{ indo ? 'Abrindo o pagamento…' : 'Ir para o pagamento' }}
        </button>
      </template>
    </section>
  </AuthMoldura>
</template>

<style scoped>
/* Mesma forma do aceite dos Termos no cadastro (pages/auth/register.vue): a
   pessoa reconhece a caixa e o peso que ela tem. */
.mf-autorizacao {
  display: flex;
  align-items: flex-start;
  gap: var(--espaco-2);
  margin: var(--espaco-4) 0;
  font-size: 13px;
  line-height: 19px;
  color: var(--texto-suave);
  cursor: pointer;
}
.mf-autorizacao-check {
  flex-shrink: 0;
  margin-top: 1px;
  width: 1rem;
  height: 1rem;
  accent-color: var(--petroleo);
  cursor: pointer;
}
.mf-autorizacao--erro {
  color: var(--perigo);
}
.mf-autorizacao--erro .mf-autorizacao-check {
  outline: 2px solid var(--perigo);
  outline-offset: 2px;
}
</style>
