import { describe, expect, it } from 'vitest'
import { calcularVagas } from './vagasFundador'

describe('calcularVagas', () => {
  it('vale a menor das duas contagens', () => {
    // Fundadora nº 1 reservada à mão, ainda sem ter resgatado o cupom.
    expect(calcularVagas({ marcadas: 1, cupom: { promoId: 'promo', restantes: 30 } })).toEqual({ total: 30, restantes: 29 })
    // Cupom resgatado por quem ainda não virou fundador (Pix não caiu).
    expect(calcularVagas({ marcadas: 3, cupom: { promoId: 'promo', restantes: 25 } })).toEqual({ total: 30, restantes: 25 })
  })

  it('oferta fechada no Stripe (código inexistente ou desativado) é esgotada', () => {
    expect(calcularVagas({ marcadas: 0, cupom: null })).toEqual({ total: 30, restantes: 0 })
  })

  it('sem resposta do Stripe, mostra a contagem do banco em vez de "esgotado"', () => {
    expect(calcularVagas({ marcadas: 4, cupom: undefined })).toEqual({ total: 30, restantes: 26 })
  })

  it('nunca fica negativa', () => {
    expect(calcularVagas({ marcadas: 31, cupom: { promoId: 'promo', restantes: Infinity } }).restantes).toBe(0)
  })
})
