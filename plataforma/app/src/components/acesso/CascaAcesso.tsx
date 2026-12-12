import type { ReactNode } from 'react'
import { Marca } from '@/components/layout/Marca'
import { FundoAcesso } from './FundoAcesso'

/**
 * Casca das telas de acesso (login e convite) do RC Connect: tudo centralizado, como o Raul gosta.
 * Logo completa em cima, título curto e o cartão de vidro. Sempre escuro, mesmo para quem escolheu o claro.
 */
export function CascaAcesso({ titulo, subtitulo, children, rodape }: { titulo: ReactNode; subtitulo: ReactNode; children: ReactNode; rodape?: ReactNode }) {
  return (
    <div className="dark relative min-h-dvh w-full overflow-x-hidden bg-[#09090a] text-ink">
      <FundoAcesso />
      <div className="relative mx-auto flex min-h-dvh w-full max-w-[440px] flex-col items-center justify-center px-5 py-10 text-center">
        <Marca completa className="entra-pagina" />
        <h1 className="mt-9 font-title text-[22px] leading-tight font-semibold tracking-[-0.02em] sm:text-[24px]">{titulo}</h1>
        <p className="mt-2 max-w-[40ch] text-[14px] leading-relaxed text-dim">{subtitulo}</p>
        <div className="vidro entra-pop mt-7 w-full rounded-[22px] p-6 text-left sm:p-8">{children}</div>
        {rodape}
      </div>
    </div>
  )
}

export const campoAcesso =
  'h-11 w-full rounded-[12px] border border-line bg-white/[0.04] px-3.5 text-[14.5px] text-ink outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-faint hover:border-faint/60 focus:border-brand focus:shadow-[0_0_0_3px_rgb(221_176_69/0.16)]'

export const botaoAcesso =
  'clicavel ouro flex h-[46px] w-full items-center justify-center gap-2 rounded-[12px] text-[15px] font-semibold disabled:opacity-60'
