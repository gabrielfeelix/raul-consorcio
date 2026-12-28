'use client'

import { useState } from 'react'
import { Copy, Link2 } from 'lucide-react'
import { Botao, cx, Modal } from '@/components/ds'
import { useAvisar } from '@/components/ds/Avisos'
import { useLoja, useUsuarioAtual } from '@/lib/loja'
import type { Parceiro } from '@/lib/tipos'
import { data, linkWhatsApp, primeiroNome } from '@/lib/regras'
import { BOTAO_WHATS, IconeWhatsApp } from '@/components/ds/WhatsApp'

const linkConvite = (codigo: string) => `${window.location.origin}/convite/${codigo}`

/** Quem manda é quem está logado: o Raul ou alguém da equipe dele. */
function useApresentacao() {
  const u = useUsuarioAtual()
  return !u || u.funcao === 'admin' ? 'Aqui é o Raul.' : `Aqui é ${primeiroNome(u.nome)}, da equipe do Raul.`
}

const textoConvite = (p: Parceiro, codigo: string, quem: string) =>
  `Oi, ${primeiroNome(p.nome)}! ${quem} Você agora faz parte do RC Connect, o programa de parceiros do Raul: você indica quem conhece e recebe por cada contrato fechado. Crie sua senha por este link: ${linkConvite(codigo)}`

/** O link só existe logo depois de gerado (o banco guarda apenas o hash). Gerar outro invalida o anterior. */
export function ConviteAcoes({ p }: { p: Parceiro }) {
  const { gerarConvite } = useLoja()
  const avisar = useAvisar()
  const quem = useApresentacao()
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
          <Link2 /> {gerando ? 'Gerando…' : p.conviteEm ? 'Gerar link novo' : 'Gerar link de acesso'}
        </Botao>
        <p className="text-[12.5px] text-dim">{p.conviteEm ? `Já há um link gerado em ${data(p.conviteEm)}. O novo substitui o anterior.` : 'Gere na hora de enviar, depois da reunião.'}</p>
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
      <a href={linkWhatsApp(p.telefone, textoConvite(p, p.convite, quem))} target="_blank" rel="noreferrer" className={cx(BOTAO_WHATS, 'flex h-10')}>
        <IconeWhatsApp /> Enviar no WhatsApp
      </a>
      <p className="text-[12.5px] text-dim">Copie ou envie agora: por segurança, o link não aparece de novo depois que você sair desta página.</p>
    </div>
  )
}

/** Parceiro que já criou a senha: manda o endereço do app e o e-mail com que ele entra. */
function LinkDoApp({ p }: { p: Parceiro }) {
  const quem = useApresentacao()
  const avisar = useAvisar()
  const endereco = `${window.location.origin}/login`
  const texto = `Oi, ${primeiroNome(p.nome)}! ${quem} Para entrar no RC Connect, acesse ${endereco} com o seu e-mail ${p.email} e a senha que você criou.`
  return (
    <div className="flex flex-col gap-2">
      <p className="rounded-[9px] bg-sunken p-3.5 text-[13px] leading-relaxed text-soft">{texto}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <Botao
          variante="secundario"
          className="h-10"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(texto)
              avisar('Mensagem copiada')
            } catch {
              avisar('Não deu para copiar. Selecione o texto e copie.', { tipo: 'erro' })
            }
          }}
        >
          <Copy /> Copiar mensagem
        </Botao>
        <a href={linkWhatsApp(p.telefone, texto)} target="_blank" rel="noreferrer" className={cx(BOTAO_WHATS, 'h-10')}>
          <IconeWhatsApp /> Enviar no WhatsApp
        </a>
      </div>
    </div>
  )
}

/** Fica no topo da ficha: é por aqui que a equipe manda o link depois da reunião (pedido do Raul, 28/12/2026). */
export function BotaoEnviarAcesso({ p }: { p: Parceiro }) {
  const [aberto, setAberto] = useState(false)
  const pendente = p.status === 'convidado'
  return (
    <>
      <Botao variante={pendente ? 'marca' : 'secundario'} onClick={() => setAberto(true)}>
        <Link2 /> Enviar link de acesso
      </Botao>
      <Modal
        aberto={aberto}
        onFechar={() => setAberto(false)}
        titulo="Enviar link de acesso"
        subtitulo={pendente ? `${primeiroNome(p.nome)} cria a senha pelo link e já entra no onboarding.` : `${primeiroNome(p.nome)} já criou a senha. Este é o link para entrar.`}
        rodape={<Botao variante="secundario" onClick={() => setAberto(false)}>Fechar</Botao>}
      >
        {pendente ? <ConviteAcoes p={p} /> : <LinkDoApp p={p} />}
      </Modal>
    </>
  )
}
