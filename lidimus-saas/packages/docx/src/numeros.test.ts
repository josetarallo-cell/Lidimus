import { describe, expect, it } from 'vitest'
import { formatarArea, numeroBr } from './numeros.ts'

describe('numeroBr', () => {
  it('mantém o que já está no formato brasileiro', () => {
    expect(numeroBr('1.009,12')).toBe('1.009,12')
    expect(numeroBr('108.003,00')).toBe('108.003,00')
    expect(numeroBr('236,590')).toBe('236,590')
    expect(numeroBr('58,0827')).toBe('58,0827')
  })

  it('ponto seguido de três dígitos é milhar — não inventa decimal', () => {
    expect(numeroBr('1.035')).toBe('1.035')
    expect(numeroBr('12.500')).toBe('12.500')
  })

  it('devolve a vírgula que o OCR leu como ponto', () => {
    // casos reais do corretor de leitura
    expect(numeroBr('1.078.67')).toBe('1.078,67')
    expect(numeroBr('1.277.396.55')).toBe('1.277.396,55')
    expect(numeroBr('5.553.70')).toBe('5.553,70')
    expect(numeroBr('1.47')).toBe('1,47')
    expect(numeroBr('110.8605')).toBe('110,8605')
  })

  it('desfaz a troca no meio do número', () => {
    expect(numeroBr('17,525.225,23')).toBe('17.525.225,23')
  })

  it('agrupa o milhar que o documento escreveu corrido', () => {
    expect(numeroBr('385415,40')).toBe('385.415,40')
    expect(numeroBr('26646.85')).toBe('26.646,85')
  })

  it('pontuação de frase no fim não é número', () => {
    expect(numeroBr('250,00.')).toBe('250,00')
  })

  it('o que não é numeral volta null', () => {
    expect(numeroBr('a apurar')).toBeNull()
    expect(numeroBr('')).toBeNull()
    expect(numeroBr(null)).toBeNull()
  })
})

describe('formatarArea', () => {
  it('não estraga o milhar (o bug do replace de um ponto só)', () => {
    expect(formatarArea('1.009,12m2')).toBe('1.009,12 m²')
    expect(formatarArea('108.003,00')).toBe('108.003,00 m²')
    expect(formatarArea('2.240,00 m²')).toBe('2.240,00 m²')
  })

  it('não duplica a unidade que o documento escreveu', () => {
    expect(formatarArea('968,75m2')).toBe('968,75 m²')
    expect(formatarArea('2.221,80ms2')).toBe('2.221,80 m²')
    expect(formatarArea('250,00 metros quadrados')).toBe('250,00 m²')
  })

  it('hectare continua hectare', () => {
    expect(formatarArea('110,8605ha')).toBe('110,8605 ha')
    expect(formatarArea('12,5 hectares')).toBe('12,5 ha')
  })

  it('unidade desconhecida sai como escrita, sem virar m²', () => {
    expect(formatarArea('232,3hs')).toBe('232,3 hs')
    expect(formatarArea('2 alqueires')).toBe('2 alqueires')
  })

  it('corrige a vírgula lida como ponto', () => {
    expect(formatarArea('1.078.67m²')).toBe('1.078,67 m²')
  })

  it('texto livre volta intacto; vazio vira null', () => {
    expect(formatarArea('a apurar')).toBe('a apurar')
    expect(formatarArea('')).toBeNull()
    expect(formatarArea(null)).toBeNull()
  })
})
