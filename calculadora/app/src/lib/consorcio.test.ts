import { describe, expect, it } from 'vitest';
import { planoParcelas } from './antecipacao';
import { cenarios, compararFinanciamento, simular } from './consorcio';
import { PADRAO } from './defaults';

describe('plano de parcelas', () => {
  it('sem antecipação: carta × (1 + adm + fundo) / prazo', () => {
    const p = planoParcelas(150_000, 240, 0.22, 0.02);
    expect(p.parcelas[0]).toBeCloseTo((150_000 * 1.24) / 240, 8);
    expect(p.parcelas.reduce((a, b) => a + b, 0)).toBeCloseTo(150_000 * 1.24, 4);
  });
  it('com antecipação: 2 primeiras mais caras, demais mais baratas, taxa total menor', () => {
    const sem = planoParcelas(150_000, 240, 0.22, 0.02);
    const com = planoParcelas(150_000, 240, 0.22, 0.02, { pctPorParcela: 0.01, parcelasAntecipadas: 2, taxaAdmResultante: 0.19 });
    expect(com.parcelas[0]).toBeGreaterThan(sem.parcelas[0]);
    expect(com.parcelas[0]).toBeCloseTo(com.parcelas[2] + 1500, 8);
    expect(com.parcelas[2]).toBeLessThan(sem.parcelas[2]);
    expect(com.taxaAdm.reduce((a, b) => a + b, 0)).toBeCloseTo(150_000 * 0.19, 4);
    expect(com.taxaAdmTotal).toBe(0.19);
  });
});

describe('parcela do Raul (11/12/2026): (carta ÷ prazo) × [(1 + FR) × % + taxa]', () => {
  const tabela: [number, number, number, number][] = [
    [100_000, 329.17, 414.17, 541.67],
    [120_000, 395.0, 497.0, 650.0],
    [200_000, 658.33, 828.33, 1083.33],
    [500_000, 1645.83, 2070.83, 2708.33],
    [1_000_000, 3291.67, 4141.67, 5416.67],
  ];
  for (const [carta, p50, p70, p100] of tabela) {
    it(`R$ ${carta / 1000} mil: 50%, 70% e cheia`, () => {
      const base = { ...PADRAO, valorCarta: carta, prazo: 240, taxaAdm: 28, fundoReserva: 2, mesContemplacao: 60 };
      expect(simular({ ...base, parcelaReduzida: 50 }).parcela[1]).toBeCloseTo(p50, 2);
      expect(simular({ ...base, parcelaReduzida: 70 }).parcela[1]).toBeCloseTo(p70, 2);
      expect(simular({ ...base, parcelaReduzida: 100 }).parcela[1]).toBeCloseTo(p100, 2);
    });
  }
  it('parcela cheia não muda depois da contemplação (só o reajuste)', () => {
    const s = simular({ ...PADRAO, valorCarta: 100_000, parcelaReduzida: 100, mesContemplacao: 30, reajuste: 'anual', incc: 0 });
    expect(s.parcela[31]).toBeCloseTo(s.parcela[30], 8);
  });
});

describe('simulação', () => {
  const s = simular(PADRAO);
  it('crédito corrige pelo INCC até a contemplação', () => {
    expect(s.credito[0]).toBe(150_000);
    expect(s.credito[12]).toBeCloseTo(159_000, 6);
    expect(s.credito[60]).toBeCloseTo(150_000 * Math.pow(1.06, 5), 4);
  });
  it('depois da contemplação a carta rende a Selic (líquida de IR)', () => {
    const ganho = s.credito[60] * (1 + PADRAO.selic / 100 - 1);
    expect(s.credito[72]).toBeCloseTo(s.credito[60] + ganho * (1 - 0.2), 4);
    expect(s.credito[72] - s.credito[60]).toBeGreaterThan(s.credito[60] * 0.06);
  });
  it('a parcela segue o INCC mesmo depois da contemplação', () => {
    expect(s.parcela[73]).toBeCloseTo(s.parcela[61] * 1.06, 8);
  });
  it('pago em reais de hoje não tem reajuste', () => {
    expect(s.pagoHoje[13]).toBeCloseTo(s.pagoHoje[1] * 13, 6);
    expect(s.pagoHoje[s.prazo]).toBeCloseTo(s.totalPagoHoje, 6);
  });
  it('parcela reajusta no aniversário', () => {
    expect(s.parcela[12]).toBeCloseTo(s.parcela[1], 8);
    expect(s.parcela[13]).toBeCloseTo(s.parcela[1] * 1.06, 8);
  });
  it('desembolso é a soma das parcelas', () => {
    expect(s.desembolsado[3]).toBeCloseTo(s.parcela[1] * 3, 8);
  });
  it('mês em que a correção cobre as taxas', () => {
    expect(s.mesCobreTaxas).toBe(60);
  });
  it('cenários: contemplar antes deixa a carta maior no fim do plano', () => {
    const [c12, c60] = cenarios(PADRAO, [12, 60]);
    expect(c12.naContemplacao).toBeCloseTo(159_000, 4);
    expect(c12.noFim).toBeGreaterThan(c60.noFim);
  });
});

describe('financiamento', () => {
  it('financia carta menos entrada', () => {
    const f = compararFinanciamento(PADRAO);
    expect(f.financiado).toBe(105_000);
    expect(f.sac.tabela.length).toBe(432);
    expect(f.price.totalJuros).toBeGreaterThan(f.sac.totalJuros);
  });
});

describe('parcela reduzida', () => {
  const base = { ...PADRAO, incc: 0, seguroAtivo: false, antecipar: false, mesContemplacao: 60 };
  it('paga 70% até a contemplação; depois, saldo devedor dividido pelo que falta', () => {
    const cheia = simular({ ...base, parcelaReduzida: 100 });
    const red = simular({ ...base, parcelaReduzida: 70 });
    // só fundo comum + reserva encolhem; a taxa de administração segue cheia
    const fcfr = (base.valorCarta / 240) * 1.02;
    expect(red.parcela[1]).toBeCloseTo(cheia.parcela[1] - fcfr * 0.3, 6);
    expect(red.parcela[60]).toBeCloseTo(red.parcela[1], 6);
    const saldo = cheia.totalPagoHoje - red.pagoHoje[60];
    expect(red.parcela[61]).toBeCloseTo(saldo / 180, 6);
    expect(red.parcela[240]).toBeCloseTo(saldo / 180, 6);
    expect(red.totalPagoHoje).toBeCloseTo(cheia.totalPagoHoje, 4);
  });
});

describe('financiamento do Raul (11/12/2026): R$ 100 mil financiados', () => {
  it('SAC ~R$ 1.181,44 e Price ~R$ 965,52', () => {
    const f = compararFinanciamento({ ...PADRAO, valorCarta: 100_000, entradaFinanciamento: 0 });
    expect(Math.abs(f.sac.primeiraParcela - 1181.44)).toBeLessThan(1.5);
    expect(Math.abs(f.price.primeiraParcela - 965.52)).toBeLessThan(1.5);
  });
});

describe('modalidades de contemplação', () => {
  const base = { ...PADRAO, valorCarta: 100_000, incc: 0, mesContemplacao: 60, parcelaReduzida: 100 };
  it('sorteio com parcela cheia: nada muda', () => {
    const s = simular({ ...base, modalidade: 'sorteio' });
    expect(s.parcela[61]).toBeCloseTo(s.parcela[60], 8);
    expect(s.fimPlano).toBe(240);
  });
  it('lance embutido: carta menor e parcela menor depois', () => {
    const s = simular({ ...base, modalidade: 'embutido', lanceEmbutido: 25 });
    expect(s.credito[60]).toBeCloseTo(75_000, 4);
    expect(s.parcela[61]).toBeLessThan(s.parcela[60]);
    expect(s.lanceEmbutido).toBeCloseTo(25_000, 6);
  });
  it('lance livre grande: parcela para no mínimo e o prazo encurta', () => {
    const s = simular({ ...base, modalidade: 'livre', lanceLivre: 60, parcelaMinima: 50 });
    expect(s.parcela[61]).toBeGreaterThanOrEqual(s.parcela[1] * 0.5 - 1e-6);
    expect(s.fimPlano).toBeLessThan(240);
    expect(s.parcela[240]).toBe(0);
    expect(s.credito[60]).toBeCloseTo(100_000, 4);
  });
});
