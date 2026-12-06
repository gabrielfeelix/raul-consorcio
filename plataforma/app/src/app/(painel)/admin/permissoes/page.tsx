'use client'

import { useState } from 'react'
import { Botao, Card, cx } from '@/components/ds'
import { useAvisar } from '@/components/ds/Avisos'
import { useLoja } from '@/lib/loja'
import { PERMISSOES_PADRAO } from '@/lib/exemplo'
import { FUNCOES, TELAS } from '@/lib/regras'
import type { Acesso, Funcao, Permissoes, Tela } from '@/lib/tipos'

const OPCOES: { id: Acesso; rotulo: string }[] = [
  { id: 'nenhum', rotulo: 'Sem acesso' },
  { id: 'ver', rotulo: 'Vê' },
  { id: 'editar', rotulo: 'Edita' },
]

function Escolha({ valor, onChange, rotulo }: { valor: Acesso; onChange: (v: Acesso) => void; rotulo: string }) {
  return (
    <div role="radiogroup" aria-label={rotulo} className="inline-flex rounded-[10px] bg-sunken p-0.5">
      {OPCOES.map((o) => (
        <button
          key={o.id}
          role="radio"
          aria-checked={valor === o.id}
          onClick={() => onChange(o.id)}
          className={cx(
            'clicavel h-7 rounded-[8px] px-2.5 text-[12px] font-semibold whitespace-nowrap',
            valor === o.id ? (o.id === 'editar' ? 'bg-ink text-on-ink' : o.id === 'ver' ? 'bg-panel text-ink shadow-[0_1px_3px_rgb(0_0_0/0.18)] dark:bg-sunken-2' : 'bg-panel text-dim shadow-[0_1px_3px_rgb(0_0_0/0.18)] dark:bg-sunken-2') : 'text-faint hover:text-ink',
          )}
        >
          {o.rotulo}
        </button>
      ))}
    </div>
  )
}

/** Matriz de permissões: tela por tela, o que cada função vê e o que edita. O administrador edita tudo. */
export default function PermissoesPage() {
  const { dados, salvarPermissoes } = useLoja()
  const avisar = useAvisar()
  const [rascunho, setRascunho] = useState<Permissoes>(dados.permissoes ?? PERMISSOES_PADRAO)
  const mudou = JSON.stringify(rascunho) !== JSON.stringify(dados.permissoes ?? PERMISSOES_PADRAO)
  const funcoes = FUNCOES.filter((f) => f.id !== 'admin') as { id: Exclude<Funcao, 'admin'>; rotulo: string; descricao: string }[]
  const contar = (f: Funcao) => dados.usuarios.filter((u) => u.funcao === f && u.ativo).length

  const mudar = (f: Exclude<Funcao, 'admin'>, t: Tela, v: Acesso) => setRascunho((r) => ({ ...r, [f]: { ...r[f], [t]: v } }))

  return (
    <>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3 px-1">
        <div>
          <h2 className="font-title text-[18px] font-semibold">Permissões por tela</h2>
          <p className="mt-1 max-w-[70ch] text-[13px] text-dim">“Vê” mostra a tela sem os botões de mudança. “Edita” libera as ações. Telas sem acesso somem do menu da pessoa.</p>
        </div>
        <div className="flex gap-2">
          <Botao variante="secundario" onClick={() => setRascunho(PERMISSOES_PADRAO)}>
            Voltar ao padrão
          </Botao>
          <Botao
            variante="marca"
            disabled={!mudou}
            onClick={() => {
              salvarPermissoes(rascunho)
              avisar?.('Permissões salvas')
            }}
          >
            Salvar permissões
          </Botao>
        </div>
      </div>

      <Card className="overflow-x-auto pt-4 pb-2">
        <table className="w-full min-w-[820px] border-separate border-spacing-0 text-[13.5px]">
          <thead>
            <tr>
              <th scope="col" className="px-5 pb-3 text-left text-[12px] font-medium text-faint">
                Tela
              </th>
              {FUNCOES.map((f) => (
                <th key={f.id} scope="col" className="px-4 pb-3 text-center">
                  <span className="block text-[13px] font-semibold text-ink">{f.rotulo}</span>
                  <span className="block text-[11.5px] font-medium text-faint">
                    {contar(f.id)} {contar(f.id) === 1 ? 'pessoa' : 'pessoas'}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {TELAS.map((t) => (
              <tr key={t.id}>
                <td className="border-t border-line-soft px-5 py-3.5">
                  <span className="block font-semibold text-ink">{t.rotulo}</span>
                  <span className="block text-[12px] text-dim">
                    Vê: {t.ver.toLowerCase()}. Edita: {t.editar.toLowerCase()}.
                  </span>
                </td>
                <td className="border-t border-line-soft px-4 py-3.5 text-center">
                  <span className="inline-flex h-7 items-center rounded-[8px] bg-ink px-2.5 text-[12px] font-semibold text-on-ink">Edita</span>
                </td>
                {funcoes.map((f) => (
                  <td key={f.id} className="border-t border-line-soft px-4 py-3.5 text-center">
                    <Escolha rotulo={`${t.rotulo} para ${f.rotulo}`} valor={rascunho[f.id][t.id]} onChange={(v) => mudar(f.id, t.id, v)} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <p className="mt-3 px-1 text-[12.5px] text-faint">O administrador sempre edita tudo, para ninguém ficar trancado fora da Administração.</p>
    </>
  )
}
