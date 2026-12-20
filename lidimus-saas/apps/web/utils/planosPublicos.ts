// Vitrine pública dos planos: nomes, preços e o que cada um inclui, como a
// página de planos (/conheca) e o cadastro os apresentam.
//
// Saiu de pages/conheca.vue em 20/12/2026, quando o cadastro passou a mostrar o
// plano que o visitante escolheu ("Assinar Profissional" → cadastro → Stripe).
// O cadastro é público e não pode perguntar a /api/billing/plans, que exige
// sessão; com os dois lendo daqui, o preço do cartão do cadastro nunca diverge
// do preço do botão que levou até ele. Quem cobra de fato continua sendo a
// tabela `plans` (server/lib/precoDoPlano.ts): mudou o preço lá, mude aqui.
import { mailtoContato } from './contato'
import { FUNDADORES_PLANOS } from '~/shared/fundadores'

export interface PlanoPublico {
  nome: string
  desc: string
  mo: number
  yr: number
  sobContrato?: boolean
  // A análise de matrícula está na franquia? O Croqui não a inclui, e o texto
  // sobre a análise grátis muda por isso (shared/beneficioDoCadastro.ts).
  incluiMatricula: boolean
  specs: string[]
  cta: string
  mailto?: string
  resumo: string
  destaque: boolean
  selo: string
  primary: boolean
}

export type CicloPlano = 'mensal' | 'anual'

const enterpriseMailto = mailtoContato(
  'Lidimus%20Enterprise%20%E2%80%94%20contato%20comercial',
  'Ol%C3%A1%2C%20tenho%20interesse%20no%20plano%20Enterprise%20da%20Lidimus.%0AEscrit%C3%B3rio%2Fempresa%3A%20%0AVolume%20estimado%20de%20documentos%2Fm%C3%AAs%3A%20',
)

export const PLANOS_PUBLICOS: PlanoPublico[] = [
  {
    nome: 'Croqui',
    desc: 'Croqui e memorial descritivo, para começar.',
    mo: 29.9,
    yr: 299,
    incluiMatricula: false,
    specs: ['Matrícula avulsa a partir de R$ 89', '20 croquis / mês', '1 usuário'],
    cta: 'Assinar Croqui',
    resumo:
      'Croqui e memorial descritivo. Análise de matrícula é cobrada à parte — veja como funciona nas dúvidas frequentes.',
    destaque: false,
    selo: '',
    primary: false,
  },
  {
    nome: 'Essencial',
    desc: 'Para quem já roda análise jurídica todo mês.',
    mo: 197,
    yr: 1970,
    incluiMatricula: true,
    specs: ['5 matrículas / mês', '40 croquis / mês', '1 usuário', 'Matrícula extra: R$ 39'],
    cta: 'Assinar Essencial',
    resumo: 'Análise jurídica completa, cadeia dominial e relatório em PDF.',
    destaque: false,
    selo: '',
    primary: false,
  },
  {
    nome: 'Profissional',
    desc: 'Para o profissional que vive de documentos.',
    mo: 497,
    yr: 4970,
    incluiMatricula: true,
    specs: ['15 matrículas / mês', '40 croquis / mês', 'Até 3 usuários', 'Matrícula extra: R$ 29'],
    cta: 'Assinar Profissional',
    resumo: 'Relatório com a sua marca (white-label) e exportação em DOCX.',
    destaque: true,
    selo: 'Mais popular',
    primary: true,
  },
  {
    nome: 'Escritório',
    desc: 'Para escritórios, construtoras e cartórios.',
    mo: 1297,
    yr: 12970,
    incluiMatricula: true,
    specs: ['50 matrículas / mês', '60 croquis / mês', 'Até 10 usuários', 'Matrícula extra: R$ 19'],
    cta: 'Assinar Escritório',
    resumo: 'Acesso à API e suporte prioritário.',
    destaque: false,
    selo: '',
    primary: false,
  },
  {
    nome: 'Enterprise',
    desc: 'Para operações de volume, sob contrato.',
    mo: 0,
    yr: 0,
    sobContrato: true,
    incluiMatricula: true,
    specs: ['Volume de matrículas sob demanda', 'Croquis ilimitados', 'Usuários personalizados'],
    cta: 'Falar com vendas',
    mailto: enterpriseMailto,
    resumo: 'Integrações dedicadas, contrato anual, SLA e suporte jurídico dedicado.',
    destaque: false,
    selo: '',
    primary: false,
  },
]

// Plano de autoatendimento pelo nome, como ele viaja na URL do "Assinar".
// Sob contrato fica de fora: não tem checkout.
export function planoPublico(nome: string | null | undefined): PlanoPublico | undefined {
  if (!nome) return undefined
  return PLANOS_PUBLICOS.find((p) => p.nome === nome && !p.sobContrato)
}

// R$ 29,90 e R$ 197, nunca "R$ 197,00".
export function precoPublicoFmt(n: number): string {
  const opts = Number.isInteger(n) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 }
  return 'R$ ' + n.toLocaleString('pt-BR', opts)
}

// Endereço do "Assinar": a rota de servidor /assinar decide se a pessoa passa
// pelo cadastro ou vai direto ao Stripe (server/routes/assinar.get.ts). É rota
// de servidor, e não página, então o link precisa ser externo (NuxtLink com
// `external`, ou window.location) — a navegação do Nuxt daria 404 de página.
export function linkAssinar(nome: string, ciclo: CicloPlano): string {
  return `/assinar?plano=${encodeURIComponent(nome)}&ciclo=${ciclo}`
}

// Plano e ciclo escolhidos, lidos do destino de um `redirect` do cadastro ou
// do login. Só reconhece o /assinar; qualquer outro destino devolve null.
// `fundador`: veio pelo botão de Membro Fundador e o plano tem o desconto.
export function planoDoDestino(
  destino: string,
): { plano: PlanoPublico; ciclo: CicloPlano; fundador: boolean } | null {
  if (!destino.startsWith('/assinar?')) return null
  const params = new URLSearchParams(destino.slice('/assinar?'.length))
  const plano = planoPublico(params.get('plano'))
  if (!plano) return null
  return {
    plano,
    ciclo: params.get('ciclo') === 'anual' ? 'anual' : 'mensal',
    fundador: params.get('fundador') === '1' && (FUNDADORES_PLANOS as readonly string[]).includes(plano.nome),
  }
}
