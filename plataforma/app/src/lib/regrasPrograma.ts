import type { Dados, Direito, Parceiro, RegrasPrograma } from './tipos'
import { ehParceiroCliente } from './regras'

export const DIREITOS: { id: Direito; rotulo: string }[] = [
  { id: 'verCampanhas', rotulo: 'Visualizar campanhas' },
  { id: 'verRanking', rotulo: 'Visualizar ranking' },
  { id: 'indicar', rotulo: 'Realizar indicações' },
  { id: 'bonificacoes', rotulo: 'Receber bonificações financeiras' },
  { id: 'premiacoes', rotulo: 'Disputar as campanhas em aberto' },
  { id: 'manterNivel', rotulo: 'Manter o nível conquistado' },
]

export const regrasDe = (dados: Dados): RegrasPrograma => dados.regras

export type SituacaoParceiro = 'adimplente' | 'atencao' | 'inadimplente'

/**
 * Situação do parceiro cliente com o próprio consórcio (regra do Raul, 28/12/2026): conta parcelas sem pagar.
 * "atencao" tem parcela em aberto, mas abaixo do limite: vale tudo. O indicador não tem consórcio: é sempre "adimplente".
 */
export function situacaoPagamento(dados: Dados, p?: Parceiro | null) {
  const { parcelas: limite, direitos } = regrasDe(dados).inadimplencia
  const abertas = p && ehParceiroCliente(p) ? p.parcelasEmAberto.length : 0
  const situacao: SituacaoParceiro = !abertas ? 'adimplente' : abertas < limite ? 'atencao' : 'inadimplente'
  const pode = (d: Direito) => situacao !== 'inadimplente' || direitos[d]
  return { situacao, abertas, limite, pode }
}
