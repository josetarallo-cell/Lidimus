# CLAUDE.md

Orientação para o Claude Code neste repositório. O projeto é todo em português (código, docs, commits, UI) — mantenha.

Lidimus é um SaaS de análise documental imobiliária: o cliente envia a matrícula de um imóvel (PDF) e recebe um **relatório técnico**. O sistema também gera croqui, memorial descritivo a partir de KML, verifica a autenticidade de PDFs e detecta injeção de prompt em PDFs. A documentação de verdade está em [docs/](docs/) — este arquivo resume e aponta para ela.

## Dois projetos

| | **Lidimus** (este repositório) | **gvlar** (outro repositório, `josetarallo-cell/gvlar`) |
|---|---|---|
| O que é | SaaS para profissionais que pesquisam matrículas de imóveis, memoriais descritivos e autenticidade de documentos (prevenção de fraude) | Negócio de imóveis, terrenos e galpões |
| Endereço | `lidimus.com.br` (desde 08/12/2026; `lidimus.gvlar.com.br` redireciona) | `gvlar.com.br` / `app.gvlar.com.br`, com hospedagem própria na Hostinger, **fora da VPS** |
| Infra | VPS da Hostinger (`ssh lidimus-vps`): web, worker, Postgres, Redis, Caddy | nada próprio na VPS |

O **n8n** e a **Evolution** (WhatsApp) rodam na infra do Lidimus e servem aos dois projetos. O n8n está em `n8n.lidimus.com.br`, e `n8n.gvlar.com.br` segue como alias.

| Dono | Workflows |
|---|---|
| Lidimus | lidimus-OCR, -Juridico, -Doc, -croqui, Descritor de Terreno KML, PDF Report Analyzer, Lidimus Update, Lidimus Aprovar |
| gvlar | Gerar Estudo Onepage (botão "Estudo" do terreno), Gerar Descrição Imóvel (botão "Gerar com IA"), W2K Ingestão/Processar/Notificar/Agendador (kanban de terrenos) |
| independente | DailyTasks |

- **As rotas da gvlar não mudam.** Tudo o que o n8n chama em `gvlar.com.br` continua igual. Só `lidimus.gvlar.com.br` vira `lidimus.com.br`.
- A gvlar chama os webhooks do n8n direto do navegador e do servidor, com o endereço fixo no código de lá. Por isso o n8n antigo fica como **alias** (sem redirecionar) até o repositório `gvlar` ser atualizado ([docs/27-troca-de-dominio.md](docs/27-troca-de-dominio.md)).

## ⚠️ Onde está a produção: na VPS desde 08/12/2026

**A produção é a VPS da Hostinger** (`https://lidimus.com.br`, n8n em `https://n8n.lidimus.com.br`). Os endereços antigos continuam respondendo: `lidimus.gvlar.com.br` faz 308 para o novo, e `n8n.gvlar.com.br` é alias do mesmo n8n até o repositório `gvlar` ser atualizado. O PC ficou com o sandbox, com o build das imagens e com o agente do deploy (`LIDIMUS_PRODUCAO_DESTINO=vps` no `lidimus-saas/.env.agente`).

- **VPS**: `ssh lidimus-vps` (alias no `~/.ssh/config`; `gvlar-vps` é o nome antigo). Use sempre o `ssh` do Windows (`C:\Windows\System32\OpenSSH\ssh.exe`, que é o que o PowerShell chama), porque só ele enxerga o ssh-agent onde está a chave. A stack fica em `/opt/stack` e é versionada em [deploy/vps/](deploy/vps/).
- Comandos na VPS rodam **lá** (`ssh lidimus-vps 'cd /opt/stack && docker compose …'`). Nunca use `DOCKER_HOST=ssh://`: o compose leria o `.env` e os caminhos deste PC. Num script mandado por stdin (`ssh … bash -s <<EOF`), todo `docker compose exec -T` precisa de `</dev/null`, senão ele engole o resto do script.
- Imagens são construídas **no PC** (o `nuxt build` não cabe em 4 GB) e enviadas com `node scripts/lidimus-remoto.mjs enviar <tag>`. Não use `docker save | ssh` no PowerShell, que corrompe binário.
- **O deploy continua sendo `pnpm sandbox:ok`.** O Lidimus Update das 5h envia a imagem do ensaio, faz o dump lá (com cópia em `backups/` no PC), migra, recria e faz o smoke na VPS ([scripts/lidimus-remoto.mjs](lidimus-saas/scripts/lidimus-remoto.mjs)).
- **Túnel reverso** ([scripts/tunel-vps.mjs](lidimus-saas/scripts/tunel-vps.mjs)): abre as portas 8099 (agente do deploy) e 3100 (sandbox) deste PC no gateway Docker da VPS, que é por onde o n8n de lá chega a `host.docker.internal`. Sem túnel não há deploy nem callback para o sandbox; o site segue no ar.
- **Só a branch `main` vai para produção** (`LIDIMUS_RAMO_PRODUCAO`). Fora dela, o `sandbox:ok`, o ensaio e o deploy recusam.
- **Endereço nunca fica escrito no código.** O site usa `PUBLIC_BASE_URL`; o retorno do n8n usa `CALLBACK_BASE_URL` (na VPS, `http://web:3000`, pela rede interna); os scripts do agente usam `LIDIMUS_URL_PUBLICA`, `N8N_BASE_URL` e `LIDIMUS_APROVAR_URL` do `.env.agente`. Serviços externos presos ao domínio (Google OAuth, Stripe, Resend) e o passo a passo da troca estão em [docs/27-troca-de-dominio.md](docs/27-troca-de-dominio.md).
- O DNS de `lidimus.com.br` fica no hPanel, em VPS → Gerenciador de DNS (o domínio é externo, então não aparece em "Domínios"). O de `gvlar.com.br` fica na Cloudflare, com os registros do Lidimus em nuvem cinza.

### O PC depois da virada

O `lidimus-saas/docker-compose.yml` e o `.env` eram a produção antiga. Estão **parados**, com os volumes guardados como rollback (deploy/vps/README.md → Rollback). O banco de lá parou em 08/12/2026 e não recebe mais nada.

| | Produção antiga (parada) | Sandbox |
|---|---|---|
| Compose / env | `docker-compose.yml` / `.env` | `docker-compose.sandbox.yml` / `.env.sandbox` |
| Web / Postgres / Redis | 3000 / 5432 / 6379 | **3100 / 5433 / 6380** |
| Containers | `lidimus-saas-*` | `lidimus-sandbox-*` |

- Desenvolva **sempre** no sandbox (`pnpm sandbox:*`, `pnpm dev:sandbox`). `pnpm dev`, `pnpm dev:local` e `pnpm db:migrate` usam o `.env` da produção antiga: não subam nem migrem nada ali, e nunca rode `docker compose down -v` nesse compose (apaga o rollback).
- `pnpm sandbox:migrate` migra o sandbox. A produção é migrada pelo deploy, na VPS.
- O **n8n é compartilhado** entre sandbox e produção (`https://n8n.lidimus.com.br`, na VPS). Editar um workflow altera a produção na hora, e todo teste ponta a ponta gasta APIs pagas (Document AI, Mistral, Anthropic…). Teste com PDFs de 1 ou 2 páginas.
- O build do sandbox consome a RAM do PC (16 GB). Não rode builds em segundo plano nem em paralelo.

Detalhes: [docs/15-sandbox.md](docs/15-sandbox.md), [docs/10-ambiente-local.md](docs/10-ambiente-local.md), [deploy/vps/README.md](deploy/vps/README.md).

## Layout do repositório

- `lidimus-saas/`: monorepo pnpm (Node ≥ 20, pnpm ≥ 9). **Os comandos `pnpm` rodam daqui.**
  - `apps/web`: Nuxt 3 SSR. Contém as páginas, a API interna (`server/api/`), a API pública v1 (`server/api/v1/`), a autenticação (better-auth) e os helpers de backend em `server/lib/`.
  - `packages/db`: schema Drizzle (`src/schema.ts` é a única fonte de verdade do banco), migrations em `drizzle/` e a tabela de custo em créditos (`src/credits.ts`).
  - `packages/queue`: nomes das filas BullMQ e tipos de payload, compartilhados entre web e worker.
  - `packages/workers`: um consumidor por fila (`*.worker.ts`), cada um dispara o webhook correspondente no n8n. Também ficam aqui o `watchdog.ts` (destrava jobs presos e estorna o crédito) e o heartbeat do healthcheck.
  - `packages/revisao`: detectores do corretor de leitura e a remoção do carimbo diagonal da certidão.
  - `packages/autenticidade`, `packages/croqui`, `packages/docx`: lógica pura com testes (verificação de autenticidade, desenho do croqui/KML, exportação em Word).
  - `scripts/`: sandbox, Lidimus Update, ensaio e as ferramentas do n8n (`n8n-diff`, `n8n-publicar`, `n8n-corrigir-*`).
  - `rag/`: scripts do RAG do workflow jurídico. Os que escrevem exigem `--confirmar-producao` (`guarda-producao.cjs`).
- `n8n/`: exports JSON dos workflows. **Podem estar defasados em relação ao que está no ar.**
- `docs/`: documentação numerada (00 arquitetura, 15 sandbox, 25 automação de deploy, 30 banco, 40 hotfix, 90 troubleshooting…).
- `.claude/skills/`: skills jurídicas. Parte delas é copiada para `apps/web/server/assets/skills/` e servida aos workflows do n8n por `server/api/skills/[name].get.ts`. Depois de editar uma skill, atualize a cópia.
- `deploy/vps/`: stack da VPS (Caddy + Postgres + Redis + web + worker + n8n + Evolution). O `README.md` de lá cobre a montagem e o socorro à mão. Os arquivos têm LF obrigatório (`.gitattributes`).
- `backups/`, `tmp/` e `.lidimus/` estão no gitignore. `backups/` guarda dumps com **dados de clientes**: nunca versionar nem publicar.

## Comandos (em `lidimus-saas/`)

```powershell
pnpm install
pnpm sandbox:up                         # sobe e rebuilda o sandbox inteiro (valida o nuxt build); aceita nomes de serviço
pnpm sandbox:up postgres redis worker   # só a infraestrutura...
pnpm dev:sandbox                        # ...e o Nuxt com hot reload em http://localhost:3100
pnpm sandbox:migrate | sandbox:seed <email> [créditos] | sandbox:logs | sandbox:down | sandbox:reset

pnpm db:generate                        # gera a migration depois de editar packages/db/src/schema.ts

pnpm --filter web test                  # vitest (apps/web)
pnpm --filter @lidimus/revisao test     # idem para autenticidade, croqui, docx
pnpm --filter @lidimus/revisao exec vitest run src/carimbo.test.ts   # um arquivo de teste

pnpm n8n:diff                           # compara os workflows ao vivo com n8n/ (somente leitura)
pnpm sandbox:ok "descrição"             # aprova o estado atual para o deploy automático das 5h
```

Não há um script de lint nem de typecheck. A verificação de tipos e de SSR que vale é o `nuxt build` do container, que o `pnpm sandbox:up` executa. O dev server não pega esses erros. Depois de mudar código do `lidimus-saas`, suba o sandbox para validar.

## Arquitetura em uma página

Visão completa em [docs/00-arquitetura.md](docs/00-arquitetura.md).

1. **Fluxo de uma análise.** O web grava o arquivo no GCS, cria `jobs` e `job_files` e debita o crédito na mesma transação. Em seguida enfileira no BullMQ. O worker faz o POST no webhook do n8n com `fileUrl` e `callbackUrl`. O n8n baixa o arquivo, processa e chama `server/api/webhooks/n8n-callback.post.ts`, autenticado por `N8N_CALLBACK_SECRET`. A tela acompanha por SSE (Redis pub/sub), com polling como fallback.
2. **A matrícula é um pipeline de etapas**: `ocr` → (`revisao`) → `juridico` → `doc`. Cada callback fecha uma etapa e enfileira a próxima. O estado fica em `jobs.stage` e `jobs.stage_data` (JSONB, que guarda também `revisao` e `autenticidade` sem precisar de migration). A etapa `revisao` (corretor de leitura) é opcional e decidida em `querCorretorDeLeitura` (`server/lib/revisaoDaLeitura.ts`). Ela nunca bloqueia a entrega: vencido o prazo, o job segue com a leitura original.
3. **Criar uma análise é uma função, não uma rota.** O painel e a API pública chamam `server/lib/criarAnaliseMatricula.ts`. O envio unitário é um lote de um, e o lote é cobrado de uma vez sob `lockOrgCreditBalance` (tudo ou nada). Não duplique essa lógica em rota nova.
4. **Sessão e API v1 são mundos estanques.** `server/middleware/auth.ts` atende só o cookie de sessão; a v1 autentica só por chave Bearer (`server/lib/requireApiKey.ts`).
5. **Créditos.** O ledger `credit_transactions` é append-only e o saldo é `SUM(delta)`. Job que termina em erro recebe estorno automático e idempotente, garantido por um índice único parcial. O custo por análise é `base + perPage × páginas`, definido em `packages/db/src/credits.ts`. O acesso a cada ferramenta (plano, avulso ou cortesia) é decidido em `server/lib/planAccess.ts`.
6. **Variáveis de ambiente: prefixo `NUXT_`.** O web roda o Nuxt já buildado, então em runtime só `NUXT_<CHAVE>` sobrescreve o `runtimeConfig`. Toda variável nova que o web lê precisa do par `NUXT_` no bloco `environment:` do compose de produção e no `.env.sandbox`. O worker é o contrário: lê `process.env` direto, pelo nome sem prefixo. Ele também faz `throw` no boot se faltar qualquer `N8N_*_WEBHOOK_PATH`.
7. **Filas**: `matricula-ocr`, `matricula-revisao`, `matricula-juridico`, `matricula-doc`, `croqui`, `kml`, `injection`. Monitoramento em `/admin/queues`.

## Banco e migrations

Veja [docs/30-banco-de-dados.md](docs/30-banco-de-dados.md). O fluxo é: editar `schema.ts`, rodar `pnpm db:generate`, **revisar o SQL** (o Drizzle às vezes propõe `DROP`/`RENAME`), aplicar com `pnpm sandbox:migrate` e só depois em produção.
- Nunca edite uma migration já aplicada. Crie uma corretiva.
- Migration escrita à mão precisa de `when` maior que o da anterior em `drizzle/meta/_journal.json`; caso contrário, o migrator a pula sem avisar.
- Migration **aditiva** (valor de enum, coluna `NOT NULL`, tabela) roda **antes** de subir o código novo. Na ordem inversa, o container novo escreve o que o banco ainda não conhece e derruba o job do cliente.

## n8n

- Os 6 workflows de produção (`lidimus-OCR`, `lidimus-Juridico`, `lidimus-Doc`, `lidimus-croqui`, Descritor de Terreno KML, PDF Report Analyzer) ficam **ao vivo** na instância. Os JSONs em `n8n/` são retratos e podem estar atrás ou à frente dela.
- Antes de publicar, rode `pnpm n8n:diff`. Para publicar, use `node scripts/n8n-publicar.mjs <arquivo.json> <Nó> [...] [--conexoes] [--acrescentar] [--dry-run]`: o script troca só os nós nomeados sobre o documento ao vivo. Nunca faça PUT do JSON do repo inteiro por cima.
- O deploy automático das 5h **não publica** mudanças do n8n. A metade n8n de uma correção é publicada à mão, e só o `updatedAt` ao vivo prova que ela foi ao ar.
- Mudança só em `n8n/` não pede rebuild de container.

## Deploy

O deploy do dia a dia é automático ([docs/25-lidimus-update.md](docs/25-lidimus-update.md)):
1. Valide no sandbox.
2. Rode `pnpm sandbox:ok "descrição"` ou aprove pelo link que chega no WhatsApp.
3. Às 3h30, o ensaio ([docs/26-ensaio.md](docs/26-ensaio.md)) roda o pipeline numa stack descartável com um clone do banco. Às 5h, `scripts/lidimus-update.mjs` builda, migra, recria os containers, faz o smoke test, reverte se falhar, faz o push no GitHub e relata no WhatsApp.

A aprovação fica amarrada ao hash da árvore: qualquer arquivo editado depois de aprovar adia o deploy. Os commits `feat(deploy): promove sandbox validado em …` são gerados por essa automação.

Hotfix manual: veja [docs/40-alteracoes-pontuais.md](docs/40-alteracoes-pontuais.md) e [docs/20-deploy.md](docs/20-deploy.md). Antes de `docker compose up -d --build`, marque a imagem atual para poder fazer rollback e confira o `git status`.

## Convenções

- **Commits**: Conventional Commits com escopo, em português, e o assunto descreve o efeito, por exemplo `fix(autenticidade): PDF criptografado não derruba mais o envio`.
- **Nomenclatura**: o texto voltado ao cliente nunca diz "parecer jurídico". O produto é o "relatório técnico" e a conclusão é a "conclusão técnica". No código e nos campos da API, `parecer` continua valendo.
- **UI**: a marca vem do design system **"Lidimus"** do Claude (https://claude.ai/artifact/CBpji3PdhbwnondxWrm8qn; marinho `#001C44`, petróleo `#056D78`, só Exo 2), adotado em 14/12/2026 para o lançamento. No repo, `apps/web/DESIGN.md` e `PRODUCT.md` são normativos e o traduzem para o app; leia o DESIGN.md antes de qualquer mudança de frontend.
  - Os valores ficam em `apps/web/design-system/tokens.json` (cópia fiel do de lá). `assets/css/tokens.css` é **gerado** (`pnpm ds:tokens`; `pnpm ds:verificar` acusa defasagem). Nunca escreva hex, `rgb()` ou nome de fonte em `.vue`/`.css`: use os tokens (`--fundo`, `--texto`, `--marinho`, `--petroleo`, `--perigo`, `--espaco-*`, `--raio-*`, `.titulo-1`…) e `color-mix()` sobre eles. O hook do impeccable confere cada edição contra a paleta do DESIGN.md.
  - Os apelidos legados (`--ld-*` de cor/fonte/espaço e `--color-*`) foram apagados em 15/12/2026, ao fim da migração tela a tela. De `--ld-*` só sobram os estruturais que o DESIGN.md nomeia (mono, sombras, movimento, camadas, largura). Nome antigo sem definição vale vazio e some sem erro: o `pnpm ds:verificar` acusa.
  - Para mudar a marca, mude primeiro o design system no Claude, depois copie o `tokens.json`, rode `pnpm ds:tokens` e atualize o DESIGN.md. Decisão de design nova vai para os dois.
- Comentários e docs explicam o **porquê**, com a data e o incidente que motivaram a regra. Siga o padrão, e acrescente uma entrada em [docs/90-troubleshooting.md](docs/90-troubleshooting.md) ao resolver algo que não valha a pena reinvestigar do zero.
- Nunca commitar `.env`, `.env.sandbox`, `.env.prod`, `.env.ensaio` nem nada de `backups/`.
