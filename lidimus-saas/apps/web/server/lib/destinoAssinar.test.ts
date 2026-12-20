import { describe, expect, it } from 'vitest'
import { decidirDestinoAssinar } from './destinoAssinar'

const base = {
  urlAtual: '/assinar?plano=Profissional&ciclo=anual',
  nomePlano: 'Profissional',
  ciclo: 'anual' as const,
}

describe('decidirDestinoAssinar', () => {
  it('sem sessão vai ao cadastro, que devolve para o /assinar', () => {
    expect(decidirDestinoAssinar({ ...base, logado: false })).toEqual({
      tipo: 'redirecionar',
      url: '/auth/register?redirect=%2Fassinar%3Fplano%3DProfissional%26ciclo%3Danual',
    })
  })

  it('dono sem assinatura segue para o checkout, e a desistência volta com o plano marcado', () => {
    expect(
      decidirDestinoAssinar({ ...base, logado: true, plano: { sobContrato: false }, ehDono: true, assinante: false }),
    ).toEqual({
      tipo: 'checkout',
      cancelPath: '/conta/assinatura?plano=Profissional&ciclo=anual&checkout=cancelado',
    })
  })

  it('quem já assina vai à tela de assinatura com aviso, sem segundo checkout', () => {
    const d = decidirDestinoAssinar({ ...base, logado: true, plano: { sobContrato: false }, ehDono: true, assinante: true })
    expect(d).toEqual({ tipo: 'redirecionar', url: '/conta/assinatura?plano=Profissional&ciclo=anual&aviso=ja-assinante' })
  })

  it('plano sob contrato não abre checkout', () => {
    const d = decidirDestinoAssinar({ ...base, nomePlano: 'Enterprise', logado: true, plano: { sobContrato: true }, ehDono: true })
    expect(d).toEqual({ tipo: 'redirecionar', url: '/conta/assinatura?plano=Enterprise&ciclo=anual&aviso=sob-contrato' })
  })

  it('plano inexistente cai na grade sem plano marcado', () => {
    const d = decidirDestinoAssinar({ ...base, nomePlano: 'Ouro', logado: true, ehDono: true })
    expect(d).toEqual({ tipo: 'redirecionar', url: '/conta/assinatura?ciclo=anual&aviso=plano-invalido' })
  })

  it('membro da equipe vai para Créditos', () => {
    const d = decidirDestinoAssinar({ ...base, logado: true, plano: { sobContrato: false }, ehDono: false })
    expect(d).toEqual({ tipo: 'redirecionar', url: '/conta/creditos' })
  })
})
