'use client'

import { AlertTriangle } from 'lucide-react'
import { cx } from '@/components/ds'
import { useLoja } from '@/lib/loja'
import { situacaoPagamento } from '@/lib/regrasPrograma'
import type { Parceiro } from '@/lib/tipos'

/**
 * Parcela do consórcio do parceiro em atraso, no visual que o Raul mandou de exemplo (15/12/2026):
 * faixa vinho com borda vermelha, título vermelho e texto claro, centralizada.
 */
export function AvisoAtraso({ parceiro, className }: { parceiro: Parceiro; className?: string }) {
  const { dados } = useLoja()
  const a = situacaoPagamento(dados, parceiro)
  if (a.situacao === 'adimplente') return null
  const suspensos = a.suspensos.map((d) => d.rotulo.toLowerCase()).join(' e ')
  const continuam = a.pode('bonificacoes') && a.pode('manterNivel') ? ' A bonificação e o seu nível continuam.' : ''

  return (
    <section role="alert" className={cx('aviso-atraso mb-5 flex flex-col items-center gap-1.5 rounded-[18px] px-5 py-5 text-center', className)}>
      <h2 className="flex items-center justify-center gap-2.5 text-[16px] leading-snug font-bold sm:text-[18px]">
        <AlertTriangle className="h-5 w-5 shrink-0 text-warn" aria-hidden />
        {a.dias < 1 ? 'A parcela do seu consórcio venceu hoje' : `Parcela do seu consórcio em atraso há ${a.dias} ${a.dias === 1 ? 'dia' : 'dias'}`}
      </h2>
      <p className="max-w-[66ch] text-[14px] leading-relaxed text-ink sm:text-[14.5px]">
        {a.situacao === 'tolerancia'
          ? `Até o ${a.tolerancia}º dia nada muda. A partir do ${a.tolerancia + 1}º, as indicações deixam de contar nas campanhas e você não conquista premiações.${continuam}`
          : a.suspensos.length
            ? `Passou dos ${a.tolerancia} dias: ${suspensos} ${a.suspensos.length === 1 ? 'está suspenso' : 'estão suspensos'} até regularizar.${continuam}`
            : 'Fale com o Raul para regularizar.'}
      </p>
    </section>
  )
}
