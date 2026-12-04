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

Comandos marcados **[PC]** rodam no PowerShell desta máquina; **[VPS]** dentro do `ssh lidimus-vps`.

O alias `lidimus-vps` (antes `gvlar-vps`, que continua valendo) está no
`~/.ssh/config` do PC. Use o `ssh` do Windows (`C:\Windows\System32\OpenSSH`),
que conversa com o ssh-agent onde a chave está carregada; o do Git Bash não o
enxerga. Os scripts do `lidimus-saas` já fazem isso.

**Depois da virada, a VPS é a produção e o PC é o sandbox.** O deploy diário
continua sendo `pnpm sandbox:ok` → Lidimus Update das 5h: as imagens são
construídas no PC, enviadas por SSH e promovidas na VPS
(`LIDIMUS_PRODUCAO_DESTINO=vps` no `lidimus-saas/.env.agente`,
docs/25-lidimus-update.md). Este README cobre a montagem inicial e o socorro à mão.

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
ssh lidimus-vps "mkdir -p /opt/stack"
scp -r C:\Users\Servidor\Documents\git\lidimus\deploy\vps\* lidimus-vps:/opt/stack/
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

**[PC]** — não use `docker save | ssh` no PowerShell 5.1: o pipe dele converte
binário em texto e corrompe o tar. O script abaixo faz o stream pelo Node
(`docker save` → gzip → `ssh docker load`) e confere a tag do lado de lá:
```powershell
cd C:\Users\Servidor\Documents\git\lidimus\lidimus-saas
node scripts/lidimus-remoto.mjs enviar lidimus-saas-web:latest lidimus-saas-worker:latest
```
**[VPS]**
```bash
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

Fuso: o container do Postgres roda em `America/Sao_Paulo` (o fuso da Evolution
desde sempre), mas a role `lidimus` fica em **UTC**, como a produção do PC.
O `postgres-init` já faz isso em volume novo. Num volume criado antes de
04/12/2026, rode à mão e reinicie web e worker:
```bash
docker compose exec -T postgres psql -U postgres -c "ALTER ROLE lidimus SET timezone TO 'UTC'"
docker compose exec -T postgres psql -U lidimus -d lidimus -Atc "show timezone"   # UTC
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

scp $env:TEMP\lidimus.dump $env:TEMP\evolution.dump lidimus-vps:/opt/stack/
scp -r $env:TEMP\n8n-export lidimus-vps:/opt/stack/
```

**[VPS]** — importar. Se a VPS ainda tem a cópia do ensaio de 04/12/2026
(banco do Lidimus com a organização "Ensaio VPS", n8n com todos os workflows
desativados e a tabela `_lidimus_ativos_no_pc`), zere antes. A role `lidimus`
guarda o fuso UTC, então ele sobrevive ao DROP:
```bash
cd /opt/stack
docker compose stop web worker n8n
docker compose exec -T postgres psql -U postgres -c "drop database lidimus with (force)" -c "create database lidimus owner lidimus"
docker compose exec -T postgres psql -U postgres -d n8n -c "drop table if exists _lidimus_ativos_no_pc"
```
O n8n não precisa de DROP: o `--truncateTables` abaixo substitui tudo, e o
export do PC traz o `active` de cada workflow como está lá.

As imagens que vão para o ar precisam ser da branch `VPS` (ou da `main` depois
da mescla): as da `main` de antes da virada não conhecem o `CALLBACK_BASE_URL`,
e o n8n devolveria o resultado ao domínio público em vez de `http://web:3000`.
O deploy de ensaio de 04/12/2026 já deixou na VPS a imagem certa como `:latest`.

```bash
docker compose cp lidimus.dump postgres:/tmp/ && docker compose cp evolution.dump postgres:/tmp/
docker compose exec postgres pg_restore -U postgres -d lidimus   --no-owner --role=lidimus   /tmp/lidimus.dump
docker compose exec postgres pg_restore -U postgres -d evolution --no-owner --role=evolution /tmp/evolution.dump

# O import:entities do n8n 2.16 ("under development") tropeça duas vezes (03/12/2026):
# 1. desliga as FKs com session_replication_role, que exige superusuário;
# 2. o export traz workflows_tags.jsonl E workflowtagmapping.jsonl, que gravam
#    na MESMA tabela -> "duplicate key ... pk_workflows_tags". Ele só aceita o
#    entities.zip, então o zip é refeito sem o membro repetido.
# A pasta precisa ser gravável pelo uid 1000: ele descompacta dentro dela.
mkdir -p n8n-import && python3 - <<'PY'
import zipfile
with zipfile.ZipFile('n8n-export/entities.zip') as o, zipfile.ZipFile('n8n-import/entities.zip', 'w', zipfile.ZIP_DEFLATED) as d:
    for i in o.infolist():
        if i.filename != 'workflows_tags.jsonl': d.writestr(i, o.read(i.filename))
PY
chown -R 1000:1000 n8n-import
docker compose exec -T postgres psql -U postgres -c "alter role n8n superuser"
docker compose run --rm --no-deps -v /opt/stack/n8n-import:/export n8n import:entities --inputDir=/export --truncateTables
docker compose exec -T postgres psql -U postgres -c "alter role n8n nosuperuser"
rm -rf n8n-import

rm -rf lidimus.dump evolution.dump n8n-export   # o export do n8n contém as credenciais
```

## 5. Túnel reverso PC → VPS

Os workflows **Lidimus Update** e **Lidimus Aprovar** chamam
`http://host.docker.internal:8099` (o agente do deploy, que roda no PC), e o
sandbox do PC usa este n8n, que devolve o callback em
`http://host.docker.internal:3100`. Na VPS, `host.docker.internal` é o gateway
do Docker (`extra_hosts: host-gateway` no compose; nesta VPS, `172.16.0.1`), e
o túnel do PC abre exatamente essas duas portas nele, invisíveis da internet.

**[VPS]** (feito em 03/12/2026):
`/etc/ssh/sshd_config.d/60-lidimus-tunel.conf` com `GatewayPorts clientspecified`.

**[PC]** — o túnel liga com `LIDIMUS_PRODUCAO_DESTINO=vps` (ou
`LIDIMUS_TUNEL_VPS=1`, para testar antes) no `lidimus-saas/.env.agente`. Sobe
pelo atalho "Lidimus - tunel VPS" em Inicializar e o vigia do agente o religa a
cada 15 min:
```powershell
wscript scripts\tunel-vps-oculto.vbs
node scripts/tunel-vps.mjs --status        # "conectado": true
```
**[VPS]** — conferir de dentro do n8n:
```bash
docker compose exec n8n wget -qO- -S http://host.docker.internal:8099/status 2>&1 | head -1   # 401 = agente vivo
docker compose exec n8n wget -qO- http://host.docker.internal:3100/api/health                 # só com o sandbox de pé
```
Durante o ensaio (com o PC ainda em produção), mantenha **todos** os workflows
da VPS desativados: senão o "Lidimus Update" das 5h e os agendamentos da gvlar
e do DailyTasks disparam duas vezes.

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
ssh -L 5432:127.0.0.1:5432 -L 8080:127.0.0.1:8080 lidimus-vps
```
Com o túnel aberto: migrations do Drizzle com
`DATABASE_URL=postgresql://lidimus:<senha>@localhost:5432/lidimus`, e o manager
da Evolution em `http://localhost:8080/manager`. A porta 5432 local precisa
estar livre (pare o Postgres da produção antiga ou use `-L 15432:...`).

## Rollback

Até apagar os volumes antigos, voltar é: DNS de volta para os CNAMEs do túnel,
`docker compose start` nos dois composes do PC e
`LIDIMUS_PRODUCAO_DESTINO=local` no `lidimus-saas/.env.agente` (o deploy das 5h
volta a mirar o PC). O que foi gravado na VPS depois da virada não volta junto.

## Deploy e backups na VPS

- O deploy troca só **imagens** (`lidimus-saas-{web,worker}:latest`). O compose
  e o `Caddyfile` daqui são sincronizados à mão (`scp` + `docker compose up -d`).
  Todo deploy compara os dois com os de `/opt/stack` e avisa no relatório se
  divergirem.
- O dump de antes de cada deploy fica em `/opt/stack/backups` (os 7 mais
  recentes) e uma cópia vem para `backups/` no PC.
- Troca de domínio: docs/27-troca-de-dominio.md.
