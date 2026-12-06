import { useEffect, useRef, useState } from 'react';
import { cenarios, taxaAntecipada, type ComparacaoFinanciamento, type Parametros, type Simulacao } from '../lib/consorcio';
import { composicaoParcela } from '../lib/derivados';
import { duracao, porcento, reais, reaisCentavos } from '../lib/format';
import { Carta } from '../components/Carta';
import { NumberField, Toggle } from '../components/Fields';
import { Num } from '../components/Num';
import { TimeChart } from '../components/TimeChart';
import { useTip } from '../components/Tip';
import { AVISO } from '../components/Aviso';

export type Comparar = 'sac' | 'price';
export type Perfil = 'guardar' | 'financiar' | 'comprar';

export const PERFIS: { v: Perfil; t: string; d: string }[] = [
  { v: 'comprar', t: 'Quer comprar um imóvel', d: 'Consórcio, financiamento e à vista lado a lado' },
  { v: 'financiar', t: 'Ia financiar', d: 'Parcela, prazo e juros contra o financiamento' },
  { v: 'guardar', t: 'Quer fazer o dinheiro render', d: 'A carta contra o CDB e a caixinha do banco' },
];

export interface StepProps {
  p: Parametros;
  set: <K extends keyof Parametros>(k: K, v: Parametros[K]) => void;
  setP: React.Dispatch<React.SetStateAction<Parametros>>;
  sim: Simulacao;
  sem: Simulacao;
  com: Simulacao;
  fin: ComparacaoFinanciamento;
  mes: number;
  setMes: (m: number) => void;
  comparar: Comparar;
  setComparar: (c: Comparar) => void;
  cliente: string;
  setCliente: (c: string) => void;
  perfil: Perfil;
  setPerfil: (p: Perfil) => void;
  gerarPdf: () => void;
}

const pctBR = (v: number) => `${v.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;

/** Parcela de referência: a primeira depois das antecipadas. */
export function parcelaReferencia(p: Parametros, sim: Simulacao) {
  const n = Math.min(3, Math.max(1, Math.round(p.antecipParcelas)));
  return sim.parcela[p.antecipar ? Math.min(sim.prazo, n + 1) : 1];
}

function Chips<T extends number | string>({ opcoes, valor, onChange, rotulo, nome }: { opcoes: T[]; valor: T; onChange: (v: T) => void; rotulo: (v: T) => string; nome: string }) {
  return (
    <div className="chips" role="radiogroup" aria-label={nome}>
      {opcoes.map((o) => (
        <button key={String(o)} type="button" role="radio" aria-checked={valor === o} className="chip" onClick={() => onChange(o)}>
          {rotulo(o)}
        </button>
      ))}
    </div>
  );
}

/* ================= 1. A carta ================= */

const VALORES = [150_000, 300_000, 500_000, 1_000_000];
const PRAZOS = [120, 180, 200, 240];

export function CartaStage({ p }: StepProps) {
  return (
    <div className="st st--carta">
      <Carta valor={p.valorCarta} prazo={p.prazo} nota={`${p.prazo} meses`} />
    </div>
  );
}

export function CartaPanel({ p, set, setP }: StepProps) {
  const setPrazo = (v: number) => {
    const prazo = Math.round(v);
    setP((old) => ({ ...old, prazo, mesContemplacao: Math.min(old.mesContemplacao, prazo) }));
  };
  return (
    <>
      <div className="grupo">
        <span className="grupo__t">Valor da carta</span>
        <Chips nome="Valor da carta" opcoes={VALORES} valor={p.valorCarta} onChange={(v) => set('valorCarta', v)} rotulo={(v) => (v >= 1_000_000 ? '1 milhão' : `${v / 1000} mil`)} />
        <NumberField label="Outro valor" prefix="R$" value={p.valorCarta} onChange={(v) => set('valorCarta', v)} min={10_000} max={10_000_000} />
      </div>
      <div className="grupo">
        <span className="grupo__t">Prazo</span>
        <Chips nome="Prazo" opcoes={PRAZOS} valor={p.prazo} onChange={setPrazo} rotulo={(v) => `${v} meses`} />
        <NumberField label="Outro prazo" suffix="meses" value={p.prazo} onChange={setPrazo} min={12} max={300} />
      </div>
    </>
  );
}

/* ================= 2. A parcela ================= */

function Rosca({ partes, total }: { partes: { k: string; nome: string; v: number; cor: string }[]; total: number }) {
  const tip = useTip();
  const R = 84;
  const C = 2 * Math.PI * R;
  const gap = 3;
  let acc = 0;
  const principal = partes[0];
  return (
    <div className="rosca">
      <svg viewBox="0 0 220 220" aria-hidden="true">
        <circle cx="110" cy="110" r={R} className="rosca__trilho" />
        {partes.map((pt) => {
          const len = Math.max(0, (pt.v / total) * C - gap);
          const el = (
            <circle
              key={pt.k}
              cx="110"
              cy="110"
              r={R}
              className="rosca__seg"
              style={{ stroke: pt.cor, strokeDasharray: `${len} ${C}`, strokeDashoffset: -acc }}
              {...tip(
                <>
                  <strong>{pt.nome}</strong>
                  <span>{porcento((pt.v / total) * 100)} da parcela</span>
                </>,
              )}
            />
          );
          acc += (pt.v / total) * C;
          return el;
        })}
      </svg>
      <div className="rosca__centro">
        <Num className="rosca__pct" value={(principal.v / total) * 100} format={(v) => `${Math.round(v)}%`} />
        <span>vira a sua carta</span>
      </div>
    </div>
  );
}

export function ParcelaStage({ p, set, setP, sim, com }: StepProps) {
  const n = Math.min(3, Math.max(1, Math.round(p.antecipParcelas)));
  const kRef = p.antecipar ? Math.min(sim.prazo, n + 1) : 1;
  const c = composicaoParcela(p, sim, p.antecipar, kRef);
  const partes = [
    { k: 'fc', nome: 'Para a sua carta', v: c.fundoComum, cor: 'var(--c-fc)' },
    { k: 'adm', nome: 'Taxa de administração', v: c.adm, cor: 'var(--c-adm)' },
    { k: 'fr', nome: 'Fundo de reserva', v: c.reserva, cor: 'var(--c-fr)' },
    ...(c.seguro > 0.005 ? [{ k: 'seg', nome: 'Seguro', v: c.seguro, cor: 'var(--c-seg)' }] : []),
  ];
  const degraus = [0, 1, 2, 3];
  const atual = p.antecipar ? n : 0;
  const escolher = (k: number) => {
    if (k === 0) set('antecipar', false);
    else setP((old) => ({ ...old, antecipar: true, antecipParcelas: k }));
  };

  return (
    <div className="st st--parcela">
      <div className="parc">
        <div className="parc__esq">
          <p className="olho">Sua parcela</p>
          <div className="parcela__valor">
            <Num value={c.total} format={reaisCentavos} />
            <span className="parcela__mes">por mês</span>
          </div>
          <p className="parcela__sub">
            {p.antecipar ? `A partir da ${n + 1}ª. ${n === 1 ? 'A 1ª fica' : `As ${n} primeiras ficam`} em ${reaisCentavos(com.parcela[1])}.` : 'Reajuste uma vez por ano.'}
          </p>
          <ul className="compo">
            {partes.map((pt) => (
              <li key={pt.k}>
                <i style={{ background: pt.cor }} />
                <span>{pt.nome}</span>
                <em>{porcento((pt.v / c.total) * 100)}</em>
              </li>
            ))}
          </ul>
        </div>
        <Rosca partes={partes} total={c.total} />
      </div>

      <div className="degraus" role="radiogroup" aria-label="Antecipação da taxa">
        <p className="olho">Taxa de administração</p>
        <div className="degraus__row">
          {degraus.map((k) => (
            <button key={k} type="button" role="radio" aria-checked={atual === k} className={`degrau${atual === k ? ' is-atual' : ''}${k > 0 ? ' is-ant' : ''}`} onClick={() => escolher(k)}>
              <span className="degrau__t">{k === 0 ? 'Sem antecipar' : `Antecipando ${k}`}</span>
              <strong>{pctBR(taxaAntecipada(p, k))}</strong>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ParcelaPanel({ p, set, setP, sem, com }: StepProps) {
  const n = Math.min(3, Math.max(1, Math.round(p.antecipParcelas)));
  return (
    <>
      <div className="grupo">
        <Toggle label="Antecipar a taxa" checked={p.antecipar} onChange={(v) => set('antecipar', v)} />
        {p.antecipar && (
          <>
            <span className="grupo__t">Quantas parcelas</span>
            <Chips nome="Parcelas antecipadas" opcoes={[1, 2, 3]} valor={n} onChange={(v) => setP((old) => ({ ...old, antecipParcelas: v }))} rotulo={(v) => (v === 1 ? '1 parcela' : `${v} parcelas`)} />
            <NumberField label="Antecipa em cada uma" value={p.antecipPctPorParcela} onChange={(v) => set('antecipPctPorParcela', v)} suffix="% da carta" casas={2} max={10} />
            <p className="taxa-cai">
              Taxa total <s>{pctBR(sem.taxaAdmTotal * 100)}</s> <strong>{pctBR(com.taxaAdmTotal * 100)}</strong>
            </p>
          </>
        )}
      </div>
      <p className="nota">Tabela de antecipação provisória. Ajuste em Ajustar taxas.</p>
    </>
  );
}

/* ================= 3. O tempo ================= */

function usePlay(mes: number, setMes: (m: number) => void, prazo: number) {
  const [tocando, setTocando] = useState(false);
  const raf = useRef(0);
  const ref = useRef({ mes, setMes });
  ref.current = { mes, setMes };
  useEffect(() => {
    if (!tocando) return;
    const reduz = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduz) {
      ref.current.setMes(prazo);
      setTocando(false);
      return;
    }
    const inicio = ref.current.mes >= prazo ? 1 : ref.current.mes;
    const t0 = performance.now();
    const dur = 6000 * ((prazo - inicio) / prazo) + 400;
    const passo = (t: number) => {
      const k = Math.min(1, (t - t0) / dur);
      ref.current.setMes(Math.round(inicio + (prazo - inicio) * k));
      if (k < 1) raf.current = requestAnimationFrame(passo);
      else setTocando(false);
    };
    raf.current = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf.current);
  }, [tocando, prazo]);
  return [tocando, setTocando] as const;
}

export function TempoStage({ p, sim, mes, setMes }: StepProps) {
  const [visao, setVisao] = useState<'inicio' | 'plano'>('inicio');
  const ateInicio = Math.min(sim.prazo, Math.ceil((sim.contemplacao + 36) / 12) * 12);
  const zoomUtil = ateInicio < sim.prazo;
  const ate = visao === 'plano' || !zoomUtil || mes > ateInicio ? sim.prazo : ateInicio;
  const pago = sim.desembolsado[mes];
  const credito = sim.credito[mes];
  const cdb = sim.cdb[mes];
  const contemplada = mes >= sim.contemplacao;
  const dif = credito - cdb;

  return (
    <div className="st st--tempo">
      <div className="tempo__topo">
        <Carta compacta valor={credito} prazo={p.prazo} nota={contemplada ? 'Rendendo a Selic' : 'Corrigida pelo INCC'} selo={contemplada ? 'Contemplada' : null} contemplada={contemplada} />
        <div className="tempo__nums">
          <div>
            <span>Você pagou</span>
            <Num className="big" value={pago} format={reais} />
            <small>
              {mes} de {sim.prazo} parcelas
            </small>
          </div>
          <div>
            <span>No CDB, as mesmas parcelas</span>
            <Num className="big big--dim" value={cdb} format={reais} />
            <small>{p.descontarIR ? 'já sem imposto' : 'antes do imposto'}</small>
          </div>
          <div>
            <span>A carta vale a mais</span>
            <Num className={`big ${dif >= 0 ? 'big--green' : 'big--dim'}`} value={dif} format={(v) => (v >= 0 ? `+ ${reais(v)}` : `− ${reais(-v)}`)} />
            <small>que o CDB no mês {mes}</small>
          </div>
        </div>
      </div>
      <div className="tempo__chart">
        <div className="tempo__legend">
          <span>
            <i className="lk lk--cred" />A carta
          </span>
          <span>
            <i className="lk lk--cdb" />
            CDB
          </span>
          <span>
            <i className="lk lk--pago" />
            Você pagou
          </span>
          {zoomUtil && (
            <div className="seg-ctl seg-ctl--sm" role="radiogroup" aria-label="Período do gráfico">
              <button type="button" role="radio" aria-checked={ate !== sim.prazo} onClick={() => setVisao('inicio')} disabled={mes > ateInicio}>
                {ateInicio / 12} anos
              </button>
              <button type="button" role="radio" aria-checked={ate === sim.prazo} onClick={() => setVisao('plano')}>
                Plano inteiro
              </button>
            </div>
          )}
        </div>
        <TimeChart sim={sim} mes={mes} onMes={setMes} ate={ate} incc={p.incc} selic={p.selic} />
      </div>
    </div>
  );
}

export function TempoPanel({ p, set, sim, mes, setMes }: StepProps) {
  const [tocando, setTocando] = usePlay(mes, setMes, sim.prazo);
  const depois = mes > sim.contemplacao;
  return (
    <>
      <div className="mesbox">
        <div className="mesbox__mes">
          <Num value={mes} format={(v) => `Mês ${Math.round(v)}`} />
          <span>{duracao(mes)}</span>
        </div>
        <button type="button" className="play" onClick={() => setTocando(!tocando)} aria-pressed={tocando}>
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
            {tocando ? <path d="M3 2h3v10H3zM8 2h3v10H8z" fill="currentColor" /> : <path d="M3 1.5v11L12.5 7z" fill="currentColor" />}
          </svg>
          {tocando ? 'Pausar' : 'Reproduzir'}
        </button>
      </div>
      <div className="vidas">
        <div className={depois ? '' : 'is-atual'}>
          <span>Antes da contemplação</span>
          <strong>INCC {pctBR(p.incc)} ao ano</strong>
        </div>
        <div className={depois ? 'is-atual' : ''}>
          <span>Depois</span>
          <strong>Selic {pctBR(p.selic)} ao ano</strong>
        </div>
      </div>
      <div className="grupo">
        <span className="grupo__t">Contemplação no mês</span>
        <div className="stepper">
          <button type="button" aria-label="Contemplar um ano antes" onClick={() => set('mesContemplacao', Math.max(1, p.mesContemplacao - 12))}>
            −
          </button>
          <NumberField label="Mês" value={p.mesContemplacao} onChange={(v) => set('mesContemplacao', Math.round(v))} min={1} max={p.prazo} />
          <button type="button" aria-label="Contemplar um ano depois" onClick={() => set('mesContemplacao', Math.min(p.prazo, p.mesContemplacao + 12))}>
            +
          </button>
        </div>
      </div>
    </>
  );
}

/* ================= 4. Financiamento ================= */

interface Linha {
  k: string;
  nome: string;
  total: number;
  destaque?: boolean;
  partes: { nome: string; v: number; cls: string; rotulo: string }[];
}

function Barras({ linhas }: { linhas: Linha[] }) {
  const tip = useTip();
  const max = Math.max(...linhas.map((l) => l.total));
  return (
    <div className="hbars">
      {linhas.map((l) => (
        <div key={l.k} className={`hbar${l.destaque ? ' is-destaque' : ''}`}>
          <div className="hbar__top">
            <span className="hbar__nome">{l.nome}</span>
            <Num className="hbar__total" value={l.total} format={reais} />
          </div>
          <div className="hbar__track">
            <div className="hbar__fill" style={{ width: `${Math.max(2, (l.total / max) * 100)}%` }}>
              {l.partes.map((pt) => (
                <span
                  key={pt.nome}
                  className={`hbar__part ${pt.cls}`}
                  style={{ flexGrow: Math.max(0.0001, pt.v) }}
                  role="img"
                  aria-label={`${l.nome}: ${pt.rotulo}`}
                  {...tip(
                    <>
                      <strong>{pt.nome}</strong>
                      <span>{reais(pt.v)}</span>
                    </>,
                  )}
                />
              ))}
            </div>
          </div>
          <div className="hbar__leg">
            {l.partes.map((pt) => (
              <span key={pt.nome}>
                <i className={`dot ${pt.cls}`} />
                {pt.rotulo}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function CompareStage({ p, sim, fin, comparar }: StepProps) {
  const f = comparar === 'price' ? fin.price : fin.sac;
  const nomeFin = comparar === 'price' ? 'Financiamento Price' : 'Financiamento SAC';
  const parcelaC = parcelaReferencia(p, sim);
  const parcelaF = f.primeiraParcela;
  const totalF = fin.entrada + f.totalPago;
  const prazoF = f.tabela.length;
  const linhas: Linha[] = [
    {
      k: 'c',
      nome: 'Consórcio',
      total: sim.totalPagoHoje,
      destaque: true,
      partes: [
        { nome: 'Carta', v: p.valorCarta, cls: 'is-pago', rotulo: `${reais(p.valorCarta)} de carta` },
        { nome: 'Taxas', v: sim.custoTaxasHoje, cls: 'is-taxa', rotulo: `${reais(sim.custoTaxasHoje)} de taxas, sem juros` },
      ],
    },
    {
      k: 'f',
      nome: nomeFin,
      total: totalF,
      partes: [
        { nome: 'Imóvel', v: p.valorCarta, cls: 'is-pago', rotulo: `${reais(p.valorCarta)} do imóvel` },
        { nome: 'Juros', v: f.totalJuros, cls: 'is-custo', rotulo: `${reais(f.totalJuros)} de juros` },
      ],
    },
  ];
  const eco = totalF - sim.totalPagoHoje;
  return (
    <div className="st st--cmp">
      <div className="cmp">
        <div className="duelo">
          <div className="duelo__lado is-consorcio">
            <span className="duelo__nome">Consórcio</span>
            <strong className="duelo__parcela">{reaisCentavos(parcelaC)}</strong>
            <span className="duelo__sub">por mês, {sim.prazo} meses</span>
            <span className="duelo__sub">sem entrada, sem juros</span>
          </div>
          <div className="duelo__lado">
            <span className="duelo__nome">{nomeFin}</span>
            <strong className="duelo__parcela is-red">{reaisCentavos(parcelaF)}</strong>
            <span className="duelo__sub">
              {comparar === 'sac' ? '1ª parcela' : 'por mês'}, {prazoF} meses
            </span>
            <span className="duelo__sub">entrada de {reais(fin.entrada)}</span>
          </div>
        </div>
        <Barras linhas={linhas} />
        {eco > 0 && (
          <p className="cmp__big">
            No total, o consórcio sai <Num className="is-green" value={eco} format={reais} /> mais barato
          </p>
        )}
      </div>
    </div>
  );
}

export function ComparePanel({ p, comparar, setComparar }: StepProps) {
  return (
    <>
      <div className="seg-ctl" role="radiogroup" aria-label="Tipo de financiamento">
        {(['sac', 'price'] as const).map((v) => (
          <button key={v} type="button" role="radio" aria-checked={comparar === v} onClick={() => setComparar(v)}>
            {v === 'sac' ? 'SAC' : 'Price'}
          </button>
        ))}
      </div>
      <p className="nota">
        Financiamento com {pctBR(p.entradaFinanciamento)} de entrada, juros de {pctBR(p.jurosFinanciamento)} ao ano, em {p.prazoFinanciamento} meses. Valores de hoje, sem seguros nem TR.
      </p>
    </>
  );
}

/* ================= 5. Resumo ================= */

/** Meses de contemplação que o Raul costuma mostrar, mais o da simulação. */
export function mesesCenario(sim: Simulacao) {
  return [...new Set([12, 36, 60, sim.contemplacao])].filter((m) => m <= sim.prazo).sort((a, b) => a - b);
}

export function ResumoStage({ p, sim, fin, mes, cliente }: StepProps) {
  const pago = sim.desembolsado[mes];
  const restante = Math.max(0, sim.desembolsado[sim.prazo] - pago);
  // "falta pagar" só aparece quando já passou da metade: número que não assusta
  const mostrarFalta = restante <= pago;
  const parcela = parcelaReferencia(p, sim);
  const cen = cenarios(p, mesesCenario(sim));
  return (
    <div className="st st--resumo">
      <article className="folha">
        <header className="folha__head">
          <div>
            <p className="folha__para">{cliente.trim() ? `Simulação para ${cliente.trim()}` : 'Sua simulação'}</p>
            <p className="folha__data">{new Date().toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
          </div>
          <img className="folha__marca" src="/marca/rc-escuro.svg" alt="Raul Consórcio" />
        </header>
        <div className="folha__hero">
          <div>
            <span>No mês {mes}, a sua carta vale</span>
            <strong className="is-green">{reais(sim.credito[mes])}</strong>
          </div>
          <div>
            <span>Você terá pago</span>
            <strong>{reais(pago)}</strong>
          </div>
          {mostrarFalta && (
            <div>
              <span>Falta pagar</span>
              <strong className="is-dim">{reais(restante)}</strong>
            </div>
          )}
        </div>
        <div className="cenarios">
          <p className="olho">Se for contemplado</p>
          <table>
            <thead>
              <tr>
                <th>No mês</th>
                <th>A carta vale</th>
                <th>Sem usar, no fim do plano</th>
              </tr>
            </thead>
            <tbody>
              {cen.map((c) => (
                <tr key={c.mes} className={c.mes === sim.contemplacao ? 'is-atual' : ''}>
                  <td>{c.mes}</td>
                  <td>{reais(c.naContemplacao)}</td>
                  <td className="is-green">{reais(c.noFim)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <dl className="folha__stats">
          <div>
            <dt>Parcela</dt>
            <dd>{reaisCentavos(parcela)}</dd>
          </div>
          <div>
            <dt>Taxa de administração</dt>
            <dd>{pctBR(sim.taxaAdmTotal * 100)}</dd>
          </div>
          <div>
            <dt>Parcela no financiamento</dt>
            <dd className="is-red">{reaisCentavos(fin.sac.primeiraParcela)}</dd>
          </div>
        </dl>
        <p className="folha__aviso">{AVISO}</p>
      </article>
    </div>
  );
}

export function ResumoPanel({ cliente, setCliente, perfil, setPerfil, gerarPdf }: StepProps) {
  return (
    <>
      <label className="field field--sm">
        <span className="field__label">Nome do cliente</span>
        <span className="field__box">
          <input className="field__input" value={cliente} onChange={(e) => setCliente(e.target.value)} placeholder="Ex.: Ana Souza" autoComplete="off" />
        </span>
      </label>
      <div className="grupo">
        <span className="grupo__t">O PDF é para quem</span>
        <div className="perfis" role="radiogroup" aria-label="Perfil do cliente">
          {PERFIS.map((o) => (
            <button key={o.v} type="button" role="radio" aria-checked={perfil === o.v} className="perfil" onClick={() => setPerfil(o.v)}>
              <strong>{o.t}</strong>
              <span>{o.d}</span>
            </button>
          ))}
        </div>
      </div>
      <button type="button" className="btn btn--red btn--full" onClick={gerarPdf}>
        Gerar PDF
      </button>
      <p className="nota">Na janela de impressão, escolha Salvar como PDF.</p>
    </>
  );
}
