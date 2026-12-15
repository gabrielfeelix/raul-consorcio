export type Papel = 'raul' | 'parceiro'

export type Etapa = 'nova' | 'contato' | 'sem_resposta' | 'negociacao' | 'fechado' | 'pago' | 'perdido'

export type TipoBem = 'imovel' | 'veiculo' | 'moto' | 'pesados' | 'servicos' | 'outro'

export type Genero = 'feminino' | 'masculino' | 'outro' | ''

export interface Nivel {
  id: string
  nome: string
  /** Contratos fechados necessários para chegar neste nível. */
  minFechadas: number
  /** Valor fixo por contrato fechado (R$). */
  valorFixo: number
  /** Valor a cada R$ 100 mil de carta (R$). */
  valorPor100k: number
  /** Dias depois do fechamento para pagar. Ignorado se mesmoMes. */
  prazoDias: number
  /** Paga no último dia do mês do fechamento. */
  mesmoMes: boolean
  cor: string
  premios: string[]
  /** Ilustração do nível. Sem valor: medalha, e troféu no último nível. */
  ilustracao?: 'medalha' | 'trofeu'
}

export interface Parceiro {
  id: string
  nome: string
  telefone: string
  email: string
  cidade: string
  desde: string // ISO
  status: 'ativo' | 'convidado'
  convite: string
  /**
   * Cliente do Raul desde (contrato que ele próprio comprou). É o que separa as duas visões:
   * com data, é **parceiro cliente** (vê campanhas, prêmios e benefícios do nível); sem data,
   * é **parceiro indicador** — indica, acompanha e evolui de nível, mas sem as recompensas.
   * Vira cliente sozinho quando fecha o primeiro contrato. (Raul, 13/12/2026.)
   */
  clienteDesde?: string
  /**
   * Vencimento da parcela em atraso do consórcio do parceiro cliente (ISO). Vazio = adimplente.
   * Conta a tolerância de inadimplência a partir daqui (Raul, 14/12/2026: 31 dias corridos).
   */
  parcelaVencidaDesde?: string
  /** Atrasos já regularizados que passaram da tolerância: o que fechou dentro deles não conta nas campanhas (sem retroativo). */
  inadimplencias?: { de: string; ate: string }[]
  /** Situação do consórcio do parceiro cliente. Cancelado: vira indicador. Quitado: termina as campanhas em que já estava. */
  consorcio?: 'ativo' | 'cancelado' | 'quitado'
  /** Data do cancelamento ou da quitação. */
  consorcioEncerradoEm?: string
  /** Campanhas liberadas pelo admin como exceção (indicador em negociação, por exemplo). */
  campanhasLiberadas?: string[]
  viuTour: boolean
  /** URL da foto de perfil (sem foto, mostra as iniciais). */
  foto?: string
  /** Senha de acesso (protótipo: guardada em texto; no banco vira hash). */
  senha?: string
  /** Acesso bloqueado pelo admin: não entra na plataforma. */
  bloqueado?: boolean
}

export type TipoEvento = 'criada' | 'etapa' | 'contato' | 'sem_resposta' | 'nota' | 'fechado' | 'pago'

export interface Evento {
  id: string
  tipo: TipoEvento
  em: string // ISO
  texto: string
  /** O parceiro vê este evento na linha do tempo dele. */
  visivelParceiro: boolean
  canal?: 'whatsapp' | 'ligacao' | 'email' | 'presencial'
}

export interface Indicacao {
  id: string
  /** null = veio pelo site (simulação da LP), sem parceiro. */
  parceiroId: string | null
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
  fechadoEm?: string
  valorContrato?: number
  pagoEm?: string
  /** Nível do parceiro congelado no fechamento (define valor e prazo). */
  nivelNoFechamento?: string
  /** Valor de comissão definido à mão pelo Raul, no lugar do cálculo do nível. */
  comissaoManual?: { valor: number; motivo: string }
  eventos: Evento[]
}

/** E-mail automático (simulado no protótipo: fica registrado, não sai de verdade). */
export interface Email {
  id: string
  em: string
  para: string
  assunto: string
  parceiroId?: string
  indicacaoId?: string
}

/** Campanha de incentivo (ex.: quem fechar 2 contratos no mês ganha um iPhone). Separada dos níveis. */
export interface Campanha {
  id: string
  nome: string
  premio: string
  descricao: string
  inicio: string // ISO
  fim: string // ISO
  /** Níveis em que vale. Vazio = todos. */
  niveis: string[]
  /** Foto do prêmio: URL ou imagem enviada (data URL). */
  imagem: string
  /** Meta: contratos fechados dentro do período para ganhar (ou concorrer). */
  meta: number
  /** Ganha direto ao bater a meta, ou concorre a um sorteio. */
  tipo: 'ganha' | 'sorteio'
  /** Quando foi publicada (define o selo "Nova" e a notificação). */
  criadaEm: string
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
  senha: string
  ativo: boolean
}

export interface Dados {
  versao: number
  niveis: Nivel[]
  parceiros: Parceiro[]
  indicacoes: Indicacao[]
  emails?: Email[]
  campanhas: Campanha[]
  sugestoes: Sugestao[]
  usuarios: Usuario[]
  permissoes: Permissoes
  /** Regras do programa, das campanhas e da inadimplência, escritas pelo Raul na Administração. */
  regras?: RegrasPrograma
}

/** Direitos do parceiro cliente que a inadimplência pode suspender. */
export type Direito = 'verCampanhas' | 'verRanking' | 'indicar' | 'bonificacoes' | 'contarCampanhas' | 'premiacoes' | 'manterNivel'

export interface RegrasPrograma {
  /** Texto livre: "## " vira título, "- " vira item de lista. */
  programa: string
  campanhas: string
  inadimplencia: {
    toleranciaDias: number
    /** Para cada direito: vale dentro da tolerância e vale depois dela. */
    direitos: Record<Direito, { tolerancia: boolean; depois: boolean }>
  }
}

export interface Sessao {
  papel: Papel
  parceiroId?: string
  /** Quem da equipe do Raul entrou (sem valor = o próprio Raul). */
  usuarioId?: string
}
