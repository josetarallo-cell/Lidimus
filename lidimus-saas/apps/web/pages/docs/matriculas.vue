<script setup lang="ts">
definePageMeta({ layout: false })

// O endereço de quem está lendo, como em docs/api.vue — um domínio escrito aqui
// ficaria para trás na troca de domínio.
const url = useRequestURL()
const BASE = `${url.protocol}//${url.host}`

useHead({
  title: 'Análise de matrícula — Lidimus',
  meta: [
    {
      name: 'description',
      content:
        'Relatório técnico completo de matrícula imobiliária em cerca de três minutos: cadeia dominial, ' +
        'proprietários, ônus ativos, riscos classificados e fundamentação legal.',
    },
    { name: 'robots', content: 'noindex, follow' },
  ],
})

const SECOES = [
  { id: 'por-que', rotulo: 'Por que importa' },
  { id: 'o-que-faz', rotulo: 'O que a análise faz' },
  { id: 'tempo', rotulo: 'Quanto tempo leva' },
  { id: 'como-usar', rotulo: 'Como usar (e em lote)' },
  { id: 'correcao', rotulo: 'Correção de leitura' },
  { id: 'o-que-recebe', rotulo: 'O que você recebe' },
  { id: 'custo', rotulo: 'Custo' },
  { id: 'limites', rotulo: 'Limites' },
]
</script>

<template>
  <DocsPagina titulo="Análise de matrícula" selo="Ferramenta" :secoes="SECOES">
    <p class="doc-lide">
      Você envia o PDF da matrícula. Volta um relatório técnico estruturado: quem é o dono, o que pesa sobre o
      imóvel, o que já aconteceu com ele, quais riscos existem e em que dispositivo legal cada
      conclusão se apoia.
    </p>

    <!-- ── Por que importa ─────────────────────────────────────────────── -->
    <section id="por-que">
      <h2>Por que importa</h2>
      <p>
        A matrícula é o documento que diz a verdade sobre um imóvel — e é justamente onde os
        problemas se escondem, porque quase ninguém lê a matrícula inteira antes de pagar.
      </p>

      <div class="doc-clipes">
        <div class="doc-clipe">
          <span class="doc-clipe-cat">Escala</span>
          <p class="doc-clipe-manchete">2,26 milhões de estelionatos em um ano</p>
          <p class="doc-clipe-chamada">
            Um caso a cada 14 segundos no Brasil. Alta de 429,8% desde 2018.
          </p>
          <p class="doc-clipe-fonte">
            <a
              href="https://forumseguranca.org.br/publicacoes/anuario-brasileiro-de-seguranca-publica-2025/"
              target="_blank"
              rel="noopener noreferrer"
            >19º Anuário Brasileiro de Segurança Pública · FBSP · 2025</a>
          </p>
        </div>
        <div class="doc-clipe">
          <span class="doc-clipe-cat">Ritmo local</span>
          <p class="doc-clipe-manchete">Mais de 12 golpes por hora em Minas</p>
          <p class="doc-clipe-chamada">
            106 mil casos por ano no estado; a escalada em 7 anos passou de 280%.
          </p>
          <p class="doc-clipe-fonte">
            <a
              href="https://www.otempo.com.br/cidades/2026/6/15/explosao-de-estelionatos-em-mg-acende-alerta-sobre-fraudes-imobiliarias-saiba-como-se-prevenir"
              target="_blank"
              rel="noopener noreferrer"
            >O Tempo · jun/2026</a>
          </p>
        </div>
        <div class="doc-clipe">
          <span class="doc-clipe-cat">O padrão</span>
          <p class="doc-clipe-manchete">Vender o que não é seu, duas vezes</p>
          <p class="doc-clipe-chamada">
            Venda por quem não é proprietário, mesmo imóvel a compradores diferentes e omissão de
            débitos estão entre as fraudes mais recorrentes.
          </p>
          <p class="doc-clipe-fonte">
            <a
              href="https://diariodocomercio.com.br/economia/dica-evitar-golpe-corretor-minas/"
              target="_blank"
              rel="noopener noreferrer"
            >Diário do Comércio · orientação dos cartórios · 2026</a>
          </p>
        </div>
      </div>

      <p class="doc-procedencia">
        Os três padrões da última coluna — falso proprietário, venda dupla e ônus omitido — têm algo
        em comum: <strong>todos aparecem na matrícula</strong>, para quem ler a cadeia dominial
        inteira e conferir cada averbação. O problema nunca foi a informação faltar. Foi o tempo de
        procurá-la.
      </p>
    </section>

    <!-- ── O que faz ───────────────────────────────────────────────────── -->
    <section id="o-que-faz">
      <h2>O que a análise faz</h2>
      <p>
        A leitura vai da primeira à última ficha do documento, e não só do cabeçalho. Em ordem:
      </p>

      <div class="doc-fluxo">
        <div class="doc-passo">
          <span class="doc-passo-num">1</span>
          <p><strong>Leitura óptica.</strong> Transcreve o documento, inclusive as fichas manuscritas e carimbadas.</p>
        </div>
        <div class="doc-passo">
          <span class="doc-passo-num">2</span>
          <p>
            <strong>Correção de leitura.</strong> Quando um trecho sai duvidoso, a análise pausa e
            mostra o recorte da página para você conferir. Veja
            <a href="#correcao">Correção de leitura</a>.
          </p>
        </div>
        <div class="doc-passo">
          <span class="doc-passo-num">3</span>
          <p><strong>Extração.</strong> Identifica proprietários, área, endereço, atos e sequência.</p>
        </div>
        <div class="doc-passo">
          <span class="doc-passo-num">4</span>
          <p><strong>Análise jurídica.</strong> Classifica cada ato, separa o que está ativo do que foi cancelado e levanta riscos.</p>
        </div>
        <div class="doc-passo">
          <span class="doc-passo-num">5</span>
          <p><strong>Relatório técnico.</strong> Conclusão, recomendação e a base legal de cada ponto.</p>
        </div>
      </div>

      <h3>O que sai identificado</h3>
      <ul class="lista">
        <li>
          <strong>Cadeia dominial</strong> — a sequência de transferências desde a origem, com aviso
          quando há lacuna. Cadeia com falha torna a propriedade atual contestável.
        </li>
        <li>
          <strong>Proprietários</strong> — nome, CPF ou CNPJ, percentual, estado civil e regime de
          bens, ato que deu origem à aquisição e data.
        </li>
        <li>
          <strong>Ônus ativos</strong> — hipoteca, penhora, arresto, usufruto, servidão: o que ainda
          pesa sobre o imóvel <em>hoje</em>, separado do que já foi baixado.
        </li>
        <li>
          <strong>Riscos classificados</strong> — cada um com a evidência textual que o sustenta e a
          recomendação do que fazer.
        </li>
        <li>
          <strong>Fundamentação legal</strong> — o dispositivo em que cada conclusão se apoia, para
          o relatório poder ser conferido em vez de aceito.
        </li>
        <li>
          <strong>Situação da certidão</strong> — se o documento enviado está atualizado, e há
          quantos dias foi emitido.
        </li>
      </ul>
    </section>

    <!-- ── Tempo ───────────────────────────────────────────────────────── -->
    <section id="tempo">
      <h2>Quanto tempo leva</h2>
      <p>
        Medido nas análises de matrícula já processadas em produção, ponta a ponta — do envio do PDF
        até o relatório pronto:
      </p>

      <div class="doc-metricas">
        <div class="doc-metrica">
          <span class="doc-metrica-valor">3 <small>min</small></span>
          <span class="doc-metrica-rotulo">Mediana</span>
          <span class="doc-metrica-nota">metade das análises fica pronta antes disso</span>
        </div>
        <div class="doc-metrica">
          <span class="doc-metrica-valor">4:45</span>
          <span class="doc-metrica-rotulo">9 em cada 10</span>
          <span class="doc-metrica-nota">percentil 90</span>
        </div>
        <div class="doc-metrica">
          <span class="doc-metrica-valor">1:36 <small>a</small> 5:26</span>
          <span class="doc-metrica-rotulo">Faixa observada</span>
          <span class="doc-metrica-nota">a mais rápida e a mais lenta</span>
        </div>
        <div class="doc-metrica">
          <span class="doc-metrica-valor">18</span>
          <span class="doc-metrica-rotulo">Páginas no maior doc.</span>
          <span class="doc-metrica-nota">média de 5,3 páginas por matrícula</span>
        </div>
      </div>

      <p class="doc-procedencia">
        Números medidos, não estimados: são 27 análises concluídas em produção, calculadas sobre a
        diferença entre a criação e a conclusão de cada uma. Documentos maiores levam mais tempo — o
        custo e a duração crescem com o número de páginas.
      </p>

      <div class="nota">
        <p>
          <strong>A comparação honesta não é com um relógio.</strong> Uma análise de matrícula feita
          por gente não demora porque a pessoa é lenta: demora porque ler a cadeia dominial inteira,
          conferir cada averbação e cruzar o que foi cancelado com o que segue ativo é trabalho
          minucioso — e por isso costuma ser adiado, feito por amostragem ou reduzido ao cabeçalho.
          O ganho aqui não é substituir esse exame. É <strong>ele passar a caber em toda operação,
          e não só nas de maior valor</strong>, e chegar ao especialista já organizado, com as
          evidências apontadas.
        </p>
      </div>
    </section>

    <!-- ── Como usar ───────────────────────────────────────────────────── -->
    <section id="como-usar">
      <h2>Como usar</h2>

      <h3>Pelo painel</h3>
      <p>
        Em <a href="/matriculas">Ferramentas → Matrículas</a>, envie o PDF. O acompanhamento é ao
        vivo e o resultado abre na tela, com o relatório em texto e a opção de baixar em DOCX.
      </p>

      <h3>Em lote — até 10 de uma vez</h3>
      <p>
        Na mesma tela, selecione vários PDFs ou arraste todos juntos. A lista mostra o que vai
        ser enviado, com opção de tirar qualquer arquivo antes de confirmar. Depois do envio você
        cai numa página do lote que acompanha as análises lado a lado e se atualiza sozinha.
      </p>
      <p>
        <strong>O lote é tudo ou nada na hora de cobrar.</strong> Os arquivos são conferidos antes
        de qualquer débito: se um deles não for PDF, nenhuma análise é criada e a mensagem diz
        exatamente quais recusar. Se o total não couber no seu saldo, também não se cria nada — em
        vez de pagar por seis e descobrir no sétimo que acabou.
      </p>
      <p>
        Depois que o lote entra, cada análise segue por conta própria: uma que falhe tem só o
        próprio crédito estornado, sem afetar as outras. E, se você tiver pedido a
        <a href="#correcao">correção de leitura</a>, cada análise que precise dela espera por você
        sem segurar as demais — a página do lote diz quantas estão nessa situação. Desmarcada a
        caixa no envio, o lote inteiro roda sozinho.
      </p>

      <h3>Pela API</h3>
      <p>
        Para integrar ao seu sistema, a matrícula tem endpoint próprio — disponível nos planos
        Escritório e Enterprise:
      </p>
      <div class="bloco">
        <pre><code>curl -X POST {{ BASE }}/api/v1/matriculas \
  -H "Authorization: Bearer $LIDIMUS_API_KEY" \
  -F "file=@matricula.pdf"</code></pre>
      </div>
      <p>
        Há também <code>/api/v1/matriculas/lote</code>, com a mesma garantia de cobrança da tela.
        O envio, o acompanhamento e o formato completo da resposta estão na
        <NuxtLink to="/docs/api#lote">documentação da API</NuxtLink>.
      </p>
      <p>
        <strong>Uma diferença que vale saber antes de integrar:</strong> análise enviada pela API
        não passa pela <a href="#correcao">correção de leitura</a> — ela não pausa para perguntar,
        porque não há ninguém na tela para responder. No painel a conferência é opcional e você
        escolhe a cada envio; pela API ela não existe, e pedi-la é recusado com <code>400</code>
        em vez de ignorado em silêncio.
      </p>

      <h3>Opções de envio</h3>
      <table class="tabela">
        <thead><tr><th>Opção</th><th>Padrão</th><th>Efeito</th></tr></thead>
        <tbody>
          <tr>
            <td><code>incluirMemorial</code></td><td><code>true</code></td>
            <td>Gera também o memorial descritivo a partir do perímetro descrito na matrícula.</td>
          </tr>
          <tr>
            <td><code>incluirCroqui</code></td><td><code>false</code></td>
            <td>Desenha o perímetro. Veja <NuxtLink to="/docs/croqui">Croqui</NuxtLink>.</td>
          </tr>
          <tr>
            <td><code>geocodificar</code></td><td><code>true</code></td>
            <td>Busca as coordenadas do endereço e devolve latitude e longitude.</td>
          </tr>
        </tbody>
      </table>
      <p>
        São essas três e nenhuma outra. A <a href="#correcao">correção de leitura</a>, que no
        painel é uma caixa de seleção no envio, <strong>não tem equivalente aqui</strong>: mandar
        <code>corretorDeLeitura</code> em <code>params</code> recebe <code>400</code>, para que
        ninguém integre acreditando ter ligado uma conferência que nunca vai acontecer.
      </p>
    </section>

    <!-- ── Correção de leitura ─────────────────────────────────────────
         A única etapa do produto em que a bola fica com o cliente. A página
         precisa dizer isso com a mesma clareza da tela: o que aparece, o que
         não aparece, e o que acontece quando ninguém responde. -->
    <section id="correcao">
      <h2>Correção de leitura</h2>
      <p>
        Certidão digitalizada torta, tarja diagonal por cima do texto, datilografia dos anos 80: às
        vezes um trecho sai da leitura sem certeza — e um dígito trocado num CPF ou num ano muda a
        análise inteira.
      </p>
      <p>
        Quando isso acontece, a análise <strong>pausa e pergunta</strong>, entre a leitura óptica e
        a análise jurídica. A tela mostra o recorte da própria página, com a dúvida dentro, e um
        campo já preenchido com o que foi lido — encaixado no meio da frase de onde o trecho saiu.
        Você compara com a imagem, emenda o que estiver diferente, envia tudo de uma vez, e a
        análise segue com o texto corrigido. São no máximo oito trechos por análise, e a maioria
        dos documentos não gera nenhum.
      </p>

      <div class="nota">
        <p>
          <strong>É você quem decide se essa etapa acontece.</strong> No envio há uma caixa —
          <em>“Conferir os trechos de leitura duvidosa antes da análise”</em> — que vem
          <strong>marcada</strong>. Desmarcada, a leitura segue direto para a análise jurídica e
          nada pausa. A escolha fica guardada no seu navegador para os próximos envios, e vale
          para todos os arquivos de um mesmo envio.
        </p>
        <p>
          Marcada é o ajuste de quem quer a leitura mais apurada e está na frente da tela.
          Desmarcada é o ajuste de quem manda um lote e vai fazer outra coisa — ver
          <a href="#correcao-lote">No envio em lote</a>.
        </p>
      </div>

      <figure>
        <img
          src="/docs/corretor-tarja.png"
          alt="Trecho da correção de leitura: recorte de uma página de matrícula em que uma tarja
            diagonal cruza a linha do ato; o campo de correção mostra &quot;U FIDUCIARIAMENTE&quot;,
            entre o texto &quot;10º qualificada, representada&quot; e &quot;por Fulano de Tal Filho.
            ALIEN…&quot;, com o rótulo &quot;Leitura duvidosa (32% de confiança)&quot; e a página 4"
        />
        <figcaption>
          A tarja da certidão eletrônica passa por cima da linha do ato e come o começo da palavra:
          o que voltou da leitura foi <code>U FIDUCIARIAMENTE</code>. O recorte existe justamente
          para isso — na imagem dá para ler o que o texto perdeu, sem abrir o PDF ao lado. Tela
          real de uma análise de produção; o nome que aparecia na linha de contexto foi trocado por
          um genérico, porque esta página é pública.
        </figcaption>
      </figure>

      <figure>
        <img
          src="/docs/corretor-palavra.png"
          alt="Trecho da correção de leitura: recorte em que a tarja diagonal cruza as palavras
            &quot;o imóvel&quot;; o campo mostra &quot;o inovel&quot;, entre o texto &quot;art. 23 da
            Lei Fed. 9.514/97,&quot; e &quot;desta matrícula ao HSBC BANK B…&quot;, com o rótulo
            &quot;Leitura duvidosa (32% de confiança)&quot; e a página 4"
        />
        <figcaption>
          <code>o inovel</code> por <code>o imóvel</code>: a tarja apagou o acento e transformou o
          <em>m</em> em <em>n</em>. Erro pequeno, numa frase que diz a quem o imóvel foi alienado.
        </figcaption>
      </figure>

      <figure>
        <img
          src="/docs/corretor-trecho.png"
          alt="Trecho da correção de leitura: recorte com poucos caracteres sob uma tarja diagonal;
            o campo mostra &quot;no&quot;, entre o texto &quot;…a arco E (equivalente cravado&quot; e
            &quot;alinhamento da Av desapropriad…&quot;, com o rótulo &quot;Leitura duvidosa (38% de
            confiança)&quot; e a página 1"
        />
        <figcaption>
          O campo mostra <strong>só o pedaço que será trocado</strong>; o texto em volta, em cinza,
          fica como está. Sem isso a correção mais comum seria redigitar a frase inteira dentro do
          campo — e o documento terminaria com a frase duplicada.
        </figcaption>
      </figure>

      <h3>O que faz um trecho aparecer aqui</h3>
      <p>
        Não é palpite. Primeiro entram os erros que se provam sem olhar a imagem: CPF ou CNPJ cujo
        dígito verificador não fecha, data que não existe no calendário, ato numerado fora da
        sequência da matrícula, cabeçalho de ato que a tarja encobriu, valor com pontuação
        impossível, letra de outro alfabeto no meio de uma palavra. Só depois deles entram os
        trechos que a leitura óptica marcou com pouca confiança — abaixo de 85%, como os três
        acima.
      </p>
      <p>
        A ordem importa porque as vagas são oito: documento com muitos erros comprovados gasta as
        oito com eles, e nenhum palpite chega à tela.
      </p>

      <h3>O que você pode fazer em cada trecho</h3>
      <ul class="lista">
        <li><strong>Corrigir</strong> — emendar o texto do campo. É o caso normal.</li>
        <li>
          <strong>Não é texto (assinatura, carimbo)</strong> — quando a leitura transformou uma
          rubrica ou um carimbo em palavra. O trecho sai do documento em vez de ser corrigido.
        </li>
        <li>
          <strong>Desfazer</strong> — devolve o campo ao que foi lido, se você mudou de ideia.
        </li>
        <li>
          <strong>Seguir sem corrigir</strong> — nenhum trecho é obrigatório. O que você não tocar
          entra na análise como foi lido.
        </li>
      </ul>
      <p>
        Quando o mesmo trecho foi lido igual em vários pontos do documento, a tela avisa — “aparece
        mais 3 vezes no documento” — e a sua correção vale para todos eles.
      </p>

      <h3>Limites — o que esta etapa não é</h3>
      <ul class="lista">
        <li>
          <strong>Não é revisão do documento.</strong> São oito trechos, escolhidos por regra. Um
          <code>3</code> lido como <code>8</code> com alta confiança, num número que não viola
          nenhuma regra, não aparece — e segue para a análise. A etapa reduz o risco de erro de
          leitura; não o elimina.
        </li>
        <li>
          <strong>O que você digita vira verdade.</strong> Ninguém confere a sua correção contra a
          imagem depois. Digitar apressado aqui é pior que não corrigir nada.
        </li>
        <li>
          <strong>Corrige leitura, não conclusão.</strong> O que muda é o texto que a análise
          jurídica vai ler. Os ônus, a classificação de risco e o relatório continuam sendo
          produzidos pelo sistema.
        </li>
        <li>
          <strong>Nem toda análise passa por aqui.</strong> Antes de tudo, é preciso que você tenha
          deixado a caixa marcada no envio. Marcada, ainda assim: matrícula limpa não gera trecho
          nenhum, e documento cuja leitura não devolve as coordenadas de cada palavra segue direto
          para a análise — sem coordenada não há recorte, e sem recorte não há o que perguntar.
        </li>
        <li>
          <strong>É auxílio de leitura, não uma etapa obrigatória do produto.</strong> Desmarcá-la
          não reduz o relatório nem muda o preço: a análise jurídica, a cadeia dominial, os ônus e
          os alertas saem iguais. O que muda é só a chance de um trecho mal lido chegar à análise
          sem ninguém ter olhado.
        </li>
        <li>
          <strong>Quem tem acesso somente de leitura não corrige.</strong> A correção altera o
          texto que vira o relatório da organização, e por isso é gesto de quem tem acesso de
          escrita.
        </li>
        <li>
          <strong>Não muda o custo.</strong> A etapa não cobra crédito nem estorna. O que ela muda
          é o relógio: o tempo que a análise espera é o tempo que você levar para responder.
        </li>
      </ul>

      <div class="nota">
        <p>
          <strong>Você não fica preso a isso.</strong> Se ninguém responder em cerca de 15 minutos,
          a análise segue sozinha com a leitura original — nenhum crédito se perde e o relatório
          sai do mesmo jeito. Fechar a aba não cancela nada.
        </p>
      </div>

      <h3 id="correcao-lote">No envio em lote</h3>
      <p>
        É aqui que a caixa de seleção faz mais diferença. Com a conferência
        <strong>marcada</strong>, o lote passa pela correção <strong>uma análise de cada
        vez</strong>: cada arquivo pausa por conta própria, quando chega a vez dele. A página do
        lote conta quantas esperam — “3 aguardam sua conferência” — e marca cada linha com
        <em>Aguardando sua conferência</em>; você abre uma, corrige, volta e abre a seguinte. Não
        existe uma tela única que junte os trechos das dez.
      </p>
      <p>
        <strong>Desmarcada, o lote roda sozinho do começo ao fim.</strong> É para isso que a opção
        existe: dez matrículas que param uma a uma prendem à tela justamente quem mandou as dez
        para não ficar nela. Você envia, fecha o navegador e volta com tudo pronto.
      </p>
      <p>
        <strong>Deixando marcada, o prazo corre por análise, não pelo lote.</strong> Ele começa
        quando aquela análise para, e não na hora do envio — as dez não vencem todas juntas. Na
        prática: lote grande deixado sozinho termina do mesmo jeito, só que as análises que ninguém
        atendeu seguem com a leitura original. Se a conferência importa para o seu caso, envie
        lotes do tamanho que você consegue acompanhar.
      </p>

      <h3>Pela API</h3>
      <p>
        <strong>Análise enviada pela API nunca pausa para correção.</strong> Não há tela nem pessoa
        do outro lado, e segurar o processamento por quinze minutos a cada chamada transformaria a
        etapa num travamento da integração. A análise roda sobre a leitura como ela saiu da leitura
        óptica.
      </p>
      <p>
        <strong>Não é uma opção desligada por padrão: ela não existe na API.</strong> Mandar
        <code>corretorDeLeitura</code> em <code>params</code> recebe <code>400
        requisicao_invalida</code>, e não um aceite silencioso — para que ninguém integre
        acreditando ter ligado uma conferência que nunca vai acontecer.
      </p>
      <p>
        Duas consequências para quem integra. A primeira: documento de leitura difícil não terá
        ninguém para corrigi-lo — se isso importa naquela matrícula, o caminho é enviá-la pelo
        painel, com a caixa marcada. A segunda: uma análise <em>criada no painel</em> por quem pediu a
        conferência, e consultada pela API, pode estar
        parada esperando alguém; ela aparece como <code>processing</code>, com
        <code>etapa: "revisao"</code>. Está em andamento mesmo — só que a bola está com quem abriu a
        tela. Veja a <NuxtLink to="/docs/api#acompanhar">documentação da API</NuxtLink>.
      </p>
    </section>

    <!-- ── O que recebe ────────────────────────────────────────────────── -->
    <section id="o-que-recebe">
      <h2>O que você recebe</h2>
      <p>
        No painel, o relatório montado em tela e o DOCX. Pela API, o mesmo conteúdo em JSON. Por fora,
        um resumo de leitura rápida; por dentro de <code>documento</code>, o relatório completo:
      </p>

      <div class="bloco">
        <pre v-pre><code>{
  "numero_matricula": "328135",
  "cartorio": "11º Cartório de Registro de Imóveis de São Paulo",
  "certidao_situacao": "desatualizada",
  "classificacao_risco": "indeterminado",
  "resumo_juridico": { "total_riscos": 5, "total_onus_ativos": 0 },
  "documento": {
    "imovel":          { "area_total_m2": "15712,00", "tem_onus": false },
    "proprietarios":   { "total": 1, "lista": [] },
    "onus":            { "total": 0, "ativos": [] },
    "historico_atos":  { "total": 0, "lista": [] },
    "analise_juridica": {}
  }
}</code></pre>
      </div>

      <p>
        <code>classificacao_risco</code> assume <code>critico</code>, <code>alto</code>,
        <code>medio</code>, <code>baixo</code>, <code>indeterminado</code> ou
        <code>nao_aplicavel</code>. Cada campo está descrito, um a um, na
        <NuxtLink to="/docs/api#resultado">seção do resultado da API</NuxtLink>.
      </p>

      <div class="aviso">
        <p>
          <strong><code>indeterminado</code> não significa “sem risco”.</strong> Significa que o
          documento não permitiu concluir — imagem parcial, só o anverso da ficha, PDF sem fé
          pública. Leia como “precisa de certidão melhor”, nunca como “liberado”.
        </p>
      </div>

      <div class="aviso">
        <p>
          <strong>Matrícula incompleta não recebe relatório técnico.</strong> Quando o documento enviado tem
          menos páginas do que a certidão declara no rodapé, quando a numeração dos atos salta
          (R-02 direto para AV-08) ou quando um ato aparece citado sem estar transcrito, a análise
          devolve <code>matricula_incompleta: true</code> e organiza apenas os dados que constam das
          páginas recebidas. Não é falha de leitura do arquivo — são páginas que não vieram, e
          reprocessar não as traz. O caminho é pedir ao cartório a certidão de inteiro teor.
        </p>
      </div>

      <div class="aviso">
        <p>
          <strong>Valores ficam na moeda do documento.</strong> Uma compra de 1966 registrada em
          <code>Cr$ 12.000.000</code> sai assim, com o símbolo original — nunca convertida para
          real. Conversão sem data-base e índice declarados cria um número que não existe em
          documento nenhum.
        </p>
      </div>
    </section>

    <!-- ── Custo ───────────────────────────────────────────────────────── -->
    <section id="custo">
      <h2>Custo</h2>
      <p>
        <strong>83 créditos + 8 por página.</strong> Uma matrícula de 5 páginas custa 123 créditos;
        uma de 1 página, 91.
      </p>
      <p>
        A cobrança acontece no envio. <strong>Análise que falha é estornada automaticamente</strong>
        — o crédito volta para o saldo sem você precisar pedir.
      </p>
      <p>
        <strong>Lote não tem desconto nem taxa.</strong> Custa a soma das análises: dez matrículas
        de 1 página são 910 créditos, os mesmos 910 de dez envios avulsos. O que o lote poupa é
        tempo e a incerteza de descobrir no meio do caminho que o saldo acabou.
      </p>
      <p>
        <strong>A primeira análise da conta é por nossa conta</strong> — ela não consome créditos,
        seja qual for o tamanho do documento, e vale para um arquivo por envio. Usar croqui,
        memorial ou Detector antes não a gasta: ela só é baixada por uma análise de matrícula que
        chega ao fim.
      </p>
      <p>
        Depois dela, a matrícula está incluída a partir do plano <strong>Essencial</strong>. Quem
        está no plano Croqui pode comprar análises avulsas sem trocar de plano.
      </p>
    </section>

    <!-- ── Limites ─────────────────────────────────────────────────────── -->
    <section id="limites">
      <h2>Limites — leia antes de decidir com base nisto</h2>
      <ul class="lista">
        <li>
          <strong>A análise vale o documento que recebeu.</strong> Se você enviar uma ficha
          incompleta ou uma imagem sem fé pública, o relatório aponta isso e limita as conclusões —
          mas não inventa o que não está no papel.
        </li>
        <li>
          <strong>Certidão tem prazo.</strong> O campo <code>certidao_situacao</code> avisa quando o
          documento está desatualizado. Um ônus averbado depois da emissão não aparece em lugar
          nenhum, por definição.
        </li>
        <li>
          <strong>Não substitui o parecer do advogado.</strong> Entrega o exame organizado, com as
          evidências apontadas e a base legal citada, para que a decisão profissional seja tomada
          sobre material conferido — e não sobre uma leitura corrida.
        </li>
        <li>
          <strong>Ônus ativo e histórico são coisas diferentes.</strong> Uma hipoteca cancelada
          aparece no histórico e não em <code>onus.ativos</code>. Confundir os dois é o erro que faz
          reprovar imóvel são — ou aprovar imóvel com penhora.
        </li>
      </ul>
    </section>
  </DocsPagina>
</template>
