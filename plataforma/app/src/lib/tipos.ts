export type Papel = 'raul' | 'parceiro'

export type Etapa = 'nova' | 'contato' | 'sem_resposta' | 'negociacao' | 'fechado' | 'pago' | 'perdido'

export type TipoBem = 'imovel' | 'veiculo' | 'moto' | 'pesados' | 'servicos' | 'outro'

export type Genero = 'feminino' | 'masculino' | 'outro' | ''

export interface Nivel {
  id: string
  nome: string
  /** Contratos fechados necessários para chegar neste nível. */
  minFechadas: number
  /** Valor a cada R$ 100 mil de carta (R$). */
  valorPor100k: number
  cor: string
  premios: string[]
  /** Ilustração do nível. Sem valor: medalha, e troféu no último nível. */
  ilustracao?: 'medalha' | 'trofeu'
}

/** Atraso de uma parcela do consórcio do próprio parceiro. Aberto enquanto não tiver `regularizadoEm`. */
export interface Atraso {
  id: string
  vencimento: string
  regularizadoEm?: string
}

/** Consórcio do próprio parceiro. Ter um é o que faz dele parceiro cliente. */
export interface Consorcio {
  id: string
  valorCarta?: number
  valorParcela?: number
  contratadoEm: string
  situacao: 'ativo' | 'quitado' | 'cancelado'
  encerradoEm?: string
  atrasos: Atraso[]
}

export interface Parceiro {
  id: string
  nome: string
  telefone: string
  email: string
  cidade: string
  nascimento?: string
  desde: string // ISO
  status: 'ativo' | 'convidado'
  /** Código do convite. O banco só guarda o hash: existe apenas na sessão de quem acabou de gerar o link. */
  convite?: string
  /** Quando o último link ainda válido foi gerado. */
  conviteEm?: string
  consorcios: Consorcio[]
  /** Conversões creditadas numa concessão de nível: valem para o nível, nunca para campanha. */
  conversoesCreditadas: number
  // Resumo dos consórcios, calculado ao carregar (lib/carregar.ts).
  clienteDesde?: string
  /** Parcelas sem pagar no consórcio que tem mais delas, da mais antiga para a mais nova. */
  parcelasEmAberto: string[]
  consorcio?: 'ativo' | 'cancelado' | 'quitado'
  consorcioEncerradoEm?: string
  /** Campanhas liberadas pelo admin como exceção (indicador em negociação, por exemplo). */
  campanhasLiberadas: string[]
  viuTour: boolean
  /** Link temporário da foto de perfil (sem foto, mostra as iniciais). */
  foto?: string
  fotoPath?: string
  /** Acesso bloqueado pelo admin: não entra na plataforma. */
  bloqueado?: boolean
}

export type TipoEvento = 'criada' | 'etapa' | 'contato' | 'sem_resposta' | 'nota' | 'fechado' | 'parcela' | 'pago' | 'cancelado'

export interface Evento {
  id: string
  tipo: TipoEvento
  em: string // ISO
  texto: string
  /** O parceiro vê este evento na linha do tempo dele. */
  visivelParceiro: boolean
  canal?: 'whatsapp' | 'ligacao' | 'email' | 'presencial'
}

export type SituacaoPagamento = 'aguardando' | 'liberado' | 'suspenso' | 'pago' | 'cancelado'

/** Uma das etapas em que a bonificação é paga (hoje: metade na 2ª parcela do indicado, metade na 4ª). */
export interface EtapaPaga {
  id: string
  ordem: number
  percentual: number
  parcelaGatilho: number
  valor: number
  previstoEm: string
  liberadoEm?: string
  pagoEm?: string
  situacao: SituacaoPagamento
}

export interface Bonificacao {
  id: string
  origem: 'venda' | 'campanha'
  nivelId: string
  valorPor100k: number
  adicionalPct: number
  valorCalculado: number
  valor: number
  manual?: { valor: number; motivo: string }
  pagamentos: EtapaPaga[]
}

/** Cada cota que a pessoa indicada contratou. */
export interface Contrato {
  id: string
  valorCarta: number
  contratadoEm: string
  inadimplenteDesde?: string
  canceladoEm?: string
  parcelas: { numero: number; vencimento: string; pagoEm?: string }[]
  bonificacoes: Bonificacao[]
}

export interface Indicacao {
  id: string
  /** null = veio pelo site (simulação da LP), sem parceiro. */
  parceiroId: string | null
  origem: 'parceiro' | 'equipe' | 'site'
  nome: string
  telefone: string
  quemE: string
  email?: string
  credito?: number
  genero?: Genero
  idade?: number
  tipoBem?: TipoBem
  etapa: Etapa
  criadoEm: string
  contratos: Contrato[]
  // Resumo dos contratos, calculado ao carregar.
  fechadoEm?: string
  valorContrato?: number
  pagoEm?: string
  nivelNoFechamento?: string
  eventos: Evento[]
}

/** E-mail da fila de envio. */
export interface Email {
  id: string
  em: string
  para: string
  assunto: string
  enviadoEm?: string
  parceiroId?: string
  indicacaoId?: string
}

export interface Notificacao {
  id: string
  titulo: string
  corpo: string
  href: string
  em: string
  lida: boolean
}

export type Periodicidade = 'avulsa' | 'bimestral' | 'trimestral' | 'semestral' | 'anual'

/** Campanha: vence quem tiver mais pessoas indicadas que contrataram no período. Separada dos níveis. */
export interface Campanha {
  id: string
  nome: string
  premio: string
  descricao: string
  inicio: string // ISO
  fim: string // ISO
  /** Níveis em que vale. Vazio = todos. */
  niveis: string[]
  /** Endereço público da foto do prêmio (vazio enquanto não enviarem). */
  imagem: string
  imagemPath?: string
  tipoPremio: 'item' | 'bonificacao_em_dobro'
  valorPremio?: number
  periodicidade: Periodicidade
  /** Ao terminar, abre sozinha a próxima edição. */
  renovar: boolean
  ganhadores: number
  minConversoes: number
  /** Sem valor = rascunho: os parceiros não veem. */
  publicadaEm?: string
  apuradaEm?: string
}

export interface PosicaoRanking {
  posicao: number
  nome: string
  conversoes: number
  situacao: 'ganhador' | 'classificado' | 'abaixo_do_minimo' | 'desclassificado'
  eu: boolean
  parceiroId?: string
}

/** Ideia de campanha mandada por um parceiro. */
export interface Sugestao {
  id: string
  parceiroId: string
  texto: string
  em: string
  lida: boolean
}

export type Funcao = 'admin' | 'equipe' | 'financeiro'

/** Telas do lado do Raul, para a matriz de permissões. */
export type Tela = 'inicio' | 'indicacoes' | 'parceiros' | 'pagamentos' | 'relatorios' | 'campanhas' | 'premios' | 'admin'

export type Acesso = 'editar' | 'ver' | 'nenhum'

export type Permissoes = Record<Exclude<Funcao, 'admin'>, Record<Tela, Acesso>>

/** Quem usa o lado do Raul. Admin edita tudo; as outras funções seguem a matriz de permissões. */
export interface Usuario {
  id: string
  nome: string
  email: string
  funcao: Funcao
  ativo: boolean
}

export interface Configuracoes {
  whatsapp: string
  emailAvisos: string
}

export interface Dados {
  niveis: Nivel[]
  parceiros: Parceiro[]
  indicacoes: Indicacao[]
  emails: Email[]
  campanhas: Campanha[]
  sugestoes: Sugestao[]
  usuarios: Usuario[]
  permissoes: Permissoes
  /** Regras do programa, das campanhas e da inadimplência, escritas pelo Raul na Administração. */
  regras: RegrasPrograma
  configuracoes: Configuracoes
  etapasPagamento: { ordem: number; percentual: number; parcelaGatilho: number }[]
  notificacoes: Notificacao[]
}

/** Direitos do parceiro cliente que a inadimplência pode suspender. */
export type Direito = 'verCampanhas' | 'verRanking' | 'indicar' | 'bonificacoes' | 'premiacoes' | 'manterNivel'

export interface RegrasPrograma {
  /** Texto livre: "## " vira título, "- " vira item de lista. */
  programa: string
  campanhas: string
  inadimplencia: {
    /** Com quantas parcelas sem pagar o parceiro passa a ser inadimplente. Abaixo disso, nada muda. */
    parcelas: number
    /** O que continua valendo para o inadimplente. */
    direitos: Record<Direito, boolean>
  }
}

export interface Sessao {
  papel: Papel
  parceiroId?: string
  /** Quem da equipe do Raul entrou. */
  usuarioId?: string
}
