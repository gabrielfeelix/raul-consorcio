'use client'

import { useState } from 'react'
import { Gift, Pencil, Plus } from 'lucide-react'
import { AlternarVisao, Botao, Card, CardHeader, cx, PageHeader, Pilula, useVisao } from '@/components/ds'
import { useAvisar } from '@/components/ds/Avisos'
import { InsigniaNivel } from './Insignia'
import { ModalNivel } from './ModalNivel'
import { useLoja } from '@/lib/loja'
import type { Nivel } from '@/lib/tipos'
import { comissao, niveisOrdenados, nivelDoParceiro, reais, soDigitos } from '@/lib/regras'

function aPartir(n: Nivel) {
  return n.minFechadas === 0 ? 'Nível inicial' : `A partir de ${n.minFechadas} contrato${n.minFechadas === 1 ? '' : 's'} fechado${n.minFechadas === 1 ? '' : 's'}`
}

/** Níveis, comissões e prazos. Usado em "Níveis e prêmios" (ver) e na Administração (editar). */
export function ConfigNiveis({ podeEditar, titulo = true }: { podeEditar: boolean; titulo?: boolean }) {
  const { dados, salvarNiveis } = useLoja()
  const admin = podeEditar
  const avisar = useAvisar()
  const niveis = niveisOrdenados(dados.niveis)
  const [vista, mudarVista] = useVisao('niveis')
  const [carta, setCarta] = useState(300_000)
  const [editando, setEditando] = useState<Nivel | null | undefined>(undefined)


  const contagem = (id: string) => dados.parceiros.filter((p) => nivelDoParceiro(dados, p.id).atual.id === id).length
  const topo = niveis[niveis.length - 1]

  function salvar(n: Nivel) {
    const existe = dados.niveis.some((x) => x.id === n.id)
    salvarNiveis(existe ? dados.niveis.map((x) => (x.id === n.id ? n : x)) : [...dados.niveis, n])
    setEditando(undefined)
    avisar(existe ? 'Nível salvo' : `Nível ${n.nome} criado`)
  }
  function remover(id: string) {
    const n = dados.niveis.find((x) => x.id === id)
    salvarNiveis(dados.niveis.filter((x) => x.id !== id))
    setEditando(undefined)
    avisar(`Nível ${n?.nome ?? ''} removido`)
  }

  const BotaoEditar = ({ n, className }: { n: Nivel; className?: string }) => !admin ? null : (
    <button
      type="button"
      onClick={() => setEditando(n)}
      aria-label={`Editar ${n.nome}`}
      title="Editar"
      className={cx('clicavel flex h-8 items-center gap-1.5 rounded-[9px] px-2.5 text-[12.5px] font-semibold text-soft hover:bg-sunken hover:text-ink', className)}
    >
      <Pencil className="h-3.5 w-3.5" /> Editar
    </button>
  )

  const acoes = (
    <>
      <AlternarVisao valor={vista} onChange={mudarVista} />
      {admin && (
        <Botao variante="marca" onClick={() => setEditando(null)}>
          <Plus /> Novo nível
        </Botao>
      )}
    </>
  )

  return (
    <>
      {titulo ? (
        <PageHeader title="Níveis e prêmios" subtitle="O que cada nível paga, em quanto tempo e quais prêmios dá. Os parceiros veem estas regras na área deles." actions={acoes} />
      ) : (
        <div className="mb-4 flex flex-wrap items-center justify-end gap-2">{acoes}</div>
      )}

      {vista === 'cartoes' ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {niveis.map((n) => {
            const qtd = contagem(n.id)
            return (
              <Card key={n.id} className="flex flex-col p-6">
                <div className="flex items-start justify-between gap-2">
                  <InsigniaNivel nivel={n} niveis={niveis} tamanho={60} />
                  <BotaoEditar n={n} className="-mt-1 -mr-1.5" />
                </div>
                <p className="mt-3 font-title text-[20px] leading-tight font-bold tracking-[-0.01em]">{n.nome}</p>
                <p className="text-[12.5px] text-dim">{aPartir(n)}</p>
                <dl className="mt-4 flex flex-col gap-2.5 rounded-[12px] bg-sunken p-3.5 text-[13px]">
                  <div className="flex justify-between gap-3">
                    <dt className="text-dim">Fixo por contrato</dt>
                    <dd className="font-mono font-semibold">{reais(n.valorFixo)}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-dim">A cada R$ 100 mil</dt>
                    <dd className="font-mono font-semibold">{reais(n.valorPor100k)}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-dim">Pagamento</dt>
                    <dd className="text-right font-medium">{n.mesmoMes ? 'No mesmo mês' : `${n.prazoDias} dias após fechar`}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-dim">Parceiros</dt>
                    <dd className="font-mono font-semibold">{qtd}</dd>
                  </div>
                </dl>
                <div className="mt-4 px-1">
                  <p className="text-[12px] text-dim">Prêmios</p>
                  {n.premios.length === 0 ? (
                    <p className="mt-1.5 text-[13px] text-faint">Nenhum prêmio cadastrado</p>
                  ) : (
                    <ul className="mt-1.5 flex flex-col gap-1.5">
                      {n.premios.map((p) => (
                        <li key={p} className="flex items-start gap-2 text-[13px]">
                          <Gift className="mt-0.5 h-3.5 w-3.5 shrink-0 text-dim" /> {p}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </Card>
            )
          })}
        </div>
      ) : (
        <Card className="overflow-x-auto pt-4">
          <table className="w-full min-w-[860px] text-[13.5px]">
            <thead>
              <tr className="text-left text-[12px] text-faint">
                <th className="px-5 py-3 font-medium">Nível</th>
                <th className="px-3 py-3 text-right font-medium">Contratos</th>
                <th className="px-3 py-3 text-right font-medium">Fixo</th>
                <th className="px-3 py-3 text-right font-medium">A cada R$ 100 mil</th>
                <th className="px-3 py-3 font-medium">Pagamento</th>
                <th className="px-3 py-3 font-medium">Prêmios</th>
                <th className="px-3 py-3 text-right font-medium">Parceiros</th>
                <th className="px-5 py-3" />
              </tr>
            </thead>
            <tbody>
              {niveis.map((n) => (
                <tr key={n.id} className="border-t border-line-soft">
                  <td className="px-5 py-3">
                    <span className="flex items-center gap-3">
                      <InsigniaNivel nivel={n} niveis={niveis} tamanho={36} />
                      <span className="font-semibold">{n.nome}</span>
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right font-mono">{n.minFechadas === 0 ? 'início' : `${n.minFechadas}+`}</td>
                  <td className="px-3 py-3 text-right font-mono">{reais(n.valorFixo)}</td>
                  <td className="px-3 py-3 text-right font-mono">{reais(n.valorPor100k)}</td>
                  <td className="px-3 py-3 text-soft">{n.mesmoMes ? 'No mesmo mês' : `${n.prazoDias} dias após fechar`}</td>
                  <td className="max-w-[260px] px-3 py-3 text-soft">{n.premios.length ? n.premios.join(', ') : <span className="text-faint">—</span>}</td>
                  <td className="px-3 py-3 text-right font-mono font-semibold">{contagem(n.id)}</td>
                  <td className="px-5 py-3 text-right">
                    <BotaoEditar n={n} className="ml-auto" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Card className="mt-3">
        <CardHeader title="Simular comissão" extra="mesma carta em cada nível" />
        <div className="flex flex-col gap-4 px-4 pb-5 sm:px-5 lg:flex-row lg:items-center">
          <label className="flex shrink-0 flex-col gap-1.5">
            <span className="text-[12.5px] font-medium text-soft">Valor da carta</span>
            <span className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 font-mono text-[13px] text-faint">R$</span>
              <input className="campo w-full pl-9 font-mono lg:w-[180px]" inputMode="numeric" value={carta ? carta.toLocaleString('pt-BR') : ''} onChange={(e) => setCarta(Number(soDigitos(e.target.value).slice(0, 9)) || 0)} placeholder="300.000" />
            </span>
          </label>
          <div className="grid flex-1 grid-cols-2 gap-2 sm:grid-cols-4">
            {niveis.map((n) => (
              <div key={n.id} className="flex items-center gap-2.5 rounded-[12px] bg-sunken px-3 py-2.5">
                <InsigniaNivel nivel={n} niveis={niveis} tamanho={26} />
                <span className="min-w-0">
                  <span className="block truncate text-[12px] text-dim">{n.nome}</span>
                  <span className="block font-mono text-[14px] font-semibold">{reais(comissao(n, carta))}</span>
                </span>
              </div>
            ))}
          </div>
        </div>
        <p className="px-4 pb-5 text-[12.5px] text-dim sm:px-6">
          Comissão = valor fixo + (valor da carta ÷ R$ 100 mil) × valor a cada R$ 100 mil. O nível fica registrado no dia do fechamento: mudanças aqui valem para os próximos contratos.
        </p>
      </Card>

      <ModalNivel
        aberto={editando !== undefined}
        nivel={editando ?? null}
        niveis={niveis}
        ehTopo={!!editando && editando.id === topo?.id}
        primeiro={!!editando && editando.id === niveis[0]?.id}
        onFechar={() => setEditando(undefined)}
        onSalvar={salvar}
        onRemover={remover}
      />
    </>
  )
}

