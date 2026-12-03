// Túnel SSH reverso: deixa a VPS enxergar duas portas DESTE PC.
//
//   VPS <gateway>:8099  →  PC 127.0.0.1:8099   agente do Lidimus Update
//   VPS <gateway>:3100  →  PC 127.0.0.1:3100   web do sandbox
//
// Com a produção na VPS, o n8n mora lá e continua sendo quem dispara o deploy
// das 5h (workflow "Lidimus Update") e o aceite pelo WhatsApp ("Lidimus
// Aprovar"), chamando `host.docker.internal:8099`. E o sandbox continua aqui,
// mas usa o mesmo n8n, que precisa devolver o callback em
// `host.docker.internal:3100`. O compose da VPS aponta host.docker.internal
// para o gateway do Docker (o IP da interface docker0), e é nesse endereço — que
// só a VPS e os containers dela alcançam — que o túnel abre as duas portas.
// O gateway NÃO é sempre 172.17.0.1: na VPS da Hostinger é 172.16.0.1 (visto em
// 03/12/2026). Por isso ele é lido da docker0 da VPS a cada conexão, a menos
// que LIDIMUS_TUNEL_ENDERECO o fixe. Nada fica exposto
// na internet, e nenhum workflow precisou mudar.
//
// Exige na VPS `GatewayPorts clientspecified` (sem ele o sshd ignora o
// endereço pedido e abre só no loopback de lá, onde os containers não chegam).
//
// Com o PC desligado o site continua no ar: só o deploy e o sandbox param.
//
// Uso: node scripts/tunel-vps.mjs            (normalmente via tunel-vps-oculto.vbs)
//      node scripts/tunel-vps.mjs --status   (pergunta à instância que está rodando)
//
// Liga com LIDIMUS_PRODUCAO_DESTINO=vps ou LIDIMUS_TUNEL_VPS=1 no .env.agente
// (o segundo serve para testar antes da virada). Fora disso sai sem fazer nada,
// para o vigia poder chamá-lo sempre.

import { spawn } from 'node:child_process'
import { appendFileSync, existsSync, mkdirSync, renameSync, statSync, unlinkSync } from 'node:fs'
import { createServer } from 'node:http'
import { dirname, resolve } from 'node:path'
import { lerEnvAgenteBruto, raizRepo, valorDoEnv } from './lidimus-update-comum.mjs'
import { executarRemoto, SSH } from './lidimus-remoto.mjs'

// Porta local de status. Ela é também a trava de instância única: o vigia roda
// a cada 15 min, e dois túneis disputando o mesmo `-R` fariam o segundo morrer
// em "remote port forwarding failed" e religar em laço.
const PORTA_STATUS = 8098
const CAMINHO_LOG = resolve(raizRepo, 'tmp', 'tunel-vps.log')

const env = lerEnvAgenteBruto()
const config = (chave, padrao) => process.env[chave] || valorDoEnv(env, chave) || padrao

const host = config('LIDIMUS_SSH_HOST', 'lidimus-vps')
const enderecoFixo = config('LIDIMUS_TUNEL_ENDERECO', '')
const portas = config('LIDIMUS_TUNEL_PORTAS', '8099,3100').split(',').map((p) => p.trim()).filter(Boolean)
const ligado = config('LIDIMUS_PRODUCAO_DESTINO', 'local') === 'vps' || ['1', 'true'].includes(config('LIDIMUS_TUNEL_VPS', ''))

if (process.argv.includes('--status')) {
  try {
    const r = await fetch(`http://127.0.0.1:${PORTA_STATUS}/status`, { signal: AbortSignal.timeout(3000) })
    console.log(JSON.stringify(await r.json(), null, 2))
  } catch {
    console.log(ligado ? 'túnel fora do ar (nenhuma instância respondeu)' : 'túnel desligado na configuração')
    process.exitCode = 1
  }
  process.exit()
}

if (!ligado) process.exit(0)

function log(msg) {
  const linha = `[${new Date().toISOString()}] ${msg}\n`
  try {
    mkdirSync(dirname(CAMINHO_LOG), { recursive: true })
    // Uma geração basta, como no log do agente.
    if (existsSync(CAMINHO_LOG) && statSync(CAMINHO_LOG).size > 1024 ** 2) {
      if (existsSync(`${CAMINHO_LOG}.1`)) unlinkSync(`${CAMINHO_LOG}.1`)
      renameSync(CAMINHO_LOG, `${CAMINHO_LOG}.1`)
    }
    appendFileSync(CAMINHO_LOG, linha, 'utf8')
  } catch { /* log não pode derrubar o túnel */ }
  process.stdout.write(linha)
}

const estado = {
  host,
  encaminhamentos: [],
  conectadoDesde: null,
  ultimaQueda: null,
  quedas: 0,
  iniciadoEm: new Date().toISOString(),
}

const servidor = createServer((req, res) => {
  res.setHeader('content-type', 'application/json')
  res.end(JSON.stringify({ ...estado, conectado: Boolean(estado.conectadoDesde) }))
})
servidor.on('error', (e) => {
  if (e.code === 'EADDRINUSE') process.exit(0) // outra instância já cuida do túnel
  log(`servidor de status: ${e.message}`)
})
await new Promise((ok) => servidor.listen(PORTA_STATUS, '127.0.0.1', ok))

// BatchMode: às 3h, depois de um reboot, não há ninguém para digitar a
// passphrase — sem a chave no ssh-agent o ssh tem de falhar, não esperar.
// ExitOnForwardFailure: um `-R` que não abriu (porta presa por uma sessão
// zumbi do lado de lá) derruba o ssh, e o laço tenta de novo, em vez de ficar
// "conectado" sem encaminhar nada.
const argumentos = (endereco) => [
  '-N',
  '-o', 'BatchMode=yes',
  '-o', 'ExitOnForwardFailure=yes',
  '-o', 'ServerAliveInterval=30',
  '-o', 'ServerAliveCountMax=3',
  '-o', 'ConnectTimeout=15',
  ...portas.flatMap((p) => ['-R', `${endereco}:${p}:127.0.0.1:${p}`]),
  host,
]

// O IP da docker0 da VPS, que é o que `host-gateway` resolve nos containers.
async function enderecoDoGateway() {
  if (enderecoFixo) return enderecoFixo
  const r = await executarRemoto(host, "ip -4 -o addr show docker0 | awk '{print $4}' | cut -d/ -f1\n", { timeoutMs: 30000 })
  const ip = (r.saida || '').trim()
  return r.ok && /^\d+\.\d+\.\d+\.\d+$/.test(ip) ? ip : null
}

let espera = 5000
log(`iniciando túnel para ${host} (portas ${portas.join(', ')})`)

for (;;) {
  const inicio = Date.now()
  let erro = ''
  const endereco = await enderecoDoGateway()
  if (!endereco) {
    log('não consegui ler o gateway do Docker na VPS (SSH fora ou docker0 ausente)')
    espera = Math.min(espera * 2, 60000)
    await new Promise((r) => setTimeout(r, espera))
    continue
  }
  estado.encaminhamentos = portas.map((p) => `${endereco}:${p} -> 127.0.0.1:${p}`)
  // Só depois de alguns segundos de pé o túnel conta como conectado: com
  // ExitOnForwardFailure, uma falha de handshake ou de -R mata o ssh antes disso.
  const marcador = setTimeout(() => {
    estado.conectadoDesde = new Date().toISOString()
    log('túnel conectado')
  }, 10000)

  const codigo = await new Promise((fim) => {
    const ssh = spawn(SSH, argumentos(endereco), { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] })
    ssh.stderr.on('data', (p) => { erro = (erro + p).slice(-600) })
    ssh.on('error', (e) => { erro += e.message; fim(-1) })
    ssh.on('close', fim)
  })

  clearTimeout(marcador)
  const durou = Date.now() - inicio
  if (estado.conectadoDesde) {
    estado.quedas++
    estado.ultimaQueda = new Date().toISOString()
  }
  estado.conectadoDesde = null
  log(`ssh saiu (código ${codigo}, ${Math.round(durou / 1000)}s): ${erro.trim().replace(/\s+/g, ' ') || 'sem mensagem'}`)

  // Ficou de pé por um bom tempo: foi queda de rede, religa logo. Morreu na
  // largada: recua até 1 min para não martelar o sshd da VPS.
  espera = durou > 60000 ? 5000 : Math.min(espera * 2, 60000)
  await new Promise((r) => setTimeout(r, espera))
}
