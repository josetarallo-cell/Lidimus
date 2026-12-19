import type { InjectionKey, Ref } from 'vue'
import type { FeedbackSecao } from '@lidimus/db/feedback'

// Estado do feedback de um relatório de matrícula (Sócios Fundadores,
// 18/12/2026). A página cria uma vez e fornece por provide; os botões de cada
// item (BotaoApontar), o diálogo (ApontamentoDialogo) e a faixa de avaliação
// (AvaliacaoRelatorio) leem o mesmo estado, sem prop atravessando a prancha.
//
// Só no cliente (server: false): quem não é fundador recebe `habilitado:
// false` e a página não muda nada; o relatório não espera por isso para sair.

export type Apontamento = {
  id: string
  secao: string
  referencia: string | null
  categoria: string
  valorCorreto: string
  trechoDocumento: string | null
  impacto: string
  generaliza: string
  fundamento: string | null
  status: string
  statusRotulo: string
  respostaAoFundador: string | null
  editavel: boolean
  createdAt: string
}

export type Avaliacao = {
  id: string
  confianca: string | null
  tempoPoupado: string | null
  comentario: string | null
  updatedAt: string
}

type RespostaAvaliacao = {
  habilitado: boolean
  fundador: { numero: number } | null
  avaliacao: Avaliacao | null
  apontamentos: Apontamento[]
}

// O que o botão de um item passa para o diálogo.
export type AlvoApontamento = {
  secao: FeedbackSecao
  referencia: string | null
  // Como o lugar aparece para a pessoa: "Ato R-4", "Proprietário 2".
  rotulo: string
  // Presente quando o diálogo abre para corrigir um apontamento já enviado.
  apontamento?: Apontamento
}

export type CamposApontamento = {
  categoria: string
  valorCorreto: string
  trechoDocumento: string
  impacto: string
  generaliza: string
  fundamento: string
}

export function criarFeedbackRelatorio(jobId: Ref<string>) {
  const { data, refresh } = useFetch<RespostaAvaliacao>(() => `/api/jobs/${jobId.value}/avaliacao`, {
    server: false,
    key: `avaliacao-${jobId.value}`,
  })

  const habilitado = computed(() => data.value?.habilitado === true)
  const fundador = computed(() => data.value?.fundador ?? null)
  const avaliacao = computed(() => data.value?.avaliacao ?? null)
  const apontamentos = computed(() => data.value?.apontamentos ?? [])
  const alvo = ref<AlvoApontamento | null>(null)

  function abrir(a: AlvoApontamento) {
    alvo.value = a
  }
  function fechar() {
    alvo.value = null
  }

  function apontadosEm(secao: string, referencia: string | null) {
    return apontamentos.value.filter((a) => a.secao === secao && (a.referencia ?? null) === referencia).length
  }

  async function salvarAvaliacao(corpo: { confianca: string; tempoPoupado: string | null; comentario: string }) {
    await $fetch(`/api/jobs/${jobId.value}/avaliacao`, { method: 'PUT', body: corpo })
    await refresh()
  }

  async function enviarApontamento(campos: CamposApontamento) {
    const a = alvo.value
    if (!a) return
    if (a.apontamento) {
      await $fetch(`/api/apontamentos/${a.apontamento.id}`, { method: 'PATCH', body: campos })
    } else {
      await $fetch(`/api/jobs/${jobId.value}/apontamentos`, {
        method: 'POST',
        body: { ...campos, secao: a.secao, referencia: a.referencia },
      })
    }
    await refresh()
  }

  async function retirarApontamento(id: string) {
    await $fetch(`/api/apontamentos/${id}`, { method: 'DELETE' })
    await refresh()
  }

  return {
    habilitado,
    fundador,
    avaliacao,
    apontamentos,
    alvo,
    abrir,
    fechar,
    apontadosEm,
    salvarAvaliacao,
    enviarApontamento,
    retirarApontamento,
    recarregar: refresh,
  }
}

export type FeedbackRelatorio = ReturnType<typeof criarFeedbackRelatorio>
export const CHAVE_FEEDBACK: InjectionKey<FeedbackRelatorio> = Symbol('feedback-relatorio')

export function useFeedbackRelatorio(): FeedbackRelatorio | null {
  return inject(CHAVE_FEEDBACK, null)
}

// Mensagem do servidor quando houver (as rotas escrevem statusMessage em
// português, para o usuário), ou uma genérica.
export function mensagemDeErroFeedback(err: unknown, padrao: string): string {
  const e = err as { data?: { statusMessage?: string; message?: string }; statusMessage?: string }
  return e?.data?.statusMessage ?? e?.statusMessage ?? padrao
}
