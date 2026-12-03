// Executar na VPS, por SSH, o que o Lidimus Update executava no Docker local.
//
// Desde a migração para a VPS a produção não mora mais nesta máquina. O
// sandbox continua aqui, e as imagens continuam sendo construídas aqui (o
// `nuxt build` não cabe em 1 vCPU / 4 GB) — então o deploy virou: construir
// local, enviar a imagem, e rodar na VPS os mesmos passos de antes.
//
// Três decisões que não são óbvias:
//
// 1. O compose roda NA VPS (`ssh host 'cd /opt/stack && docker compose ...'`),
//    nunca daqui com DOCKER_HOST=ssh://. O cliente do compose lê o arquivo, o
//    `.env` e os bind mounts no lado do CLIENTE: rodando daqui ele procuraria o
//    `.env` de produção (com os segredos) nesta máquina e montaria caminhos do
//    Windows. `docker` puro também vai pelo mesmo caminho, por uniformidade.
//
// 2. O comando vai pelo stdin (`ssh host sh -s`), não pela linha de comando.
//    `executar` roda com `shell: true`, e cada camada de aspas — cmd.exe, ssh,
//    sh remoto — era uma chance de um `{{.State.Health.Status}}` ou um SQL com
//    aspas chegar picotado.
//
// 3. SSH do Windows (C:\Windows\System32\OpenSSH), não o do Git Bash: é o que
//    conversa com o serviço ssh-agent onde a chave está carregada. O do Git
//    Bash não enxerga esse agente e cai em "Permission denied (publickey)".

import { spawn } from 'node:child_process'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createGzip } from 'node:zlib'
import { executar, lerEnvAgenteBruto, valorDoEnv } from './lidimus-update-comum.mjs'

export const SSH = process.env.LIDIMUS_SSH_BIN
  || (process.platform === 'win32' ? 'C:\\Windows\\System32\\OpenSSH\\ssh.exe' : 'ssh')
export const SCP = process.env.LIDIMUS_SCP_BIN
  || (process.platform === 'win32' ? 'C:\\Windows\\System32\\OpenSSH\\scp.exe' : 'scp')

// BatchMode: sem chave no agente, falha na hora em vez de pedir senha — às 5h
// não há ninguém para digitar, e um prompt pendurado seguraria o lock do agente.
const OPCOES_SSH = ['-o', 'BatchMode=yes', '-o', 'ConnectTimeout=15', '-o', 'ServerAliveInterval=15']

// Aspas de shell POSIX: tudo entre aspas simples, e a aspa simples vira '\''.
export function aspas(valor) {
  return `'${String(valor).replace(/'/g, `'\\''`)}'`
}

// Roda um script sh na VPS. Devolve o mesmo formato de `executar`.
export function executarRemoto(host, script, { timeoutMs } = {}) {
  return executar(SSH, [...OPCOES_SSH, host, 'sh', '-s'], { entrada: script, timeoutMs })
}

// `docker <args>` dentro do diretório da stack. `entrada`, se houver, vira o
// stdin do comando por heredoc — é por onde o SQL chega ao `psql -f -`.
export function dockerRemoto(host, dir, args, { entrada, timeoutMs } = {}) {
  const comando = `docker ${args.map(aspas).join(' ')}`
  const script = entrada === undefined
    ? `cd ${aspas(dir)} || exit 97\n${comando}\n`
    : `cd ${aspas(dir)} || exit 97\n${comando} <<'__LIDIMUS_FIM__'\n${entrada}\n__LIDIMUS_FIM__\n`
  return executarRemoto(host, script, { timeoutMs })
}

// GB livres na partição raiz da VPS (onde ficam o Docker e os volumes).
export async function espacoLivreRemotoGb(host) {
  const r = await executarRemoto(host, "df -Pk / | awk 'NR==2 {print $4}'\n", { timeoutMs: 30000 })
  const kb = Number(r.saida)
  return r.ok && Number.isFinite(kb) ? kb / 1024 ** 2 : null
}

// GET numa URL vista DE DENTRO da VPS (o web publica só 127.0.0.1:3000 lá).
//
// O laço de tentativas roda na própria VPS, num ssh só: polling de 60 × 1 s
// com um handshake SSH a cada volta levaria minutos, e o downtime medido no
// relatório viraria o tempo do SSH, não o do container.
export async function buscarRemoto(host, url, { tentativas = 1, esperaMs = 3000, timeoutMs = 10000 } = {}) {
  const espera = Math.max(1, Math.round(esperaMs / 1000))
  const limite = Math.max(1, Math.round(timeoutMs / 1000))
  const script = [
    `i=0`,
    `while [ "$i" -lt ${Number(tentativas)} ]; do`,
    `  i=$((i+1))`,
    `  if corpo=$(curl -fsS --max-time ${limite} ${aspas(url)} 2>/dev/null); then`,
    `    printf 'TENTATIVA=%s\\n' "$i"; printf '%s' "$corpo"; exit 0`,
    `  fi`,
    `  [ "$i" -lt ${Number(tentativas)} ] && sleep ${espera}`,
    `done`,
    `printf 'TENTATIVA=%s\\n' "$i"; exit 1`,
    '',
  ].join('\n')
  const prazo = tentativas * (espera + limite) * 1000 + 30000
  const r = await executarRemoto(host, script, { timeoutMs: prazo })
  const [primeira, ...resto] = (r.saida || '').split('\n')
  const tentativa = Number((primeira.match(/^TENTATIVA=(\d+)/) || [])[1]) || null
  return r.ok
    ? { ok: true, status: 200, corpo: resto.join('\n'), tentativa }
    : { ok: false, status: 0, corpo: '', erro: r.erro || 'sem resposta', tentativa }
}

// Copia um arquivo da VPS para uma pasta local. O `cwd` é a pasta de destino e
// o destino é relativo: "C:\..." com dois-pontos o scp leria como host.
export function copiarDaVps(host, caminhoRemoto, pastaLocal, nomeLocal, { timeoutMs = 10 * 60 * 1000 } = {}) {
  return executar(SCP, ['-q', ...OPCOES_SSH, `${host}:${caminhoRemoto}`, nomeLocal], { cwd: pastaLocal, timeoutMs })
}

// Envia uma imagem do Docker local para a VPS (`docker save | gzip | ssh docker load`).
//
// Stream do Node de ponta a ponta, sem passar por shell: o pipe do PowerShell
// 5.1 converte binário em texto e corrompe o tar (deploy/vps/README.md avisa).
// O gzip nível 1 corta o tamanho pela metade gastando pouca CPU; o `docker
// load` aceita gzip direto.
//
// Idempotente pela TAG: as candidatas são `lidimus-candidato-web:<hash12>`, um
// nome que só existe para uma árvore. Já estando lá, não envia de novo — o
// ensaio das 3h30 envia, e às 5h isto vira uma conferência de segundos.
export async function enviarImagem(host, tag, { timeoutMs = 60 * 60 * 1000 } = {}) {
  const remota = await executarRemoto(host, `docker image inspect -f '{{.Id}}' ${aspas(tag)} 2>/dev/null\n`, { timeoutMs: 30000 })
  if (remota.ok && remota.saida.trim()) return { ok: true, enviada: false, idRemoto: remota.saida.trim() }

  const local = await executar('docker', ['image', 'inspect', '-f', '{{.Id}}', tag], { timeoutMs: 30000 })
  if (!local.ok) return { ok: false, erro: `a imagem ${tag} não existe nesta máquina` }

  const inicio = Date.now()
  const resultado = await new Promise((resolver) => {
    const salvar = spawn('docker', ['save', tag], { windowsHide: true })
    const carregar = spawn(SSH, [...OPCOES_SSH, host, 'docker', 'load'], { windowsHide: true })
    const gzip = createGzip({ level: 1 })
    let erro = ''
    let bytes = 0
    let encerrado = false
    const relogio = setTimeout(() => {
      erro += `expirou após ${Math.round(timeoutMs / 60000)} min`
      salvar.kill('SIGKILL')
      carregar.kill('SIGKILL')
    }, timeoutMs)

    salvar.stderr.on('data', (p) => { erro += p })
    carregar.stderr.on('data', (p) => { erro += p })
    carregar.stdout.on('data', () => {})
    gzip.on('data', (p) => { bytes += p.length })
    // Sem estes handlers, um EPIPE do lado que morreu primeiro derrubaria o
    // processo inteiro em vez de virar relatório.
    for (const fluxo of [salvar.stdout, gzip, carregar.stdin]) fluxo.on('error', (e) => { erro += String(e.message) })
    salvar.stdout.pipe(gzip).pipe(carregar.stdin)

    let codigoSalvar = null
    salvar.on('close', (c) => { codigoSalvar = c })
    carregar.on('close', (c) => {
      if (encerrado) return
      encerrado = true
      clearTimeout(relogio)
      resolver({ ok: c === 0 && codigoSalvar === 0, erro: erro.trim(), megabytes: Math.round(bytes / 1024 ** 2) })
    })
    salvar.on('error', (e) => { erro += String(e.message); carregar.stdin.end() })
    carregar.on('error', (e) => {
      if (encerrado) return
      encerrado = true
      clearTimeout(relogio)
      resolver({ ok: false, erro: String(e.message), megabytes: 0 })
    })
  })
  if (!resultado.ok) return { ok: false, erro: `envio de ${tag} falhou: ${resultado.erro.slice(-400)}` }

  // Código 0 do `docker load` não basta: confere que a tag chegou.
  const depois = await executarRemoto(host, `docker image inspect -f '{{.Id}}' ${aspas(tag)}\n`, { timeoutMs: 30000 })
  if (!depois.ok || !depois.saida.trim()) return { ok: false, erro: `o docker load terminou, mas ${tag} não apareceu na VPS` }

  return {
    ok: true,
    enviada: true,
    idRemoto: depois.saida.trim(),
    megabytes: resultado.megabytes,
    segundos: Math.round((Date.now() - inicio) / 1000),
  }
}

// Linha de comando, para a montagem da VPS e para socorro à mão:
//   node scripts/lidimus-remoto.mjs enviar <imagem:tag> [...]
// O host vem de LIDIMUS_SSH_HOST (.env.agente), padrão lidimus-vps.
if (import.meta.url === pathToFileURL(resolve(process.argv[1] || '')).href) {
  const [comando, ...tags] = process.argv.slice(2)
  if (comando !== 'enviar' || !tags.length) {
    console.error('uso: node scripts/lidimus-remoto.mjs enviar <imagem:tag> [...]')
    process.exit(2)
  }
  const host = valorDoEnv(lerEnvAgenteBruto(), 'LIDIMUS_SSH_HOST') || 'lidimus-vps'
  let falhou = false
  for (const tag of tags) {
    const r = await enviarImagem(host, tag)
    console.log(r.ok
      ? `${tag}: ${r.enviada ? `enviada (${r.megabytes} MB, ${r.segundos}s)` : 'já estava lá'} — ${r.idRemoto}`
      : `${tag}: ${r.erro}`)
    falhou ||= !r.ok
  }
  process.exit(falhou ? 1 : 0)
}
