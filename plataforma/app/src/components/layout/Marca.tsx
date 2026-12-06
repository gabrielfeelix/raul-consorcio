import { cx } from '@/components/ds'

/** Símbolo da marca (direção C): três volumes que sobem, o último com telhado. Fonte: marca/svg/simbolo-vinho.svg */
export const SIMBOLO_D = 'M0 100L0 56L18 47L18 100ZM24 100L24 44L42 35L42 100ZM48 100L48 32L57 27.5L66 36.5L66 100Z'

/** Logo RC (provisória até chegar a logo nova do Raul). Letras escuras no tema claro, brancas no escuro. */
export function Selo({ tamanho = 30, className }: { tamanho?: number; className?: string }) {
  return (
    <span aria-hidden className={cx('inline-flex shrink-0 items-center justify-center', className)} style={{ width: tamanho, height: tamanho }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/marca/rc-escuro.svg" alt="" className="h-full w-full dark:hidden" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/marca/rc.svg" alt="" className="hidden h-full w-full dark:block" />
    </span>
  )
}

/** Marca d'água da logo no fundo de áreas grandes (o Raul quer ser lembrado em toda tela). */
export function MarcaDagua({ className }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/marca/rc-branco.svg" alt="" aria-hidden className={cx('pointer-events-none absolute select-none opacity-[0.05]', className)} />
  )
}

export function Marca() {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <Selo />
      <span className="block truncate font-title text-[15.5px] leading-tight tracking-[-0.01em] text-ink">
        <span className="font-semibold">Raul</span> Consórcio
      </span>
    </span>
  )
}
