<script setup lang="ts">
// Documentação pública da API v1, para o cliente e para o TI dele.
//
// layout: false como a landing — quem lê isto pode não ter conta, e o cabeçalho
// do app (Painel, Ferramentas, Sair) não faz sentido para visitante. A rota
// também está liberada em middleware/auth.global.ts.
//
// A página serve a uma pergunta acima das outras: "o que exatamente eu recebo?".
// Por isso a seção do resultado é a maior, e todos os campos documentados aqui
// foram extraídos de análises reais — não de exemplo inventado.
definePageMeta({ layout: false })

const url = useRequestURL()
const BASE = `${url.protocol}//${url.host}`

useHead({
  title: 'API do Lidimus — documentação',
  meta: [
    {
      name: 'description',
      content:
        'Envie matrículas para análise — uma ou até dez em lote — e receba o relatório técnico estruturado ' +
        'em JSON. Autenticação, endpoints, formato do resultado e códigos de erro da API v1 do Lidimus.',
    },
    // Documentação de integração não deve competir com a landing na busca.
    { name: 'robots', content: 'noindex, follow' },
  ],
})

const SECOES = [
  { id: 'como-funciona', rotulo: 'Como funciona' },
  { id: 'comecar', rotulo: 'Antes de começar' },
  { id: 'autenticacao', rotulo: '1. Autenticação' },
  { id: 'enviar', rotulo: '2. Enviar a matrícula' },
  { id: 'lote', rotulo: '3. Enviar em lote' },
  { id: 'acompanhar', rotulo: '4. Acompanhar' },
  { id: 'resultado', rotulo: '5. O resultado' },
  { id: 'listar', rotulo: '6. Listar análises' },
  { id: 'erros', rotulo: '7. Erros' },
  { id: 'limites', rotulo: '8. Limites e custo' },
  { id: 'exemplo', rotulo: '9. Exemplo pronto' },
]

const copiado = ref('')

async function copiar(e: MouseEvent, chave: string) {
  const bloco = (e.currentTarget as HTMLElement).closest('.bloco')
  const texto = bloco?.querySelector('pre')?.textContent ?? ''
  try {
    await navigator.clipboard.writeText(texto)
    copiado.value = chave
    setTimeout(() => (copiado.value = ''), 1600)
  } catch {
    // Navegador sem permissão de área de transferência: o código está na tela e
    // pode ser selecionado à mão.
  }
}
</script>

<template>
  <DocsPagina titulo="API do Lidimus" selo="API v1" :secoes="SECOES">
        <p class="doc-lide">
          Envie uma matrícula em PDF e receba de volta o relatório técnico completo em JSON: proprietários,
          ônus, histórico de atos, riscos classificados e fundamentação legal — a mesma análise que
          o painel mostra, em formato que o seu sistema consegue ler.
        </p>

        <!-- ── Como funciona ───────────────────────────────────────────── -->
        <section id="como-funciona">
          <h2>Como funciona</h2>
          <p>
            A análise de uma matrícula leva alguns minutos: o documento passa por leitura óptica,
            análise jurídica e montagem do relatório. Por isso a API é <strong>assíncrona</strong> —
            ela não segura a sua conexão esperando ficar pronto.
          </p>

          <div class="doc-fluxo">
            <div class="doc-passo">
              <span class="doc-passo-num">1</span>
              <p><strong>Você envia o PDF.</strong> A resposta volta na hora com um identificador.</p>
            </div>
            <div class="doc-passo">
              <span class="doc-passo-num">2</span>
              <p><strong>Nós processamos.</strong> Leitura, análise jurídica e relatório.</p>
            </div>
            <div class="doc-passo">
              <span class="doc-passo-num">3</span>
              <p>
                <strong>Você consulta o identificador</strong> de tempos em tempos até o estado
                virar <code>done</code>.
              </p>
            </div>
            <div class="doc-passo">
              <span class="doc-passo-num">4</span>
              <p><strong>O resultado vem nessa consulta</strong>, no campo <code>resultado</code>.</p>
            </div>
          </div>

          <div class="nota">
            <p>
              <strong>Não enviamos aviso quando fica pronto.</strong> Quem pergunta é o seu sistema —
              é você que consulta. Um webhook de saída (nós avisarmos o seu servidor) ainda não
              existe; se isso for importante para a sua integração, fale com o suporte.
            </p>
          </div>

          <div class="aviso">
            <p>
              <strong>A correção de leitura não vale para a API.</strong> No painel, quando um
              trecho do documento sai da leitura óptica com dúvida — tarja por cima da linha, dígito
              ilegível, data impossível —, a análise pode pausar e mostrar o recorte da página para
              uma pessoa conferir antes de seguir. É um <strong>auxílio de leitura opcional</strong>,
              que quem envia pela tela liga e desliga a cada envio. Pela API isso não acontece: não
              há tela nem ninguém do outro lado, e segurar o job por quinze minutos em cada chamada
              transformaria a etapa num travamento da sua integração. <strong>A análise roda sobre a
              leitura como ela saiu do OCR</strong>, sem conferência humana.
            </p>
            <p>
              Não é uma opção desligada por padrão — ela não existe aqui. Mandar
              <code>corretorDeLeitura</code> em <code>params</code> recebe <code>400
              requisicao_invalida</code>, e não um aceite silencioso: melhor uma recusa clara na
              primeira chamada do que uma integração rodando meses na crença de ter ligado uma
              conferência que nunca aconteceu.
            </p>
            <p>
              O efeito prático é sobre documento de leitura difícil: certidão digitalizada torta,
              ficha datilografada, carimbo por cima do texto. Se a conferência importa naquela
              matrícula, envie-a pelo painel, com a caixa marcada. A etapa está descrita em
              <NuxtLink to="/docs/matriculas#correcao">Correção de leitura</NuxtLink>.
            </p>
            <p>
              A <strong>limpeza da tarja</strong> continua valendo na API: o carimbo diagonal da
              certidão eletrônica é retirado do texto antes da análise dos dois lados, porque essa
              parte não pergunta nada a ninguém.
            </p>
          </div>
        </section>

        <!-- ── Antes de começar ────────────────────────────────────────── -->
        <section id="comecar">
          <h2>Antes de começar</h2>
          <ul class="lista">
            <li>
              A API faz parte dos planos <strong>Escritório</strong> e <strong>Enterprise</strong>.
            </li>
            <li>
              A chave é emitida pelo <strong>proprietário da conta</strong>, em
              <a href="/conta/api">Conta → API</a>. Ela aparece uma única vez.
            </li>
            <li>
              A chave é <strong>da empresa</strong>, não de uma pessoa: pode ser compartilhada com a
              sua equipe ou com quem faz a integração.
            </li>
          </ul>

          <div class="aviso">
            <p>
              <strong>Cada análise enviada pela API debita créditos do seu plano</strong>, igual às
              feitas no painel. Quem tiver a chave em mãos consome esse saldo em nome da sua empresa
              — compartilhe apenas com quem você autoriza a isso.
            </p>
          </div>
        </section>

        <!-- ── Autenticação ────────────────────────────────────────────── -->
        <section id="autenticacao">
          <h2>1. Autenticação</h2>
          <p>Todas as chamadas levam a chave no cabeçalho <code>Authorization</code>:</p>

          <div class="bloco">
            <button type="button" class="copiar" @click="copiar($event, 'auth')">
              {{ copiado === 'auth' ? 'Copiado' : 'Copiar' }}
            </button>
            <pre v-pre><code>Authorization: Bearer ldm_live_sua_chave_aqui</code></pre>
          </div>

          <p>
            Só <strong>HTTPS</strong>. Uma chamada em <code>http://</code> é recusada — e, se isso
            acontecer, considere a chave exposta e emita outra.
          </p>
          <p>
            A chave vale <strong>um ano</strong> e pode ser revogada a qualquer momento em Conta →
            API; a revogação vale já na chamada seguinte. Se o plano da sua empresa deixar de
            incluir a API, as chaves param de funcionar mesmo dentro do prazo.
          </p>
          <p class="dica">
            Guarde a chave no cofre de senhas ou numa variável de ambiente. Nunca no código-fonte:
            o prefixo <code>ldm_live_</code> é reconhecido pelos detectores de segredo do GitHub e
            do GitLab, e um commit com a chave será bloqueado ou sinalizado.
          </p>
        </section>

        <!-- ── Enviar ──────────────────────────────────────────────────── -->
        <section id="enviar">
          <h2>2. Enviar a matrícula</h2>
          <p class="rota-titulo"><span class="verbo verbo--post">POST</span> /api/v1/matriculas</p>
          <p>
            Envio em <code>multipart/form-data</code> — o mesmo formato de um formulário com anexo,
            que qualquer linguagem monta sem biblioteca extra.
          </p>

          <table class="tabela">
            <thead>
              <tr><th>Campo</th><th>Obrigatório</th><th>Descrição</th></tr>
            </thead>
            <tbody>
              <tr>
                <td><code>file</code></td>
                <td>sim</td>
                <td>O PDF da matrícula. Até 50 MB.</td>
              </tr>
              <tr>
                <td><code>params</code></td>
                <td>não</td>
                <td>
                  JSON com opções: <code>incluirMemorial</code> (padrão <code>true</code>),
                  <code>incluirCroqui</code> (<code>false</code>) e <code>geocodificar</code>
                  (<code>true</code>). São essas três e nenhuma outra —
                  <code>corretorDeLeitura</code>, que existe no painel, é
                  <strong>recusado com <code>400</code></strong> aqui.
                </td>
              </tr>
            </tbody>
          </table>

          <div class="bloco">
            <button type="button" class="copiar" @click="copiar($event, 'post')">
              {{ copiado === 'post' ? 'Copiado' : 'Copiar' }}
            </button>
            <!-- sem v-pre: este bloco interpola a URL real do ambiente. Vale nos
                 blocos sem JSON, onde não há risco de colidir com a sintaxe. -->
            <pre><code>curl -X POST {{ BASE }}/api/v1/matriculas \
  -H "Authorization: Bearer $LIDIMUS_API_KEY" \
  -F "file=@matricula.pdf" \
  -F 'params={"incluirMemorial":true,"geocodificar":true}'</code></pre>
          </div>

          <p class="resposta-rotulo">Resposta — <code>202 Accepted</code></p>
          <div class="bloco">
            <button type="button" class="copiar" @click="copiar($event, 'post-r')">
              {{ copiado === 'post-r' ? 'Copiado' : 'Copiar' }}
            </button>
            <pre v-pre><code>{
  "id": "2c7e4e0b-61be-4d8d-9087-e24c27bf3c44",
  "status": "queued",
  "paginas": 1,
  "custoCreditos": 91,
  "saldoRestante": 47380
}</code></pre>
          </div>

          <p>
            Guarde o <code>id</code>: é por ele que você busca o resultado. O
            <code>custoCreditos</code> e o <code>saldoRestante</code> aparecem
            <strong>só aqui</strong> — é o único momento em que se sabe exatamente o que foi
            cobrado por esta análise.
          </p>
        </section>

        <!-- ── Lote ────────────────────────────────────────────────────── -->
        <section id="lote">
          <h2>3. Enviar em lote</h2>
          <p class="rota-titulo"><span class="verbo verbo--post">POST</span> /api/v1/matriculas/lote</p>
          <p>
            Até <strong>10 matrículas</strong> numa requisição. Repita o campo <code>file</code>
            uma vez por PDF; <code>params</code> é único e vale para todos.
          </p>

          <div class="nota">
            <p>
              <strong>Isto não existe para poupar requisições.</strong> Um laço sobre o endpoint
              anterior já funciona e cabe folgado no teto de 120 por hora. O que o lote dá é
              <strong>garantia de cobrança</strong>: os arquivos são validados e debitados numa
              transação só. Ou todas as análises entram, ou nenhuma entra e nada é cobrado.
            </p>
            <p>
              No laço, quem fica sem saldo no sétimo PDF termina com seis análises pagas, uma
              recusada e três nunca enviadas — e precisa descobrir sozinho onde parou para
              reconciliar. Aqui a recusa chega antes de qualquer débito.
            </p>
          </div>

          <div class="bloco">
            <button type="button" class="copiar" @click="copiar($event, 'lote')">
              {{ copiado === 'lote' ? 'Copiado' : 'Copiar' }}
            </button>
            <pre><code>curl -X POST {{ BASE }}/api/v1/matriculas/lote \
  -H "Authorization: Bearer $LIDIMUS_API_KEY" \
  -F "file=@matricula-1.pdf" \
  -F "file=@matricula-2.pdf" \
  -F "file=@matricula-3.pdf" \
  -F 'params={"incluirMemorial":true}'</code></pre>
          </div>

          <p class="resposta-rotulo">Resposta — <code>202 Accepted</code></p>
          <div class="bloco">
            <button type="button" class="copiar" @click="copiar($event, 'lote-r')">
              {{ copiado === 'lote-r' ? 'Copiado' : 'Copiar' }}
            </button>
            <pre v-pre><code>{
  "loteId": "2229b828-3fb6-42eb-978c-e0155f80b165",
  "itens": [
    { "id": "3b47e5b7-...", "status": "queued", "arquivo": "matricula-1.pdf", "paginas": 1, "custoCreditos": 91 },
    { "id": "295e3ede-...", "status": "queued", "arquivo": "matricula-2.pdf", "paginas": 4, "custoCreditos": 115 },
    { "id": "7fa76816-...", "status": "queued", "arquivo": "matricula-3.pdf", "paginas": 2, "custoCreditos": 99 }
  ],
  "custoTotal": 305,
  "saldoRestante": 46885
}</code></pre>
          </div>

          <p>
            Cada item vira uma análise independente. Acompanhe pelo <code>id</code>, como no envio
            unitário, ou o lote inteiro numa chamada com
            <code>GET /api/v1/matriculas?lote={loteId}</code>.
          </p>

          <div class="aviso">
            <p>
              <strong>Depois do 202, o lote deixa de ser atômico.</strong> Uma análise que falhar
              tem só o próprio crédito estornado, sem afetar as outras. A garantia é da admissão —
              nunca conte com “o lote inteiro voltou” depois que ele entrou.
            </p>
          </div>

          <h3>O que recusa o lote inteiro</h3>
          <table class="tabela">
            <thead><tr><th>HTTP</th><th><code>codigo</code></th><th>Quando</th></tr></thead>
            <tbody>
              <tr>
                <td>400</td><td><code>requisicao_invalida</code></td>
                <td>Mais de 10 arquivos, ou <code>params</code> malformado.</td>
              </tr>
              <tr>
                <td>415</td><td><code>arquivo_invalido</code></td>
                <td>
                  Um ou mais arquivos não são PDF, ou passam de 50 MB. <strong>A mensagem lista
                  quais e por quê</strong> — você corrige todos de uma vez, em vez de um por
                  tentativa.
                </td>
              </tr>
              <tr>
                <td>402</td><td><code>creditos_insuficientes</code></td>
                <td>O total do lote passa do saldo. Nenhuma análise criada.</td>
              </tr>
              <tr>
                <td>403</td><td><code>sem_acesso_a_ferramenta</code></td>
                <td>Sem plano, ou lote maior que o número de análises avulsas disponíveis.</td>
              </tr>
              <tr>
                <td>413</td><td><code>arquivo_grande_demais</code></td>
                <td>O lote somado passa de 120 MB.</td>
              </tr>
              <tr>
                <td>429</td><td><code>limite_de_uso</code></td>
                <td>
                  O lote não cabe no que resta do teto por hora. <strong>Nenhuma vaga é
                  consumida</strong>, e a mensagem diz quantas restam.
                </td>
              </tr>
            </tbody>
          </table>

          <p>
            Um lote consome tantas vagas do teto por hora quanto tem arquivos: dez matrículas
            custam dez vagas, não uma.
          </p>
        </section>

        <!-- ── Acompanhar ──────────────────────────────────────────────── -->
        <section id="acompanhar">
          <h2>4. Acompanhar a análise</h2>
          <p class="rota-titulo"><span class="verbo">GET</span> /api/v1/matriculas/{id}</p>

          <div class="bloco">
            <button type="button" class="copiar" @click="copiar($event, 'get')">
              {{ copiado === 'get' ? 'Copiado' : 'Copiar' }}
            </button>
            <pre><code>curl {{ BASE }}/api/v1/matriculas/$ID \
  -H "Authorization: Bearer $LIDIMUS_API_KEY"</code></pre>
          </div>

          <p>O campo <code>status</code> diz em que pé está:</p>

          <table class="tabela">
            <thead>
              <tr><th>status</th><th>O que significa</th></tr>
            </thead>
            <tbody>
              <tr>
                <td><code class="est est--espera">queued</code></td>
                <td>Na fila, ainda não começou.</td>
              </tr>
              <tr>
                <td><code class="est est--espera">processing</code></td>
                <td>
                  Em andamento. O campo <code>etapa</code> mostra onde:
                  <code>ocr</code> (leitura), <code>revisao</code> (correção de leitura, só em
                  análise criada no painel), <code>juridico</code> (análise) ou
                  <code>doc</code> (montagem do relatório).
                </td>
              </tr>
              <tr>
                <td><code class="est est--ok">done</code></td>
                <td>Pronto. O campo <code>resultado</code> vem preenchido.</td>
              </tr>
              <tr>
                <td><code class="est est--erro">error</code></td>
                <td>
                  Falhou. O motivo vem em <code>erro</code> — e
                  <strong>os créditos são devolvidos automaticamente</strong>.
                </td>
              </tr>
            </tbody>
          </table>

          <div class="nota">
            <p>
              <strong>De quanto em quanto tempo consultar?</strong> A cada 10 a 30 segundos. A
              maioria das matrículas fica pronta em poucos minutos; documentos longos demoram mais.
              Consultar a cada segundo não acelera nada e consome o seu limite de chamadas.
            </p>
          </div>

          <p class="resposta-rotulo">Enquanto processa</p>
          <div class="bloco">
            <button type="button" class="copiar" @click="copiar($event, 'proc')">
              {{ copiado === 'proc' ? 'Copiado' : 'Copiar' }}
            </button>
            <pre v-pre><code>{
  "id": "2c7e4e0b-...",
  "status": "processing",
  "etapa": "juridico",
  "arquivo": "matricula.pdf",
  "paginas": 8,
  "lote": null,
  "criadoEm": "2026-07-30T00:12:51.291Z",
  "concluidoEm": null,
  "erro": null,
  "resultado": null
}</code></pre>
          </div>

          <div class="nota">
            <p>
              <strong><code>etapa: "revisao"</code> quer dizer que alguém precisa olhar a tela.</strong>
              Análise sua enviada pela API nunca chega a esse estado; mas uma análise
              <strong>criada no painel</strong> por quem pediu a conferência — é uma caixa de
              seleção no envio, e quem a desmarca também não passa por aqui — e consultada pela sua
              integração pode estar parada esperando alguém. Para você ela é
              <code>processing</code>, e é mesmo — ou a pessoa responde, ou o prazo de cerca de 15
              minutos corre e a análise segue sozinha. Não há nada a fazer do lado da integração
              além de continuar consultando.
            </p>
          </div>

          <p>
            <code>lote</code> traz o identificador do envio quando a análise veio de um lote, e
            <code>null</code> quando veio do envio unitário — serve para reagrupar o lote a partir
            de uma análise avulsa.
          </p>
        </section>

        <!-- ── O RESULTADO ─────────────────────────────────────────────── -->
        <section id="resultado">
          <h2>5. O resultado</h2>
          <p class="doc-lide-secao">
            Esta é a parte que importa: o que exatamente chega até você, e onde cada informação
            está.
          </p>

          <h3>Onde o resultado chega</h3>
          <p>
            No campo <code>resultado</code> da consulta do item 3, e só quando
            <code>status</code> for <code>done</code>. Antes disso ele é <code>null</code>. Não há
            outro lugar, outro endpoint ou outro download: o relatório inteiro está nessa resposta.
          </p>

          <h3>O mapa da estrutura</h3>
          <p>
            Por fora, um resumo de leitura rápida. Por dentro de <code>documento</code>, o relatório
            completo:
          </p>

          <div class="bloco">
            <pre v-pre><code>resultado
├── numero_matricula      "328135"
├── cartorio              "11º Cartório de Registro de Imóveis de São Paulo"
├── endereco              descrição do imóvel como consta na matrícula
├── data_certidao         "20/04/2004"
├── certidao_situacao     atualizada | desatualizada | nao_identificada
├── classificacao_risco   critico | alto | medio | baixo | indeterminado | nao_aplicavel
├── matricula_incompleta  true quando faltam páginas ou atos no documento
├── parecer_emitido       false quando a matrícula está incompleta
├── integridade           páginas lidas × declaradas, atos ausentes
├── resumo_juridico       parecer geral + contadores
└── documento
    ├── cabecalho         identificação da matrícula e da certidão
    ├── integridade       o mesmo diagnóstico, junto do documento
    ├── imovel            área, endereço, coordenadas, confrontantes
    ├── proprietarios     quem é o dono, com documento e ato de aquisição
    ├── onus              ônus ATIVOS (o que ainda pesa sobre o imóvel)
    ├── historico_atos    todos os atos, inclusive os já cancelados
    ├── analise_juridica  riscos, conclusão, fundamentação legal
    ├── parecer           texto corrido da conclusão técnica
    ├── croqui            desenho do perímetro (quando solicitado)
    └── metadados         páginas lidas, avisos de validação</code></pre>
          </div>

          <h3>Resumo de leitura rápida</h3>
          <p>
            Os campos do primeiro nível respondem “devo me preocupar com este imóvel?” sem entrar no
            relatório.
          </p>

          <table class="tabela">
            <thead>
              <tr><th>Campo</th><th>Tipo</th><th>Descrição</th></tr>
            </thead>
            <tbody>
              <tr><td><code>numero_matricula</code></td><td>texto</td><td>Número da matrícula, só dígitos.</td></tr>
              <tr><td><code>cartorio</code></td><td>texto</td><td>Nome completo do cartório.</td></tr>
              <tr><td><code>endereco</code></td><td>texto</td><td>Descrição do imóvel como está na matrícula.</td></tr>
              <tr><td><code>data_certidao</code></td><td>texto</td><td>Data de emissão, em <code>dd/mm/aaaa</code>.</td></tr>
              <tr>
                <td><code>certidao_situacao</code></td>
                <td>texto</td>
                <td>
                  <code>atualizada</code>, <code>desatualizada</code> ou
                  <code>nao_identificada</code>. Certidão de registro de imóveis tem validade curta
                  — vale checar antes de usar o relatório em uma transação.
                </td>
              </tr>
              <tr>
                <td><code>classificacao_risco</code></td>
                <td>texto</td>
                <td>
                  <code>critico</code>, <code>alto</code>, <code>medio</code>, <code>baixo</code>,
                  <code>indeterminado</code> ou <code>nao_aplicavel</code>. É o campo em que a
                  maioria das integrações ramifica.
                </td>
              </tr>
              <tr>
                <td><code>matricula_incompleta</code></td>
                <td>booleano</td>
                <td>
                  <code>true</code> quando o documento enviado tem menos páginas do que a própria
                  certidão declara no rodapé, quando há salto na numeração dos atos, ou quando um
                  ato é citado sem estar transcrito. Nesse caso não há conclusão técnica.
                </td>
              </tr>
              <tr>
                <td><code>parecer_emitido</code></td>
                <td>booleano</td>
                <td>
                  <code>false</code> em matrícula incompleta. Os campos de análise vêm vazios de
                  propósito e <code>classificacao_risco</code> é <code>nao_aplicavel</code>.
                </td>
              </tr>
              <tr>
                <td><code>integridade</code></td>
                <td>objeto</td>
                <td>
                  <code>completo</code>, <code>paginas_lidas</code>,
                  <code>paginas_declaradas</code>, <code>atos_faltantes</code>,
                  <code>atos_apenas_citados</code>, <code>motivos</code> (lista de frases prontas) e
                  <code>certidao_posterior_a</code>.
                </td>
              </tr>
              <tr>
                <td><code>resumo_juridico</code></td>
                <td>objeto</td>
                <td>
                  <code>parecer_geral</code> (texto), <code>total_riscos</code>,
                  <code>total_onus_ativos</code> e <code>classificacao_risco</code>.
                </td>
              </tr>
            </tbody>
          </table>

          <div class="nota">
            <p>
              <strong>Ramifique em <code>matricula_incompleta</code> antes de ler o risco.</strong>
              Uma certidão que chegou pela metade não sustenta conclusão: não dá para afirmar quem é o
              dono sem ter lido o título aquisitivo, nem dizer que o imóvel está livre quando os
              gravames podem estar nas páginas ausentes. Nesse caso a API devolve os dados
              organizados — imóvel, atos legíveis, ônus visíveis — e nada de conclusão. A correção
              não é reprocessar o arquivo: é pedir ao cartório a certidão de inteiro teor.
            </p>
          </div>

          <div class="nota">
            <p>
              <code>indeterminado</code> não quer dizer “sem risco”. Quer dizer que o documento não
              permitiu concluir — imagem parcial, ficha só do anverso, PDF sem fé pública. Trate-o
              como “precisa de certidão melhor”, nunca como “liberado”.
              <code>nao_aplicavel</code> é diferente: é a resposta quando nem se tentou classificar,
              porque o documento estava incompleto.
            </p>
          </div>

          <h3>documento.imovel</h3>
          <table class="tabela">
            <thead><tr><th>Campo</th><th>Descrição</th></tr></thead>
            <tbody>
              <tr><td><code>area_total_m2</code></td><td>Área total, em texto com vírgula decimal: <code>"15712,00"</code>.</td></tr>
              <tr><td><code>area_construida_m2</code></td><td>Área construída, ou <code>null</code> em terreno.</td></tr>
              <tr><td><code>area_total_display</code></td><td>O mesmo já formatado para exibir, com ponto no milhar e vírgula no decimal: <code>"15.712,00 m²"</code>. Área em hectare sai <code>"110,8605 ha"</code>.</td></tr>
              <tr><td><code>endereco_curto</code></td><td>Endereço normalizado: <code>"Avenida Robert Kennedy, 2447, Capela do Socorro, São Paulo - SP"</code>.</td></tr>
              <tr><td><code>lat</code> / <code>lng</code></td><td>Coordenadas, quando <code>geocodificar</code> está ligado. <code>null</code> se o endereço não foi localizado.</td></tr>
              <tr><td><code>confrontantes</code></td><td>Objeto com <code>norte</code>, <code>sul</code>, <code>leste</code> e <code>oeste</code>; cada um texto ou <code>null</code>. Só vem preenchido quando a matrícula <strong>escreve o rumo cardeal</strong>.</td></tr>
              <tr><td><code>confrontantes_descricao</code></td><td>Lista de <code>{ lado, confrontante }</code> com a divisa como o documento a descreve: <code>"de um lado"</code>, <code>"nos fundos"</code>, <code>"à frente"</code>.</td></tr>
              <tr><td><code>tem_onus</code></td><td>Booleano — atalho para “há ônus ativo?”.</td></tr>
              <tr><td><code>testada</code></td><td>Medida da frente do terreno, quando consta.</td></tr>
            </tbody>
          </table>
          <p class="dica">
            A maioria das matrículas antigas não diz para que lado o lote está virado: diz “de um
            lado”, “de outro”, “nos fundos”. Nesses casos os quatro campos cardeais são
            <code>null</code> e a divisa aparece em <code>confrontantes_descricao</code>. A API não
            traduz lado para ponto cardeal — confrontação cardeal inferida alimenta retificação e
            georreferenciamento errados.
          </p>
          <p class="dica">
            As áreas vêm como <strong>texto</strong>, no formato brasileiro
            (<code>"15712,00"</code>), preservando exatamente o que está escrito na matrícula. Para
            calcular, troque a vírgula por ponto antes de converter.
          </p>

          <h3>documento.proprietarios</h3>
          <p>
            <code>total</code>, <code>origem</code> e <code>lista</code>. Cada item da lista traz:
          </p>
          <div class="bloco">
            <pre v-pre><code>{
  "ordem": 1,
  "nome": "CENTRO ASSOCIATIVO DOS FUNCIONÁRIOS ESTADUAIS – C.A.F.E.",
  "documento_tipo": "CNPJ",
  "documento_numero": "62.577.036/0001-90",
  "percentual": "100%",
  "estado_civil": null,
  "regime_bens": null,
  "natureza": null,
  "ato_aquisitivo": "Av.1/328.135 (unificação – abertura da matrícula em 20/04/2004)",
  "data_aquisicao": "20/04/2004",
  "endereco_domicilio": "Avenida Robert Kennedy, 2447, São Paulo/SP",
  "observacao": "Denominação anterior: CENTRO ASSOCIATIVO FAZENDA ESTADUAL"
}</code></pre>
          </div>
          <p>
            Há também <code>promissarios</code> (compromissários compradores) na mesma forma, em
            <code>proprietarios.promissarios.lista</code>.
          </p>

          <h3>documento.onus e documento.historico_atos</h3>
          <p>
            A diferença entre os dois é o que separa uma consulta útil de uma perigosa:
          </p>
          <ul class="lista">
            <li>
              <code>onus.ativos</code> — <strong>o que ainda pesa</strong> sobre o imóvel agora.
              É aqui que se olha para decidir sobre uma transação.
            </li>
            <li>
              <code>historico_atos.lista</code> — <strong>tudo que já aconteceu</strong>, inclusive
              hipotecas e penhoras já canceladas. Serve para entender a história, não para julgar a
              situação atual.
            </li>
          </ul>

          <div class="bloco">
            <pre v-pre><code>{
  "sequencia": "AV-2",
  "tipo": "AV",
  "tipo_ato": "transporte_onus_arresto",
  "tipo_label": "Transporte de Arresto",
  "data": "15/02/2012",
  "data_titulo": "03/02/2003",
  "data_prenotacao": null,
  "valor": "369.943,67",
  "moeda": "R$",
  "valor_display": "R$ 369.943,67",
  "partes": "NOME DAS PARTES; OUTRO NOME",
  "status": "ativo",
  "cancelado_por": null,
  "texto_resumo": "Av-2. Prenotação n. 4.607, em 15/02/2012. TRANSPORTE DE ÔNUS ARRESTO..."
}</code></pre>
          </div>

          <table class="tabela">
            <thead><tr><th>Campo</th><th>Descrição</th></tr></thead>
            <tbody>
              <tr><td><code>sequencia</code></td><td>Identificação do ato na matrícula: <code>"AV-2"</code>, <code>"R-5"</code>.</td></tr>
              <tr><td><code>tipo</code></td><td><code>AV</code> (averbação) ou <code>R</code> (registro).</td></tr>
              <tr><td><code>tipo_ato</code></td><td>Código do tipo, estável para comparar em código.</td></tr>
              <tr><td><code>tipo_label</code></td><td>O mesmo em português, para exibir.</td></tr>
              <tr><td><code>status</code></td><td><code>ativo</code> ou <code>cancelado</code>.</td></tr>
              <tr><td><code>cancelado_por</code></td><td>Qual ato o cancelou, quando cancelado: <code>"AV-35"</code>.</td></tr>
              <tr><td><code>data</code></td><td>Data do <strong>ato registral</strong> — a averbação ou o registro em si.</td></tr>
              <tr><td><code>data_titulo</code></td><td>Data do documento que originou o ato (escritura, carta de adjudicação, certidão do juízo), quando distinta. Pode ser <code>null</code>.</td></tr>
              <tr><td><code>data_prenotacao</code></td><td>Data do protocolo, quando distinta da data do ato. Pode ser <code>null</code>.</td></tr>
              <tr><td><code>valor</code></td><td>Numeral como está escrito no documento. Pode ser <code>null</code>.</td></tr>
              <tr><td><code>moeda</code></td><td>Símbolo como está escrito: <code>"R$"</code>, <code>"Cr$"</code>, <code>"CR$"</code>, <code>"NCz$"</code>, <code>"Cz$"</code>, <code>"US$"</code>.</td></tr>
              <tr><td><code>valor_display</code></td><td>Moeda e numeral juntos, prontos para exibir: <code>"Cr$ 12.000.000"</code>.</td></tr>
            </tbody>
          </table>
          <p class="dica">
            <strong>Valores não são convertidos.</strong> Matrícula de 1966 traz cruzeiro; a API
            devolve <code>"Cr$ 12.000.000"</code>, e não um equivalente em real. Converter moeda
            extinta sem data-base e índice declarados produz um número que não existe em documento
            nenhum, e o leitor não tem como perceber. Se o documento não escreveu centavos, o campo
            também não os traz — não presuma o formato <code>",00"</code> ao fazer o parse. Sempre
            leia <code>moeda</code> junto com <code>valor</code>; assumir real é o erro clássico.
          </p>

          <h3>documento.analise_juridica</h3>
          <p>
            O relatório técnico propriamente dito. Fica em <code>analise_juridica.completa</code>, e os campos
            abaixo são os que mais interessam a uma integração.
          </p>

          <h4><code>completa.riscos</code> — lista</h4>
          <p>O item mais acionável de todo o retorno.</p>
          <div class="bloco">
            <pre v-pre><code>{
  "tipo": "documento_sem_fe_publica",
  "severidade": "alta",
  "impacto": "A análise baseia-se em imagem sem força probante de certidão...",
  "evidencia": "Rodapé: 'ESTE DOCUMENTO NÃO VALE COMO CERTIDÃO'",
  "recomendacao": "Solicitar certidão de inteiro teor atualizada ao 11º CRI..."
}</code></pre>
          </div>
          <p>
            <code>severidade</code> assume <code>critica</code>, <code>alta</code>,
            <code>media</code> ou <code>baixa</code>. Cada risco traz a
            <strong>evidência</strong> que o sustenta — o trecho da matrícula que o originou — e uma
            <strong>recomendação</strong> do que fazer.
          </p>

          <h4><code>completa.resumo_executivo</code></h4>
          <p>
            Três campos: <code>conclusao</code> (a conclusão técnica em um parágrafo),
            <code>recomendacao</code> (o que fazer antes de transacionar) e
            <code>classificacao_risco</code>.
          </p>

          <h4><code>completa.estado_atual</code></h4>
          <p>
            A fotografia de agora: <code>propriedade</code> (quem é o dono, em texto),
            <code>onus_ativos</code>, <code>restricoes_ativas</code>,
            <code>direitos_reais_ativos</code>, <code>cadeia_dominial_status</code>
            (<code>completa</code> ou <code>incompleta</code>) e uma <code>observacao</code> sobre
            os limites da leitura.
          </p>

          <h4><code>completa.fundamentacao_legal</code> — lista</h4>
          <p>
            A base legal de cada conclusão: <code>fonte</code> (<code>"Lei n. 6.015/1973"</code>),
            <code>referencia</code> (<code>"art. 234 e seguintes"</code>),
            <code>aplicacao</code> (por que se aplica a este caso) e <code>trecho</code>.
          </p>

          <h4><code>completa.classes_juridicas</code> — lista</h4>
          <p>
            Classificação de cada ato encontrado: <code>tipo</code>, <code>classe</code>
            (<code>REGISTRO</code>, <code>AVERBACAO</code>), <code>confianca</code> e a
            <code>evidencia</code> textual.
          </p>

          <h4><code>completa.regras_deterministicas</code> — lista</h4>
          <p>
            Verificações objetivas, feitas por regra e não por interpretação — por exemplo, se uma
            hipoteca segue ativa depois de um cancelamento. Cada item traz <code>regra</code>,
            <code>condicao</code>, <code>evidencia</code> e <code>resultado</code> (booleano).
            Útil quando a integração precisa justificar uma decisão automática.
          </p>

          <h3>documento.metadados e documento.croqui</h3>
          <p>
            <code>metadados</code> traz <code>total_paginas</code>, <code>data_extracao</code> e
            <code>validacao</code> com <code>erros</code> e <code>avisos</code> — leia os avisos: é
            onde aparece “só o anverso da ficha foi lido”, que muda como interpretar o resto.
          </p>
          <p>
            <code>croqui</code> traz <code>disponivel</code> (booleano), <code>svg</code>,
            <code>data_uri</code> e <code>precisao</code>. Só vem preenchido quando você envia
            <code>incluirCroqui: true</code> e a matrícula descreve o perímetro.
          </p>

          <h3>Os campos terminados em <code>_html</code></h3>
          <div class="aviso">
            <p>
              Espalhados pelo retorno há campos como <code>parecer.html</code>,
              <code>riscos_html</code> e <code>proprietarios.html</code>. Eles são
              <strong>o HTML pronto que o nosso painel usa para desenhar a tela</strong>, com estilos
              embutidos. Servem se você quiser embutir o relatório rapidamente em uma página.
            </p>
            <p>
              <strong>Não construa a sua integração em cima deles.</strong> São apresentação: a
              marcação muda quando mudamos o layout do painel, sem aviso. Para lógica, dados e
              armazenamento, use sempre os campos estruturados descritos acima.
            </p>
          </div>

          <h3>Exemplo — resposta concluída</h3>
          <div class="bloco">
            <button type="button" class="copiar" @click="copiar($event, 'done')">
              {{ copiado === 'done' ? 'Copiado' : 'Copiar' }}
            </button>
            <pre v-pre><code>{
  "id": "2c7e4e0b-61be-4d8d-9087-e24c27bf3c44",
  "status": "done",
  "etapa": "doc",
  "arquivo": "matricula.pdf",
  "paginas": 1,
  "criadoEm": "2026-07-30T00:12:51.291Z",
  "concluidoEm": "2026-07-30T00:15:37.356Z",
  "erro": null,
  "resultado": {
    "numero_matricula": "328135",
    "cartorio": "11º Cartório de Registro de Imóveis de São Paulo",
    "endereco": "Terreno situado na Avenida Robert Kennedy...",
    "data_certidao": "20/04/2004",
    "certidao_situacao": "desatualizada",
    "classificacao_risco": "indeterminado",
    "resumo_juridico": {
      "parecer_geral": "Matrícula 328.135 do 11º CRI de São Paulo, aberta em...",
      "total_riscos": 5,
      "total_onus_ativos": 0,
      "classificacao_risco": "indeterminado"
    },
    "documento": {
      "imovel": {
        "area_total_m2": "15712,00",
        "endereco_curto": "Avenida Robert Kennedy, 2447, São Paulo - SP",
        "lat": -23.7133041,
        "lng": -46.5735504,
        "tem_onus": false
      },
      "proprietarios": { "total": 1, "lista": [ "..." ] },
      "onus": { "total": 0, "ativos": [] },
      "historico_atos": { "total": 0, "lista": [] },
      "analise_juridica": {
        "completa": {
          "riscos": [ "..." ],
          "resumo_executivo": { "conclusao": "...", "recomendacao": "..." },
          "estado_atual": { "cadeia_dominial_status": "incompleta" },
          "fundamentacao_legal": [ "..." ]
        }
      },
      "metadados": { "total_paginas": 1, "validacao": { "erros": [], "avisos": [ "..." ] } }
    }
  }
}</code></pre>
          </div>
        </section>

        <!-- ── Listar ──────────────────────────────────────────────────── -->
        <section id="listar">
          <h2>6. Listar análises</h2>
          <p class="rota-titulo"><span class="verbo">GET</span> /api/v1/matriculas</p>
          <p>
            As análises da sua empresa, da mais recente para a mais antiga. Aceita
            <code>limite</code> (1 a 100, padrão 20), <code>status</code>, <code>cursor</code> e
            <code>lote</code>.
          </p>
          <p>
            A listagem <strong>não traz o campo <code>resultado</code></strong> — o relatório completo
            de vinte matrículas seria uma resposta enorme. Para o conteúdo, peça a análise pelo id.
          </p>

          <div class="bloco">
            <button type="button" class="copiar" @click="copiar($event, 'lista')">
              {{ copiado === 'lista' ? 'Copiado' : 'Copiar' }}
            </button>
            <pre v-pre><code>{
  "itens": [
    { "id": "2c7e4e0b-...", "status": "done", "arquivo": "matricula.pdf", "paginas": 1, "lote": null }
  ],
  "proximoCursor": "MjAyNi0wNy0zMFQwMDoxMjo1MS4yOTFa"
}</code></pre>
          </div>

          <p>
            <code>lote={loteId}</code> restringe a listagem a um envio em lote — é assim que se
            acompanha um lote inteiro com uma chamada, em vez de uma por análise:
          </p>
          <div class="bloco">
            <button type="button" class="copiar" @click="copiar($event, 'lista-lote')">
              {{ copiado === 'lista-lote' ? 'Copiado' : 'Copiar' }}
            </button>
            <pre><code>curl "{{ BASE }}/api/v1/matriculas?lote=$LOTE&amp;limite=100" \
  -H "Authorization: Bearer $LIDIMUS_API_KEY"</code></pre>
          </div>
          <p>
            Para a próxima página, repita a chamada passando <code>cursor</code> com o valor de
            <code>proximoCursor</code>. Quando ele vier <code>null</code>, acabou. O cursor é opaco:
            devolva-o como veio, sem interpretar.
          </p>
        </section>

        <!-- ── Erros ───────────────────────────────────────────────────── -->
        <section id="erros">
          <h2>7. Erros</h2>
          <p>
            Todo erro chega no mesmo formato. Programe olhando o <code>codigo</code> — ele é
            estável; a <code>mensagem</code> é para a pessoa que lê o log e pode mudar.
          </p>

          <div class="bloco">
            <pre v-pre><code>{
  "erro": {
    "codigo": "creditos_insuficientes",
    "mensagem": "Créditos insuficientes. Saldo: 40, necessário: 91 (1 página)."
  }
}</code></pre>
          </div>

          <table class="tabela">
            <thead><tr><th>HTTP</th><th>codigo</th><th>O que fazer</th></tr></thead>
            <tbody>
              <tr>
                <td>401</td><td><code>credencial_invalida</code></td>
                <td>Chave ausente, errada, revogada ou vencida. Confira em Conta → API.</td>
              </tr>
              <tr>
                <td>402</td><td><code>creditos_insuficientes</code></td>
                <td>Saldo insuficiente. Nada foi criado e nada foi cobrado.</td>
              </tr>
              <tr>
                <td>403</td><td><code>plano_sem_api</code></td>
                <td>O plano da empresa não inclui a API.</td>
              </tr>
              <tr>
                <td>403</td><td><code>chave_orfa</code></td>
                <td>Quem emitiu a chave saiu da empresa. O proprietário emite outra.</td>
              </tr>
              <tr>
                <td>404</td><td><code>nao_encontrado</code></td>
                <td>Id inexistente ou de outra empresa.</td>
              </tr>
              <tr>
                <td>400</td><td><code>arquivo_invalido</code></td>
                <td>O campo <code>file</code> falta.</td>
              </tr>
              <tr>
                <td>415</td><td><code>arquivo_invalido</code></td>
                <td>
                  O arquivo enviado não é um PDF. Conferimos a assinatura do arquivo, não o
                  <code>Content-Type</code> que você declara — renomear um <code>.doc</code> para
                  <code>.pdf</code> não passa.
                </td>
              </tr>
              <tr>
                <td>413</td><td><code>arquivo_grande_demais</code></td>
                <td>Acima de 50 MB por arquivo, ou 120 MB no lote inteiro.</td>
              </tr>
              <tr>
                <td>429</td><td><code>limite_de_uso</code></td>
                <td>
                  Limite por hora atingido. Espere e repita. Um lote recusado por aqui
                  <strong>não consome</strong> as vagas que não chegou a usar.
                </td>
              </tr>
              <tr>
                <td>5xx</td><td><code>erro_interno</code></td>
                <td>Falha nossa. Repita em alguns minutos; se persistir, fale com o suporte.</td>
              </tr>
            </tbody>
          </table>

          <div class="nota">
            <p>
              <strong>Análise que falha não é cobrada.</strong> Quando o
              <code>status</code> vira <code>error</code>, os créditos voltam para o saldo
              automaticamente — você não precisa pedir estorno.
            </p>
          </div>
        </section>

        <!-- ── Limites ─────────────────────────────────────────────────── -->
        <section id="limites">
          <h2>8. Limites e custo</h2>
          <table class="tabela">
            <thead><tr><th>Item</th><th>Valor</th></tr></thead>
            <tbody>
              <tr><td>Custo por análise</td><td><strong>83 + 8 × número de páginas</strong> créditos</td></tr>
              <tr><td>Análises por hora</td><td>120 por empresa, e 120 por chave</td></tr>
              <tr><td>Tamanho do arquivo</td><td>50 MB</td></tr>
              <tr><td>Arquivos por lote</td><td>10, somando no máximo 120 MB</td></tr>
              <tr><td>Chaves ativas</td><td>5 por empresa</td></tr>
              <tr><td>Validade da chave</td><td>1 ano</td></tr>
              <tr>
                <td>Correção de leitura</td>
                <td>
                  <strong>não se aplica</strong> — envio pela API, unitário ou em lote, não pausa
                  para conferência humana
                </td>
              </tr>
            </tbody>
          </table>
          <p>
            Uma matrícula de 5 páginas custa <code>83 + 40 = 123</code> créditos. O saldo aparece em
            <a href="/conta/creditos">Conta → Créditos</a> e na resposta de cada envio.
          </p>
          <p>
            <strong>O teto por hora conta análises, não requisições.</strong> Um lote de 10 gasta 10
            das 120 vagas. E o lote não tem desconto: custa a soma das análises que contém.
          </p>
          <p>
            O limite por chave existe para o seu benefício: se você tem uma chave por sistema, um
            script descontrolado em um deles não derruba a integração dos outros.
          </p>
        </section>

        <!-- ── Exemplo ─────────────────────────────────────────────────── -->
        <section id="exemplo">
          <h2>9. Exemplo pronto</h2>
          <p>Envia, espera ficar pronto e imprime o relatório. Precisa de <code>curl</code> e <code>jq</code>.</p>

          <div class="bloco">
            <button type="button" class="copiar" @click="copiar($event, 'script')">
              {{ copiado === 'script' ? 'Copiado' : 'Copiar' }}
            </button>
            <pre><code>#!/usr/bin/env bash
set -euo pipefail

BASE={{ BASE }}
PDF="$1"

ID=$(curl -sf -X POST "$BASE/api/v1/matriculas" \
  -H "Authorization: Bearer $LIDIMUS_API_KEY" \
  -F "file=@$PDF" | jq -r .id)

echo "análise $ID enviada; aguardando…"

while :; do
  R=$(curl -sf "$BASE/api/v1/matriculas/$ID" -H "Authorization: Bearer $LIDIMUS_API_KEY")
  case $(jq -r .status <<<"$R") in
    done)
      jq -r '.resultado | "Matrícula \(.numero_matricula) — risco \(.classificacao_risco)"' <<<"$R"
      jq '.resultado.documento.analise_juridica.completa.riscos' <<<"$R"
      break ;;
    error)
      echo "falhou: $(jq -r .erro <<<"$R")" >&2; exit 1 ;;
    *)
      sleep 15 ;;
  esac
done</code></pre>
          </div>

          <h3>Uma pasta inteira, em lote</h3>
          <p>
            Mesma ideia com vários arquivos. A diferença que importa: se não houver saldo para
            todos, o script para <strong>antes</strong> de qualquer cobrança, em vez de descobrir no
            meio do caminho.
          </p>

          <div class="bloco">
            <button type="button" class="copiar" @click="copiar($event, 'script-lote')">
              {{ copiado === 'script-lote' ? 'Copiado' : 'Copiar' }}
            </button>
            <pre><code>#!/usr/bin/env bash
set -euo pipefail

BASE={{ BASE }}
CHAVE="Authorization: Bearer $LIDIMUS_API_KEY"

# Monta um -F por PDF da pasta (no máximo 10)
ARGS=()
for pdf in "$1"/*.pdf; do ARGS+=(-F "file=@$pdf"); done

LOTE=$(curl -sf -X POST "$BASE/api/v1/matriculas/lote" -H "$CHAVE" "$&#123;ARGS[@]&#125;" | jq -r .loteId)
echo "lote $LOTE enviado; aguardando…"

# Uma consulta acompanha o lote inteiro
while :; do
  R=$(curl -sf "$BASE/api/v1/matriculas?lote=$LOTE&amp;limite=100" -H "$CHAVE")
  FALTAM=$(jq '[.itens[] | select(.status=="queued" or .status=="processing")] | length' <<<"$R")
  [ "$FALTAM" -eq 0 ] &amp;&amp; break
  echo "$FALTAM ainda processando…"; sleep 20
done

# A listagem não traz o relatório — busque cada um pelo id
jq -r '.itens[] | select(.status=="done") | .id' <<<"$R" | while read -r ID; do
  curl -sf "$BASE/api/v1/matriculas/$ID" -H "$CHAVE" \
    | jq -r '"\(.arquivo): matrícula \(.resultado.numero_matricula) — risco \(.resultado.classificacao_risco)"'
done

jq -r '.itens[] | select(.status=="error") | "\(.arquivo) falhou: \(.erro) (crédito estornado)"' <<<"$R"</code></pre>
          </div>
        </section>

  </DocsPagina>
</template>
