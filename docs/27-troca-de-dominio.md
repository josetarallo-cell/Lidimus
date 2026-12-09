# 27 — Troca de domínio (`lidimus.gvlar.com.br` → `lidimus.com.br`)

Checklist para o dia em que `lidimus.com.br` estiver registrado. Pressupõe a
produção já na VPS (deploy/vps/README.md). Desde dezembro de 2026 nenhum
endereço de produção fica escrito no código: tudo abaixo é configuração.

| | Hoje | Depois |
|---|---|---|
| Site (Lidimus) | `lidimus.gvlar.com.br` | `lidimus.com.br` (o antigo responde 308 para o novo) |
| n8n | `n8n.gvlar.com.br` | `n8n.lidimus.com.br` (o antigo fica como **alias**, sem redirecionar, até a gvlar migrar) |
| gvlar | `gvlar.com.br`, `app.gvlar.com.br` | **não muda** |

Por que o n8n tem alias e não redirecionamento: o site da gvlar chama os
webhooks do n8n direto do navegador (botões "Estudo" e "Gerar com IA") e por
POST do servidor (W2K). Redirecionamento quebra POST e CORS.

## 1. DNS (Cloudflare, zona `lidimus.com.br`)

- `lidimus.com.br`, `www.lidimus.com.br` e `n8n.lidimus.com.br`: **A →
  179.198.99.182, proxy desligado (nuvem cinza)**. Com a nuvem laranja o
  desafio do Let's Encrypt não chega ao Caddy.
- Mantenha os registros antigos (`lidimus` e `n8n` na zona `gvlar.com.br`)
  apontando para a VPS: são eles que servem o 308 e o alias.

## 2. `.env` da VPS (`/opt/stack/.env`)

```
LIDIMUS_DOMAIN=lidimus.com.br
LIDIMUS_DOMAINS_ANTIGOS="lidimus.gvlar.com.br, www.lidimus.com.br"
N8N_DOMAIN=n8n.lidimus.com.br
N8N_DOMAINS_ALIAS=n8n.gvlar.com.br
PUBLIC_BASE_URL=https://lidimus.com.br
BETTER_AUTH_URL=https://lidimus.com.br
BETTER_AUTH_TRUSTED_ORIGINS=https://lidimus.com.br
```

A lista leva **vírgula e espaço, entre aspas**. Escrita `a,b`, o Caddy a lê
como um endereço só, recusa o arquivo inteiro e o site cai (aconteceu na
virada de 08/12/2026, por uns 2 minutos).

`CALLBACK_BASE_URL=http://web:3000` **não muda**: o n8n devolve os resultados
pela rede interna, então jobs em andamento durante a troca não se perdem.

```bash
cd /opt/stack && docker compose up -d caddy web worker n8n
docker compose logs -f caddy    # "certificate obtained successfully" para cada domínio novo
```

O `N8N_DOMAIN` vira o `WEBHOOK_URL` do n8n: as URLs de webhook que o editor
mostra passam a ser as do domínio novo.

## 3. Serviços externos presos ao domínio

- **Google OAuth** (console do Google Cloud, cliente OAuth do Lidimus):
  acrescentar `https://lidimus.com.br/api/auth/callback/google` às redirect URIs
  e `https://lidimus.com.br` às origens. Mantenha as antigas até o 308 sair.
- **Stripe**: criar um endpoint novo para
  `https://lidimus.com.br/api/webhooks/stripe` com os mesmos eventos, e trocar o
  `STRIPE_WEBHOOK_SECRET` no `.env` da VPS pelo segredo do endpoint novo. O
  Stripe **não segue redirecionamento**. Desative o endpoint antigo só depois do
  primeiro evento entregue no novo.
- **Resend**: verificar o domínio `lidimus.com.br` no painel (a chave da API é
  só de envio e não verifica domínio) e trocar o `EMAIL_FROM`.

## 4. PC (sandbox e agente do deploy)

`lidimus-saas/.env.agente`:
```
LIDIMUS_URL_PUBLICA=https://lidimus.com.br
N8N_BASE_URL=https://n8n.lidimus.com.br
LIDIMUS_APROVAR_URL=https://n8n.lidimus.com.br/webhook/lidimus-aprovar
```
`lidimus-saas/.env.sandbox`: `N8N_BASE_URL=https://n8n.lidimus.com.br`.

O `rag/guarda-producao.cjs` já reconhece os dois hosts do n8n como produção, e
o `scripts/sandbox-env.mjs` recusa no sandbox os dois domínios do site.

## 5. Repositório `gvlar` (projeto separado, deploy próprio na Hostinger)

As chamadas da gvlar para o n8n estão fixas no código de lá:

- views Blade com `fetch` direto: `terrenos/edit` → `/webhook/gerar-estudo-v2`;
  `imoveis/edit`, `galpoes/edit`, `captacao`, `captacao_galpoes` →
  `/webhook/gerar-descricao-imovel`;
- `.env` da Hostinger: `W2K_N8N_NOTIFICAR_URL` e `W2IM_DESCRICAO_URL`.

Troque para `n8n.lidimus.com.br`, de preferência fazendo as views lerem do
`config()` para a próxima troca ser só de `.env`. Teste em `app.gvlar.com.br`:
"Estudo" de um terreno, "Gerar com IA" de um imóvel e uma captura W2K chegando
ao kanban. Confira também, nos nós Webhook desses workflows, o "Allowed Origins"
(CORS) para `app.gvlar.com.br`.

Só então tire `n8n.gvlar.com.br` do `N8N_DOMAINS_ALIAS`. As rotas de
`gvlar.com.br` que o n8n chama **não mudam**.

## 6. Textos

- `apps/web/utils/contato.ts`: `EMAIL_CONTATO`, se o contato passar a ser
  `@lidimus.com.br` (depende da caixa existir).
- `CLAUDE.md`, `docs/` e `deploy/vps/.env.example`: os exemplos que ainda citam
  `lidimus.gvlar.com.br`.

## 7. Conferência

- `https://lidimus.com.br`: login por senha e por Google, um upload de 1 página
  ponta a ponta, `/admin/queues`.
- `https://lidimus.gvlar.com.br/qualquer/caminho` → 308 para o mesmo caminho no
  domínio novo.
- Um evento de teste do Stripe entregue no endpoint novo.
- Um e-mail de confirmação saindo pelo remetente novo.
- O ciclo seguinte do deploy (3h30 ensaio + 5h deploy) relatado no WhatsApp, com
  o link de aprovação apontando para `n8n.lidimus.com.br`.
