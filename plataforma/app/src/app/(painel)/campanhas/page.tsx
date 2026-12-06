'use client'

import { useEffect, useState } from 'react'
import { Plus } from 'lucide-react'
import { Avatar, Botao, Card, CardHeader, PageHeader } from '@/components/ds'
import { CartaoCampanha, ModalCampanha } from '@/components/campanhas/Campanhas'
import { useLoja, usePodeEditarPrograma } from '@/lib/loja'
import { haQuanto, statusCampanha } from '@/lib/regras'
import type { Campanha } from '@/lib/tipos'

const GRUPOS = [
  { st: 'ativa', titulo: 'Ativas' },
  { st: 'agendada', titulo: 'Agendadas' },
  { st: 'encerrada', titulo: 'Encerradas' },
] as const

export default function Campanhas() {
  const { dados, sessao, marcarSugestoesLidas } = useLoja()
  const podeEditar = usePodeEditarPrograma()
  const [editando, setEditando] = useState<Campanha | 'nova' | null>(null)
  const sugestoes = dados.sugestoes ?? []
  const naoLidas = sugestoes.some((s) => !s.lida)

  // abrir a página conta como ler as sugestões
  useEffect(() => {
    if (naoLidas) {
      const t = setTimeout(marcarSugestoesLidas, 1500)
      return () => clearTimeout(t)
    }
  }, [naoLidas, marcarSugestoesLidas])

  if (sessao?.papel !== 'raul') return null
  const campanhas = [...(dados.campanhas ?? [])].sort((a, b) => a.inicio.localeCompare(b.inicio))

  return (
    <>
      <PageHeader
        title="Campanhas"
        subtitle="Prêmios por tempo limitado, separados dos níveis. Cada parceiro vê no início as campanhas do nível dele."
        actions={
          podeEditar && (
            <Botao variante="marca" tamanho="lg" onClick={() => setEditando('nova')}>
              <Plus /> Nova campanha
            </Botao>
          )
        }
      />

      {GRUPOS.map((g) => {
        const lista = campanhas.filter((c) => statusCampanha(c) === g.st)
        if (!lista.length) return null
        return (
          <section key={g.st} className="mb-6">
            <h2 className="mb-3 text-center font-title text-[15px] font-semibold text-soft">{g.titulo}</h2>
            <div className="flex flex-wrap justify-center gap-3">
              {lista.map((c) => (
                <CartaoCampanha key={c.id} c={c} niveis={dados.niveis} onEditar={podeEditar ? () => setEditando(c) : undefined} className="w-full sm:w-[calc(50%-6px)] xl:w-[calc(33.333%-8px)]" />
              ))}
            </div>
          </section>
        )
      })}
      {campanhas.length === 0 && <p className="py-10 text-center text-[14px] text-dim">Nenhuma campanha ainda.</p>}

      <Card>
        <CardHeader title="Sugestões dos parceiros" count={sugestoes.length} />
        {sugestoes.length === 0 ? (
          <p className="px-5 pb-5 text-[13px] text-dim">Quando um parceiro sugerir uma campanha, aparece aqui.</p>
        ) : (
          <ul className="px-5 pb-3">
            {sugestoes.map((s) => {
              const p = dados.parceiros.find((x) => x.id === s.parceiroId)
              return (
                <li key={s.id} className="flex items-start gap-3 border-t border-line-soft py-3.5">
                  <Avatar nome={p?.nome ?? '?'} tamanho={30} foto={p?.foto} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13.5px]">{s.texto}</span>
                    <span className="mt-0.5 block text-[12px] text-faint">
                      {p?.nome ?? 'Parceiro'} · {haQuanto(s.em)}
                      {!s.lida && <b className="ml-2 font-semibold text-brand">nova</b>}
                    </span>
                  </span>
                </li>
              )
            })}
          </ul>
        )}
      </Card>

      {editando && <ModalCampanha key={editando === 'nova' ? 'nova' : editando.id} campanha={editando === 'nova' ? undefined : editando} aberto onFechar={() => setEditando(null)} />}
    </>
  )
}
