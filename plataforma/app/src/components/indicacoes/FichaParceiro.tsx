'use client'

import Link from 'next/link'
import { CalendarClock, ChevronLeft, Info } from 'lucide-react'
import { Avatar, Card, CardHeader, Pilula } from '@/components/ds'
import { useLoja } from '@/lib/loja'
import type { Indicacao } from '@/lib/tipos'
import { baseComissao, comissaoNosProximos, data, formatarTelefone, haQuanto, previsaoParaIndicacao, reais, TIPOS_BEM } from '@/lib/regras'
import { EtapaParceiro, PassosParceiro } from './Etapa'
import { PilulaPagamento } from './Contratos'
import { LinhaDoTempo } from './LinhaDoTempo'

export function FichaParceiro({ ind }: { ind: Indicacao }) {
  const { dados } = useLoja()
  const prev = previsaoParaIndicacao(dados, ind)
  const visiveis = ind.eventos.filter((e) => e.visivelParceiro)
  const fechou = ind.etapa === 'fechado' || ind.etapa === 'pago'
  // nos próximos níveis: só faz sentido enquanto não foi paga
  const acima = ind.etapa === 'pago' || ind.etapa === 'perdido' || !baseComissao(ind) ? [] : comissaoNosProximos(dados, ind)

  return (
    <>
      {/* cabeçalho centralizado (Raul, 56:24) */}
      <Link href="/indicacoes" className="mb-2 inline-flex items-center gap-1 rounded-[10px] px-2 py-1 text-[13px] font-medium text-dim hover:bg-sunken hover:text-ink">
        <ChevronLeft className="h-4 w-4" /> Minhas indicações
      </Link>
      <header className="mb-6 flex flex-col items-center text-center">
        <Avatar nome={ind.nome} tamanho={60} />
        <h1 className="mt-3 font-title text-[28px] leading-tight font-semibold tracking-[-0.02em]">{ind.nome}</h1>
        <p className="mt-1 text-[13.5px] text-dim">Você indicou {haQuanto(ind.criadoEm)}</p>
        <div className="mt-3">
          <EtapaParceiro etapa={ind.etapa} />
        </div>
      </header>

      <Card className="p-6 sm:px-8">
        <PassosParceiro etapa={ind.etapa} rotulos descricoes />
        {ind.etapa === 'sem_resposta' && (
          <p className="mt-5 flex items-start gap-2 rounded-[12px] bg-warn-weak p-3.5 text-[13px] text-warn">
            <Info className="mt-0.5 h-4 w-4 shrink-0" /> O Raul tentou contato com {ind.nome.split(' ')[0]} e ainda não teve resposta. Se puder, avise que ele vai entrar em contato.
          </p>
        )}
        {ind.etapa === 'perdido' && <p className="mt-5 rounded-[12px] bg-sunken p-3.5 text-[13px] text-dim">Desta vez a negociação não avançou; às vezes não é o momento. O Raul pode retomar o contato mais adiante.</p>}
      </Card>

      <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_360px]">
        <Card>
          <CardHeader title="Andamento" extra="o que o Raul já fez" />
          <div className="px-6 pt-2 pb-3">
            <LinhaDoTempo eventos={visiveis} espacado />
          </div>
        </Card>

        <div className="flex flex-col gap-3">
          {prev && (
            <Card className="p-6">
              <div className="flex items-center justify-between">
                <p className="text-[12.5px] font-medium text-dim">{fechou ? 'Você recebe' : 'Se fechar, você recebe'}</p>
                {ind.etapa === 'pago' ? <Pilula tom="ok">Recebido</Pilula> : !fechou && <Pilula>Estimativa</Pilula>}
              </div>
              <p className="mt-2 font-title text-[34px] leading-none font-semibold tracking-[-0.03em] tabular-nums">{prev.valor ? reais(prev.valor) : '—'}</p>
              {prev.etapas.length > 0 ? (
                <ul className="mt-4 flex flex-col gap-3 rounded-[12px] bg-sunken p-4">
                  {prev.etapas.map((e) => (
                    <li key={e.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                      <span className="text-[14px] font-semibold tabular-nums">{reais(e.valor)}</span>
                      <PilulaPagamento etapa={e} />
                      <span className="w-full text-[12px] text-dim">{e.pagoEm ? `Pago em ${data(e.pagoEm)}` : e.situacao === 'suspenso' ? 'Volta quando a pessoa indicada regularizar as parcelas' : `Previsto para ${data(e.previstoEm)}`}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <>
                  <div className="mt-4 flex items-start gap-3 rounded-[12px] bg-sunken p-3.5">
                    <CalendarClock className="mt-0.5 h-5 w-5 shrink-0 text-soft" />
                    <p className="text-[13px]">
                      <b className="font-semibold">Quando você recebe:</b> {dados.etapasPagamento.map((e) => `${e.percentual}% na ${e.parcelaGatilho}ª parcela`).join(' e ')}, quando a pessoa paga.
                    </p>
                  </div>
                  <p className="mt-3 text-[12.5px] text-dim">{ind.credito ? `Estimativa pelo seu nível (${prev.nivel.nome}) e pelo crédito informado. O valor final depende do contrato.` : `No seu nível (${prev.nivel.nome}): ${reais(prev.nivel.valorPor100k)} a cada R$ 100 mil de carta.`}</p>
                </>
              )}
              {acima.length > 0 && (
                <div className="mt-4 rounded-[12px] p-3.5 ring-1 ring-line ring-inset">
                  <p className="text-[12.5px] font-medium text-dim">Se você estivesse no</p>
                  <ul className="mt-1.5 flex flex-col gap-1.5">
                    {acima.map((a) => (
                      <li key={a.nivel.id} className="flex items-center justify-between text-[13.5px]">
                        <span className="flex items-center gap-2">
                          <span className="h-2 w-2 rounded-full" style={{ background: a.nivel.cor }} />
                          {a.nivel.nome}
                        </span>
                        <b className="font-mono font-semibold text-ok">{reais(a.valor)}</b>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>
          )}

          <Card className="p-6">
            <p className="text-[12.5px] font-medium text-dim">O que você enviou</p>
            <dl className="mt-3 flex flex-col gap-2.5 text-[13.5px]">
              <div>
                <dt className="text-[12px] text-faint">Telefone</dt>
                <dd className="font-mono">{formatarTelefone(ind.telefone)}</dd>
              </div>
              <div>
                <dt className="text-[12px] text-faint">Quem é</dt>
                <dd className="leading-relaxed">{ind.quemE}</dd>
              </div>
              {ind.credito ? (
                <div>
                  <dt className="text-[12px] text-faint">Crédito pretendido</dt>
                  <dd className="font-mono">{reais(ind.credito)}</dd>
                </div>
              ) : null}
              {ind.tipoBem && (
                <div>
                  <dt className="text-[12px] text-faint">Interesse</dt>
                  <dd>{TIPOS_BEM.find((t) => t.id === ind.tipoBem)?.rotulo}</dd>
                </div>
              )}
            </dl>
          </Card>
        </div>
      </div>
    </>
  )
}
