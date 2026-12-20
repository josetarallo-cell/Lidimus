<script setup lang="ts">
// Plano escolhido na página de planos, à vista durante o cadastro e o login
// (20/12/2026). Antes o "Assinar Profissional" levava a um cadastro que falava
// só do teste grátis: o visitante perdia de vista o que tinha decidido comprar
// e, depois de criar a conta, ainda precisava achar o plano de novo para pagar.
//
// Cartão irmão do painel do formulário, acima dele, e não dentro: o design
// system proíbe cartão dentro de cartão. Os dois passos ("Conta", "Pagamento")
// dizem que criar a conta não é o fim: o próximo passo é o pagamento.
import { beneficioDoCadastroTxt } from '~/shared/beneficioDoCadastro'

const props = defineProps<{
  plano: PlanoPublico
  ciclo: CicloPlano
  // Membro Fundador (20/12/2026): o preço mostrado é o com o desconto, o
  // cheio aparece riscado ao lado, e a contagem de vagas acompanha o cadastro.
  fundador?: boolean
}>()

const anual = computed(() => props.ciclo === 'anual')
const precoBase = computed(() => (anual.value ? props.plano.yr : props.plano.mo))
const preco = computed(() =>
  precoPublicoFmt(props.fundador ? precoFundador(precoBase.value) : precoBase.value),
)
const precoCheio = computed(() => precoPublicoFmt(precoBase.value))
const vagas = props.fundador ? useVagasFundador() : null
const periodo = computed(() => (anual.value ? '/ano' : '/mês'))

const cicloTxt = computed(() => {
  if (!anual.value) return 'Cobrança mensal · cancele quando quiser'
  const eco = props.plano.mo * 12 - props.plano.yr
  return eco > 0 ? `Cobrança anual · economize ${precoPublicoFmt(eco)}` : 'Cobrança anual'
})

// Três itens bastam para reconhecer o plano; a lista completa está na página
// de planos, a um clique em "Trocar plano".
const specs = computed(() => props.plano.specs.slice(0, 3))
const fundadorTxt =
  `${FUNDADORES_DESCONTO_TXT} de desconto vitalício, enquanto a assinatura estiver ativa. ` +
  'Em contrapartida, você nos dá o feedback das análises que fizer.'
const beneficio = computed(() => beneficioDoCadastroTxt(props.plano.incluiMatricula))
</script>

<template>
  <section class="ld-painel resumo-plano" aria-labelledby="resumo-plano-titulo">
    <ol class="resumo-passos rotulo" aria-label="Etapas da assinatura">
      <li class="resumo-passo resumo-passo--atual" aria-current="step">1 · Conta</li>
      <li class="resumo-passo">2 · Pagamento</li>
    </ol>

    <p class="corpo-pequeno resumo-chamada">
      {{ fundador ? 'Você está assinando como Membro Fundador' : 'Você está assinando' }}
    </p>
    <div class="resumo-linha">
      <h2 id="resumo-plano-titulo" class="titulo-3 resumo-nome">{{ plano.nome }}</h2>
      <p class="resumo-preco">
        <s v-if="fundador" class="corpo-pequeno resumo-preco-cheio">{{ precoCheio }}</s>
        <span class="titulo-3">{{ preco }}</span><span class="corpo-pequeno">{{ periodo }}</span>
      </p>
    </div>
    <p class="corpo-pequeno resumo-ciclo">{{ cicloTxt }}</p>

    <!-- O desconto é o motivo de a pessoa estar aqui: vem antes das specs, e a
         contagem de vagas ao lado lembra que ele acaba. -->
    <p v-if="fundador" class="corpo-pequeno resumo-fundador">
      <span class="rotulo resumo-fundador-vagas">
        <DsIcone nome="escudo" :tamanho="16" />{{ vagas?.texto.value }}
      </span>
      {{ fundadorTxt }}
    </p>

    <ul class="resumo-specs corpo-pequeno">
      <li v-for="s in specs" :key="s"><DsIcone nome="check" :tamanho="16" />{{ s }}</li>
    </ul>

    <p class="corpo-pequeno resumo-beneficio">{{ beneficio }}</p>

    <NuxtLink :to="fundador ? '/planos#fundadores' : '/planos'" class="corpo-pequeno resumo-trocar">
      Trocar plano
    </NuxtLink>
  </section>
</template>

<style scoped>
.resumo-plano {
  margin-bottom: var(--espaco-4);
  padding: var(--espaco-6);
}

/* Passos: o atual em petróleo, o seguinte em texto suave, ligados por um
   traço. Caixa-alta é do `rotulo`, que é onde a Regra da Caixa a permite. */
.resumo-passos {
  list-style: none;
  margin: 0 0 var(--espaco-4);
  padding: 0;
  display: flex;
  align-items: center;
  gap: var(--espaco-3);
  text-transform: uppercase;
  color: var(--texto-suave);
}
.resumo-passo + .resumo-passo::before {
  content: '';
  display: inline-block;
  width: var(--espaco-6);
  height: 1px;
  margin-right: var(--espaco-3);
  vertical-align: middle;
  background: var(--texto-suave);
}
.resumo-passo--atual {
  color: var(--petroleo);
}

.resumo-chamada {
  margin: 0;
  color: var(--texto-suave);
}
.resumo-linha {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--espaco-3);
  flex-wrap: wrap;
}
.resumo-nome {
  margin: 0;
  color: var(--texto);
}
.resumo-preco {
  margin: 0;
  color: var(--texto);
  white-space: nowrap;
}
.resumo-preco .corpo-pequeno {
  color: var(--texto-suave);
}
.resumo-preco-cheio {
  margin-right: var(--espaco-2);
}

/* Fundador: petróleo, a cor da ação, separado das specs por espaço. A
   contagem é rótulo (caixa-alta permitida), numa linha própria acima do texto. */
.resumo-fundador {
  margin: var(--espaco-3) 0 0;
  color: var(--texto);
  text-wrap: pretty;
}
.resumo-fundador-vagas {
  display: flex;
  align-items: center;
  gap: var(--espaco-1);
  margin-bottom: var(--espaco-1);
  color: var(--petroleo);
  text-transform: uppercase;
}
.resumo-ciclo {
  margin: var(--espaco-1) 0 0;
  color: var(--texto-suave);
}

.resumo-specs {
  list-style: none;
  margin: var(--espaco-4) 0 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--espaco-1);
  color: var(--texto);
}
.resumo-specs li {
  display: flex;
  align-items: center;
  gap: var(--espaco-2);
}
.resumo-specs .ds-icone {
  flex-shrink: 0;
  color: var(--petroleo);
}

/* O benefício do cadastro é resultado (o que a pessoa ganha), por isso verde,
   separado do resto por uma linha fina e não por uma caixa: caixa aqui seria
   cartão dentro de cartão. */
.resumo-beneficio {
  margin: var(--espaco-4) 0 0;
  padding-top: var(--espaco-4);
  border-top: 1px solid var(--linha);
  color: var(--verde);
  text-wrap: pretty;
}

.resumo-trocar {
  display: inline-block;
  margin-top: var(--espaco-3);
  color: var(--petroleo);
  font-weight: 600;
  text-decoration: none;
}
.resumo-trocar:hover {
  color: var(--marinho);
  text-decoration: underline;
}
.resumo-trocar:focus-visible {
  outline: 2px solid var(--foco);
  outline-offset: 2px;
}
</style>
