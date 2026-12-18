<script setup lang="ts">
useHead({ title: 'Faturamento — Lidimus' })

const { data: me } = await useFetch('/api/me')
if (!me.value?.isPlatformAdmin) {
  await navigateTo('/ferramentas')
}

const { data: faturamento } = await useFetch('/api/admin/billing')

type PlanoLinha = {
  plan_name: string
  active_count: number
  past_due_count: number
  canceled_count: number
  mrr_cents: number
}

function moeda(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}
</script>

<template>
  <div>
    <header class="admin-cabecalho">
      <h1 class="titulo-1">Faturamento</h1>
    </header>

    <AdminNav />

    <div class="indicadores">
      <section class="ld-painel indicador">
        <p class="indicador-rotulo">MRR</p>
        <p class="indicador-valor">{{ moeda(faturamento?.totals?.mrr_cents ?? 0) }}</p>
      </section>
      <section class="ld-painel indicador">
        <p class="indicador-rotulo">Assinaturas ativas</p>
        <p class="indicador-valor">{{ faturamento?.totals?.active_count ?? 0 }}</p>
      </section>
      <section class="ld-painel indicador">
        <p class="indicador-rotulo">Canceladas</p>
        <p class="indicador-valor">{{ faturamento?.totals?.canceled_count ?? 0 }}</p>
      </section>
    </div>

    <section class="ld-painel distribuicao">
      <h2 class="distribuicao-titulo">Distribuição por plano</h2>
      <div class="tabela-rolagem">
        <table class="tabela">
          <thead>
            <tr>
              <th scope="col">Plano</th>
              <th scope="col" class="th-num">Ativas</th>
              <th scope="col" class="th-num">Pendentes</th>
              <th scope="col" class="th-num">Canceladas</th>
              <th scope="col" class="th-num">MRR</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="linha in (faturamento?.byPlan as PlanoLinha[])" :key="linha.plan_name">
              <td class="celula-nome">{{ linha.plan_name }}</td>
              <td class="celula-num">{{ linha.active_count }}</td>
              <td class="celula-num">{{ linha.past_due_count }}</td>
              <td class="celula-num">{{ linha.canceled_count }}</td>
              <td class="celula-num">{{ moeda(linha.mrr_cents) }}</td>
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

.indicadores {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: var(--espaco-6);
  margin-bottom: var(--espaco-6);
}
.indicador {
  padding: var(--espaco-6);
}
.indicador-rotulo {
  margin: 0 0 2px;
  font-size: 12px;
  line-height: 16px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--texto-suave);
}
.indicador-valor {
  margin: 0;
  font-family: var(--font-texto);
  font-weight: 600;
  font-size: 1.75rem;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
}

.distribuicao {
  padding: 0;
}
.distribuicao-titulo {
  margin: 0;
  padding: var(--espaco-4) var(--espaco-6);
  border-bottom: 1px solid var(--linha);
  font-size: 20px;
  font-weight: 600;
  line-height: 26px;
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
  font-weight: 500;
}
.celula-num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
</style>
