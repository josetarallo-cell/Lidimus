# Stack da VPS — Lidimus + n8n + Evolution atrás do Caddy

VPS Hostinger KVM1 (1 vCPU, 4 GB, 50 GB), Ubuntu 24.04, `root@179.198.99.182`.
Firewall do hPanel: só TCP 22, 80 e 443. Na interface pública, só o Caddy
escuta (80/443). Postgres (5432) e Evolution (8080) ficam presos em 127.0.0.1
e se acessam por túnel SSH.

| Arquivo | Para quê |
|---|---|
| `docker-compose.yml` | caddy, postgres, redis, web, worker, n8n, evolution-api |
| `Caddyfile` | TLS automático + proxy para `web:3000` e `n8n:5678` |
| `postgres-init/01-bancos.sh` | cria os bancos `lidimus`, `n8n`, `evolution` no primeiro `up` |
| `.env.example` | modelo do `.env` (único arquivo de segredos da stack) |

Comandos marcados **[PC]** rodam no PowerShell desta máquina; **[VPS]** dentro do `ssh root@179.198.99.182`.

---

## 0. Swap (ainda não existe — `free -h` mostrou `Swap: 0B`)

**[VPS]**
```bash
fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
echo '/swapfile none swap sw 0 0' >> /etc/fstab
echo 'vm.swappiness=10' > /etc/sysctl.d/99-swap.conf && sysctl --system >/dev/null
free -h   # Swap: 2.0Gi
```

## 1. Enviar os arquivos

**[PC]**
```powershell
ssh root@179.198.99.182 "mkdir -p /opt/stack"
scp -r C:\Users\Servidor\Documents\git\lidimus\deploy\vps\* root@179.198.99.182:/opt/stack/
```

**[VPS]** — criar o `.env` a partir do modelo:
```bash
cd /opt/stack && cp .env.example .env && chmod 600 .env
for i in 1 2 3 4 5; do openssl rand -hex 24; done   # senhas para POSTGRES/LIDIMUS_DB/N8N_DB/EVOLUTION_DB/REDIS
nano .env
```
- `N8N_ENCRYPTION_KEY`: o `encryptionKey` do n8n atual. **[PC]** `docker exec n8n cat /home/node/.n8n/config`
- `EVOLUTION_API_KEY`: a mesma de `gvlar\n8n\.env`
- Bloco do Lidimus: copie o `lidimus-saas\.env` de produção e troque `DATABASE_URL`, `REDIS_URL` e `N8N_BASE_URL` como no modelo.

## 2. Enviar as imagens do web e do worker

O `nuxt build` não cabe em 4 GB/1 vCPU. As imagens vão prontas daqui: são as
mesmas que estão em produção agora.

**[PC]** — não use `docker save | ssh` no PowerShell 5.1: o pipe dele converte binário em texto e corrompe o tar.
```powershell
docker save lidimus-saas-web:latest lidimus-saas-worker:latest -o $env:TEMP\lidimus-imagens.tar
scp $env:TEMP\lidimus-imagens.tar root@179.198.99.182:/root/
```
**[VPS]**
```bash
docker load -i /root/lidimus-imagens.tar && rm /root/lidimus-imagens.tar
cd /opt/stack && docker compose build n8n
```

## 3. Subir a base e criar os esquemas

**[VPS]**
```bash
cd /opt/stack
docker compose up -d postgres redis
docker compose up -d n8n            # cria o esquema do n8n no Postgres
docker compose logs -f n8n          # espere "Editor is now accessible", Ctrl+C
docker compose stop n8n
```

## 4. Migrar os dados (janela de manutenção)

A partir daqui a produção atual fica parada até o passo 6. Escolha um horário
sem jobs (`/admin/queues` vazio).

**[PC]** — parar o que escreve, exportar:
```powershell
cd C:\Users\Servidor\Documents\git\lidimus\lidimus-saas
docker compose stop web worker

# Lidimus
docker exec lidimus-saas-postgres-1 pg_dump -U lidimus -Fc -d lidimus -f /tmp/lidimus.dump
docker cp lidimus-saas-postgres-1:/tmp/lidimus.dump $env:TEMP\lidimus.dump

# n8n (SQLite -> arquivos JSON; credenciais seguem cifradas com a encryptionKey)
docker exec n8n n8n export:entities --outputDir=/home/node/.n8n/export
docker cp n8n:/home/node/.n8n/export $env:TEMP\n8n-export
docker stop n8n          # a partir daqui, um n8n só: senão os gatilhos agendados rodam duas vezes

# Evolution (sessão do WhatsApp)
docker stop evolution-api
docker exec evolution-db pg_dump -U evolution -Fc -d evolution -f /tmp/evolution.dump
docker cp evolution-db:/tmp/evolution.dump $env:TEMP\evolution.dump

scp $env:TEMP\lidimus.dump $env:TEMP\evolution.dump root@179.198.99.182:/opt/stack/
scp -r $env:TEMP\n8n-export root@179.198.99.182:/opt/stack/
```

**[VPS]** — importar:
```bash
cd /opt/stack
docker compose cp lidimus.dump postgres:/tmp/ && docker compose cp evolution.dump postgres:/tmp/
docker compose exec postgres pg_restore -U postgres -d lidimus   --no-owner --role=lidimus   /tmp/lidimus.dump
docker compose exec postgres pg_restore -U postgres -d evolution --no-owner --role=evolution /tmp/evolution.dump

docker compose run --rm -v /opt/stack/n8n-export:/export:ro n8n import:entities --inputDir=/export --truncateTables

rm -rf lidimus.dump evolution.dump n8n-export   # o export do n8n contém as credenciais
```

## 5. Desativar o que depende desta máquina

No n8n da VPS, **antes** de abrir o tráfego, desative os workflows que chamam
`http://host.docker.internal:8099` (o agente do Lidimus Update, que roda no PC):
**Lidimus Update** e **Lidimus Aprovar**. Na VPS eles só falhariam.

## 6. DNS e subida

Na Cloudflare (zona `gvlar.com.br`), troque os registros de `lidimus` e `n8n`
(hoje CNAME do túnel) por **A → 179.198.99.182, proxy desligado (nuvem cinza)**.
Com a nuvem laranja o desafio do Let's Encrypt não chega ao Caddy.

**[VPS]**
```bash
cd /opt/stack && docker compose up -d
docker compose logs -f caddy     # "certificate obtained successfully" para os dois domínios
docker compose ps                # tudo Up/healthy
docker stats --no-stream
```

**[PC]** — desligar a produção antiga (os volumes ficam, servem de rollback):
```powershell
cd C:\Users\Servidor\Documents\git\lidimus\lidimus-saas; docker compose stop
cd C:\Users\Servidor\Documents\git\gvlar\n8n; docker compose stop cloudflared evolution-api
```

Validar: login no app, um upload completo (web → n8n → callback), `/admin/queues`,
uma mensagem de teste pela Evolution.

## Administração por túnel

```powershell
ssh -L 5432:127.0.0.1:5432 -L 8080:127.0.0.1:8080 root@179.198.99.182
```
Com o túnel aberto: migrations do Drizzle com
`DATABASE_URL=postgresql://lidimus:<senha>@localhost:5432/lidimus`, e o manager
da Evolution em `http://localhost:8080/manager`. A porta 5432 local precisa
estar livre (pare o Postgres da produção antiga ou use `-L 15432:...`).

## Rollback

Até apagar os volumes antigos, voltar é: DNS de volta para os CNAMEs do túnel,
e `docker compose start` nos dois composes do PC. O que foi gravado na VPS
depois da virada não volta junto.
