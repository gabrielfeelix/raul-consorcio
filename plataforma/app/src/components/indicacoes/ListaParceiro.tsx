'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, GripVertical, MousePointerClick, Plus } from 'lucide-react'
import { Avatar, Botao, BotaoLink, Card, cx, Recebimento, PageHeader, Paginacao, Segmentado, usePaginacao, Vazio } from '@/components/ds'
import { abrirNovaIndicacao } from '@/components/acoes/Acoes'
import { useLoja, useParceiroAtual } from '@/lib/loja'
import { comissaoNosProximos, dataCurta, haQuanto, previsaoParaIndicacao, reais } from '@/lib/regras'
import type { Indicacao } from '@/lib/tipos'
import { EtapaParceiro, PassosParceiro } from './Etapa'
import { LinhaDoTempo } from './LinhaDoTempo'

type Filtro = 'todas' | 'andamento' | 'fechadas' | 'encerradas'

/** Resumo de uma indicação no painel ao lado da lista: andamento, quanto recebe e quando, últimas novidades. */
function Resumo({ ind }: { ind: Indicacao }) {
  const { dados } = useLoja()
  const prev = previsaoParaIndicacao(dados, ind)
  const fechou = ind.etapa === 'fechado' || ind.etapa === 'pago'
  const acima = ind.etapa === 'pago' || ind.etapa === 'perdido' ? [] : comissaoNosProximos(dados, ind).slice(0, 1)
  return (
    <div key={ind.id} className="entra-pagina flex flex-col items-center text-center">
      <Avatar nome={ind.nome} tamanho={52} />
      <p className="mt-3 font-title text-[20px] leading-tight font-semibold tracking-[-0.015em]">{ind.nome}</p>
      <p className="mt-1 text-[12.5px] text-dim">Indicada {haQuanto(ind.criadoEm)}</p>
      <div className="mt-3">
        <EtapaParceiro etapa={ind.etapa} />
      </div>

      {prev && (
        <div className="mt-5 w-full rounded-[14px] bg-sunken p-4">
          {fechou && ind.etapa === 'fechado' && prev.previsto ? (
            <Recebimento rotulo="Você recebe" valor={reais(prev.valor)} data={prev.previsto} desde={ind.fechadoEm} tamanho="md" className="text-left" />
          ) : (
            <>
              <p className="text-[12.5px] text-dim">{ind.etapa === 'pago' ? `Recebido em ${dataCurta(ind.pagoEm)}` : 'Se fechar, você recebe'}</p>
              <p className="mt-1 font-title text-[28px] leading-none font-semibold tabular-nums">{reais(prev.valor)}</p>
              {!fechou && <p className="mt-2 text-[12px] text-faint">{prev.nivel.mesmoMes ? 'Pago no mesmo mês do fechamento' : `Pago ${prev.nivel.prazoDias} dias depois do fechamento`}</p>}
            </>
          )}
          {acima[0] && (
            <p className="mt-3 rounded-[10px] bg-panel px-3 py-2 text-[12.5px] text-soft">
              No {acima[0].nivel.nome}, seria <b className="font-semibold text-ok">{reais(acima[0].valor)}</b>
            </p>
          )}
        </div>
      )}

      <div className="mt-5 w-full text-left">
        <p className="mb-3 text-[12.5px] font-medium text-dim">Últimas novidades</p>
        <LinhaDoTempo eventos={ind.eventos.filter((e) => e.visivelParceiro)} limite={3} />
      </div>
      <BotaoLink href={`/indicacoes/${ind.id}`} variante="secundario" className="mt-1 w-full">
        Ver tudo sobre {ind.nome.split(' ')[0]} <ArrowRight />
      </BotaoLink>
    </div>
  )
}

export function ListaParceiro() {
  const { dados } = useLoja()
  const parceiro = useParceiroAtual()
  const router = useRouter()
  const [filtro, setFiltro] = useState<Filtro>('todas')
  const [selecionada, setSelecionada] = useState<string | null>(null)
  const [soltando, setSoltando] = useState(false)
  const minhas = dados.indicacoes
    .filter((i) => i.parceiroId === parceiro?.id)
    .filter((i) =>
      filtro === 'todas' ? true : filtro === 'andamento' ? ['nova', 'contato', 'sem_resposta', 'negociacao'].includes(i.etapa) : filtro === 'fechadas' ? ['fechado', 'pago'].includes(i.etapa) : i.etapa === 'perdido',
    )
    .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
  const pag = usePaginacao(minhas, 20)
  if (!parceiro) return null
  const atual = dados.indicacoes.find((i) => i.id === selecionada)

  // telas largas: o clique mostra o resumo ao lado; no celular, abre a ficha
  const abrir = (id: string) => (window.matchMedia('(min-width: 1024px)').matches ? setSelecionada(id) : router.push(`/indicacoes/${id}`))

  return (
    <>
      <PageHeader
        title="Minhas indicações"
        subtitle="O Raul atualiza cada etapa da conversa, e você acompanha por aqui."
        actions={
          <Botao variante="marca" tamanho="lg" onClick={() => abrirNovaIndicacao()}>
            <Plus /> Indicar alguém
          </Botao>
        }
      />
      <Segmentado
        className="sem-barra mb-4 max-w-full overflow-x-auto"
        valor={filtro}
        onChange={setFiltro}
        opcoes={[
          { id: 'todas', rotulo: 'Todas' },
          { id: 'andamento', rotulo: 'Em andamento' },
          { id: 'fechadas', rotulo: 'Fechadas' },
          { id: 'encerradas', rotulo: 'Não avançaram' },
        ]}
      />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Card className="p-2">
          {minhas.length === 0 ? (
            <Vazio
              icone={<Plus />}
              titulo={filtro === 'todas' ? 'Nenhuma indicação ainda' : 'Nenhuma indicação neste filtro'}
              texto="Cada pessoa que você indicar aparece aqui, com o andamento de cada etapa."
              acao={filtro === 'todas' ? <Botao onClick={() => abrirNovaIndicacao()}>Fazer a primeira indicação</Botao> : undefined}
            />
          ) : (
            <ul className="flex flex-col gap-0.5">
              {pag.itens.map((i) => {
                const prev = previsaoParaIndicacao(dados, i)
                const ultimo = [...i.eventos].reverse().find((e) => e.visivelParceiro && new Date(e.em) <= new Date())
                return (
                  <li key={i.id}>
                    <button
                      type="button"
                      draggable
                      onDragStart={(e) => e.dataTransfer.setData('text/plain', i.id)}
                      onClick={() => abrir(i.id)}
                      aria-pressed={selecionada === i.id}
                      className={cx('group clicavel flex w-full items-start gap-3 rounded-[14px] px-3 py-3.5 text-left sm:items-center sm:gap-4 sm:px-4', selecionada === i.id ? 'bg-sunken-2' : 'hover:bg-sunken')}
                    >
                      <GripVertical className="hidden h-4 w-4 shrink-0 cursor-grab text-faint opacity-0 transition-opacity group-hover:opacity-100 lg:block" aria-hidden />
                      <Avatar nome={i.nome} tamanho={38} className="mt-0.5 sm:mt-0" />
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="text-[14.5px] font-semibold text-ink">{i.nome}</span>
                          <EtapaParceiro etapa={i.etapa} />
                        </span>
                        <span className="mt-0.5 block truncate text-[12.5px] text-dim">{i.quemE}</span>
                        <PassosParceiro etapa={i.etapa} className="mt-3 max-w-[440px]" />
                      </span>
                      <span className="hidden w-[150px] shrink-0 text-right sm:block">
                        {(i.etapa === 'fechado' || i.etapa === 'pago') && prev ? (
                          <>
                            <span className="block text-[15px] font-semibold text-ink tabular-nums">{reais(prev.valor)}</span>
                            <span className="block text-[12px] text-dim">{i.etapa === 'pago' ? `recebido ${dataCurta(i.pagoEm)}` : `previsto ${dataCurta(prev.previsto)}`}</span>
                          </>
                        ) : (
                          <span className="block text-[12px] text-faint">{ultimo ? `Atualizado ${haQuanto(ultimo.em)}` : ''}</span>
                        )}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
          {minhas.length > 20 && <Paginacao p={pag} rotulo="indicações" />}
        </Card>

        <aside
          onDragOver={(e) => {
            e.preventDefault()
            setSoltando(true)
          }}
          onDragLeave={() => setSoltando(false)}
          onDrop={(e) => {
            e.preventDefault()
            setSoltando(false)
            const id = e.dataTransfer.getData('text/plain')
            if (id) setSelecionada(id)
          }}
          className="hidden lg:block"
        >
          <div className={cx('sticky top-2 rounded-[16px] bg-panel p-6 shadow-card transition-shadow', soltando && 'ring-2 ring-ink/40')}>
            {atual ? (
              <Resumo ind={atual} />
            ) : (
              <div className="flex min-h-[420px] flex-col items-center justify-center text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-sunken text-dim">
                  <MousePointerClick className="h-6 w-6" />
                </span>
                <p className="mt-4 font-title text-[17px] font-semibold">Informações a visualizar</p>
                <p className="mt-1.5 max-w-[30ch] text-[13px] leading-relaxed text-dim">Clique numa indicação, ou arraste para cá, e o resumo dela aparece aqui.</p>
                <Link href="/premios" className="mt-5 text-[12.5px] font-medium text-faint hover:text-ink">
                  Como funcionam os níveis
                </Link>
              </div>
            )}
          </div>
        </aside>
      </div>
    </>
  )
}
