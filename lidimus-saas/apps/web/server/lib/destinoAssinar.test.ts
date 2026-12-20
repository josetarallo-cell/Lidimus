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

describe('decidirDestinoAssinar — Membro Fundador', () => {
  const dono = { ...base, logado: true, plano: { sobContrato: false }, ehDono: true, assinante: false, fundador: true }

  it('sem sessão, o cadastro devolve para o /assinar com o fundador=1', () => {
    const d = decidirDestinoAssinar({
      ...base,
      urlAtual: '/assinar?plano=Profissional&ciclo=anual&fundador=1',
      logado: false,
      fundador: true,
    })
    expect(d).toEqual({
      tipo: 'redirecionar',
      url: '/auth/register?redirect=%2Fassinar%3Fplano%3DProfissional%26ciclo%3Danual%26fundador%3D1',
    })
  })

  it('sem a autorização vai à confirmação da vaga, sem checkout', () => {
    const d = decidirDestinoAssinar({ ...dono, planoDeFundador: true, autorizouFundador: false })
    expect(d).toEqual({ tipo: 'redirecionar', url: '/membro-fundador?plano=Profissional&ciclo=anual' })
  })

  it('com a autorização segue ao checkout, e a desistência volta à confirmação (não ao preço cheio)', () => {
    const d = decidirDestinoAssinar({ ...dono, planoDeFundador: true, autorizouFundador: true })
    expect(d).toEqual({
      tipo: 'checkout',
      cancelPath: '/membro-fundador?plano=Profissional&ciclo=anual&checkout=cancelado',
    })
  })

  it('plano fora da oferta vai à tela de assinatura com aviso', () => {
    const d = decidirDestinoAssinar({ ...dono, nomePlano: 'Escritório', planoDeFundador: false, autorizouFundador: true })
    expect(d).toEqual({ tipo: 'redirecionar', url: '/conta/assinatura?plano=Escrit%C3%B3rio&ciclo=anual&aviso=fundador-plano' })
  })

  it('quem já assina continua barrado antes de qualquer coisa do fundador', () => {
    const d = decidirDestinoAssinar({ ...dono, assinante: true, planoDeFundador: true, autorizouFundador: true })
    expect(d).toEqual({ tipo: 'redirecionar', url: '/conta/assinatura?plano=Profissional&ciclo=anual&aviso=ja-assinante' })
  })
})
