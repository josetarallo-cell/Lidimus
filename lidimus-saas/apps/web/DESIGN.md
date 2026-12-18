---
name: Lidimus
description: Plataforma de inteligência documental e segurança da informação — informação que protege, confiança que gera valor
colors:
  fundo: "#F6F7F9"
  fundo-elevado: "#FFFFFF"
  linha: "#D3DBE2"
  texto: "#0A1D3B"
  texto-suave: "#4A5A70"
  marinho: "#001C44"
  sobre-marinho: "#FFFFFF"
  petroleo: "#056D78"
  sobre-petroleo: "#FFFFFF"
  verde: "#35683F"
  sobre-verde: "#FFFFFF"
  turquesa: "#00C3B0"
  menta: "#37AA95"
  celeste: "#7FD2EB"
  alerta: "#B45309"
  perigo: "#B42318"
  foco: "#1A7AA0"
  fundo-escuro: "#001437"
  fundo-elevado-escuro: "#0B2350"
  linha-escuro: "#22406B"
  texto-escuro: "#EEF3F8"
  texto-suave-escuro: "#A9B8CC"
  marinho-escuro: "#163A73"
  petroleo-escuro: "#3FB3B5"
  verde-escuro: "#5CC19B"
  alerta-escuro: "#F5B544"
  perigo-escuro: "#FF8A7A"
typography:
  display:
    fontFamily: "Exo 2, system-ui, sans-serif"
    fontSize: "56px"
    fontWeight: 800
    lineHeight: "60px"
    letterSpacing: "-0.02em"
  titulo-1:
    fontFamily: "Exo 2, system-ui, sans-serif"
    fontSize: "40px"
    fontWeight: 700
    lineHeight: "44px"
    letterSpacing: "-0.015em"
  titulo-2:
    fontFamily: "Exo 2, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 700
    lineHeight: "34px"
    letterSpacing: "-0.01em"
  titulo-3:
    fontFamily: "Exo 2, system-ui, sans-serif"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: "26px"
  destaque:
    fontFamily: "Exo 2, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 500
    lineHeight: "26px"
  corpo:
    fontFamily: "Exo 2, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: "24px"
  corpo-pequeno:
    fontFamily: "Exo 2, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: "20px"
  rotulo:
    fontFamily: "Exo 2, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: "16px"
    letterSpacing: "0.08em"
  doc-id:
    fontFamily: "ui-monospace, Cascadia Mono, SF Mono, Menlo, Consolas, monospace"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.4
rounded:
  canto: "4px"
  cartao: "10px"
  pilula: "999px"
spacing:
  espaco-1: "4px"
  espaco-2: "8px"
  espaco-3: "12px"
  espaco-4: "16px"
  espaco-6: "24px"
  espaco-8: "32px"
components:
  button-primary:
    backgroundColor: "{colors.petroleo}"
    textColor: "{colors.sobre-petroleo}"
    rounded: "{rounded.canto}"
    padding: "0 24px"
  button-primary-hover:
    backgroundColor: "{colors.marinho}"
    textColor: "{colors.sobre-marinho}"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.texto}"
    rounded: "{rounded.canto}"
    padding: "0 24px"
  input:
    backgroundColor: "{colors.fundo-elevado}"
    textColor: "{colors.texto}"
    rounded: "{rounded.canto}"
    padding: "12px 14px"
  card:
    backgroundColor: "{colors.fundo-elevado}"
    textColor: "{colors.texto}"
    rounded: "{rounded.cartao}"
    padding: "16px"
  etiqueta-risco:
    backgroundColor: "{colors.fundo-elevado}"
    textColor: "{colors.perigo}"
    rounded: "{rounded.canto}"
    padding: "4px 12px"
  faixa-marinho:
    backgroundColor: "{colors.marinho}"
    textColor: "{colors.sobre-marinho}"
    rounded: "{rounded.cartao}"
    padding: "12px 24px"
---

<!-- Fonte da verdade: o design system "Lidimus" no Claude
     (https://claude.ai/artifact/CBpji3PdhbwnondxWrm8qn). Este arquivo o traduz
     para o app. Quando os dois divergirem, vale o design system: atualize lá,
     copie o tokens.json para design-system/tokens.json, rode `pnpm ds:tokens` e
     ajuste este texto. -->

# Design System: Lidimus

## 0. Como usar no código

- **Tokens.** Os valores vivem em `design-system/tokens.json` (cópia fiel do design system) e chegam ao app por `assets/css/tokens.css`, **gerado** por `pnpm ds:tokens`. Nunca edite o tokens.css à mão, e nunca escreva em `.vue`/`.css` um hex, `rgb()` ou nome de fonte que um token já carrega. Tons intermediários saem de `color-mix(in srgb, var(--token) N%, var(--fundo-elevado))`, nunca de um hex novo.
- **Nomes.** Código novo usa só os nomes do design system: `--fundo`, `--fundo-elevado`, `--linha`, `--texto`, `--texto-suave`, `--marinho`, `--petroleo`, `--verde`, `--alerta`, `--perigo`, `--foco`, os pares `--sobre-*`, `--espaco-*`, `--raio-*`, `--font-texto` e as classes `.display`, `.titulo-1`…`.titulo-3`, `.destaque`, `.corpo`, `.corpo-pequeno` e `.rotulo`.
- **Legado.** Os tokens `--ld-*` (identidade "A Prancha Viva") e `--color-*`/`--font-*`/`--space-*` (landing "Modernista") viraram apelidos dos novos durante a troca de marca e foram **apagados** em 15/12/2026. Em `assets/css/lidimus.css` sobram só os estruturais: `--ld-font-mono`, `--ld-shadow-flutuante`/`--ld-shadow-sobreposto`, `--ld-ease`, `--ld-dur-*` e `--ld-z-*` (e `--ld-largura-quadro`, no layout). O `pnpm ds:verificar` acusa qualquer nome antigo em `.vue`/`.css`.
- **Logo.** Os arquivos estão em `public/`: `logo.svg` (completo, fundo claro), `logo-branco.svg` (completo, fundo escuro), `logo-simbolo.svg` e `logo-simbolo-branco.svg` (só o L). `favicon.svg` é o símbolo. Nunca redesenhe o logo em SVG inline.

### Migração (rebrand de 14/12/2026, para o lançamento)
1. **Fase 1 (feita):** tokens, fonte, logos e apelidos. O app inteiro já está em marinho, petróleo e Exo 2, com o layout antigo.
2. **Fase 2 (feita em 15/12/2026):** cada grupo de telas ganha o layout do sistema e troca `--ld-*`/`--color-*` pelos nomes novos:
   - **Feito:** landing (`pages/index.vue`; desde 17/12/2026 em `pages/conheca.vue`, porque a raiz virou a tela de entrar), autenticação e convite (todas pela moldura `components/AuthMoldura.vue`), selo e modal BETA, aviso de cookies, e as primitivas globais `.ld-btn`, `.ld-campo`, `.ld-input`, `.ld-erro` e `.ld-painel`. Depois, o painel e as matrículas: layout do app (`layouts/default.vue`), boas-vindas, painel, envio (unitário e lote), acompanhamento, corretor de leitura e relatório, com os componentes que eles usam (`UploadCard`, `EtapasPipeline`, `EstadoProcessando`, `CenaLeitura`, `MedidorArco`, `BlocoCarimbo`, `BlocoAutenticidade`, `PranchaFalha`, `PranchaEsqueleto`). O `.ld-carimbo` global virou uma etiqueta de risco plana, sem rotação.
   - **Feito também:** as ferramentas. Envio e resultado do croqui, do memorial KML e do detector de injeção (com `BlocoRiscoInjecao` e os quatro `Evidencia*`), a tela de espera comum (`EstadoProcessando`, `CenaLeitura`, `PranchaEsqueleto`) e o `MedidorArco`. Todas as folhas de resultado são brancas e planas, com título `titulo-2` e rótulos em caixa-alta. A autenticidade não tem tela própria: é o `BlocoAutenticidade`, dentro do relatório de matrícula.
   - **Feito por último:** conta (perfil, equipe, créditos, assinatura, API), admin (clientes, faturamento, custos, filas), a documentação pública e as páginas legais (`DocsPagina` + `assets/css/docs.css`) e o modal dos Termos, que usa a moldura do modal BETA. Tabelas com cabeçalho em `fundo` e rótulo em caixa-alta, como a do painel.
   - **Fora das telas, para decidir à parte:** o desenho do croqui (`packages/croqui/src/svg.ts`, que o cliente baixa em SVG e sai no PDF) passou para Exo 2, marinho e petróleo em 15/12/2026, com os hex por extenso porque o arquivo é autocontido, e o exemplo da documentação foi refeito com ele. Continuam de fora os e-mails (`server/lib/emailLayout.ts`), o Word do relatório (`packages/docx`), `public/og.png` e `public/verificacao-autenticidade.html`.
3. **Fase 3 (feita em 15/12/2026):** apelidos apagados de `lidimus.css`, junto com o utilitário `.cond`; os tokens estruturais (`--ld-font-mono`, `--ld-shadow-*`, `--ld-ease`, `--ld-dur-*`, `--ld-z-*`, `--ld-largura-*`) ficaram. O `pnpm ds:verificar` passou a procurar nome antigo nas telas.

A troca mecânica foi feita por um script (`design-system/migrar-apelidos.mjs`, removido na fase 3; está no histórico do git, no commit 865b7ae). O layout de cada tela foi refeito à mão, com print em desktop e em 390px.

Abaixo de 640px, `.display`, `.titulo-1` e `.titulo-2` encolhem (40, 30 e 24px), por regra global em `lidimus.css`: os tamanhos do sistema são de desktop e um `titulo-1` de 40px quebrava título curto em duas linhas no celular.

Com a fase 2 encerrada, uma tela com o layout "Modernista" (réguas de 2px, cantos retos, caixa-alta condensada) é defeito a corrigir, não estado de transição.

### Componentes do design system em Vue (`components/ds/`)
Tradução fiel dos componentes do artefato, com auto-import do Nuxt pelo prefixo da pasta: `<DsIcone nome="escudo" />`, `<DsQuadro tipo="entrada|nucleo|saida" titulo itens />`, `<DsCartaoFuncionalidade icone titulo itens />`, `<DsFaixaBeneficios titulo itens />`, `<DsEtiquetaRisco nivel="baixo|medio|alto" />` e `<DsRodapeLema />`. As classes são `ds-*` (e não `ld-*`, como no artefato) porque `.ld-selo` e outras já existem no app com outro sentido. O `DsIcone` traz os 11 desenhos do sistema e, num bloco separado, os equivalentes do Lucide que faltavam (`seta-baixo`, `mapa`, `check`, `mais`, `menos`, `menu`, `fechar`). O `SeloLamina` não foi portado: é peça de material comercial.

## 1. Overview

**Creative North Star: "Informação que protege"**

A Lidimus é uma plataforma de inteligência documental e segurança da informação (*AI Document Intelligence & Security Platform*). A marca promete informação confiável para decisões críticas, e o visual deve transmitir isso: **sólido, preciso e tecnológico**, com o azul-marinho como cor-mãe, o azul-petróleo como apoio e uma única família tipográfica, a Exo 2, geométrica e técnica.

O raciocínio do produto organiza a página: **Entrada → o que a Lidimus entrega → Saída**, fechando com os benefícios. Superfícies planas, cartões brancos contornados por uma linha fina, cantos levemente arredondados, ícones de linha. A cor carrega significado: marinho é a marca, petróleo é o apoio e a ação, verde é resultado, alerta e perigo são risco, sempre com o rótulo escrito.

**Key Characteristics:**
- Fundo claro frio (`fundo` #F6F7F9), cartões brancos (`fundo-elevado`) contornados por `linha`, texto em azul quase-preto (`texto` #0A1D3B)
- `marinho` (#001C44) como cor-mãe em faixas, cabeçalhos de quadro e selos; `petroleo` (#056D78) como apoio, links, ícones e ação
- Uma família só: Exo 2, com títulos que se distinguem só por peso (600 a 800) e tamanho
- Cantos de 4px em controles e de 10px em cartões; superfícies planas, sem sombra em repouso
- Risco em três níveis (`verde`, `alerta`, `perigo`), sempre com o nível escrito ao lado da cor

## 2. Colors

Tema principal claro. O tema escuro existe no design system (`[data-theme="dark"]` em tokens.css) e usa o azul-marinho do painel Lidimus Core como fundo; o app ainda não o oferece.

### Superfícies e texto
- **fundo** (#F6F7F9): fundo da página.
- **fundo-elevado** (#FFFFFF): cartões, quadros, tabelas, modais, a folha do relatório.
- **linha** (#D3DBE2): contorno decorativo de cartões e divisórias. Fica abaixo de 3:1, então **não serve como borda de controle**: campo, checkbox e botão secundário usam `texto-suave`.
- **texto** (#0A1D3B): títulos e texto corrido (15:1 ou mais).
- **texto-suave** (#4A5A70): descrições, legendas, fonte de dados e bordas de campos (6,5:1).

### Marca
- **marinho** (#001C44): cor-mãe. Faixa de rodapé com o lema, cabeçalho de quadro, selo, painel central, hover da ação primária. Texto sobre ela em `sobre-marinho`.
- **petroleo** (#056D78): cor de apoio. Ação primária, links, ícones, círculos de ícone, subtítulos em caixa-alta, palavra-chave destacada no título (5,6:1 sobre `fundo`). Texto sobre ela em `sobre-petroleo`.
- **turquesa** (#00C3B0), **menta** (#37AA95), **celeste** (#7FD2EB): só sobre `marinho` ou fundo escuro (detalhes gráficos, símbolo, mapas). **Nunca sobre branco**: turquesa cai para 2,2:1.

### Significado
- **verde** (#35683F): resultado, saída, confirmação, risco BAIXO.
- **alerta** (#B45309): risco MÉDIO e avisos.
- **perigo** (#B42318): risco ALTO, ônus, inconsistência grave, erro.
- **foco** (#1A7AA0): anel de foco de 2px em todo interativo.

### Named Rules
**A Regra do Rótulo.** Risco nunca é indicado só pela cor: BAIXO, MÉDIO e ALTO (ou o nome do ônus) vêm sempre escritos ao lado. Use a `EtiquetaRisco`.

**A Regra do Fundo Escuro.** Turquesa, menta e celeste só aparecem sobre `marinho` ou o tema escuro. O logo para fundo escuro nunca vai sobre branco.

**A Regra dos Pares.** Todo preenchimento de marca tem o seu par de texto: `marinho`/`sobre-marinho`, `petroleo`/`sobre-petroleo`, `verde`/`sobre-verde`. Branco literal sobre cor é proibido; use o par.

## 3. Typography

**Fonte única:** Exo 2 (`--font-texto`), servida pelo próprio site (módulo `@nuxt/fonts`, nunca pelo CDN do Google: LGPD), pesos 400 a 800.
**Mono:** a do sistema (`--ld-font-mono`), só para identificadores que se conferem dígito a dígito: hash, chave de API, trecho de código. Não é fonte da marca.

### Hierarchy
- **display** (800, 56/60px, -0.02em): abertura da landing. Uma linha por tela.
- **titulo-1** (700, 40/44px, -0.015em): título de página.
- **titulo-2** (700, 28/34px, -0.01em): título de seção e de quadro grande.
- **titulo-3** (600, 20/26px): título de cartão e de bloco.
- **destaque** (500, 18/26px): linha-fina sob o título, frase de abertura.
- **corpo** (400, 16/24px): texto corrido, até ~70ch.
- **corpo-pequeno** (400, 14/20px): listas em cartões, tabelas, legendas.
- **rotulo** (600, 12/16px, 0.08em, **caixa-alta**): selos, cabeçalhos de quadro, categorias, ENTRADA/SAÍDA.

### Named Rules
**A Regra da Família Única.** Títulos e texto se distinguem só por peso e tamanho. Não acrescente outra família, nem serifada, nem condensada.

**A Regra do Destaque.** No máximo uma palavra ou expressão por título vai em `petroleo` ("Transformar informação crítica em **decisão segura**").

**A Regra da Caixa.** Caixa-alta só no `rotulo` e em títulos de material comercial (lâminas). No app, títulos em caixa normal. "LIDIMUS" em caixa-alta só em selos e títulos; no texto, "Lidimus", no feminino ("a Lidimus entrega").

## 4. Elevation

Superfícies **planas**, separadas por `linha`. Cartão é `fundo-elevado` + borda de 1px em `linha` + `raio-cartao` (10px). Nada de sombra em repouso e nada de textura de fundo.

### Shadow Vocabulary
- **Flutuante** (`--ld-shadow-flutuante`, sombra difusa tingida de marinho): só para o que de fato flutua — menu suspenso, popover, toast.
- **Sobreposto** (`--ld-shadow-sobreposto`): modal, sempre com backdrop.

### Named Rules
**A Regra do Plano.** Se um cartão estático tem sombra, a sombra está errada. A hierarquia vem de fundo, linha e espaço.

## 5. Components

Ícones de **linha**, traço de 2px, cantos arredondados, sem preenchimento: componente `Icone` do design system ou, faltando um desenho, o equivalente do **Lucide**. Cor do ícone: `petroleo` sobre fundo claro, `sobre-petroleo` dentro de círculo `petroleo`, `turquesa` sobre `marinho`.

Espaçamento na escala de 4px: `espaco-4` dentro de cartões, `espaco-6` entre cartões e colunas, `espaco-8` entre seções e na margem da página.

### Buttons
- **Shape:** `raio-de-canto` (4px), altura 44px (36px no compacto), padding 0 24px, Exo 2 600 15px, rótulo centralizado.
- **Primary:** `petroleo` com texto `sobre-petroleo`; hover e active em `marinho`.
- **Secondary:** transparente, borda de 1px em `texto`, texto em `texto`; hover preenche em `texto` com texto `fundo`.
- **Ghost:** só texto em `texto-suave`; hover com fundo neutro.
- **Focus-visible:** `outline: 2px solid var(--foco); outline-offset: 2px`.
- **Disabled:** fundo neutro, texto `texto-suave`, cursor not-allowed.
- Implementação: `.ld-btn`, `.ld-btn--primary/--secondary/--ghost/--sm` em `lidimus.css`.

### Inputs / Fields
- **Style:** fundo `fundo-elevado`, borda de 1px em `texto-suave` (não `linha`: controle precisa de 3:1), `raio-de-canto`, padding 12px 14px, texto `texto`.
- **Focus:** borda `foco` + halo de 3px em `foco` a 22%.
- **Error:** borda `perigo` + mensagem em `perigo` abaixo, nunca só a cor.
- Implementação: `.ld-campo`, `.ld-label`, `.ld-input`, `.ld-erro`.

### Cards / Quadros
- **Cartão:** `fundo-elevado`, borda `linha`, `raio-cartao`, padding `espaco-4`. Nunca cartão dentro de cartão.
- **Quadro Entrada/núcleo/Saída** (`Quadro`): cabeçalho em `rotulo` sobre `petroleo` (entrada), `marinho` (núcleo) ou `verde` (saída), lista em `corpo-pequeno` com ícone `petroleo`.
- **Cartão de funcionalidade** (`CartaoFuncionalidade`): círculo `petroleo` de 64px com ícone, título em `titulo-3`, lista em `corpo-pequeno` `texto-suave`.

### Risco
- **EtiquetaRisco:** borda de 1,5px na cor do nível, ponto de 8px, nível escrito em `rotulo`: BAIXO (`verde`), MÉDIO (`alerta`), ALTO (`perigo`). Fundo `fundo-elevado`.
- Selos de status do app (`.ld-selo--verde/--ocre/--carimbo/--critico/--neutro`) e o carimbo do relatório (`.ld-carimbo--*`) já resolvem para esses três tons.

### Faixas
- **Rodapé com lema** (`RodapeLema`): faixa `marinho`, `raio-cartao`, ícone de escudo em `turquesa` e o lema em `rotulo` ("Informação que protege. Confiança que gera valor."), com "LIDIMUS" e a palavra-chave em `turquesa`.
- **Faixa de benefícios** (`FaixaBeneficios`): quatro a cinco itens com ícone `petroleo`, título em `rotulo` `petroleo` e descrição em `corpo-pequeno`, separados por `linha`.

### Logo
- Fundo claro: `logo.svg`; fundo escuro ou `marinho`: `logo-branco.svg`.
- O logo completo é empilhado (símbolo sobre a assinatura) e tem **mínimo de 96px de largura** (58px de altura). Onde não cabe (cabeçalho do app, carimbo do relatório, favicon), use só o símbolo (`logo-simbolo*.svg`, mínimo 20px).
- Área livre ao redor igual à altura da assinatura LIDIMUS. Sem sombra, contorno, rotação ou recolorir.

### Raiz e central de ferramentas (17/12/2026)
- **Raiz (`/`)**: a tela de entrar na `AuthMoldura`. O slot `acoes` põe "Começar agora" (primário) e "Ver as ferramentas" (secundário, para `/conheca#ferramentas`) no painel marinho, com as variantes para fundo escuro: hover do primário em `fundo-elevado` com texto `marinho`, secundário com borda e texto `sobre-marinho`, foco em `turquesa`. Abaixo de 900px o painel some e o slot vira um cartão `marinho` sob o formulário.
- **Central de ferramentas (`/ferramentas`)**: página inicial do app. A matrícula ocupa a primeira linha (cartão largo, círculo `petroleo` de 64px, `titulo-2`, botão primário); croqui, memorial e detector dividem a segunda em três cartões. O cartão inteiro é o link, e o hover troca a borda para `petroleo`, sem sombra. "Últimas análises" (5, todas as ferramentas) fecha a página e leva ao Painel.

### Bloco-documento
O cabeçalho do relatório (`components/BlocoCarimbo.vue`, com `PranchaFalha.vue` e `PranchaEsqueleto.vue`) é a peça-assinatura das telas de laudo: os laudos nunca o reimplementam localmente. O utilitário `.sr-only` é global.

## 6. Do's and Don'ts

### Do:
- **Do** usar só os tokens do design system, pelos nomes de lá; tons intermediários com `color-mix()` sobre um token.
- **Do** compor em Exo 2, variando peso e tamanho pelas classes `.titulo-*`, `.corpo*` e `.rotulo`.
- **Do** organizar telas de produto como Entrada → entrega → Saída, com listas curtas no lugar de parágrafos longos.
- **Do** escrever o nível ao lado de toda cor de risco.
- **Do** dar a todo interativo hover, active, focus-visible (2px `foco`) e disabled.
- **Do** usar ícones de linha (`Icone` ou Lucide) e motion de 150 a 250ms só para mudança de estado, com alternativa em `prefers-reduced-motion`.

### Don't:
- **Don't** escrever hex, `rgb()` ou nome de fonte em componente; o tokens.css é gerado e o lidimus.css só guarda primitivas e tokens estruturais.
- **Don't** usar `--ld-*` ou `--color-*` em código novo.
- **Don't** pôr turquesa, menta ou celeste sobre branco, nem o logo para fundo escuro sobre fundo claro.
- **Don't** usar `linha` como borda de controle.
- **Don't** dar sombra a superfície estática nem forrar a página com textura.
- **Don't** trazer de volta a Archivo, a serifada ou a sombra sólida do "Cartaz": são das identidades anteriores.
- **Don't** usar emoji, nem dizer "parecer jurídico" ao cliente (o produto é o "relatório técnico").
