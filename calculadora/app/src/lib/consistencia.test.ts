import { describe, expect, it } from 'vitest';
import { compararFinanciamento, simular, type Modalidade, type Parametros } from './consorcio';
import { aliquotaIR, fatorCorrecao, tabelaPrice, tabelaSAC, taxaMensal } from './finance';
import { composicaoParcela } from './derivados';
import { PADRAO } from './defaults';

/** Combinações variadas: crédito, prazo, taxas, índices, contemplação, parcela, lance, IR e aportes. */
const combinacoes: Partial<Parametros>[] = [];
for (const valorCarta of [80_000, 150_000, 1_000_000])
  for (const prazo of [120, 240])
    for (const mesContemplacao of [1, 37, prazo])
      for (const parcelaReduzida of [100, 70, 50])
        for (const modalidade of ['sorteio', 'embutido', 'hibrido', 'livre'] as Modalidade[])
          combinacoes.push({ valorCarta, prazo, mesContemplacao, parcelaReduzida, modalidade, lanceEmbutido: 20, lanceLivre: 15 });
const variacoes: Partial<Parametros>[] = [
  { taxaAdm: 15, fundoReserva: 1, incc: 4, selic: 10, cdi: 9.5, descontarIR: false, reajuste: 'mensal' },
  { taxaAdm: 28, fundoReserva: 2, incc: 6, selic: 13.5, cdi: 13, descontarIR: true, reajuste: 'anual' },
  { taxaAdm: 22, fundoReserva: 3, incc: 0, selic: 0, cdi: 0, descontarIR: true, reajuste: 'anual', seguroAtivo: true },
];
const casos = combinacoes.flatMap((c, i) => [{ ...PADRAO, ...c, ...variacoes[i % variacoes.length] } as Parametros]);
const soma = (a: number[]) => a.reduce((s, v) => s + v, 0);

describe(`consistência do motor (${casos.length} combinações)`, () => {
  it('custo projetado = soma mês a mês do que saiu do bolso, com reajuste', () => {
    for (const p of casos) {
      const s = simular(p);
      // o lance livre corrige pelo fator da carta no mês da contemplação (não o da parcela anterior)
      const projetado = soma(s.parcela.slice(1)) + s.lanceLivreHoje * fatorCorrecao(p.incc / 100, s.contemplacao, p.reajuste);
      expect(s.totalProjetado).toBeCloseTo(projetado, 4);
      expect(s.totalProjetado).toBeCloseTo(s.desembolsado[s.prazo], 6);
    }
  });

  it('custo contratado (sem reajuste) + lance embutido = carta × (1 + taxa + fundo); lance não é cobrado duas vezes', () => {
    for (const p of casos) {
      if (p.seguroAtivo) continue;
      const s = simular(p);
      // o lance só antecipa o saldo devedor. O livre sai do bolso (está no contratado); o embutido é pago com a
      // própria carta (o cliente recebe a carta menor), então não entra no que sai do bolso
      // na amortização o lance vale em reais de hoje (lanceEmbutidoHoje); `lanceEmbutido` é o mesmo
      // lance em reais da contemplação, que é o que o cliente vê sair do crédito
      expect(s.totalContratado + s.lanceEmbutidoHoje).toBeCloseTo(p.valorCarta * (1 + p.taxaAdm / 100 + p.fundoReserva / 100), 4);
      if (p.incc === 0) expect(s.totalProjetado).toBeCloseTo(s.totalContratado, 4);
    }
  });

  it('o lance embutido sai da carta; o lance livre sai do bolso no mês da contemplação', () => {
    for (const p of casos) {
      const s = simular(p);
      const c = s.contemplacao;
      const fc = fatorCorrecao(p.incc / 100, c, p.reajuste);
      // o crédito recebido é a carta corrigida menos o lance embutido, os dois na mesma base
      expect(s.credito[c]).toBeCloseTo(p.valorCarta * fc - s.lanceEmbutido, 4);
      expect(s.lanceEmbutido).toBeCloseTo(s.lanceEmbutidoHoje * fc, 6);
      const parcelaC = s.parcela[c];
      // o lance livre sai do bolso já corrigido pela carta daquele mês
      expect(s.desembolsado[c] - s.desembolsado[c - 1]).toBeCloseTo(parcelaC + s.lanceLivre, 4);
      expect(s.lanceLivre).toBeCloseTo(s.lanceLivreHoje * fc, 6);
    }
  });

  it('carta: INCC no valor inteiro até a contemplação; depois, juros compostos da Selic, sem IR', () => {
    for (const p of casos) {
      const s = simular(p);
      const c = s.contemplacao;
      for (const m of [0, Math.floor(c / 2), c - 1].filter((m) => m >= 0 && m < c)) expect(s.credito[m]).toBeCloseTo(p.valorCarta * fatorCorrecao(p.incc / 100, m, p.reajuste), 6);
      const i = Math.pow(1 + p.selic / 100, 1 / 12) - 1;
      expect(s.credito[s.prazo]).toBeCloseTo(s.credito[c] * Math.pow(1 + i, s.prazo - c), 4);
    }
  });

  it('parcela reduzida: o que deixou de ser pago volta dividido pelas parcelas depois da contemplação', () => {
    for (const p of casos) {
      if (p.modalidade !== 'sorteio' || p.seguroAtivo || p.parcelaReduzida === 100) continue;
      const cheia = simular({ ...p, parcelaReduzida: 100, incc: 0 });
      const red = simular({ ...p, incc: 0 });
      expect(red.totalContratado).toBeCloseTo(cheia.totalContratado, 4);
      if (red.contemplacao < red.prazo) expect(red.parcela[red.contemplacao + 1]).toBeGreaterThan(cheia.parcela[cheia.contemplacao + 1]);
    }
  });

  it('CDB: juros compostos por aporte e IR calculado aporte por aporte', () => {
    for (const p of casos.slice(0, 40)) {
      const s = simular({ ...p, cdbAportes: 'real' });
      const i = taxaMensal((p.cdi / 100) * (p.cdbPctCdi / 100));
      const n = s.prazo;
      let esperado = 0;
      s.aportes.forEach((a, k) => {
        const meses = n - (k + 1);
        const bruto = a * Math.pow(1 + i, meses);
        esperado += p.descontarIR ? bruto - (bruto - a) * aliquotaIR(meses * 30) : bruto;
      });
      expect(s.cdb[n]).toBeCloseTo(esperado, 3);
      // aportes reais = exatamente o que saiu do bolso no consórcio
      expect(soma(s.aportes)).toBeCloseTo(s.totalProjetado, 4);
    }
  });

  it('CDB com parcela fixa: a 1ª parcela, sem reajuste, enquanto o plano tiver parcela', () => {
    const s = simular({ ...PADRAO, cdbAportes: 'fixo', incc: 6 });
    expect(s.aportes.every((a) => a === s.parcela[1] || a === 0)).toBe(true);
    expect(s.cdb).toBe(s.cdbFixo);
    expect(s.cdbFixo[s.prazo]).toBeLessThan(s.cdbReal[s.prazo]);
  });
});

describe('financiamento', () => {
  it('SAC e Price: taxa efetiva anual vira mensal equivalente; amortização soma o principal; saldo zera', () => {
    for (const [principal, juros, n] of [[105_000, 0.12, 432], [700_000, 0.1, 360], [50_000, 0.15, 120]] as const) {
      const i = taxaMensal(juros);
      expect(Math.pow(1 + i, 12)).toBeCloseTo(1 + juros, 12);
      for (const t of [tabelaSAC(principal, juros, n), tabelaPrice(principal, juros, n)]) {
        expect(soma(t.map((l) => l.amortizacao))).toBeCloseTo(principal, 4);
        expect(t[t.length - 1].saldo).toBeCloseTo(0, 4);
        expect(soma(t.map((l) => l.parcela))).toBeCloseTo(principal + soma(t.map((l) => l.juros)), 4);
      }
      expect(tabelaPrice(principal, juros, n)[0].parcela).toBeCloseTo((principal * i) / (1 - Math.pow(1 + i, -n)), 6);
    }
  });

  it('mesmo imóvel: entrada uma vez só; mesmo crédito: o banco empresta o que a carta libera, sem entrada', () => {
    const p = { ...PADRAO, valorCarta: 200_000, modalidade: 'embutido' as const, lanceEmbutido: 20 };
    const imovel = compararFinanciamento({ ...p, baseFinanciamento: 'imovel' });
    expect(imovel.entrada + imovel.financiado).toBeCloseTo(200_000, 6);
    expect(imovel.sac.totalPago - imovel.sac.totalJuros).toBeCloseTo(imovel.financiado, 4);
    // "Mesmo crédito" mantém o percentual de entrada e sobe o imóvel na proporção, de modo que o
    // banco financie exatamente o crédito que a carta libera (Raul, 13/12/2026)
    const cred = compararFinanciamento({ ...p, baseFinanciamento: 'credito' });
    expect(cred.financiado).toBeCloseTo(160_000, 6);
    expect(cred.valor).toBeCloseTo(160_000 / (1 - 0.3), 4);
    expect(cred.entrada).toBeCloseTo(cred.valor - 160_000, 6);
    expect(cred.entrada / cred.valor).toBeCloseTo(0.3, 9);
  });
});

/**
 * Correção do Raul (13/12/2026): a PARCELA é corrigida pelo INCC do primeiro ao último mês.
 * A Selic só corrige a CARTA depois da contemplação. Os cartões do passo "O tempo" mostravam
 * parcela nos dois lados e diziam "Selic" no segundo, dando a entender que a parcela trocava
 * de índice na contemplação.
 */
describe('a parcela segue o INCC do início ao fim; a Selic é só da carta', () => {
  it('a razão entre parcelas de anos seguidos é o INCC, inclusive atravessando a contemplação', () => {
    for (const p of casos) {
      // fora: parcela reduzida e lance mudam o PATAMAR da parcela na contemplação (regra própria,
      // amortização do saldo devedor); o que se testa aqui é só o índice de reajuste
      if (p.seguroAtivo || p.parcelaReduzida !== 100) continue;
      if (p.modalidade !== 'sorteio') continue;
      const s = simular(p);
      if (s.fimPlano < s.prazo) continue;
      const incc = p.incc / 100;
      for (const m of [1, 13, 25]) {
        const depois = m + 12;
        if (depois > s.prazo || s.parcela[m] === 0 || s.parcela[depois] === 0) continue;
        const esperado = p.reajuste === 'anual' ? 1 + incc : Math.pow(1 + incc, 1);
        expect(s.parcela[depois] / s.parcela[m]).toBeCloseTo(esperado, 6);
      }
    }
  });

  it('mudar a Selic não mexe em nenhuma parcela, só na carta depois da contemplação', () => {
    const base = { ...PADRAO, valorCarta: 150_000, prazo: 240, mesContemplacao: 60 };
    const a = simular({ ...base, selic: 9 });
    const b = simular({ ...base, selic: 13.5 });
    expect(a.parcela).toEqual(b.parcela);
    expect(a.totalContratado).toBeCloseTo(b.totalContratado, 9);
    expect(a.totalProjetado).toBeCloseTo(b.totalProjetado, 9);
    // a carta só diverge depois da contemplação
    expect(a.credito[60]).toBeCloseTo(b.credito[60], 6);
    expect(b.credito[240]).toBeGreaterThan(a.credito[240]);
  });

  it('mudar o INCC mexe na parcela e na carta antes da contemplação', () => {
    const base = { ...PADRAO, valorCarta: 150_000, prazo: 240, mesContemplacao: 60 };
    const a = simular({ ...base, incc: 4 });
    const b = simular({ ...base, incc: 8 });
    expect(b.parcela[240]).toBeGreaterThan(a.parcela[240]);
    expect(b.credito[59]).toBeGreaterThan(a.credito[59]);
  });
});

/** Auditoria de 13/12/2026 (agente do Raul). */
describe('auditoria: lance embutido na mesma base e combinações cruzadas', () => {
  it('o lance embutido exibido é o que sai do crédito: exibido + crédito = carta corrigida', () => {
    for (const mesContemplacao of [1, 12, 60, 137, 240])
      for (const lanceEmbutido of [5, 15, 25])
        for (const parcelaReduzida of [100, 70, 50]) {
          const p = { ...PADRAO, valorCarta: 150_000, prazo: 240, mesContemplacao, parcelaReduzida, modalidade: 'embutido' as const, lanceEmbutido };
          const s = simular(p);
          const corrigida = p.valorCarta * fatorCorrecao(p.incc / 100, s.contemplacao, p.reajuste);
          expect(s.lanceEmbutido + s.credito[s.contemplacao]).toBeCloseTo(corrigida, 4);
          // a amortização usa o mesmo lance, em reais de hoje
          expect(s.lanceEmbutido).toBeCloseTo(s.lanceEmbutidoHoje * fatorCorrecao(p.incc / 100, s.contemplacao, p.reajuste), 6);
        }
  });

  it('parcela reduzida: só fundo comum e fundo de reserva encolhem; a taxa de administração é cheia', () => {
    const base = { ...PADRAO, valorCarta: 150_000, prazo: 240, mesContemplacao: 60, incc: 0 };
    const cheia = composicaoParcela({ ...base, parcelaReduzida: 100 }, simular({ ...base, parcelaReduzida: 100 }), false, 1);
    for (const red of [70, 50]) {
      const p = { ...base, parcelaReduzida: red };
      const c = composicaoParcela(p, simular(p), false, 1);
      expect(c.adm).toBeCloseTo(cheia.adm, 6);
      expect(c.fundoComum).toBeCloseTo(cheia.fundoComum * (red / 100), 6);
      expect(c.reserva).toBeCloseTo(cheia.reserva * (red / 100), 6);
    }
  });

  it('Price e SAC: cada um com a sua parcela e o seu total, sem trocar de tabela', () => {
    const p = { ...PADRAO, valorCarta: 150_000, prazo: 240 };
    const f = compararFinanciamento(p);
    expect(f.price.primeiraParcela).not.toBeCloseTo(f.sac.primeiraParcela, 2);
    // Price: parcela constante. SAC: decrescente
    expect(f.price.primeiraParcela).toBeCloseTo(f.price.ultimaParcela, 6);
    expect(f.sac.ultimaParcela).toBeLessThan(f.sac.primeiraParcela);
    // Price paga mais juros que o SAC no mesmo prazo
    expect(f.price.totalJuros).toBeGreaterThan(f.sac.totalJuros);
  });

  it('combinação cruzada: reduzida + embutido + contemplação + Price continua coerente', () => {
    for (const parcelaReduzida of [100, 50])
      for (const lanceEmbutido of [0, 25])
        for (const mesContemplacao of [12, 60, 200]) {
          const p = { ...PADRAO, valorCarta: 300_000, prazo: 240, mesContemplacao, parcelaReduzida,
            modalidade: (lanceEmbutido ? 'embutido' : 'sorteio') as Modalidade, lanceEmbutido };
          const s = simular(p);
          // nada negativo, nada NaN
          expect(Number.isFinite(s.totalContratado) && s.totalContratado > 0).toBe(true);
          expect(s.credito.every((v) => Number.isFinite(v) && v >= 0)).toBe(true);
          expect(s.parcela.every((v) => Number.isFinite(v) && v >= 0)).toBe(true);
          // o contratado não depende do índice: sem INCC, contratado = projetado
          const semIncc = simular({ ...p, incc: 0 });
          expect(semIncc.totalProjetado).toBeCloseTo(semIncc.totalContratado, 4);
        }
  });
});

/** Três ajustes finais pedidos pelo Raul em 13/12/2026. */
describe('ajustes finais de 13/12', () => {
  it('lance livre e híbrido: o exibido é o que sai do bolso, inclusive nos meses de reajuste', () => {
    for (const modalidade of ['livre', 'hibrido'] as Modalidade[])
      for (const mesContemplacao of [12, 13, 24, 25, 60, 61, 120])
        for (const reajuste of ['anual', 'mensal'] as const) {
          const p = { ...PADRAO, valorCarta: 150_000, prazo: 240, mesContemplacao, modalidade, reajuste, lanceLivre: 20, lanceEmbutido: 25, incc: 6 };
          const s = simular(p);
          const c = s.contemplacao;
          const fc = fatorCorrecao(p.incc / 100, c, p.reajuste);
          // o que sai do bolso no mês da contemplação = parcela daquele mês + lance livre exibido
          expect(s.desembolsado[c] - s.desembolsado[c - 1]).toBeCloseTo(s.parcela[c] + s.lanceLivre, 4);
          expect(s.lanceLivre).toBeCloseTo(s.lanceLivreHoje * fc, 6);
          // embutido na mesma base: exibido + crédito = carta corrigida
          expect(s.lanceEmbutido + s.credito[c]).toBeCloseTo(p.valorCarta * fc, 4);
          // o CDB recebe exatamente os mesmos aportes que saíram do bolso
          expect(soma(s.aportes)).toBeCloseTo(s.totalProjetado, 4);
        }
  });

  it('quitação extraordinária é sinalizada, sem eliminar valor devido nem criar teto', () => {
    const p = { ...PADRAO, valorCarta: 300_000, prazo: 120, parcelaReduzida: 50, mesContemplacao: 120, modalidade: 'sorteio' as const };
    const s = simular(p);
    // o total contratado continua inteiro: nada foi apagado nem limitado
    expect(s.totalContratado).toBeCloseTo(300_000 * (1 + p.taxaAdm / 100 + p.fundoReserva / 100), 4);
    expect(s.quitacao).not.toBeNull();
    expect(s.quitacao!.mes).toBe(s.fimPlano);
    expect(s.quitacao!.valor).toBeCloseTo(s.parcela[s.fimPlano], 6);
    // plano normal não dispara o aviso
    expect(simular({ ...PADRAO, valorCarta: 300_000, prazo: 120, parcelaReduzida: 50, mesContemplacao: 12 }).quitacao).toBeNull();
    expect(simular({ ...PADRAO, parcelaReduzida: 100 }).quitacao).toBeNull();
  });

  it('"mesmo crédito" mantém a entrada e financia exatamente o crédito da carta', () => {
    for (const valorCarta of [80_000, 150_000, 420_000])
      for (const entradaFinanciamento of [0, 20, 30, 50])
        for (const lanceEmbutido of [0, 25]) {
          const p = { ...PADRAO, valorCarta, entradaFinanciamento, baseFinanciamento: 'credito' as const,
            modalidade: (lanceEmbutido ? 'embutido' : 'sorteio') as Modalidade, lanceEmbutido };
          const f = compararFinanciamento(p);
          const s = simular(p);
          const credito = valorCarta - s.lanceEmbutidoHoje;
          expect(f.financiado).toBeCloseTo(credito, 4);
          expect(f.entrada + f.financiado).toBeCloseTo(f.valor, 6);
          if (entradaFinanciamento > 0) expect(f.entrada / f.valor).toBeCloseTo(entradaFinanciamento / 100, 9);
        }
    // exemplo do Raul: 150 mil com 30%
    const f = compararFinanciamento({ ...PADRAO, valorCarta: 150_000, entradaFinanciamento: 30, baseFinanciamento: 'credito', modalidade: 'sorteio' });
    expect(f.valor).toBeCloseTo(214_285.71, 1);
    expect(f.entrada).toBeCloseTo(64_285.71, 1);
    expect(f.financiado).toBeCloseTo(150_000, 6);
  });
});

describe('exemplo do pedido: R$ 150 mil em 240 meses', () => {
  it('contratado R$ 195.000 e projetado pela soma mês a mês, os dois disponíveis no mesmo resultado', () => {
    const s = simular({ ...PADRAO, valorCarta: 150_000, prazo: 240 });
    expect(s.totalContratado).toBeCloseTo(195_000, 2);
    expect(s.totalProjetado).toBeGreaterThan(195_000);
    expect(s.totalProjetado).toBeCloseTo(s.desembolsado[240], 6);
  });
});
