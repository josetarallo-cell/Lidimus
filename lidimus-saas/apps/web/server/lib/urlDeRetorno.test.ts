import { describe, expect, it } from 'vitest'
import { baseDeRetorno, callbackDoN8n } from './urlDeRetorno'

describe('baseDeRetorno', () => {
  it('usa o CALLBACK_BASE_URL quando existe', () => {
    expect(baseDeRetorno({ callbackBaseUrl: 'http://web:3000', publicBaseUrl: 'https://lidimus.com.br' }))
      .toBe('http://web:3000')
  })

  it('cai no PUBLIC_BASE_URL quando o CALLBACK_BASE_URL está vazio', () => {
    // O compose mapeia NUXT_CALLBACK_BASE_URL: ${CALLBACK_BASE_URL:-}, então
    // "não configurado" chega como string vazia, não como undefined.
    expect(baseDeRetorno({ callbackBaseUrl: '', publicBaseUrl: 'https://lidimus.gvlar.com.br' }))
      .toBe('https://lidimus.gvlar.com.br')
    expect(baseDeRetorno({ callbackBaseUrl: '   ', publicBaseUrl: 'http://host.docker.internal:3100' }))
      .toBe('http://host.docker.internal:3100')
    expect(baseDeRetorno({ publicBaseUrl: 'https://lidimus.com.br' })).toBe('https://lidimus.com.br')
  })

  it('tira a barra final para não montar //api', () => {
    expect(callbackDoN8n({ callbackBaseUrl: 'http://web:3000/' }))
      .toBe('http://web:3000/api/webhooks/n8n-callback')
  })
})
