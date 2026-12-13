import { cenarios, type ComparacaoFinanciamento, type Parametros, type Simulacao } from '../lib/consorcio';
import { CONTATO } from '../lib/contato';
import { duracao, porcento, reais, reaisCentavos } from '../lib/format';
import { mesesCenario, parcelaReferencia, type Comparar, type Perfil } from '../steps/Steps';
import { Chart } from './Chart';
import { AVISO } from './Aviso';

interface Props {
  p: Parametros;
  sim: Simulacao;
  fin: ComparacaoFinanciamento;
  mes: number;
  cliente: string;
  perfil: Perfil;
  /** Modalidade escolhida no passo 4 (SAC ou Price); o relatório segue a mesma. */
  comparar: Comparar;
}

/** O que o cliente pode fazer com uma carta de imóvel (lista do Raul, reunião de 01/12). */
const USOS: { t: string; d: string; icone: string }[] = [
  { t: 'Comprar', d: 'Imóvel novo ou usado', icone: 'M3 11 12 4l9 7M5 10v10h14V10M10 20v-6h4v6' },
  { t: 'Construir ou reformar', d: 'Obra do zero ou reforma', icone: 'M4 20h16M6 20V9l6-4 6 4v11M9 13h6M9 16h6' },
  { t: 'Quitar', d: 'Um financiamento que já existe', icone: 'M5 12l4 4 10-10M4 20h16' },
  { t: 'Vender a carta', d: 'Contemplada, para outra pessoa', icone: 'M4 7h12l4 4-4 4H4zM8 11h4' },
  { t: 'Capital', d: 'Para o seu negócio', icone: 'M12 3v18M16 7c0-1.7-1.8-3-4-3s-4 1.3-4 3 1.8 3 4 3 4 1.3 4 3-1.8 3-4 3-4-1.3-4-3' },
];

const CAMINHOS = [
  { t: 'À vista', d: 'Você leva o imóvel na hora, mas tira de uma vez todo o dinheiro que tinha guardado.' },
  { t: 'Financiamento', d: 'Você mora desde o começo, mas paga juros sobre o dinheiro emprestado, por muitos anos.' },
  { t: 'Consórcio', d: 'Você não pega o imóvel na hora, mas paga bem menos: não tem juros, só a taxa da administradora.' },
];

/**
 * PDF para o cliente levar. Uma página A4, fundo branco (gasta pouca tinta), logo do Raul.
 * Mostra só a porcentagem das taxas e só o primeiro reajuste. O bloco de comparação muda com o perfil.
 */
export function PrintReport({ p, sim, fin, mes, cliente, perfil, comparar }: Props) {
  const hoje = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
  const pago = sim.desembolsado[mes];
  const parcela = parcelaReferencia(p, sim);
  const cen = cenarios(p, mesesCenario(sim));
  // auditoria de 13/12/2026: seguia sempre o SAC, mesmo com Price escolhido no passo 4
  const fx = comparar === 'price' ? fin.price : fin.sac;
  const nomeFin = comparar === 'price' ? 'Financiamento Price' : 'Financiamento SAC';
  const totalSac = fin.entrada + fx.totalPago;
  const fim = sim.prazo;

  const comparacao =
    perfil === 'guardar'
      ? {
          t: 'A carta contra o CDB',
          itens: [
            { k: `Carta no fim do plano`, v: reais(sim.credito[fim]), cls: 'pq-green' },
            { k: `As mesmas parcelas no CDB`, v: reais(sim.cdb[fim]), cls: '' },
          ],
          texto: `No CDB, o rendimento é só sobre o que você já depositou. No consórcio, a correção é sobre o valor inteiro da carta, mesmo antes de você terminar de pagar. Depois da contemplação, a carta passa a render a Selic.`,
        }
      : perfil === 'financiar'
        ? {
            t: 'Consórcio ou financiamento',
            itens: [
              { k: 'Parcela no consórcio', v: reaisCentavos(parcela), cls: 'pq-green' },
              { k: `1ª parcela do financiamento`, v: reaisCentavos(fx.primeiraParcela), cls: 'pq-red' },
              { k: 'Prazo', v: `${sim.prazo} contra ${fx.tabela.length} meses`, cls: '' },
              { k: 'Juros do financiamento', v: reais(fx.totalJuros), cls: 'pq-red' },
            ],
            texto: `No financiamento você mora desde o começo, mas paga juros. No consórcio não existe juros e não tem entrada.`,
          }
        : {
            t: 'O mesmo imóvel, de três jeitos',
            itens: [
              { k: 'À vista', v: reais(p.valorCarta), cls: '' },
              { k: 'Consórcio, contratado', v: reais(sim.totalContratado), cls: 'pq-green' },
              { k: 'Financiamento, no total', v: reais(totalSac), cls: 'pq-red' },
            ],
            texto: `Valores em dinheiro de hoje. O financiamento soma a entrada e os juros.`,
          };

  return (
    <div className="print" aria-hidden="true">
      <img className="pq-marca-agua" src="/marca/marca-dagua-preto.svg" alt="" />
      <header className="pq-head">
        <div className="pq-brand">
          <img src="/marca/horizontal-positivo.svg" alt="Raul Carvalho Consórcios" />
        </div>
        <div className="pq-meta">
          {cliente.trim() ? `Simulação para ${cliente.trim()}` : 'Simulação personalizada'} · {hoje}
        </div>
      </header>

      <h1 className="pq-title">
        Carta de crédito de {reais(p.valorCarta)}, em {p.prazo} meses
      </h1>
      <p className="pq-sub">
        Parcela de {reaisCentavos(parcela)} por mês. Taxa de administração de {porcento(sim.taxaAdmTotal * 100)}. A parcela tem um
        reajuste por ano, pelo INCC.
        {sim.lanceEmbutido + sim.lanceLivre > 0 &&
          ` Contemplação no mês ${sim.contemplacao} com lance${sim.lanceEmbutido > 0 ? ` embutido de ${reais(sim.lanceEmbutido)}` : ''}${sim.lanceEmbutido > 0 && sim.lanceLivre > 0 ? ' e' : ''}${sim.lanceLivre > 0 ? ` livre de ${reais(sim.lanceLivre)}` : ''}; depois, parcela de ${reaisCentavos(sim.parcela[Math.min(sim.prazo, sim.contemplacao + 1)])}${sim.fimPlano < sim.prazo ? ` até o mês ${sim.fimPlano}` : ''}.`}
      </p>

      <section className="pq-hero">
        <div>
          <span>No mês {mes} ({duracao(mes)}), a sua carta vale</span>
          <strong className="pq-green">{reais(sim.credito[mes])}</strong>
        </div>
        <div>
          <span>E você terá pago</span>
          <strong>{reais(pago)}</strong>
        </div>
      </section>

      <section className="pq-chart">
        <Chart sim={sim} mes={mes} width={690} height={190} variant="print" ate={sim.prazo} comCdb={perfil === 'guardar'} />
        <div className="pq-legend">
          <span>
            <i className="pq-k pq-k--carta" />A carta: INCC até a contemplação, Selic depois
          </span>
          {perfil === 'guardar' && (
            <span>
              <i className="pq-k pq-k--cdb" />
              As mesmas parcelas no CDB
            </span>
          )}
          <span>
            <i className="pq-k pq-k--pago" />
            Quanto você pagou
          </span>
        </div>
      </section>

      <div className="pq-duas">
        <section>
          <h2 className="pq-h2">Se for contemplado</h2>
          <table className="pq-cen">
            <thead>
              <tr>
                <th>No mês</th>
                <th>A carta vale</th>
                <th>Sem usar, no fim</th>
              </tr>
            </thead>
            <tbody>
              {cen.map((c) => (
                <tr key={c.mes}>
                  <td>{c.mes}</td>
                  <td>{reais(c.naContemplacao)}</td>
                  <td className="pq-green">{reais(c.noFim)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="pq-nota">Quanto antes a contemplação, mais a carta rende até o fim do plano. O lance ajuda a antecipar.</p>
        </section>
        <section>
          <h2 className="pq-h2">{comparacao.t}</h2>
          <dl className="pq-cmp">
            {comparacao.itens.map((i) => (
              <div key={i.k}>
                <dt>{i.k}</dt>
                <dd className={i.cls}>{i.v}</dd>
              </div>
            ))}
          </dl>
          <p className="pq-nota">{comparacao.texto}</p>
        </section>
      </div>

      <h2 className="pq-h2">À vista, financiamento ou consórcio</h2>
      <section className="pq-caminhos">
        {CAMINHOS.map((c) => (
          <div key={c.t}>
            <strong>{c.t}</strong>
            <p>{c.d}</p>
          </div>
        ))}
      </section>

      <h2 className="pq-h2">O que dá para fazer com a carta</h2>
      <ul className="pq-usos">
        {USOS.map((u) => (
          <li key={u.t}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={u.icone} />
            </svg>
            <strong>{u.t}</strong>
            <span>{u.d}</span>
          </li>
        ))}
      </ul>

      {CONTATO.whatsapp && (
        <section className="pq-contato">
          <div>
            <strong>{CONTATO.nome}</strong>
            <span>{CONTATO.papel}</span>
          </div>
          <div>
            <span>WhatsApp</span>
            <strong>{CONTATO.whatsapp}</strong>
          </div>
        </section>
      )}

      <footer className="pq-foot">
        <p className="pq-premissas">
          Premissas: fundo de reserva {porcento(p.fundoReserva)}; INCC {porcento(p.incc)} ao ano sobre a carta até a contemplação e sobre a parcela; Selic {porcento(p.selic)} ao ano sobre
          a carta depois da contemplação, em projeção sem IR (CDB e caixinha {p.descontarIR ? 'com IR regressivo descontado' : 'sem IR'}). {nomeFin} {fin.base === 'credito' ? `do mesmo crédito da carta (imóvel de ${reais(fin.valor)}, entrada de ${porcento(p.entradaFinanciamento)})` : `com ${porcento(p.entradaFinanciamento)} de entrada`}, juros de {porcento(p.jurosFinanciamento)}{' '}
          ao ano, {fx.tabela.length} meses, sem seguros nem TR.
        </p>
        <p className="pq-aviso">{AVISO}</p>
      </footer>
    </div>
  );
}
