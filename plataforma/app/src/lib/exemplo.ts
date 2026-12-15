/**
 * Dados de exemplo para o protótipo. Tudo é gerado relativo à data de hoje,
 * para o dashboard sempre ter movimento. Nomes fictícios.
 */
import type { Campanha, Dados, Etapa, Evento, Indicacao, Nivel, Parceiro, Permissoes, TipoBem, Usuario } from './tipos'
import { comissao, dataPagamento, ETAPA_POR_ID, nivelPorFechadas } from './regras'

export const VERSAO_DADOS = 7

/** Proposta inicial de níveis. Valores provisórios: o Raul vai passar os definitivos. */
export const NIVEIS_PADRAO: Nivel[] = [
  { id: 'bronze', nome: 'Bronze', minFechadas: 0, valorFixo: 200, valorPor100k: 150, prazoDias: 60, mesmoMes: false, cor: '#A86B3C', premios: ['Comissão por contrato fechado'] },
  { id: 'prata', nome: 'Prata', minFechadas: 3, valorFixo: 300, valorPor100k: 200, prazoDias: 30, mesmoMes: false, cor: '#8A8F98', premios: ['Comissão maior', 'Recebe em 30 dias'] },
  { id: 'ouro', nome: 'Ouro', minFechadas: 6, valorFixo: 400, valorPor100k: 250, prazoDias: 0, mesmoMes: true, cor: '#B8892B', premios: ['Recebe no mesmo mês', 'Jantar para dois'] },
  { id: 'platinum', nome: 'Platinum', minFechadas: 10, valorFixo: 500, valorPor100k: 300, prazoDias: 0, mesmoMes: true, cor: '#3E4A5C', premios: ['Maior comissão', 'Recebe no mesmo mês', 'Final de semana com acompanhante'] },
]

function rng(seed: number) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

/** `indicador: true` = ainda não comprou com o Raul, então entra como parceiro indicador. */
const PARCEIROS: Array<Omit<Parceiro, 'id' | 'desde' | 'convite' | 'viuTour'> & { diasDesde: number; indicador?: boolean; atrasoDias?: number }> = [
  { nome: 'Mariana Albuquerque', telefone: '44999120034', email: 'mariana.alb@email.com', cidade: 'Maringá/PR', status: 'ativo', diasDesde: 300 },
  { nome: 'Carlos Henrique Prado', telefone: '44998771203', email: 'carlos.prado@email.com', cidade: 'Maringá/PR', status: 'ativo', diasDesde: 260 },
  { nome: 'Juliana Tavares', telefone: '44991345566', email: 'ju.tavares@email.com', cidade: 'Sarandi/PR', status: 'ativo', diasDesde: 210 },
  { nome: 'Rafael Monteiro', telefone: '44997650012', email: 'rafa.monteiro@email.com', cidade: 'Maringá/PR', status: 'ativo', diasDesde: 180 },
  { nome: 'Patrícia Nogueira', telefone: '44996234478', email: 'patricia.n@email.com', cidade: 'Paiçandu/PR', status: 'ativo', diasDesde: 140, atrasoDias: 40 },
  // ↑ parcela do consórcio em atraso há 40 dias: passou da tolerância de 31 (Raul, 14/12/2026)
  { nome: 'Eduardo Siqueira', telefone: '44995509981', email: 'edu.siqueira@email.com', cidade: 'Maringá/PR', status: 'ativo', diasDesde: 95 },
  { nome: 'Fernanda Lima', telefone: '44993128840', email: 'fe.lima@email.com', cidade: 'Londrina/PR', status: 'ativo', diasDesde: 50 },
  // parceiro indicador: indica, mas ainda não é cliente (Raul, 13/12/2026)
  { nome: 'Bruno Vasconcelos', telefone: '44994408812', email: 'bruno.v@email.com', cidade: 'Maringá/PR', status: 'ativo', diasDesde: 70, indicador: true },
  { nome: 'Thiago Barreto', telefone: '44992017735', email: 'thiago.b@email.com', cidade: 'Maringá/PR', status: 'convidado', diasDesde: 2 },
]

const INDICADOS = [
  ['Antônio Albuquerque', 'Meu pai. Quer sair do aluguel e comprar um apartamento perto de mim. Tem dúvida se consórcio demora muito pra sair.', 'imovel', 500000, 'masculino', 62],
  ['Lúcia Albuquerque', 'Minha mãe. Quer trocar de carro no ano que vem, nunca fez consórcio.', 'veiculo', 90000, 'feminino', 58],
  ['Bruno Prado', 'Meu irmão, mora em Sarandi. Quer investir em imóvel pra alugar.', 'imovel', 350000, 'masculino', 34],
  ['Renata Cardoso', 'Colega do trabalho. Perguntou como funciona o lance.', 'imovel', 280000, 'feminino', 41],
  ['Gustavo Ferraz', 'Cunhado. Ouviu falar no churrasco, quer uma moto pra trabalhar.', 'moto', 25000, 'masculino', 29],
  ['Helena Duarte', 'Vizinha. Já tem uma carta de 200 mil em outra administradora e quer entender se vale outra.', 'imovel', 200000, 'feminino', 47],
  ['Marcos Vinícius Rocha', 'Amigo da faculdade. Quer caminhão pra frota, tem pressa.', 'pesados', 450000, 'masculino', 38],
  ['Sílvia Moreira', 'Minha sogra. Quer reformar a casa, perguntou se consórcio serve pra reforma.', 'servicos', 60000, 'feminino', 66],
  ['Diego Antunes', 'Primo. Quer o primeiro apartamento, ganha uns 8 mil por mês.', 'imovel', 320000, 'masculino', 27],
  ['Camila Rezende', 'Cliente da minha loja. Quer carro elétrico.', 'veiculo', 180000, 'feminino', 36],
  ['Otávio Bastos', 'Conheci no futebol. Já investe em CDB e quer comparar com consórcio.', 'imovel', 600000, 'masculino', 45],
  ['Paula Fontes', 'Amiga da minha esposa. Quer terreno pra construir.', 'imovel', 250000, 'feminino', 33],
  ['Ricardo Lemos', 'Meu chefe. Pensa em carta grande pra alavancagem.', 'imovel', 800000, 'masculino', 52],
  ['Tatiane Correia', 'Irmã. Quer carro pra ela e moto pro filho.', 'veiculo', 110000, 'feminino', 39],
  ['Vinícius Arruda', 'Sócio da academia. Quer sala comercial.', 'imovel', 400000, 'masculino', 44],
  ['Beatriz Souto', 'Prima. Dúvida principal: quanto fica a parcela.', 'imovel', 300000, 'feminino', 31],
  ['Fábio Guedes', 'Vizinho de chácara. Quer trator.', 'pesados', 350000, 'masculino', 57],
  ['Laura Pires', 'Amiga do pilates. Quer sair do financiamento atual.', 'imovel', 380000, 'feminino', 42],
  ['Henrique Matos', 'Colega de igreja. Quer carro pra família.', 'veiculo', 120000, 'masculino', 35],
  ['Natália Brito', 'Filha de uma cliente minha. Quer o primeiro carro.', 'veiculo', 70000, 'feminino', 24],
  ['Sérgio Valente', 'Cunhado. Já tem carta de 500 mil contemplada e quer outra.', 'imovel', 500000, 'masculino', 49],
  ['Aline Castro', 'Amiga. Quer casa na praia daqui uns anos.', 'imovel', 450000, 'feminino', 37],
  ['Rodrigo Pacheco', 'Meu dentista. Quer equipamento novo pro consultório.', 'servicos', 150000, 'masculino', 46],
  ['Isabela Franco', 'Vizinha. Ouviu falar pelo Instagram do Raul, pediu meu contato.', 'imovel', 270000, 'feminino', 30],
  ['Leonardo Teixeira', 'Primo. Quer moto grande.', 'moto', 60000, 'masculino', 33],
  ['Mônica Azevedo', 'Tia. Quer apartamento pra aposentadoria.', 'imovel', 350000, 'feminino', 61],
  ['Paulo Sérgio Neves', 'Amigo do meu pai. Investidor, quer várias cartas.', 'imovel', 1000000, 'masculino', 59],
  ['Gabriela Mota', 'Colega. Quer carro e não quer pagar juros.', 'veiculo', 95000, 'feminino', 28],
] as const

const SITE = [
  ['Ana Carolina Ruiz', 'Veio pela simulação do site. Objetivo: sair do aluguel. Parcela que cabe: até R$ 2.000.', 'imovel', 300000, 'feminino', 32],
  ['João Pedro Salles', 'Veio pela simulação do site. Objetivo: trocar de carro em 12 meses.', 'veiculo', 85000, 'masculino', 40],
  ['Cláudia Ramos', 'Veio pela simulação do site. Objetivo: investir. Já tem reserva de R$ 50 mil para lance.', 'imovel', 400000, 'feminino', 50],
] as const

/** [índice do parceiro, etapa final, dias atrás da criação, dias atrás do fechamento?] */
const PLANO: Array<[number, Etapa, number, number?]> = [
  [0, 'pago', 240, 200], [0, 'pago', 190, 150], [0, 'pago', 130, 100], [0, 'fechado', 80, 40], [0, 'fechado', 40, 12], [0, 'pago', 160, 120], [0, 'negociacao', 9],
  [1, 'pago', 200, 170], [1, 'fechado', 60, 20], [1, 'fechado', 35, 6], [1, 'negociacao', 14], [1, 'sem_resposta', 6],
  [2, 'pago', 150, 110], [2, 'fechado', 45, 3], [2, 'contato', 3], [2, 'perdido', 70],
  [3, 'fechado', 50, 25], [3, 'negociacao', 18], [3, 'nova', 0],
  [4, 'contato', 5], [4, 'sem_resposta', 11], [4, 'nova', 1],
  [5, 'negociacao', 22], [5, 'perdido', 40], [5, 'nova', 0],
  [6, 'contato', 2], [6, 'nova', 4],
  [3, 'contato', 8],
]

function iso(diasAtras: number, hora = 10, agora = new Date()) {
  const d = new Date(agora)
  d.setDate(d.getDate() - diasAtras)
  d.setHours(hora, Math.floor((diasAtras * 37) % 60), 0, 0)
  return d.toISOString()
}

let seq = 0
const eid = () => `ev_${(++seq).toString(36)}`

function eventosAte(etapa: Etapa, criado: number, fechado: number | undefined, nomeParceiro: string | null, r: () => number): Evento[] {
  const ev: Evento[] = [
    {
      id: eid(),
      tipo: 'criada',
      em: iso(criado, 9),
      texto: nomeParceiro ? `${nomeParceiro} indicou` : 'Chegou pela simulação do site',
      visivelParceiro: true,
    },
  ]
  if (etapa === 'nova') return ev
  const d1 = Math.max(0, criado - 1)
  ev.push({ id: eid(), tipo: 'contato', em: iso(d1, 11), texto: 'Raul fez contato pelo WhatsApp', canal: 'whatsapp', visivelParceiro: true })
  ev.push({ id: eid(), tipo: 'etapa', em: iso(d1, 11), texto: `Movido para ${ETAPA_POR_ID.contato.rotulo}`, visivelParceiro: true })
  if (etapa === 'contato') return ev
  if (etapa === 'sem_resposta') {
    ev.push({ id: eid(), tipo: 'sem_resposta', em: iso(Math.max(0, d1 - 2), 15), texto: 'Tentou contato e não respondeu', canal: 'whatsapp', visivelParceiro: true })
    ev.push({ id: eid(), tipo: 'etapa', em: iso(Math.max(0, d1 - 2), 15), texto: `Movido para ${ETAPA_POR_ID.sem_resposta.rotulo}`, visivelParceiro: true })
    return ev
  }
  if (etapa === 'perdido') {
    ev.push({ id: eid(), tipo: 'nota', em: iso(Math.max(0, d1 - 5), 16), texto: 'Disse que agora não é o momento. Retomar em 6 meses.', visivelParceiro: false })
    ev.push({ id: eid(), tipo: 'etapa', em: iso(Math.max(0, d1 - 5), 16), texto: `Movido para ${ETAPA_POR_ID.perdido.rotulo}`, visivelParceiro: true })
    return ev
  }
  const dn = Math.max(0, d1 - Math.ceil(r() * 4) - 1)
  ev.push({ id: eid(), tipo: 'contato', em: iso(dn, 14), texto: 'Reunião para apresentar a proposta', canal: 'presencial', visivelParceiro: false })
  ev.push({ id: eid(), tipo: 'etapa', em: iso(dn, 14), texto: `Movido para ${ETAPA_POR_ID.negociacao.rotulo}`, visivelParceiro: true })
  if (etapa === 'negociacao') return ev
  ev.push({ id: eid(), tipo: 'fechado', em: iso(fechado!, 17), texto: 'Contrato fechado', visivelParceiro: true })
  return ev
}

export function gerarExemplo(agora = new Date()): Dados {
  seq = 0
  const r = rng(42)
  const parceiros: Parceiro[] = PARCEIROS.map((p, i) => ({
    id: `p${i + 1}`,
    nome: p.nome,
    telefone: p.telefone,
    email: p.email,
    cidade: p.cidade,
    status: p.status,
    desde: iso(p.diasDesde, 10, agora),
    // sem clienteDesde o parceiro é indicador: indica e evolui de nível, sem campanhas nem prêmios
    clienteDesde: p.indicador ? undefined : iso(p.diasDesde + 30, 10, agora),
    parcelaVencidaDesde: p.atrasoDias ? iso(p.atrasoDias, 10, agora) : undefined,
    convite: `cv${(i + 7) * 7919}`,
    // só o convidado (Thiago) ainda não viu o tour; o índice mudou quando entrou o Bruno
    viuTour: p.status !== 'convidado',
    senha: p.status === 'ativo' ? 'parceiro123' : undefined,
  }))

  const indicacoes: Indicacao[] = []
  const fechadasPorParceiro: Record<string, number> = {}

  // Ordena por data de fechamento para congelar o nível certo no momento do fechamento.
  const plano = PLANO.map((p, k) => ({ p, k })).sort((a, b) => (b.p[3] ?? -1) - (a.p[3] ?? -1))
  const tmp: Array<{ k: number; ind: Indicacao }> = []
  for (const { p, k } of plano) {
    const [pi, etapa, criado, fechado] = p
    const parceiro = parceiros[pi]
    const [nome, quemE, tipo, credito, genero, idade] = INDICADOS[k % INDICADOS.length]
    const ind: Indicacao = {
      id: `i${k + 1}`,
      parceiroId: parceiro.id,
      nome,
      telefone: `4499${(1000000 + Math.floor(r() * 8999999)).toString()}`,
      quemE,
      email: r() > 0.5 ? `${nome.split(' ')[0].toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')}@email.com` : undefined,
      credito,
      genero,
      idade,
      tipoBem: tipo as TipoBem,
      etapa,
      criadoEm: iso(criado, 9, agora),
      eventos: eventosAte(etapa, criado, fechado, parceiro.nome.split(' ')[0], r),
    }
    if (fechado !== undefined) {
      const fechadas = fechadasPorParceiro[parceiro.id] ?? 0
      const nivel = nivelPorFechadas(NIVEIS_PADRAO, fechadas)
      fechadasPorParceiro[parceiro.id] = fechadas + 1
      ind.fechadoEm = iso(fechado, 17, agora)
      ind.valorContrato = credito
      ind.nivelNoFechamento = nivel.id
      if (etapa === 'pago') {
        const prev = dataPagamento(nivel, ind.fechadoEm)
        ind.pagoEm = prev
        ind.eventos.push({
          id: eid(),
          tipo: 'pago',
          em: prev,
          texto: `Comissão de ${comissao(nivel, credito).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })} paga`,
          visivelParceiro: true,
        })
      }
    }
    tmp.push({ k, ind })
  }
  tmp.sort((a, b) => a.k - b.k).forEach((t) => indicacoes.push(t.ind))

  SITE.forEach(([nome, quemE, tipo, credito, genero, idade], j) => {
    const criado = j
    indicacoes.push({
      id: `s${j + 1}`,
      parceiroId: null,
      nome,
      telefone: `4498${(2000000 + Math.floor(r() * 7999999)).toString()}`,
      quemE,
      credito,
      genero,
      idade,
      tipoBem: tipo as TipoBem,
      etapa: j === 2 ? 'contato' : 'nova',
      criadoEm: iso(criado, 20, agora),
      eventos: eventosAte(j === 2 ? 'contato' : 'nova', criado, undefined, null, r),
    })
  })

  const dia = (d: number) => {
    const x = new Date(agora)
    x.setDate(x.getDate() + d)
    x.setHours(12, 0, 0, 0)
    return x.toISOString()
  }
  const campanhas: Campanha[] = [
    { id: 'c_iphone', nome: 'Dezembro premiado', premio: 'iPhone 16', descricao: 'Vale para contratos de indicação fechados entre o início e o fim da campanha. O iPhone é entregue em até 15 dias.', inicio: dia(-20), fim: dia(5), niveis: [], meta: 2, tipo: 'ganha', imagem: FOTOS.iphone, criadaEm: dia(-21) },
    { id: 'c_jantar', nome: 'Natal em família', premio: 'Jantar para dois', descricao: 'Sorteio no dia 27 de dezembro, ao vivo no Instagram do Raul. Jantar para dois no Vecchio Sogno.', inicio: dia(-1), fim: dia(20), niveis: [], meta: 1, tipo: 'sorteio', imagem: FOTOS.jantar, criadaEm: dia(-1) },
    { id: 'c_viagem', nome: 'Rumo ao Platinum', premio: 'Final de semana na praia', descricao: 'Para quem é Ouro: chegue ao Platinum até março e ganhe um final de semana com acompanhante.', inicio: dia(26), fim: dia(120), niveis: ['ouro'], meta: 4, tipo: 'ganha', imagem: FOTOS.praia, criadaEm: dia(-3) },
    { id: 'c_nov', nome: 'Novembro em dobro', premio: 'Comissão em dobro', descricao: 'Contratos fechados em novembro pagaram comissão em dobro.', inicio: dia(-40), fim: dia(-8), niveis: [], meta: 1, tipo: 'ganha', imagem: FOTOS.dobro, criadaEm: dia(-42) },
  ]
  const sugestoes = parceiros[0] ? [{ id: 'sg1', parceiroId: parceiros[0].id, texto: 'Uma campanha de Dia das Mães, com um vale-presente para quem indicar.', em: dia(-2), lida: false }] : []

  return { versao: VERSAO_DADOS, niveis: NIVEIS_PADRAO, parceiros, indicacoes, campanhas, sugestoes, usuarios: USUARIOS_PADRAO, permissoes: PERMISSOES_PADRAO }
}

export const USUARIOS_PADRAO: Usuario[] = [
  { id: 'u_raul', nome: 'Raul Carvalho', email: 'raul@raulconsorcios.com.br', funcao: 'admin', senha: 'raul123', ativo: true },
  { id: 'u_lorena', nome: 'Lorena', email: 'lorena@raulconsorcios.com.br', funcao: 'equipe', senha: 'lorena123', ativo: true },
  { id: 'u_fin', nome: 'Marcelo Dias', email: 'financeiro@raulconsorcios.com.br', funcao: 'financeiro', senha: 'fin123', ativo: true },
]

/** O que cada função vê e edita, tela por tela. O admin sempre edita tudo. */
export const PERMISSOES_PADRAO: Permissoes = {
  equipe: { inicio: 'ver', indicacoes: 'editar', parceiros: 'editar', pagamentos: 'ver', relatorios: 'ver', campanhas: 'ver', premios: 'ver', admin: 'nenhum' },
  financeiro: { inicio: 'ver', indicacoes: 'ver', parceiros: 'ver', pagamentos: 'editar', relatorios: 'ver', campanhas: 'nenhum', premios: 'ver', admin: 'nenhum' },
}

/** Fotos de exemplo (Unsplash, uso livre). O Raul troca pela foto real do prêmio na Administração. */
const u = (id: string) => `https://images.unsplash.com/photo-${id}?w=1400&q=75&auto=format&fit=crop`
export const FOTOS = {
  iphone: u('1592750475338-74b7b21085ab'),
  jantar: u('1414235077428-338989a2e8c0'),
  praia: u('1520250497591-112f2f40a3f4'),
  dobro: u('1579621970563-ebec7560ff3e'),
  casa: u('1600585154340-be6161a56a0c'),
}
