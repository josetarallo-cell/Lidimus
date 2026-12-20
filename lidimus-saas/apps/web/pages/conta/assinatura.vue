<script setup lang="ts">
import { beneficioDepoisDePagarTxt } from '~/shared/beneficioDoCadastro'

useHead({ title: 'Assinatura — Lidimus' })

// A aba já não aparece para membro e leitor, mas a URL é adivinhável — e o
// /api/account/subscription abaixo responderia 403 e quebraria a página.
// Manda de volta para Créditos, que é o que essas pessoas podem ver.
const { data: me } = await useFetch('/api/me')
if (me.value && !me.value.donoDaOrg) {
  await navigateTo('/conta/creditos')
}

const { data: assinaturaData, refresh: refreshAssinatura } = await useFetch('/api/account/subscription')
const { data: planos } = await useFetch('/api/billing/plans')

// Cancelada conta como "sem assinatura": o usuário vê a grade de planos e assina de novo
const assinatura = computed(() => {
  const sub = assinaturaData.value?.subscription
  return sub && sub.status !== 'canceled' ? sub : null
})

const statusSelo: Record<string, { classe: string; texto: string }> = {
  trialing: { classe: 'ld-selo--neutro', texto: 'Período de teste' },
  active: { classe: 'ld-selo--verde', texto: 'Ativa' },
  past_due: { classe: 'ld-selo--ocre', texto: 'Pagamento pendente' },
  canceled: { classe: 'ld-selo--neutro', texto: 'Cancelada' },
}

const route = useRoute()

// Desde 20/12/2026 o "Assinar …" da página de planos vai direto ao Stripe pela
// rota de servidor /assinar, passando pelo cadastro quando preciso. Esta tela
// recebe ?plano=<nome>&ciclo=<mensal|anual> quando a pessoa volta: desistiu no
// Stripe (?checkout=cancelado) ou o /assinar não pôde abrir o checkout
// (?aviso=…). A grade abre no ciclo escolhido e com o plano marcado, e o
// clique em "Assinar" aqui tenta de novo.
const ciclo = ref<'mensal' | 'anual'>(route.query.ciclo === 'anual' ? 'anual' : 'mensal')
const planoEscolhido = computed(() =>
  typeof route.query.plano === 'string' ? route.query.plano : '',
)

onMounted(() => {
  if (!planoEscolhido.value || assinatura.value) return
  document.getElementById('plano-escolhido')?.scrollIntoView({ block: 'center' })
})

// Preço com centavos só quando existem — R$ 29,90 e R$ 197, nunca "R$ 197,00".
// O espaço é inquebrável: "R$" nunca fica sozinho no fim da linha.
function precoFmt(cents: number): string {
  const valor = cents / 100
  const opts = Number.isInteger(valor) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 }
  return 'R$\u00A0' + valor.toLocaleString('pt-BR', opts)
}

// Desconto do anual (2 meses), calculado sobre o mensal — mesma conta da página pública
function economiaAnual(plano: { monthlyPriceCents: number; annualPriceCents: number }) {
  const cheio = plano.monthlyPriceCents * 12
  const eco = cheio - plano.annualPriceCents
  if (eco <= 0) return null
  return { cheio: precoFmt(cheio), eco: precoFmt(eco), pct: Math.round((eco / cheio) * 100) }
}

// Volume acima do Escritório é contrato — não tem checkout self-service
const enterpriseMailto = mailtoContato(
  'Lidimus%20Enterprise%20%E2%80%94%20contato%20comercial',
  'Ol%C3%A1%2C%20tenho%20interesse%20no%20plano%20Enterprise%20da%20Lidimus.%0AEscrit%C3%B3rio%2Fempresa%3A%20%0AVolume%20estimado%20de%20documentos%2Fm%C3%AAs%3A%20',
)

// Portal de faturamento do Stripe (login por e-mail): faturas, recibos e gastos
const portalFaturamentoUrl = STRIPE_PORTAL_LOGIN_URL

function dataFmt(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR')
}

const carregando = ref('')
const erro = ref('')

// Retorno do checkout do Stripe (?checkout=sucesso|cancelado)
const checkoutRetorno = computed(() => route.query.checkout as string | undefined)

// Por que o /assinar trouxe a pessoa para cá em vez de ir ao Stripe
// (server/lib/destinoAssinar.ts). Só códigos fixos chegam pela URL; o texto
// mora aqui.
const AVISOS: Record<string, string> = {
  'plano-invalido': 'Não encontramos o plano escolhido. Escolha um plano abaixo.',
  'sob-contrato': 'Este plano é contratado com o nosso comercial. Fale com a gente pelo botão abaixo.',
  'ja-assinante': 'Sua organização já tem uma assinatura ativa. Para mudar de plano, use "Alterar plano".',
  equipe:
    'Sua organização tem mais usuários do que este plano permite. Escolha um plano maior ou remova membros em Conta → Equipe.',
  erro: 'Não foi possível abrir o pagamento agora. Tente de novo pelo botão "Assinar" do plano.',
  // Membro Fundador (20/12/2026): o /assinar com ?fundador=1 cai aqui quando o
  // desconto não pode ser dado. O plano segue marcado, pelo preço normal.
  'fundador-esgotado':
    'As vagas de Membro Fundador se esgotaram. Você ainda pode assinar o plano abaixo pelo preço normal.',
  'fundador-plano': 'O desconto de Membro Fundador vale só para o Essencial e o Profissional.',
  'fundador-indisponivel':
    'Não conseguimos confirmar a vaga de Membro Fundador agora. Tente de novo pela página de planos.',
}
const aviso = computed(() => AVISOS[route.query.aviso as string] ?? '')

// ── Assinatura confirmada: o que o cadastro acrescentou (20/12/2026) ─────────
// Quem assinou direto da página de planos nunca viu os créditos de boas-vindas
// nem a análise grátis. A tela de confirmação diz o saldo já somado e se a
// primeira análise continua por nossa conta (shared/beneficioDoCadastro.ts).
const { data: creditos, refresh: refreshCreditos } = await useFetch('/api/account/credits')
const { data: acessoConta, refresh: refreshAcesso } = await useAcesso()

// Os créditos do plano entram pelo invoice.paid, que pode chegar depois da
// volta do Stripe (com Pix, bem depois). Antes de haver um crédito de compra
// posterior à assinatura, o saldo ainda não tem os créditos do plano, e dizer
// "somando os do plano" seria falso.
const creditosDoPlanoChegaram = computed(() => {
  const desde = assinatura.value?.createdAt
  if (!desde) return false
  const inicio = new Date(desde).getTime() - 60_000
  return (creditos.value?.transactions ?? []).some(
    (t) => t.reason === 'purchase' && new Date(t.createdAt).getTime() >= inicio,
  )
})

const beneficioConfirmado = computed(() => {
  if (checkoutRetorno.value !== 'sucesso' || !assinatura.value || !creditosDoPlanoChegaram.value) return ''
  return beneficioDepoisDePagarTxt({
    saldo: creditos.value?.balance ?? 0,
    cortesia: (acessoConta.value?.cortesiasMatricula ?? 0) > 0,
    incluiMatricula: assinatura.value.features?.ferramentas?.includes('matricula') ?? false,
  })
})

// Na volta do Stripe, pergunta de novo por até um minuto até a assinatura e os
// créditos aparecerem. Um Pix que demore mais que isso continua valendo: o
// aviso fica em "confirmando", e a próxima visita já mostra tudo.
onMounted(async () => {
  if (checkoutRetorno.value !== 'sucesso') return
  for (let i = 0; i < 20 && !beneficioConfirmado.value; i++) {
    await new Promise((r) => setTimeout(r, 3000))
    await Promise.all([refreshAssinatura(), refreshCreditos(), refreshAcesso()])
  }
})

// Assinar: cria uma Checkout Session no Stripe e redireciona
async function assinar(planId: string) {
  erro.value = ''
  carregando.value = planId
  try {
    const { url } = await $fetch<{ url: string }>('/api/billing/checkout', {
      method: 'POST',
      body: { planId, cycle: ciclo.value },
    })
    window.location.href = url
  } catch {
    erro.value = 'Não foi possível iniciar o pagamento. Tente novamente.'
    carregando.value = ''
  }
}

// Gerenciar: abre o Customer Portal do Stripe (cartão, cancelamento, faturas)
async function gerenciar() {
  erro.value = ''
  carregando.value = 'portal'
  try {
    const { url } = await $fetch<{ url: string }>('/api/billing/portal', { method: 'POST' })
    window.location.href = url
  } catch {
    erro.value = 'Não foi possível abrir o portal de gestão. Tente novamente.'
    carregando.value = ''
  }
}

// ── Migração de plano ──────────────────────────────────────────────────────
const alterandoPlano = ref(false)
const mudancaOk = ref('')

const outrosPlanos = computed(() => {
  if (!planos.value || !assinatura.value) return []
  // Sob contrato fica de fora: a troca passa pelo Stripe, e o servidor recusa
  // esses planos — oferecer o botão seria oferecer um 403.
  return planos.value.filter(
    (p) => p.name !== assinatura.value!.planName && !p.features?.sobContrato,
  )
})

function ehUpgrade(plano: { monthlyPriceCents: number }): boolean {
  return plano.monthlyPriceCents > (assinatura.value?.monthlyPriceCents ?? 0)
}

async function mudarPlano(plano: { id: string; name: string; monthlyPriceCents: number }) {
  const upgrade = ehUpgrade(plano)
  const aviso = upgrade
    ? `Mudar para o ${plano.name} agora? A diferença proporcional do ciclo é cobrada no cartão e os créditos adicionais entram na hora.`
    : `Mudar para o ${plano.name}? A mudança vale a partir da próxima renovação — você mantém o preço e os créditos já pagos até lá.`
  if (!confirm(aviso)) return

  erro.value = ''
  mudancaOk.value = ''
  carregando.value = plano.id
  try {
    const resp = await $fetch<{ change: string; planName: string; effective: string }>(
      '/api/billing/change-plan',
      { method: 'POST', body: { planId: plano.id } },
    )
    mudancaOk.value =
      resp.effective === 'agora'
        ? `Plano alterado para ${resp.planName}. Os créditos adicionais já estão no seu saldo.`
        : `Plano alterado para ${resp.planName} a partir da próxima renovação.`
    alterandoPlano.value = false
    await refreshAssinatura()
  } catch (e: unknown) {
    erro.value =
      (e as { data?: { statusMessage?: string } })?.data?.statusMessage ??
      'Não foi possível alterar o plano. Tente novamente.'
  } finally {
    carregando.value = ''
  }
}
</script>

<template>
  <div>
    <header class="conta-cabecalho">
      <h1 class="titulo-1">Assinatura</h1>
    </header>

    <ContaNav />

    <p v-if="erro" class="erro" role="alert">{{ erro }}</p>

    <p v-if="aviso" class="retorno" role="status">{{ aviso }}</p>

    <p v-if="checkoutRetorno === 'sucesso' && beneficioConfirmado" class="retorno retorno--ok" role="status">
      <strong>Assinatura do {{ assinatura?.planName }} confirmada.</strong> {{ beneficioConfirmado }}
    </p>
    <p v-else-if="checkoutRetorno === 'sucesso'" class="retorno retorno--ok" role="status">
      Pagamento recebido. Estamos confirmando a assinatura, e os créditos do plano aparecem aqui
      em instantes.
    </p>
    <p v-else-if="checkoutRetorno === 'cancelado'" class="retorno" role="status">
      Pagamento cancelado — nenhuma cobrança foi feita.
    </p>

    <p v-if="mudancaOk" class="retorno retorno--ok" role="status">{{ mudancaOk }}</p>

    <template v-if="assinatura">
      <section class="ld-painel atual">
        <div class="atual-info">
          <p class="atual-rotulo">Plano atual</p>
          <p class="atual-plano">{{ assinatura.planName }}</p>
          <p class="atual-preco">
            <span>{{ precoFmt(assinatura.priceCents ?? assinatura.monthlyPriceCents) }}</span>
            {{ assinatura.cycle === 'anual' ? '/ano' : '/mês' }}
          </p>
          <p class="atual-detalhe">
            <span class="ld-selo" :class="statusSelo[assinatura.status]?.classe">
              {{ statusSelo[assinatura.status]?.texto ?? assinatura.status }}
            </span>
            <span v-if="assinatura.currentPeriodEnd" class="atual-renovacao">
              Próxima cobrança em {{ dataFmt(assinatura.currentPeriodEnd) }}
            </span>
          </p>
          <p class="atual-creditos">{{ assinatura.creditsPerCycle.toLocaleString('pt-BR') }} créditos por ciclo</p>
          <ul v-if="assinatura.features?.specs?.length" class="atual-specs">
            <li v-for="spec in assinatura.features.specs" :key="spec">{{ spec }}</li>
          </ul>
        </div>
        <div class="atual-acoes">
          <button
            type="button"
            class="ld-btn ld-btn--primary"
            :aria-expanded="alterandoPlano"
            @click="alterandoPlano = !alterandoPlano"
          >
            Alterar plano
          </button>
          <button
            type="button"
            class="ld-btn ld-btn--secondary"
            :disabled="carregando === 'portal'"
            @click="gerenciar"
          >
            {{ carregando === 'portal' ? 'Abrindo…' : 'Gerenciar assinatura' }}
          </button>
        </div>
      </section>

      <section v-if="alterandoPlano" class="ld-painel migracao">
        <h2 class="migracao-titulo">Alterar plano</h2>
        <p class="migracao-regras">
          <strong>Upgrade</strong> vale na hora: a diferença proporcional do ciclo é cobrada no
          cartão e os créditos adicionais entram imediatamente.
          <strong>Downgrade</strong> vale na próxima renovação: você mantém o preço e os créditos
          já pagos até lá, sem cobrança nem estorno.
        </p>
        <div class="migracao-opcoes">
          <article v-for="plano in outrosPlanos" :key="plano.id" class="migracao-opcao">
            <div class="migracao-opcao-info">
              <p class="migracao-opcao-nome">
                {{ plano.name }}
                <span class="ld-selo" :class="ehUpgrade(plano) ? 'ld-selo--verde' : 'ld-selo--neutro'">
                  {{ ehUpgrade(plano) ? 'Upgrade' : 'Downgrade' }}
                </span>
              </p>
              <p class="migracao-opcao-detalhe">
                {{ precoFmt(plano.monthlyPriceCents) }}/mês ·
                {{ plano.creditsPerCycle.toLocaleString('pt-BR') }} créditos/mês
              </p>
              <p v-if="plano.features?.specs?.length" class="migracao-opcao-specs">
                {{ plano.features.specs.join(' · ') }}
              </p>
            </div>
            <button
              type="button"
              class="ld-btn ld-btn--sm"
              :class="ehUpgrade(plano) ? 'ld-btn--primary' : 'ld-btn--secondary'"
              disabled
              aria-disabled="true"
              title="Mudança de plano em breve"
              @click="mudarPlano(plano)"
            >
              Mudar para {{ plano.name }}
            </button>
          </article>
        </div>
      </section>
    </template>

    <section v-else>
      <div class="escolha-cabecalho">
        <p class="escolha-texto">
          Nenhuma assinatura ativa. Assine um plano para receber créditos todo ciclo.
        </p>
        <div class="ciclo" role="group" aria-label="Ciclo de cobrança">
          <button
            type="button"
            class="ciclo-opcao"
            :class="{ 'ciclo-opcao--ativa': ciclo === 'mensal' }"
            :aria-pressed="ciclo === 'mensal'"
            @click="ciclo = 'mensal'"
          >
            Mensal
          </button>
          <button
            type="button"
            class="ciclo-opcao"
            :class="{ 'ciclo-opcao--ativa': ciclo === 'anual' }"
            :aria-pressed="ciclo === 'anual'"
            @click="ciclo = 'anual'"
          >
            Anual
          </button>
        </div>
      </div>

      <div class="planos-grade">
        <article
          v-for="plano in planos"
          :id="plano.name === planoEscolhido ? 'plano-escolhido' : undefined"
          :key="plano.id"
          class="ld-painel plano"
          :class="{
            'plano--destaque': plano.features?.destaque,
            'plano--escolhido': plano.name === planoEscolhido,
          }"
        >
          <!-- As faixas abaixo são sempre renderizadas, mesmo vazias: é o que
               permite ao subgrid alinhar preço, franquia e CTA entre os cards -->
          <div class="plano-faixa-selo">
            <span v-if="plano.features?.destaque" class="ld-selo ld-selo--verde">Mais popular</span>
          </div>
          <h2 class="plano-nome">{{ plano.name }}</h2>
          <p class="plano-resumo">{{ plano.features?.resumo }}</p>
          <div class="plano-preco-bloco">
            <!-- Enterprise não tem preço de tabela: mostrar "R$ 0,00" seria
                 mentira, e mostrar um valor inventado, pior. -->
            <p v-if="plano.features?.sobContrato" class="plano-preco plano-preco--contrato">
              <span>Sob contrato</span>
            </p>
            <template v-else>
              <p class="plano-preco">
                <span>{{ precoFmt(ciclo === 'anual' ? plano.annualPriceCents : plano.monthlyPriceCents) }}</span>
                {{ ciclo === 'anual' ? '/ano' : '/mês' }}
              </p>
              <p v-if="ciclo === 'anual' && economiaAnual(plano)" class="plano-economia">
                De {{ economiaAnual(plano)!.cheio }} — economize {{ economiaAnual(plano)!.eco }}
                ({{ economiaAnual(plano)!.pct }}%)
              </p>
            </template>
          </div>
          <ul v-if="plano.features?.specs?.length" class="plano-specs">
            <li v-for="spec in plano.features.specs" :key="spec">{{ spec }}</li>
          </ul>
          <p v-else class="plano-usuarios">
            {{ plano.maxUsers === 1 ? '1 usuário' : `Até ${plano.maxUsers} usuários` }}
          </p>
          <p v-if="plano.features?.sobContrato" class="plano-creditos">Volume sob contrato</p>
          <p v-else class="plano-creditos">
            {{ plano.creditsPerCycle.toLocaleString('pt-BR') }} créditos / mês
          </p>

          <!-- Sob contrato não passa pelo checkout: o servidor recusa esse
               planId, e um botão "Assinar" só levaria a um 403. -->
          <a v-if="plano.features?.sobContrato" :href="enterpriseMailto" class="ld-btn ld-btn--secondary plano-cta">
            Falar com o comercial
          </a>
          <button
            v-else
            type="button"
            class="ld-btn plano-cta"
            :class="plano.features?.destaque ? 'ld-btn--primary' : 'ld-btn--secondary'"
            :disabled="carregando === plano.id"
            @click="assinar(plano.id)"
          >
            {{ carregando === plano.id ? 'Redirecionando…' : `Assinar ${plano.name}` }}
          </button>
        </article>
      </div>

      <p class="planos-nota">
        A franquia de cada plano é debitada em créditos, na medida do documento: uma matrícula de
        20 páginas consome 243 créditos e um croqui, 57. Documento menor consome menos — e rende
        mais análises do que a franquia anunciada.
      </p>

      <p class="planos-contato">
        Volume acima do Escritório, jurídico dedicado ou contrato anual?
        <a :href="enterpriseMailto">Fale com o comercial</a>.
      </p>
    </section>

    <!-- Aparece para quem tem ou já teve assinatura (inclusive cancelada):
         o histórico de cobranças continua no Stripe depois do cancelamento -->
    <section v-if="assinaturaData?.subscription" class="ld-painel faturas">
      <div class="faturas-info">
        <h2 class="faturas-titulo">Faturas e gastos</h2>
        <p class="faturas-texto">
          Consulte as faturas, baixe os recibos e acompanhe o histórico de cobranças no portal de
          faturamento. Entre com o e-mail usado na assinatura: o Stripe envia um código de acesso.
        </p>
      </div>
      <a
        :href="portalFaturamentoUrl"
        target="_blank"
        rel="noopener noreferrer"
        class="ld-btn ld-btn--secondary faturas-link"
      >
        Acessar portal de faturamento<span class="sr-only"> (abre em nova aba)</span>
      </a>
    </section>
  </div>
</template>

<style scoped>
.conta-cabecalho {
  margin-bottom: var(--espaco-6);
}
.conta-cabecalho h1 {
  margin: 0;
  color: var(--texto);
  text-wrap: balance;
}

.erro {
  margin: 0 0 var(--espaco-4);
  font-size: 0.875rem;
  color: var(--perigo);
}

.retorno {
  margin: 0 0 var(--espaco-4);
  border: 1px solid var(--linha);
  border-radius: var(--raio-de-canto);
  background: var(--fundo-elevado);
  padding: 10px 14px;
  font-size: 0.875rem;
  color: var(--texto-suave);
}
.retorno--ok {
  border-color: var(--petroleo);
  background: color-mix(in srgb, var(--petroleo) 10%, var(--fundo-elevado));
  color: var(--marinho);
}

.atual {
  padding: var(--espaco-6);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--espaco-6);
  flex-wrap: wrap;
}
.atual-rotulo {
  margin: 0 0 2px;
  font-size: 12px;
  line-height: 16px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--texto-suave);
}
.atual-plano {
  margin: 0 0 var(--espaco-1);
  font-family: var(--font-texto);
  font-weight: 600;
  font-size: 1.5rem;
  line-height: 1.2;
}
.atual-preco {
  margin: 0 0 var(--espaco-1);
  color: var(--texto-suave);
  font-size: 0.9375rem;
}
.atual-preco span {
  font-family: var(--font-texto);
  font-weight: 600;
  font-size: 1.375rem;
  color: var(--texto);
}
.atual-detalhe {
  margin: 0 0 var(--espaco-1);
  display: flex;
  align-items: center;
  gap: var(--espaco-2);
  flex-wrap: wrap;
}
.atual-renovacao {
  font-size: 0.875rem;
  color: var(--texto-suave);
}
.atual-creditos {
  margin: 0;
  font-size: 0.9375rem;
  color: var(--texto-suave);
}
.atual-specs {
  margin: var(--espaco-1) 0 0;
  padding: 0;
  list-style: none;
  display: flex;
  gap: var(--espaco-2) var(--espaco-4);
  flex-wrap: wrap;
  font-size: 0.875rem;
  color: var(--texto-suave);
}
.atual-specs li {
  position: relative;
  padding-left: 14px;
}
.atual-specs li::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0.55em;
  width: 5px;
  height: 5px;
  background: var(--petroleo);
}
.atual-acoes {
  display: flex;
  gap: var(--espaco-2);
  flex-wrap: wrap;
}

.migracao {
  margin-top: var(--espaco-6);
  padding: var(--espaco-6);
}
.migracao-titulo {
  margin: 0 0 var(--espaco-1);
  font-size: 20px;
  font-weight: 600;
  line-height: 26px;
}
.migracao-regras {
  margin: 0 0 var(--espaco-6);
  font-size: 0.9375rem;
  line-height: 1.6;
  color: var(--texto-suave);
  max-width: 66ch;
}
.migracao-opcoes {
  display: flex;
  flex-direction: column;
}
.migracao-opcao {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--espaco-4);
  flex-wrap: wrap;
  padding: var(--espaco-4) 0;
}
.migracao-opcao + .migracao-opcao {
  border-top: 1px solid var(--linha);
}
.migracao-opcao-nome {
  margin: 0 0 2px;
  display: flex;
  align-items: center;
  gap: var(--espaco-2);
  font-family: var(--font-texto);
  font-weight: 600;
  font-size: 1.0625rem;
}
.migracao-opcao-detalhe {
  margin: 0;
  font-size: 0.875rem;
  color: var(--texto-suave);
}
.migracao-opcao-specs {
  margin: 2px 0 0;
  font-size: 0.8125rem;
  color: var(--texto-suave);
  max-width: 60ch;
}

.escolha-cabecalho {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--espaco-4);
  flex-wrap: wrap;
  margin-bottom: var(--espaco-6);
}
.escolha-texto {
  margin: 0;
  color: var(--texto-suave);
  font-size: 0.9375rem;
}
.ciclo {
  display: inline-flex;
  border: 1px solid var(--linha);
  border-radius: var(--raio-de-canto);
  overflow: hidden;
}
.ciclo-opcao {
  border: none;
  background: var(--fundo-elevado);
  color: var(--texto-suave);
  font-family: inherit;
  font-size: 0.875rem;
  font-weight: 500;
  padding: 8px 16px;
  cursor: pointer;
  transition: background var(--ld-dur-estado) var(--ld-ease), color var(--ld-dur-estado) var(--ld-ease);
}
.ciclo-opcao + .ciclo-opcao {
  border-left: 1px solid var(--linha);
}
.ciclo-opcao--ativa {
  background: var(--petroleo);
  color: var(--fundo-elevado);
}

.planos-grade {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
  gap: var(--espaco-6);
  align-items: stretch;
}
.plano {
  padding: var(--espaco-6);
  display: flex;
  flex-direction: column;
  gap: var(--espaco-1);
}
/* Grade de preço só compara de verdade se as linhas homólogas ficarem na mesma
   altura em todos os cards — o subgrid herda as 6 faixas da grade externa
   (selo · nome · resumo · preço · franquia · créditos+CTA). Onde não houver
   subgrid, o flex acima segue valendo, apenas sem o alinhamento entre cards. */
@supports (grid-template-rows: subgrid) {
  .plano {
    display: grid;
    grid-row: span 7;
    grid-template-rows: subgrid;
  }
}
.plano--destaque {
  border-color: var(--petroleo);
}
/* O plano clicado na página de planos: mesmo petróleo do destaque, com um
   anel por fora para se distinguir do "Mais popular" quando não for ele */
.plano--escolhido {
  border-color: var(--petroleo);
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--petroleo) 35%, transparent);
}
.plano-faixa-selo {
  margin-bottom: 2px;
}
.plano-nome {
  margin: 0;
  font-family: var(--font-texto);
  font-weight: 600;
  font-size: 1.25rem;
  line-height: 1.25;
}
.plano-resumo {
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.5;
  color: var(--texto-suave);
  text-wrap: pretty;
}
.plano-preco-bloco {
  margin-top: var(--espaco-1);
}
.plano-preco {
  margin: 0;
  color: var(--texto-suave);
  font-size: 0.9375rem;
}
/* Sem cifra para comparar, o texto ocupa o lugar do número sem imitá-lo */
.plano-preco--contrato span {
  font-size: 1.25rem;
}
.plano-preco span {
  font-family: var(--font-texto);
  font-weight: 600;
  font-size: 1.5rem;
  color: var(--texto);
}
.plano-economia {
  margin: 0;
  font-size: 0.8125rem;
  color: var(--marinho);
}
.plano-specs {
  margin: var(--espaco-1) 0 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 0.9375rem;
  color: var(--texto-suave);
}
.plano-specs li {
  position: relative;
  padding-left: 16px;
}
.plano-specs li::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0.6em;
  width: 6px;
  height: 6px;
  background: var(--petroleo);
}
.plano-creditos,
.plano-usuarios {
  margin: 0;
  font-size: 0.9375rem;
  color: var(--texto-suave);
}
.plano-creditos {
  margin-top: var(--espaco-2);
  padding-top: var(--espaco-2);
  border-top: 1px solid var(--linha);
  font-size: 0.875rem;
}
/* margin-top: auto encosta o CTA na base — os cards têm alturas de conteúdo
   diferentes e os botões precisam alinhar na mesma linha */
.plano-cta {
  margin-top: auto;
  align-self: flex-start;
}
/* O CTA do plano sob contrato é um link (mailto), não um botão */
a.plano-cta {
  text-decoration: none;
}

.planos-nota,
.planos-contato {
  margin: var(--espaco-6) 0 0;
  max-width: 72ch;
  font-size: 0.875rem;
  line-height: 1.6;
  color: var(--texto-suave);
}
.planos-contato {
  margin-top: var(--espaco-2);
}
.planos-contato a {
  color: var(--petroleo);
  font-weight: 500;
}
.planos-contato a:hover {
  color: var(--marinho);
}

.faturas {
  margin-top: var(--espaco-6);
  padding: var(--espaco-6);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--espaco-6);
  flex-wrap: wrap;
}
.faturas-info {
  flex: 1 1 320px;
}
.faturas-titulo {
  margin: 0 0 var(--espaco-1);
  font-size: 20px;
  font-weight: 600;
  line-height: 26px;
}
.faturas-texto {
  margin: 0;
  max-width: 66ch;
  font-size: 0.9375rem;
  line-height: 1.6;
  color: var(--texto-suave);
}
a.faturas-link {
  text-decoration: none;
}
</style>
