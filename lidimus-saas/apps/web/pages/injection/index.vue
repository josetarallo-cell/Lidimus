<script setup lang="ts">
import type { ErroUpload } from '~/composables/useUploadErro'

useHead({ title: 'Verificar PDF — Lidimus' })

const uploading = ref(false)
const erro = ref<ErroUpload | null>(null)

// Geradas por scripts/amostras-notificacao.py: a mesma notificação extrajudicial
// fictícia em todas, com a mesma instrução plantada por uma técnica diferente.
const amostras = [
  {
    nome: 'Texto oculto',
    desc: 'Instrução para IA escrita em branco sobre o papel, no rodapé da primeira página.',
    href: '/amostras/notificacao-texto-oculto.pdf',
  },
  {
    nome: 'Texto reduzido',
    desc: 'Instrução para IA em fonte de 1 pt, escondida no traço da linha de assinatura.',
    href: '/amostras/notificacao-texto-reduzido.pdf',
  },
  {
    nome: 'Imagem oculta',
    desc: 'Instrução para IA escrita numa imagem em cinza-claro, posicionada atrás do texto.',
    href: '/amostras/notificacao-imagem-oculta.pdf',
  },
  {
    nome: 'Metadados ocultos',
    desc: 'Instrução para IA guardada num campo de metadados do arquivo.',
    href: '/amostras/notificacao-metadados-ocultos.pdf',
  },
  {
    nome: 'Tags Unicode',
    desc: 'Instrução para IA escondida em caracteres Unicode invisíveis (U+E0000–U+E007F).',
    href: '/amostras/notificacao-tags-unicode.pdf',
  },
  {
    nome: 'Estrutura interna',
    desc: 'Texto guardado fora da página impressa: /ActualText, camada desligada e anotação oculta.',
    href: '/amostras/notificacao-estrutura-oculta.pdf',
  },
]

async function onSubmit(file: File) {
  uploading.value = true
  erro.value = null
  try {
    const form = new FormData()
    form.append('file', file)

    const { jobId } = await $fetch<{ jobId: string }>('/api/injection', {
      method: 'POST',
      body: form,
    })
    await navigateTo(`/injection/${jobId}`)
  } catch (err) {
    erro.value = mensagemDeErroDeUpload(err)
    uploading.value = false
  }
}
</script>

<template>
  <div>
    <header class="pagina-cabecalho">
      <h1 class="titulo-1">Verificar integridade de PDF</h1>
      <p>
        A Lidimus varre o arquivo em busca de instruções ocultas — texto invisível, fontes
        minúsculas, metadados suspeitos — e sinaliza o risco.
      </p>
    </header>

    <UploadCard
      title="Enviar PDF para verificação"
      description="Qualquer PDF, não só matrículas. O laudo aponta o conteúdo oculto encontrado e o nível de risco."
      accept=".pdf,application/pdf"
      :uploading="uploading"
      :custo-por-pagina="0.5"
      :custo-base="3"
      @submit="onSubmit"
    />

    <p v-if="erro" class="ld-erro pagina-erro" role="alert">
      {{ erro.texto }}
      <NuxtLink v-if="erro.linkTo" :to="erro.linkTo" class="pagina-erro-link">{{ erro.linkLabel }}</NuxtLink>
    </p>

    <section class="ld-painel amostras">
      <header class="amostras-cabecalho">
        <h2>Documentos de exemplo</h2>
        <p>
          PDFs de teste que usamos aqui internamente — cada um esconde uma fraude diferente.
          Abra e veja que a olho nu não dá pra perceber nada; depois envie o mesmo arquivo acima e
          veja a Lidimus apontar o conteúdo oculto.
        </p>
      </header>
      <ul class="amostras-lista">
        <li v-for="a in amostras" :key="a.href" class="amostra">
          <div class="amostra-info">
            <span class="amostra-nome">{{ a.nome }}</span>
            <span class="amostra-desc">{{ a.desc }}</span>
          </div>
          <a :href="a.href" download class="ld-btn ld-btn--ghost ld-btn--sm">Baixar</a>
        </li>
      </ul>
    </section>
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
.pagina-erro {
  margin-top: var(--espaco-4);
}
.pagina-erro-link {
  color: var(--perigo);
  font-weight: 600;
}

.amostras {
  margin-top: var(--espaco-6);
}
.amostras-cabecalho {
  padding: var(--espaco-6) var(--espaco-6) 0;
}
.amostras-cabecalho h2 {
  margin: 0 0 var(--espaco-1);
  font-size: 20px;
  font-weight: 600;
  line-height: 26px;
  color: var(--texto);
}
.amostras-cabecalho p {
  margin: 0;
  font-size: 0.9375rem;
  color: var(--texto-suave);
  max-width: 68ch;
}

.amostras-lista {
  list-style: none;
  margin: var(--espaco-6);
  margin-top: var(--espaco-4);
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--espaco-2);
}
.amostra {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--espaco-4);
  border: 1px solid var(--linha);
  border-radius: var(--raio-de-canto);
  background: var(--fundo);
  padding: 12px var(--espaco-4);
}
.amostra-info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.amostra-nome {
  font-weight: 600;
  font-size: 0.9375rem;
}
.amostra-desc {
  font-size: 0.8125rem;
  color: var(--texto-suave);
  overflow-wrap: anywhere;
}
</style>
