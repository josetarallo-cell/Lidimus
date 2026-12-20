// Vagas de Membro Fundador restantes, ao vivo (20/12/2026).
//
// A contagem é o argumento de venda da oferta ("restam 12 de 30"), então ela
// precisa andar enquanto a pessoa lê a página. Pergunta a cada 30 segundos,
// que é também a validade do cache do servidor: perguntar mais rápido só
// devolveria o mesmo número. Aba em segundo plano não pergunta; ao voltar,
// pergunta na hora.
//
// `atualizar: false` serve a quem só precisa do número uma vez (o modal BETA,
// presente em todas as páginas, não deve gerar uma consulta a cada 30 s).
export function useVagasFundador(opcoes: { atualizar?: boolean } = {}) {
  const { data, refresh } = useFetch<{ total: number; restantes: number }>('/api/fundador/vagas', {
    key: 'vagas-fundador',
    // O número não é segredo nem depende de sessão; vir já no HTML evita a
    // faixa nascer sem contagem e piscar quando ela chega.
    server: true,
  })

  if (opcoes.atualizar !== false && import.meta.client) {
    let timer: ReturnType<typeof setInterval> | null = null
    const perguntar = () => {
      if (document.visibilityState === 'visible') refresh()
    }
    onMounted(() => {
      timer = setInterval(perguntar, 30_000)
      document.addEventListener('visibilitychange', perguntar)
    })
    onBeforeUnmount(() => {
      if (timer) clearInterval(timer)
      document.removeEventListener('visibilitychange', perguntar)
    })
  }

  // Antes da resposta (navegação pelo cliente, que não espera o fetch), o
  // texto é o neutro "30 vagas": um "Restam 30 de 30" provisório piscava e
  // depois virava 29, visto no sandbox em 20/12/2026.
  const restantes = computed(() => data.value?.restantes ?? null)
  const total = computed(() => data.value?.total ?? FUNDADORES_VAGAS)
  return {
    restantes,
    total,
    esgotado: computed(() => restantes.value !== null && restantes.value <= 0),
    texto: computed(() =>
      restantes.value === null ? `${total.value} vagas` : vagasTxt(restantes.value, total.value),
    ),
  }
}
