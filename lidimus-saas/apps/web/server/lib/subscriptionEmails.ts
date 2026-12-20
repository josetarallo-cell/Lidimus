import { eq } from 'drizzle-orm'
import type { Db } from '@lidimus/db'
import { organizations, users } from '@lidimus/db'
import { sendEmail } from './email'
import { emailLayout } from './emailLayout'

// E-mails transacionais de assinatura. Todos são best-effort: falha de envio é
// engolida (com log) para nunca quebrar o webhook do Stripe nem a troca de plano.

export async function getOrgOwnerContact(
  db: Db,
  orgId: string,
): Promise<{ email: string; name: string } | null> {
  const [row] = await db
    .select({ email: users.email, name: users.name })
    .from(organizations)
    .innerJoin(users, eq(users.id, organizations.ownerId))
    .where(eq(organizations.id, orgId))
    .limit(1)
  return row ?? null
}

// Moldura compartilhada; o rodapé padrão dela já aponta para a assinatura, que
// é o assunto de todos os e-mails deste arquivo.
const layout = emailLayout

async function trySend(to: string, subject: string, html: string): Promise<void> {
  try {
    await sendEmail(to, subject, html)
  } catch (err) {
    console.error(`[subscriptionEmails] falha ao enviar "${subject}" para ${to}:`, err)
  }
}

export async function sendPlanChangedEmail(
  to: string,
  name: string,
  opts: { planName: string; change: 'upgrade' | 'downgrade'; creditsDelta?: number },
): Promise<void> {
  const efeito =
    opts.change === 'upgrade'
      ? `A mudança vale imediatamente${opts.creditsDelta && opts.creditsDelta > 0 ? ` e ${opts.creditsDelta} créditos já foram adicionados à sua conta` : ''}. A diferença proporcional do ciclo atual foi cobrada no seu cartão.`
      : 'A mudança vale a partir da próxima renovação — até lá você mantém o preço e os créditos do plano atual.'
  await trySend(
    to,
    `Seu plano mudou para ${opts.planName}`,
    layout(
      `Plano alterado para ${opts.planName}`,
      `<p>Olá, ${name}.</p>
       <p>Confirmamos a alteração da sua assinatura para o plano <strong>${opts.planName}</strong>.</p>
       <p>${efeito}</p>
       <p>Se você não fez essa alteração, responda este e-mail imediatamente.</p>`,
    ),
  )
}

export async function sendPaymentFailedEmail(to: string, name: string): Promise<void> {
  const base = useRuntimeConfig().publicBaseUrl
  await trySend(
    to,
    'Não conseguimos cobrar sua assinatura',
    layout(
      'Pagamento não aprovado',
      `<p>Olá, ${name}.</p>
       <p>A cobrança da renovação da sua assinatura Lidimus não foi aprovada pelo seu banco ou cartão.</p>
       <p>Para não perder o acesso aos créditos do próximo ciclo, atualize sua forma de pagamento em
       <a href="${base}/conta/assinatura" style="color: #2e6e4e;">Minha conta → Assinatura → Gerenciar pagamento</a>.
       A cobrança será tentada novamente nos próximos dias.</p>`,
    ),
  )
}

export async function sendSubscriptionCanceledEmail(to: string, name: string): Promise<void> {
  const base = useRuntimeConfig().publicBaseUrl
  await trySend(
    to,
    'Sua assinatura foi cancelada',
    layout(
      'Assinatura cancelada',
      `<p>Olá, ${name}.</p>
       <p>Sua assinatura Lidimus foi cancelada. Os créditos que você já possui continuam válidos e podem ser usados normalmente.</p>
       <p>Se o cancelamento não foi feito por você, responda este e-mail imediatamente.</p>
       <p>Quando quiser voltar, é só assinar novamente em
       <a href="${base}/conta/assinatura" style="color: #2e6e4e;">Minha conta → Assinatura</a>.</p>`,
    ),
  )
}

export async function sendSubscriptionRenewedEmail(
  to: string,
  name: string,
  opts: { planName: string; credits: number },
): Promise<void> {
  const base = useRuntimeConfig().publicBaseUrl
  await trySend(
    to,
    `Assinatura renovada — ${opts.credits} créditos adicionados`,
    layout(
      'Assinatura renovada',
      `<p>Olá, ${name}.</p>
       <p>Sua assinatura do plano <strong>${opts.planName}</strong> foi renovada e
       <strong>${opts.credits} créditos</strong> foram adicionados à sua conta.</p>
       <p>Acompanhe seu saldo e histórico em
       <a href="${base}/conta/creditos" style="color: #2e6e4e;">Minha conta → Créditos</a>.</p>`,
    ),
  )
}

// Boas-vindas de quem acabou de assinar (20/12/2026). Até então o checkout não
// mandava e-mail nenhum, só a tela de sucesso. Este e-mail também diz o que o
// cadastro acrescentou: quem assinou direto da página de planos nunca viu os
// créditos de boas-vindas nem a análise grátis, e o texto vem do mesmo lugar
// que o do checkout e o da tela (shared/beneficioDoCadastro.ts).
export async function sendSubscriptionStartedEmail(
  to: string,
  name: string,
  opts: {
    planName: string
    creditsAdded: number
    beneficio: string
    incluiMatricula: boolean
    // Vaga de Membro Fundador dada por esta assinatura (null quando não é).
    fundadorNumero?: number | null
  },
): Promise<void> {
  const base = useRuntimeConfig().publicBaseUrl
  const fundador = opts.fundadorNumero
    ? `<p>Você é o <strong>Membro Fundador nº ${opts.fundadorNumero}</strong> da Lidimus: o desconto de
       50% vale enquanto a assinatura estiver ativa. Nos relatórios de matrícula, a avaliação de
       cada item leva o seu feedback direto para quem corrige o sistema.
       <a href="${base}/conta/fundador" style="color: #2e6e4e;">Ver a sua área de Membro Fundador</a>.</p>`
    : ''
  const comecar = opts.incluiMatricula
    ? `<p><a href="${base}/matriculas" style="color: #2e6e4e;">Analisar uma matrícula agora</a></p>`
    : `<p><a href="${base}/ferramentas" style="color: #2e6e4e;">Abrir as ferramentas</a></p>`
  await trySend(
    to,
    `Assinatura do ${opts.planName} confirmada`,
    layout(
      `Boas-vindas ao ${opts.planName}`,
      `<p>Olá, ${name}.</p>
       <p>Sua assinatura do plano <strong>${opts.planName}</strong> está ativa, e
       <strong>${opts.creditsAdded.toLocaleString('pt-BR')} créditos</strong> do plano já entraram na sua conta.</p>
       ${fundador}
       <p>${opts.beneficio}</p>
       ${comecar}
       <p>Acompanhe seu saldo e histórico em
       <a href="${base}/conta/creditos" style="color: #2e6e4e;">Minha conta → Créditos</a>.</p>`,
    ),
  )
}
