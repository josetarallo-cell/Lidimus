<script setup lang="ts">
useHead({ title: 'Créditos — Lidimus' })

const { data: creditos } = await useFetch('/api/account/credits')
const { data: acesso } = await useAcesso()
const { data: me } = await useFetch('/api/me')

// Saldo e extrato são de toda a equipe — quem gasta precisa saber quanto resta.
// Já comprar crédito e mudar de plano mexem na cobrança, e isso é do dono.
const donoDaConta = computed(() => me.value?.donoDaOrg === true)

// Só quem depende do avulso precisa ver o contador — para quem tem matrícula na
// franquia do plano, ele seria ruído.
const mostrarAvulsos = computed(() => !acesso.value?.ferramentas?.includes('matricula'))

// Abaixo do custo da análise mais cara (memorial KML, 50) o usuário pode ser
// surpreendido por um 402 — avisar antes.
const SALDO_BAIXO = 50
const saldoBaixo = computed(() => (creditos.value?.balance ?? 0) < SALDO_BAIXO)

const reasonLabel: Record<string, string> = {
  signup_grant: 'Créditos de boas-vindas',
  purchase: 'Compra de créditos',
  consumption: 'Análise',
  refund: 'Estorno — análise falhou',
  admin_adjustment: 'Ajuste administrativo',
}

const jobTypeLabel: Record<string, string> = {
  matricula: 'matrícula',
  kml: 'memorial KML',
  injection: 'verificação de PDF',
}

type Tx = {
  id: string
  delta: number
  reason: string
  createdAt: string
  jobId: string | null
  jobType: string | null
}

function descricao(tx: Tx): string {
  const base = reasonLabel[tx.reason] ?? tx.reason
  if (tx.jobType && (tx.reason === 'consumption' || tx.reason === 'refund')) {
    return `${base} · ${jobTypeLabel[tx.jobType] ?? tx.jobType}`
  }
  return base
}

function dataFmt(iso: string): string {
  return new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
}

function deltaFmt(delta: number): string {
  return delta > 0 ? `+${delta}` : String(delta)
}
</script>

<template>
  <div>
    <header class="conta-cabecalho">
      <h1 class="titulo-1">Créditos</h1>
    </header>

    <ContaNav />

    <section class="ld-painel saldo">
      <div class="saldo-info">
        <p class="saldo-rotulo">Saldo atual</p>
        <p class="saldo-valor">{{ creditos?.balance ?? 0 }} <span>créditos</span></p>
        <p v-if="saldoBaixo" class="saldo-aviso">
          Saldo baixo — uma análise de memorial consome 50 créditos.
        </p>
      </div>
      <NuxtLink v-if="donoDaConta" to="/conta/assinatura" class="ld-btn ld-btn--primary">
        Ver planos e créditos
      </NuxtLink>
      <p v-else class="saldo-nota">
        Os créditos são da conta da empresa. Para comprar mais, fale com quem administra.
      </p>
    </section>

    <section v-if="donoDaConta" class="ld-painel avulso">
      <div class="avulso-info">
        <p class="avulso-rotulo">Análise avulsa</p>
        <p class="avulso-titulo">Precisa de uma análise de matrícula agora?</p>
        <p class="avulso-texto">
          Compre uma análise avulsa por R$ 89 via Pix, sem precisar mudar de plano. Depois de
          confirmado o pagamento, os créditos entram na conta e a análise fica liberada.
        </p>
        <p v-if="mostrarAvulsos" class="avulso-saldo">
          Disponíveis agora:
          <strong>{{ acesso?.avulsosMatricula ?? 0 }}</strong>
          {{ acesso?.avulsosMatricula === 1 ? 'análise' : 'análises' }}
        </p>
      </div>
      <button
        type="button"
        class="ld-btn ld-btn--secondary"
        disabled
        aria-disabled="true"
        title="Compra avulsa em breve"
      >
        Comprar via Pix — R$ 89
      </button>
    </section>

    <section class="ld-painel historico">
      <h2 class="historico-titulo">Histórico</h2>

      <p v-if="!creditos?.transactions?.length" class="historico-vazio">
        Nenhuma movimentação ainda.
      </p>

      <div v-else class="tabela-rolagem">
        <table class="tabela">
          <thead>
            <tr>
              <th scope="col">Data</th>
              <th scope="col">Descrição</th>
              <th scope="col" class="th-delta">Créditos</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="tx in (creditos.transactions as Tx[])" :key="tx.id">
              <td class="celula-data">{{ dataFmt(tx.createdAt) }}</td>
              <td>{{ descricao(tx) }}</td>
              <td class="celula-delta" :class="{ 'celula-delta--positivo': tx.delta > 0 }">
                {{ deltaFmt(tx.delta) }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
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

.saldo {
  padding: var(--espaco-6);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--espaco-6);
  flex-wrap: wrap;
  margin-bottom: var(--espaco-6);
}
.saldo-rotulo {
  margin: 0 0 2px;
  font-size: 12px;
  line-height: 16px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--texto-suave);
}
.saldo-valor {
  margin: 0;
  font-family: var(--font-texto);
  font-weight: 600;
  font-size: 2rem;
  line-height: 1.15;
  font-variant-numeric: tabular-nums;
}
.saldo-valor span {
  font-family: var(--font-texto);
  font-weight: 400;
  font-size: 1rem;
  color: var(--texto-suave);
}
.saldo-aviso {
  margin: var(--espaco-1) 0 0;
  font-size: 0.875rem;
  color: var(--alerta);
}
/* Ocupa o lugar do botão de compra para quem não administra a conta */
.saldo-nota {
  margin: 0;
  max-width: 26ch;
  font-size: 0.875rem;
  line-height: 1.45;
  color: var(--texto-suave);
  text-align: right;
}

.avulso {
  padding: var(--espaco-6);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--espaco-6);
  flex-wrap: wrap;
  margin-bottom: var(--espaco-6);
}
.avulso-rotulo {
  margin: 0 0 2px;
  font-size: 12px;
  line-height: 16px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--texto-suave);
}
.avulso-titulo {
  margin: 0 0 4px;
  font-family: var(--font-texto);
  font-weight: 600;
  font-size: 1.125rem;
  line-height: 1.3;
}
.avulso-texto {
  margin: 0;
  max-width: 46ch;
  font-size: 0.9375rem;
  color: var(--texto-suave);
  line-height: 1.5;
}
.avulso-saldo {
  margin: var(--espaco-2) 0 0;
  font-size: 0.875rem;
  color: var(--texto-suave);
}
.avulso-saldo strong {
  font-family: var(--font-texto);
  font-size: 1rem;
  color: var(--texto);
  font-variant-numeric: tabular-nums;
}

.historico {
  padding: 0;
}
.historico-titulo {
  margin: 0;
  padding: var(--espaco-4) var(--espaco-6);
  border-bottom: 1px solid var(--linha);
  font-size: 20px;
  font-weight: 600;
  line-height: 26px;
}
.historico-vazio {
  margin: 0;
  padding: calc(var(--espaco-8) + var(--espaco-2)) var(--espaco-6);
  text-align: center;
  color: var(--texto-suave);
  font-size: 0.9375rem;
}

.tabela-rolagem {
  overflow-x: auto;
}
.tabela {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9375rem;
}
.tabela th {
  text-align: left;
  background: var(--fundo);
  color: var(--texto-suave);
  font-size: 12px;
  line-height: 16px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  padding: 10px var(--espaco-6);
  border-bottom: 1px solid var(--linha);
  white-space: nowrap;
}
.th-delta {
  text-align: right;
}
.tabela td {
  padding: 12px var(--espaco-6);
  border-bottom: 1px solid var(--linha);
  vertical-align: middle;
}
.tabela tbody tr:last-child td {
  border-bottom: none;
}
.celula-data {
  color: var(--texto-suave);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.celula-delta {
  text-align: right;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.celula-delta--positivo {
  color: var(--marinho);
  font-weight: 500;
}
</style>
