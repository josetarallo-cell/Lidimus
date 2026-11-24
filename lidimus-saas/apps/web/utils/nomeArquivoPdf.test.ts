import { describe, expect, it } from 'vitest'
import { carimboNumerico } from '@lidimus/docx'
import { nomePdfCroqui, nomePdfMatricula } from './nomeArquivoPdf'

describe('nome do PDF', () => {
  it('matrícula sai sem os pontos do número', () => {
    expect(nomePdfMatricula('43.622')).toBe('Lidimus - matricula 43622')
    expect(nomePdfMatricula('328135')).toBe('Lidimus - matricula 328135')
    expect(nomePdfMatricula(' 1.234 ')).toBe('Lidimus - matricula 1234')
  })

  it('croqui usa o número da matrícula quando a leitura o trouxe', () => {
    expect(nomePdfCroqui('52.488')).toBe('Lidimus - croqui 52488')
  })

  it('sem número, cai na data e hora em dígitos, no fuso de Brasília', () => {
    // 17:05 UTC = 14:05 em São Paulo
    const quando = '2026-11-23T17:05:00Z'
    expect(carimboNumerico(quando)).toBe('202611231405')
    expect(nomePdfCroqui(null, quando)).toBe('Lidimus - croqui 202611231405')
    expect(nomePdfCroqui('', quando)).toBe('Lidimus - croqui 202611231405')
    expect(nomePdfMatricula(undefined, quando)).toBe('Lidimus - matricula 202611231405')
  })

  it('data inválida não quebra: usa a hora atual', () => {
    expect(carimboNumerico('não é data')).toMatch(/^\d{12}$/)
  })
})
