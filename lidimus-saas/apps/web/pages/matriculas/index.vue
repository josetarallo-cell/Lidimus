<script setup lang="ts">
import type { ErroUpload } from '~/composables/useUploadErro'

useHead({ title: 'Analisar matrícula — Lidimus' })

const { data: acesso } = await useAcesso()
const liberado = computed(() => acesso.value?.podeMatricula !== false)
const semPlano = computed(() => !acesso.value?.ferramentas?.includes('matricula'))
const avulsos = computed(() => acesso.value?.avulsosMatricula ?? 0)
const viaAvulso = computed(() => semPlano.value && avulsos.value > 0)
// A ordem é a mesma do servidor (escolherViaMatricula em server/lib/planAccess.ts):
// desde 20/12/2026 a cortesia vem antes do plano e das avulsas num envio de um
// documento, então quem assina também vê a primeira análise como por nossa conta.
const viaCortesia = computed(() => (acesso.value?.cortesiasMatricula ?? 0) > 0)
// A cortesia é a única via: sem plano e sem avulsa, o envio é de um arquivo só,
// porque um lote seria recusado. Com plano ou avulsa, o lote continua aberto e
// sai deles.
const soCortesia = computed(() => viaCortesia.value && semPlano.value && avulsos.value === 0)

const MAX_ARQUIVOS = 10

// Corretor de leitura: a conferência dos trechos duvidosos antes da análise.
// Marcado por padrão — é o comportamento que o painel sempre teve, e quem não
// reparar no controle não perde precisão de leitura.
const CHAVE_CORRETOR = 'ld_corretor_leitura'
const corretor = ref(true)

// A leitura fica no onMounted, e não no setup: o SSR não tem localStorage, e ler
// antes da hidratação faria o HTML do servidor divergir do primeiro render do
// navegador. Guardamos só o desligamento, então chave ausente ou corrompida cai
// no padrão seguro.
onMounted(() => {
  try {
    if (localStorage.getItem(CHAVE_CORRETOR) === 'off') corretor.value = false
  } catch {
    // Navegador com armazenamento bloqueado: fica no padrão, sem quebrar a tela.
  }
})

watch(corretor, (ligado) => {
  try {
    localStorage.setItem(CHAVE_CORRETOR, ligado ? 'on' : 'off')
  } catch {
    // Idem: não poder lembrar a escolha não pode impedir o envio.
  }
})

const params = computed(() => ({
  incluirMemorial: true,
  incluirCroqui: false,
  corretorDeLeitura: corretor.value,
}))

const uploading = ref(false)
const progresso = ref<number | null>(null)
const erro = ref<ErroUpload | null>(null)

async function onSubmit(file: File) {
  uploading.value = true
  erro.value = null
  try {
    const form = new FormData()
    form.append('file', file)
    form.append('params', JSON.stringify(params.value))

    const { jobId } = await $fetch<{ jobId: string; custo: number; paginas: number }>(
      '/api/matriculas',
      { method: 'POST', body: form },
    )
    await navigateTo(`/matriculas/${jobId}`)
  } catch (err) {
    erro.value = mensagemDeErroDeUpload(err)
    uploading.value = false
  }
}

async function onSubmitLote(arquivos: File[]) {
  // Um arquivo só não é lote: mandar pela rota unitária mantém o destino de
  // sempre (a tela de espera daquele relatório) em vez de uma página de lote de um.
  if (arquivos.length === 1) return onSubmit(arquivos[0])

  uploading.value = true
  progresso.value = 0
  erro.value = null

  const form = new FormData()
  for (const f of arquivos) form.append('file', f)
  form.append('params', JSON.stringify(params.value))

  try {
    const { loteId } = await enviarComProgresso(form)
    await navigateTo(`/matriculas/lote/${loteId}`)
  } catch (err) {
    erro.value = mensagemDeErroDeUpload(err)
    uploading.value = false
    progresso.value = null
  }
}

type RespostaLote = { loteId: string; custoTotal: number }

// XMLHttpRequest e não $fetch: só ele expõe `upload.onprogress`, e dez PDFs
// subindo sem barra parecem uma tela travada. O erro é remontado no formato que
// mensagemDeErroDeUpload já entende ({ statusCode, data.statusMessage }).
function enviarComProgresso(form: FormData): Promise<RespostaLote> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', '/api/matriculas/lote')
    xhr.responseType = 'json'

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) progresso.value = Math.round((e.loaded / e.total) * 100)
    }

    xhr.onload = () => {
      const corpo = xhr.response as Record<string, unknown> | null
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(corpo as unknown as RespostaLote)
        return
      }
      reject({
        statusCode: xhr.status,
        data: { statusMessage: (corpo?.statusMessage as string) ?? (corpo?.message as string) },
      })
    }

    xhr.onerror = () => reject({ statusCode: 0 })
    xhr.send(form)
  })
}
</script>

<template>
  <div>
    <header class="pagina-cabecalho">
      <h1 class="titulo-1">Analisar matrícula</h1>
      <p v-if="soCortesia">
        Envie a certidão de matrícula em PDF e receba o relatório técnico estruturado: cadeia
        dominial, ônus, gravames e alertas de risco.
      </p>
      <p v-else>
        Envie a certidão de matrícula em PDF — uma ou até {{ MAX_ARQUIVOS }} de uma vez — e receba o
        relatório técnico estruturado de cada uma: cadeia dominial, ônus, gravames e alertas de
        risco.
      </p>
    </header>

    <section v-if="!liberado" class="ld-painel bloqueio">
      <p class="bloqueio-rotulo">Não incluída no seu plano</p>
      <h2 class="bloqueio-titulo">A análise de matrícula começa no Essencial</h2>
      <p class="bloqueio-texto">
        O plano Croqui cobre croqui, memorial descritivo e Detector. Para o relatório técnico —
        cadeia dominial, ônus, gravames e alertas de risco — assine o Essencial, com 5 matrículas
        por mês, ou compre uma análise avulsa quando precisar de uma só.
      </p>
      <div class="bloqueio-acoes">
        <NuxtLink to="/conta/assinatura" class="ld-btn ld-btn--primary">Ver o Essencial</NuxtLink>
        <NuxtLink to="/conta/creditos" class="ld-btn ld-btn--secondary">Comprar análise avulsa</NuxtLink>
      </div>
    </section>

    <template v-else>
      <p v-if="soCortesia" class="avulso-aviso" role="status">
        Sua primeira análise de matrícula é por nossa conta — ela não consome créditos, e o que
        você tem hoje continua inteiro para croqui, memorial e Detector. Vale para um documento;
        análise que falha não gasta a cortesia.
      </p>

      <p v-else-if="viaCortesia && !semPlano" class="avulso-aviso" role="status">
        Sua primeira análise de matrícula é por nossa conta — ela não consome os créditos do seu
        plano. Vale para um documento enviado sozinho; num envio de vários arquivos, todos saem do
        plano. Análise que falha não gasta a cortesia.
      </p>

      <p v-else-if="viaCortesia" class="avulso-aviso" role="status">
        Sua primeira análise de matrícula é por nossa conta — ela não gasta suas análises avulsas.
        Vale para um documento enviado sozinho; num envio de vários arquivos, cada um usa uma
        avulsa. Análise que falha não gasta a cortesia.
      </p>

      <p v-else-if="viaAvulso" class="avulso-aviso" role="status">
        Você tem {{ acesso?.avulsosMatricula }}
        {{ acesso?.avulsosMatricula === 1 ? 'análise avulsa' : 'análises avulsas' }} — esta leitura
        consome uma delas. Análise que falha não é descontada.
      </p>

      <UploadCard
        title="Enviar certidões de matrícula"
        :description="
          soCortesia
            ? 'O PDF da certidão, digitalizada ou nato-digital. A leitura e a análise jurídica acontecem automaticamente.'
            : 'PDFs das certidões, digitalizadas ou nato-digitais. Podem ser várias de uma vez — a leitura e a análise jurídica de cada uma acontecem automaticamente.'
        "
        accept=".pdf,application/pdf"
        :uploading="uploading"
        :progresso="progresso"
        :custo-por-pagina="8"
        :custo-base="83"
        :isento="viaCortesia"
        :multiple="!soCortesia"
        :max-arquivos="MAX_ARQUIVOS"
        @submit="onSubmit"
        @submit-lote="onSubmitLote"
      >
        <!-- O texto de ajuda fica fora do <label>: label aceita só conteúdo de
             frase, e um <p> dentro dele é HTML inválido (mesmo arranjo do
             campo de logradouro em /kml). -->
        <template #campos>
          <div class="ld-campo">
            <label class="campo-corretor">
              <input v-model="corretor" type="checkbox" :disabled="uploading" />
              <span>Conferir os trechos de leitura duvidosa antes da análise</span>
            </label>
            <p class="campo-ajuda">
              Marcado, a análise pausa e mostra o recorte da página para você emendar o que a
              leitura óptica não teve certeza — uma análise de cada vez, quando chegar a vez de
              cada arquivo. Desmarcado, a leitura segue direto para a análise jurídica e você não
              precisa ficar na tela. A maioria dos documentos não gera trecho nenhum.
            </p>
          </div>
        </template>
      </UploadCard>

      <p v-if="erro" class="ld-erro pagina-erro" role="alert">
        {{ erro.texto }}
        <NuxtLink v-if="erro.linkTo" :to="erro.linkTo" class="pagina-erro-link">{{ erro.linkLabel }}</NuxtLink>
      </p>
    </template>
  </div>
</template>

<style scoped>
.pagina-cabecalho {
  margin-bottom: var(--espaco-6);
}
.pagina-cabecalho h1 {
  margin: 0 0 var(--espaco-2);
  color: var(--texto);
  text-wrap: balance;
}
.pagina-cabecalho p {
  margin: 0;
  color: var(--texto-suave);
  font-size: 16px;
  line-height: 24px;
  max-width: 60ch;
}
.bloqueio {
  padding: var(--espaco-6);
  max-width: 62ch;
}
.bloqueio-rotulo {
  margin: 0 0 var(--espaco-1);
  font-size: 0.8125rem;
  color: var(--texto-suave);
}
.bloqueio-titulo {
  margin: 0 0 var(--espaco-2);
  font-family: var(--font-texto);
  font-weight: 600;
  font-size: 1.25rem;
  line-height: 1.25;
}
.bloqueio-texto {
  margin: 0 0 var(--espaco-6);
  font-size: 0.9375rem;
  line-height: 1.6;
  color: var(--texto-suave);
  text-wrap: pretty;
}
.bloqueio-acoes {
  display: flex;
  gap: var(--espaco-2);
  flex-wrap: wrap;
}

/* Mesmo tratamento dos avisos positivos do resto do painel (ver .retorno--ok
   em conta/assinatura.vue): filete e fundo do selo verde, sem faixa lateral. */
.avulso-aviso {
  margin: 0 0 var(--espaco-4);
  border: 1px solid var(--petroleo);
  border-radius: var(--raio-de-canto);
  background: color-mix(in srgb, var(--petroleo) 10%, var(--fundo-elevado));
  padding: 10px 14px;
  font-size: 0.875rem;
  line-height: 1.5;
  color: var(--marinho);
  max-width: 62ch;
}

/* Mesma anatomia do aceite dos Termos em auth/register.vue: caixa alinhada à
   primeira linha do texto, e o rótulo inteiro clicável. */
.campo-corretor {
  display: flex;
  align-items: flex-start;
  gap: var(--espaco-2);
  font-size: 0.875rem;
  line-height: 1.45;
  color: var(--texto);
  cursor: pointer;
}
.campo-corretor input {
  flex-shrink: 0;
  margin-top: 1px;
  width: 1rem;
  height: 1rem;
  accent-color: var(--petroleo);
  cursor: pointer;
}
.campo-corretor input:disabled {
  cursor: default;
}
/* Mesma regra do texto de ajuda do campo de logradouro em /kml — vive lá no
   escopo daquela página; no dia em que um terceiro campo precisar dela, vale
   promovê-la a .ld-campo-ajuda global. */
.campo-ajuda {
  margin: 0;
  font-size: 0.8125rem;
  line-height: 1.5;
  color: var(--texto-suave);
  max-width: 68ch;
}

.pagina-erro {
  margin-top: var(--espaco-4);
}
.pagina-erro-link {
  color: var(--perigo);
  font-weight: 600;
}
</style>
