import type { Parametros } from './consorcio';

/**
 * Valores padrão. São estimativas editáveis no painel "Ajustar taxas":
 * o Raul deve conferir Selic, CDI e juros de financiamento no dia da reunião.
 */
export const PADRAO: Parametros = {
  valorCarta: 150_000,
  prazo: 240,
  mesContemplacao: 60,
  taxaAdm: 28,
  fundoReserva: 2,
  seguroAtivo: false,
  seguroPctMes: 0.035,
  reajuste: 'anual',
  incc: 6,
  selic: 13.5,
  cdi: 13,
  cdbPctCdi: 100,
  tesouroSelic: 13.5,
  descontarIR: true,
  jurosFinanciamento: 12,
  entradaFinanciamento: 30,
  // 12% a.a. em 432 meses dá os valores do Raul (11/12): R$ 100 mil financiados → SAC R$ 1.181,44, Price R$ 965,52
  prazoFinanciamento: 432,
  antecipar: false,
  antecipPctPorParcela: 1,
  antecipParcelas: 2,
  // hipótese até o Raul mandar a tabela real: cada parcela antecipada derruba 1,5 ponto da taxa
  antecipTaxas: [20.5, 19, 17.5],
  parcelaReduzida: 100,
  modalidade: 'sorteio',
  lanceEmbutido: 25,
  lanceLivre: 20,
  // regra do Raul (12/12): fixa em 50% da parcela cheia, não editável
  parcelaMinima: 50,
  cdbAportes: 'real',
  baseFinanciamento: 'imovel',
};
