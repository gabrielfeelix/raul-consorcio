'use client'

import { Gift } from 'lucide-react'
import { IconeWhatsApp } from '@/components/ds/WhatsApp'
import { linkWhatsApp, primeiroNome } from '@/lib/regras'
import { useLoja } from '@/lib/loja'
import type { Parceiro } from '@/lib/tipos'

/** Convite em destaque para o indicador virar cliente (pedido do Raul, 15/12/2026). Não mostra nenhuma campanha: só o que ele passa a ter. */
export function VireCliente({ parceiro }: { parceiro: Parceiro }) {
  const { dados, queroSerCliente } = useLoja()
  return (
    <section className="dark carta mt-4 flex flex-col items-center gap-6 rounded-[22px] px-6 py-7 text-center sm:px-9 lg:flex-row lg:text-left">
      <span className="ouro-suave flex h-16 w-16 shrink-0 items-center justify-center rounded-full">
        <Gift className="h-7 w-7" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="font-title text-[23px] leading-tight font-bold tracking-[-0.025em] sm:text-[27px]">Vire cliente e participe das campanhas</h2>
        <p className="mt-2 max-w-[60ch] text-[14.5px] text-soft max-lg:mx-auto">Quem tem consórcio com o Raul também concorre a prêmios. Seu nível, seu histórico e o que você tem a receber continuam com você.</p>
      </div>
      <a
        href={linkWhatsApp(dados.configuracoes.whatsapp, `Oi, Raul! Aqui é ${primeiroNome(parceiro.nome)}, do RC Connect. Quero virar cliente e participar das campanhas.`)}
        onClick={() => void queroSerCliente()}
        target="_blank"
        rel="noreferrer"
        className="ouro clicavel inline-flex h-12 shrink-0 items-center gap-2 rounded-full px-7 text-[15px] font-semibold"
      >
        <IconeWhatsApp className="h-[18px] w-[18px]" /> Quero ser cliente
      </a>
    </section>
  )
}
