import { useEffect, useRef, useState } from 'react';
import { type ComparacaoFinanciamento, type Modalidade, type Parametros, type Simulacao } from '../lib/consorcio';
import { composicaoParcela } from '../lib/derivados';
import { duracao, porcento, reais, reaisCentavos } from '../lib/format';
import { Carta } from '../components/Carta';
import { NumberField } from '../components/Fields';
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
  gerando?: boolean;
}

export const MODALIDADES: { v: Modalidade; t: string }[] = [
  { v: 'sorteio', t: 'Sorteio' },
  { v: 'embutido', t: 'Lance embutido' },
  { v: 'hibrido', t: 'Lance híbrido' },
  { v: 'livre', t: 'Lance livre' },
];

const pctBR = (v: number) => `${v.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;

/** Parcela de referência: a primeira. */
export function parcelaReferencia(_p: Parametros, sim: Simulacao) {
  return sim.parcela[1];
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
      <header className="capa">
        <p className="capa__olho">Simulador de consórcio</p>
        <h2 className="capa__t">
          Quanto vale a <em>sua carta</em>?
        </h2>
      </header>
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
        <defs>
          <linearGradient id="rosca-ouro" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fbe9a6" />
            <stop offset="0.35" stopColor="#e9c15c" />
            <stop offset="0.7" stopColor="#c8922b" />
            <stop offset="1" stopColor="#a8741a" />
          </linearGradient>
        </defs>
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
              style={{ stroke: pt.k === 'adm' ? 'url(#rosca-ouro)' : pt.cor, strokeDasharray: `${len} ${C}`, strokeDashoffset: -acc }}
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

export function ParcelaStage({ p, sim }: StepProps) {
  const c = composicaoParcela(p, sim, false, 1);
  const partes = [
    { k: 'fc', nome: 'Para a sua carta', v: c.fundoComum, cor: 'var(--c-fc)' },
    { k: 'adm', nome: 'Taxa de administração', v: c.adm, cor: 'var(--c-adm)' },
    { k: 'fr', nome: 'Fundo de reserva', v: c.reserva, cor: 'var(--c-fr)' },
    ...(c.seguro > 0.005 ? [{ k: 'seg', nome: 'Seguro', v: c.seguro, cor: 'var(--c-seg)' }] : []),
  ];
  const reduzida = (p.parcelaReduzida ?? 100) < 100 && sim.contemplacao < sim.prazo;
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
            {reduzida
              ? `Até a contemplação, no mês ${sim.contemplacao}. Depois, ${reaisCentavos(sim.parcela[Math.min(sim.prazo, sim.contemplacao + 1)])}.`
              : 'Reajuste uma vez por ano.'}
          </p>
          <ul className="compo">
            {partes.map((pt) => (
              <li key={pt.k}>
                <i style={{ background: pt.k === 'adm' ? 'var(--ouro)' : pt.cor }} />
                <span>{pt.nome}</span>
                <em>{porcento((pt.v / c.total) * 100)}</em>
              </li>
            ))}
          </ul>
        </div>
        <Rosca partes={partes} total={c.total} />
      </div>

    </div>
  );
}

export function ParcelaPanel({ p, set, sim }: StepProps) {
  const red = p.parcelaReduzida ?? 100;
  const c = sim.contemplacao;
  const depois = Math.min(sim.prazo, c + 1);
  return (
    <>
      <div className="grupo">
        <span className="grupo__t">Parcela até a contemplação</span>
        <Chips nome="Parcela reduzida" opcoes={[100, 70, 50]} valor={red} onChange={(v) => set('parcelaReduzida', v)} rotulo={(v) => (v === 100 ? 'Cheia' : `${v}%`)} />
        <dl className="fases">
          <div>
            <dt>
              Parcela 1 a {c}
              <small>{red < 100 ? `Parcela ${red}%` : 'Parcela cheia'}</small>
            </dt>
            <dd>
              <Num value={sim.parcela[1]} format={reaisCentavos} />
            </dd>
          </div>
          {c < sim.prazo && (
            <div>
              <dt>
                Parcela {depois} a {sim.prazo}
                <small>{red < 100 ? 'Saldo devedor ÷ meses que faltam' : 'Depois da contemplação'}</small>
              </dt>
              <dd>
                <Num value={sim.parcela[depois]} format={reaisCentavos} />
              </dd>
            </div>
          )}
        </dl>
        {/*
          Quitação extraordinária (Raul, 13/12/2026): com parcela reduzida e contemplação perto do
          fim, o que deixou de ser pago se concentra nas últimas parcelas. O valor é devido; o que
          faltava era avisar o cliente em vez de só mostrar um número muito alto.
        */}
        {sim.quitacao && (
          <p className="aviso-quitacao">
            A contemplação no mês {sim.contemplacao} deixa <strong>{reaisCentavos(sim.quitacao.valor)}</strong> para a última parcela (mês {sim.quitacao.mes}): o
            fundo comum e o fundo de reserva que a parcela reduzida adiou se concentram no fim do plano. Nada é cobrado a mais — é o mesmo total contratado,
            pago de uma vez só no encerramento.
          </p>
        )}
      </div>
    </>
  );
}

/* ================= 3. O tempo ================= */

/** Reproduz o plano mês a mês: ~2,5 meses por segundo, com uma pausa na contemplação para o efeito aparecer. */
function usePlay(mes: number, setMes: (m: number) => void, prazo: number, contemplacao: number) {
  const [tocando, setTocando] = useState(false);
  const ref = useRef({ mes, setMes });
  ref.current = { mes, setMes };
  useEffect(() => {
    if (!tocando) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      ref.current.setMes(prazo);
      setTocando(false);
      return;
    }
    let atual = ref.current.mes >= prazo ? 1 : ref.current.mes;
    ref.current.setMes(atual);
    // planos longos andam um pouco mais rápido depois da contemplação, para não passar de 1 minuto
    const passoMs = (m: number) => (m < contemplacao ? 380 : prazo > 120 ? 160 : 260);
    let timer = 0;
    const tick = () => {
      atual += 1;
      ref.current.setMes(atual);
      if (atual >= prazo) {
        setTocando(false);
        return;
      }
      timer = window.setTimeout(tick, atual === contemplacao ? 2200 : passoMs(atual));
    };
    timer = window.setTimeout(tick, passoMs(atual));
    return () => window.clearTimeout(timer);
  }, [tocando, prazo, contemplacao]);
  return [tocando, setTocando] as const;
}

export function TempoStage({ p, sim, mes, setMes }: StepProps) {
  const ateInicio = Math.min(sim.prazo, Math.ceil((sim.contemplacao + 36) / 12) * 12);
  // janelas do gráfico: o começo do plano, 15, 18 e 20 anos, e o plano inteiro
  const janelas = [...new Set([ateInicio, 180, 216, 240])].filter((m) => m < sim.prazo).sort((a, b) => a - b).concat(sim.prazo);
  const [zoom, setZoom] = useState<number | null>(null);
  const escolhida = zoom !== null && janelas.includes(zoom) ? zoom : janelas[0];
  const ate = janelas.find((m) => m >= Math.max(escolhida, mes)) ?? sim.prazo;
  const zoomUtil = janelas.length > 1;
  const credito = sim.credito[mes];
  const cdb = sim.cdb[mes];
  const contemplada = mes >= sim.contemplacao;
  const dif = credito - cdb;

  // efeito na tela inteira quando a bolinha cruza a contemplação
  const [festa, setFesta] = useState(0);
  const antes = useRef(mes);
  useEffect(() => {
    if (antes.current < sim.contemplacao && mes >= sim.contemplacao) setFesta((f) => f + 1);
    antes.current = mes;
  }, [mes, sim.contemplacao]);

  return (
    <div className="st st--tempo">
      {festa > 0 && (
        <div key={festa} className="contemplou" role="status">
          <p className="contemplou__olho">Mês {sim.contemplacao}</p>
          <p className="contemplou__titulo">Contemplado</p>
          <p className="contemplou__sub">
            Carta de <strong>{reais(sim.credito[sim.contemplacao])}</strong> liberada
          </p>
        </div>
      )}
      <div className="tempo__topo">
        <div>
          <Carta compacta valor={credito} prazo={p.prazo} nota={contemplada ? 'Rendendo a Selic' : 'Corrigida pelo INCC'} selo={contemplada ? 'Contemplada' : null} contemplada={contemplada} />
        </div>
        <div className="tempo__nums">
          <div>
            <span>No CDB</span>
            <Num className="big big--dim" value={cdb} format={reais} />
          </div>
          <div>
            <span>{dif >= 0 ? 'A carta vale a mais' : 'O CDB está à frente'}</span>
            <Num className={`big ${dif >= 0 ? 'big--green' : 'big--dim'}`} value={Math.abs(dif)} format={(v) => `+ ${reais(v)}`} />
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
            Você pagou, com reajuste
          </span>
          {zoomUtil && (
            <div className="seg-ctl seg-ctl--sm" role="radiogroup" aria-label="Período do gráfico">
              {janelas.map((m) => (
                <button key={m} type="button" role="radio" aria-checked={ate === m} onClick={() => setZoom(m)} disabled={m < mes}>
                  {m % 12 === 0 ? `${m / 12} anos` : `${m} meses`}
                </button>
              ))}
            </div>
          )}
        </div>
        <TimeChart sim={sim} mes={mes} onMes={setMes} ate={ate} incc={p.incc} selic={p.selic} pulso={festa} reduzida={p.parcelaReduzida ?? 100} />
      </div>
    </div>
  );
}

export function TempoPanel({ p, set, sim, mes, setMes }: StepProps) {
  const [tocando, setTocando] = usePlay(mes, setMes, sim.prazo, sim.contemplacao);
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
      {/*
        São duas linhas diferentes, não duas fases da mesma coisa (correção do Raul, 13/12/2026).
        A PARCELA é corrigida pelo INCC do primeiro ao último mês. O que troca de índice na
        contemplação é a CARTA (o crédito): até lá corrige pelo INCC, depois rende a Selic se
        o cliente não usar. Antes os dois cartões mostravam parcela, e o segundo dizia "Selic",
        dando a entender que a parcela passava a ser corrigida pela Selic.
      */}
      <div className="vidas">
        <div className="vidas__item">
          <span>Sua parcela</span>
          <Num className="vidas__parc" value={sim.parcela[Math.min(Math.max(1, mes), sim.prazo)]} format={reaisCentavos} />
          <small>por mês</small>
          <strong>INCC {pctBR(p.incc)} ao ano, do início ao fim</strong>
        </div>
        <div className="vidas__item is-carta">
          <span>{depois ? 'Sua carta, aplicada' : 'Sua carta'}</span>
          <Num className="vidas__parc" value={sim.credito[Math.min(Math.max(0, mes), sim.prazo)]} format={reais} />
          <small>{depois ? 'se não usar o crédito' : `crédito corrigido no mês ${mes}`}</small>
          <strong>
            {depois
              ? `Selic ${pctBR(p.selic)} ao ano`
              : sim.contemplacao < sim.prazo
                ? `INCC ${pctBR(p.incc)} até a contemplação`
                : `INCC ${pctBR(p.incc)} ao ano`}
          </strong>
        </div>
      </div>
      <div className="grupo">
        <span className="grupo__t">Contemplação</span>
        <div className="stepper stepper--sem-rotulo">
          <button type="button" aria-label="Contemplar um ano antes" onClick={() => set('mesContemplacao', Math.max(1, p.mesContemplacao - 12))}>
            −
          </button>
          <NumberField label="Mês" value={p.mesContemplacao} onChange={(v) => set('mesContemplacao', Math.round(v))} min={1} max={p.prazo} />
          <button type="button" aria-label="Contemplar um ano depois" onClick={() => set('mesContemplacao', Math.min(p.prazo, p.mesContemplacao + 12))}>
            +
          </button>
        </div>
      </div>
      <div className="grupo">
        <span className="grupo__t">Como foi contemplado</span>
        <div className="chips-2">
        <Chips nome="Modalidade" opcoes={MODALIDADES.map((o) => o.v)} valor={p.modalidade ?? 'sorteio'} onChange={(v) => set('modalidade', v)} rotulo={(v) => MODALIDADES.find((o) => o.v === v)!.t} />
        </div>
        {(p.modalidade === 'embutido' || p.modalidade === 'hibrido' || p.modalidade === 'livre') && (
          <div className="lances">
            {(p.modalidade === 'embutido' || p.modalidade === 'hibrido') && (
              <NumberField label="Lance embutido" value={p.lanceEmbutido} onChange={(v) => set('lanceEmbutido', Math.min(25, v))} suffix="% da carta" casas={1} max={25} />
            )}
            {(p.modalidade === 'livre' || p.modalidade === 'hibrido') && (
              <NumberField label="Lance livre" value={p.lanceLivre} onChange={(v) => set('lanceLivre', v)} suffix="% da carta" casas={1} max={90} />
            )}
          </div>
        )}
      </div>
      <dl className="fases">
        <div>
          <dt>
            {sim.lanceEmbutido > 0 ? 'Carta que você recebe' : 'Carta na contemplação'}
            <small>
              Mês {sim.contemplacao}, {duracao(sim.contemplacao)}
              {sim.lanceEmbutido > 0 ? ` · ${reais(sim.lanceEmbutido)} foram de lance` : ''}
            </small>
          </dt>
          <dd>
            <Num value={sim.credito[sim.contemplacao]} format={reais} />
          </dd>
        </div>
        <div>
          <dt>
            Pago até lá
            <small>{sim.lanceLivre > 0 ? `${sim.contemplacao} parcelas e o lance livre` : `${sim.contemplacao} parcelas`}</small>
          </dt>
          <dd>
            <Num value={sim.desembolsado[sim.contemplacao]} format={reais} />
          </dd>
        </div>
        {sim.fimPlano < sim.prazo && (
          <div>
            <dt>
              O plano termina antes
              <small>A parcela chegou no mínimo; o lance encurtou o prazo</small>
            </dt>
            <dd className="is-green">Mês {sim.fimPlano}</dd>
          </div>
        )}
      </dl>
    </>
  );
}

/* ================= 4. Financiamento ================= */

export function CompareStage({ p, sim, fin, comparar }: StepProps) {
  const f = comparar === 'price' ? fin.price : fin.sac;
  const nomeFin = comparar === 'price' ? 'Financiamento Price' : 'Financiamento SAC';
  // custo contratado dos dois lados (sem reajuste no consórcio, sem TR no financiamento): a comparação justa
  const totalF = fin.entrada + f.totalPago;
  const dif = totalF - sim.totalContratado;
  const difPrazo = f.tabela.length - sim.prazo;
  const lados = [
    {
      k: 'c',
      nome: 'Consórcio',
      parcela: parcelaReferencia(p, sim),
      linhas: [
        ['Prazo', `${sim.prazo} meses`],
        ['Entrada', 'Sem entrada'],
        ['Total contratado', reais(sim.totalContratado)],
        ['Projetado com INCC', reais(sim.totalProjetado)],
      ],
    },
    {
      k: 'f',
      nome: nomeFin,
      parcela: f.primeiraParcela,
      linhas: [
        ['Prazo', `${f.tabela.length} meses`],
        ['Entrada', fin.entrada > 0 ? reais(fin.entrada) : 'Sem entrada'],
        ['Total contratado', reais(totalF)],
        ['Projetado', 'Sem TR, igual'],
      ],
    },
  ];
  return (
    <div className="st st--cmp">
      <div className="duelo">
        {lados.map((l, i) => (
          <div key={l.k} className="duelo__slot">
            {i === 1 && (
              <div className="duelo__vs" aria-hidden="true">
                <span>ou</span>
              </div>
            )}
            <div className={`duelo__lado${l.k === 'c' ? ' is-consorcio' : ''}`}>
              <span className="duelo__nome">
                {l.k === 'c' && <img src="/marca/simbolo-positivo.svg" alt="" aria-hidden="true" />}
                {l.nome}
              </span>
              <strong className={`duelo__parcela${l.k === 'f' ? ' is-red' : ' is-ouro'}`}>
                <Num value={l.parcela} format={reaisCentavos} />
              </strong>
              <span className="duelo__sub">{l.k === 'f' && comparar === 'sac' ? '1ª parcela' : 'por mês'}</span>
              <dl className="duelo__linhas">
                {l.linhas.map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        ))}
      </div>
      <div className="balanca" aria-label="Total pago em cada caminho">
        <p className="balanca__t">Custo contratado, sem reajustes</p>
        {[
          { k: 'c', nome: 'Consórcio', v: sim.totalContratado },
          { k: 'f', nome: nomeFin, v: totalF },
        ].map((b) => (
          <div key={b.k} className={`balanca__linha is-${b.k}`}>
            <span>{b.nome}</span>
            <div className="balanca__trilho">
              <i style={{ width: `${(b.v / Math.max(totalF, sim.totalContratado)) * 100}%` }} />
            </div>
            <strong>
              <Num value={b.v} format={reais} />
            </strong>
          </div>
        ))}
      </div>
      <p className="duelo__fim">
        {dif > 0 ? (
          <>
            No custo contratado, o consórcio fica <Num className="is-green" value={dif} format={reais} /> abaixo
          </>
        ) : (
          <>
            No custo contratado, o financiamento fica <Num value={-dif} format={reais} /> abaixo
          </>
        )}
        {/* pedido do Raul (21/12/2026): a diferença de tempo escrita, em anos e meses, logo abaixo da economia */}
        {difPrazo !== 0 && (
          <span className="duelo__tempo">
            Diferença de <strong className={difPrazo > 0 ? 'is-green' : undefined}>{duracao(Math.abs(difPrazo))}</strong>: o {difPrazo > 0 ? 'consórcio' : 'financiamento'} termina antes
          </span>
        )}
      </p>
    </div>
  );
}

export function ComparePanel({ p, set, sim, fin, comparar, setComparar }: StepProps) {
  const f = comparar === 'price' ? fin.price : fin.sac;
  const difParcela = f.primeiraParcela - parcelaReferencia(p, sim);
  const juros = f.totalJuros;
  return (
    <>
      <div className="seg-ctl" role="radiogroup" aria-label="Tipo de financiamento">
        {(['sac', 'price'] as const).map((v) => (
          <button key={v} type="button" role="radio" aria-checked={comparar === v} onClick={() => setComparar(v)}>
            {v === 'sac' ? 'SAC' : 'Price'}
          </button>
        ))}
      </div>
      <div className="seg-ctl" role="radiogroup" aria-label="Base da comparação">
        {(['imovel', 'credito'] as const).map((v) => (
          <button key={v} type="button" role="radio" aria-checked={(p.baseFinanciamento ?? 'imovel') === v} onClick={() => set('baseFinanciamento', v)}>
            {v === 'imovel' ? 'Mesmo imóvel' : 'Mesmo crédito'}
          </button>
        ))}
      </div>
      <p className="nota">
        {fin.base === 'credito'
          ? `O banco empresta os mesmos ${reais(fin.financiado)} que a carta libera: imóvel de ${reais(fin.valor)} com ${pctBR(p.entradaFinanciamento)} de entrada`
          : `Financiamento de um imóvel de ${reais(fin.valor)}, com ${pctBR(p.entradaFinanciamento)} de entrada`}
        , juros de {pctBR(p.jurosFinanciamento)} ao ano (efetivos), em {p.prazoFinanciamento} meses. Valores contratados, sem seguros nem TR. É uma estimativa, não economia garantida.
      </p>
      <dl className="fases">
        <div>
          <dt>
            Parcela menor
            <small>Consórcio contra a {comparar === 'sac' ? '1ª do SAC' : 'parcela Price'}</small>
          </dt>
          <dd className={difParcela > 0 ? 'is-green' : undefined}>
            <Num value={difParcela} format={(v) => `${v >= 0 ? '−' : '+'} ${reaisCentavos(Math.abs(v))}`} />
          </dd>
        </div>
        <div>
          <dt>
            Entrada que fica com você
            <small>{fin.entrada > 0 ? 'O consórcio não pede entrada' : 'Nesta base, sem entrada'}</small>
          </dt>
          <dd>
            <Num value={fin.entrada} format={reais} />
          </dd>
        </div>
        <div>
          <dt>
            Juros do banco
            <small>Em {f.tabela.length} meses</small>
          </dt>
          <dd className="is-red">
            <Num value={juros} format={reais} />
          </dd>
        </div>
      </dl>
    </>
  );
}

/* ================= 5. Resumo ================= */

/** Meses de contemplação que o Raul costuma mostrar, mais o da simulação. */
export function mesesCenario(sim: Simulacao) {
  return [...new Set([12, 36, 60, sim.contemplacao])].filter((m) => m <= sim.prazo).sort((a, b) => a - b);
}

export function ResumoStage({ p, sim, fin, cliente, comparar }: StepProps) {
  const parcela = parcelaReferencia(p, sim);
  const c = sim.contemplacao;
  const depois = c < sim.prazo ? sim.parcela[Math.min(sim.prazo, c + 1)] : null;
  const nome = cliente.trim();
  const temLance = sim.lanceEmbutido + sim.lanceLivre > 0;
  const paradas = [
    { k: 'hoje', quando: 'Hoje', titulo: 'Você começa com uma carta de', valor: reais(p.valorCarta), nota: `parcela de ${reaisCentavos(parcela)}, sem entrada` },
    {
      k: 'cont',
      quando: `Mês ${c}`,
      titulo: temLance ? 'Contemplado com lance, a carta vale' : 'Contemplado, a carta vale',
      valor: reais(sim.credito[c]),
      nota: depois ? `corrigida pelo INCC · parcela passa a ${reaisCentavos(depois)}` : 'corrigida pelo INCC',
    },
    { k: 'fim', quando: `Mês ${sim.prazo}`, titulo: 'Sem usar a carta, ela chega a', valor: reais(sim.credito[sim.prazo]), nota: 'rendendo a Selic até o fim do plano (projeção, sem IR)' },
  ];
  return (
    <div className="st st--resumo">
      <div className="res">
        <header className="res__head">
          <p className="res__olho">{nome ? `Simulação de ${nome}` : 'A sua simulação'}</p>
          <h2 className="res__t">
            Carta de <em>{reais(p.valorCarta)}</em> em {sim.prazo} meses
          </h2>
        </header>

        <ol className="jornada">
          {paradas.map((pt) => (
            <li key={pt.k} className={`jornada__p is-${pt.k}`}>
              <span className="jornada__quando">{pt.quando}</span>
              <span className="jornada__ponto" aria-hidden="true" />
              <span className="jornada__titulo">{pt.titulo}</span>
              <strong className="jornada__valor">{pt.valor}</strong>
              <small className="jornada__nota">{pt.nota}</small>
            </li>
          ))}
        </ol>

        <div className="res__faixa">
          <div>
            <span>Taxa de administração</span>
            <strong>{pctBR(sim.taxaAdmTotal * 100)}</strong>
          </div>
          <div>
            <span>Total contratado no consórcio</span>
            <strong>{reais(sim.totalContratado)}</strong>
            <small className="res__sub">{reais(sim.totalProjetado)} projetado com INCC</small>
          </div>
          <div>
            {/* o resumo mostrava sempre a 1ª do SAC, mesmo com Price escolhido (Raul, 13/12/2026) */}
            <span>No financiamento {comparar === 'price' ? 'Price' : 'SAC'}, {comparar === 'price' ? 'parcela' : '1ª parcela'}</span>
            <strong className="is-red">{reaisCentavos((comparar === 'price' ? fin.price : fin.sac).primeiraParcela)}</strong>
          </div>
        </div>
        <p className="res__aviso">{AVISO}</p>
      </div>
    </div>
  );
}

export function ResumoPanel({ cliente, setCliente, perfil, setPerfil, gerarPdf, gerando }: StepProps) {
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
      <button type="button" className="btn btn--red btn--full" onClick={gerarPdf} disabled={gerando}>
        {gerando ? 'Gerando PDF…' : 'Baixar PDF'}
      </button>
    </>
  );
}
