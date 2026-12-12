import { planoParcelas } from './antecipacao';
import {
  aliquotaIR,
  aplicarAportes,
  fatorCorrecao,
  resumoFinanciamento,
  tabelaPrice,
  tabelaSAC,
  type LinhaFinanciamento,
  type ModoReajuste,
} from './finance';

/** Parâmetros como o usuário digita: percentuais em "pontos" (22 = 22%). */
export interface Parametros {
  valorCarta: number;
  prazo: number;
  mesContemplacao: number;
  taxaAdm: number;
  fundoReserva: number;
  seguroAtivo: boolean;
  /** % ao mês sobre o saldo devedor. */
  seguroPctMes: number;
  reajuste: ModoReajuste;
  incc: number;
  selic: number;
  cdi: number;
  cdbPctCdi: number;
  tesouroSelic: number;
  descontarIR: boolean;
  jurosFinanciamento: number;
  entradaFinanciamento: number;
  /** Prazo do financiamento em meses (costuma ser maior que o do consórcio). */
  prazoFinanciamento: number;
  antecipar: boolean;
  antecipPctPorParcela: number;
  /** Quantas parcelas antecipar: 1 a 3. */
  antecipParcelas: number;
  /** Taxa de administração total do plano ao antecipar 1, 2 ou 3 parcelas (tabela da administradora). */
  antecipTaxas: number[];
  /**
   * Parcela reduzida: % da parcela cheia paga até a contemplação (100 = cheia; 70 ou 50).
   * Contemplou: saldo devedor dividido pelas parcelas que faltam.
   */
  parcelaReduzida: number;
}

/** Taxa total (em pontos) quando o cliente antecipa `n` parcelas; 0 parcelas = taxa cheia. */
export function taxaAntecipada(p: Parametros, n: number = p.antecipParcelas): number {
  const k = Math.min(3, Math.max(0, Math.round(n)));
  if (k === 0) return p.taxaAdm;
  return p.antecipTaxas[k - 1] ?? p.taxaAdm;
}

export interface Simulacao {
  prazo: number;
  contemplacao: number;
  /** Parcela paga em cada mês (índice 1..prazo; índice 0 = 0), já reajustada e com seguro. */
  parcela: number[];
  /**
   * Valor da carta no fim de cada mês (0..prazo). Duas vidas: até a contemplação corrige pelo INCC;
   * depois, se o cliente não usar a carta, ela rende a Selic (líquida de IR quando descontarIR).
   */
  credito: number[];
  /** Total desembolsado acumulado (0..prazo). */
  desembolsado: number[];
  /** Total pago acumulado em reais de hoje, sem reajuste (0..prazo). */
  pagoHoje: number[];
  /** Taxa de administração + fundo de reserva pagos, acumulados (0..prazo). */
  taxasPagas: number[];
  /** Saldo líquido se as mesmas parcelas fossem para o CDB (0..prazo). */
  cdb: number[];
  /** Saldo líquido se as mesmas parcelas fossem para o Tesouro Selic (0..prazo). */
  tesouro: number[];
  taxaAdmTotal: number;
  /** Custo das taxas do plano inteiro, em reais de hoje (adm + fundo + seguro). */
  custoTaxasHoje: number;
  /** Soma de todas as parcelas em reais de hoje (sem reajuste). */
  totalPagoHoje: number;
  /** Primeiro mês em que a correção acumulada da carta já cobre todas as taxas do plano. */
  mesCobreTaxas: number | null;
  /** Taxa anual efetiva do CDB usada (decimal). */
  taxaCdb: number;
}

const pct = (v: number) => v / 100;

/**
 * Parcela reduzida (regra do Raul, 11/12/2026):
 *   Parcela = (carta ÷ prazo) × [(1 + fundo de reserva) × percentual da parcela + taxa de administração]
 * Só a parte que vira carta (fundo comum) e o fundo de reserva encolhem; a taxa de
 * administração é paga cheia desde a 1ª parcela. Ex.: R$ 100 mil, 240 meses, 28% e 2%:
 * 50% → R$ 329,17 · 70% → R$ 414,17 · cheia → R$ 541,67.
 * Contemplou: o que deixou de ser pago (fundo comum e reserva) é dividido pelas parcelas
 * que faltam. Na parcela cheia nada muda depois da contemplação. Altera o plano no lugar.
 */
export function reduzirAteContemplacao(
  plano: { parcelas: number[]; fundoComum: number[]; taxaAdm: number[]; fundoReserva: number[] },
  c: number,
  prazo: number,
  fator: number,
) {
  const ate = Math.min(c, prazo - 1);
  if (fator >= 1 || fator <= 0 || ate < 1) return;
  const resto = prazo - ate;
  for (const arr of [plano.fundoComum, plano.fundoReserva]) {
    let falta = 0;
    for (let k = 0; k < ate; k++) {
      falta += arr[k] * (1 - fator);
      arr[k] *= fator;
    }
    for (let k = ate; k < prazo; k++) arr[k] += falta / resto;
  }
  for (let k = 0; k < prazo; k++) plano.parcelas[k] = plano.fundoComum[k] + plano.fundoReserva[k] + plano.taxaAdm[k];
}

export function simular(p: Parametros, antecipar: boolean = false): Simulacao {
  const prazo = Math.max(1, Math.round(p.prazo));
  const c = Math.min(prazo, Math.max(1, Math.round(p.mesContemplacao)));
  // antecipação da taxa saiu da tela (Raul, 11/12/2026); o parâmetro fica para não quebrar estado salvo
  void antecipar;
  const plano = planoParcelas(p.valorCarta, prazo, pct(p.taxaAdm), pct(p.fundoReserva), null);
  reduzirAteContemplacao(plano, c, prazo, pct(p.parcelaReduzida ?? 100));

  // saldo devedor (reais de hoje) antes de cada parcela, para o seguro
  const restante: number[] = new Array(prazo + 1).fill(0);
  for (let k = prazo - 1; k >= 0; k--) restante[k] = restante[k + 1] + plano.parcelas[k];

  const incc = pct(p.incc);
  const seguro = p.seguroAtivo ? pct(p.seguroPctMes) : 0;

  const parcela = [0];
  const desembolsado = [0];
  const pagoHoje = [0];
  const taxasPagas = [0];
  let seguroHoje = 0;
  for (let k = 1; k <= prazo; k++) {
    const f = fatorCorrecao(incc, k - 1, p.reajuste);
    const seg = restante[k - 1] * seguro;
    seguroHoje += seg;
    const valor = (plano.parcelas[k - 1] + seg) * f;
    parcela.push(valor);
    desembolsado.push(desembolsado[k - 1] + valor);
    pagoHoje.push(pagoHoje[k - 1] + plano.parcelas[k - 1] + seg);
    taxasPagas.push(taxasPagas[k - 1] + (plano.taxaAdm[k - 1] + plano.fundoReserva[k - 1] + seg) * f);
  }

  const credito = curvaCarta(p, c, prazo);

  const aportes = parcela.slice(1);
  const taxaCdb = pct(p.cdi) * pct(p.cdbPctCdi);
  const cdb = aplicarAportes(aportes, taxaCdb, p.descontarIR);
  const tesouro = aplicarAportes(aportes, pct(p.tesouroSelic), p.descontarIR);

  const totalPagoHoje = plano.parcelas.reduce((s, v) => s + v, 0) + seguroHoje;
  const custoTaxasHoje = totalPagoHoje - p.valorCarta;
  let mesCobreTaxas: number | null = null;
  for (let m = 1; m <= prazo; m++) {
    if (credito[m] - p.valorCarta >= custoTaxasHoje) {
      mesCobreTaxas = m;
      break;
    }
  }

  return {
    prazo,
    contemplacao: c,
    parcela,
    credito,
    desembolsado,
    pagoHoje,
    taxasPagas,
    cdb,
    tesouro,
    taxaAdmTotal: plano.taxaAdmTotal,
    custoTaxasHoje,
    totalPagoHoje,
    mesCobreTaxas,
    taxaCdb,
  };
}

/**
 * A carta nas duas vidas, contemplada no mês `c`:
 * até c, corrige pelo INCC (igual à parcela); depois de c, rende a Selic, como dinheiro aplicado.
 */
export function curvaCarta(p: Parametros, c: number, prazo: number = Math.round(p.prazo)): number[] {
  const incc = pct(p.incc);
  const selicMes = Math.pow(1 + pct(p.selic), 1 / 12) - 1;
  const naContemplacao = p.valorCarta * fatorCorrecao(incc, c, p.reajuste);
  const out: number[] = [];
  for (let m = 0; m <= prazo; m++) {
    if (m <= c) {
      out.push(p.valorCarta * fatorCorrecao(incc, m, p.reajuste));
      continue;
    }
    const meses = m - c;
    const ganho = naContemplacao * (Math.pow(1 + selicMes, meses) - 1);
    out.push(naContemplacao + (p.descontarIR ? ganho * (1 - aliquotaIR(meses * 30)) : ganho));
  }
  return out;
}

/** Cenários de contemplação: valor da carta no mês em que sai e no fim do plano, se ficar aplicada. */
export function cenarios(p: Parametros, meses: number[]) {
  const prazo = Math.max(1, Math.round(p.prazo));
  return meses
    .filter((c) => c >= 1 && c <= prazo)
    .map((c) => {
      const curva = curvaCarta(p, c, prazo);
      return { mes: c, naContemplacao: curva[c], noFim: curva[prazo] };
    });
}

export interface ComparacaoFinanciamento {
  entrada: number;
  financiado: number;
  sac: ReturnType<typeof resumoFinanciamento> & { tabela: LinhaFinanciamento[] };
  price: ReturnType<typeof resumoFinanciamento> & { tabela: LinhaFinanciamento[] };
}

/** Financiamento do mesmo valor (valor da carta), com entrada, no prazo típico do financiamento. */
export function compararFinanciamento(p: Parametros): ComparacaoFinanciamento {
  const entrada = p.valorCarta * pct(p.entradaFinanciamento);
  const financiado = p.valorCarta - entrada;
  const n = Math.max(1, Math.round(p.prazoFinanciamento || p.prazo));
  const sac = tabelaSAC(financiado, pct(p.jurosFinanciamento), n);
  const price = tabelaPrice(financiado, pct(p.jurosFinanciamento), n);
  return {
    entrada,
    financiado,
    sac: { ...resumoFinanciamento(sac), tabela: sac },
    price: { ...resumoFinanciamento(price), tabela: price },
  };
}
