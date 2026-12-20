// Para onde vai quem clica em "Assinar …" na página de planos (rota de servidor
// /assinar, desde 20/12/2026). Pura, para ser testada sem banco nem Stripe;
// server/routes/assinar.get.ts levanta os fatos e executa a decisão.
//
// O objetivo é que criar a conta e assinar sejam um gesto só: quem não tem
// conta passa pelo cadastro com o plano à vista e volta para cá ao terminar, e
// daqui segue direto para o pagamento. Os desvios levam à tela de assinatura
// com o plano marcado e um aviso do motivo, nunca a um erro cru.

export type AvisoAssinar =
  | 'plano-invalido'
  | 'sob-contrato'
  | 'ja-assinante'
  | 'equipe'
  | 'erro'
  | 'fundador-plano'
  | 'fundador-esgotado'
  | 'fundador-indisponivel'

export type DestinoAssinar =
  | { tipo: 'redirecionar'; url: string }
  | { tipo: 'checkout'; cancelPath: string }

export function telaDeAssinatura(plano: string, ciclo: string, extra: Record<string, string> = {}): string {
  const q = new URLSearchParams({ ...(plano ? { plano } : {}), ciclo, ...extra })
  return `/conta/assinatura?${q.toString()}`
}

// Tela de confirmação do Membro Fundador: a caixa da autorização e o botão
// que segue para o pagamento. É também para onde volta quem desiste no Stripe,
// para não cair na tela de assinatura comum, que cobra o preço cheio.
export function telaDeFundador(plano: string, ciclo: string, extra: Record<string, string> = {}): string {
  const q = new URLSearchParams({ plano, ciclo, ...extra })
  return `/membro-fundador?${q.toString()}`
}

export function decidirDestinoAssinar(f: {
  // A própria URL pedida (caminho + query), para o cadastro devolver para cá.
  urlAtual: string
  logado: boolean
  nomePlano: string
  ciclo: 'mensal' | 'anual'
  // undefined quando o nome não bate com nenhum plano da tabela.
  plano?: { sobContrato: boolean }
  ehDono?: boolean
  assinante?: boolean
  // Veio pelo botão de Membro Fundador (?fundador=1).
  fundador?: boolean
  // O plano é um dos que têm o desconto de fundador.
  planoDeFundador?: boolean
  // O cookie da autorização LGPD chegou com a versão vigente.
  autorizouFundador?: boolean
}): DestinoAssinar {
  if (!f.logado) {
    return { tipo: 'redirecionar', url: `/auth/register?redirect=${encodeURIComponent(f.urlAtual)}` }
  }

  // Membro e leitor não administram a cobrança; a tela de assinatura os manda
  // para Créditos de qualquer jeito, então vão direto para lá.
  if (f.ehDono === false) return { tipo: 'redirecionar', url: '/conta/creditos' }

  if (!f.plano) {
    return { tipo: 'redirecionar', url: telaDeAssinatura('', f.ciclo, { aviso: 'plano-invalido' }) }
  }
  if (f.plano.sobContrato) {
    return { tipo: 'redirecionar', url: telaDeAssinatura(f.nomePlano, f.ciclo, { aviso: 'sob-contrato' }) }
  }
  if (f.assinante) {
    return { tipo: 'redirecionar', url: telaDeAssinatura(f.nomePlano, f.ciclo, { aviso: 'ja-assinante' }) }
  }

  if (f.fundador) {
    if (!f.planoDeFundador) {
      return { tipo: 'redirecionar', url: telaDeAssinatura(f.nomePlano, f.ciclo, { aviso: 'fundador-plano' }) }
    }
    // Sem a autorização não há checkout: o cadastro a pede na mesma tela, mas
    // quem já tinha conta (login, Google, sessão aberta) chega aqui sem ela.
    if (!f.autorizouFundador) {
      return { tipo: 'redirecionar', url: telaDeFundador(f.nomePlano, f.ciclo) }
    }
    return {
      tipo: 'checkout',
      cancelPath: telaDeFundador(f.nomePlano, f.ciclo, { checkout: 'cancelado' }),
    }
  }

  return {
    tipo: 'checkout',
    cancelPath: telaDeAssinatura(f.nomePlano, f.ciclo, { checkout: 'cancelado' }),
  }
}
