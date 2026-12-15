'use client'

import type { ReactNode } from 'react'
import { Check, X } from 'lucide-react'
import { cx } from '@/components/ds'
import { DIREITOS } from '@/lib/regrasPrograma'
import type { Direito, RegrasPrograma } from '@/lib/tipos'

/** Célula de tabela: ✅ e ❌ viram os mesmos sinais da tabela de inadimplência. */
function Celula({ t }: { t: string }) {
  const v = t.trim()
  if (v === '✅' || v === '✔️') return <Sinal sim />
  if (v === '❌' || v === '✖️') return <Sinal sim={false} />
  return <>{v}</>
}

/**
 * Texto das regras escrito pelo Raul: "# " e "## " viram títulos, "- " vira item, linhas com "|" viram tabela
 * (a linha de traços é ignorada) e o resto é parágrafo.
 */
export function TextoRegras({ texto, className }: { texto: string; className?: string }) {
  const blocos: ReactNode[] = []
  let itens: string[] = []
  let linhas: string[][] = []
  const fechaLista = () => {
    if (!itens.length) return
    blocos.push(
      <ul key={`l${blocos.length}`} className="mt-2 flex flex-col gap-1.5">
        {itens.map((t, i) => (
          <li key={i} className="flex gap-2.5 text-[14px] leading-relaxed text-soft">
            <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-brand" />
            {t}
          </li>
        ))}
      </ul>,
    )
    itens = []
  }
  const fechaTabela = () => {
    if (!linhas.length) return
    const [cab, ...corpo] = linhas
    blocos.push(
      <div key={`t${blocos.length}`} className="mt-3 overflow-x-auto rounded-[14px] ring-1 ring-line ring-inset">
        <table className="w-full text-[13px]">
          <thead>
            <tr className="text-[12px] text-dim">
              {cab.map((c, i) => (
                <th key={i} className={cx('px-3 py-2.5 font-medium', i === 0 ? 'text-left' : 'text-center')}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {corpo.map((l, i) => (
              <tr key={i} className="border-t border-line-soft">
                {l.map((c, j) => (
                  <td key={j} className={cx('px-3 py-2', j === 0 ? 'text-left font-medium text-ink' : 'text-center text-soft')}>
                    <Celula t={c} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>,
    )
    linhas = []
  }
  const fecha = () => (fechaLista(), fechaTabela())
  for (const bruta of texto.split('\n')) {
    const l = bruta.trim()
    if (l.startsWith('|')) {
      fechaLista()
      if (/^\|[\s:|-]+\|?$/.test(l)) continue
      linhas.push(l.replace(/^\||\|$/g, '').split('|').map((c) => c.trim()))
      continue
    }
    fechaTabela()
    if (!l) {
      fechaLista()
      continue
    }
    if (/^#\s/.test(l)) {
      fechaLista()
      blocos.push(
        <h2 key={`h${blocos.length}`} className="mt-9 border-t border-line-soft pt-6 font-title text-[20px] font-semibold tracking-[-0.015em] text-ink first:mt-0 first:border-0 first:pt-0">
          {l.replace(/^#\s*/, '')}
        </h2>,
      )
    } else if (/^#{2,3}\s/.test(l)) {
      fechaLista()
      blocos.push(
        <h3 key={`h${blocos.length}`} className="mt-6 font-title text-[16px] font-semibold tracking-[-0.01em] text-ink first:mt-0">
          {l.replace(/^#{2,3}\s*/, '')}
        </h3>,
      )
    } else if (/^[-•]\s/.test(l)) itens.push(l.replace(/^[-•]\s*/, ''))
    else {
      fechaLista()
      blocos.push(
        <p key={`p${blocos.length}`} className="mt-2 text-[14px] leading-relaxed text-soft">
          {l}
        </p>,
      )
    }
  }
  fecha()
  return <div className={className}>{blocos}</div>
}

function Sinal({ sim }: { sim: boolean }) {
  return sim ? (
    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-ok-weak text-ok" aria-label="Sim">
      <Check className="h-4 w-4" />
    </span>
  ) : (
    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-sunken text-faint" aria-label="Não">
      <X className="h-4 w-4" />
    </span>
  )
}

/** Tabela de inadimplência: o que vale dentro da tolerância e depois dela. Com `onChange`, cada célula vira botão. */
export function TabelaInadimplencia({ regras, onChange }: { regras: RegrasPrograma['inadimplencia']; onChange?: (d: Direito, coluna: 'tolerancia' | 'depois', v: boolean) => void }) {
  const t = regras.toleranciaDias
  return (
    <div className="overflow-hidden rounded-[14px] ring-1 ring-line ring-inset">
      <table className="w-full text-[13.5px]">
        <thead>
          <tr className="text-[12px] text-dim">
            <th className="px-4 py-3 text-left font-medium">Direito</th>
            <th className="px-3 py-3 text-center font-medium">Até {t} dias de atraso</th>
            <th className="px-3 py-3 text-center font-medium">A partir do {t + 1}º dia</th>
          </tr>
        </thead>
        <tbody>
          {DIREITOS.map((d) => (
            <tr key={d.id} className="border-t border-line-soft">
              <td className="px-4 py-2.5 font-medium text-ink">{d.rotulo}</td>
              {(['tolerancia', 'depois'] as const).map((col) => (
                <td key={col} className="px-3 py-2 text-center">
                  {onChange ? (
                    <button
                      type="button"
                      onClick={() => onChange(d.id, col, !regras.direitos[d.id][col])}
                      aria-pressed={regras.direitos[d.id][col]}
                      aria-label={`${d.rotulo}, ${col === 'tolerancia' ? `até ${t} dias` : `a partir do ${t + 1}º dia`}`}
                      className={cx('clicavel rounded-full hover:ring-2 hover:ring-brand/40')}
                    >
                      <Sinal sim={regras.direitos[d.id][col]} />
                    </button>
                  ) : (
                    <Sinal sim={regras.direitos[d.id][col]} />
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
