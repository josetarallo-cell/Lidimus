<script setup lang="ts">
import type { JobListado } from '~/composables/useJobApresentacao'

// Central de ferramentas: a página onde todo mundo cai depois de entrar, desde
// 17/12/2026. Antes era o Painel (/dashboard), uma tabela de resultados; quem
// entrava para analisar um documento precisava abrir o menu "Ferramentas" e
// escolher. Agora as quatro ferramentas estão à mão logo na chegada, e o Painel
// ficou como a segunda parada: o lugar de rever os resultados.
//
// A matrícula vem em destaque porque é o produto principal (PRODUCT.md); as
// outras três dividem a linha de baixo. O cartão inteiro é o link, e a página
// de cada ferramenta continua sendo quem explica bloqueio de plano e custo.
useHead({ title: 'Ferramentas — Lidimus' })

const { data: creditos } = await useFetch('/api/account/credits')
const { data: acesso } = await useAcesso()

// Mesma ordem do servidor (escolherViaMatricula em server/lib/planAccess.ts), a
// mesma de pages/matriculas/index.vue: desde 20/12/2026 a cortesia vem primeiro,
// também para quem assina, e o selo a anuncia antes das avulsas.
const matriculaBloqueada = computed(() => acesso.value?.podeMatricula === false)
const semPlano = computed(() => !acesso.value?.ferramentas?.includes('matricula'))
const avulsos = computed(() => acesso.value?.avulsosMatricula ?? 0)
const viaAvulso = computed(() => semPlano.value && avulsos.value > 0)
const viaCortesia = computed(() => (acesso.value?.cortesiasMatricula ?? 0) > 0)

const seloMatricula = computed(() => {
  if (matriculaBloqueada.value) return { classe: 'ld-selo--neutro', texto: 'A partir do plano Essencial' }
  if (viaCortesia.value) return { classe: 'ld-selo--verde', texto: 'Primeira análise por nossa conta' }
  if (viaAvulso.value) {
    return {
      classe: 'ld-selo--verde',
      texto: `${avulsos.value} ${avulsos.value === 1 ? 'análise avulsa disponível' : 'análises avulsas disponíveis'}`,
    }
  }
  return null
})

const outras = [
  {
    to: '/croqui',
    icone: 'mapa',
    titulo: 'Croqui do terreno',
    texto: 'O desenho do lote a partir da descrição do perímetro: medidas, confrontantes e área.',
    entrada: 'Matrícula ou memorial em PDF',
    acao: 'Gerar croqui',
  },
  {
    to: '/kml',
    icone: 'alvo',
    titulo: 'Memorial descritivo',
    texto: 'O memorial pronto para o registro de imóveis: vértices, azimutes, distâncias e confrontações.',
    entrada: 'KML do Google Earth',
    acao: 'Gerar memorial',
  },
  {
    to: '/injection',
    icone: 'lupa',
    titulo: 'Detector de conteúdo oculto',
    texto: 'Varre o PDF atrás de texto invisível, fontes minúsculas e metadados suspeitos.',
    entrada: 'Qualquer PDF',
    acao: 'Verificar PDF',
  },
]

// Boas-vindas do primeiro acesso. Mora aqui, e não mais no Painel, porque esta
// é a página onde a pessoa cai depois de confirmar o e-mail (ver o destino
// padrão em FormularioEntrar.vue e register.vue).
const { data: me } = await useFetch('/api/me')

// Sócio Fundador com relatório por avaliar (18/12/2026): um lembrete discreto
// na chegada. Só informa — a contrapartida não tem cobrança automática. A
// consulta só sai para quem é fundador, e no cliente: a página não espera por
// ela.
const { data: fundador, execute: carregarFundador } = useFetch<{
  socioFundador: { numero: number } | null
  pendentes?: unknown[]
}>('/api/fundador', { server: false, immediate: false })
onMounted(() => {
  if (me.value?.socioFundadorNumero) carregarFundador()
})
const fundadorPendentes = computed(() => fundador.value?.pendentes?.length ?? 0)
const mostrarBoasVindas = ref(me.value?.welcomed === false)

// Pergunta a empresa só a quem chegou sem ela (Google, ou conta anterior ao
// campo) e é dono da própria organização — convidado recebe a organização
// pronta e não deve renomeá-la.
const pedirEmpresa = computed(() => !me.value?.company && me.value?.donoDaOrg === true)

async function encerrarBoasVindas(empresa: string) {
  mostrarBoasVindas.value = false
  // Se a marcação falhar, a tela volta no próximo acesso — incômodo pequeno,
  // e melhor do que travar a página por causa de um aviso de cortesia.
  await $fetch('/api/account/welcome', {
    method: 'POST',
    body: empresa ? { company: empresa } : {},
  }).catch(() => {})
}

// ── Últimas análises ────────────────────────────────────────────────────────
// Uma amostra curta, de todas as ferramentas juntas, para quem voltou só para
// buscar um resultado. A lista completa, com filtro e paginação, é o Painel.
const RECENTES = 5
const { data: recentesData, refresh } = await useFetch('/api/jobs', { query: { limit: RECENTES } })
const recentes = computed(() => (recentesData.value?.items ?? []) as JobListado[])

const TIPO_ROTULO: Record<string, string> = {
  matricula: 'Matrícula',
  croqui: 'Croqui',
  kml: 'Memorial',
  injection: 'Detector',
}

onMounted(() => {
  const timer = setInterval(refresh, 10_000)
  onUnmounted(() => clearInterval(timer))
})
</script>

<template>
  <div>
    <BoasVindas
      v-if="mostrarBoasVindas"
      :nome="me?.name"
      :pedir-empresa="pedirEmpresa"
      @fechar="encerrarBoasVindas"
    />

    <header class="ferr-cabecalho">
      <div>
        <h1 class="titulo-1">Ferramentas</h1>
        <p class="ferr-sub">Escolha o que analisar. Cada resultado fica guardado no Painel.</p>
      </div>
      <NuxtLink to="/conta/creditos" class="ferr-saldo" title="Ver histórico de créditos">
        <span class="rotulo ferr-saldo-rotulo">Saldo</span>
        <span class="ferr-saldo-valor">{{ creditos?.balance ?? 0 }}</span>
        <span class="ferr-saldo-unidade">créditos</span>
      </NuxtLink>
    </header>

    <NuxtLink v-if="fundadorPendentes" to="/conta/fundador" class="ferr-fundador">
      <span class="rotulo ferr-fundador-rotulo">
        <DsIcone nome="escudo" :tamanho="16" /> Membro Fundador nº {{ fundador?.socioFundador?.numero }}
      </span>
      <span class="ferr-fundador-texto">
        {{ fundadorPendentes }}
        {{ fundadorPendentes === 1 ? 'relatório aguarda' : 'relatórios aguardam' }} a sua avaliação
      </span>
      <span class="ferr-fundador-acao">Ver <DsIcone nome="seta" :tamanho="16" /></span>
    </NuxtLink>

    <!-- ── Matrícula, em destaque ── -->
    <NuxtLink to="/matriculas" class="ferr-cartao ferr-cartao--destaque">
      <span class="ferr-icone ferr-icone--grande"><DsIcone nome="documento" :tamanho="32" /></span>
      <div class="ferr-corpo">
        <div class="ferr-titulo-linha">
          <h2 class="titulo-2 ferr-titulo">Análise de matrícula</h2>
          <span v-if="seloMatricula" class="ld-selo" :class="seloMatricula.classe">{{ seloMatricula.texto }}</span>
        </div>
        <p class="ferr-texto">
          Envie a certidão e receba o relatório técnico: cadeia dominial, ônus, gravames e alertas
          de risco, cada apontamento com o registro ou a averbação de origem.
        </p>
        <ul class="ferr-lista">
          <li><DsIcone nome="check" :tamanho="16" /> Certidão em PDF, digitalizada ou nato-digital</li>
          <li><DsIcone nome="check" :tamanho="16" /> Uma ou até 10 de uma vez</li>
        </ul>
      </div>
      <span class="ld-btn ld-btn--primary ferr-cta">
        {{ matriculaBloqueada ? 'Ver como liberar' : 'Enviar certidão' }}
        <DsIcone nome="seta" :tamanho="18" />
      </span>
    </NuxtLink>

    <!-- ── As outras três ── -->
    <div class="ferr-grade">
      <NuxtLink v-for="f in outras" :key="f.to" :to="f.to" class="ferr-cartao">
        <span class="ferr-icone"><DsIcone :nome="f.icone" :tamanho="24" /></span>
        <h2 class="titulo-3 ferr-titulo">{{ f.titulo }}</h2>
        <p class="ferr-texto">{{ f.texto }}</p>
        <p class="ferr-entrada"><span class="rotulo">Entrada</span> {{ f.entrada }}</p>
        <span class="ferr-link">{{ f.acao }} <DsIcone nome="seta" :tamanho="16" /></span>
      </NuxtLink>
    </div>

    <!-- ── Últimas análises ── -->
    <section v-if="recentes.length" class="ld-painel ferr-recentes" aria-labelledby="ferr-recentes-titulo">
      <div class="ferr-recentes-cab">
        <h2 id="ferr-recentes-titulo" class="titulo-3 ferr-recentes-titulo">Últimas análises</h2>
        <NuxtLink to="/dashboard" class="ferr-recentes-todas">
          Ver todas no Painel <DsIcone nome="seta" :tamanho="16" />
        </NuxtLink>
      </div>
      <ul class="ferr-recentes-lista">
        <li v-for="job in recentes" :key="job.id">
          <NuxtLink :to="rotaDoJob(job)" class="ferr-recente">
            <span class="rotulo ferr-recente-tipo">{{ TIPO_ROTULO[job.type] ?? job.type }}</span>
            <span class="ferr-recente-nome" :title="arquivoNome(job)">{{ arquivoNome(job) }}</span>
            <span class="ld-selo ferr-recente-status" :class="statusSelo(job).classe">{{ statusSelo(job).texto }}</span>
            <span class="ferr-recente-data">{{ dataFmt(job.createdAt) }}</span>
          </NuxtLink>
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped>
/* Central de ferramentas no design system Lidimus (DESIGN.md): cartões brancos
   contornados por `linha`, sem sombra; o hover troca a borda para petróleo,
   que é a cor da ação. */
.ferr-cabecalho {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--espaco-4);
  flex-wrap: wrap;
  margin-bottom: var(--espaco-6);
}
.ferr-cabecalho h1 {
  margin: 0;
  color: var(--texto);
}
.ferr-fundador {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--espaco-2) var(--espaco-4);
  margin-bottom: var(--espaco-6);
  padding: var(--espaco-3) var(--espaco-4);
  border: 1px solid color-mix(in srgb, var(--petroleo) 35%, var(--fundo-elevado));
  border-radius: var(--raio-cartao);
  background: color-mix(in srgb, var(--petroleo) 6%, var(--fundo-elevado));
  color: var(--texto);
  text-decoration: none;
  transition: border-color var(--ld-dur-estado) var(--ld-ease);
}
.ferr-fundador:hover {
  border-color: var(--petroleo);
}
.ferr-fundador:focus-visible {
  outline: 2px solid var(--foco);
  outline-offset: 2px;
}
.ferr-fundador-rotulo {
  display: inline-flex;
  align-items: center;
  gap: var(--espaco-2);
  text-transform: uppercase;
  color: var(--petroleo);
}
.ferr-fundador-texto {
  font-size: 15px;
}
.ferr-fundador-acao {
  display: inline-flex;
  align-items: center;
  gap: var(--espaco-1);
  margin-left: auto;
  font-weight: 600;
  color: var(--petroleo);
}
.ferr-sub {
  margin: var(--espaco-1) 0 0;
  font-size: 16px;
  line-height: 24px;
  color: var(--texto-suave);
}

.ferr-saldo {
  display: inline-flex;
  align-items: baseline;
  gap: var(--espaco-2);
  border: 1px solid var(--linha);
  border-radius: var(--raio-cartao);
  background: var(--fundo-elevado);
  padding: var(--espaco-2) var(--espaco-4);
  font-size: 14px;
  color: var(--texto-suave);
  text-decoration: none;
  transition: border-color var(--ld-dur-estado) var(--ld-ease);
}
.ferr-saldo:hover {
  border-color: var(--petroleo);
}
.ferr-saldo-rotulo {
  text-transform: uppercase;
  color: var(--petroleo);
}
.ferr-saldo-valor {
  font-weight: 700;
  font-size: 20px;
  color: var(--texto);
  font-variant-numeric: tabular-nums;
}

/* ── Cartões ── */
.ferr-cartao {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--espaco-2);
  padding: var(--espaco-6);
  background: var(--fundo-elevado);
  border: 1px solid var(--linha);
  border-radius: var(--raio-cartao);
  color: var(--texto);
  text-decoration: none;
  transition: border-color var(--ld-dur-estado) var(--ld-ease);
}
.ferr-cartao:hover {
  border-color: var(--petroleo);
}
.ferr-cartao:focus-visible {
  outline: 2px solid var(--foco);
  outline-offset: 2px;
}

.ferr-icone {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 48px;
  height: 48px;
  margin-bottom: var(--espaco-2);
  border-radius: var(--raio-pilula);
  background: var(--petroleo);
  color: var(--sobre-petroleo);
}
.ferr-icone--grande {
  width: 64px;
  height: 64px;
  margin-bottom: 0;
}

.ferr-titulo {
  margin: 0;
  color: var(--texto);
}
.ferr-texto {
  margin: 0;
  font-size: 15px;
  line-height: 22px;
  color: var(--texto-suave);
  max-width: 62ch;
  text-wrap: pretty;
}

/* Matrícula: ícone, texto e ação numa linha só no desktop. */
.ferr-cartao--destaque {
  flex-direction: row;
  align-items: center;
  gap: var(--espaco-6);
  padding: var(--espaco-8);
  margin-bottom: var(--espaco-6);
}
.ferr-corpo {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: var(--espaco-2);
}
.ferr-titulo-linha {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--espaco-2) var(--espaco-4);
}
.ferr-lista {
  list-style: none;
  margin: var(--espaco-1) 0 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  gap: var(--espaco-1) var(--espaco-6);
  font-size: 14px;
  line-height: 20px;
  color: var(--texto);
}
.ferr-lista li {
  display: inline-flex;
  align-items: center;
  gap: var(--espaco-2);
}
.ferr-lista .ds-icone {
  color: var(--petroleo);
}
.ferr-cta {
  flex: none;
  height: 48px;
  font-size: 16px;
}
/* O botão é um <span> dentro do link: o hover vem do cartão, não dele. */
.ferr-cartao--destaque:hover .ferr-cta {
  background: var(--marinho);
}

.ferr-grade {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--espaco-6);
}
.ferr-entrada {
  margin: auto 0 0;
  padding-top: var(--espaco-2);
  font-size: 14px;
  line-height: 20px;
  color: var(--texto);
}
.ferr-entrada .rotulo {
  margin-right: var(--espaco-1);
  text-transform: uppercase;
  color: var(--petroleo);
}
.ferr-link {
  display: inline-flex;
  align-items: center;
  gap: var(--espaco-1);
  margin-top: var(--espaco-2);
  font-size: 15px;
  font-weight: 600;
  color: var(--petroleo);
}
.ferr-cartao:hover .ferr-link {
  color: var(--marinho);
}

@media (max-width: 900px) {
  .ferr-grade {
    grid-template-columns: 1fr;
    gap: var(--espaco-4);
  }
  .ferr-cartao--destaque {
    flex-direction: column;
    align-items: flex-start;
    padding: var(--espaco-6);
    margin-bottom: var(--espaco-4);
  }
}
@media (max-width: 640px) {
  .ferr-cta {
    width: 100%;
  }
}

/* ── Últimas análises ── */
.ferr-recentes {
  margin-top: var(--espaco-8);
}
.ferr-recentes-cab {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--espaco-4);
  flex-wrap: wrap;
  padding: var(--espaco-4) var(--espaco-6);
  border-bottom: 1px solid var(--linha);
}
.ferr-recentes-titulo {
  margin: 0;
  color: var(--texto);
}
.ferr-recentes-todas {
  display: inline-flex;
  align-items: center;
  gap: var(--espaco-1);
  font-size: 15px;
  font-weight: 600;
  color: var(--petroleo);
  text-decoration: none;
}
.ferr-recentes-todas:hover {
  color: var(--marinho);
  text-decoration: underline;
}
.ferr-recentes-lista {
  list-style: none;
  margin: 0;
  padding: 0;
}
.ferr-recentes-lista li + li {
  border-top: 1px solid var(--linha);
}
.ferr-recente {
  display: grid;
  grid-template-columns: 6.5rem minmax(0, 1fr) auto 9rem;
  align-items: center;
  gap: var(--espaco-4);
  padding: var(--espaco-3) var(--espaco-6);
  color: var(--texto);
  text-decoration: none;
  transition: background var(--ld-dur-estado) var(--ld-ease);
}
.ferr-recente:hover {
  background: var(--fundo);
}
.ferr-recente:focus-visible {
  outline: 2px solid var(--foco);
  outline-offset: -2px;
}
.ferr-recente-tipo {
  text-transform: uppercase;
  color: var(--petroleo);
}
.ferr-recente-nome {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 15px;
}
.ferr-recente-data {
  text-align: right;
  font-size: 14px;
  color: var(--texto-suave);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
@media (max-width: 640px) {
  .ferr-recentes-cab {
    padding: var(--espaco-4);
  }
  .ferr-recente {
    grid-template-columns: minmax(0, 1fr) auto;
    row-gap: var(--espaco-1);
    padding: var(--espaco-3) var(--espaco-4);
  }
  /* Tipo e data em cima, o nome com a largura toda, o status embaixo. */
  .ferr-recente-tipo {
    grid-row: 1;
  }
  .ferr-recente-data {
    grid-row: 1;
    grid-column: 2;
  }
  .ferr-recente-nome {
    grid-column: 1 / -1;
  }
  .ferr-recente-status {
    justify-self: start;
  }
}
</style>
