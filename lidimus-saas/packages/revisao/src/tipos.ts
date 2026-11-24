// Tipos do corretor de leitura: a etapa humana entre o OCR e a análise
// jurídica. O que trafega aqui é o suficiente para (a) apontar uma palavra na
// imagem da página e (b) recolocar a correção no texto sem errar o lugar.

/**
 * Token do Google Document AI, já compactado pelo nó `Normalizar Texto` do
 * workflow lidimus-OCR.
 *
 * Os nomes são de uma letra de propósito. O índice de um documento de 30 faces
 * tem alguns milhares de tokens e viaja inteiro no POST de callback; escrever
 * `confianca` cinco mil vezes custa mais que o dado. O índice nunca é
 * persistido — morre no payload da fila, depois de virar no máximo 8 candidatos.
 */
export type TokenOcr = {
  /** Página, 1-based */
  p: number
  /** Caixa normalizada na página, 0..1: [x0, y0, x1, y1] */
  b: [number, number, number, number]
  /** Confiança da leitura, 0..1 */
  c: number
  /**
   * Desvio da linha do token em relação à horizontal, em graus (0..90).
   *
   * É o que separa o texto do cartório do carimbo diagonal da certidão
   * eletrônica — ver giro.ts. Opcional porque o workflow de OCR antigo não
   * emitia o campo; sem ele, nada é filtrado.
   */
  a?: number
  /** Offset inicial no texto, como o Document AI reportou — ver offsets.ts */
  s: number
  /** Offset final, meio-aberto */
  e: number
}

/**
 * Por que este trecho foi levantado. A ordem da lista não importa; o que ordena
 * na tela é o `peso` do candidato.
 *
 * Os quatro primeiros são verificações duras: quando disparam, há erro de
 * leitura com certeza (ou o documento é inválido, o que também precisa de olho
 * humano). `confianca` é o único palpite — por isso entra sempre atrás.
 */
export type MotivoSuspeita =
  | 'cpf_cnpj'
  | 'data'
  | 'ato'
  | 'cabecalho'
  | 'valor'
  | 'homoglifo'
  | 'confianca'

/** Trecho suspeito antes de ganhar caixa e recorte. Saída dos detectores. */
export type Suspeita = {
  motivo: MotivoSuspeita
  /** Frase que a tela mostra ao usuário. Diz o que está errado, não o que fazer. */
  rotulo: string
  /** Índice inicial no texto (índice de string JS, já reconciliado) */
  inicio: number
  /** Índice final, meio-aberto */
  fim: number
  /** Prioridade de exibição — ver PESOS em detectores.ts */
  peso: number
  /**
   * Instrução específica deste achado, quando o rótulo não basta.
   *
   * A ajuda fixa da tela ("corrija só a parte no campo") serve para trocar um
   * trecho lido errado. Não serve para o cabeçalho encoberto pela tarja, em que
   * o usuário precisa DIGITAR o que o sistema não leu — e precisa saber que a
   * letra (AV ou R) muda a natureza jurídica do ato.
   */
  ajuda?: string
  /**
   * Texto sugerido para o campo, quando ele difere do que foi lido.
   *
   * Só o cabeçalho encoberto usa isto: o campo mostra a reconstrução provável
   * em vez do fragmento sobrevivente, porque digitar o cabeçalho inteiro a
   * partir do zero é atrito grande num achado que aparece em toda certidão com
   * tarja. A sugestão é palpite de máquina e a tela precisa dizer isso.
   */
  sugestao?: string
  /**
   * Sugestão que vale só para o trecho exato do detector (`inicio`..`fim`),
   * antes da expansão até a borda do token.
   *
   * O número lido errado costuma vir colado à unidade no mesmo token
   * ("1.078.67m²"), e o campo da tela mostra o token inteiro. O detector só
   * sabe consertar o número; quem monta o candidato encaixa a troca no texto
   * expandido e a entrega como `sugestao`. Não vai para o candidato.
   */
  sugestaoDoTrecho?: string
  /**
   * O recorte precisa da largura da linha inteira, sem caber na coluna.
   *
   * Uma faixa de 2480 px reduzida a ~700 px pela folha de estilo deixa o texto
   * sob a tarja ilegível — que é justamente o que se pede para ler.
   */
  recorteLargo?: boolean
}

/** Uma posição do mesmo trecho no texto, com o contexto que a re-ancora. */
export type Ocorrencia = {
  inicio: number
  fim: number
  ctxAntes: string
  ctxDepois: string
}

/**
 * Trecho suspeito já ancorado numa página e pronto para a tela.
 *
 * `inicio`/`fim` são a ancoragem rápida e `textoLido` + contexto são a
 * ancoragem de segurança: se o texto mudar de forma entre levantar o candidato
 * e aplicar a correção, o índice sozinho colocaria a emenda no lugar errado —
 * o que é pior que o erro de OCR original.
 */
export type Candidato = Suspeita & {
  /** Estável dentro do job — é a chave que a correção do usuário referencia */
  id: string
  /** O que o OCR leu neste trecho */
  textoLido: string
  /** Caracteres imediatamente antes, para re-ancorar */
  ctxAntes: string
  /** Caracteres imediatamente depois, para re-ancorar */
  ctxDepois: string
  /** Página onde o trecho está, 1-based */
  pagina: number
  /** Caixa normalizada 0..1 da união dos tokens do trecho */
  caixa: [number, number, number, number]
  /**
   * Outros lugares onde o OCR leu exatamente a mesma coisa do mesmo jeito.
   *
   * A qualificação do titular se repete a cada transmissão, então um CPF mal
   * lido reaparece em cinco atos. Sem juntar as ocorrências, um único erro
   * consumiria cinco das oito vagas da tela para fazer cinco vezes a mesma
   * pergunta. A correção digitada uma vez vale para todas.
   */
  repeticoes: Ocorrencia[]
  /**
   * Recorte da palavra na página. Preenchido pelo worker de revisão; volta a
   * `null` depois que a revisão fecha — imagem de documento alheio não fica
   * guardada no banco por tempo indeterminado.
   *
   * Tem duas formas, de propósito:
   *   • no banco, o data URL (`data:image/png;base64,...`) que o worker gravou;
   *   • no payload que vai para a tela, o *endereço* de onde buscá-la.
   *
   * A troca acontece em `getJobForUser`, e a tela não precisa saber de nada: as
   * duas formas servem igualmente como origem de uma imagem no navegador.
   * Ela existe porque a primeira versão mandava as imagens dentro do payload de
   * status: oito recortes deram 256 KB, a mensagem do SSE não chegou ao
   * navegador e a tela ficou parada na espera com o job já esperando resposta.
   */
  recorte?: string | null
}

/** O que o usuário decidiu sobre um candidato. */
export type Correcao = {
  id: string
  /** Texto correto. Vazio ou igual ao lido = o usuário confirmou o que estava lá. */
  texto: string
  /**
   * "Isto não é texto" — o trecho sai do documento em vez de ser corrigido.
   *
   * Existe porque o OCR não lê só letras: ele transcreve rubrica, carimbo e
   * borda de moldura como se fossem palavras. Numa certidão real a assinatura do
   * escrevente virou "20-Ma", e não há o que digitar ali — o certo é que aquilo
   * não esteja no texto que vai para a análise.
   *
   * É deliberadamente um campo à parte, e não "campo vazio significa apagar":
   * apagar o que está escrito e apagar o que nunca foi escrito são intenções
   * diferentes, e a segunda precisa ser dita, não deduzida de um campo em branco
   * que também acontece por engano.
   */
  descartar?: boolean
}

/** Registro do que a correção fez com o texto, para auditoria no stageData. */
export type CorrecaoAplicada = {
  id: string
  motivo: MotivoSuspeita
  de: string
  para: string
  /** Quantas posições do texto a correção emendou */
  ocorrencias: number
  /**
   * O texto aplicado é, palavra por palavra, o palpite que o sistema pôs no
   * campo? Só existe nos candidatos que vêm com `sugestao`.
   *
   * É a medida de quanto o pré-preenchimento está sendo confirmado sem leitura
   * da imagem — e o dado que permite rever essa decisão depois.
   */
  igualASugestao?: boolean
}

export type ResultadoAplicacao = {
  /** Texto do OCR com as correções encaixadas */
  texto: string
  aplicadas: CorrecaoAplicada[]
  /**
   * Correções que não puderam ser encaixadas com segurança (âncora perdida ou
   * ambígua). Preferimos deixar o texto original a emendar no lugar errado.
   */
  descartadas: { id: string; razao: string }[]
}
