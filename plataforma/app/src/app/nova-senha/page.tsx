'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertCircle } from 'lucide-react'
import { cx } from '@/components/ds'
import { CascaAcesso, botaoAcesso, campoAcesso } from '@/components/acesso/CascaAcesso'
import { useAvisar } from '@/components/ds/Avisos'
import { supabase } from '@/lib/supabase'
import { mensagemDeErro } from '@/lib/loja'

/** Destino do link de "Esqueci a senha". O link já deixa a pessoa identificada. */
export default function NovaSenha() {
  const router = useRouter()
  const avisar = useAvisar()
  const [estado, setEstado] = useState<'lendo' | 'ok' | 'invalido'>('lendo')
  const [senha, setSenha] = useState('')
  const [conf, setConf] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setEstado(data.session ? 'ok' : 'invalido'))
  }, [])

  async function salvar(e: React.FormEvent) {
    e.preventDefault()
    if (senha.length < 8) return setErro('A senha precisa ter pelo menos 8 caracteres.')
    if (senha !== conf) return setErro('As senhas não conferem.')
    setEnviando(true)
    const { error } = await supabase.auth.updateUser({ password: senha })
    setEnviando(false)
    if (error) return setErro(error.code === 'same_password' ? 'Escolha uma senha diferente da atual.' : mensagemDeErro({ code: 'auth' }))
    avisar('Senha trocada')
    // recarrega a página inteira para abrir a plataforma já identificada
    window.location.assign('/inicio')
  }

  return (
    <CascaAcesso titulo="Crie uma nova senha" subtitulo="Depois é só entrar com o seu e-mail e a senha nova.">
      {estado === 'invalido' ? (
        <>
          <h2 className="font-title text-[22px] font-bold tracking-[-0.02em]">Link inválido ou vencido</h2>
          <p className="mt-2 text-[14px] text-dim">Peça um novo link em “Esqueci a senha”.</p>
          <button type="button" onClick={() => router.push('/login')} className={cx(botaoAcesso, 'mt-6')}>
            Ir para o login
          </button>
        </>
      ) : (
        <form onSubmit={salvar} noValidate>
          <h2 className="mb-6 font-title text-[24px] font-bold tracking-[-0.02em]">Nova senha</h2>
          <label htmlFor="senha" className="mb-1.5 block text-[13px] font-semibold text-soft">
            Senha
          </label>
          <input id="senha" type="password" autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} placeholder="Pelo menos 8 caracteres" className={cx(campoAcesso, 'mb-4')} />
          <label htmlFor="conf" className="mb-1.5 block text-[13px] font-semibold text-soft">
            Confirme a senha
          </label>
          <input id="conf" type="password" autoComplete="new-password" value={conf} onChange={(e) => setConf(e.target.value)} className={campoAcesso} />
          {erro && (
            <p role="alert" className="entra-pop mt-4 flex items-start gap-2 rounded-[8px] bg-danger-weak px-3 py-2 text-[13px] font-medium text-danger">
              <AlertCircle className="mt-px h-4 w-4 shrink-0" />
              {erro}
            </p>
          )}
          <button type="submit" disabled={estado !== 'ok' || enviando} className={cx(botaoAcesso, 'mt-6 disabled:opacity-60')}>
            {enviando ? 'Salvando…' : 'Salvar senha'}
          </button>
        </form>
      )}
    </CascaAcesso>
  )
}
