// O que o cadastro acrescenta a uma assinatura, dito ao assinante em quatro
// lugares: no cadastro, na página de pagamento do Stripe, na tela de assinatura
// confirmada e no e-mail de boas-vindas. Em shared/ porque a página e o
// servidor montam o mesmo texto, e quatro redações acabariam prometendo coisas
// diferentes.
//
// Por quê (20/12/2026): quem assinava direto da página de planos nunca via a
// análise grátis nem os 150 créditos do cadastro. Os créditos já somavam aos do
// plano, mas ninguém dizia, e a análise grátis se perdia na prática, porque a
// matrícula saía sempre da franquia. A cortesia passou a vir antes do plano
// (escolherViaMatricula em server/lib/planAccess.ts), e o assinante passou a
// ser avisado.
//
// Os textos depois do cadastro partem dos fatos da organização (saldo e
// cortesia ainda disponível): quem já gastou os créditos ou já usou a cortesia
// não recebe promessa do que não existe mais.

// Créditos de boas-vindas de toda organização nova. O número de verdade é
// SIGNUP_GRANT_CREDITS (packages/db/src/credits.ts), que puxa o drizzle e não
// entra no navegador; o comentário de lá avisa para acertar este junto.
export const CREDITOS_DE_BOAS_VINDAS = 150

function num(n: number): string {
  return n.toLocaleString('pt-BR')
}

// O Croqui não tem matrícula na franquia: lá a análise grátis é a única sem
// pagar à parte, e "sem consumir os créditos do plano" não faria sentido.
export function cortesiaTxt(incluiMatricula: boolean): string {
  return incluiMatricula
    ? 'Sua primeira análise de matrícula continua por nossa conta, sem consumir os créditos do plano.'
    : 'Sua primeira análise de matrícula continua por nossa conta.'
}

// No cadastro, antes de a conta existir: a promessa padrão de toda conta nova.
export function beneficioDoCadastroTxt(incluiMatricula: boolean): string {
  return (
    `Os ${CREDITOS_DE_BOAS_VINDAS} créditos de boas-vindas somam aos créditos do plano. ` +
    cortesiaTxt(incluiMatricula)
  )
}

type Fatos = {
  // Saldo de créditos da organização agora.
  saldo: number
  // A análise de cortesia ainda está disponível?
  cortesia: boolean
  incluiMatricula: boolean
}

// Na página de pagamento do Stripe, antes de pagar. `creditosDoCiclo` é o que
// a primeira fatura credita (12 meses de uma vez no anual). Devolve null quando
// não há nada a dizer: saldo zerado e cortesia já usada.
export function beneficioAntesDePagarTxt(f: Fatos & { creditosDoCiclo: number }): string | null {
  const partes: string[] = []
  if (f.saldo > 0) {
    partes.push(
      `Seus ${num(f.saldo)} créditos atuais somam aos ${num(f.creditosDoCiclo)} créditos do plano.`,
    )
  }
  if (f.cortesia) partes.push(cortesiaTxt(f.incluiMatricula))
  return partes.length ? partes.join(' ') : null
}

// Depois do pagamento (tela de confirmação e e-mail): o saldo já inclui os
// créditos do plano.
export function beneficioDepoisDePagarTxt(f: Fatos): string {
  const saldo = `Seu saldo é de ${num(f.saldo)} créditos, somando os do plano ao que você já tinha.`
  return f.cortesia ? `${saldo} ${cortesiaTxt(f.incluiMatricula)}` : saldo
}
