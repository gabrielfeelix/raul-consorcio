import { forwardRef } from 'react';
import { cenarios, type ComparacaoFinanciamento, type Parametros, type Simulacao } from '../lib/consorcio';
import { CONTATO } from '../lib/contato';
import { duracao, porcento, reais, reaisCentavos } from '../lib/format';
import { mesesCenario, parcelaReferencia, type Comparar, type Perfil } from '../steps/Steps';
import { AVISO } from './Aviso';

interface Props {
  p: Parametros;
  sim: Simulacao;
  fin: ComparacaoFinanciamento;
  cliente: string;
  perfil: Perfil;
  /** Modalidade escolhida no passo 4 (SAC ou Price). O PDF tem que seguir a mesma. */
  comparar: Comparar;
}

const USOS: { t: string; d: string; icone: string }[] = [
  { t: 'Comprar', d: 'Imóvel novo ou usado', icone: 'M3 11 12 4l9 7M5 10v10h14V10M10 20v-6h4v6' },
  { t: 'Construir ou reformar', d: 'Obra do zero ou reforma', icone: 'M4 20h16M6 20V9l6-4 6 4v11M9 13h6M9 16h6' },
  { t: 'Quitar', d: 'Um financiamento que já existe', icone: 'M5 12l4 4 10-10M4 20h16' },
  { t: 'Vender a carta', d: 'Contemplada, para outra pessoa', icone: 'M4 7h12l4 4-4 4H4zM8 11h4' },
  { t: 'Capital', d: 'Para o seu negócio', icone: 'M12 3v18M16 7c0-1.7-1.8-3-4-3s-4 1.3-4 3 1.8 3 4 3 4 1.3 4 3-1.8 3-4 3-4-1.3-4-3' },
];

const CAMINHOS = [
  { t: 'À vista', d: 'Leva o imóvel na hora, mas tira de uma vez todo o dinheiro guardado.', icone: 'M4 8h16v10H4zM4 11h16M8 15h3' },
  { t: 'Financiamento', d: 'Mora desde o começo, mas paga juros sobre o dinheiro emprestado por muitos anos.', icone: 'M4 19h16M6 19V9M10 19V9M14 19V9M18 19V9M3 9l9-5 9 5' },
  { t: 'Consórcio', d: 'Não pega o imóvel na hora, mas paga bem menos: sem juros, só a taxa da administradora.', icone: 'M12 3l7 4v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V7z M9 12l2 2 4-4' },
];

/** Abertura de cada versão: o que esse cliente quer saber primeiro. */
const ABERTURA: Record<Perfil, { olho: string; frase: string }> = {
  comprar: { olho: 'Para comprar o seu imóvel', frase: 'Consórcio, financiamento e à vista lado a lado, para escolher o caminho que cabe no seu planejamento.' },
  financiar: { olho: 'Antes de financiar', frase: 'A mesma conquista sem juros e sem entrada: veja a diferença na parcela e no total pago.' },
  guardar: { olho: 'Para o seu dinheiro render', frase: 'No CDB o rendimento é só sobre o que você já depositou. A carta é corrigida pelo valor inteiro.' },
};

/** Gráfico simples do relatório: a carta, o que foi pago e, para quem quer render, o CDB. */
function Grafico({ sim, comCdb }: { sim: Simulacao; comCdb: boolean }) {
  const W = 690;
  const H = 210;
  const pad = { l: 8, r: 8, t: 14, b: 26 };
  const n = sim.prazo;
  const max = Math.max(...sim.credito, ...(comCdb ? sim.cdb : []), ...sim.desembolsado) * 1.06;
  const x = (m: number) => pad.l + (m / n) * (W - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - v / max) * (H - pad.t - pad.b);
  const linha = (arr: number[]) => arr.map((v, m) => `${m ? 'L' : 'M'}${x(m).toFixed(1)},${y(v).toFixed(1)}`).join('');
  const area = (arr: number[]) => `${linha(arr)}L${x(n)},${y(0)}L${x(0)},${y(0)}Z`;
  const c = sim.contemplacao;
  const anos = [5, 10, 15, 20].filter((a) => a * 12 < n);
  return (
    <svg className="rel-graf" viewBox={`0 0 ${W} ${H}`} width={W} height={H}>
      <defs>
        <linearGradient id="rel-area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e9c15c" stopOpacity="0.28" />
          <stop offset="1" stopColor="#e9c15c" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="rel-linha" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#c8922b" />
          <stop offset="0.5" stopColor="#f4d886" />
          <stop offset="1" stopColor="#e9c15c" />
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75].map((f) => (
        <line key={f} x1={pad.l} x2={W - pad.r} y1={y(max * f)} y2={y(max * f)} stroke="rgba(255,255,255,0.07)" strokeWidth={1} />
      ))}
      <path d={area(sim.credito)} fill="url(#rel-area)" />
      <path d={linha(sim.desembolsado)} fill="none" stroke="#8b8e96" strokeWidth={1.5} />
      {comCdb && <path d={linha(sim.cdb)} fill="none" stroke="#3dc57f" strokeWidth={1.5} strokeDasharray="4 3" />}
      <path d={linha(sim.credito)} fill="none" stroke="url(#rel-linha)" strokeWidth={2.4} strokeLinejoin="round" />
      <line x1={x(c)} x2={x(c)} y1={pad.t} y2={y(0)} stroke="rgba(244,216,134,0.45)" strokeWidth={1} strokeDasharray="3 3" />
      <circle cx={x(c)} cy={y(sim.credito[c])} r={9} fill="#e9c15c" fillOpacity={0.18} />
      <circle cx={x(c)} cy={y(sim.credito[c])} r={4.5} fill="#f4d886" />
      <text x={x(c) + 8} y={pad.t + 10} fill="#f4d886" fontSize={9.5} fontFamily="Montserrat, sans-serif">
        Contemplação · mês {c}
      </text>
      {anos.map((a) => (
        <text key={a} x={x(a * 12)} y={H - 6} textAnchor="middle" fill="#8b8e96" fontSize={9} fontFamily="Montserrat, sans-serif">
          {a} anos
        </text>
      ))}
    </svg>
  );
}

function Icone({ d }: { d: string }) {
  return (
    <svg viewBox="0 0 24 24" className="rel-ico" width={22} height={22} fill="none" stroke="#e2b955" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

/**
 * Relatório para baixar em PDF: duas páginas A4 (794 × 1123 px), no visual do sistema
 * (preto, dourado, cartões translúcidos). Fica fora da tela; gerarPdf() fotografa cada página.
 */
export const Relatorio = forwardRef<HTMLDivElement, Props>(function Relatorio({ p, sim, fin, cliente, perfil, comparar }, ref) {
  const hoje = new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
  const nome = cliente.trim();
  const parcela = parcelaReferencia(p, sim);
  const c = sim.contemplacao;
  const depois = c < sim.prazo ? sim.parcela[Math.min(sim.prazo, c + 1)] : null;
  const cen = cenarios(p, mesesCenario(sim));
  // auditoria de 13/12/2026: o PDF mostrava sempre o SAC, mesmo com Price escolhido no passo 4
  const fx = comparar === 'price' ? fin.price : fin.sac;
  const nomeFin = comparar === 'price' ? 'Financiamento Price' : 'Financiamento SAC';
  const totalSac = fin.entrada + fx.totalPago;
  const temLance = sim.lanceEmbutido + sim.lanceLivre > 0;
  const ab = ABERTURA[perfil];
  const red = p.parcelaReduzida ?? 100;
  const tipoParcela = red >= 100 ? 'Parcela integral' : red === 50 ? 'Meia parcela até a contemplação' : `${red}% da parcela até a contemplação`;
  const prazoFin = fx.tabela.length;
  const difPrazo = prazoFin - sim.prazo;
  const economia = totalSac - sim.totalContratado;
  const destaques = (itens: { k: string; v: string; cls: string; nota: string }[]) => (
    <div className="rel-destaques">
      {itens.map((d) => (
        <div key={d.k} className="rel-destaque">
          <span>{d.k}</span>
          <strong className={d.cls}>{d.v}</strong>
          <small>{d.nota}</small>
        </div>
      ))}
    </div>
  );
  const destaquesFin = destaques([
    { k: 'Juros do financiamento', v: reais(fx.totalJuros), cls: 'rel-red', nota: `em ${prazoFin} meses` },
    { k: 'Diferença de prazo', v: difPrazo === 0 ? 'Mesmo prazo' : duracao(Math.abs(difPrazo)), cls: difPrazo > 0 ? 'rel-green' : '', nota: difPrazo > 0 ? 'a menos no consórcio' : difPrazo < 0 ? 'a mais no consórcio' : 'nos dois caminhos' },
    economia >= 0
      ? { k: 'Diferença no custo contratado', v: reais(economia), cls: 'rel-green', nota: 'a favor do consórcio, entrada incluída; estimativa' }
      : { k: 'Diferença no custo contratado', v: reais(-economia), cls: '', nota: 'a favor do financiamento, entrada incluída; estimativa' },
  ]);

  const paradas = [
    { k: 'hoje', quando: 'Hoje', titulo: 'Você começa com uma carta de', valor: reais(p.valorCarta), nota: `parcela de ${reaisCentavos(parcela)}, sem entrada` },
    {
      k: 'cont',
      quando: `Mês ${c}`,
      titulo: temLance ? 'Contemplado com lance, a carta vale' : 'Contemplado, a carta vale',
      valor: reais(sim.credito[c]),
      nota: depois ? `corrigida pelo INCC · parcela passa a ${reaisCentavos(depois)}` : 'corrigida pelo INCC',
    },
    { k: 'fim', quando: `Mês ${sim.prazo}`, titulo: 'Sem usar a carta, ela chega a', valor: reais(sim.credito[sim.prazo]), nota: 'rendendo a Selic até o fim do plano' },
  ];

  const cabecalho = (
    <header className="rel-head">
      <img className="rel-head__logo" src="/marca/horizontal-dourado-negativo.svg" alt="Raul Carvalho Consórcios" />
      <div className="rel-head__meta">
        <span>{nome ? `Plano Patrimonial de ${nome}` : 'Plano Patrimonial'}</span>
        <span>{hoje}</span>
      </div>
    </header>
  );

  const rodape = (pg: number) => (
    <footer className="rel-foot">
      <span>{AVISO}</span>
      <span className="rel-foot__pg">{pg}/2</span>
    </footer>
  );

  // bloco que muda com a finalidade
  const comparacao =
    perfil === 'guardar' ? (
      <section className="rel-sec">
        <h2 className="rel-h2 rel-centro">As mesmas parcelas, três destinos</h2>
        <div className="rel-tres">
          {[
            { k: 'Carta de consórcio', v: sim.credito[sim.prazo], cls: 'rel-green', ouro: true, nota: 'Corrigida pelo INCC e, depois de contemplada, rendendo a Selic' },
            { k: 'CDB', v: sim.cdb[sim.prazo], cls: '', ouro: false, nota: `${porcento(p.cdbPctCdi)} do CDI, só sobre o que já foi depositado` },
            { k: 'Caixinha', v: sim.tesouro[sim.prazo], cls: '', ouro: false, nota: 'Rendendo a Selic, só sobre o que já foi depositado' },
          ].map((x) => (
            <div key={x.k} className={`rel-lado${x.ouro ? ' is-ouro' : ''}`}>
              <span className="rel-lado__nome">{x.k}</span>
              <strong className={x.cls}>{reais(x.v)}</strong>
              <small>{x.nota}</small>
            </div>
          ))}
        </div>
        <p className="rel-nota rel-centro">
          Valores no fim do plano. {sim.credito[sim.prazo] >= sim.cdb[sim.prazo] ? 'A carta termina à frente do CDB' : 'O CDB termina à frente da carta'}. Na carta, projeção sem IR, com a correção sobre o valor inteiro;
          no CDB e na caixinha, o rendimento é só sobre o que foi depositado{p.descontarIR ? ', já com o IR regressivo descontado de cada aporte' : ', sem IR'}.
        </p>
      </section>
    ) : perfil === 'financiar' ? (
      <section className="rel-sec">
        <h2 className="rel-h2 rel-centro">O mesmo imóvel, sem juros e sem entrada</h2>
        <div className="rel-duelo">
          <div className="rel-lado is-ouro">
            <span className="rel-lado__nome">Consórcio</span>
            <strong className="rel-green">{reaisCentavos(parcela)}</strong>
            <small>por mês · {sim.prazo} meses · sem entrada</small>
            <dl>
              <div>
                <dt>Total contratado</dt>
                <dd>{reais(sim.totalContratado)}</dd>
              </div>
              <div>
                <dt>Projetado com INCC</dt>
                <dd>{reais(sim.totalProjetado)}</dd>
              </div>
              <div>
                <dt>Juros</dt>
                <dd>Nenhum</dd>
              </div>
            </dl>
          </div>
          <div className="rel-vs">
            <span>ou</span>
          </div>
          <div className="rel-lado">
            <span className="rel-lado__nome">{nomeFin}</span>
            <strong className="rel-red">{reaisCentavos(fx.primeiraParcela)}</strong>
            <small>1ª parcela · {fx.tabela.length} meses · entrada de {reais(fin.entrada)}</small>
            <dl>
              <div>
                <dt>Total pago</dt>
                <dd>{reais(totalSac)}</dd>
              </div>
              <div>
                <dt>Juros</dt>
                <dd className="rel-red">{reais(fx.totalJuros)}</dd>
              </div>
            </dl>
          </div>
        </div>
        {destaquesFin}
      </section>
    ) : (
      <section className="rel-sec">
        <h2 className="rel-h2 rel-centro">O mesmo imóvel, de três jeitos</h2>
        <div className="rel-barras">
          {[
            { k: 'À vista', v: p.valorCarta, cls: 'is-neutro', nota: 'tudo de uma vez' },
            { k: 'Consórcio', v: sim.totalContratado, cls: 'is-green', nota: `${sim.prazo} parcelas, sem entrada, sem reajuste (${reais(sim.totalProjetado)} com INCC)` },
            { k: 'Financiamento', v: totalSac, cls: 'is-red', nota: `entrada e juros, ${fx.tabela.length} meses` },
          ].map((b) => (
            <div key={b.k} className={`rel-barra ${b.cls}`}>
              <div className="rel-barra__top">
                <span>{b.k}</span>
                <strong>{reais(b.v)}</strong>
              </div>
              <div className="rel-barra__trilho">
                <i style={{ width: `${(b.v / Math.max(totalSac, sim.totalContratado, p.valorCarta)) * 100}%` }} />
              </div>
              <small>{b.nota}</small>
            </div>
          ))}
        </div>
        {destaquesFin}
      </section>
    );

  return (
    <div className="rel" ref={ref} aria-hidden="true">
      {/* ===== página 1 ===== */}
      <div className="rel-pg rel-pg--1">
        <div className="rel-foto" />
        {cabecalho}

        <section className="rel-hero">
          <p className="rel-olho">Plano Patrimonial</p>
          <p className="rel-para">Preparado para {nome || 'você'}</p>
          <h1 className="rel-h1">
            Carta de <span className="rel-ouro">{reais(p.valorCarta)}</span>
            <br />
            em {sim.prazo} meses
          </h1>
          <p className="rel-frase">{ab.frase}</p>
        </section>

        <section className="rel-topo">
          <div className="rel-carta">
            <div className="rel-carta__top">
              <span>
                Carta de crédito
                <small>Imóvel</small>
              </span>
              <img src="/marca/simbolo-positivo.svg" alt="" />
            </div>
            <strong>{reais(p.valorCarta)}</strong>
            <span className="rel-carta__base">{sim.prazo} meses</span>
          </div>
          <div className="rel-nums">
            <div className="rel-num">
              <span>Parcela</span>
              <strong>{reaisCentavos(parcela)}</strong>
              <small>{tipoParcela}</small>
            </div>
            <div className="rel-num">
              <span>Taxa de administração</span>
              <strong>{porcento(sim.taxaAdmTotal * 100)}</strong>
              <small>do valor da carta, no plano todo</small>
            </div>
            <div className="rel-num">
              <span>Fundo de reserva</span>
              <strong>{porcento(p.fundoReserva)}</strong>
              <small>do valor da carta</small>
            </div>
            <div className="rel-num">
              <span>Entrada</span>
              <strong>Nenhuma</strong>
              <small>e sem juros</small>
            </div>
          </div>
        </section>

        <section className="rel-sec rel-vidro">
          <h2 className="rel-h3 rel-centro">Como fica o seu plano</h2>
          <ol className="rel-jornada">
            {paradas.map((pt) => (
              <li key={pt.k} className={`is-${pt.k}`}>
                <span className="rel-jornada__quando">{pt.quando}</span>
                <span className="rel-jornada__ponto" />
                <span className="rel-jornada__titulo">{pt.titulo}</span>
                <strong className={pt.k === 'hoje' ? '' : 'rel-green'}>{pt.valor}</strong>
                <small>{pt.nota}</small>
              </li>
            ))}
          </ol>
          {temLance && (
            <p className="rel-lance">
              Contemplação com lance
              {sim.lanceEmbutido > 0 ? ` embutido de ${reais(sim.lanceEmbutido)}` : ''}
              {sim.lanceEmbutido > 0 && sim.lanceLivre > 0 ? ' e' : ''}
              {sim.lanceLivre > 0 ? ` livre de ${reais(sim.lanceLivre)}` : ''}
              {sim.fimPlano < sim.prazo ? `. O plano termina no mês ${sim.fimPlano}.` : '.'}
            </p>
          )}
        </section>

        <section className="rel-sec rel-vidro">
          <h2 className="rel-h3 rel-centro">As duas vidas da carta</h2>
          <div className="rel-graf__head">
            <div className="rel-legenda">
              <span>
                <i className="is-carta" />A carta
              </span>
              {perfil === 'guardar' && (
                <span>
                  <i className="is-cdb" />
                  CDB
                </span>
              )}
              <span>
                <i className="is-pago" />
                Você pagou, com reajuste
              </span>
            </div>
          </div>
          <Grafico sim={sim} comCdb={perfil === 'guardar'} />
          <p className="rel-nota">
            Até a contemplação a carta é corrigida pelo INCC ({porcento(p.incc)} ao ano). Depois, se ficar aplicada, rende a Selic ({porcento(p.selic)} ao ano).
          </p>
        </section>

        {rodape(1)}
      </div>

      {/* ===== página 2 ===== */}
      <div className="rel-pg rel-pg--2">
        <img className="rel-dagua" src="/marca/marca-dagua-branco.svg" alt="" />
        {cabecalho}

        {comparacao}

        <section className="rel-sec">
          <h2 className="rel-h3 rel-centro">Se for contemplado no mês</h2>
          <p className="rel-nota rel-centro rel-nota--topo">
            Estimativa com INCC de {porcento(p.incc)} e Selic de {porcento(p.selic)} ao ano. Os valores reais acompanham os índices de cada ano.
          </p>
          <div className="rel-cen">
            {cen.map((x) => (
              <div key={x.mes} className={`rel-c${x.mes === c ? ' is-atual' : ''}`}>
                <span className="rel-c__mes">{x.mes}</span>
                <strong>{reais(x.naContemplacao)}</strong>
                <small>
                  Sem usar, chega a <b>{reais(x.noFim)}</b> no fim do plano
                </small>
              </div>
            ))}
          </div>
        </section>

        <section className="rel-sec">
          <h2 className="rel-h3 rel-centro">À vista, financiamento ou consórcio</h2>
          <div className="rel-caminhos">
            {CAMINHOS.map((x) => (
              <div key={x.t} className={`rel-caminho${x.t === 'Consórcio' ? ' is-ouro' : ''}`}>
                <Icone d={x.icone} />
                <strong>{x.t}</strong>
                <p>{x.d}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="rel-sec">
          <h2 className="rel-h3 rel-centro">O que dá para fazer com a carta</h2>
          <div className="rel-usos">
            {USOS.map((u) => (
              <div key={u.t} className="rel-uso">
                <Icone d={u.icone} />
                <strong>{u.t}</strong>
                <small>{u.d}</small>
              </div>
            ))}
          </div>
        </section>

        <section className="rel-assina">
          <img src="/marca/vertical-dourado-negativo.svg" alt="Raul Carvalho Consórcios" />
          <span>{CONTATO.papel}</span>
          {CONTATO.whatsapp && <strong>WhatsApp {CONTATO.whatsapp}</strong>}
        </section>

        <p className="rel-premissas">
          Premissas: fundo de reserva {porcento(p.fundoReserva)}; INCC {porcento(p.incc)} ao ano sobre a carta até a contemplação e sobre a parcela; Selic {porcento(p.selic)} ao ano sobre a carta
          depois da contemplação, em projeção sem IR (CDB e caixinha {p.descontarIR ? 'com IR regressivo descontado' : 'sem IR'}). {nomeFin} {fin.base === 'credito' ? `do mesmo crédito da carta (imóvel de ${reais(fin.valor)}, entrada de ${porcento(p.entradaFinanciamento)})` : `com ${porcento(p.entradaFinanciamento)} de entrada`}, juros de {porcento(p.jurosFinanciamento)} ao ano,{' '}
          {fx.tabela.length} meses, sem seguros nem TR.
        </p>
        {rodape(2)}
      </div>
    </div>
  );
});

/** Fotografa cada página do relatório e baixa um PDF A4. As bibliotecas só carregam no clique. */
/**
 * Gera o PDF A4 a partir das páginas montadas na tela.
 *
 * O Raul achou o relatório "cortando o final, mesmo aumentando ou diminuindo o zoom" (13/12/2026):
 * cada `.rel-pg` tem altura fixa (1123px = A4 a 96dpi) com `overflow: hidden`, então quando o
 * conteúdo passava disso ele era recortado em silêncio — e o zoom do leitor de PDF não ajuda,
 * porque o corte acontece na hora de gerar. Agora a imagem é capturada pela altura REAL do
 * conteúdo e encaixada na página inteira, mantendo a proporção: nada é cortado.
 */
export async function baixarPdf(raiz: HTMLElement, nomeArquivo: string) {
  const [{ toPng }, { jsPDF }] = await Promise.all([import('html-to-image'), import('jspdf')]);
  await document.fonts.ready;
  const paginas = Array.from(raiz.querySelectorAll<HTMLElement>('.rel-pg'));
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4', compress: true });
  const A4_L = 210;
  const A4_A = 297;
  for (let i = 0; i < paginas.length; i++) {
    const pg = paginas[i];
    // altura real do conteúdo: o maior entre a caixa e o que de fato foi desenhado dentro dela
    const altura = Math.max(pg.clientHeight, pg.scrollHeight);
    const largura = pg.clientWidth;
    const png = await toPng(pg, { pixelRatio: 2.5, cacheBust: true, backgroundColor: '#0b0a09', width: largura, height: altura });
    if (i > 0) pdf.addPage();
    // encaixa mantendo a proporção; se o conteúdo passou da página, a folha inteira é reduzida
    // junto, em vez de ter o pé cortado
    const escala = Math.min(A4_L / largura, A4_A / altura);
    const l = largura * escala;
    const a = altura * escala;
    pdf.addImage(png, 'PNG', (A4_L - l) / 2, (A4_A - a) / 2, l, a, undefined, 'FAST');
  }
  pdf.save(nomeArquivo);
}
