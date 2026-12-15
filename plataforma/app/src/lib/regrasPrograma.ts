import type { Dados, Direito, Parceiro, RegrasPrograma } from './tipos'
import { ehParceiroCliente } from './regras'

/**
 * Regras do RC Connect como o Raul mandou em 14/12/2026 (Etapa 02: nível de entrada e perfis dos parceiros).
 * São o ponto de partida: ele edita tudo em Administração → Regras, e o que salvar lá substitui este texto.
 */
export const DIREITOS: { id: Direito; rotulo: string }[] = [
  { id: 'verCampanhas', rotulo: 'Visualizar campanhas' },
  { id: 'verRanking', rotulo: 'Visualizar ranking' },
  { id: 'indicar', rotulo: 'Realizar indicações' },
  { id: 'bonificacoes', rotulo: 'Receber bonificações financeiras' },
  { id: 'contarCampanhas', rotulo: 'Contabilizar indicações nas campanhas' },
  { id: 'premiacoes', rotulo: 'Conquistar premiações' },
  { id: 'manterNivel', rotulo: 'Manter o nível conquistado' },
]

const TEXTO_CLIENTE = `## Cliente adimplente

- Participa normalmente das campanhas elegíveis.
- Recebe bonificações financeiras pelas indicações convertidas.
- Concorre às premiações.
- Evolui normalmente entre os níveis.

## Cliente inadimplente

O cliente terá um prazo de tolerância de 31 dias corridos, contados a partir do vencimento da parcela.

O que vale antes e depois desse prazo está na tabela de inadimplência, logo abaixo.

Caso ultrapasse os 31 dias, todas as indicações realizadas durante o período de inadimplência serão desconsideradas para as campanhas, mantendo apenas o direito à bonificação financeira.

## Regularização da inadimplência

- Retorna imediatamente à participação normal nas campanhas.
- Novas indicações voltam a ser contabilizadas.
- Não recupera retroativamente a pontuação perdida durante a inadimplência.
- Mantém seu nível e histórico.

## Encerramento de campanha durante a inadimplência

Caso o cliente esteja inadimplente há mais de 31 dias na data de encerramento de uma campanha, será automaticamente desclassificado da premiação, independentemente de sua posição no ranking.

A regularização posterior não restabelece o direito àquela premiação.

## Cancelamento definitivo do consórcio

- Perde imediatamente o acesso às campanhas.
- Deixa de concorrer a todas as premiações vigentes.
- Continua recebendo as bonificações financeiras já adquiridas.
- Poderá optar por continuar no RC Connect exclusivamente como indicador, mantendo seu nível e histórico.

## Quitação do consórcio

- Continua participando das campanhas iniciadas enquanto era cliente, mesmo que terminem após a quitação.
- Mantém o direito às respectivas premiações.
- Não participa de novas campanhas iniciadas após a quitação.
- Poderá continuar como indicador.

Objetivo estratégico dessas regras: utilizar o RC Connect não apenas como ferramenta de geração de vendas, mas também como instrumento de fidelização, redução da inadimplência e redução da taxa de cancelamento da sua carteira de clientes.`

const TEXTO_INDICADOR = `## Entrada no programa

- Iniciam no nível Bronze, salvo concessões excepcionais.
- Não precisam contratar um consórcio para participar.
- Podem evoluir normalmente entre os cinco níveis: Bronze, Prata, Ouro, Black e Platinum.
- Recebem bonificações financeiras de acordo com o nível em que estão.

## Permissões de acesso ao aplicativo

O RC Connect terá dois perfis distintos de acesso.

| Funcionalidade                   | Cliente | Indicador |
| -------------------------------- | ------- | --------- |
| Realizar indicações              | ✅       | ✅         |
| Acompanhar indicações            | ✅       | ✅         |
| Visualizar valores a receber     | ✅       | ✅         |
| Visualizar valores recebidos     | ✅       | ✅         |
| Consultar próximos pagamentos    | ✅       | ✅         |
| Receber bonificações financeiras | ✅       | ✅         |
| Evoluir entre os níveis          | ✅       | ✅         |
| Acompanhar progresso individual  | ✅       | ✅         |
| Visualizar campanhas ativas      | ✅       | ❌         |
| Visualizar ranking das campanhas | ✅       | ❌         |
| Participar de campanhas          | ✅       | ❌         |
| Concorrer às premiações          | ✅       | ❌         |

O indicador não deverá visualizar nenhuma informação referente às campanhas de premiação dentro do aplicativo.

## Conversão de indicador para cliente

Caso o indicador contrate um consórcio:

- Mantém o nível conquistado.
- Mantém todo o histórico de indicações.
- Mantém os valores de bonificações a receber.
- Seu perfil é alterado de indicador para cliente.
- Passa a participar e visualizar as próximas campanhas.
- Não visualiza nem participa das campanhas que já estavam em andamento no momento da contratação.

## Exceção como estratégia comercial

Durante uma negociação de consórcio, Raul poderá conceder excepcionalmente ao indicador o direito de participar de uma campanha já em andamento.

Essa concessão deverá ser liberada individualmente pelo administrador do aplicativo, não sendo uma regra automática.

## Cliente que se torna exclusivamente indicador

Caso um cliente cancele ou quite seu consórcio, poderá optar por continuar no RC Connect como indicador.

| Situação                          | Cancelamento | Quitação |
| --------------------------------- | ------------ | -------- |
| Manter nível conquistado          | ✅            | ✅        |
| Manter histórico de indicações    | ✅            | ✅        |
| Receber bonificações pendentes    | ✅            | ✅        |
| Realizar novas indicações         | ✅            | ✅        |
| Receber novas bonificações        | ✅            | ✅        |
| Participar das campanhas vigentes | ❌            | ✅        |
| Participar de novas campanhas     | ❌            | ❌        |

No caso da quitação, o acesso às campanhas para as quais já era elegível será mantido até seus respectivos encerramentos.

## Resumo estratégico

|                          | Parceiro cliente | Parceiro indicador |
| ------------------------ | ---------------- | ------------------ |
| Bonificações financeiras | ✅                | ✅                  |
| Evolução de nível        | ✅                | ✅                  |
| Campanhas de premiação   | ✅                | ❌                  |

Dessa maneira, o RC Connect atende a três objetivos da sua operação:

- Aquisição: conquistar novos clientes por meio de indicações.
- Conversão: transformar indicadores em clientes de consórcio.
- Retenção: incentivar a permanência e a adimplência dos clientes.

Os valores das bonificações, critérios de evolução e permanência nos níveis e regras de pagamento ainda serão definidos nas próximas etapas.`

export const REGRAS_PADRAO: RegrasPrograma = {
  programa: `# Parceiro cliente\n\n${TEXTO_CLIENTE}\n\n# Parceiro indicador\n\n${TEXTO_INDICADOR}`,
  campanhas: `## Quem participa
- Parceiros clientes adimplentes, dos níveis indicados em cada campanha.
- O indicador não participa nem vê as campanhas, salvo liberação individual do Raul durante uma negociação.
- Quem vira cliente participa das campanhas que começarem depois da contratação.

## O que conta
- Contam os contratos de indicação fechados dentro do período da campanha.
- Com mais de 31 dias de atraso, as indicações feitas durante a inadimplência não contam para as campanhas (a bonificação continua).
- Ao regularizar, as novas indicações voltam a contar; o que foi perdido não volta.

## Encerramento
- Quem estiver inadimplente há mais de 31 dias no encerramento é desclassificado da premiação, qualquer que seja a posição no ranking.
- Quem quitar o consórcio continua nas campanhas que já tinham começado e mantém o direito ao prêmio.
- Quem cancelar o consórcio sai das campanhas na hora.

## Prêmio
- O prêmio da campanha vem além da comissão do nível; a comissão não muda.
- O Raul entra em contato para combinar a entrega.`,
  inadimplencia: {
    toleranciaDias: 31,
    direitos: {
      verCampanhas: { tolerancia: true, depois: true },
      verRanking: { tolerancia: true, depois: true },
      indicar: { tolerancia: true, depois: true },
      bonificacoes: { tolerancia: true, depois: true },
      contarCampanhas: { tolerancia: true, depois: false },
      premiacoes: { tolerancia: true, depois: false },
      manterNivel: { tolerancia: true, depois: true },
    },
  },
}

export function regrasDe(dados: Dados): RegrasPrograma {
  const r = dados.regras
  if (!r) return REGRAS_PADRAO
  return { ...REGRAS_PADRAO, ...r, inadimplencia: { ...REGRAS_PADRAO.inadimplencia, ...r.inadimplencia, direitos: { ...REGRAS_PADRAO.inadimplencia.direitos, ...r.inadimplencia?.direitos } } }
}

export type SituacaoPagamento = 'adimplente' | 'tolerancia' | 'inadimplente'

/**
 * Situação do parceiro cliente com o próprio consórcio: adimplente, em atraso dentro da tolerância
 * ou inadimplente (passou da tolerância). O indicador não tem consórcio: é sempre "adimplente" aqui.
 */
export function situacaoPagamento(dados: Dados, p?: Parceiro | null, hoje: Date = new Date()) {
  const regras = regrasDe(dados).inadimplencia
  if (!p || !ehParceiroCliente(p) || !p.parcelaVencidaDesde) return { situacao: 'adimplente' as SituacaoPagamento, dias: 0, tolerancia: regras.toleranciaDias, pode: (_: Direito) => true, suspensos: [] as typeof DIREITOS }
  const venc = new Date(p.parcelaVencidaDesde)
  venc.setHours(0, 0, 0, 0)
  const h = new Date(hoje)
  h.setHours(0, 0, 0, 0)
  const dias = Math.max(0, Math.round((h.getTime() - venc.getTime()) / 86_400_000))
  const situacao: SituacaoPagamento = dias > regras.toleranciaDias ? 'inadimplente' : 'tolerancia'
  const pode = (d: Direito) => (situacao === 'inadimplente' ? regras.direitos[d].depois : regras.direitos[d].tolerancia)
  return { situacao, dias, tolerancia: regras.toleranciaDias, pode, suspensos: DIREITOS.filter((d) => !pode(d.id)) }
}
