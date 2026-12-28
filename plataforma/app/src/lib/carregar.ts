import { supabase } from './supabase'
import type { Acesso, Atraso, Bonificacao, Campanha, Consorcio, Contrato, Dados, Direito, EtapaPaga, Funcao, Indicacao, Parceiro, Permissoes, Sessao, Tela } from './tipos'

/** Traduz as tabelas do banco para o formato que as telas usam. Aqui não há regra: só leitura. */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Linha = Record<string, any>

export const DIREITO_DO_BANCO: Record<Direito, string> = {
  verCampanhas: 'ver_campanhas',
  verRanking: 'ver_ranking',
  indicar: 'indicar',
  bonificacoes: 'bonificacoes',
  contarCampanhas: 'contar_campanhas',
  premiacoes: 'premiacoes',
  manterNivel: 'manter_nivel',
}

const TELAS_ID: Tela[] = ['inicio', 'indicacoes', 'parceiros', 'pagamentos', 'relatorios', 'campanhas', 'premios', 'admin']

/** Data sem hora vira meio-dia local, para o fuso não puxar para o dia anterior. */
const dia = (d?: string | null) => (d ? new Date(d + 'T12:00:00').toISOString() : undefined)
const num = (v: unknown) => (v === null || v === undefined ? undefined : Number(v))
const ou = <T,>(v: T | null | undefined) => v ?? undefined

export const permissoesVazias = (): Permissoes => {
  const linha = () => Object.fromEntries(TELAS_ID.map((t) => [t, 'nenhum'])) as Record<Tela, Acesso>
  return { equipe: linha(), financeiro: linha() }
}

export function dadosVazios(): Dados {
  const vale = { tolerancia: true, depois: true }
  return {
    niveis: [],
    parceiros: [],
    indicacoes: [],
    emails: [],
    campanhas: [],
    sugestoes: [],
    usuarios: [],
    permissoes: permissoesVazias(),
    regras: { programa: '', campanhas: '', inadimplencia: { toleranciaDias: 31, direitos: { verCampanhas: vale, verRanking: vale, indicar: vale, bonificacoes: vale, contarCampanhas: vale, premiacoes: vale, manterNivel: vale } } },
    configuracoes: { whatsapp: '', emailAvisos: '' },
    recorrencia: [],
    etapasPagamento: [],
    notificacoes: [],
  }
}

/** A API devolve no máximo 1000 linhas por vez: busca página por página. `ordem` precisa ser única. */
async function tudo(tabela: string, colunas: string, ordem: string[]): Promise<Linha[]> {
  const out: Linha[] = []
  for (let de = 0; ; de += 1000) {
    let q = supabase.from(tabela).select(colunas)
    for (const o of ordem) q = q.order(o)
    const { data, error } = await q.range(de, de + 999)
    if (error) throw error
    const linhas = (data ?? []) as unknown as Linha[]
    out.push(...linhas)
    if (linhas.length < 1000) return out
  }
}

async function recentes(tabela: string, colunas: string, limite: number): Promise<Linha[]> {
  const { data, error } = await supabase.from(tabela).select(colunas).order('criado_em', { ascending: false }).limit(limite)
  if (error) throw error
  return (data ?? []) as unknown as Linha[]
}

function lerParceiro(p: Linha, fotos: Map<string, string>): Parceiro {
  const consorcios: Consorcio[] = (p.consorcios as Linha[])
    .map((c) => ({
      id: c.id,
      valorCarta: num(c.valor_carta),
      valorParcela: num(c.valor_parcela),
      contratadoEm: dia(c.contratado_em)!,
      situacao: c.situacao,
      encerradoEm: dia(c.encerrado_em),
      atrasos: (c.atrasos as Linha[]).map((a): Atraso => ({ id: a.id, vencimento: dia(a.vencimento)!, regularizadoEm: dia(a.regularizado_em) })).sort((a, b) => a.vencimento.localeCompare(b.vencimento)),
    }))
    .sort((a, b) => a.contratadoEm.localeCompare(b.contratadoEm))
  const situacao = consorcios.some((c) => c.situacao === 'ativo') ? 'ativo' : consorcios.some((c) => c.situacao === 'quitado') ? 'quitado' : consorcios.length ? 'cancelado' : undefined
  const atrasos = consorcios.filter((c) => c.situacao === 'ativo').flatMap((c) => c.atrasos)
  return {
    id: p.id,
    nome: p.nome,
    telefone: p.telefone,
    email: p.email,
    cidade: p.cidade ?? '',
    nascimento: dia(p.nascimento),
    desde: p.criado_em,
    status: p.usuario_id ? 'ativo' : 'convidado',
    consorcios,
    conversoesCreditadas: (p.niveis_concedidos as Linha[]).reduce((s, x) => s + x.conversoes_creditadas, 0),
    clienteDesde: (consorcios.find((c) => c.situacao !== 'cancelado') ?? consorcios[0])?.contratadoEm,
    parcelaVencidaDesde: atrasos.find((a) => !a.regularizadoEm)?.vencimento,
    inadimplencias: consorcios.flatMap((c) => c.atrasos).filter((a) => a.regularizadoEm).map((a) => ({ de: a.vencimento, ate: a.regularizadoEm! })),
    consorcio: situacao,
    consorcioEncerradoEm: situacao && situacao !== 'ativo' ? consorcios.filter((c) => c.situacao === situacao).map((c) => c.encerradoEm!).sort().at(-1) : undefined,
    campanhasLiberadas: (p.campanha_liberacoes as Linha[]).map((x) => x.campanha_id),
    viuTour: p.viu_tour,
    foto: p.foto_path ? fotos.get(p.foto_path) : undefined,
    fotoPath: ou(p.foto_path),
    bloqueado: p.bloqueado,
  }
}

function lerIndicacao(i: Linha, pagamentos: Map<string, EtapaPaga[]>): Indicacao {
  const contratos: Contrato[] = (i.contratos as Linha[])
    .map((c) => ({
      id: c.id,
      valorCarta: Number(c.valor_carta),
      contratadoEm: dia(c.contratado_em)!,
      inadimplenteDesde: dia(c.inadimplente_desde),
      canceladoEm: dia(c.cancelado_em),
      parcelas: (c.contrato_parcelas as Linha[]).map((k) => ({ numero: k.numero, vencimento: dia(k.vencimento)!, pagoEm: dia(k.pago_em) })).sort((a, b) => a.numero - b.numero),
      bonificacoes: (c.bonificacoes as Linha[]).map(
        (b): Bonificacao => ({
          id: b.id,
          origem: b.origem,
          nivelId: b.nivel_id,
          valorPor100k: Number(b.valor_por_100k),
          adicionalPct: Number(b.adicional_pct),
          valorCalculado: Number(b.valor_calculado),
          valor: Number(b.valor),
          manual: b.valor_manual === null ? undefined : { valor: Number(b.valor_manual), motivo: b.motivo_manual ?? '' },
          pagamentos: pagamentos.get(b.id) ?? [],
        }),
      ),
    }))
    .sort((a, b) => a.contratadoEm.localeCompare(b.contratadoEm))
  const etapas = contratos.flatMap((c) => c.bonificacoes).flatMap((b) => b.pagamentos)
  return {
    id: i.id,
    parceiroId: i.parceiro_id,
    origem: i.origem,
    nome: i.nome,
    telefone: i.telefone,
    quemE: i.quem_e,
    email: ou(i.email),
    credito: num(i.credito),
    genero: ou(i.genero),
    idade: ou(i.idade),
    tipoBem: ou(i.tipo_bem),
    etapa: i.etapa,
    criadoEm: i.criado_em,
    contratos,
    fechadoEm: dia(i.convertido_em),
    valorContrato: contratos.length ? contratos.reduce((s, c) => s + c.valorCarta, 0) : undefined,
    pagoEm: i.etapa === 'pago' ? etapas.map((e) => e.pagoEm).filter(Boolean).sort().at(-1) : undefined,
    nivelNoFechamento: contratos[0]?.bonificacoes.find((b) => b.origem === 'venda')?.nivelId,
    eventos: (i.indicacao_eventos as Linha[]).map((e) => ({ id: e.id, tipo: e.tipo, em: e.em, texto: e.texto, visivelParceiro: e.visivel_parceiro, canal: ou(e.canal) })).sort((a, b) => a.em.localeCompare(b.em)),
  }
}

export function enderecoCampanha(path?: string | null) {
  return path ? supabase.storage.from('campanhas').getPublicUrl(path).data.publicUrl : ''
}

function lerCampanha(c: Linha): Campanha {
  return {
    id: c.id,
    nome: c.nome,
    premio: c.premio,
    descricao: c.descricao,
    inicio: new Date(c.inicio + 'T00:00:00').toISOString(),
    fim: new Date(c.fim + 'T23:59:59').toISOString(),
    niveis: (c.campanha_niveis as Linha[]).map((x) => x.nivel_id),
    imagem: enderecoCampanha(c.imagem_path),
    imagemPath: ou(c.imagem_path),
    tipoPremio: c.tipo_premio,
    valorPremio: num(c.valor_premio),
    periodicidade: c.periodicidade,
    renovar: c.renovar,
    ganhadores: c.ganhadores,
    minConversoes: c.min_conversoes,
    publicadaEm: ou(c.publicada_em),
    apuradaEm: ou(c.apurada_em),
  }
}

/** Quem é a pessoa logada: equipe, parceiro ou ninguém (sem cadastro, desativado ou bloqueado). */
export async function lerSessao(usuarioId: string): Promise<Sessao | null> {
  const [e, p] = await Promise.all([
    supabase.from('equipe').select('id, ativo').eq('id', usuarioId).maybeSingle(),
    supabase.from('parceiros').select('id').eq('usuario_id', usuarioId).maybeSingle(),
  ])
  if (e.error) throw e.error
  if (p.error) throw p.error
  if (e.data?.ativo) return { papel: 'raul', usuarioId }
  if (p.data) return { papel: 'parceiro', parceiroId: p.data.id }
  return null
}

export async function carregar(): Promise<Dados> {
  const base = dadosVazios()
  const [niveis, parceiros, indicacoes, pags, campanhas, sugestoes, equipe, permissoes, config, direitos, documentos, recorrencia, etapas, notificacoes, emails] = await Promise.all([
    tudo('niveis', '*', ['min_conversoes']),
    tudo('parceiros', '*, consorcios(*, atrasos(*)), niveis_concedidos(conversoes_creditadas), campanha_liberacoes(campanha_id)', ['nome', 'id']),
    tudo('indicacoes', '*, indicacao_eventos(*), contratos(*, contrato_parcelas(*), bonificacoes(*))', ['id']),
    tudo('pagamentos_situacao', '*', ['id']),
    tudo('campanhas', '*, campanha_niveis(nivel_id)', ['inicio', 'id']),
    recentes('sugestoes_campanha', '*', 200),
    tudo('equipe', '*', ['id']),
    tudo('permissoes', '*', ['funcao', 'tela']),
    tudo('configuracoes', '*', ['id']),
    tudo('direitos_inadimplencia', '*', ['direito']),
    tudo('documentos', 'tipo, versao, texto', ['tipo', 'versao']),
    tudo('recorrencia_faixas', '*', ['min_conversoes']),
    tudo('etapas_pagamento', '*', ['ordem']),
    recentes('notificacoes', '*', 40),
    recentes('emails', 'id, para, assunto, criado_em, enviado_em, parceiro_id, indicacao_id', 200),
  ])

  const caminhos = parceiros.map((p) => p.foto_path).filter(Boolean) as string[]
  const fotos = new Map<string, string>()
  if (caminhos.length) {
    const { data } = await supabase.storage.from('fotos').createSignedUrls(caminhos, 60 * 60 * 12)
    for (const f of data ?? []) if (f.path && f.signedUrl) fotos.set(f.path, f.signedUrl)
  }

  const porBonificacao = new Map<string, EtapaPaga[]>()
  for (const p of pags.sort((a, b) => a.ordem - b.ordem)) {
    const lista = porBonificacao.get(p.bonificacao_id) ?? []
    lista.push({ id: p.id, ordem: p.ordem, percentual: Number(p.percentual), parcelaGatilho: p.parcela_gatilho, valor: Number(p.valor), previstoEm: dia(p.previsto_em)!, liberadoEm: dia(p.liberado_em), pagoEm: dia(p.pago_em), situacao: p.situacao })
    porBonificacao.set(p.bonificacao_id, lista)
  }

  for (const x of permissoes) base.permissoes[x.funcao as Exclude<Funcao, 'admin'>][x.tela as Tela] = x.acesso
  for (const [nosso, deles] of Object.entries(DIREITO_DO_BANCO) as [Direito, string][]) {
    const d = direitos.find((x) => x.direito === deles)
    if (d) base.regras.inadimplencia.direitos[nosso] = { tolerancia: d.vale_na_tolerancia, depois: d.vale_depois }
  }
  // em ordem de versão: fica a última de cada tipo
  for (const d of documentos) if (d.tipo === 'programa' || d.tipo === 'campanhas') base.regras[d.tipo as 'programa' | 'campanhas'] = d.texto
  if (config[0]) {
    base.regras.inadimplencia.toleranciaDias = config[0].tolerancia_inadimplencia_dias
    base.configuracoes = { whatsapp: config[0].whatsapp, emailAvisos: config[0].email_avisos }
  }

  return {
    ...base,
    niveis: niveis.map((n) => ({ id: n.id, nome: n.nome, minFechadas: n.min_conversoes, valorPor100k: Number(n.valor_por_100k), cor: n.cor, premios: n.beneficios, ilustracao: n.ilustracao })),
    parceiros: parceiros.map((p) => lerParceiro(p, fotos)),
    indicacoes: indicacoes.map((i) => lerIndicacao(i, porBonificacao)).sort((a, b) => b.criadoEm.localeCompare(a.criadoEm)),
    campanhas: campanhas.map(lerCampanha),
    sugestoes: sugestoes.map((s) => ({ id: s.id, parceiroId: s.parceiro_id, texto: s.texto, em: s.criado_em, lida: !!s.lida_em })),
    usuarios: equipe.map((u) => ({ id: u.id, nome: u.nome, email: u.email, funcao: u.funcao, ativo: u.ativo })),
    recorrencia: recorrencia.map((r) => ({ minConversoes: r.min_conversoes, adicionalPct: Number(r.adicional_pct) })),
    etapasPagamento: etapas.map((e) => ({ ordem: e.ordem, percentual: Number(e.percentual), parcelaGatilho: e.parcela_gatilho })),
    notificacoes: notificacoes.map((n) => ({ id: n.id, titulo: n.titulo, corpo: n.corpo, href: n.href, em: n.criado_em, lida: !!n.lida_em })),
    emails: emails.map((e) => ({ id: e.id, em: e.criado_em, para: e.para, assunto: e.assunto, enviadoEm: ou(e.enviado_em), parceiroId: ou(e.parceiro_id), indicacaoId: ou(e.indicacao_id) })),
  }
}
