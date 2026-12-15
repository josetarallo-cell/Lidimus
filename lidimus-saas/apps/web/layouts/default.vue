<script setup lang="ts">
const { data: me } = await useFetch('/api/me')
const { data: acesso } = await useAcesso()

// Sem assinatura em vigor a pessoa ainda tem as ferramentas do piso (croqui,
// memorial, detector) — dizer "Sem plano" é o que torna compreensível a
// matrícula bloqueada logo ali no menu.
const planoRotulo = computed(() => (me.value?.planName ? `Plano ${me.value.planName}` : 'Sem plano'))

const saindo = ref(false)
async function sair() {
  if (saindo.value) return
  saindo.value = true
  try {
    // body vazio para o $fetch enviar Content-Type: application/json — sem ele o
    // better-auth responde 415.
    await $fetch('/api/auth/sign-out', { method: 'POST', body: {} })
    await navigateTo('/')
  } finally {
    saindo.value = false
  }
}

// ── Dropdown "Ferramentas" ──────────────────────────────────────────────────
const route = useRoute()
const FERRAMENTAS_ROTAS = ['/matriculas', '/croqui', '/kml', '/injection']
const ferramentasAtivo = computed(() => FERRAMENTAS_ROTAS.some((r) => route.path.startsWith(r)))
// /conta e /conta/creditos são páginas irmãs, não pai e filha: o
// router-link-active do Vue Router não acende "Conta" nas subpáginas. Idem Admin.
const contaAtiva = computed(() => route.path.startsWith('/conta'))
const adminAtivo = computed(() => route.path.startsWith('/admin'))

// As telas de administração são tabelas largas de operação, não leitura corrida:
// o quadro abre além dos 72rem do resto do app (ver .app-shell--largo).
const quadroLargo = computed(() => route.path.startsWith('/admin'))

const ferramentasAberto = ref(false)
const ferramentasRef = ref<HTMLElement | null>(null)

function aoClicarFora(e: MouseEvent) {
  if (ferramentasRef.value && !ferramentasRef.value.contains(e.target as Node)) {
    ferramentasAberto.value = false
  }
}
function aoPressionarEsc(e: KeyboardEvent) {
  if (e.key === 'Escape') ferramentasAberto.value = false
}
onMounted(() => {
  document.addEventListener('click', aoClicarFora)
  document.addEventListener('keydown', aoPressionarEsc)
})
onBeforeUnmount(() => {
  document.removeEventListener('click', aoClicarFora)
  document.removeEventListener('keydown', aoPressionarEsc)
})
watch(() => route.path, () => {
  ferramentasAberto.value = false
})
</script>

<template>
  <div class="app-shell" :class="{ 'app-shell--largo': quadroLargo }">
    <a href="#conteudo" class="skip-link">Ir para o conteúdo</a>

    <header class="app-header">
      <div class="app-header-inner">
        <div class="app-brand-bloco">
          <NuxtLink to="/dashboard" class="app-brand">
            <img src="/logo-simbolo.svg" alt="Lidimus" class="app-brand-logo" />
          </NuxtLink>
          <SeloBeta />
          <!-- Em equipe, saber em qual organização se está trabalhando é o que
               explica o saldo de créditos e o histórico que aparecem na tela; o
               plano ao lado explica a franquia e o que aparece bloqueado. -->
          <NuxtLink v-if="me?.orgName" to="/conta/equipe" class="app-org">
            <span class="app-org-nome">{{ me.orgName }}</span>
            <span class="app-org-plano">{{ planoRotulo }}</span>
          </NuxtLink>
        </div>
        <nav class="app-nav" aria-label="Principal">
          <NuxtLink to="/dashboard" class="app-nav-link">Painel</NuxtLink>
          <div ref="ferramentasRef" class="app-nav-dropdown">
            <button
              type="button"
              class="app-nav-link app-nav-link--dropdown"
              :class="{ 'router-link-active': ferramentasAtivo }"
              aria-haspopup="true"
              :aria-expanded="ferramentasAberto"
              @click="ferramentasAberto = !ferramentasAberto"
            >
              Ferramentas
              <DsIcone
                nome="chevron"
                :tamanho="14"
                class="app-nav-dropdown-caret"
                :class="{ 'app-nav-dropdown-caret--aberto': ferramentasAberto }"
              />
            </button>
            <div v-if="ferramentasAberto" class="app-nav-dropdown-painel" role="menu">
              <!-- O item continua visível quando o plano não libera: a própria
                   página explica o porquê e oferece o caminho. Esconder a
                   ferramenta esconderia também o motivo de assinar. -->
              <NuxtLink to="/matriculas" class="app-nav-dropdown-item" role="menuitem" @click="ferramentasAberto = false">
                Matrículas
                <span v-if="acesso && !acesso.podeMatricula" class="rotulo app-nav-dropdown-tag">Essencial</span>
              </NuxtLink>
              <NuxtLink to="/croqui" class="app-nav-dropdown-item" role="menuitem" @click="ferramentasAberto = false">
                Croqui
              </NuxtLink>
              <NuxtLink to="/kml" class="app-nav-dropdown-item" role="menuitem" @click="ferramentasAberto = false">
                Memoriais
              </NuxtLink>
              <NuxtLink to="/injection" class="app-nav-dropdown-item" role="menuitem" @click="ferramentasAberto = false">
                Detector
              </NuxtLink>
            </div>
          </div>
          <NuxtLink to="/conta" class="app-nav-link" :class="{ 'router-link-active': contaAtiva }">Conta</NuxtLink>
          <NuxtLink
            v-if="me?.isPlatformAdmin"
            to="/admin/clientes"
            class="app-nav-link"
            :class="{ 'router-link-active': adminAtivo }"
          >
            Admin
          </NuxtLink>
          <button type="button" class="ld-btn ld-btn--secondary ld-btn--sm app-nav-sair" :disabled="saindo" @click="sair">
            {{ saindo ? 'Saindo…' : 'Sair' }}
          </button>
        </nav>
      </div>
    </header>

    <main id="conteudo" class="app-main">
      <slot />
    </main>

    <footer class="app-footer">
      <p>
        Precisa de ajuda? Veja
        <NuxtLink to="/docs" class="app-footer-link">como cada ferramenta funciona</NuxtLink>
        ou
        <a :href="mailtoContato('Lidimus%20%E2%80%94%20suporte')" class="app-footer-link">
          fale com o suporte
        </a>.
      </p>
      <!-- Quem já tem conta precisa conseguir reler o que aceitou: até aqui os
           Termos só existiam dentro do modal do cadastro. -->
      <p>
        <NuxtLink to="/privacidade" class="app-footer-link">Privacidade</NuxtLink>
        ·
        <NuxtLink to="/termos" class="app-footer-link">Termos de Uso</NuxtLink>
      </p>
    </footer>
  </div>
</template>

<style scoped>
/* Casca do app no design system Lidimus (fase 2 do rebrand, 14/12/2026;
   DESIGN.md): cabeçalho branco separado por linha, navegação em caixa normal
   com o item ativo sublinhado em petróleo, rodapé neutro. Só tokens do design
   system; z-index e motion seguem os estruturais --ld-z-* e --ld-dur-*. */
.app-shell {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background: var(--fundo);
  color: var(--texto);
  font-family: var(--font-texto);

  /* Largura do quadro — cabeçalho, conteúdo e rodapé alinhados pela mesma
     medida. É variável, e não três `max-width` soltos, porque alargar só o
     conteúdo desencaixa o texto da régua do cabeçalho. */
  --ld-largura-quadro: 72rem;
}

/* Telas de administração: tabelas de muitas colunas (cliente, plano, saldo,
   cortesias, data e a fila de ações) não cabem em 72rem sem virar rolagem
   horizontal. Aqui a leitura é de operação, não de leitura corrida, então a
   medida ideal de linha não se aplica. */
.app-shell--largo {
  --ld-largura-quadro: 90rem;
}

.skip-link {
  position: absolute;
  left: -9999px;
  top: 0;
  z-index: var(--ld-z-toast);
  background: var(--marinho);
  color: var(--sobre-marinho);
  padding: 10px 16px;
  border-radius: var(--raio-de-canto);
  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
}
.skip-link:focus-visible {
  left: 0;
}

.app-header {
  position: sticky;
  top: 0;
  z-index: var(--ld-z-sticky);
  background: var(--fundo-elevado);
  border-bottom: 1px solid var(--linha);
}

.app-header-inner {
  max-width: var(--ld-largura-quadro);
  margin: 0 auto;
  padding: 0 var(--espaco-6);
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--espaco-6);
}

.app-brand-bloco {
  display: flex;
  align-items: center;
  gap: var(--espaco-4);
  min-width: 0;
}
.app-brand {
  display: inline-flex;
  align-items: center;
}
/* O logo completo é empilhado e precisa de 96px de largura, que a barra de
   64px não comporta: aqui vai só o símbolo (DESIGN.md, Logo). */
.app-brand-logo {
  display: block;
  height: 36px;
  width: auto;
}

/* O nome da organização é referência, não navegação principal: fica menor que
   os links do menu e cede espaço primeiro quando a barra aperta. */
.app-org {
  display: inline-flex;
  flex-direction: column;
  min-width: 0;
  max-width: 26rem;
  padding-left: var(--espaco-4);
  border-left: 1px solid var(--linha);
  white-space: nowrap;
  text-decoration: none;
  line-height: 18px;
}
/* Quando a barra aperta, quem encolhe é o nome da empresa: o plano é curto e
   perde o sentido pela metade ("Plano Profissio…"). */
.app-org-nome {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 14px;
  font-weight: 600;
  color: var(--texto);
}
.app-org-plano {
  font-size: 12px;
  color: var(--texto-suave);
}
.app-org:hover .app-org-nome {
  color: var(--petroleo);
}
@media (max-width: 40rem) {
  .app-org {
    display: none;
  }
}

.app-nav {
  display: flex;
  align-items: center;
  gap: var(--espaco-6);
  height: 100%;
}

.app-nav-link {
  display: inline-flex;
  align-items: center;
  height: 100%;
  padding: 0;
  border: 0;
  border-bottom: 2px solid transparent;
  /* compensa a borda de baixo para o texto ficar no centro óptico da barra */
  border-top: 2px solid transparent;
  background: none;
  font: inherit;
  font-size: 15px;
  font-weight: 500;
  color: var(--texto-suave);
  text-decoration: none;
  cursor: pointer;
  transition: color var(--ld-dur-estado) var(--ld-ease), border-color var(--ld-dur-estado) var(--ld-ease);
}
.app-nav-link:hover {
  color: var(--texto);
}
.app-nav-link.router-link-active {
  color: var(--texto);
  font-weight: 600;
  border-bottom-color: var(--petroleo);
}

/* Dropdown "Ferramentas" — agrupa Matrículas / Croqui / Memoriais / Detector. */
.app-nav-dropdown {
  position: relative;
  height: 100%;
}
.app-nav-link--dropdown {
  gap: var(--espaco-1);
}
.app-nav-dropdown-caret {
  transition: transform var(--ld-dur-estado) var(--ld-ease);
}
.app-nav-dropdown-caret--aberto {
  transform: rotate(180deg);
}
.app-nav-dropdown-painel {
  position: absolute;
  top: calc(100% + var(--espaco-1));
  left: calc(-1 * var(--espaco-3));
  z-index: var(--ld-z-dropdown);
  min-width: 200px;
  padding: var(--espaco-1);
  background: var(--fundo-elevado);
  border: 1px solid var(--linha);
  border-radius: var(--raio-cartao);
  box-shadow: var(--ld-shadow-flutuante);
}
.app-nav-dropdown-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--espaco-3);
  padding: var(--espaco-2) var(--espaco-3);
  border-radius: var(--raio-de-canto);
  font-size: 15px;
  font-weight: 500;
  color: var(--texto);
  text-decoration: none;
  transition: background var(--ld-dur-estado) var(--ld-ease), color var(--ld-dur-estado) var(--ld-ease);
}
.app-nav-dropdown-item:hover {
  background: var(--fundo);
  color: var(--petroleo);
}
.app-nav-dropdown-item.router-link-active {
  color: var(--petroleo);
  font-weight: 600;
}
/* Selo do item que o plano atual não libera — informa sem bloquear o clique. */
.app-nav-dropdown-tag {
  padding: 2px 6px;
  border: 1px solid var(--texto-suave);
  border-radius: var(--raio-de-canto);
  font-size: 10px;
  line-height: 14px;
  text-transform: uppercase;
  color: var(--texto-suave);
}

/* "Sair" é ação, não navegação: botão secundário, apartado dos links. */
.app-nav-sair {
  margin-left: var(--espaco-2);
}

.app-main {
  flex: 1;
  max-width: var(--ld-largura-quadro);
  margin: 0 auto;
  width: 100%;
  padding: calc(var(--espaco-8) + var(--espaco-2)) var(--espaco-6) calc(var(--espaco-8) * 2);
}

@media (max-width: 640px) {
  .app-header-inner {
    padding: var(--espaco-2) var(--espaco-4);
    height: auto;
    min-height: 56px;
    flex-wrap: wrap;
    row-gap: 0;
  }
  .app-nav {
    gap: var(--espaco-4);
    height: 44px;
  }
  .app-nav-link {
    font-size: 14px;
  }
  .app-main {
    padding: var(--espaco-6) var(--espaco-4) calc(var(--espaco-8) + var(--espaco-2));
  }
}

.app-footer {
  border-top: 1px solid var(--linha);
  background: var(--fundo-elevado);
}
.app-footer p {
  max-width: var(--ld-largura-quadro);
  margin: 0 auto;
  padding: var(--espaco-3) var(--espaco-6);
  font-size: 13px;
  color: var(--texto-suave);
}
.app-footer p:first-child {
  padding-top: var(--espaco-4);
}
.app-footer p:last-child {
  padding-bottom: var(--espaco-4);
}
.app-footer-link {
  color: var(--petroleo);
  font-weight: 600;
  text-decoration: none;
}
.app-footer-link:hover {
  color: var(--marinho);
  text-decoration: underline;
}

@media print {
  .app-header,
  .app-footer,
  .skip-link {
    display: none;
  }
  .app-shell {
    background: var(--fundo-elevado);
  }
  .app-main {
    max-width: 100%;
    padding: 0;
  }
}
</style>
