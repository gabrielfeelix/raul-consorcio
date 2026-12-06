'use client'

import { useEffect } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { Sidebar } from '@/components/layout/Sidebar'
import { Header, BarraCelular } from '@/components/layout/Header'
import { Tour } from '@/components/Tour'
import { useLoja, useUsuarioAtual } from '@/lib/loja'
import { acessoDe } from '@/lib/regras'
import { PERMISSOES_PADRAO } from '@/lib/exemplo'
import type { Tela } from '@/lib/tipos'

const TELA_DA_ROTA: Record<string, Tela> = { inicio: 'inicio', indicacoes: 'indicacoes', parceiros: 'parceiros', pagamentos: 'pagamentos', relatorios: 'relatorios', campanhas: 'campanhas', premios: 'premios', admin: 'admin' }
import { AcoesGlobais } from '@/components/acoes/Acoes'
import { TempoReal } from '@/components/layout/TempoReal'

export default function PainelLayout({ children }: { children: React.ReactNode }) {
  const { pronto, sessao, dados } = useLoja()
  const router = useRouter()
  const caminho = usePathname()
  const usuario = useUsuarioAtual()
  const tela = TELA_DA_ROTA[caminho.split('/')[1]]
  const semAcesso = sessao?.papel === 'raul' && !!tela && tela !== 'inicio' && acessoDe(dados.permissoes ?? PERMISSOES_PADRAO, usuario.funcao, tela) === 'nenhum'

  useEffect(() => {
    if (pronto && !sessao) router.replace('/login')
  }, [pronto, sessao, router])

  if (!pronto || !sessao) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-canvas">
        <span className="esqueleto h-10 w-10 rounded-[12px]" />
      </div>
    )
  }

  return (
    <div className="flex min-h-dvh bg-canvas md:h-dvh md:overflow-hidden">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col md:min-h-0">
        <div className="hidden px-5 pt-3 md:block lg:px-6">
          <Header />
        </div>
        <BarraCelular />
        <main className="rolagem-fina min-w-0 flex-1 px-3 pt-[76px] pb-[96px] text-ink md:overflow-y-auto md:px-5 md:pt-2 md:pb-8 lg:px-6">
          <div className="entra-pagina mx-auto w-full max-w-[1400px] [&_.grid>*]:min-w-0">
            {semAcesso ? <p className="py-24 text-center text-[14px] text-dim">Sua função não tem acesso a esta tela. Fale com o administrador se precisar.</p> : children}
          </div>
        </main>
      </div>
      <AcoesGlobais />
      <TempoReal />
      {sessao.papel === 'parceiro' && <Tour />}
    </div>
  )
}
