import { cx } from '@/components/ds'

/** Símbolo RC dourado (marca oficial do Raul Carvalho Consórcios). Funciona no tema claro e no escuro. */
export function Selo({ tamanho = 30, className }: { tamanho?: number; className?: string }) {
  return (
    <span aria-hidden className={cx('inline-flex shrink-0 items-center justify-center', className)} style={{ width: tamanho, height: tamanho }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/marca/simbolo-positivo.svg" alt="" className="h-full w-full" />
    </span>
  )
}

/** Marca d'água da logo no fundo de áreas grandes (o Raul quer ser lembrado em toda tela). */
export function MarcaDagua({ className }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/marca/marca-dagua-branco.svg" alt="" aria-hidden className={cx('pointer-events-none absolute select-none opacity-[0.05]', className)} />
  )
}

/** Logo horizontal: RC dourado + "Raul Carvalho Consórcios". Texto escuro no tema claro, branco no escuro. */
export function Marca() {
  return (
    <span className="flex min-w-0 items-center" aria-label="Raul Carvalho Consórcios">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/marca/horizontal-positivo.svg" alt="" className="h-8 w-auto dark:hidden" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/marca/horizontal-dourado-negativo.svg" alt="" className="hidden h-8 w-auto dark:block" />
    </span>
  )
}
