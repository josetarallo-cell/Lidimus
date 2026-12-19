import { describe, expect, it } from 'vitest'
import type Stripe from 'stripe'
import { escolherPreco, nomesDoProduto } from './precoDoPlano'

function preco(p: Partial<Stripe.Price> & { recurring?: Partial<Stripe.Price.Recurring> | null }): Stripe.Price {
  return {
    id: 'price_x',
    active: true,
    currency: 'brl',
    unit_amount: 2990,
    recurring: { interval: 'month', interval_count: 1, usage_type: 'licensed' },
    ...p,
  } as Stripe.Price
}

describe('escolherPreco', () => {
  // Os preços cadastrados no painel em 19/12/2026: mensal e anual por produto
  const croqui = [
    preco({ id: 'mensal', unit_amount: 2990 }),
    preco({ id: 'anual', unit_amount: 29900, recurring: { interval: 'year', interval_count: 1 } }),
  ]

  it('acha o mensal e o anual pelo valor e pelo intervalo', () => {
    expect(escolherPreco(croqui, 2990, 'month')?.id).toBe('mensal')
    expect(escolherPreco(croqui, 29900, 'year')?.id).toBe('anual')
  })

  it('não usa preço do painel que diverge da tabela plans', () => {
    expect(escolherPreco(croqui, 3490, 'month')).toBeUndefined()
    expect(escolherPreco(croqui, 2990, 'year')).toBeUndefined()
  })

  it('ignora preço inativo, em outra moeda, trimestral ou por uso', () => {
    expect(escolherPreco([preco({ active: false })], 2990, 'month')).toBeUndefined()
    expect(escolherPreco([preco({ currency: 'usd' })], 2990, 'month')).toBeUndefined()
    expect(
      escolherPreco([preco({ recurring: { interval: 'month', interval_count: 3 } })], 2990, 'month'),
    ).toBeUndefined()
    expect(
      escolherPreco([preco({ recurring: { interval: 'month', interval_count: 1, usage_type: 'metered' } })], 2990, 'month'),
    ).toBeUndefined()
  })
})

describe('nomesDoProduto', () => {
  it('prefere o nome do painel e aceita o prefixo antigo', () => {
    expect(nomesDoProduto('Escritório')).toEqual(['Escritório', 'Lidimus Escritório'])
  })
})
