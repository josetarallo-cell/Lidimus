import { describe, expect, it } from 'vitest'
import {
  beneficioAntesDePagarTxt,
  beneficioDepoisDePagarTxt,
  beneficioDoCadastroTxt,
} from './beneficioDoCadastro'

describe('textos do benefício do cadastro', () => {
  it('no cadastro, plano com matrícula promete os créditos e a análise fora da franquia', () => {
    expect(beneficioDoCadastroTxt(true)).toBe(
      'Os 150 créditos de boas-vindas somam aos créditos do plano. ' +
        'Sua primeira análise de matrícula continua por nossa conta, sem consumir os créditos do plano.',
    )
  })

  it('no Croqui, sem matrícula na franquia, não fala em créditos do plano para a análise', () => {
    expect(beneficioDoCadastroTxt(false)).toMatch(/continua por nossa conta\.$/)
  })

  it('antes de pagar, usa o saldo real e o crédito do ciclo', () => {
    expect(
      beneficioAntesDePagarTxt({ saldo: 150, cortesia: true, incluiMatricula: true, creditosDoCiclo: 48600 }),
    ).toBe(
      'Seus 150 créditos atuais somam aos 48.600 créditos do plano. ' +
        'Sua primeira análise de matrícula continua por nossa conta, sem consumir os créditos do plano.',
    )
  })

  it('não promete a cortesia já usada nem créditos que acabaram', () => {
    expect(beneficioAntesDePagarTxt({ saldo: 0, cortesia: false, incluiMatricula: true, creditosDoCiclo: 100 })).toBeNull()
    expect(beneficioDepoisDePagarTxt({ saldo: 2430, cortesia: false, incluiMatricula: true })).toBe(
      'Seu saldo é de 2.430 créditos, somando os do plano ao que você já tinha.',
    )
  })
})
