import { planoParcelas } from './antecipacao';
import {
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
  /** Como foi contemplado. Sorteio: só a regra da parcela reduzida. */
  modalidade: Modalidade;
  /** Lance embutido: % da carta usado como lance (sai da própria carta). */
  lanceEmbutido: number;
  /** Lance livre: % da carta pago do bolso na contemplação. */
  lanceLivre: number;
  /** Parcela mínima depois do lance, em % da parcela cheia. Abaixo disso o lance reduz o prazo. */
  parcelaMinima: number;
  /**
   * Como o CDB recebe os aportes na comparação:
   * 'real' = os mesmos valores pagos no consórcio, mês a mês (reajustes, parcela depois da contemplação, lance livre);
   * 'fixo' = a primeira parcela, sem reajuste, todo mês enquanto o plano tiver parcela.
   */
  cdbAportes: AportesCdb;
  /**
   * Base do financiamento comparado:
   * 'imovel' = o mesmo imóvel (valor da carta), com entrada;
   * 'credito' = o banco empresta o mesmo crédito que a carta libera ao cliente (carta − lance embutido), sem entrada.
   */
  baseFinanciamento: BaseFinanciamento;
}

export type AportesCdb = 'real' | 'fixo';
export type BaseFinanciamento = 'imovel' | 'credito';

/** Regras do Raul (12/12/2026): parcela mínima depois do lance fixa em 50% da cheia; embutido até 25% da carta. */
export const PARCELA_MINIMA = 50;
export const LANCE_EMBUTIDO_MAX = 25;

export type Modalidade = 'sorteio' | 'embutido' | 'hibrido' | 'livre';

/** % da carta que vira lance embutido e lance livre, conforme a modalidade. */
export function lances(p: Parametros) {
  const m = p.modalidade ?? 'sorteio';
  const emb = m === 'embutido' || m === 'hibrido' ? Math.max(0, Math.min(LANCE_EMBUTIDO_MAX, p.lanceEmbutido ?? 0)) : 0;
  const liv = m === 'livre' || m === 'hibrido' ? Math.max(0, Math.min(90, p.lanceLivre ?? 0)) : 0;
  return { emb: emb / 100, liv: liv / 100 };
}

/**
 * Lances que de fato abatem o saldo devedor, em fração da carta. O lance só paga o que ainda falta depois da
 * parcela da contemplação: contemplado na última parcela não há o que abater, e um lance maior que o saldo é
 * limitado a ele. Assim nada é descontado da carta nem cobrado do bolso sem amortizar (sem cobrança em dobro).
 */
export function lancesEfetivos(p: Parametros, c: number, prazo: number) {
  const { emb, liv } = lances(p);
  if (emb + liv <= 0) return { emb: 0, liv: 0 };
  const plano = planoParcelas(p.valorCarta, prazo, pct(p.taxaAdm), pct(p.fundoReserva), null);
  reduzirAteContemplacao(plano, c, prazo, pct(p.parcelaReduzida ?? 100));
  let saldo = 0;
  for (let k = c; k < prazo; k++) saldo += plano.parcelas[k];
  const pedido = p.valorCarta * (emb + liv);
  const f = pedido > saldo ? saldo / pedido : 1;
  return { emb: emb * f, liv: liv * f };
}

/**
 * Lance na contemplação (reais de hoje): abate `valor` do saldo devedor.
 * O saldo que sobra é dividido pelas parcelas que faltam; se a parcela ficar abaixo
 * do mínimo, ela para no mínimo e o plano termina antes (o lance reduz o prazo).
 * Devolve o último mês com parcela.
 */
export function aplicarLance(
  plano: { parcelas: number[]; fundoComum: number[]; taxaAdm: number[]; fundoReserva: number[] },
  c: number,
  prazo: number,
  valor: number,
  minimo: number,
): number {
  if (valor <= 0 || c >= prazo) return prazo;
  const resto = prazo - c;
  let saldo = 0;
  for (let k = c; k < prazo; k++) saldo += plano.parcelas[k];
  const novo = Math.max(0, saldo - valor);
  let meses = resto;
  if (novo / resto < minimo) meses = Math.max(novo > 0 ? 1 : 0, Math.min(resto, Math.floor(novo / Math.max(minimo, 1e-9))));
  const porMes = meses > 0 ? novo / meses : 0;
  for (let k = c; k < prazo; k++) {
    const velho = plano.parcelas[k];
    const r = k < c + meses && velho > 0 ? porMes / velho : 0;
    plano.parcelas[k] *= r;
    plano.fundoComum[k] *= r;
    plano.taxaAdm[k] *= r;
    plano.fundoReserva[k] *= r;
  }
  return c + meses;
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
   * depois, se o cliente não usar a carta, ela rende a Selic (bruto, sem IR).
   */
  credito: number[];
  /** Total desembolsado acumulado (0..prazo). */
  desembolsado: number[];
  /** Total pago acumulado em reais de hoje, sem reajuste (0..prazo). */
  pagoHoje: number[];
  /** Taxa de administração + fundo de reserva pagos, acumulados (0..prazo). */
  taxasPagas: number[];
  /** Saldo no CDB (líquido de IR quando descontarIR), com os aportes escolhidos em `cdbAportes` (0..prazo). */
  cdb: number[];
  /** CDB com aportes iguais aos pagos no consórcio. */
  cdbReal: number[];
  /** CDB com aporte fixo da primeira parcela. */
  cdbFixo: number[];
  /** Saldo no Tesouro Selic / caixinha, com os mesmos aportes do `cdb` (0..prazo). */
  tesouro: number[];
  /** Aportes mês a mês usados no `cdb` (índice 0 = mês 1). */
  aportes: number[];
  /** Custo contratado: soma das parcelas e do lance livre sem reajuste, em reais de hoje. Igual a `totalPagoHoje`. */
  totalContratado: number;
  /** Custo projetado: soma mês a mês do que sai do bolso com os reajustes configurados (INCC). */
  totalProjetado: number;
  /** Taxa de administração total do plano, em DECIMAL (0,28 = 28%). Quem exibe multiplica por 100. */
  taxaAdmTotal: number;
  /** Custo das taxas do plano inteiro, em reais de hoje (adm + fundo + seguro). */
  custoTaxasHoje: number;
  /** Soma de todas as parcelas em reais de hoje (sem reajuste). */
  totalPagoHoje: number;
  /** Primeiro mês em que a correção acumulada da carta já cobre todas as taxas do plano. */
  mesCobreTaxas: number | null;
  /** Taxa anual efetiva do CDB usada (decimal). */
  taxaCdb: number;
  /** Último mês com parcela (o lance pode encurtar o plano). */
  fimPlano: number;
  /**
   * Quitação extraordinária: quando a contemplação cai perto do fim e o cliente vinha pagando
   * parcela reduzida, o fundo comum e o fundo de reserva que deixaram de ser pagos se concentram
   * nas poucas parcelas que sobram, e a última fica muito acima das anteriores. O valor é devido
   * (o total contratado não muda) — o que faltava era avisar. `null` quando não há concentração.
   * Pedido do Raul, 13/12/2026.
   */
  quitacao: { mes: number; valor: number; vezes: number } | null;
  /**
   * Lance embutido em reais DA CONTEMPLAÇÃO (carta já corrigida pelo INCC): é o que de fato sai do
   * crédito do cliente e o que a tela e o PDF mostram. Mesma base usada em `credito[c]`.
   */
  lanceEmbutido: number;
  /**
   * Lance livre em reais DA CONTEMPLAÇÃO (carta já corrigida): é o que sai do bolso nesse mês e o
   * que a tela e o PDF mostram. Mesma base do `lanceEmbutido` e do `credito[c]`.
   */
  lanceLivre: number;
  /** Lance livre em reais de hoje, base usada no custo contratado. */
  lanceLivreHoje: number;
  /** Lance embutido em reais de hoje, base usada na amortização do saldo devedor. */
  lanceEmbutidoHoje: number;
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
  const cheia = plano.parcelas[0];
  reduzirAteContemplacao(plano, c, prazo, pct(p.parcelaReduzida ?? 100));
  const { emb, liv } = lancesEfetivos(p, c, prazo);
  const lanceEmbutidoHoje = p.valorCarta * emb;
  const lanceLivreHoje = p.valorCarta * liv;
  const fimPlano = aplicarLance(plano, c, prazo, lanceEmbutidoHoje + lanceLivreHoje, cheia * pct(PARCELA_MINIMA));

  // saldo devedor (reais de hoje) antes de cada parcela, para o seguro
  const restante: number[] = new Array(prazo + 1).fill(0);
  for (let k = prazo - 1; k >= 0; k--) restante[k] = restante[k + 1] + plano.parcelas[k];

  const incc = pct(p.incc);
  const seguro = p.seguroAtivo ? pct(p.seguroPctMes) : 0;
  // fator da carta no mês da contemplação: base dos lances (embutido e livre)
  const fcCarta = fatorCorrecao(incc, c, p.reajuste);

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
    // lance livre sai do bolso no mês da contemplação
    const lanceMes = k === c ? lanceLivreHoje : 0;
    parcela.push(valor);
    // o lance livre é percentual da CARTA no mês da contemplação, então corrige pelo fator da
    // carta naquele mês (fc), não pelo fator da parcela do mês anterior (f). Nos meses de
    // reajuste anual os dois diferem, e o desembolso saía de uma base e a exibição de outra
    // (Raul, 13/12/2026).
    desembolsado.push(desembolsado[k - 1] + valor + lanceMes * fcCarta);
    pagoHoje.push(pagoHoje[k - 1] + plano.parcelas[k - 1] + seg + lanceMes);
    taxasPagas.push(taxasPagas[k - 1] + (plano.taxaAdm[k - 1] + plano.fundoReserva[k - 1] + seg) * f);
  }

  const credito = curvaCarta(p, c, prazo);

  // aportes no CDB: 'real' = exatamente o que saiu do bolso no consórcio em cada mês (parcela reajustada + lance livre);
  // 'fixo' = a 1ª parcela, sem reajuste, em todos os meses com parcela
  const aportesReal = desembolsado.slice(1).map((v, i) => v - desembolsado[i]);
  const aportesFixo = parcela.slice(1).map((_, i) => (i < fimPlano ? parcela[1] : 0));
  const taxaCdb = pct(p.cdi) * pct(p.cdbPctCdi);
  const cdbReal = aplicarAportes(aportesReal, taxaCdb, p.descontarIR);
  const cdbFixo = aplicarAportes(aportesFixo, taxaCdb, p.descontarIR);
  const fixo = p.cdbAportes === 'fixo';
  const aportes = fixo ? aportesFixo : aportesReal;
  const cdb = fixo ? cdbFixo : cdbReal;
  const tesouro = aplicarAportes(aportes, pct(p.tesouroSelic), p.descontarIR);

  const totalPagoHoje = plano.parcelas.reduce((s, v) => s + v, 0) + seguroHoje + lanceLivreHoje;
  const custoTaxasHoje = totalPagoHoje - p.valorCarta;
  let mesCobreTaxas: number | null = null;
  for (let m = 1; m <= prazo; m++) {
    if (credito[m] - p.valorCarta >= custoTaxasHoje) {
      mesCobreTaxas = m;
      break;
    }
  }

  // Quitação extraordinária: contemplação perto do fim com parcela reduzida concentra o fundo
  // comum e o fundo de reserva não pagos nas poucas parcelas que restam. O valor é devido; só
  // precisa ser avisado. Sinaliza quando a última parcela passa do dobro da parcela cheia.
  const parcelaCheiaHoje = cheia;
  const ultima = plano.parcelas[fimPlano - 1] ?? 0;
  const quitacao =
    ultima > parcelaCheiaHoje * 2 && parcelaCheiaHoje > 0
      ? { mes: fimPlano, valor: parcela[fimPlano] ?? 0, vezes: ultima / parcelaCheiaHoje }
      : null;

  return {
    prazo,
    contemplacao: c,
    parcela,
    credito,
    desembolsado,
    pagoHoje,
    taxasPagas,
    cdb,
    cdbReal,
    cdbFixo,
    tesouro,
    aportes,
    totalContratado: totalPagoHoje,
    totalProjetado: desembolsado[prazo],
    taxaAdmTotal: plano.taxaAdmTotal,
    custoTaxasHoje,
    totalPagoHoje,
    mesCobreTaxas,
    taxaCdb,
    fimPlano,
    quitacao,
    // exibidos na mesma base do crédito: percentual sobre a carta corrigida na contemplação
    lanceEmbutido: lanceEmbutidoHoje * fcCarta,
    lanceLivre: lanceLivreHoje * fcCarta,
    lanceLivreHoje,
    lanceEmbutidoHoje,
  };
}

/**
 * A carta nas duas vidas, contemplada no mês `c`:
 * até c, o valor inteiro da carta corrige pelo INCC (igual à parcela); no mês c, o valor corrigido (menos o lance
 * embutido) vira o capital inicial e rende a Selic em juros compostos até o fim do plano.
 * Sem desconto de IR ou de outros encargos: é projeção, sujeita às condições da administradora.
 *
 * O lance embutido é um percentual do CRÉDITO NA CONTEMPLAÇÃO (carta já corrigida pelo INCC), que é
 * como a administradora contrata: quem pede 25% de embutido recebe 75% do crédito daquele mês.
 * `simular()` devolve esse mesmo valor em `lanceEmbutido`, para que tela, PDF e amortização usem
 * uma base só (auditoria de 13/12/2026).
 */
export function curvaCarta(p: Parametros, c: number, prazo: number = Math.round(p.prazo)): number[] {
  const incc = pct(p.incc);
  const selicMes = Math.pow(1 + pct(p.selic), 1 / 12) - 1;
  // lance embutido sai da própria carta: o cliente recebe a carta menos o lance
  const naContemplacao = p.valorCarta * fatorCorrecao(incc, c, p.reajuste) * (1 - lancesEfetivos(p, c, prazo).emb);
  const out: number[] = [];
  for (let m = 0; m <= prazo; m++) {
    if (m < c) {
      out.push(p.valorCarta * fatorCorrecao(incc, m, p.reajuste));
      continue;
    }
    out.push(naContemplacao * Math.pow(1 + selicMes, m - c));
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
  base: BaseFinanciamento;
  /** Valor do imóvel (ou do crédito) que o financiamento paga. */
  valor: number;
  entrada: number;
  financiado: number;
  sac: ReturnType<typeof resumoFinanciamento> & { tabela: LinhaFinanciamento[] };
  price: ReturnType<typeof resumoFinanciamento> & { tabela: LinhaFinanciamento[] };
}

/**
 * Financiamento comparado, no prazo típico do financiamento, em valores contratados (sem TR nem seguros):
 * - 'imovel': o mesmo imóvel (valor da carta), com a entrada configurada;
 * - 'credito': o banco empresta o mesmo crédito que a carta libera ao cliente (carta − lance embutido), sem entrada.
 * A entrada conta uma vez só no custo total. Juros anuais efetivos viram mensais equivalentes em tabelaSAC/tabelaPrice.
 */
export function compararFinanciamento(p: Parametros): ComparacaoFinanciamento {
  const base: BaseFinanciamento = p.baseFinanciamento === 'credito' ? 'credito' : 'imovel';
  const prazo = Math.max(1, Math.round(p.prazo));
  const c = Math.min(prazo, Math.max(1, Math.round(p.mesContemplacao)));
  const e = Math.min(0.95, Math.max(0, pct(p.entradaFinanciamento)));
  let valor: number;
  let entrada: number;
  if (base === 'credito') {
    // "Mesmo crédito" (Raul, 13/12/2026): o banco tem que EMPRESTAR o mesmo crédito que a carta
    // libera, mantendo o percentual de entrada configurado. O valor do imóvel sobe na proporção
    // (crédito ÷ (1 − entrada%)), de modo que, depois da entrada, o financiado seja o crédito.
    // Ex.: crédito 150.000 com 30% → imóvel 214.285,71, entrada 64.285,71, financiado 150.000.
    const credito = p.valorCarta * (1 - lancesEfetivos(p, c, prazo).emb);
    valor = credito / (1 - e);
    entrada = valor - credito;
  } else {
    valor = p.valorCarta;
    entrada = valor * e;
  }
  const financiado = valor - entrada;
  const n = Math.max(1, Math.round(p.prazoFinanciamento || p.prazo));
  const sac = tabelaSAC(financiado, pct(p.jurosFinanciamento), n);
  const price = tabelaPrice(financiado, pct(p.jurosFinanciamento), n);
  return {
    base,
    valor,
    entrada,
    financiado,
    sac: { ...resumoFinanciamento(sac), tabela: sac },
    price: { ...resumoFinanciamento(price), tabela: price },
  };
}
