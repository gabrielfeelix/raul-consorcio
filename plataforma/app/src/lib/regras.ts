import type { Acesso, Bonificacao, Campanha, Contrato, Dados, Etapa, EtapaPaga, Funcao, Indicacao, Nivel, Parceiro, Permissoes, SituacaoPagamento, Tela, TipoBem } from './tipos'

export const ETAPAS: { id: Etapa; rotulo: string; rotuloParceiro: string; descricao: string }[] = [
  { id: 'nova', rotulo: 'Novas', rotuloParceiro: 'Recebida', descricao: 'Chegou e ainda não teve contato' },
  { id: 'contato', rotulo: 'Em contato', rotuloParceiro: 'Raul fez contato', descricao: 'Primeira conversa em andamento' },
  { id: 'sem_resposta', rotulo: 'Sem resposta', rotuloParceiro: 'Aguardando resposta', descricao: 'Tentou contato e a pessoa não respondeu' },
  { id: 'negociacao', rotulo: 'Em negociação', rotuloParceiro: 'Em negociação', descricao: 'Montando a proposta' },
  { id: 'fechado', rotulo: 'Contrato fechado', rotuloParceiro: 'Contrato fechado', descricao: 'Bonificação agendada' },
  { id: 'pago', rotulo: 'Bonificação paga', rotuloParceiro: 'Bonificação recebida', descricao: 'Parceiro já recebeu' },
  { id: 'perdido', rotulo: 'Perdido', rotuloParceiro: 'Não avançou', descricao: 'Desistiu ou não era o momento' },
]

export const ETAPA_POR_ID = Object.fromEntries(ETAPAS.map((e) => [e.id, e])) as Record<Etapa, (typeof ETAPAS)[number]>

/** Ordem usada no passo a passo que o parceiro vê. */
export const TRILHA_PARCEIRO: Etapa[] = ['nova', 'contato', 'negociacao', 'fechado', 'pago']

export const TIPOS_BEM: { id: TipoBem; rotulo: string }[] = [
  { id: 'imovel', rotulo: 'Imóvel' },
  { id: 'veiculo', rotulo: 'Carro' },
  { id: 'moto', rotulo: 'Moto' },
  { id: 'pesados', rotulo: 'Pesados' },
  { id: 'servicos', rotulo: 'Serviços' },
  { id: 'outro', rotulo: 'Outro' },
]

export function fechouContrato(i: Indicacao) {
  return i.etapa === 'fechado' || i.etapa === 'pago'
}

export function niveisOrdenados(niveis: Nivel[]) {
  return [...niveis].sort((a, b) => a.minFechadas - b.minFechadas)
}

/** Pessoas indicadas que contrataram. */
export function fechadasDoParceiro(dados: Dados, parceiroId: string) {
  return dados.indicacoes.filter((i) => i.parceiroId === parceiroId && fechouContrato(i)).length
}

/** Conversões que valem para o nível: as reais mais as creditadas numa concessão. */
export function pontosNivel(dados: Dados, parceiroId: string) {
  return fechadasDoParceiro(dados, parceiroId) + (dados.parceiros.find((p) => p.id === parceiroId)?.conversoesCreditadas ?? 0)
}

export function nivelPorFechadas(niveis: Nivel[], fechadas: number): Nivel {
  const ord = niveisOrdenados(niveis)
  let atual = ord[0]
  for (const n of ord) if (fechadas >= n.minFechadas) atual = n
  return atual
}

export function progressoNivel(niveis: Nivel[], fechadas: number) {
  const ord = niveisOrdenados(niveis)
  const atual = nivelPorFechadas(niveis, fechadas)
  const idx = ord.findIndex((n) => n.id === atual.id)
  const proximo = ord[idx + 1]
  if (!proximo) return { atual, proximo: undefined, faltam: 0, pct: 100, indice: idx }
  const faltam = proximo.minFechadas - fechadas
  // Progresso rumo ao próximo nível sobre o total acumulado (6 de 10), para a barra não zerar ao subir.
  const pct = (fechadas / proximo.minFechadas) * 100
  return { atual, proximo, faltam, pct, indice: idx }
}

/**
 * Parceiro cliente x parceiro indicador (Raul, 13/12/2026).
 * Cliente é quem já comprou um consórcio com o Raul (tem `clienteDesde`): só ele vê campanhas,
 * ranking, premiações, presentes, experiências e os benefícios do nível. O indicador entra para
 * indicar e acompanhar — indica, vê bonificações e pagamentos, e evolui de nível normalmente.
 */
export function ehParceiroCliente(p?: Parceiro | null): boolean {
  if (!p) return false
  // exceção do Raul: indicador com campanha liberada individualmente também vê a área de campanhas
  if (p.campanhasLiberadas?.length) return true
  // cancelou o consórcio: volta a ser só indicador (Raul, 14/12). Quitou: segue vendo as campanhas em que já estava.
  return Boolean(p.clienteDesde) && p.consorcio !== 'cancelado'
}

export function nivelDoParceiro(dados: Dados, parceiroId: string) {
  return progressoNivel(dados.niveis, pontosNivel(dados, parceiroId))
}

/** Valor base para bonificação: valor do contrato fechado, senão o crédito informado. */
export function baseComissao(i: Indicacao) {
  return i.valorContrato ?? i.credito ?? 0
}

/** Bonificação padrão do nível, sem o adicional de recorrência. */
export function comissao(nivel: Nivel, valorCarta: number) {
  return Math.round((valorCarta / 100_000) * nivel.valorPor100k * 100) / 100
}

export function nivelDaIndicacao(dados: Dados, i: Indicacao): Nivel | undefined {
  if (!i.parceiroId) return undefined
  if (i.nivelNoFechamento) {
    const n = dados.niveis.find((x) => x.id === i.nivelNoFechamento)
    if (n) return n
  }
  return nivelDoParceiro(dados, i.parceiroId).atual
}

/** Uma etapa de pagamento de uma bonificação (cada contrato paga em mais de uma vez). */
export interface Pagamento {
  id: string
  indicacao: Indicacao
  parceiro: Parceiro
  contrato: Contrato
  bonificacao: Bonificacao
  etapa: EtapaPaga
  /** Em quantas vezes esta bonificação é paga. */
  de: number
  nivel: Nivel
  valor: number
  previsto: string
  pagoEm?: string
  pago: boolean
  situacao: SituacaoPagamento
}

/** Tudo que foi ou vai ser pago. O que caiu junto com um contrato cancelado fica de fora. */
export function pagamentos(dados: Dados): Pagamento[] {
  const parceiros = new Map(dados.parceiros.map((p) => [p.id, p]))
  const niveis = new Map(dados.niveis.map((n) => [n.id, n]))
  const lista: Pagamento[] = []
  for (const indicacao of dados.indicacoes) {
    const parceiro = indicacao.parceiroId ? parceiros.get(indicacao.parceiroId) : undefined
    if (!parceiro) continue
    for (const contrato of indicacao.contratos)
      for (const bonificacao of contrato.bonificacoes) {
        const nivel = niveis.get(bonificacao.nivelId)
        if (!nivel) continue
        for (const etapa of bonificacao.pagamentos) {
          if (etapa.situacao === 'cancelado') continue
          lista.push({ id: etapa.id, indicacao, parceiro, contrato, bonificacao, etapa, de: bonificacao.pagamentos.length, nivel, valor: etapa.valor, previsto: etapa.previstoEm, pagoEm: etapa.pagoEm, pago: etapa.situacao === 'pago', situacao: etapa.situacao })
        }
      }
  }
  return lista.sort((a, b) => a.previsto.localeCompare(b.previsto))
}

export const SITUACAO_PAGAMENTO: Record<SituacaoPagamento, { rotulo: string; tom: 'ok' | 'warn' | 'danger' | 'neutro' }> = {
  aguardando: { rotulo: 'Aguardando a parcela', tom: 'neutro' },
  liberado: { rotulo: 'Liberado', tom: 'warn' },
  suspenso: { rotulo: 'Suspenso', tom: 'danger' },
  pago: { rotulo: 'Pago', tom: 'ok' },
  cancelado: { rotulo: 'Cancelado', tom: 'neutro' },
}

/** Quanto a indicação vale para o parceiro: o valor do banco se já tem contrato, senão a estimativa pelo nível atual. */
export function previsaoParaIndicacao(dados: Dados, i: Indicacao) {
  const nivel = nivelDaIndicacao(dados, i)
  if (!nivel) return undefined
  const bonificacoes = i.contratos.flatMap((c) => c.bonificacoes)
  if (!bonificacoes.length) return { nivel, valor: comissao(nivel, baseComissao(i)), manual: false, previsto: undefined, etapas: [] as EtapaPaga[] }
  const etapas = bonificacoes.flatMap((b) => b.pagamentos).filter((e) => e.situacao !== 'cancelado').sort((a, b) => a.previstoEm.localeCompare(b.previstoEm))
  return {
    nivel,
    valor: etapas.reduce((s, e) => s + e.valor, 0),
    manual: bonificacoes.some((b) => b.manual),
    previsto: etapas.find((e) => e.situacao !== 'pago')?.previstoEm,
    etapas,
  }
}

/* ---------------- Período do dashboard ---------------- */

export type Periodo = 'hoje' | '7d' | '30d' | '90d' | 'ano'

export const PERIODOS: { id: Periodo; rotulo: string; curto: string }[] = [
  { id: 'hoje', rotulo: 'Hoje', curto: 'Hoje' },
  { id: '7d', rotulo: 'Últimos 7 dias', curto: '7 dias' },
  { id: '30d', rotulo: 'Últimos 30 dias', curto: '30 dias' },
  { id: '90d', rotulo: 'Últimos 90 dias', curto: '90 dias' },
  { id: 'ano', rotulo: 'Este ano', curto: 'Ano' },
]

export function inicioPeriodo(p: Periodo, agora = new Date()) {
  const d = new Date(agora)
  d.setHours(0, 0, 0, 0)
  if (p === 'hoje') return d
  if (p === 'ano') return new Date(agora.getFullYear(), 0, 1)
  const dias = p === '7d' ? 6 : p === '30d' ? 29 : 89
  d.setDate(d.getDate() - dias)
  return d
}

/** Período anterior de mesmo tamanho, para comparar. */
export function periodoAnterior(p: Periodo, agora = new Date()) {
  const ini = inicioPeriodo(p, agora)
  const dur = agora.getTime() - ini.getTime()
  return { de: new Date(ini.getTime() - dur), ate: ini }
}

export function dentro(iso: string | undefined, de: Date, ate: Date = new Date()) {
  if (!iso) return false
  const t = new Date(iso).getTime()
  return t >= de.getTime() && t <= ate.getTime()
}

/* ---------------- Formatação ---------------- */

const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })
const brlCentavos = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
/** Centavos só aparecem quando existem. */
export const reais = (v: number) => (Math.round(v * 100) % 100 === 0 ? brl : brlCentavos).format(v)

export function reaisCurto(v: number) {
  if (v >= 1_000_000) return `R$ ${(v / 1_000_000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mi`
  if (v >= 1_000) return `R$ ${(v / 1_000).toLocaleString('pt-BR', { maximumFractionDigits: 0 })} mil`
  return reais(v)
}

export function data(iso?: string) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }).replace('.', '')
}

export function dataCurta(iso?: string) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '')
}

export function haQuanto(iso: string, agora = new Date()) {
  const s = Math.round((agora.getTime() - new Date(iso).getTime()) / 1000)
  if (s < 60) return 'agora'
  const m = Math.round(s / 60)
  if (m < 60) return `há ${m} min`
  const h = Math.round(m / 60)
  if (h < 24) return `há ${h} h`
  const d = Math.round(h / 24)
  if (d === 1) return 'ontem'
  if (d < 30) return `há ${d} dias`
  const me = Math.round(d / 30)
  return me === 1 ? 'há 1 mês' : `há ${me} meses`
}

export function diasAte(iso: string, agora = new Date()) {
  const a = new Date(agora)
  a.setHours(0, 0, 0, 0)
  const b = new Date(iso)
  b.setHours(0, 0, 0, 0)
  return Math.round((b.getTime() - a.getTime()) / 86_400_000)
}

export function iniciais(nome: string) {
  const p = nome.trim().split(/\s+/)
  return ((p[0]?.[0] ?? '') + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase()
}

export function primeiroNome(nome: string) {
  return nome.trim().split(/\s+/)[0]
}

export function soDigitos(t: string) {
  return t.replace(/\D/g, '')
}

export function linkWhatsApp(telefone: string, texto?: string) {
  let n = soDigitos(telefone)
  if (n.length <= 11) n = '55' + n
  return `https://wa.me/${n}${texto ? `?text=${encodeURIComponent(texto)}` : ''}`
}

export function formatarTelefone(t: string) {
  const n = soDigitos(t).slice(-11)
  if (n.length === 11) return `(${n.slice(0, 2)}) ${n.slice(2, 7)}-${n.slice(7)}`
  if (n.length === 10) return `(${n.slice(0, 2)}) ${n.slice(2, 6)}-${n.slice(6)}`
  return t
}

export function novoId(prefixo = 'id') {
  return `${prefixo}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-3)}`
}

export function plural(n: number, um: string, varios: string) {
  return `${n} ${n === 1 ? um : varios}`
}

/** Ilustração efetiva do nível (medalha, e troféu no topo da escada). */
export function ilustracaoDoNivel(niveis: Nivel[], nivel: Nivel) {
  if (nivel.ilustracao) return nivel.ilustracao
  const ord = niveisOrdenados(niveis)
  return ord[ord.length - 1]?.id === nivel.id ? 'trofeu' : 'medalha'
}

/* ---------------- Campanhas ---------------- */

export type StatusCampanha = 'rascunho' | 'ativa' | 'agendada' | 'encerrada'

export function statusCampanha(c: Campanha, agora = new Date()): StatusCampanha {
  if (!c.publicadaEm) return 'rascunho'
  if (new Date(c.fim) < agora) return 'encerrada'
  if (new Date(c.inicio) > agora) return 'agendada'
  return 'ativa'
}

/** Campanhas que valem para o nível (vazio = todos), sem as encerradas, ativas primeiro. */
export function campanhasDoNivel(campanhas: Campanha[], nivelId: string, agora = new Date()) {
  return campanhas
    .filter((c) => !['encerrada', 'rascunho'].includes(statusCampanha(c, agora)) && (c.niveis.length === 0 || c.niveis.includes(nivelId)))
    .sort((a, b) => a.inicio.localeCompare(b.inicio))
}

/* ---------------- "Se você estivesse no próximo nível" ---------------- */

/** Bonificação desta indicação se o parceiro estivesse nos níveis acima do nível usado nela. */
export function comissaoNosProximos(dados: Dados, i: Indicacao) {
  const nivel = nivelDaIndicacao(dados, i)
  if (!nivel || !i.parceiroId) return []
  // não mostra "se fosse Ouro" para quem já é Ouro
  const piso = Math.max(nivel.minFechadas, nivelDoParceiro(dados, i.parceiroId).atual.minFechadas)
  const base = baseComissao(i)
  return niveisOrdenados(dados.niveis)
    .filter((n) => n.minFechadas > piso)
    .map((n) => ({ nivel: n, valor: comissao(n, base) }))
}

/** Publicada nos últimos 7 dias. */
export function campanhaNova(c: Campanha, agora = new Date()) {
  if (!c.publicadaEm) return false
  const d = -diasAte(c.publicadaEm, agora)
  return d >= 0 && d <= 7 && statusCampanha(c, agora) !== 'encerrada'
}

/** Selo curto do cartão: "Nova", "Termina em 5 dias", "Começa em 26 dias", "Encerrada". */
export function seloCampanha(c: Campanha, agora = new Date()): { texto: string; tom: 'ok' | 'aviso' | 'neutro' | 'nova' } {
  const st = statusCampanha(c, agora)
  if (st === 'rascunho') return { texto: 'Rascunho', tom: 'neutro' }
  if (st === 'encerrada') return { texto: 'Encerrada', tom: 'neutro' }
  if (st === 'agendada') {
    const d = diasAte(c.inicio, agora)
    return { texto: d <= 1 ? 'Começa amanhã' : `Começa em ${d} dias`, tom: 'neutro' }
  }
  const d = diasAte(c.fim, agora)
  if (d <= 7) return { texto: d <= 0 ? 'Termina hoje' : d === 1 ? 'Termina amanhã' : `Termina em ${d} dias`, tom: 'aviso' }
  if (campanhaNova(c, agora)) return { texto: 'Nova', tom: 'nova' }
  return { texto: `Ativa até ${dataCurta(c.fim)}`, tom: 'ok' }
}

/** Ordem de destaque para o parceiro: a ativa mais urgente (termina em até 7 dias), depois a mais nova, depois as agendadas. */
export function ordenarParaDestaque(campanhas: Campanha[], agora = new Date()) {
  const peso = (c: Campanha) => {
    const st = statusCampanha(c, agora)
    if (st === 'ativa' && diasAte(c.fim, agora) <= 7) return 0
    if (st === 'ativa') return 1
    if (st === 'agendada') return 2
    return 3
  }
  return [...campanhas].sort((a, b) => peso(a) - peso(b) || (peso(a) === 0 ? a.fim.localeCompare(b.fim) : (b.publicadaEm ?? '').localeCompare(a.publicadaEm ?? '')))
}

/** Campanhas que o parceiro vê (do nível dele ou de todos), incluindo encerradas. */
export function campanhasDoParceiro(campanhas: Campanha[], nivelId: string) {
  return campanhas.filter((c) => c.niveis.length === 0 || c.niveis.includes(nivelId))
}

/* ---------------- Permissões ---------------- */

export const TELAS: { id: Tela; rotulo: string; ver: string; editar: string }[] = [
  { id: 'inicio', rotulo: 'Início', ver: 'Vê o painel com os números do mês', editar: 'Escolhe os blocos do painel' },
  { id: 'indicacoes', rotulo: 'Indicações', ver: 'Vê o quadro e a ficha de cada indicação', editar: 'Move de etapa, registra conversas e fechamentos' },
  { id: 'parceiros', rotulo: 'Parceiros', ver: 'Vê a lista e a ficha dos parceiros', editar: 'Convida parceiros e edita os dados deles' },
  { id: 'pagamentos', rotulo: 'Pagamentos', ver: 'Vê as bonificações a pagar e pagas', editar: 'Marca como paga e ajusta valores' },
  { id: 'relatorios', rotulo: 'Relatórios', ver: 'Vê os relatórios e exporta planilhas', editar: 'Vê os relatórios e exporta planilhas' },
  { id: 'campanhas', rotulo: 'Campanhas', ver: 'Vê as campanhas e as sugestões', editar: 'Cria, edita e exclui campanhas' },
  { id: 'premios', rotulo: 'Níveis e prêmios', ver: 'Vê os níveis e as bonificações', editar: 'Edita níveis, bonificações e prazos' },
  { id: 'admin', rotulo: 'Administração', ver: 'Vê usuários e acessos', editar: 'Cria usuários, troca senhas e permissões' },
]

export const FUNCOES: { id: Funcao; rotulo: string; descricao: string }[] = [
  { id: 'admin', rotulo: 'Administrador', descricao: 'Vê e edita tudo, inclusive a Administração' },
  { id: 'equipe', rotulo: 'Equipe', descricao: 'Acompanha parceiros e trabalha as indicações' },
  { id: 'financeiro', rotulo: 'Financeiro', descricao: 'Cuida dos pagamentos de bonificação' },
]

export function acessoDe(permissoes: Permissoes | undefined, funcao: Funcao, tela: Tela): Acesso {
  if (funcao === 'admin') return 'editar'
  return permissoes?.[funcao]?.[tela] ?? 'nenhum'
}

const POSICOES = (n: number) => (n === 1 ? 'Quem mais converter ganha' : `Os ${n} que mais converterem ganham`)

/** A regra em uma frase: "Os 3 que mais converterem ganham, a partir de 6 conversões". */
export function regraCampanha(c: Campanha) {
  return POSICOES(c.ganhadores) + (c.minConversoes > 1 ? `, a partir de ${c.minConversoes} conversões` : '')
}
