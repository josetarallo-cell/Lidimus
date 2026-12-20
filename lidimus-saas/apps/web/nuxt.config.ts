export default defineNuxtConfig({
  devtools: { enabled: true },

  modules: ['@nuxt/ui'],

  // tokens.css primeiro: é gerado de design-system/tokens.json (`pnpm ds:tokens`)
  // e o lidimus.css apelida os tokens legados sobre ele.
  css: ['~/assets/css/tokens.css', '~/assets/css/lidimus.css'],

  app: {
    head: {
      htmlAttrs: { lang: 'pt-BR' },
      link: [{ rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
    },
  },

  // Fontes baixadas no build e servidas de /_fonts, nunca do CDN do Google.
  // Não é preferência de performance: o <link> para fonts.googleapis.com que
  // existia aqui mandava o IP de todo visitante anônimo da landing para um
  // servidor do Google nos EUA antes de qualquer clique — dado pessoal e
  // transferência internacional sem base legal declarada (LGPD, arts. 33-36).
  //
  // Uma família só desde o rebrand de 14/12/2026: o design system Lidimus usa
  // Exo 2 do título ao rótulo, variando peso (400 a 800) e tamanho. `global:
  // true` garante o @font-face mesmo quando o scanner não enxerga o uso — a
  // família chega às telas por `--font-texto` e pelos apelidos `--ld-font-*` e
  // `--font-*` (assets/css/lidimus.css), que ele não resolve.
  // A mono do código (docs da API, hashes) é a do sistema: não é marca.
  fonts: {
    families: [
      { name: 'Exo 2', provider: 'google', global: true, weights: [400, 500, 600, 700, 800] },
    ],
  },

  // O provider já é o servidor, mas o fallback deixava o navegador buscar
  // ícone faltante em api.iconify.design — mais uma origem de terceiro
  // disparando sem aviso. Ícone que não existir agora falha em silêncio, que é
  // o comportamento correto para quem desenha os SVGs à mão.
  icon: { fallbackToApi: false },

  runtimeConfig: {
    // Variáveis disponíveis apenas no servidor
    databaseUrl: process.env.DATABASE_URL,
    redisUrl: process.env.REDIS_URL,
    betterAuthSecret: process.env.BETTER_AUTH_SECRET,
    n8nCallbackSecret: process.env.N8N_CALLBACK_SECRET,
    publicBaseUrl: process.env.PUBLIC_BASE_URL,
    // Por onde o n8n volta à Lidimus: callbackUrl, fileUrl e skillBaseUrl.
    // Vazio = PUBLIC_BASE_URL (ver server/lib/urlDeRetorno.ts). Na VPS vale
    // http://web:3000 — n8n e web dividem a rede do compose.
    callbackBaseUrl: process.env.CALLBACK_BASE_URL || '',
    googleCloudSaKeyJson: process.env.GOOGLE_CLOUD_SA_KEY_JSON,
    gcsBucketName: process.env.GCS_BUCKET_NAME || 'lidimus-job-files',
    // 60 e não 20 desde que a tela envia lote: com teto de 10 arquivos por lote,
    // 20 por hora deixaria o cliente com dois envios e um 429 — o limite viraria
    // o gargalo em vez da proteção.
    uploadRateLimitPerHour: Number(process.env.UPLOAD_RATE_LIMIT_PER_HOUR || 60),
    // Teto próprio para a API pública: integração de lote legitimamente submete
    // mais que gente clicando na tela, então o limite do painel a estrangularia.
    apiRateLimitPerHour: Number(process.env.API_RATE_LIMIT_PER_HOUR || 120),
    maxUploadSizeMb: Number(process.env.MAX_UPLOAD_SIZE_MB || 50),
    // Teto de arquivos por lote. Não é só ergonomia: cada arquivo vira uma
    // execução do n8n, e a espera na fila conta para o watchdog de jobs presos
    // (STUCK_JOB_TIMEOUT_MINUTES). Subir este número exige refazer essa conta.
    maxBatchFiles: Number(process.env.MAX_BATCH_FILES || 10),
    // Teto do lote inteiro. O Nitro bufferiza o corpo da requisição em memória,
    // então 10 arquivos no limite individual de 50MB seriam 500MB no processo web.
    maxBatchTotalMb: Number(process.env.MAX_BATCH_TOTAL_MB || 120),
    stripeSecretKey: process.env.STRIPE_SECRET_KEY || '',
    stripeWebhookSecret: process.env.STRIPE_WEBHOOK_SECRET || '',
    // Código promocional dos Membros Fundadores (server/lib/vagasFundador.ts).
    // Produção e sandbox têm um LIDIMUS001 cada, na conta real e na área
    // restrita; a variável só existe para apontar para outro sem rebuild.
    stripeFundadorCodigo: process.env.STRIPE_FUNDADOR_CODIGO || 'LIDIMUS001',
    resendApiKey: process.env.RESEND_API_KEY || '',
    emailFrom: process.env.EMAIL_FROM || 'Lidimus <onboarding@resend.dev>',
    // Só ligar depois que o Resend estiver enviando de domínio verificado
    requireEmailVerification: process.env.REQUIRE_EMAIL_VERIFICATION === 'true',
    googleClientId: process.env.GOOGLE_CLIENT_ID || '',
    googleClientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    // Câmbio US$→R$ para o painel de custos (custo de modelos é cobrado em USD)
    usdBrlRate: Number(process.env.USD_BRL_RATE || 5.45),
    // Verificador de autenticidade (@lidimus/autenticidade): a consulta à ONR é
    // a única parte que depende de rede externa a um serviço não documentado —
    // desligada por padrão até confirmarmos estabilidade em produção. Todo o
    // resto do verificador (perícia do arquivo, selo, CNM) roda sempre.
    autenticidadeOnrEnabled: process.env.AUTENTICIDADE_ONR_ENABLED === 'true',

    // Variáveis disponíveis no cliente via useRuntimeConfig().public
    public: {
      appName: 'Lidimus',
      // Prazo do corretor de leitura, em minutos. A tela promete este número ao
      // usuário e quem o cumpre é o watchdog do worker (REVISAO_PRAZO_MINUTOS) —
      // mudar um sem o outro faz a tela mentir sobre quanto tempo ele tem.
      revisaoPrazoMinutos: Number(process.env.REVISAO_PRAZO_MINUTOS || 15),
    },
  },

  nitro: {
    experimental: {
      asyncContext: true,
    },
  },

  typescript: {
    strict: true,
  },
})
