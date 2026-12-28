import type { Dados, Direito, Parceiro, RegrasPrograma } from './tipos'
import { ehParceiroCliente } from './regras'

export const DIREITOS: { id: Direito; rotulo: string }[] = [
  { id: 'verCampanhas', rotulo: 'Visualizar campanhas' },
  { id: 'verRanking', rotulo: 'Visualizar ranking' },
  { id: 'indicar', rotulo: 'Realizar indicações' },
  { id: 'bonificacoes', rotulo: 'Receber bonificações financeiras' },
  { id: 'contarCampanhas', rotulo: 'Contabilizar indicações nas campanhas' },
  { id: 'premiacoes', rotulo: 'Conquistar premiações' },
  { id: 'manterNivel', rotulo: 'Manter o nível conquistado' },
]

export const regrasDe = (dados: Dados): RegrasPrograma => dados.regras

export type SituacaoParceiro = 'adimplente' | 'tolerancia' | 'inadimplente'

/**
 * Situação do parceiro cliente com o próprio consórcio: adimplente, em atraso dentro da tolerância
 * ou inadimplente (passou da tolerância). O indicador não tem consórcio: é sempre "adimplente" aqui.
 */
export function situacaoPagamento(dados: Dados, p?: Parceiro | null, hoje: Date = new Date()) {
  const regras = regrasDe(dados).inadimplencia
  if (!p || !ehParceiroCliente(p) || !p.parcelaVencidaDesde) return { situacao: 'adimplente' as SituacaoParceiro, dias: 0, tolerancia: regras.toleranciaDias, pode: (_: Direito) => true, suspensos: [] as typeof DIREITOS }
  const venc = new Date(p.parcelaVencidaDesde)
  venc.setHours(0, 0, 0, 0)
  const h = new Date(hoje)
  h.setHours(0, 0, 0, 0)
  const dias = Math.max(0, Math.round((h.getTime() - venc.getTime()) / 86_400_000))
  const situacao: SituacaoParceiro = dias > regras.toleranciaDias ? 'inadimplente' : 'tolerancia'
  const pode = (d: Direito) => (situacao === 'inadimplente' ? regras.direitos[d].depois : regras.direitos[d].tolerancia)
  return { situacao, dias, tolerancia: regras.toleranciaDias, pode, suspensos: DIREITOS.filter((d) => !pode(d.id)) }
}
