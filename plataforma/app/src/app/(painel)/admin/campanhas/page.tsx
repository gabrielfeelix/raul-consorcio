'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Pencil, Plus } from 'lucide-react'
import { AlternarVisao, Botao, Card, PontoStatus, Segmentado, Tabela, useVisao, type Coluna } from '@/components/ds'
import { CartaoCampanha, PainelCampanha, quemParticipa } from '@/components/campanhas/Campanhas'
import { useLoja } from '@/lib/loja'
import { dataCurta, seloCampanha, statusCampanha, type StatusCampanha } from '@/lib/regras'
import type { Campanha } from '@/lib/tipos'

const FILTROS: { id: StatusCampanha | 'todas'; rotulo: string }[] = [
  { id: 'todas', rotulo: 'Todas' },
  { id: 'ativa', rotulo: 'Ativas' },
  { id: 'agendada', rotulo: 'Agendadas' },
  { id: 'rascunho', rotulo: 'Rascunhos' },
  { id: 'encerrada', rotulo: 'Encerradas' },
]

/** Gestão das campanhas: listagem (tabela ou cartões), criação com foto, edição e exclusão. */
export default function AdminCampanhas() {
  const { dados } = useLoja()
  const [visao, setVisao] = useVisao('admin-campanhas', 'tabela')
  const [filtro, setFiltro] = useState<StatusCampanha | 'todas'>('todas')
  const [editando, setEditando] = useState<Campanha | 'nova' | null>(null)
  const ordem: Record<StatusCampanha, number> = { ativa: 0, agendada: 1, rascunho: 2, encerrada: 3 }
  const todas = [...(dados.campanhas ?? [])].sort((a, b) => ordem[statusCampanha(a)] - ordem[statusCampanha(b)] || a.inicio.localeCompare(b.inicio))
  const lista = filtro === 'todas' ? todas : todas.filter((c) => statusCampanha(c) === filtro)
  const naoLidas = (dados.sugestoes ?? []).filter((s) => !s.lida).length

  const colunas: Coluna<Campanha>[] = [
    {
      id: 'campanha',
      rotulo: 'Campanha',
      render: (c) => (
        <span className="flex items-center gap-3.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {c.imagem ? <img src={c.imagem} alt="" className="h-12 w-[72px] shrink-0 rounded-[10px] object-cover" /> : <span className="h-12 w-[72px] shrink-0 rounded-[10px] bg-sunken-2" />}
          <span className="min-w-0">
            <span className="block font-semibold text-ink">{c.premio}</span>
            <span className="block text-[12.5px] text-dim">{c.nome}</span>
          </span>
        </span>
      ),
    },
    { id: 'periodo', rotulo: 'Período', render: (c) => `${dataCurta(c.inicio)} a ${dataCurta(c.fim)}` },
    { id: 'niveis', rotulo: 'Vale para', render: (c) => quemParticipa(c, dados.niveis) },
    {
      id: 'status',
      rotulo: 'Status',
      render: (c) => {
        const st = statusCampanha(c)
        return <PontoStatus tom={st === 'ativa' ? (seloCampanha(c).tom === 'aviso' ? 'aviso' : 'ok') : 'neutro'}>{seloCampanha(c).texto}</PontoStatus>
      },
    },
    {
      id: 'acoes',
      rotulo: '',
      alinhar: 'dir',
      render: () => (
        <span className="inline-flex h-8 items-center gap-1.5 rounded-[10px] px-2.5 text-[12.5px] font-semibold text-dim group-hover:bg-panel group-hover:text-ink">
          <Pencil className="h-3.5 w-3.5" /> Editar
        </span>
      ),
    },
  ]

  return (
    <>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3 px-1">
        <div>
          <h2 className="font-title text-[18px] font-semibold">
            Campanhas <span className="ml-1 text-faint">{todas.length}</span>
          </h2>
          <p className="mt-1 text-[13px] text-dim">
            Os parceiros só veem depois de publicada, e para publicar é preciso a foto do prêmio.
            {naoLidas > 0 && (
              <Link href="/campanhas" className="ml-1 font-semibold text-ink underline-offset-2 hover:underline">
                {naoLidas} {naoLidas === 1 ? 'sugestão nova' : 'sugestões novas'} dos parceiros.
              </Link>
            )}
          </p>
        </div>
        <Botao variante="marca" tamanho="lg" onClick={() => setEditando('nova')}>
          <Plus /> Nova campanha
        </Botao>
      </div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Segmentado opcoes={FILTROS} valor={filtro} onChange={setFiltro} />
        <AlternarVisao valor={visao} onChange={setVisao} />
      </div>

      {visao === 'tabela' ? (
        <Card className="pt-4 pb-2">
          <Tabela colunas={colunas} linhas={lista} chave={(c) => c.id} onLinha={(c) => setEditando(c)} vazio={<p className="py-10 text-center text-[13.5px] text-dim">Nenhuma campanha aqui.</p>} />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {lista.map((c) => (
            <CartaoCampanha key={c.id} c={c} niveis={dados.niveis} onClick={() => setEditando(c)} />
          ))}
          {lista.length === 0 && <p className="col-span-full py-10 text-center text-[13.5px] text-dim">Nenhuma campanha aqui.</p>}
        </div>
      )}

      {editando && <PainelCampanha key={editando === 'nova' ? 'nova' : editando.id} campanha={editando === 'nova' ? undefined : editando} aberto onFechar={() => setEditando(null)} />}
    </>
  )
}
