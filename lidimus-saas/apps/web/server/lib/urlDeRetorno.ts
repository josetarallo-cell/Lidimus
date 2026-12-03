// O endereço pelo qual o n8n volta ao Lidimus: o `callbackUrl` que ele chama ao
// terminar uma etapa, o `fileUrl` de onde baixa o PDF e o `skillBaseUrl` de onde
// lê as skills. Nenhum dos três chega ao navegador do cliente.
//
// Até a VPS era sempre o PUBLIC_BASE_URL, porque o n8n morava em outra máquina
// lógica (outro compose, outro túnel) e só alcançava o Lidimus pelo domínio
// público. Na VPS os dois dividem a rede do compose, e CALLBACK_BASE_URL aponta
// para `http://web:3000`. Isso traz duas coisas:
//
// - a ida e volta deixa de sair para a internet, passar pelo Caddy e pelo TLS;
// - a troca de domínio deixa de afetar jobs em andamento: um job enviado antes
//   da troca carrega no payload a URL de retorno daquele momento, e se ela fosse
//   o domínio velho o callback ia bater num redirecionamento — que o n8n não
//   segue em POST.
//
// Vazio cai no PUBLIC_BASE_URL — é o caso da produção local de antes da virada e
// do sandbox, onde o PUBLIC_BASE_URL já é o endereço que o n8n alcança.
export function baseDeRetorno(config: { callbackBaseUrl?: string; publicBaseUrl?: string }): string {
  const base = (config.callbackBaseUrl || '').trim() || (config.publicBaseUrl || '').trim()
  return base.replace(/\/+$/, '')
}

export function callbackDoN8n(config: { callbackBaseUrl?: string; publicBaseUrl?: string }): string {
  return `${baseDeRetorno(config)}/api/webhooks/n8n-callback`
}
