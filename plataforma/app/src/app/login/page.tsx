'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertCircle } from 'lucide-react'
import { cx } from '@/components/ds'
import { CascaAcesso, botaoAcesso, campoAcesso } from '@/components/acesso/CascaAcesso'
import { useLoja } from '@/lib/loja'
import { supabase } from '@/lib/supabase'

export default function Login() {
  const { entrar } = useLoja()
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [mostrar, setMostrar] = useState(false)
  const [erro, setErro] = useState('')
  const [recuperar, setRecuperar] = useState(false)
  const [enviado, setEnviado] = useState(false)
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim() || !senha) return setErro('Informe o e-mail e a senha.')
    setErro('')
    setEnviando(true)
    const problema = await entrar(email, senha)
    setEnviando(false)
    if (problema) return setErro(problema)
    router.push('/inicio')
  }

  async function mandarLink() {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setErro('Informe o seu e-mail.')
    setErro('')
    setEnviando(true)
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: `${window.location.origin}/nova-senha` })
    setEnviando(false)
    if (error) return setErro(error.status === 429 ? 'Muitas tentativas. Espere alguns minutos.' : 'Não deu para enviar o link agora. Fale com o Raul.')
    setEnviado(true)
  }

  return (
    <CascaAcesso
      titulo="Bem-vindo ao RC Connect"
      subtitulo="Indique quem você conhece, acompanhe cada etapa da negociação e saiba exatamente quando e quanto vai receber."
    >
      {recuperar ? (
        <div>
          <h2 className="font-title text-[24px] font-bold tracking-[-0.02em]">Recuperar senha</h2>
          <p className="mt-1 mb-6 text-[14px] text-dim">Enviaremos um link para criar uma nova senha no e-mail cadastrado.</p>
          <label htmlFor="email-rec" className="mb-1.5 block text-[13px] font-semibold text-soft">
            E-mail
          </label>
          <input id="email-rec" type="email" className={campoAcesso} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@email.com" autoComplete="email" />
          {erro && (
            <p role="alert" className="entra-pop mt-3 flex items-start gap-2 rounded-[8px] bg-danger-weak px-3 py-2 text-[13px] font-medium text-danger">
              <AlertCircle className="mt-px h-4 w-4 shrink-0" />
              {erro}
            </p>
          )}
          {enviado ? (
            <p role="status" className="mt-5 rounded-[8px] bg-sunken px-3 py-2.5 text-[13.5px] text-soft">Se este e-mail tiver cadastro, o link chega em alguns minutos. Confira também o spam.</p>
          ) : (
            <button type="button" disabled={enviando} className={cx(botaoAcesso, 'mt-5 disabled:opacity-60')} onClick={mandarLink}>
              {enviando ? 'Enviando…' : 'Enviar link'}
            </button>
          )}
          <button type="button" onClick={() => { setErro(''); setRecuperar(false) }} className="mt-4 w-full text-center text-[13px] font-medium text-dim hover:text-ink">
            Voltar para o login
          </button>
        </div>
      ) : (
        <form onSubmit={enviar} noValidate>
          <h2 className="font-title text-[24px] font-bold tracking-[-0.02em]">Entrar</h2>
          <p className="mt-1 mb-6 text-[14px] text-dim">Use o e-mail cadastrado no convite.</p>

          <label htmlFor="email" className="mb-1.5 block text-[13px] font-semibold text-soft">
            E-mail
          </label>
          <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@email.com" className={cx(campoAcesso, 'mb-4')} />

          <div className="mb-1.5 flex items-center justify-between">
            <label htmlFor="senha" className="block text-[13px] font-semibold text-soft">
              Senha
            </label>
            <button type="button" onClick={() => { setErro(''); setEnviado(false); setRecuperar(true) }} className="text-[13px] font-medium text-dim underline decoration-line underline-offset-[3px] transition-colors hover:text-ink hover:decoration-ink">
              Esqueci a senha
            </button>
          </div>
          <div className="relative">
            <input id="senha" type={mostrar ? 'text' : 'password'} autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} placeholder="Sua senha" className={cx(campoAcesso, 'pr-20')} />
            <button type="button" onClick={() => setMostrar(!mostrar)} className="absolute top-1/2 right-1.5 h-8 -translate-y-1/2 rounded-lg px-2.5 text-[13px] font-semibold text-dim transition-colors hover:bg-sunken hover:text-ink">
              {mostrar ? 'Ocultar' : 'Mostrar'}
            </button>
          </div>

          {erro && (
            <p role="alert" className="entra-pop mt-3 flex items-start gap-2 rounded-[8px] bg-danger-weak px-3 py-2 text-[13px] font-medium text-danger">
              <AlertCircle className="mt-px h-4 w-4 shrink-0" />
              {erro}
            </p>
          )}

          <button type="submit" disabled={enviando} className={cx(botaoAcesso, 'mt-5 disabled:opacity-60')}>
            {enviando ? 'Entrando…' : 'Entrar'}
          </button>

          <p className="mt-5 border-t border-line-soft pt-4 text-[12.5px] leading-snug text-dim">Ainda não tem acesso? O Raul envia o convite quando você se torna parceiro.</p>
        </form>
      )}
    </CascaAcesso>
  )
}
