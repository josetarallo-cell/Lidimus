import { describe, expect, it } from 'vitest'
import { cortesiasRestantes, escolherViaMatricula, CORTESIAS_POR_IP } from './planAccess'

describe('escolherViaMatricula', () => {
  // 20/12/2026: quem assinava direto da página de planos nunca usava a análise
  // grátis do cadastro, porque a matrícula saía sempre da franquia.
  it('assinante com cortesia num envio unitário usa a cortesia, não a franquia', () => {
    expect(escolherViaMatricula({ noPlano: true, avulsos: 0, cortesias: 1, quantidade: 1 })).toEqual({
      permitido: true,
      via: 'cortesia',
    })
  })

  it('assinante com cortesia num lote paga pelo plano e guarda a cortesia', () => {
    expect(escolherViaMatricula({ noPlano: true, avulsos: 0, cortesias: 1, quantidade: 3 }).via).toBe('plano')
  })

  it('assinante que já usou a cortesia segue pelo plano', () => {
    expect(escolherViaMatricula({ noPlano: true, avulsos: 0, cortesias: 0, quantidade: 1 }).via).toBe('plano')
  })

  it('quem comprou avulsa e não usou a cortesia gasta a cortesia primeiro', () => {
    expect(escolherViaMatricula({ noPlano: false, avulsos: 2, cortesias: 1, quantidade: 1 }).via).toBe('cortesia')
  })

  it('lote sem plano sai das avulsas', () => {
    expect(escolherViaMatricula({ noPlano: false, avulsos: 2, cortesias: 1, quantidade: 2 }).via).toBe('avulso')
  })

  it('lote de quem só tem a cortesia é recusado com o motivo próprio', () => {
    expect(escolherViaMatricula({ noPlano: false, avulsos: 0, cortesias: 1, quantidade: 2 })).toEqual({
      permitido: false,
      via: null,
      motivo: 'cortesia_um_documento',
    })
  })

  it('sem plano, sem avulsa e sem cortesia, recusa', () => {
    expect(escolherViaMatricula({ noPlano: false, avulsos: 0, cortesias: 0, quantidade: 1 })).toEqual({
      permitido: false,
      via: null,
    })
  })
})

describe('cortesiasRestantes', () => {
  const base = { extra: 0, usadasNaOrg: 0, usadasNoIp: 0, assinante: false }

  it('conta nova tem uma cortesia', () => {
    expect(cortesiasRestantes(base)).toBe(1)
  })

  it('o teto por IP barra o cadastro em série', () => {
    expect(cortesiasRestantes({ ...base, usadasNoIp: CORTESIAS_POR_IP })).toBe(0)
  })

  it('assinante passa por cima do teto por IP', () => {
    expect(cortesiasRestantes({ ...base, usadasNoIp: CORTESIAS_POR_IP, assinante: true })).toBe(1)
  })

  it('concessão do suporte passa por cima do teto por IP e soma', () => {
    expect(cortesiasRestantes({ ...base, extra: 1, usadasNoIp: CORTESIAS_POR_IP })).toBe(2)
  })

  it('cortesia usada não volta por ser assinante', () => {
    expect(cortesiasRestantes({ ...base, usadasNaOrg: 1, assinante: true })).toBe(0)
  })
})
