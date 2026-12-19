import type Stripe from 'stripe'

// Item de cobrança de um plano, para o checkout e para a troca de plano.
//
// Até 19/12/2026 o checkout mandava `product_data` inline: o Stripe criava um
// produto novo ("Lidimus Croqui") a cada assinatura, e a troca de plano
// procurava produtos com esse prefixo. Na virada para o modo real, a conta já
// tinha os produtos cadastrados à mão no painel, com o nome do plano puro
// ("Croqui", "Essencial"…) e preços mensal e anual iguais aos da tabela
// `plans`. Agora o item reaproveita esse produto e, se existir, o preço exato.
//
// A tabela `plans` continua sendo a fonte da verdade: só se usa um preço do
// Stripe que bata em valor, moeda e intervalo. Sem ele (preço mudou no banco e
// não no painel), vai `price_data` preso ao produto certo, e a cobrança sai
// com o valor do banco do mesmo jeito.

export type ItemDoPlano = { price: string } | { price_data: PriceData }

interface PriceData {
  currency: 'brl'
  unit_amount: number
  recurring: { interval: 'month' | 'year' }
  product: string
}

interface PlanoCobravel {
  name: string
  monthlyPriceCents: number
  annualPriceCents: number
}

// O nome antigo continua aceito para não abandonar o produto de quem assinou
// antes da mudança (na área restrita, onde os testes rodam).
export function nomesDoProduto(plano: string): string[] {
  return [plano, `Lidimus ${plano}`]
}

export function escolherPreco(
  precos: Stripe.Price[],
  valorCents: number,
  intervalo: 'month' | 'year',
): Stripe.Price | undefined {
  return precos.find(
    (p) =>
      p.active &&
      p.currency === 'brl' &&
      p.unit_amount === valorCents &&
      p.recurring?.interval === intervalo &&
      (p.recurring?.interval_count ?? 1) === 1 &&
      p.recurring?.usage_type !== 'metered',
  )
}

export async function itemDoPlano(
  stripe: Stripe,
  plano: PlanoCobravel,
  ciclo: 'mensal' | 'anual',
): Promise<ItemDoPlano> {
  const intervalo = ciclo === 'anual' ? 'year' : 'month'
  const valorCents = ciclo === 'anual' ? plano.annualPriceCents : plano.monthlyPriceCents

  const ativos = await stripe.products.list({ active: true, limit: 100 })
  const produto =
    nomesDoProduto(plano.name)
      .map((nome) => ativos.data.find((p) => p.name === nome))
      .find(Boolean) ?? (await stripe.products.create({ name: plano.name }))

  const precos = await stripe.prices.list({ product: produto.id, active: true, type: 'recurring', limit: 100 })
  const preco = escolherPreco(precos.data, valorCents, intervalo)
  if (preco) return { price: preco.id }

  return {
    price_data: { currency: 'brl', unit_amount: valorCents, recurring: { interval: intervalo }, product: produto.id },
  }
}
