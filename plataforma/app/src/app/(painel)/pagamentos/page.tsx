'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { AlertCircle, CalendarClock, Check, CheckCircle2, Pencil, RotateCcw, Wallet } from 'lucide-react'
import { Avatar, Botao, BotaoIcone, CampoData, Card, cx, Medalha, Metrica, Modal, Numero, PageHeader, Paginacao, Segmentado, Selecao, useLinhaClicavel, usePaginacao, Vazio } from '@/components/ds'
import { useAvisar } from '@/components/ds/Avisos'
import { ModalData } from '@/components/indicacoes/Contratos'
import { soDia, useLoja, useAcesso } from '@/lib/loja'
import { data, diasAte, niveisOrdenados, pagamentos, plural, primeiroNome, reais, type Pagamento } from '@/lib/regras'

type Status = 'apagar' | 'previstos' | 'pagos' | 'todos'
type Periodo = 'tudo' | 'mes' | 'prox30' | 'ult90' | 'ano'

const PERIODOS: { id: Periodo; rotulo: string }[] = [
  { id: 'tudo', rotulo: 'Qualquer data' },
  { id: 'mes', rotulo: 'Este mês' },
  { id: 'prox30', rotulo: 'Próximos 30 dias' },
  { id: 'ult90', rotulo: 'Últimos 90 dias' },
  { id: 'ano', rotulo: 'Este ano' },
]

/** Data que importa para o filtro: vencimento se a pagar, data do pagamento se pago. */
function dataRef(p: Pagamento) {
  return p.pagoEm ?? p.previsto
}

function noPeriodo(iso: string, per: Periodo) {
  if (per === 'tudo') return true
  const d = new Date(iso)
  const h = new Date()
  if (per === 'mes') return d.getMonth() === h.getMonth() && d.getFullYear() === h.getFullYear()
  if (per === 'ano') return d.getFullYear() === h.getFullYear()
  const dias = diasAte(iso)
  if (per === 'prox30') return dias <= 30
  return dias >= -90 && dias <= 0
}

function Situacao({ p }: { p: Pagamento }) {
  const [cor, texto] = p.pago
    ? ['ok', `Pago em ${data(p.pagoEm)}`]
    : p.situacao === 'liberado'
      ? ['warn', `Liberado em ${data(p.etapa.liberadoEm)}`]
      : p.situacao === 'suspenso'
        ? ['danger', 'Suspenso: cliente em atraso']
        : ['neutro', `Aguarda a ${p.etapa.parcelaGatilho}ª parcela do cliente`]
  return (
    <span className={cx('flex items-center gap-1.5 text-[12px]', cor === 'ok' ? 'text-ok' : cor === 'danger' ? 'font-medium text-danger' : cor === 'warn' ? 'font-medium text-warn' : 'text-faint')}>
      <span className={cx('h-1.5 w-1.5 shrink-0 rounded-full', cor === 'ok' ? 'bg-ok' : cor === 'danger' ? 'bg-danger' : cor === 'warn' ? 'bg-warn' : 'bg-line')} />
      {texto}
    </span>
  )
}

export default function Pagamentos() {
  const podeEditar = useAcesso('pagamentos') === 'editar'
  const { dados, sessao, registrarPagamento } = useLoja()
  const avisar = useAvisar()
  const linha = useLinhaClicavel()
  const [status, setStatus] = useState<Status>('apagar')
  const [parceiroF, setParceiroF] = useState('todos')
  const [nivelF, setNivelF] = useState('todos')
  const [periodo, setPeriodo] = useState<Periodo>('tudo')
  const [editando, setEditando] = useState<Pagamento | null>(null)
  const [diaPago, setDiaPago] = useState('')
  const [pagando, setPagando] = useState<Pagamento | null>(null)

  const todos = useMemo(() => pagamentos(dados), [dados])
  const niveis = niveisOrdenados(dados.niveis)

  const lista = useMemo(
    () =>
      todos
        .filter((p) => (status === 'todos' ? true : status === 'pagos' ? p.pago : status === 'apagar' ? p.situacao === 'liberado' : p.situacao === 'aguardando' || p.situacao === 'suspenso'))
        .filter((p) => parceiroF === 'todos' || p.parceiro.id === parceiroF)
        .filter((p) => nivelF === 'todos' || p.nivel.id === nivelF)
        .filter((p) => noPeriodo(dataRef(p), periodo))
        // a pagar primeiro, por urgência; pagos depois, do mais recente
        .sort((a, b) => (a.pago !== b.pago ? (a.pago ? 1 : -1) : a.pago ? dataRef(b).localeCompare(dataRef(a)) : a.previsto.localeCompare(b.previsto))),
    [todos, status, parceiroF, nivelF, periodo],
  )
  const pag = usePaginacao(lista, 20)

  if (sessao?.papel !== 'raul') return null

  const aPagar = todos.filter((p) => p.situacao === 'liberado')
  const previstos = todos.filter((p) => p.situacao === 'aguardando')
  const suspensos = todos.filter((p) => p.situacao === 'suspenso')
  const pagoAno = todos.filter((p) => p.pago && new Date(p.pagoEm!).getFullYear() === new Date().getFullYear())
  const soma = (l: Pagamento[]) => l.reduce((s, p) => s + p.valor, 0)
  const filtrando = parceiroF !== 'todos' || nivelF !== 'todos' || periodo !== 'tudo'

  async function voltarParaAPagar() {
    if (!editando || !(await registrarPagamento(editando.id, null))) return
    setEditando(null)
    avisar(`Pagamento de ${primeiroNome(editando.parceiro.nome)} voltou para a pagar`)
  }

  async function salvarData() {
    if (!editando || !diaPago || !(await registrarPagamento(editando.id, diaPago))) return
    setEditando(null)
    avisar('Data do pagamento atualizada')
  }

  const acao = (p: Pagamento) =>
    !podeEditar ? null : p.pago ? (
      <BotaoIcone
        rotulo="Editar pagamento"
        onClick={() => {
          setEditando(p)
          setDiaPago(soDia(p.pagoEm!))
        }}
      >
        <Pencil />
      </BotaoIcone>
    ) : p.situacao === 'liberado' ? (
      <Botao tamanho="sm" variante="secundario" onClick={() => setPagando(p)}>
        <Check /> Marcar pago
      </Botao>
    ) : null

  return (
    <>
      <PageHeader title="Pagamentos" subtitle="Cada bonificação é paga em partes, liberadas quando o cliente indicado paga as parcelas." />

      <div className="cascata mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Metrica rotulo="A pagar" icone={<Wallet />} valor={<Numero valor={soma(aPagar)} formato={reais} />} detalhe={aPagar.length ? plural(aPagar.length, 'pagamento liberado', 'pagamentos liberados') : 'Nada liberado agora'} />
        <Metrica rotulo="Suspenso" icone={<AlertCircle />} valor={<Numero valor={soma(suspensos)} formato={reais} />} detalhe={suspensos.length ? 'Cliente com parcela em atraso' : 'Nenhum suspenso'} />
        <Metrica rotulo="Previsto" icone={<CalendarClock />} valor={<Numero valor={soma(previstos)} formato={reais} />} detalhe={previstos.length ? 'Aguardando as parcelas dos clientes' : 'Nada previsto'} />
        <Metrica rotulo="Pago no ano" icone={<CheckCircle2 />} valor={<Numero valor={soma(pagoAno)} formato={reais} />} detalhe={plural(pagoAno.length, 'pagamento feito', 'pagamentos feitos')} />
      </div>

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Segmentado
          valor={status}
          onChange={setStatus}
          opcoes={[
            { id: 'apagar', rotulo: `A pagar · ${aPagar.length}` },
            { id: 'previstos', rotulo: 'Previstos' },
            { id: 'pagos', rotulo: 'Pagos' },
            { id: 'todos', rotulo: 'Todos' },
          ]}
        />
        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-1 sm:flex-wrap sm:justify-end">
          <div className="col-span-2 sm:w-[220px]">
            <Selecao
              rotuloAria="Parceiro"
              busca
              valor={parceiroF}
              onChange={setParceiroF}
              opcoes={[{ id: 'todos', rotulo: 'Todos os parceiros' }, ...dados.parceiros.map((p) => ({ id: p.id, rotulo: p.nome, icone: <Avatar nome={p.nome} tamanho={20} /> }))]}
            />
          </div>
          <div className="sm:w-[170px]">
            <Selecao
              rotuloAria="Nível"
              valor={nivelF}
              onChange={setNivelF}
              opcoes={[{ id: 'todos', rotulo: 'Todos os níveis' }, ...niveis.map((n) => ({ id: n.id, rotulo: n.nome, icone: <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: n.cor }} /> }))]}
            />
          </div>
          <div className="sm:w-[180px]">
            <Selecao rotuloAria="Período" valor={periodo} onChange={setPeriodo} opcoes={PERIODOS} alinhar="fim" />
          </div>
        </div>
      </div>

      <Card className="overflow-hidden">
        {lista.length === 0 ? (
          <Vazio
            icone={<Wallet />}
            titulo={filtrando ? 'Nenhum pagamento com esses filtros' : status === 'apagar' ? 'Nada para pagar agora' : status === 'previstos' ? 'Nenhum pagamento previsto' : 'Nenhum pagamento registrado'}
            texto={filtrando ? 'Ajuste o parceiro, o nível ou o período para ver mais.' : status === 'apagar' ? 'Quando você confirma a parcela do cliente na ficha da indicação, o pagamento é liberado aqui.' : 'Os pagamentos aparecem aqui quando um contrato é registrado.'}
            acao={
              filtrando ? (
                <Botao
                  variante="secundario"
                  onClick={() => {
                    setParceiroF('todos')
                    setNivelF('todos')
                    setPeriodo('tudo')
                  }}
                >
                  Limpar filtros
                </Botao>
              ) : undefined
            }
          />
        ) : (
          <>
            {/* Desktop: tabela */}
            <table className="hidden w-full text-[13.5px] md:table">
              <thead>
                <tr className="text-left text-[12px] text-faint">
                  <th className="w-[170px] py-3 pr-3 pl-5 font-medium">Valor</th>
                  <th className="px-3 py-3 font-medium">Parceiro</th>
                  <th className="px-3 py-3 font-medium">Indicação</th>
                  <th className="w-[250px] px-3 py-3 font-medium">Previsão</th>
                  <th className="w-[150px] py-3 pr-5 pl-3"><span className="sr-only">Ação</span></th>
                </tr>
              </thead>
              <tbody>
                {pag.itens.map((p) => (
                  <tr key={p.id} {...linha(`/indicacoes/${p.indicacao.id}`)}>
                    <td className="py-3.5 pr-3 pl-5 align-middle">
                      <span className={cx('font-mono text-[16px] font-semibold tracking-[-0.01em]', p.pago ? 'text-dim' : 'text-ink')}>{reais(p.valor)}</span>
                      <span className="ml-2 text-[12px] text-faint">
                        {p.etapa.ordem}/{p.de}
                      </span>
                      {p.bonificacao.manual && (
                        <span title={p.bonificacao.manual.motivo} className="ml-2 rounded-md bg-sunken px-1.5 py-0.5 align-middle text-[11px] font-medium text-dim">
                          manual
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-3.5">
                      <span className="flex items-center gap-2.5">
                        <Avatar nome={p.parceiro.nome} tamanho={30} />
                        <span className="min-w-0">
                          <Link href={`/parceiros/${p.parceiro.id}`} className="block truncate font-medium text-ink hover:underline">
                            {p.parceiro.nome}
                          </Link>
                          <span className="mt-0.5 flex items-center gap-1.5 text-[12px] text-faint">
                            <span className="h-2 w-2 rounded-full" style={{ background: p.nivel.cor }} />
                            {p.nivel.nome} no fechamento
                          </span>
                        </span>
                      </span>
                    </td>
                    <td className="px-3 py-3.5">
                      <span className="block truncate text-ink">{p.indicacao.nome}</span>
                      <span className="block font-mono text-[12px] text-faint">{p.bonificacao.origem === 'campanha' ? 'bônus de campanha, ' : ''}carta de {reais(p.contrato.valorCarta)}</span>
                    </td>
                    <td className="px-3 py-3.5">
                      <span className="block font-medium text-ink">{data(p.pagoEm ?? p.previsto)}</span>
                      <Situacao p={p} />
                    </td>
                    <td className="py-3.5 pr-5 pl-3 text-right">{acao(p)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Celular: cartões empilhados */}
            <ul className="md:hidden">
              {pag.itens.map((p, k) => (
                <li key={p.id} {...linha(`/indicacoes/${p.indicacao.id}`)} className={cx('cursor-pointer px-4 py-3.5 active:bg-sunken/70', k > 0 && 'border-t border-line-soft')}>
                  <div className="flex items-start gap-3">
                    <Avatar nome={p.parceiro.nome} tamanho={32} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14px] font-semibold">{p.parceiro.nome}</p>
                      <p className="truncate text-[12.5px] text-dim">
                        Indicou {p.indicacao.nome} · {p.nivel.nome}
                      </p>
                    </div>
                    <span className={cx('shrink-0 font-mono text-[15px] font-semibold', p.pago ? 'text-dim' : 'text-ink')}>{reais(p.valor)}</span>
                  </div>
                  <div className="mt-2.5 flex items-center gap-2 pl-[44px]">
                    <div className="min-w-0 flex-1">
                      <Situacao p={p} />
                      {!p.pago && <p className="text-[12px] text-faint">Previsto para {data(p.previsto)}</p>}
                    </div>
                    {acao(p)}
                  </div>
                </li>
              ))}
            </ul>
            <Paginacao p={pag} rotulo={lista.length === 1 ? 'pagamento' : 'pagamentos'} />
          </>
        )}
      </Card>

      <Modal
        aberto={!!editando}
        onFechar={() => setEditando(null)}
        icone={<Pencil />}
        titulo="Editar pagamento"
        subtitulo={editando ? `${reais(editando.valor)} para ${editando.parceiro.nome} · indicação de ${editando.indicacao.nome}` : undefined}
        rodape={
          <>
            <Botao variante="secundario" onClick={() => setEditando(null)}>
              Cancelar
            </Botao>
            <Botao onClick={salvarData} disabled={!diaPago}>
              Salvar data
            </Botao>
          </>
        }
      >
        <label className="flex flex-col gap-1.5">
          <span className="text-[13px] font-medium text-soft">Data do pagamento</span>
          <CampoData valor={diaPago} onChange={setDiaPago} rotuloAria="Data do pagamento" max={soDia(new Date())} />
        </label>
        <div className="mt-5 flex flex-col gap-3 rounded-[12px] bg-sunken p-4 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <p className="text-[13.5px] font-semibold text-ink">Marcou como pago por engano?</p>
            <p className="text-[12.5px] text-dim">O pagamento volta para a lista a pagar e o parceiro deixa de ver como recebido.</p>
          </div>
          <Botao variante="secundario" onClick={voltarParaAPagar}>
            <RotateCcw /> Voltar para a pagar
          </Botao>
        </div>
      </Modal>
      {pagando && (
        <ModalData
          titulo={`Pagar ${reais(pagando.valor)} a ${primeiroNome(pagando.parceiro.nome)}`}
          subtitulo="Registre depois de fazer a transferência. O parceiro é avisado."
          rotulo="Dia do pagamento"
          acao="Marcar como pago"
          onFechar={() => setPagando(null)}
          onConfirmar={async (dia) => {
            const deu = await registrarPagamento(pagando.id, dia)
            if (deu) avisar(`Pagamento de ${primeiroNome(pagando.parceiro.nome)} registrado`)
            return deu
          }}
        />
      )}
    </>
  )
}
