// Feedback dos Sócios Fundadores: o que o servidor copia do job para dentro da
// avaliação e do apontamento (18/12/2026; docs/35-feedback-fundadores.md).
//
// Tudo aqui sai do job, nunca do corpo da requisição. O apontamento vira prova
// de um caso de regressão, e um "o relatório disse X" mandado pelo navegador
// poderia ser qualquer coisa. O cliente diz só ONDE (seção + referência); o QUE
// o relatório mostrou naquele lugar o servidor busca no próprio resultado.
//
// Funções puras, sem banco, para serem testadas com o resultado de um job real
// (feedbackRelatorio.test.ts).

import type { FeedbackSecao } from '@lidimus/db/feedback'
import { FEEDBACK_BLOCOS_ANALISE } from '@lidimus/db/feedback'

type Obj = Record<string, any>

function documentoDo(job: { result?: unknown }): Obj | null {
  const doc = (job.result as Obj | null | undefined)?.documento
  return doc && typeof doc === 'object' ? doc : null
}

// Cópia do job no momento da avaliação. É o que permite reproduzir o caso
// depois que o job mudar ou sumir: o PDF é apagado logo depois do OCR
// (server/lib/jobFile.ts), e o texto lido é o que sobra para medir uma correção
// contra ele — o mesmo texto que os scripts n8n-*-correcao.mjs usam de corpus.
export function montarContexto(job: {
  id: string
  createdAt?: Date | string | null
  completedAt?: Date | string | null
  result?: unknown
  stageData?: unknown
}): Record<string, unknown> {
  const doc = documentoDo(job)
  const cab: Obj = doc?.cabecalho ?? {}
  const integ: Obj = doc?.integridade ?? {}
  const sd: Obj = (job.stageData as Obj | null) ?? {}
  const revisao: Obj | undefined = sd.revisao

  return {
    jobId: job.id,
    analisadoEm: job.completedAt ?? job.createdAt ?? null,
    numeroMatricula: cab.numero_matricula ?? null,
    cartorio: cab.cartorio ?? null,
    cartorioCurto: cab.cartorio_curto ?? null,
    dataCertidao: cab.data_certidao ?? null,
    totalPaginas: doc?.metadados?.total_paginas ?? sd.ocr?.total_paginas ?? null,
    matriculaIncompleta: cab.matricula_incompleta === true,
    classificacaoRisco: doc?.parecer?.classificacao_risco ?? cab.classificacao_risco ?? null,
    totalAtos: doc?.historico_atos?.total ?? null,
    totalOnusAtivos: doc?.onus?.total ?? null,
    integridade: {
      completo: integ.completo ?? null,
      causaProvavel: integ.causa_provavel ?? null,
      atosFaltantes: integ.atos_faltantes ?? [],
      atosApenasCitados: integ.atos_apenas_citados ?? [],
      avisosLeitura: integ.avisos_leitura ?? [],
    },
    // O corretor de leitura: se a pessoa já corrigiu trechos, o erro que ela
    // aponta agora não é o mesmo que o OCR cometeu. Só as correções — os
    // recortes de imagem ficam de fora.
    corretorDeLeitura: revisao
      ? {
          desfecho: revisao.desfecho ?? null,
          correcoes: Array.isArray(revisao.correcoes) ? revisao.correcoes : [],
        }
      : null,
    textoOcr: typeof sd.ocr?.texto_ocr === 'string' ? sd.ocr.texto_ocr : null,
  }
}

// O item como o relatório o mostrou. Devolve `undefined` quando a referência
// não existe no relatório — a rota responde 400, porque apontar um ato que o
// relatório não tem é sinal de tela velha ou de requisição forjada. (Falta de
// ato se aponta na seção, sem referência.)
export function itemDoRelatorio(
  job: { result?: unknown; stageData?: unknown },
  secao: FeedbackSecao,
  referencia: string | null,
): unknown {
  const doc = documentoDo(job)
  if (!doc) return secao === 'geral' && !referencia ? null : undefined

  const porSequencia = (lista: unknown) =>
    Array.isArray(lista) ? lista.find((a: Obj) => String(a?.sequencia) === referencia) : undefined

  switch (secao) {
    case 'geral':
      return referencia ? undefined : null
    case 'cabecalho': {
      if (referencia) return undefined
      // O selo em HTML é apresentação pronta, não dado.
      const { badge_risco_html: _selo, ...cab } = doc.cabecalho ?? {}
      return cab
    }
    case 'imovel':
      return referencia ? undefined : (doc.imovel ?? null)
    case 'conclusao':
      if (referencia) return undefined
      return {
        classificacao_risco: doc.parecer?.classificacao_risco ?? null,
        texto: doc.parecer?.texto ?? null,
      }
    case 'analise': {
      if (!referencia) return doc.analise_juridica ?? null
      if (!(referencia in FEEDBACK_BLOCOS_ANALISE)) return undefined
      const bloco = doc.analise_juridica?.[referencia]
      return bloco ?? undefined
    }
    case 'proprietarios': {
      if (!referencia) return doc.proprietarios?.lista ?? []
      // "pc-2" é o promitente comprador nº 2; "2" é o proprietário nº 2.
      const promitente = referencia.startsWith('pc-')
      const ordem = promitente ? referencia.slice(3) : referencia
      const lista = promitente ? doc.proprietarios?.promissarios?.lista : doc.proprietarios?.lista
      return Array.isArray(lista) ? lista.find((p: Obj) => String(p?.ordem) === ordem) : undefined
    }
    case 'atos':
      if (!referencia) {
        // "Falta um ato": o que importa é a lista do que o relatório leu.
        const lista = Array.isArray(doc.historico_atos?.lista) ? doc.historico_atos.lista : []
        return { total: doc.historico_atos?.total ?? lista.length, sequencias: lista.map((a: Obj) => a?.sequencia) }
      }
      return porSequencia(doc.historico_atos?.lista)
    case 'onus':
      if (!referencia) {
        const lista = Array.isArray(doc.onus?.ativos) ? doc.onus.ativos : []
        return { total: doc.onus?.total ?? lista.length, sequencias: lista.map((a: Obj) => a?.sequencia) }
      }
      return porSequencia(doc.onus?.ativos)
    case 'autenticidade': {
      if (referencia) return undefined
      const r = (job.stageData as Obj | null)?.autenticidade?.resultado
      return r ?? undefined
    }
    default:
      return undefined
  }
}
