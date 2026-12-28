'use client'

import { use, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { AlertCircle } from 'lucide-react'
import { cx, Marcador } from '@/components/ds'
import { CascaAcesso, botaoAcesso, campoAcesso } from '@/components/acesso/CascaAcesso'
import { TextoRegras } from '@/components/regras/Regras'
import { useLoja } from '@/lib/loja'
import { supabase } from '@/lib/supabase'

export default function Convite({ params }: { params: Promise<{ codigo: string }> }) {
  const { codigo } = use(params)
  const { entrar } = useLoja()
  const router = useRouter()
  const [senha, setSenha] = useState('')
  const [conf, setConf] = useState('')
  const [mostrar, setMostrar] = useState(false)
  const [aceite, setAceite] = useState(false)
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [parceiro, setParceiro] = useState<{ nome: string; email: string } | null | undefined>()
  const [regras, setRegras] = useState('')

  useEffect(() => {
    void supabase.rpc('ver_convite', { p_token: codigo }).maybeSingle<{ nome: string; email: string }>().then(({ data }) => setParceiro(data))
    void supabase.from('documentos').select('texto').eq('tipo', 'programa').order('versao', { ascending: false }).limit(1).maybeSingle().then(({ data }) => setRegras(data?.texto ?? ''))
  }, [codigo])

  if (parceiro === undefined) return <div className="min-h-dvh bg-[#09090a]" />

  if (!parceiro) {
    return (
      <CascaAcesso titulo="Convite não encontrado" subtitulo="O link pode ter expirado ou já ter sido usado.">
        <h2 className="font-title text-[22px] font-bold tracking-[-0.02em]">Link inválido</h2>
        <p className="mt-2 text-[14px] text-dim">Solicite ao Raul um novo convite. Se você já criou sua senha, entre pela tela de login.</p>
        <button type="button" onClick={() => router.push('/login')} className={cx(botaoAcesso, 'mt-6')}>
          Ir para o login
        </button>
      </CascaAcesso>
    )
  }

  async function criar(e: React.FormEvent) {
    e.preventDefault()
    if (senha.length < 8) return setErro('A senha precisa ter pelo menos 8 caracteres.')
    if (senha !== conf) return setErro('As senhas não conferem.')
    if (!aceite) return setErro('Para continuar, aceite as regras do programa.')
    setErro('')
    setEnviando(true)
    try {
      const r = await fetch('/api/convite', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ codigo, senha }) })
      const corpo = (await r.json()) as { email?: string; erro?: string }
      if (!r.ok || !corpo.email) return setErro(corpo.erro ?? 'Não deu para criar o acesso. Tente de novo.')
      const problema = await entrar(corpo.email, senha)
      router.push(problema ? '/login' : '/inicio')
    } catch {
      setErro('Sem conexão. Confira a internet e tente de novo.')
    } finally {
      setEnviando(false)
    }
  }

  const primeiro = parceiro.nome.split(' ')[0]

  return (
    <CascaAcesso
      titulo={
        <>
          {primeiro}, <span className="whitespace-nowrap">boas-vindas</span> ao programa de parceiros
        </>
      }
      subtitulo={
        'Indique pessoas e receba uma bonificação por contrato fechado. Quanto mais indicações virarem contrato, maior o seu nível e a sua bonificação.'
      }
    >
      <form onSubmit={criar} noValidate>
        <p className="text-[12.5px] font-medium text-dim">Convite de Raul Carvalho</p>
        <h2 className="mt-1 font-title text-[24px] font-bold tracking-[-0.02em]">Crie sua senha</h2>
        <p className="mt-1 mb-6 text-[14px] text-dim">
          Seu acesso: <span className="font-medium text-ink">{parceiro.email}</span>
        </p>

        <label htmlFor="senha" className="mb-1.5 block text-[13px] font-semibold text-soft">
          Senha
        </label>
        <div className="relative mb-4">
          <input id="senha" type={mostrar ? 'text' : 'password'} autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} placeholder="Pelo menos 8 caracteres" className={cx(campoAcesso, 'pr-20')} />
          <button type="button" onClick={() => setMostrar(!mostrar)} className="absolute top-1/2 right-1.5 h-8 -translate-y-1/2 rounded-lg px-2.5 text-[13px] font-semibold text-dim transition-colors hover:bg-sunken hover:text-ink">
            {mostrar ? 'Ocultar' : 'Mostrar'}
          </button>
        </div>

        <label htmlFor="conf" className="mb-1.5 block text-[13px] font-semibold text-soft">
          Confirme a senha
        </label>
        <input id="conf" type={mostrar ? 'text' : 'password'} autoComplete="new-password" value={conf} onChange={(e) => setConf(e.target.value)} className={campoAcesso} />

        <Marcador marcado={aceite} onChange={setAceite} className="mt-5 leading-snug">
          Li e aceito as regras do programa. Só indico pessoas que autorizaram o contato do Raul.
        </Marcador>
        {regras && (
          <details className="mt-3 rounded-[8px] bg-sunken px-3 py-2.5 text-[13px]">
            <summary className="cursor-pointer font-semibold text-soft">Ler as regras do programa</summary>
            <div className="rolagem-fina mt-3 max-h-64 overflow-y-auto">
              <TextoRegras texto={regras} />
            </div>
          </details>
        )}

        {erro && (
          <p role="alert" className="entra-pop mt-4 flex items-start gap-2 rounded-[8px] bg-danger-weak px-3 py-2 text-[13px] font-medium text-danger">
            <AlertCircle className="mt-px h-4 w-4 shrink-0" />
            {erro}
          </p>
        )}

        <button type="submit" disabled={enviando} className={cx(botaoAcesso, 'mt-6 disabled:opacity-60')}>
          {enviando ? 'Criando…' : 'Criar acesso'}
        </button>
      </form>
    </CascaAcesso>
  )
}
