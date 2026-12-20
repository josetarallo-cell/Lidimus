<script setup lang="ts">
// Moldura das telas de entrada (login, cadastro, senha, convite), no layout do
// design system Lidimus (fase 2 do rebrand de 14/12/2026): painel marinho com
// a marca à esquerda e o formulário num cartão branco à direita. Em tela
// estreita o painel some e o logo completo sobe para cima do cartão.
//
// Antes cada uma das cinco páginas repetia o mesmo CSS de moldura; agora ele
// mora aqui, num <style> não escopado e preso a `.auth-moldura`, porque o
// conteúdo do slot carrega o escopo da página e não o deste componente.
//
// O slot `acoes` (17/12/2026) leva os botões de quem ainda não tem conta
// ("Ferramentas", "Planos", "Documentação") para o painel marinho. Só a raiz o
// usa. Em tela estreita o painel some, então o mesmo slot reaparece num cartão
// marinho abaixo do formulário: sem ele o visitante no celular não teria como
// chegar à apresentação.
withDefaults(defineProps<{ largura?: string }>(), { largura: '26rem' })

const ferramentas = [
  { icone: 'documento', texto: 'Relatório técnico de matrícula' },
  { icone: 'mapa', texto: 'Croqui e memorial descritivo' },
  { icone: 'lupa', texto: 'Detector de conteúdo oculto em PDF' },
]
</script>

<template>
  <div class="auth-moldura">
    <aside class="auth-moldura-marca" aria-label="Lidimus">
      <NuxtLink to="/" class="auth-moldura-logo-link">
        <!-- empilhado a 72px de altura: 120px de largura, acima do mínimo de 96px -->
        <img src="/logo-branco.svg" alt="Lidimus — página inicial" class="auth-moldura-logo" />
      </NuxtLink>

      <div class="auth-moldura-texto">
        <p class="titulo-2 auth-moldura-titulo">
          Documentos lidos com <span>rigor</span>, cada apontamento com a sua origem.
        </p>
        <ul class="auth-moldura-lista">
          <li v-for="f in ferramentas" :key="f.texto">
            <DsIcone :nome="f.icone" :tamanho="20" />
            {{ f.texto }}
          </li>
        </ul>
        <div v-if="$slots.acoes" class="auth-moldura-acoes">
          <slot name="acoes" />
        </div>
      </div>

      <p class="rotulo auth-moldura-lema">
        <DsIcone nome="escudo" :tamanho="20" />
        <span>Informação que <strong>protege</strong>.</span>
      </p>
    </aside>

    <main class="auth-moldura-conteudo">
      <div class="auth-moldura-caixa" :style="{ maxWidth: largura }">
        <NuxtLink to="/" class="auth-moldura-logo-movel">
          <img src="/logo.svg" alt="Lidimus — página inicial" />
        </NuxtLink>
        <slot />
        <div v-if="$slots.acoes" class="auth-moldura-acoes auth-moldura-acoes--movel">
          <slot name="acoes" />
        </div>
      </div>
    </main>
  </div>
</template>

<style>
/* ── Moldura ─────────────────────────────────────────────── */
.auth-moldura {
  min-height: 100vh;
  display: grid;
  grid-template-columns: minmax(20rem, 34rem) 1fr;
  background: var(--fundo);
  color: var(--texto);
  font-family: var(--font-texto);
}
.auth-moldura-marca {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: var(--espaco-8);
  padding: var(--espaco-8);
  background: var(--marinho);
  color: var(--sobre-marinho);
}
.auth-moldura-logo-link {
  align-self: flex-start;
}
.auth-moldura-logo {
  display: block;
  height: 72px;
  width: auto;
}
.auth-moldura-titulo {
  margin: 0 0 var(--espaco-6);
  max-width: 22ch;
  color: var(--sobre-marinho);
  text-wrap: balance;
}
/* Destaque sobre marinho vai em turquesa: petróleo some nesse fundo, e a
   turquesa só é permitida justamente aqui (Regra do Fundo Escuro). */
.auth-moldura-titulo span {
  color: var(--turquesa);
}
.auth-moldura-lista {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--espaco-3);
  font-size: 15px;
  line-height: 22px;
}
.auth-moldura-lista li {
  display: flex;
  align-items: center;
  gap: var(--espaco-3);
}
.auth-moldura-lista .ds-icone,
.auth-moldura-lema .ds-icone {
  color: var(--turquesa);
}
.auth-moldura-lema {
  text-transform: uppercase;
  display: flex;
  align-items: center;
  gap: var(--espaco-2);
  margin: 0;
  padding-top: var(--espaco-4);
  border-top: 1px solid color-mix(in srgb, var(--sobre-marinho) 20%, transparent);
}
.auth-moldura-lema strong {
  color: var(--turquesa);
  font-weight: 600;
}

.auth-moldura-conteudo {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--espaco-8) var(--espaco-4);
}
.auth-moldura-caixa {
  width: 100%;
}
.auth-moldura-logo-movel {
  display: none;
  justify-content: center;
  margin-bottom: var(--espaco-6);
}
.auth-moldura-logo-movel img {
  display: block;
  height: 72px;
  width: auto;
}

/* ── Ações sobre marinho (slot `acoes`) ─────────────────── */
/* Os botões do sistema são desenhados para fundo claro: o hover do primário
   vai a marinho (sumiria no painel) e a borda do secundário é `texto` (não se
   veria). Aqui os dois ganham a versão para fundo escuro, com os pares
   sobre-marinho/marinho, e o foco em turquesa, que é a cor permitida sobre
   marinho (Regra do Fundo Escuro). */
.auth-moldura-acoes {
  margin-top: var(--espaco-8);
  display: flex;
  flex-direction: column;
  gap: var(--espaco-4);
}
.auth-moldura-acoes-botoes {
  display: flex;
  flex-wrap: wrap;
  gap: var(--espaco-3);
}
.auth-moldura .auth-moldura-acoes .ld-btn {
  height: 48px;
  padding: 0 var(--espaco-6);
  font-size: 16px;
}
.auth-moldura .auth-moldura-acoes .ld-btn--primary:hover,
.auth-moldura .auth-moldura-acoes .ld-btn--primary:active {
  background: var(--fundo-elevado);
  color: var(--marinho);
}
.auth-moldura .auth-moldura-acoes .ld-btn--secondary {
  border-color: var(--sobre-marinho);
  color: var(--sobre-marinho);
}
.auth-moldura .auth-moldura-acoes .ld-btn--secondary:hover,
.auth-moldura .auth-moldura-acoes .ld-btn--secondary:active {
  background: color-mix(in srgb, var(--sobre-marinho) 12%, transparent);
  color: var(--sobre-marinho);
}
.auth-moldura .auth-moldura-acoes .ld-btn:focus-visible {
  outline-color: var(--turquesa);
}
.auth-moldura-acoes-nota {
  display: flex;
  align-items: center;
  gap: var(--espaco-2);
  margin: 0;
  font-size: 14px;
  line-height: 20px;
  color: color-mix(in srgb, var(--sobre-marinho) 85%, var(--marinho));
}
.auth-moldura-acoes-nota .ds-icone {
  flex: none;
  color: var(--turquesa);
}
.auth-moldura-acoes--movel {
  display: none;
}

@media (max-width: 900px) {
  .auth-moldura {
    grid-template-columns: 1fr;
  }
  .auth-moldura-acoes--movel {
    display: flex;
    margin-top: var(--espaco-6);
    padding: var(--espaco-6);
    border-radius: var(--raio-cartao);
    background: var(--marinho);
    color: var(--sobre-marinho);
  }
  .auth-moldura-acoes--movel .ld-btn {
    flex: 1 1 12rem;
  }
  .auth-moldura-marca {
    display: none;
  }
  .auth-moldura-logo-movel {
    display: flex;
  }
}

/* ── Peças comuns das telas de entrada ───────────────────── */
.auth-moldura .auth-painel {
  padding: var(--espaco-8) var(--espaco-6);
}
.auth-moldura .auth-painel h1 {
  margin: 0 0 var(--espaco-2);
  color: var(--texto);
  text-wrap: balance;
}
.auth-moldura .auth-nota,
.auth-moldura .auth-instrucao {
  margin: 0 0 var(--espaco-6);
  font-size: 15px;
  line-height: 22px;
  color: var(--texto-suave);
  text-wrap: pretty;
}
.auth-moldura .auth-form {
  display: flex;
  flex-direction: column;
  gap: var(--espaco-4);
  margin-top: var(--espaco-6);
}
.auth-moldura .auth-nota + .auth-form,
.auth-moldura .auth-instrucao + .auth-form {
  margin-top: 0;
}
.auth-moldura .auth-cta {
  width: 100%;
  margin-top: var(--espaco-2);
}
.auth-moldura .auth-dica {
  font-size: 13px;
  line-height: 18px;
  color: var(--texto-suave);
}
.auth-moldura .auth-separador {
  display: flex;
  align-items: center;
  gap: var(--espaco-2);
  margin: var(--espaco-4) 0;
  font-size: 13px;
  color: var(--texto-suave);
}
.auth-moldura .auth-separador::before,
.auth-moldura .auth-separador::after {
  content: '';
  flex: 1;
  border-top: 1px solid var(--linha);
}
.auth-moldura .auth-troca {
  margin: var(--espaco-6) 0 0;
  text-align: center;
  font-size: 15px;
  color: var(--texto-suave);
}
.auth-moldura .auth-troca a,
.auth-moldura .auth-nota a,
.auth-moldura .auth-link {
  color: var(--petroleo);
  font-weight: 600;
  text-decoration: none;
}
.auth-moldura .auth-troca a:hover,
.auth-moldura .auth-nota a:hover,
.auth-moldura .auth-link:hover {
  color: var(--marinho);
  text-decoration: underline;
}
.auth-moldura .ld-erro a {
  color: inherit;
  font-weight: 600;
}
</style>
