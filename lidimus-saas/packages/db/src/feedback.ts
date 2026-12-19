// Taxonomia do feedback dos Sócios Fundadores sobre o relatório de matrícula
// (18/12/2026; docs/35-feedback-fundadores.md).
//
// A contrapartida do Sócio Fundador é avaliar as análises que faz. Um "o
// relatório errou" solto não vira correção: a equipe precisa saber qual item,
// o que deveria estar escrito, com que prova e se o caso se repete. Esta lista
// é o vocabulário desse apontamento, e mora aqui (e não na tela) porque o
// servidor valida contra ela e a tela a mostra — as duas pontas não podem
// divergir.
//
// As colunas no banco são texto, e não pgEnum, de propósito: a taxonomia vai
// mudar com o uso, e valor novo de enum exige migration antes do código
// (CLAUDE.md → Banco e migrations). Quem garante o domínio é o zod das rotas,
// que lê daqui.

// Vagas da oferta. Mora aqui, e não em apps/web/utils/fundadores.ts (que o
// reexporta para a landing e o modal BETA), porque o servidor também precisa
// dele: é o teto do número de vaga que o admin pode dar.
export const SOCIOS_FUNDADORES_VAGAS = 30

// ─── Avaliação geral ──────────────────────────────────────────────────────────

// "Você usaria este relatório para decidir?" — a métrica-mãe. O PRODUCT.md
// define sucesso como o profissional confiar no relatório o suficiente para
// fundamentar uma decisão real.
export const FEEDBACK_CONFIANCA = {
  sim: 'Sim, como está',
  com_ajustes: 'Sim, depois de ajustes',
  nao: 'Não',
} as const
export type FeedbackConfianca = keyof typeof FEEDBACK_CONFIANCA

export const FEEDBACK_TEMPO_POUPADO = {
  ate_30min: 'Até 30 minutos',
  de_30min_a_2h: 'De 30 minutos a 2 horas',
  mais_de_2h: 'Mais de 2 horas',
} as const
export type FeedbackTempoPoupado = keyof typeof FEEDBACK_TEMPO_POUPADO

// ─── Apontamento por item ─────────────────────────────────────────────────────

// Onde o problema está. `referencia` completa a seção: a sequência do ato
// ("R-4", "AV-2"), a ordem do proprietário ("1", "pc-2" para promitente), o
// bloco da análise jurídica. Seção sem referência é o apontamento sobre a seção
// inteira — é assim que se diz "falta um ato" ou "faltou um ônus".
export const FEEDBACK_SECOES = {
  cabecalho: 'Dados da matrícula',
  imovel: 'Imóvel',
  proprietarios: 'Proprietários',
  conclusao: 'Conclusão técnica',
  analise: 'Análise jurídica',
  atos: 'Histórico de atos',
  onus: 'Ônus e gravames',
  autenticidade: 'Autenticidade do documento',
  geral: 'Relatório em geral',
} as const
export type FeedbackSecao = keyof typeof FEEDBACK_SECOES

// Blocos da análise jurídica, pela chave do relatório (documento.analise_juridica).
export const FEEDBACK_BLOCOS_ANALISE = {
  resumo_executivo: 'Resumo executivo',
  riscos_html: 'Riscos',
  inconsistencias_html: 'Inconsistências',
  problemas_html: 'Possíveis problemas',
  cadeia_dominial_html: 'Cadeia dominial',
  fundamentacao_html: 'Fundamentação legal',
} as const

// Destino interno: para qual parte do sistema o caso vai na triagem. O
// fundador nunca vê esta lista (PRODUCT.md: rigor visível, máquina invisível).
export const FEEDBACK_DESTINOS = {
  leitura: 'Leitura do documento (OCR, corretor, decimais)',
  parser: 'Separação dos atos (parser do lidimus-OCR)',
  classificador: 'Classificação dos atos',
  juridico: 'Análise jurídica (skill e prompt)',
  rag: 'Base legal (RAG)',
  extracao: 'Extração dos dados do imóvel',
  integridade: 'Portão de integridade',
  redacao: 'Redação do relatório (lidimus-Doc)',
  produto: 'Tela e produto',
} as const
export type FeedbackDestino = keyof typeof FEEDBACK_DESTINOS

// O que está errado, na língua de quem usa — e o destino que a triagem
// provavelmente vai confirmar. A ordem é a de exibição.
export const FEEDBACK_CATEGORIAS = {
  leitura: { rotulo: 'Número, data, valor ou nome lido errado', destino: 'leitura' },
  ato_ausente: { rotulo: 'Falta um ato que está na matrícula', destino: 'parser' },
  ato_inexistente: { rotulo: 'Apareceu um ato que não existe ou está repetido', destino: 'parser' },
  tipo_ato: {
    rotulo: 'Tipo do ato errado (ex.: penhora no lugar de impenhorabilidade)',
    destino: 'classificador',
  },
  status_ato: {
    rotulo: 'Aparece como ativo, mas foi cancelado (ou o contrário)',
    destino: 'classificador',
  },
  titularidade: { rotulo: 'Proprietário atual errado ou incompleto', destino: 'juridico' },
  onus_omitido: { rotulo: 'Ônus ou restrição não apontado', destino: 'juridico' },
  alerta_indevido: { rotulo: 'Alerta ou risco que não procede', destino: 'juridico' },
  risco_calibracao: { rotulo: 'Classificação de risco exagerada ou branda demais', destino: 'juridico' },
  fundamentacao: { rotulo: 'Fundamentação legal errada ou faltando', destino: 'rag' },
  dados_imovel: { rotulo: 'Área, confrontações ou endereço errados', destino: 'extracao' },
  integridade: {
    rotulo: 'Disse que a matrícula está incompleta e não está (ou o contrário)',
    destino: 'integridade',
  },
  redacao: { rotulo: 'Texto confuso ou mal escrito', destino: 'redacao' },
  outro: { rotulo: 'Outro problema', destino: null },
} as const satisfies Record<string, { rotulo: string; destino: FeedbackDestino | null }>
export type FeedbackCategoria = keyof typeof FEEDBACK_CATEGORIAS

// Quais categorias fazem sentido em cada lugar do relatório. Mostrar as 14 em
// todo botão obrigaria o escrevente a ler uma lista inteira para achar a sua;
// filtrar pelo lugar já responde metade da pergunta.
const CATEGORIAS_POR_LUGAR: Record<string, FeedbackCategoria[]> = {
  cabecalho: ['leitura', 'integridade', 'outro'],
  imovel: ['dados_imovel', 'leitura', 'outro'],
  'proprietarios:item': ['titularidade', 'leitura', 'outro'],
  proprietarios: ['titularidade', 'outro'],
  conclusao: [
    'risco_calibracao',
    'alerta_indevido',
    'onus_omitido',
    'integridade',
    'fundamentacao',
    'redacao',
    'outro',
  ],
  analise: [
    'alerta_indevido',
    'onus_omitido',
    'risco_calibracao',
    'titularidade',
    'fundamentacao',
    'integridade',
    'redacao',
    'outro',
  ],
  'atos:item': ['leitura', 'tipo_ato', 'status_ato', 'ato_inexistente', 'outro'],
  atos: ['ato_ausente', 'outro'],
  'onus:item': ['status_ato', 'tipo_ato', 'alerta_indevido', 'leitura', 'ato_inexistente', 'outro'],
  onus: ['onus_omitido', 'outro'],
  autenticidade: ['alerta_indevido', 'outro'],
}

export function categoriasDoLugar(secao: FeedbackSecao, referencia?: string | null): FeedbackCategoria[] {
  if (secao === 'geral') return Object.keys(FEEDBACK_CATEGORIAS) as FeedbackCategoria[]
  const comItem = referencia ? CATEGORIAS_POR_LUGAR[`${secao}:item`] : undefined
  return comItem ?? CATEGORIAS_POR_LUGAR[secao] ?? ['outro']
}

export const FEEDBACK_IMPACTO = {
  muda_conclusao: 'Muda a conclusão do relatório',
  dado_errado: 'Dado errado, mas a conclusão se mantém',
  detalhe: 'Detalhe ou apresentação',
} as const
export type FeedbackImpacto = keyof typeof FEEDBACK_IMPACTO

// É esta pergunta que separa a correção pontual da regra nova: um padrão de
// datilografia de um cartório, uma prática regional, uma norma da CGJ.
export const FEEDBACK_GENERALIZA = {
  sim: 'Sim, é padrão do cartório ou da região',
  nao: 'Não, é peculiar desta matrícula',
  nao_sei: 'Não sei',
} as const
export type FeedbackGeneraliza = keyof typeof FEEDBACK_GENERALIZA

// ─── Triagem ──────────────────────────────────────────────────────────────────

// `virou_caso`: o apontamento procede e foi congelado como caso de regressão —
// toda correção que nascer dele é medida contra os casos anteriores.
export const FEEDBACK_STATUS = {
  novo: 'Novo',
  em_triagem: 'Em triagem',
  virou_caso: 'Virou caso de regressão',
  corrigido: 'Corrigido',
  nao_procede: 'Não procede',
} as const
export type FeedbackStatus = keyof typeof FEEDBACK_STATUS

// O que o fundador lê. "Caso de regressão" é vocabulário de oficina; para quem
// apontou, o que importa é que a correção está a caminho.
export const FEEDBACK_STATUS_FUNDADOR: Record<FeedbackStatus, string> = {
  novo: 'Recebido',
  em_triagem: 'Em análise',
  virou_caso: 'Em correção',
  corrigido: 'Corrigido',
  nao_procede: 'Não procede',
}

// Só um apontamento que ninguém da equipe tocou ainda pode ser editado ou
// apagado pelo fundador: depois disso ele é prova de um caso.
export function apontamentoEditavel(status: string): boolean {
  return status === 'novo'
}

export function chavesDe<T extends Record<string, unknown>>(obj: T): [keyof T & string, ...(keyof T & string)[]] {
  return Object.keys(obj) as [keyof T & string, ...(keyof T & string)[]]
}
