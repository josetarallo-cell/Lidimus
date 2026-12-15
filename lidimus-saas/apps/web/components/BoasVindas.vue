<script setup lang="ts">
// Tela de boas-vindas do primeiro acesso. Aparece uma única vez por usuário —
// o "visto" mora no banco (users.welcomed), não no navegador, para não voltar
// quando a pessoa troca de máquina.
//
// Design system Lidimus (DESIGN.md) desde a fase 2 do rebrand (14/12/2026),
// no mesmo molde do modal BETA. Z-index e curvas seguem os tokens estruturais
// --ld-z-* e --ld-dur-*, que o design system não tem.
const props = defineProps<{ nome?: string | null; pedirEmpresa?: boolean }>()
const emit = defineEmits<{ (e: 'fechar', empresa: string): void }>()

const dialogo = ref<HTMLDialogElement | null>(null)
// Só quem chegou pelo Google (ou de uma conta anterior ao campo) vê esta
// pergunta — no cadastro por e-mail a empresa já veio no formulário.
const empresa = ref('')

// Só o primeiro nome — "Boas-vindas, José Francisco Silveira Tarallo" soa
// protocolar, e é justamente o oposto do que esta tela quer transmitir.
const primeiroNome = computed(() => (props.nome ?? '').trim().split(/\s+/)[0] || '')

const ferramentas = [
  {
    nome: 'Leitor de Matrículas',
    texto:
      'Envie a certidão e receba um relatório técnico estruturado: cadeia dominial, ônus, gravames e alertas de risco — cada apontamento com o registro ou averbação de origem.',
  },
  {
    nome: 'Croqui do terreno',
    texto:
      'Desenha o lote a partir da descrição do perímetro na matrícula, com medidas, confrontantes e área prontos para conferência visual.',
  },
  {
    nome: 'Memorial descritivo',
    texto:
      'Do KML do Google Earth ao memorial técnico-jurídico pronto para o registro de imóveis: vértices, azimutes, distâncias e confrontações.',
  },
  {
    nome: 'Detector de conteúdo oculto',
    texto:
      'Varre qualquer PDF em busca de instruções escondidas — texto invisível, fontes minúsculas, metadados — e sinaliza o nível de risco.',
  },
]

// showModal() dá foco preso, Esc e camada superior de graça — e não existe no
// servidor, por isso só no onMounted.
onMounted(() => dialogo.value?.showModal())

// Qualquer forma de sair (botão, X ou Esc) conta como visto: a tela é um aviso
// de cortesia, não uma etapa obrigatória. A empresa segue junto quando foi
// preenchida — sair sem responder é permitido, e o nome pode ser ajustado
// depois em Conta → Equipe.
function fechar() {
  dialogo.value?.close()
}
</script>

<template>
  <dialog ref="dialogo" class="bv" aria-labelledby="bv-titulo" @close="emit('fechar', empresa.trim())">
    <div class="bv-folha">
      <header class="bv-topo">
        <div class="bv-titulos">
          <p class="rotulo bv-marca">Lidimus</p>
          <h2 id="bv-titulo" class="titulo-2 bv-titulo">
            Boas-vindas<template v-if="primeiroNome">, {{ primeiroNome }}</template>
          </h2>
        </div>
        <button type="button" class="bv-fechar" aria-label="Fechar boas-vindas" @click="fechar">
          <DsIcone nome="fechar" :tamanho="18" />
        </button>
      </header>

      <p class="bv-abertura">
        Sua conta está ativa, com <strong>a primeira análise de matrícula por nossa conta</strong> e
        <strong>150 créditos</strong> para as demais ferramentas. Cada uma pega um documento bruto e
        devolve um resultado pronto para uso profissional:
      </p>

      <dl class="bv-lista">
        <div v-for="f in ferramentas" :key="f.nome" class="bv-item">
          <dt class="bv-item-nome">{{ f.nome }}</dt>
          <dd class="bv-item-texto">{{ f.texto }}</dd>
        </div>
      </dl>

      <section v-if="pedirEmpresa" class="bv-empresa">
        <label class="bv-empresa-campo">
          <span class="ld-label">Sua empresa <span class="bv-opcional">(opcional)</span></span>
          <input
            v-model="empresa"
            type="text"
            class="ld-input"
            autocomplete="organization"
            maxlength="120"
            placeholder="Escritório, cartório ou razão social"
          />
        </label>
        <p class="bv-item-texto">
          É o nome que identifica sua conta e aparece para quem você convidar para a equipe.
          Deixe em branco se usa a Lidimus sozinho.
        </p>
      </section>

      <footer class="bv-rodape">
        <p class="bv-nota">
          O custo em créditos aparece antes de cada envio, e o saldo fica sempre à vista no topo
          do painel.
        </p>
        <!-- autofocus para o foco inicial cair na ação construtiva, não no X:
             assim Enter começa, em vez de descartar. -->
        <button type="button" class="ld-btn ld-btn--primary" autofocus @click="fechar">Começar</button>
      </footer>
    </div>
  </dialog>
</template>

<style scoped>
.bv {
  /* O dialog nativo sobe para a top layer, então o z-index só ordena contra
     outras camadas próprias — mas manter a escala evita número mágico. */
  z-index: var(--ld-z-modal);
  width: min(46rem, calc(100vw - 2 * var(--espaco-4)));
  max-height: calc(100dvh - 2 * var(--espaco-6));
  padding: 0;
  border: none;
  border-radius: var(--raio-cartao);
  background: transparent;
  color: var(--texto);
  font-family: var(--font-texto);
  overflow: visible;
}
.bv::backdrop {
  background: color-mix(in srgb, var(--marinho) 62%, transparent);
}

.bv-folha {
  background: var(--fundo-elevado);
  border-radius: var(--raio-cartao);
  box-shadow: var(--ld-shadow-sobreposto);
  max-height: inherit;
  overflow-y: auto;
  overscroll-behavior: contain;
}

/* ── Cabeçalho ──────────────────────────────────────────── */
.bv-topo {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--espaco-4);
  padding: var(--espaco-6) var(--espaco-6) var(--espaco-4);
}
.bv-marca {
  margin: 0 0 var(--espaco-1);
  text-transform: uppercase;
  color: var(--petroleo);
}
.bv-titulo {
  margin: 0;
  color: var(--texto);
  text-wrap: balance;
}

.bv-fechar {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: 1px solid var(--texto-suave);
  border-radius: var(--raio-de-canto);
  background: transparent;
  color: var(--texto);
  cursor: pointer;
  transition:
    background var(--ld-dur-estado) var(--ld-ease),
    border-color var(--ld-dur-estado) var(--ld-ease);
}
.bv-fechar:hover {
  background: var(--fundo);
  border-color: var(--texto);
}

/* ── Corpo ──────────────────────────────────────────────── */
.bv-abertura {
  margin: 0;
  padding: 0 var(--espaco-6) var(--espaco-6);
  font-size: 16px;
  line-height: 24px;
  max-width: 62ch;
  text-wrap: pretty;
}
.bv-abertura strong {
  font-weight: 700;
}

.bv-lista {
  margin: 0;
}
.bv-item {
  display: grid;
  gap: var(--espaco-1) var(--espaco-6);
  padding: var(--espaco-4) var(--espaco-6);
  border-top: 1px solid var(--linha);
}
.bv-item-nome {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  line-height: 22px;
  color: var(--petroleo);
}
.bv-item-texto {
  margin: 0;
  font-size: 15px;
  line-height: 22px;
  color: var(--texto-suave);
  max-width: 68ch;
  text-wrap: pretty;
}

/* A grade modular só aparece quando há largura para duas colunas — abaixo
   disso o nome empilha sobre a descrição em vez de espremer as duas. */
@media (min-width: 40rem) {
  .bv-item {
    grid-template-columns: 13rem 1fr;
    align-items: baseline;
  }
}

/* ── Empresa ────────────────────────────────────────────── */
.bv-empresa {
  display: grid;
  gap: var(--espaco-2);
  padding: var(--espaco-4) var(--espaco-6);
  border-top: 1px solid var(--linha);
  background: var(--fundo);
}
.bv-empresa-campo {
  display: grid;
  gap: 6px;
  max-width: 26rem;
}
.bv-opcional {
  font-weight: 400;
  color: var(--texto-suave);
}

/* ── Rodapé ─────────────────────────────────────────────── */
.bv-rodape {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--espaco-4);
  flex-wrap: wrap;
  padding: var(--espaco-4) var(--espaco-6) var(--espaco-6);
  border-top: 1px solid var(--linha);
  /* Em telas baixas a lista rola dentro da folha; sem isto o "Começar" fica
     abaixo da dobra e a saída da tela vira uma caça ao botão. */
  position: sticky;
  bottom: 0;
  background: var(--fundo-elevado);
}
.bv-nota {
  margin: 0;
  flex: 1 1 22ch;
  font-size: 13px;
  line-height: 19px;
  color: var(--texto-suave);
  max-width: 52ch;
  text-wrap: pretty;
}

/* ── Entrada ────────────────────────────────────────────── */
@keyframes bv-sobe {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
@keyframes bv-vela {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
.bv[open] .bv-folha {
  animation: bv-sobe var(--ld-dur-superficie) var(--ld-ease) both;
}
.bv[open]::backdrop {
  animation: bv-vela var(--ld-dur-superficie) var(--ld-ease) both;
}

/* O reset global já achata a duração; aqui garantimos que o painel não entre
   deslocado quando a animação é reduzida a zero. */
@media (prefers-reduced-motion: reduce) {
  .bv[open] .bv-folha {
    animation: bv-vela 1ms linear both;
  }
}
</style>
