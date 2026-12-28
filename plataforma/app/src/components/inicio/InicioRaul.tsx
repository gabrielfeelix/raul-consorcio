'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AlertTriangle, ArrowUpRight, Banknote, CheckCircle2, ChevronRight, Clock, Globe, Hourglass, Plus, Send, SlidersHorizontal, TrendingUp, UserPlus, Users } from 'lucide-react'
import { abrirNovaIndicacao, abrirNovoParceiro } from '@/components/acoes/Acoes'
import { estaParada } from '@/components/indicacoes/Quadro'
import { Avatar, Botao, BotaoLink, Card, CardHeader, cx, Dica, DicaGrafico, Marcador, Medalha, Metrica, Modal, Numero, PageHeader, Pilula, Progresso, Segmentado } from '@/components/ds'
import { useAcesso, useLoja, useUsuarioAtual } from '@/lib/loja'
import {
  dataCurta,
  dentro,
  diasAte,
  ETAPAS,
  fechouContrato,
  haQuanto,
  inicioPeriodo,
  nivelDoParceiro,
  pagamentos,
  PERIODOS,
  periodoAnterior,
  primeiroNome,
  reais,
  reaisCurto,
  type Periodo,
} from '@/lib/regras'

/** Sem base de comparação (anterior = 0) não mostra porcentagem: "+100%" do nada engana. */

/* ---------------- Blocos escolhidos pelo Raul (1:08:29) ---------------- */

type Bloco = 'numeros' | 'grafico' | 'funil' | 'atencao' | 'pagamentos' | 'subindo' | 'ranking'
const BLOCOS: { id: Bloco; rotulo: string; descricao: string }[] = [
  { id: 'numeros', rotulo: 'Números do período', descricao: 'Indicações, parceiros que indicaram, fechamentos e volume' },
  { id: 'grafico', rotulo: 'Gráfico de indicações', descricao: 'Indicações por dia ou mês' },
  { id: 'funil', rotulo: 'Onde estão as indicações', descricao: 'Quantas estão em cada etapa hoje' },
  { id: 'atencao', rotulo: 'Precisa de atenção', descricao: 'Indicações paradas há mais de 48 horas' },
  { id: 'pagamentos', rotulo: 'Próximos pagamentos', descricao: 'Bonificações a pagar nos próximos 30 dias' },
  { id: 'subindo', rotulo: 'Perto de subir de nível', descricao: 'Parceiros a até 2 contratos do próximo nível' },
  { id: 'ranking', rotulo: 'Quem mais indicou', descricao: 'Ranking de parceiros no período' },
]

function useBlocos() {
  const [v, setV] = useState<Bloco[]>(BLOCOS.map((b) => b.id))
  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem('rc-blocos-inicio') ?? 'null')
      if (Array.isArray(s)) setV(s)
    } catch {}
  }, [])
  const mudar = (n: Bloco[]) => {
    setV(n)
    try {
      localStorage.setItem('rc-blocos-inicio', JSON.stringify(n))
    } catch {}
  }
  return [v, mudar] as const
}

function variacao(atual: number, anterior: number) {
  if (anterior === 0) return undefined
  return ((atual - anterior) / anterior) * 100
}

const COR_FUNIL: Record<string, string> = {
  nova: 'var(--serie-3)',
  contato: 'var(--serie-2)',
  sem_resposta: 'var(--warn)',
  negociacao: 'var(--soft)',
  fechado: 'var(--serie-destaque)',
  pago: 'var(--serie-destaque)',
  perdido: 'var(--serie-4)',
}

function saudacao() {
  const h = new Date().getHours()
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'
}

export function InicioRaul() {
  const podeIndicar = useAcesso('indicacoes') === 'editar'
  const podeCadastrar = useAcesso('parceiros') === 'editar'
  const { dados } = useLoja()
  const usuario = useUsuarioAtual()
  const [periodo, setPeriodo] = useState<Periodo>('30d')
  const [blocos, setBlocos] = useBlocos()
  const [personalizando, setPersonalizando] = useState(false)
  const mostra = (k: Bloco) => blocos.includes(k)

  const m = useMemo(() => {
    const agora = new Date()
    const de = inicioPeriodo(periodo, agora)
    const ant = periodoAnterior(periodo, agora)
    const ind = dados.indicacoes
    const doPeriodo = ind.filter((i) => dentro(i.criadoEm, de, agora))
    const doAnterior = ind.filter((i) => dentro(i.criadoEm, ant.de, ant.ate))
    const fechadas = ind.filter((i) => fechouContrato(i) && dentro(i.fechadoEm, de, agora))
    const fechadasAnt = ind.filter((i) => fechouContrato(i) && dentro(i.fechadoEm, ant.de, ant.ate))
    const parceirosAtivos = new Set(doPeriodo.map((i) => i.parceiroId).filter(Boolean))
    const parceirosAnt = new Set(doAnterior.map((i) => i.parceiroId).filter(Boolean))
    const volume = fechadas.reduce((s, i) => s + (i.valorContrato ?? 0), 0)
    const volumeAnt = fechadasAnt.reduce((s, i) => s + (i.valorContrato ?? 0), 0)
    const pags = pagamentos(dados)
    // o que já pode ser pago primeiro, depois o previsto
    const aPagar = pags.filter((p) => p.situacao === 'liberado' || p.situacao === 'aguardando').sort((a, b) => Number(b.situacao === 'liberado') - Number(a.situacao === 'liberado') || a.previsto.localeCompare(b.previsto))
    const aPagar30 = aPagar.filter((p) => diasAte(p.previsto) <= 30)

    // gráfico: dia em 7d, blocos de 3 dias em 30d, semana em 90d, mês no ano (30 barras duplas viram palitos)
    const baldes: { rotulo: string; completo: string; ini: Date; fim: Date; indicacoes: number; fechados: number }[] = []
    const fmt = (x: Date) => x.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '')
    if (periodo === 'hoje') {
      for (let h = 8; h <= 20; h += 2) {
        const ini = new Date(de)
        ini.setHours(h)
        const fim = new Date(de)
        fim.setHours(h + 2)
        baldes.push({ rotulo: `${h}h`, completo: `Hoje, das ${h}h às ${h + 2}h`, ini, fim, indicacoes: 0, fechados: 0 })
      }
    } else if (periodo === 'ano') {
      for (let mes = 0; mes <= agora.getMonth(); mes++) {
        const ini = new Date(agora.getFullYear(), mes, 1)
        const fim = new Date(agora.getFullYear(), mes + 1, 1)
        const nome = ini.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')
        baldes.push({ rotulo: nome.charAt(0).toUpperCase() + nome.slice(1), completo: ini.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }), ini, fim, indicacoes: 0, fechados: 0 })
      }
    } else {
      const passo = periodo === '7d' ? 1 : periodo === '30d' ? 3 : 7
      // conta de trás para frente, para a última barra terminar hoje
      const fimTotal = new Date(agora)
      fimTotal.setHours(23, 59, 59, 999)
      for (let fim = fimTotal; fim > de; ) {
        // se sobrar menos de meio passo antes do começo do período, junta nesta barra
        const sobra = fim.getTime() - passo * 86_400_000 - de.getTime()
        const ini = sobra < (passo * 86_400_000) / 2 ? new Date(de) : new Date(fim.getTime() - passo * 86_400_000 + 1)
        const ultimoDia = new Date(fim.getTime() - 1)
        const completo = passo === 1 ? ini.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }) : `De ${fmt(ini)} a ${fmt(ultimoDia)}`
        const mes = (x: Date) => x.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')
        const rotulo =
          periodo === '7d'
            ? ini.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')
            : periodo === '30d'
              ? mes(ini) === mes(ultimoDia)
                ? `${ini.getDate()}–${ultimoDia.getDate()} ${mes(ini)}`
                : `${ini.getDate()} ${mes(ini)}–${ultimoDia.getDate()} ${mes(ultimoDia)}`
              : fmt(ini)
        baldes.unshift({ rotulo, completo, ini, fim, indicacoes: 0, fechados: 0 })
        fim = new Date(ini.getTime() - 1)
      }
    }
    for (const b of baldes) {
      b.indicacoes = ind.filter((i) => dentro(i.criadoEm, b.ini, b.fim)).length
      b.fechados = ind.filter((i) => fechouContrato(i) && dentro(i.fechadoEm, b.ini, b.fim)).length
    }

    const funil = ETAPAS.map((e) => ({ ...e, total: ind.filter((i) => i.etapa === e.id).length }))

    const paradas = ind.filter(estaParada).sort((a, b) => a.criadoEm.localeCompare(b.criadoEm))
    const atencao = paradas.slice(0, 5)
    const liberados = aPagar.filter((p) => p.situacao === 'liberado')

    const quaseSubindo = dados.parceiros
      .map((p) => ({ p, n: nivelDoParceiro(dados, p.id) }))
      .filter((x) => x.n.proximo && x.n.faltam <= 2)
      .sort((a, b) => a.n.faltam - b.n.faltam)
      .slice(0, 4)

    const ranking = dados.parceiros
      .map((p) => ({ p, qtd: doPeriodo.filter((i) => i.parceiroId === p.id).length, fech: fechadas.filter((i) => i.parceiroId === p.id).length }))
      .filter((x) => x.qtd > 0 || x.fech > 0)
      .sort((a, b) => b.fech - a.fech || b.qtd - a.qtd)
      .slice(0, 5)

    const doSite = doPeriodo.filter((i) => !i.parceiroId).length
    const conversao = doPeriodo.length ? (doPeriodo.filter(fechouContrato).length / doPeriodo.length) * 100 : 0
    const ticket = fechadas.length ? volume / fechadas.length : 0

    return { doPeriodo, doAnterior, fechadas, fechadasAnt, parceirosAtivos, parceirosAnt, volume, volumeAnt, aPagar, aPagar30, baldes, funil, atencao, paradas, liberados, quaseSubindo, ranking, doSite, conversao, ticket }
  }, [dados, periodo])

  const maxFunil = Math.max(...m.funil.map((f) => f.total), 1)
  const totalFunil = m.funil.reduce((s, f) => s + f.total, 0) || 1
  const totIndic = m.baldes.reduce((s, b) => s + b.indicacoes, 0)
  const linha3 = (['atencao', 'pagamentos', 'subindo'] as Bloco[]).filter(mostra).length
  const rotuloPeriodo = PERIODOS.find((p) => p.id === periodo)!.rotulo.toLowerCase()

  return (
    <>
      <PageHeader
        title={`${saudacao()}, ${primeiroNome(usuario.nome)}`}
        subtitle={new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
        actions={
          <>
            <Segmentado opcoes={PERIODOS.map((p) => ({ id: p.id, rotulo: p.curto }))} valor={periodo} onChange={setPeriodo} className="sem-barra max-w-full overflow-x-auto" />
            <Botao variante="secundario" onClick={() => setPersonalizando(true)}>
              <SlidersHorizontal /> Personalizar
            </Botao>
          </>
        }
      />

      <div role="toolbar" aria-label="Ações" className="-mt-1 mb-5 flex flex-wrap items-center gap-2">
        <span className="mr-1 hidden text-[12px] font-medium text-faint sm:inline">Ações</span>
        {podeIndicar && (
          <Botao variante="marca" onClick={() => abrirNovaIndicacao()}>
            <Plus /> Nova indicação
          </Botao>
        )}
        {podeCadastrar && (
          <Botao variante="secundario" onClick={abrirNovoParceiro}>
            <UserPlus /> Novo parceiro
          </Botao>
        )}
        <BotaoLink variante="secundario" href="/pagamentos">
          Bonificações a pagar
          <span className={cx('font-semibold tabular-nums', m.liberados.length ? 'text-warn' : 'text-dim')}>{m.liberados.length}</span>
        </BotaoLink>
        <BotaoLink variante="secundario" href="/indicacoes?filtro=parados">
          Leads parados
          <span className={cx('font-semibold tabular-nums', m.paradas.length ? 'text-warn' : 'text-dim')}>{m.paradas.length}</span>
        </BotaoLink>
      </div>

      {mostra('numeros') && (
      <div className="cascata grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metrica rotulo="Indicações recebidas" valor={<Numero valor={m.doPeriodo.length} />} variacao={variacao(m.doPeriodo.length, m.doAnterior.length)} detalhe={m.doSite ? `${m.doSite} pela simulação do site` : 'Todas vieram de parceiros'} />
        <Metrica rotulo="Parceiros que indicaram" valor={<Numero valor={m.parceirosAtivos.size} />} variacao={variacao(m.parceirosAtivos.size, m.parceirosAnt.size)} detalhe={`${dados.parceiros.length - m.parceirosAtivos.size} de ${dados.parceiros.length} não indicaram`} />
        <Metrica
          rotulo="Contratos fechados"
         
          valor={<Numero valor={m.fechadas.length} />}
          variacao={variacao(m.fechadas.length, m.fechadasAnt.length)}
          detalhe={m.conversao > 0 ? `${Math.round(m.conversao)}% das indicações do período já fecharam` : m.doPeriodo.length ? 'As indicações do período ainda estão em conversa' : 'Nenhuma indicação no período'}
        />
        <Metrica rotulo="Volume em cartas" valor={<Numero valor={m.volume} formato={reaisCurto} />} variacao={variacao(m.volume, m.volumeAnt)} detalhe={m.ticket ? `Carta média de ${reaisCurto(m.ticket)}` : 'Soma dos contratos fechados'} />
      </div>
      )}

      <div className={cx('mt-3 grid gap-3', mostra('grafico') && mostra('funil') && 'xl:grid-cols-[1fr_380px]')}>
{mostra('grafico') && (
        <Card className="flex flex-col">
          <CardHeader title="Indicações" extra={rotuloPeriodo} action={{ label: 'Fechamentos em Relatórios', href: '/relatorios' }} />
          <div className="flex flex-wrap gap-x-6 gap-y-1 px-4 pb-1 sm:px-5">
            <span className="flex items-baseline gap-2 text-[12.5px] text-dim">
              <span className="h-2.5 w-2.5 translate-y-px rounded-[3px] bg-serie-destaque" /> Indicações recebidas <b className="font-mono text-[13px] font-semibold text-ink">{totIndic}</b>
            </span>
          </div>
          <div className="h-[300px] min-h-[260px] flex-1 px-1 pb-3 sm:px-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={m.baldes} barGap={2} barCategoryGap="16%" margin={{ top: 16, right: 12, left: -20, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--line-soft)" />
                <XAxis dataKey="rotulo" tickLine={false} axisLine={false} tick={{ fill: 'var(--faint)', fontSize: 11 }} interval={0} tickMargin={8} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: 'var(--faint)', fontSize: 11 }} width={44} />
                <Tooltip
                  cursor={{ fill: 'var(--sunken)', radius: 6 }}
                  content={<DicaGrafico rotuloX={(l) => m.baldes.find((b) => b.rotulo === l)?.completo ?? l} />}
                  isAnimationActive={false}
                />
                <Bar dataKey="indicacoes" name="Indicações" fill="var(--serie-destaque)" radius={[4, 4, 0, 0]} maxBarSize={44} animationDuration={700} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
)}

{mostra('funil') && (
        <Card>
          <CardHeader title="Onde estão as indicações" extra="hoje" action={{ label: 'Quadro', href: '/indicacoes' }} />
          <div className="flex flex-col gap-3.5 px-4 pt-1 pb-5 sm:px-5">
            {m.funil.map((f) => (
              <Link key={f.id} href="/indicacoes" className="group flex flex-col gap-1.5 rounded-lg">
                <span className="flex items-baseline justify-between gap-3 text-[13px]">
                  <span className="truncate text-soft transition-colors group-hover:text-ink">{f.rotulo}</span>
                  <span className="font-mono text-[13px] font-semibold text-ink">{f.total}</span>
                </span>
                <span className="block h-2 rounded-full bg-sunken">
                  <Dica
                    className="cresce-x block h-full rounded-full"
                    style={{ width: `${f.total ? Math.max(3, (f.total / maxFunil) * 100) : 0}%`, background: COR_FUNIL[f.id] }}
                    conteudo={
                      <>
                        {f.total} {f.total === 1 ? 'indicação' : 'indicações'} · {Math.round((f.total / totalFunil) * 100)}% do total
                      </>
                    }
                  />
                </span>
              </Link>
            ))}
          </div>
        </Card>
)}
      </div>

      <div className={cx('mt-3 grid gap-3', ['', 'lg:grid-cols-1', 'lg:grid-cols-2', 'lg:grid-cols-3'][linha3])}>
{mostra('atencao') && (
        <Card>
          <CardHeader title="Precisa de atenção" count={m.paradas.length} action={{ label: 'Ver todas', href: '/indicacoes?filtro=parados' }} />
          {m.atencao.length === 0 ? (
            <p className="px-5 pb-6 text-[13px] text-dim">Tudo em dia: nenhuma indicação parada.</p>
          ) : (
            <ul className="pb-2">
              {m.atencao.map((i) => (
                <li key={i.id}>
                  <Link href={`/indicacoes/${i.id}`} className="mx-2 flex items-center gap-3 rounded-[12px] px-3 py-2.5 hover:bg-sunken">
                    <span className={cx('h-1.5 w-1.5 shrink-0 rounded-full', i.etapa === 'sem_resposta' ? 'bg-warn' : 'bg-faint')} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-medium">{i.nome}</span>
                      <span className="block truncate text-[12px] text-dim">{i.etapa === 'nova' ? `Ainda sem contato · chegou ${haQuanto(i.criadoEm)}` : i.etapa === 'sem_resposta' ? 'Não respondeu · tentar de novo' : `${ETAPAS.find((e) => e.id === i.etapa)?.rotulo} · sem movimento há dias`}</span>
                    </span>

                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
)}

{mostra('pagamentos') && (
        <Card>
          <CardHeader title="Próximos pagamentos" extra={reais(m.aPagar30.reduce((s, p) => s + p.valor, 0)) + ' em 30 dias'} action={{ label: 'Ver todos', href: '/pagamentos' }} />
          <ul className="pb-2">
            {m.aPagar.slice(0, 5).map((p) => {
              return (
                <li key={p.id} className="mx-2 flex items-center gap-3 rounded-[12px] px-3 py-2.5">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-medium">{p.parceiro.nome}</span>
                    <span className="block truncate text-[12px] text-dim">Indicou {p.indicacao.nome.split(' ')[0]} · {p.nivel.nome}</span>
                  </span>
                  <span className="text-right">
                    <span className="block font-mono text-[13px] font-semibold">{reais(p.valor)}</span>
                    <span className={cx('block text-[11.5px]', p.situacao === 'liberado' ? 'font-semibold text-warn' : 'text-faint')}>{p.situacao === 'liberado' ? 'liberado' : dataCurta(p.previsto)}</span>
                  </span>
                </li>
              )
            })}
            {m.aPagar.length === 0 && <p className="px-5 pb-6 text-[13px] text-dim">Nenhum pagamento pendente.</p>}
          </ul>
        </Card>
)}

{mostra('subindo') && (
        <Card>
          <CardHeader title="Perto de subir de nível" action={{ label: 'Parceiros', href: '/parceiros' }} />
          <ul className="pb-3">
            {m.quaseSubindo.map(({ p, n }) => (
              <li key={p.id}>
                <Link href={`/parceiros/${p.id}`} className="mx-2 flex items-center gap-3 rounded-[12px] px-3 py-3 hover:bg-sunken">
                  <Avatar nome={p.nome} tamanho={32} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-[13.5px] font-medium">{p.nome}</span>
                      <span className="shrink-0 text-[12px] text-dim">
                        falta{n.faltam > 1 ? 'm' : ''} <b className="font-semibold text-ink">{n.faltam}</b> para {n.proximo!.nome}
                      </span>
                    </span>
                    <Progresso valor={n.pct} className="mt-2" />
                  </span>
                </Link>
              </li>
            ))}
            {m.quaseSubindo.length === 0 && <p className="px-5 pb-3 text-[13px] text-dim">Nenhum parceiro a até 2 contratos do próximo nível.</p>}
          </ul>
        </Card>
)}
      </div>

{mostra('ranking') && (
      <Card className="mt-3">
        <CardHeader title="Quem mais indicou" extra={rotuloPeriodo} action={{ label: 'Relatório completo', href: '/relatorios' }} />
        <div className="overflow-x-auto">
          <table className="w-full text-[13.5px] sm:min-w-[640px]">
            <thead>
              <tr className="border-t border-line-soft text-left text-[12px] text-faint">
                <th className="px-5 py-2.5 font-medium">Parceiro</th>
                <th className="hidden px-3 py-2.5 font-medium sm:table-cell">Nível</th>
                <th className="px-3 py-2.5 text-right font-medium">Indicações</th>
                <th className="px-3 py-2.5 text-right font-medium sm:pr-3">Fechados</th>
                <th className="hidden px-5 py-2.5 font-medium sm:table-cell">Próximo nível</th>
              </tr>
            </thead>
            <tbody>
              {m.ranking.map(({ p, qtd, fech }) => {
                const n = nivelDoParceiro(dados, p.id)
                return (
                  <tr key={p.id} className="border-t border-line-soft">
                    <td className="px-5 py-2.5">
                      <Link href={`/parceiros/${p.id}`} className="flex min-w-0 items-center gap-2.5 font-medium hover:underline">
                        <Avatar nome={p.nome} tamanho={26} /> <span className="truncate">{p.nome}</span>
                      </Link>
                    </td>
                    <td className="hidden px-3 py-2.5 sm:table-cell">
                      <Medalha nivel={n.atual} />
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono">{qtd}</td>
                    <td className="px-3 py-2.5 pr-5 text-right font-mono font-semibold sm:pr-3">{fech}</td>
                    <td className="hidden px-5 py-2.5 text-dim sm:table-cell">{n.proximo ? `faltam ${n.faltam} para ${n.proximo.nome}` : <Pilula tom="escuro">Nível máximo</Pilula>}</td>
                  </tr>
                )
              })}
              {m.ranking.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-6 text-center text-dim">
                    Nenhuma indicação de parceiro neste período.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {m.doSite > 0 && (
          <p className="flex items-center gap-2 px-5 pt-2 pb-4 text-[12.5px] text-dim">
            <Globe className="h-4 w-4" /> {m.doSite === 1 ? '1 indicação chegou' : `${m.doSite} indicações chegaram`} pela simulação do site no período.
          </p>
        )}
      </Card>
)}
      {blocos.length === 0 && <p className="py-16 text-center text-[14px] text-dim">Todos os blocos estão escondidos. Use “Personalizar” para escolher o que ver.</p>}
      <Modal
        aberto={personalizando}
        onFechar={() => setPersonalizando(false)}
        titulo="O que aparece no início"
        subtitulo="Marque só o que você usa no dia a dia. A escolha fica salva neste navegador."
        largura={460}
        rodape={
          <>
            <Botao variante="secundario" className="mr-auto" onClick={() => setBlocos(BLOCOS.map((b) => b.id))}>
              Mostrar tudo
            </Botao>
            <Botao onClick={() => setPersonalizando(false)}>Pronto</Botao>
          </>
        }
      >
        <div className="flex flex-col gap-1">
          {BLOCOS.map((b) => (
            <div key={b.id} className="rounded-[12px] px-3 py-2.5 hover:bg-sunken">
              <Marcador marcado={mostra(b.id)} onChange={(v) => setBlocos(v ? [...blocos, b.id] : blocos.filter((x) => x !== b.id))}>
                <span className="block font-semibold text-ink">{b.rotulo}</span>
                <span className="block text-[12.5px] text-dim">{b.descricao}</span>
              </Marcador>
            </div>
          ))}
        </div>
      </Modal>
    </>
  )
}

