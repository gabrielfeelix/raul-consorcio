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

/**
 * Logo RC Connect (referência do Raul: plataforma/referencias/rc-connect-logo.jpeg).
 * Símbolo RC oficial dourado + "CONNECT" em Cinzel 600, espaçado. No topo vai só RC + CONNECT (o "Programa de
 * parceiros" fica ilegível com 40px de altura); a versão completa, empilhada, fica no login.
 */
export function Marca({ completa, className }: { completa?: boolean; className?: string }) {
  if (completa)
    return (
      <span className={cx('flex flex-col items-center text-center', className)} aria-label="RC Connect, Programa de Parceiros">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/marca/simbolo-positivo.svg" alt="" className="h-[92px] w-auto" />
        <span className="mt-3 pl-[0.42em] font-[family-name:var(--font-cinzel)] text-[30px] leading-none font-semibold tracking-[0.42em] text-ink">CONNECT</span>
        <span className="mt-3 flex items-center gap-3 text-[10.5px] font-semibold tracking-[0.34em] text-brand uppercase">
          <span className="h-px w-8 bg-gradient-to-r from-transparent to-brand/70" />
          <span className="pl-[0.34em]">Programa de parceiros</span>
          <span className="h-px w-8 bg-gradient-to-l from-transparent to-brand/70" />
        </span>
      </span>
    )
  return (
    <span className={cx('flex min-w-0 items-center gap-2.5', className)} aria-label="RC Connect">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/marca/simbolo-positivo.svg" alt="" className="h-9 w-auto shrink-0" />
      <span className="font-[family-name:var(--font-cinzel)] text-[17px] leading-none font-semibold tracking-[0.3em] whitespace-nowrap text-ink">CONNECT</span>
    </span>
  )
}
