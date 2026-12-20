import { useDb } from '../../lib/db'
import { useStripe } from '../../lib/stripe'
import { vagasDeFundador } from '../../lib/vagasFundador'

// GET /api/fundador/vagas: quantas vagas de Membro Fundador restam.
//
// Pública: a página de planos e o modal BETA mostram a contagem a quem ainda
// não tem conta, e a atualizam enquanto a pessoa decide (20/12/2026). Só
// números, sem nada de quem ocupou as vagas.
export default defineEventHandler(async (event) => {
  setHeader(event, 'cache-control', 'no-store')
  return vagasDeFundador(useDb(), useStripe())
})
