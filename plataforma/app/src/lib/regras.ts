import type { Acesso, Campanha, Dados, Etapa, Funcao, Indicacao, Nivel, Parceiro, Permissoes, Tela, TipoBem } from './tipos'

export const ETAPAS: { id: Etapa; rotulo: string; rotuloParceiro: string; descricao: string }[] = [
  { id: 'nova', rotulo: 'Novas', rotuloParceiro: 'Recebida', descricao: 'Chegou e ainda não teve contato' },
  { id: 'contato', rotulo: 'Em contato', rotuloParceiro: 'Raul fez contato', descricao: 'Primeira conversa em andamento' },
  { id: 'sem_resposta', rotulo: 'Sem resposta', rotuloParceiro: 'Aguardando resposta', descricao: 'Tentou contato e a pessoa não respondeu' },
  { id: 'negociacao', rotulo: 'Em negociação', rotuloParceiro: 'Em negociação', descricao: 'Montando a proposta' },
  { id: 'fechado', rotulo: 'Contrato fechado', rotuloParceiro: 'Contrato fechado', descricao: 'Comissão agendada' },
  { id: 'pago', rotulo: 'Comissão paga', rotuloParceiro: 'Comissão recebida', descricao: 'Parceiro já recebeu' },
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

export function fechadasDoParceiro(dados: Dados, parceiroId: string) {
  return dados.indicacoes.filter((i) => i.parceiroId === parceiroId && fechouContrato(i)).length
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

/* ---------------- Inadimplência e campanhas (regras do Raul, 14/12/2026) ---------------- */

const dia = (d: string | Date) => {
  const x = new Date(d)
  x.setHours(0, 0, 0, 0)
  return x
}

/** Tolerância de atraso em dias (Administração → Regras; padrão 31). */
export function toleranciaDias(dados: Dados) {
  return dados.regras?.inadimplencia?.toleranciaDias ?? 31
}

/**
 * Períodos em que as indicações do parceiro não contam para as campanhas: atrasos que passaram da tolerância,
 * os já regularizados e o atual. Valem do vencimento até a regularização (o atual, até hoje e adiante).
 */
export function periodosInadimplente(dados: Dados, p: Parceiro, hoje: Date = new Date()) {
  const tol = toleranciaDias(dados)
  const out: { de: Date; ate: Date | null }[] = []
  for (const x of p.inadimplencias ?? []) {
    const de = dia(x.de)
    const ate = dia(x.ate)
    if ((ate.getTime() - de.getTime()) / 86_400_000 > tol) out.push({ de, ate })
  }
  if (p.parcelaVencidaDesde) {
    const de = dia(p.parcelaVencidaDesde)
    if ((dia(hoje).getTime() - de.getTime()) / 86_400_000 > tol) out.push({ de, ate: null })
  }
  return out
}

/**
 * Quais campanhas o parceiro vê e disputa:
 * - indicador: nenhuma, salvo as liberadas pelo admin;
 * - cancelou: nenhuma (além das liberadas);
 * - quitou: só as que começaram enquanto era cliente;
 * - virou cliente: as que começam depois da contratação (não entra nas que já estavam em andamento).
 * O nível também filtra (campanha para níveis específicos).
 */
export function campanhasVisiveis(dados: Dados, p: Parceiro) {
  const nivelId = nivelDoParceiro(dados, p.id).atual.id
  const liberadas = new Set(p.campanhasLiberadas ?? [])
  return campanhasDoParceiro(dados.campanhas ?? [], nivelId).concat((dados.campanhas ?? []).filter((c) => liberadas.has(c.id) && !(c.niveis.length === 0 || c.niveis.includes(nivelId)))).filter((c) => {
    if (liberadas.has(c.id)) return true
    if (!p.clienteDesde || p.consorcio === 'cancelado') return false
    if (dia(c.inicio) < dia(p.clienteDesde)) return false
    if (p.consorcio === 'quitado' && p.consorcioEncerradoEm && dia(c.inicio) > dia(p.consorcioEncerradoEm)) return false
    return true
  })
}

/** Inadimplente há mais que a tolerância no encerramento da campanha: desclassificado, mesmo regularizando depois. */
export function desclassificado(dados: Dados, c: Campanha, p: Parceiro, hoje: Date = new Date()) {
  if (dados.regras?.inadimplencia?.direitos?.premiacoes?.depois === true) return false
  const fim = dia(c.fim)
  if (fim > dia(hoje)) return false
  const tol = toleranciaDias(dados)
  return periodosInadimplente(dados, p, hoje).some(({ de, ate }) => (fim.getTime() - de.getTime()) / 86_400_000 > tol && (ate === null || ate >= fim))
}

export function nivelDoParceiro(dados: Dados, parceiroId: string) {
  return progressoNivel(dados.niveis, fechadasDoParceiro(dados, parceiroId))
}

/** Valor base para comissão: valor do contrato fechado, senão o crédito informado. */
export function baseComissao(i: Indicacao) {
  return i.valorContrato ?? i.credito ?? 0
}

export function comissao(nivel: Nivel, valorCarta: number) {
  return Math.round(nivel.valorFixo + (valorCarta / 100_000) * nivel.valorPor100k)
}

export function dataPagamento(nivel: Nivel, fechadoEm: string) {
  const d = new Date(fechadoEm)
  if (nivel.mesmoMes) return new Date(d.getFullYear(), d.getMonth() + 1, 0, 12).toISOString()
  const p = new Date(d)
  p.setDate(p.getDate() + nivel.prazoDias)
  return p.toISOString()
}

export function nivelDaIndicacao(dados: Dados, i: Indicacao): Nivel | undefined {
  if (!i.parceiroId) return undefined
  if (i.nivelNoFechamento) {
    const n = dados.niveis.find((x) => x.id === i.nivelNoFechamento)
    if (n) return n
  }
  return nivelDoParceiro(dados, i.parceiroId).atual
}

export interface Pagamento {
  indicacao: Indicacao
  parceiro: Parceiro
  nivel: Nivel
  valor: number
  previsto: string
  pago: boolean
}

export function pagamentos(dados: Dados): Pagamento[] {
  const lista: Pagamento[] = []
  for (const i of dados.indicacoes) {
    if (!fechouContrato(i) || !i.fechadoEm || !i.parceiroId) continue
    const parceiro = dados.parceiros.find((p) => p.id === i.parceiroId)
    const nivel = nivelDaIndicacao(dados, i)
    if (!parceiro || !nivel) continue
    lista.push({
      indicacao: i,
      parceiro,
      nivel,
      valor: i.comissaoManual?.valor ?? comissao(nivel, baseComissao(i)),
      previsto: dataPagamento(nivel, i.fechadoEm),
      pago: i.etapa === 'pago',
    })
  }
  return lista.sort((a, b) => a.previsto.localeCompare(b.previsto))
}

export function previsaoParaIndicacao(dados: Dados, i: Indicacao) {
  const nivel = nivelDaIndicacao(dados, i)
  if (!nivel) return undefined
  const base = baseComissao(i)
  const calculada = base ? comissao(nivel, base) : nivel.valorFixo
  return {
    nivel,
    calculada,
    manual: i.comissaoManual,
    valor: i.comissaoManual?.valor ?? calculada,
    previsto: i.fechadoEm ? dataPagamento(nivel, i.fechadoEm) : undefined,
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
export const reais = (v: number) => brl.format(v)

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

export type StatusCampanha = 'ativa' | 'agendada' | 'encerrada'

export function statusCampanha(c: Campanha, agora = new Date()): StatusCampanha {
  if (new Date(c.fim) < agora) return 'encerrada'
  if (new Date(c.inicio) > agora) return 'agendada'
  return 'ativa'
}

/** Campanhas que valem para o nível (vazio = todos), sem as encerradas, ativas primeiro. */
export function campanhasDoNivel(campanhas: Campanha[], nivelId: string, agora = new Date()) {
  return campanhas
    .filter((c) => statusCampanha(c, agora) !== 'encerrada' && (c.niveis.length === 0 || c.niveis.includes(nivelId)))
    .sort((a, b) => a.inicio.localeCompare(b.inicio))
}

/* ---------------- "Se você estivesse no próximo nível" ---------------- */

/** Comissão desta indicação se o parceiro estivesse nos níveis acima do nível usado nela. */
export function comissaoNosProximos(dados: Dados, i: Indicacao) {
  const nivel = nivelDaIndicacao(dados, i)
  if (!nivel || !i.parceiroId) return []
  // não mostra "se fosse Ouro" para quem já é Ouro
  const piso = Math.max(nivel.minFechadas, nivelDoParceiro(dados, i.parceiroId).atual.minFechadas)
  const base = baseComissao(i)
  return niveisOrdenados(dados.niveis)
    .filter((n) => n.minFechadas > piso)
    .map((n) => ({ nivel: n, valor: base ? comissao(n, base) : n.valorFixo }))
}

/** WhatsApp do Raul para os parceiros falarem com ele. PROVISÓRIO: trocar pelo número real. */
export const WHATS_RAUL = '44999990000'

/** Publicada nos últimos 7 dias. */
export function campanhaNova(c: Campanha, agora = new Date()) {
  const d = -diasAte(c.criadaEm, agora)
  return d >= 0 && d <= 7 && statusCampanha(c, agora) !== 'encerrada'
}

/** Selo curto do cartão: "Nova", "Termina em 5 dias", "Começa em 26 dias", "Encerrada". */
export function seloCampanha(c: Campanha, agora = new Date()): { texto: string; tom: 'ok' | 'aviso' | 'neutro' | 'nova' } {
  const st = statusCampanha(c, agora)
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
  return [...campanhas].sort((a, b) => peso(a) - peso(b) || (peso(a) === 0 ? a.fim.localeCompare(b.fim) : b.criadaEm.localeCompare(a.criadaEm)))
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
  { id: 'pagamentos', rotulo: 'Pagamentos', ver: 'Vê as comissões a pagar e pagas', editar: 'Marca como paga e ajusta valores' },
  { id: 'relatorios', rotulo: 'Relatórios', ver: 'Vê os relatórios e exporta planilhas', editar: 'Vê os relatórios e exporta planilhas' },
  { id: 'campanhas', rotulo: 'Campanhas', ver: 'Vê as campanhas e as sugestões', editar: 'Cria, edita e exclui campanhas' },
  { id: 'premios', rotulo: 'Níveis e prêmios', ver: 'Vê os níveis e as comissões', editar: 'Edita níveis, comissões e prazos' },
  { id: 'admin', rotulo: 'Administração', ver: 'Vê usuários e acessos', editar: 'Cria usuários, troca senhas e permissões' },
]

export const FUNCOES: { id: Funcao; rotulo: string; descricao: string }[] = [
  { id: 'admin', rotulo: 'Administrador', descricao: 'Vê e edita tudo, inclusive a Administração' },
  { id: 'equipe', rotulo: 'Equipe', descricao: 'Acompanha parceiros e trabalha as indicações' },
  { id: 'financeiro', rotulo: 'Financeiro', descricao: 'Cuida dos pagamentos de comissão' },
]

export function acessoDe(permissoes: Permissoes | undefined, funcao: Funcao, tela: Tela): Acesso {
  if (funcao === 'admin') return 'editar'
  return permissoes?.[funcao]?.[tela] ?? 'nenhum'
}

/** Contratos do parceiro fechados dentro do período da campanha, e quanto falta para a meta. */
export function progressoCampanha(dados: Dados, c: Campanha, parceiroId: string) {
  const p = dados.parceiros.find((x) => x.id === parceiroId)
  // com mais dias de atraso que a tolerância, o que fecha durante a inadimplência não conta (a bonificação continua)
  const contaNaInadimplencia = dados.regras?.inadimplencia?.direitos?.contarCampanhas?.depois === true
  const periodos = p && !contaNaInadimplencia ? periodosInadimplente(dados, p) : []
  const naoConta = (em?: string) => !!em && periodos.some(({ de, ate }) => dia(em) >= de && (ate === null || dia(em) <= ate))
  const doPeriodo = dados.indicacoes.filter((i) => i.parceiroId === parceiroId && fechouContrato(i) && dentro(i.fechadoEm, new Date(c.inicio), new Date(c.fim)))
  const fechados = doPeriodo.filter((i) => !naoConta(i.fechadoEm)).length
  const descontados = doPeriodo.length - fechados
  const meta = Math.max(1, c.meta || 1)
  const fora = p ? desclassificado(dados, c, p) : false
  return { fechados, meta, faltam: Math.max(0, meta - fechados), bateu: !fora && fechados >= meta, descontados, desclassificado: fora, inadimplente: periodos.some((x) => x.ate === null) }
}

/** A regra em uma frase: "Feche 2 contratos e ganhe" / "Cada contrato vale um cupom". */
export function regraCampanha(c: Campanha) {
  const m = Math.max(1, c.meta || 1)
  if (c.tipo === 'sorteio') return m === 1 ? 'Cada contrato fechado vale um cupom no sorteio' : `Feche ${m} contratos e concorra`
  return m === 1 ? 'Feche 1 contrato e ganhe' : `Feche ${m} contratos e ganhe`
}
