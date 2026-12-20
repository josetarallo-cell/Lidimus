<script setup lang="ts">
import { FEEDBACK_CATEGORIAS } from '@lidimus/db/feedback'
import type { FeedbackCategoria } from '@lidimus/db/feedback'

// Conta → Sócio Fundador (18/12/2026). A contrapartida do desconto é avaliar
// as análises; esta tela mostra o que falta avaliar e o que a equipe fez com
// cada apontamento. Ver o retorno é o que faz o fundador continuar apontando.
//
// Sem cobrança automática (decisão de 18/12/2026): a taxa é informação, não
// meta. Nada aqui bloqueia o uso.
useHead({ title: 'Membro Fundador — Lidimus' })

type Pendente = { jobId: string; numeroMatricula: string | null; cartorio: string | null; completedAt: string }
type ApontamentoConta = {
  id: string
  jobId: string | null
  numeroMatricula: string | null
  autor: string
  categoria: string
  valorCorreto: string
  status: string
  statusRotulo: string
  respostaAoFundador: string | null
  createdAt: string
}
type Resposta = {
  socioFundador: { numero: number; desde: string } | null
  totalConcluidas?: number
  totalAvaliadas?: number
  pendentes?: Pendente[]
  apontamentos?: ApontamentoConta[]
}

const { data } = await useFetch<Resposta>('/api/fundador')

// Quem chegou aqui sem ser fundador (link antigo, vaga retirada) volta para a
// conta em vez de ver uma tela vazia.
if (data.value && !data.value.socioFundador) await navigateTo('/conta')

const fundador = computed(() => data.value?.socioFundador ?? null)
const pendentes = computed(() => data.value?.pendentes ?? [])
const apontamentos = computed(() => data.value?.apontamentos ?? [])
const concluidas = computed(() => data.value?.totalConcluidas ?? 0)
const avaliadas = computed(() => data.value?.totalAvaliadas ?? 0)

function dataFmt(iso: string | null | undefined): string {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })
}

function categoriaDo(c: string): string {
  return FEEDBACK_CATEGORIAS[c as FeedbackCategoria]?.rotulo ?? c
}

function seloDo(status: string): string {
  if (status === 'corrigido') return 'ld-selo--verde'
  if (status === 'nao_procede') return 'ld-selo--neutro'
  return 'ld-selo--ocre'
}
</script>

<template>
  <div>
    <header class="conta-cabecalho">
      <h1 class="titulo-1">Membro Fundador</h1>
    </header>

    <ContaNav />

    <section v-if="fundador" class="fundador-faixa">
      <div class="fundador-faixa-texto">
        <p class="rotulo fundador-rotulo">
          <DsIcone nome="escudo" :tamanho="16" />
          Vaga nº {{ fundador.numero }} · desde {{ dataFmt(fundador.desde) }}
        </p>
        <p class="destaque fundador-titulo">
          Obrigado por construir a Lidimus com a gente.
        </p>
        <p class="corpo-pequeno fundador-desc">
          Sua contrapartida é avaliar os relatórios de matrícula que fizer. Abra o relatório e
          responda, no fim da página, se você o usaria para decidir; se algo estiver errado num item,
          use a bandeira ao lado dele.
        </p>
      </div>
      <dl class="fundador-numeros">
        <div>
          <dt>Avaliados</dt>
          <dd>{{ avaliadas }} <span>de {{ concluidas }}</span></dd>
        </div>
        <div>
          <dt>Apontamentos</dt>
          <dd>{{ apontamentos.length }}</dd>
        </div>
      </dl>
    </section>

    <section class="ld-painel bloco">
      <h2 class="bloco-titulo">Aguardando sua avaliação</h2>
      <p v-if="!pendentes.length" class="bloco-vazio">
        Nenhum relatório pendente. Os próximos que você fizer aparecem aqui.
      </p>
      <ul v-else class="pendentes">
        <li v-for="p in pendentes" :key="p.jobId">
          <NuxtLink :to="`/matriculas/${p.jobId}`" class="pendente">
            <span class="pendente-nome">Matrícula {{ p.numeroMatricula ?? '—' }}</span>
            <span v-if="p.cartorio" class="pendente-meta">{{ p.cartorio }}</span>
            <span class="pendente-data">{{ dataFmt(p.completedAt) }}</span>
            <span class="pendente-acao">Avaliar <DsIcone nome="seta" :tamanho="16" /></span>
          </NuxtLink>
        </li>
      </ul>
    </section>

    <section class="ld-painel bloco">
      <h2 class="bloco-titulo">Apontamentos enviados</h2>
      <p v-if="!apontamentos.length" class="bloco-vazio">
        Nenhum apontamento ainda. Cada um chega à equipe com o item exato do relatório, e a resposta
        aparece aqui.
      </p>
      <ul v-else class="apontamentos">
        <li v-for="a in apontamentos" :key="a.id" class="apontamento">
          <div class="apontamento-topo">
            <NuxtLink v-if="a.jobId" :to="`/matriculas/${a.jobId}`" class="apontamento-matricula">
              Matrícula {{ a.numeroMatricula ?? '—' }}
            </NuxtLink>
            <span v-else class="apontamento-matricula">Matrícula {{ a.numeroMatricula ?? '—' }}</span>
            <span class="ld-selo" :class="seloDo(a.status)">{{ a.statusRotulo }}</span>
          </div>
          <p class="apontamento-categoria">{{ categoriaDo(a.categoria) }}</p>
          <p class="apontamento-correto">{{ a.valorCorreto }}</p>
          <p class="apontamento-meta">{{ a.autor }} · {{ dataFmt(a.createdAt) }}</p>
          <p v-if="a.respostaAoFundador" class="apontamento-resposta">
            <strong>Resposta da equipe:</strong> {{ a.respostaAoFundador }}
          </p>
        </li>
      </ul>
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

/* Faixa marinho: a mesma voz do anúncio da oferta na landing. Turquesa só
   aqui dentro (Regra do Fundo Escuro). */
.fundador-faixa {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--espaco-8);
  margin-bottom: var(--espaco-6);
  padding: var(--espaco-6);
  border-radius: var(--raio-cartao);
  background: var(--marinho);
  color: var(--sobre-marinho);
}
.fundador-faixa-texto {
  max-width: 40rem;
}
.fundador-rotulo {
  display: inline-flex;
  align-items: center;
  gap: var(--espaco-2);
  margin: 0 0 var(--espaco-2);
  text-transform: uppercase;
  color: var(--turquesa);
}
.fundador-titulo {
  margin: 0 0 var(--espaco-1);
  color: var(--sobre-marinho);
}
.fundador-desc {
  margin: 0;
  color: color-mix(in srgb, var(--sobre-marinho) 82%, var(--marinho));
  text-wrap: pretty;
}
.fundador-numeros {
  display: flex;
  gap: var(--espaco-8);
  margin: 0;
  flex-shrink: 0;
}
.fundador-numeros dt {
  font-size: 12px;
  line-height: 16px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: color-mix(in srgb, var(--sobre-marinho) 82%, var(--marinho));
}
.fundador-numeros dd {
  margin: var(--espaco-1) 0 0;
  font-size: 2rem;
  font-weight: 600;
  line-height: 1.15;
  font-variant-numeric: tabular-nums;
}
.fundador-numeros dd span {
  font-size: 1rem;
  font-weight: 400;
  color: color-mix(in srgb, var(--sobre-marinho) 82%, var(--marinho));
}

.bloco {
  margin-bottom: var(--espaco-6);
}
.bloco-titulo {
  margin: 0;
  padding: var(--espaco-4) var(--espaco-6);
  border-bottom: 1px solid var(--linha);
  font-size: 20px;
  font-weight: 600;
  line-height: 26px;
}
.bloco-vazio {
  margin: 0;
  padding: var(--espaco-8) var(--espaco-6);
  text-align: center;
  color: var(--texto-suave);
  font-size: 0.9375rem;
}

.pendentes,
.apontamentos {
  list-style: none;
  margin: 0;
  padding: 0;
}
.pendentes li + li,
.apontamento + .apontamento {
  border-top: 1px solid var(--linha);
}
.pendente {
  display: grid;
  grid-template-columns: 1fr auto auto auto;
  align-items: center;
  gap: var(--espaco-4);
  padding: var(--espaco-3) var(--espaco-6);
  color: var(--texto);
  text-decoration: none;
  transition: background var(--ld-dur-estado) var(--ld-ease);
}
.pendente:hover {
  background: var(--fundo);
}
.pendente:focus-visible {
  outline: 2px solid var(--foco);
  outline-offset: -2px;
}
.pendente-nome {
  font-weight: 600;
}
.pendente-meta,
.pendente-data {
  font-size: 0.875rem;
  color: var(--texto-suave);
  font-variant-numeric: tabular-nums;
}
.pendente-acao {
  display: inline-flex;
  align-items: center;
  gap: var(--espaco-1);
  font-weight: 600;
  color: var(--petroleo);
}

.apontamento {
  padding: var(--espaco-4) var(--espaco-6);
}
.apontamento-topo {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--espaco-3);
}
.apontamento-matricula {
  font-weight: 600;
  color: var(--texto);
}
a.apontamento-matricula {
  color: var(--petroleo);
}
.apontamento-categoria {
  margin: 2px 0 0;
  font-size: 0.875rem;
  color: var(--texto-suave);
}
.apontamento-correto {
  margin: var(--espaco-2) 0 0;
  white-space: pre-line;
}
.apontamento-meta {
  margin: var(--espaco-1) 0 0;
  font-size: 0.8125rem;
  color: var(--texto-suave);
}
.apontamento-resposta {
  margin: var(--espaco-2) 0 0;
  padding: var(--espaco-2) var(--espaco-3);
  border-left: 2px solid var(--petroleo);
  font-size: 0.875rem;
  background: color-mix(in srgb, var(--petroleo) 6%, var(--fundo-elevado));
}

@media (max-width: 760px) {
  .fundador-faixa {
    flex-direction: column;
    align-items: flex-start;
  }
  .pendente {
    grid-template-columns: 1fr auto;
  }
  .pendente-meta {
    grid-column: 1;
  }
}
</style>
