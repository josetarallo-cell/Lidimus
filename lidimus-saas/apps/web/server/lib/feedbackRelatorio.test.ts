import { describe, expect, it } from 'vitest'
import { categoriasDoLugar } from '@lidimus/db/feedback'
import { itemDoRelatorio, montarContexto } from './feedbackRelatorio'

// Relatório sintético no formato que o lidimus-Doc grava em jobs.result
// (conferido contra jobs do sandbox em 18/12/2026). Nomes e números inventados.
const ato = (sequencia: string, tipo_ato: string, status = 'ativo') => ({
  sequencia,
  tipo_ato,
  status,
  tipo_label: tipo_ato,
  data: '5 de fevereiro de 2015',
  valor_display: 'R$ 1.000,00',
})

const JOB = {
  id: '00000000-0000-0000-0000-000000000001',
  completedAt: '2026-12-18T12:00:00.000Z',
  result: {
    documento: {
      cabecalho: {
        numero_matricula: '12.345',
        cartorio: '9º Cartório de Registro de Imóveis de Exemplo',
        cartorio_curto: '9º Cartório',
        data_certidao: '01/12/2026',
        matricula_incompleta: false,
        badge_risco_html: '<span>Alto</span>',
      },
      metadados: { total_paginas: 3 },
      integridade: { completo: true, causa_provavel: null, atos_faltantes: [], avisos_leitura: [] },
      parecer: { classificacao_risco: 'alto', texto: 'Há penhora ativa.' },
      imovel: { endereco: 'Rua Exemplo, 100' },
      analise_juridica: { resumo_executivo: 'Resumo.', riscos_html: '<p>Penhora.</p>' },
      proprietarios: {
        lista: [{ ordem: 1, nome: 'FULANO DE TAL' }],
        promissarios: { lista: [{ ordem: 1, nome: 'BELTRANO' }] },
      },
      historico_atos: { total: 3, lista: [ato('R-1', 'compra_venda'), ato('AV-2', 'penhora'), ato('R-3', 'hipoteca', 'cancelado')] },
      onus: { total: 1, ativos: [ato('AV-2', 'penhora')] },
    },
  },
  stageData: {
    ocr: { texto_ocr: 'MATRÍCULA 12.345 ... R.1 ... Av.2 ...', total_paginas: 3 },
    revisao: { desfecho: 'corrigida', correcoes: [{ id: 'c1', texto: 'R.1' }], candidatos: [{ url: 'x' }] },
    autenticidade: { resultado: { veredito: 'autentico' } },
  },
}

describe('montarContexto', () => {
  it('copia o que reproduz o caso, sem o selo em HTML nem os recortes do corretor', () => {
    const c = montarContexto(JOB)
    expect(c).toMatchObject({
      jobId: JOB.id,
      numeroMatricula: '12.345',
      cartorioCurto: '9º Cartório',
      totalPaginas: 3,
      matriculaIncompleta: false,
      classificacaoRisco: 'alto',
      totalAtos: 3,
      textoOcr: 'MATRÍCULA 12.345 ... R.1 ... Av.2 ...',
      corretorDeLeitura: { desfecho: 'corrigida', correcoes: [{ id: 'c1', texto: 'R.1' }] },
    })
    expect(JSON.stringify(c)).not.toContain('badge_risco_html')
    expect(JSON.stringify(c)).not.toContain('candidatos')
  })

  it('não quebra com job sem relatório', () => {
    const c = montarContexto({ id: 'x', result: null, stageData: null })
    expect(c).toMatchObject({ numeroMatricula: null, textoOcr: null, corretorDeLeitura: null })
  })
})

describe('itemDoRelatorio', () => {
  it('acha o ato e o ônus pela sequência', () => {
    expect(itemDoRelatorio(JOB, 'atos', 'AV-2')).toMatchObject({ tipo_ato: 'penhora' })
    expect(itemDoRelatorio(JOB, 'onus', 'AV-2')).toMatchObject({ sequencia: 'AV-2' })
  })

  it('apontamento de seção sem referência leva a lista do que foi lido', () => {
    expect(itemDoRelatorio(JOB, 'atos', null)).toEqual({ total: 3, sequencias: ['R-1', 'AV-2', 'R-3'] })
  })

  it('separa proprietário de promitente comprador', () => {
    expect(itemDoRelatorio(JOB, 'proprietarios', '1')).toMatchObject({ nome: 'FULANO DE TAL' })
    expect(itemDoRelatorio(JOB, 'proprietarios', 'pc-1')).toMatchObject({ nome: 'BELTRANO' })
  })

  it('recusa referência que o relatório não tem', () => {
    expect(itemDoRelatorio(JOB, 'atos', 'R-99')).toBeUndefined()
    expect(itemDoRelatorio(JOB, 'analise', 'qualquer_chave')).toBeUndefined()
    expect(itemDoRelatorio(JOB, 'conclusao', 'R-1')).toBeUndefined()
  })

  it('tira o selo em HTML do cabeçalho', () => {
    const cab = itemDoRelatorio(JOB, 'cabecalho', null) as Record<string, unknown>
    expect(cab.numero_matricula).toBe('12.345')
    expect(cab).not.toHaveProperty('badge_risco_html')
  })

  it('traz a conclusão e o bloco da análise', () => {
    expect(itemDoRelatorio(JOB, 'conclusao', null)).toEqual({ classificacao_risco: 'alto', texto: 'Há penhora ativa.' })
    expect(itemDoRelatorio(JOB, 'analise', 'riscos_html')).toBe('<p>Penhora.</p>')
  })
})

describe('categoriasDoLugar', () => {
  it('ato tem categorias de item; a seção de atos, a de ato ausente', () => {
    expect(categoriasDoLugar('atos', 'R-1')).toContain('tipo_ato')
    expect(categoriasDoLugar('atos', 'R-1')).not.toContain('ato_ausente')
    expect(categoriasDoLugar('atos', null)).toEqual(['ato_ausente', 'outro'])
  })

  it('o relatório em geral aceita todas, e toda lista termina em "outro"', () => {
    expect(categoriasDoLugar('geral').length).toBe(14)
    for (const s of ['cabecalho', 'imovel', 'conclusao', 'analise', 'onus', 'autenticidade'] as const) {
      expect(categoriasDoLugar(s).at(-1)).toBe('outro')
    }
  })
})
