<script setup lang="ts">
useHead({ title: 'Filas — Lidimus' })

// Restrito a administradores da plataforma — a API já reforça isso, mas sem esta
// checagem a página tentaria renderizar e só falharia silenciosamente na busca de dados.
const { data: me } = await useFetch('/api/me')
if (!me.value?.isPlatformAdmin) {
  await navigateTo('/ferramentas')
}

// server: false — as estatísticas dependem do Redis; se ele estiver fora do ar,
// a página ainda renderiza e mostra o estado de carregamento no cliente
const { data, pending, refresh } = await useFetch('/api/admin/queue-stats', {
  lazy: true,
  server: false,
})

const lastUpdated = computed(() => {
  if (!data.value) return '—'
  return new Date(data.value.timestamp).toLocaleTimeString('pt-BR')
})

let intervalId: ReturnType<typeof setInterval> | null = null
const autoRefresh = ref(false)

function toggleAutoRefresh() {
  autoRefresh.value = !autoRefresh.value
  if (autoRefresh.value) {
    intervalId = setInterval(() => refresh(), 5000)
  } else {
    if (intervalId) clearInterval(intervalId)
  }
}

onUnmounted(() => {
  if (intervalId) clearInterval(intervalId)
})

// Página administrativa: os nomes técnicos das filas/estados são o vocabulário certo aqui
function classeContagem(status: string, value: number): string {
  if (value === 0) return ''
  if (status === 'failed') return 'contagem--falha'
  if (status === 'active') return 'contagem--ativa'
  if (status === 'waiting') return 'contagem--espera'
  return ''
}
</script>

<template>
  <div>
    <AdminNav />

    <header class="filas-cabecalho">
      <h1 class="titulo-1">Monitoramento de filas</h1>
      <div class="filas-acoes">
        <span class="filas-atualizado">Atualizado: {{ lastUpdated }}</span>
        <button class="ld-btn ld-btn--secondary ld-btn--sm" @click="refresh()">Atualizar</button>
        <button
          class="ld-btn ld-btn--sm"
          :class="autoRefresh ? 'ld-btn--primary' : 'ld-btn--secondary'"
          :aria-pressed="autoRefresh"
          @click="toggleAutoRefresh"
        >
          {{ autoRefresh ? 'Atualização automática: ligada' : 'Atualização automática: desligada' }}
        </button>
      </div>
    </header>

    <p v-if="pending" class="filas-carregando">Carregando…</p>

    <div v-else-if="data" class="filas-lista">
      <section v-for="(counts, queue) in data.queues" :key="queue" class="ld-painel fila">
        <h2 class="fila-nome">
          <span
            class="fila-indicador"
            :class="{ 'fila-indicador--ativa': counts.active > 0 }"
            aria-hidden="true"
          />
          {{ queue }}
        </h2>
        <div class="fila-contagens">
          <div
            v-for="(value, status) in counts"
            :key="status"
            class="contagem"
            :class="classeContagem(String(status), Number(value))"
          >
            <span class="contagem-valor">{{ value }}</span>
            <span class="contagem-status">{{ status }}</span>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.filas-cabecalho {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--espaco-4);
  flex-wrap: wrap;
  margin-bottom: var(--espaco-6);
}
.filas-cabecalho h1 {
  margin: 0;
  color: var(--texto);
  text-wrap: balance;
}
.filas-acoes {
  display: flex;
  align-items: center;
  gap: var(--espaco-2);
  flex-wrap: wrap;
}
.filas-atualizado {
  font-size: 0.875rem;
  color: var(--texto-suave);
  font-variant-numeric: tabular-nums;
}
.filas-carregando {
  margin: calc(var(--espaco-8) * 2) 0;
  text-align: center;
  color: var(--texto-suave);
}

.filas-lista {
  display: flex;
  flex-direction: column;
  gap: var(--espaco-6);
}
.fila {
  padding: var(--espaco-6);
}
.fila-nome {
  margin: 0 0 var(--espaco-4);
  display: flex;
  align-items: center;
  gap: var(--espaco-2);
  font-size: 1.125rem;
  font-weight: 600;
}
.fila-indicador {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--linha);
  flex: none;
}
.fila-indicador--ativa {
  background: var(--petroleo);
}
.fila-contagens {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(96px, 1fr));
  gap: var(--espaco-2);
}
.contagem {
  border: 1px solid var(--linha);
  border-radius: var(--raio-de-canto);
  background: var(--fundo);
  padding: var(--espaco-4) var(--espaco-2);
  text-align: center;
}
.contagem--ativa {
  background: color-mix(in srgb, var(--petroleo) 10%, var(--fundo-elevado));
  border-color: var(--petroleo);
}
.contagem--falha {
  background: color-mix(in srgb, var(--perigo) 9%, var(--fundo-elevado));
  border-color: var(--perigo);
}
.contagem--espera {
  background: color-mix(in srgb, var(--alerta) 8%, var(--fundo-elevado));
  border-color: var(--alerta);
}
.contagem-valor {
  display: block;
  font-family: var(--font-texto);
  font-size: 1.5rem;
  font-weight: 600;
  line-height: 1.2;
  font-variant-numeric: tabular-nums;
}
.contagem-status {
  display: block;
  margin-top: 2px;
  font-size: 0.75rem;
  color: var(--texto-suave);
}
</style>
