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
  const continuam = a.pode('bonificacoes') && a.pode('manterNivel') ? ' Suas bonificações e o seu nível continuam.' : ''
  const sai = !dados.regras.inadimplencia.direitos.premiacoes

  return (
    <section role="alert" className={cx('aviso-atraso mb-5 flex flex-col items-center gap-1.5 rounded-[18px] px-5 py-5 text-center', className)}>
      <h2 className="flex items-center justify-center gap-2.5 text-[16px] leading-snug font-bold sm:text-[18px]">
        <AlertTriangle className="h-5 w-5 shrink-0 text-warn" aria-hidden />
        {a.abertas === 1 ? 'Você tem 1 parcela do consórcio sem pagar' : `Você tem ${a.abertas} parcelas do consórcio sem pagar`}
      </h2>
      <p className="max-w-[66ch] text-[14px] leading-relaxed text-ink sm:text-[14.5px]">
        {!sai
          ? 'Fale com o Raul para regularizar.'
          : a.situacao === 'atencao'
            ? `Por enquanto nada muda. Com ${a.limite} parcelas sem pagar, você sai das campanhas que estão em aberto.${continuam}`
            : `Você saiu das campanhas que estão em aberto e volta a participar quando começar uma nova.${continuam}`}
      </p>
    </section>
  )
}
