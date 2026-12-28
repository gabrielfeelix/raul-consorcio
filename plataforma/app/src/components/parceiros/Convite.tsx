'use client'

import { useState } from 'react'
import { Copy, Link2 } from 'lucide-react'
import { Botao, cx } from '@/components/ds'
import { useAvisar } from '@/components/ds/Avisos'
import { useLoja } from '@/lib/loja'
import type { Parceiro } from '@/lib/tipos'
import { linkWhatsApp } from '@/lib/regras'
import { BOTAO_WHATS, IconeWhatsApp } from '@/components/ds/WhatsApp'

const linkConvite = (codigo: string) => `${window.location.origin}/convite/${codigo}`

const textoConvite = (p: Parceiro, codigo: string) =>
  `Oi, ${p.nome.split(' ')[0]}! Aqui é o Raul. Você agora faz parte do RC Connect, meu programa de parceiros: você indica quem conhece e recebe por cada contrato fechado. Crie sua senha por este link: ${linkConvite(codigo)}`

/** O link só existe logo depois de gerado (o banco guarda apenas o hash). Gerar outro invalida o anterior. */
export function ConviteAcoes({ p }: { p: Parceiro }) {
  const { gerarConvite } = useLoja()
  const avisar = useAvisar()
  const [gerando, setGerando] = useState(false)
  if (!p.convite) {
    return (
      <div className="flex flex-col items-start gap-2">
        <Botao
          disabled={gerando}
          onClick={async () => {
            setGerando(true)
            await gerarConvite(p.id)
            setGerando(false)
          }}
        >
          <Link2 /> {gerando ? 'Gerando…' : 'Gerar link do convite'}
        </Botao>
        <p className="text-[12.5px] text-dim">Se já enviou um link antes, ele deixa de valer.</p>
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2 rounded-[9px] bg-sunken p-1.5 pl-3">
        <span className="min-w-0 flex-1 truncate font-mono text-[12.5px] text-soft">{linkConvite(p.convite)}</span>
        <Botao
          tamanho="sm"
          variante="secundario"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(linkConvite(p.convite!))
              avisar('Link copiado')
            } catch {
              avisar('Não deu para copiar. Selecione o link e copie.', { tipo: 'erro' })
            }
          }}
        >
          <Copy /> Copiar
        </Botao>
      </div>
      <a href={linkWhatsApp(p.telefone, textoConvite(p, p.convite))} target="_blank" rel="noreferrer" className={cx(BOTAO_WHATS, 'flex h-10')}>
        <IconeWhatsApp /> Enviar no WhatsApp
      </a>
      <p className="text-[12.5px] text-dim">Copie ou envie agora: por segurança, o link não aparece de novo depois que você sair desta página.</p>
    </div>
  )
}
