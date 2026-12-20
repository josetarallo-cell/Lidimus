<script setup lang="ts">
import { SOCIOS_FUNDADORES_VAGAS } from '@lidimus/db/feedback'

useHead({ title: 'Clientes — Lidimus' })

const { data: me } = await useFetch('/api/me')
if (!me.value?.isPlatformAdmin) {
  await navigateTo('/ferramentas')
}

const { data: clientes, refresh } = await useFetch('/api/admin/clients')

type Cliente = {
  id: string
  name: string
  is_personal: boolean
  owner_email: string
  created_at: string
  balance: number
  cortesias_extra: number
  cortesias_usadas: number
  cortesias_disponiveis: number
  last_job_at: string | null
  subscription_id: string | null
  subscription_status: string | null
  plan_name: string | null
  socio_fundador_numero: number | null
}

const statusSelo: Record<string, { classe: string; texto: string }> = {
  trialing: { classe: 'ld-selo--neutro', texto: 'Teste' },
  active: { classe: 'ld-selo--verde', texto: 'Ativa' },
  past_due: { classe: 'ld-selo--ocre', texto: 'Pendente' },
  canceled: { classe: 'ld-selo--neutro', texto: 'Cancelada' },
}

function dataFmt(iso: string | null): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('pt-BR')
}

// Concessão de créditos inline: um formulário por vez
const concedendoOrg = ref('')
const concessaoDelta = ref<number | null>(null)
const acaoErro = ref('')
const salvando = ref(false)

function abrirConcessao(orgId: string) {
  concedendoOrg.value = orgId
  concessaoDelta.value = null
  acaoErro.value = ''
}

// Uma análise de matrícula por conta da casa. Não passa pelo formulário de
// créditos porque não é crédito: não tem valor em créditos, não entra no
// extrato e não é debitada por página — o que ela muda é o teto de análises
// gratuitas da organização.
async function concederCortesia(cliente: Cliente) {
  if (
    !confirm(
      `Dar mais uma análise de matrícula de cortesia para ${cliente.name}?\n\n` +
        `Hoje: ${cliente.cortesias_disponiveis} disponível(is), ${cliente.cortesias_usadas} já usada(s).\n` +
        'A concessão também isenta esta conta do limite por endereço de internet.',
    )
  )
    return

  salvando.value = true
  acaoErro.value = ''
  try {
    await $fetch(`/api/admin/clients/${cliente.id}/cortesia`, {
      method: 'POST',
      body: { delta: 1 },
    })
    await refresh()
  } catch {
    acaoErro.value = 'Não foi possível conceder a análise de cortesia.'
  } finally {
    salvando.value = false
  }
}

async function conceder() {
  if (!concessaoDelta.value) return
  salvando.value = true
  acaoErro.value = ''
  try {
    await $fetch(`/api/admin/clients/${concedendoOrg.value}/credits`, {
      method: 'POST',
      body: { delta: concessaoDelta.value },
    })
    concedendoOrg.value = ''
    await refresh()
  } catch {
    acaoErro.value = 'Não foi possível registrar o ajuste.'
  } finally {
    salvando.value = false
  }
}

// Aplicação manual de plano. Nasceu para o Enterprise — negociado caso a caso,
// sem passar pelo checkout —, mas o endpoint sempre aceitou qualquer plano: ele
// valida existência, teto de usuários e a ausência de assinatura no Stripe, não
// o `sobContrato`. Filtrar aqui só escondia da tela o que o servidor já fazia,
// e deixava o suporte sem como corrigir o plano de um cliente à mão.
const { data: planos } = await useFetch('/api/billing/plans')
const planosAplicaveis = computed(() => planos.value ?? [])

const aplicandoOrg = ref('')
const planoEscolhido = ref('')
const cicloEscolhido = ref<'mensal' | 'anual'>('mensal')

function abrirPlano(cliente: Cliente) {
  aplicandoOrg.value = cliente.id
  // Começa no plano atual do cliente: abrir já apontando para outro convida ao
  // engano de aplicar o primeiro da lista sem querer.
  const atual = planosAplicaveis.value.find((p) => p.name === cliente.plan_name)
  planoEscolhido.value = atual?.id ?? planosAplicaveis.value[0]?.id ?? ''
  cicloEscolhido.value = 'mensal'
  acaoErro.value = ''
}

async function aplicarPlano() {
  if (!planoEscolhido.value) return
  const plano = planosAplicaveis.value.find((p) => p.id === planoEscolhido.value)
  const meses = cicloEscolhido.value === 'anual' ? 12 : 1
  if (
    !confirm(
      `Colocar este cliente no plano ${plano?.name} (${cicloEscolhido.value}) e lançar ` +
        `${((plano?.creditsPerCycle ?? 0) * meses).toLocaleString('pt-BR')} créditos?\n\n` +
        'Esta assinatura não passa pelo Stripe: não há cobrança, e os créditos do ' +
        'próximo ciclo terão de ser lançados à mão.',
    )
  )
    return

  salvando.value = true
  acaoErro.value = ''
  try {
    await $fetch(`/api/admin/clients/${aplicandoOrg.value}/plan`, {
      method: 'POST',
      body: { planId: planoEscolhido.value, ciclo: cicloEscolhido.value },
    })
    aplicandoOrg.value = ''
    await refresh()
  } catch (e: unknown) {
    acaoErro.value =
      (e as { data?: { message?: string } })?.data?.message ?? 'Não foi possível aplicar o plano.'
  } finally {
    salvando.value = false
  }
}

// ── Sócios Fundadores (18/12/2026) ──
// A vaga (1 a 30) é escolhida aqui; o servidor recusa vaga já ocupada. A
// sugestão é a menor vaga livre, para as vagas serem dadas em ordem.
const vagasOcupadas = computed(() =>
  ((clientes.value ?? []) as Cliente[])
    .map((c) => c.socio_fundador_numero)
    .filter((n): n is number => typeof n === 'number'),
)
const proximaVaga = computed(() => {
  for (let n = 1; n <= SOCIOS_FUNDADORES_VAGAS; n++) if (!vagasOcupadas.value.includes(n)) return n
  return null
})
const fundadorOrg = ref('')
const fundadorNumero = ref<number | null>(null)

function abrirFundador(cliente: Cliente) {
  fundadorOrg.value = cliente.id
  fundadorNumero.value = proximaVaga.value
  acaoErro.value = ''
}

async function salvarFundador(cliente: Cliente, numero: number | null) {
  if (
    numero === null &&
    !confirm(
      `Retirar ${cliente.name} dos Membros Fundadores (vaga ${cliente.socio_fundador_numero})?\n\n` +
        'As avaliações já feitas continuam guardadas.',
    )
  )
    return
  salvando.value = true
  acaoErro.value = ''
  try {
    await $fetch(`/api/admin/clients/${cliente.id}/fundador`, { method: 'POST', body: { numero } })
    fundadorOrg.value = ''
    await refresh()
  } catch (e: unknown) {
    acaoErro.value =
      (e as { data?: { statusMessage?: string } })?.data?.statusMessage ??
      'Não foi possível atualizar o Membro Fundador.'
  } finally {
    salvando.value = false
  }
}

async function suspender(cliente: Cliente) {
  if (!confirm(`Suspender a assinatura de "${cliente.name}"? A cobrança no Stripe também será cancelada.`)) return
  acaoErro.value = ''
  try {
    await $fetch(`/api/admin/clients/${cliente.id}/suspend`, { method: 'POST' })
    await refresh()
  } catch {
    acaoErro.value = 'Não foi possível suspender a assinatura.'
  }
}
</script>

<template>
  <div>
    <header class="admin-cabecalho">
      <h1 class="titulo-1">Clientes</h1>
      <p class="admin-fundadores">
        Membros Fundadores: <strong>{{ vagasOcupadas.length }} de {{ SOCIOS_FUNDADORES_VAGAS }}</strong> vagas
      </p>
    </header>

    <AdminNav />

    <p v-if="acaoErro" class="acao-erro" role="alert">{{ acaoErro }}</p>

    <section class="ld-painel">
      <div class="tabela-rolagem">
        <table class="tabela">
          <thead>
            <tr>
              <th scope="col">Organização</th>
              <th scope="col">Plano</th>
              <th scope="col">Assinatura</th>
              <th scope="col" class="th-num">Saldo</th>
              <th scope="col" class="th-num">Cortesias</th>
              <th scope="col">Último job</th>
              <th scope="col"><span class="sr-only">Ações</span></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="cliente in (clientes as Cliente[])" :key="cliente.id">
              <td>
                <span class="celula-nome">
                  {{ cliente.name }}
                  <!-- Sem a marca, a lista mistura escritórios e pessoas físicas
                       sob a mesma coluna "Cliente", e o nome não distingue. -->
                  <span v-if="cliente.is_personal" class="celula-tipo">individual</span>
                  <span v-if="cliente.socio_fundador_numero" class="celula-tipo celula-fundador">
                    fundador nº {{ cliente.socio_fundador_numero }}
                  </span>
                </span>
                <span class="celula-email">{{ cliente.owner_email }}</span>
              </td>
              <td>{{ cliente.plan_name ?? '—' }}</td>
              <td>
                <span
                  v-if="cliente.subscription_status"
                  class="ld-selo"
                  :class="statusSelo[cliente.subscription_status]?.classe"
                >
                  {{ statusSelo[cliente.subscription_status]?.texto ?? cliente.subscription_status }}
                </span>
                <span v-else class="sem-assinatura">—</span>
              </td>
              <td class="celula-num">{{ cliente.balance }}</td>
              <td
                class="celula-num"
                :title="`${cliente.cortesias_usadas} usada(s)` + (cliente.cortesias_extra ? ` · ${cliente.cortesias_extra} concedida(s) pelo suporte` : '')"
              >
                {{ cliente.cortesias_disponiveis }}
                <span v-if="cliente.cortesias_extra" class="celula-tipo">+{{ cliente.cortesias_extra }}</span>
              </td>
              <td class="celula-data">{{ dataFmt(cliente.last_job_at) }}</td>
              <td class="celula-acoes">
                <div class="acoes-fila">
                  <form
                    v-if="concedendoOrg === cliente.id"
                    class="concessao"
                    @submit.prevent="conceder"
                  >
                    <input
                      v-model.number="concessaoDelta"
                      type="number"
                      step="1"
                      required
                      placeholder="+créditos"
                      class="concessao-input"
                      :aria-label="`Créditos a conceder para ${cliente.name} (negativo retira)`"
                    />
                    <!-- OK segue primário: dentro de um formulário aberto ele é o
                         compromisso, e igualá-lo ao Cancelar tiraria a única pista
                         de qual dos dois conclui a ação. -->
                    <button type="submit" class="ld-btn ld-btn--primary ld-btn--sm" :disabled="salvando">
                      OK
                    </button>
                    <button
                      type="button"
                      class="ld-btn ld-btn--secondary ld-btn--sm"
                      @click="concedendoOrg = ''"
                    >
                      Cancelar
                    </button>
                  </form>
                  <form
                    v-else-if="aplicandoOrg === cliente.id"
                    class="concessao"
                    @submit.prevent="aplicarPlano"
                  >
                    <select
                      v-model="planoEscolhido"
                      class="concessao-input concessao-input--plano"
                      aria-label="Plano"
                    >
                      <option v-for="p in planosAplicaveis" :key="p.id" :value="p.id">
                        {{ p.name }}{{ p.features?.sobContrato ? ' (contrato)' : '' }}
                      </option>
                    </select>
                    <select v-model="cicloEscolhido" class="concessao-input" aria-label="Ciclo">
                      <option value="mensal">Mensal</option>
                      <option value="anual">Anual</option>
                    </select>
                    <button type="submit" class="ld-btn ld-btn--primary ld-btn--sm" :disabled="salvando">
                      OK
                    </button>
                    <button type="button" class="ld-btn ld-btn--secondary ld-btn--sm" @click="aplicandoOrg = ''">
                      Cancelar
                    </button>
                  </form>
                  <form
                    v-else-if="fundadorOrg === cliente.id"
                    class="concessao"
                    @submit.prevent="salvarFundador(cliente, fundadorNumero)"
                  >
                    <input
                      v-model.number="fundadorNumero"
                      type="number"
                      min="1"
                      :max="SOCIOS_FUNDADORES_VAGAS"
                      step="1"
                      required
                      class="concessao-input"
                      :aria-label="`Vaga de Membro Fundador para ${cliente.name}`"
                    />
                    <button type="submit" class="ld-btn ld-btn--primary ld-btn--sm" :disabled="salvando">
                      OK
                    </button>
                    <button type="button" class="ld-btn ld-btn--secondary ld-btn--sm" @click="fundadorOrg = ''">
                      Cancelar
                    </button>
                  </form>
                  <!-- Rótulos curtos e um só aspecto: são quatro ações por linha,
                       e cada palavra a mais empurrava a tabela para a rolagem
                       horizontal. O `title` carrega o nome por extenso. -->
                  <template v-else>
                    <button
                      type="button"
                      class="ld-btn ld-btn--secondary ld-btn--sm"
                      title="Conceder ou retirar créditos"
                      @click="abrirConcessao(cliente.id)"
                    >
                      + Créditos
                    </button>
                    <button
                      type="button"
                      class="ld-btn ld-btn--secondary ld-btn--sm"
                      title="Conceder mais uma análise de matrícula de cortesia"
                      :disabled="salvando"
                      @click="concederCortesia(cliente)"
                    >
                      + 1 cortesia
                    </button>
                    <button
                      v-if="planosAplicaveis.length"
                      type="button"
                      class="ld-btn ld-btn--secondary ld-btn--sm"
                      title="Aplicar um plano à mão, sem passar pelo Stripe"
                      @click="abrirPlano(cliente)"
                    >
                      Plano
                    </button>
                    <button
                      v-if="cliente.subscription_status === 'active' || cliente.subscription_status === 'trialing' || cliente.subscription_status === 'past_due'"
                      type="button"
                      class="ld-btn ld-btn--secondary ld-btn--sm"
                      title="Suspender a assinatura e cancelar a cobrança no Stripe"
                      @click="suspender(cliente)"
                    >
                      Suspender
                    </button>
                    <button
                      v-if="cliente.socio_fundador_numero"
                      type="button"
                      class="ld-btn ld-btn--secondary ld-btn--sm"
                      title="Retirar dos Membros Fundadores"
                      :disabled="salvando"
                      @click="salvarFundador(cliente, null)"
                    >
                      − Fundador
                    </button>
                    <button
                      v-else-if="proximaVaga"
                      type="button"
                      class="ld-btn ld-btn--secondary ld-btn--sm"
                      title="Dar uma vaga de Membro Fundador"
                      @click="abrirFundador(cliente)"
                    >
                      + Fundador
                    </button>
                  </template>
                </div>
              </td>
            </tr>
            <tr v-if="!clientes?.length">
              <td colspan="7" class="celula-vazia">Nenhuma organização ainda.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<style scoped>
.admin-cabecalho {
  margin-bottom: var(--espaco-6);
}
.admin-cabecalho h1 {
  margin: 0;
  color: var(--texto);
  text-wrap: balance;
}
.admin-fundadores {
  margin: var(--espaco-1) 0 0;
  font-size: 0.9375rem;
  color: var(--texto-suave);
}
.celula-fundador {
  color: var(--petroleo);
  font-weight: 600;
}

.acao-erro {
  margin: 0 0 var(--espaco-4);
  font-size: 0.875rem;
  color: var(--perigo);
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
.th-num {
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

.celula-nome {
  display: block;
  font-weight: 500;
}
/* Qualificador do nome, não um segundo nome: peso e tamanho abaixo dele para a
   coluna continuar sendo varrida pelo nome do cliente. */
.celula-tipo {
  margin-left: var(--espaco-1);
  font-size: 0.75rem;
  font-weight: 400;
  color: var(--texto-suave);
}
.celula-email {
  display: block;
  font-size: 0.8125rem;
  color: var(--texto-suave);
}
.celula-num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.celula-data {
  color: var(--texto-suave);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
/* A fila de ações era `white-space: nowrap` numa célula sem largura própria:
   os quatro botões empurravam a tabela além do quadro e o último ficava atrás
   da rolagem horizontal. O que resolveu foi o quadro largo das telas de admin
   (--ld-largura-quadro em layouts/default.vue) mais os rótulos curtos; daqui
   até 1366px de viewport a tabela cabe inteira.

   O `min-width` reserva a linha: sem ele, a largura mínima que o `flex-wrap`
   informa ao cálculo da tabela é a do botão mais largo, e o layout automático
   espreme a coluna até empilhar os quatro verticalmente mesmo sobrando espaço.
   Abaixo de ~1200px a tabela volta a rolar na horizontal, como as demais
   colunas sempre fizeram — o `flex-wrap` é rede de segurança para um quinto
   botão, não o comportamento esperado nas larguras de hoje. */
.acoes-fila {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  align-items: center;
  gap: var(--espaco-1);
  min-width: 25rem;
}
.acoes-fila .ld-btn {
  white-space: nowrap;
}
.celula-vazia {
  text-align: center;
  color: var(--texto-suave);
  padding: calc(var(--espaco-8) + var(--espaco-2)) var(--espaco-6);
}
.sem-assinatura {
  color: var(--texto-suave);
}

.concessao {
  display: inline-flex;
  align-items: center;
  gap: var(--espaco-1);
}
.concessao-input {
  width: 7rem;
  border: 1px solid var(--linha);
  border-radius: var(--raio-de-canto);
  background: var(--fundo-elevado);
  color: var(--texto);
  padding: 6px 10px;
  font-size: 0.875rem;
  font-family: inherit;
  font-variant-numeric: tabular-nums;
}
.concessao-input:focus-visible {
  outline: 2px solid var(--petroleo);
  outline-offset: 1px;
}
/* Os 7rem do campo de créditos cortariam "Profissional (contrato)" no meio —
   e num seletor de plano ler o nome inteiro é o que evita aplicar o errado. */
.concessao-input--plano {
  width: auto;
  min-width: 9rem;
}

</style>
