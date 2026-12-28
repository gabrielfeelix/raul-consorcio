'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BookText, KeyRound, Layers, Megaphone, ShieldCheck, Users } from 'lucide-react'
import { cx, PageHeader } from '@/components/ds'
import { useAcesso } from '@/lib/loja'

const ABAS = [
  { href: '/admin/usuarios', rotulo: 'Usuários', Icone: Users },
  { href: '/admin/permissoes', rotulo: 'Permissões', Icone: ShieldCheck },
  { href: '/admin/campanhas', rotulo: 'Campanhas', Icone: Megaphone },
  { href: '/admin/niveis', rotulo: 'Níveis e bonificações', Icone: Layers },
  { href: '/admin/regras', rotulo: 'Regras', Icone: BookText },
  { href: '/admin/parceiros', rotulo: 'Acesso dos parceiros', Icone: KeyRound },
]

/** Administração: só para quem tem a permissão "Administração" (o admin sempre tem). */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const caminho = usePathname()
  const acesso = useAcesso('admin')
  if (acesso === 'nenhum') return <p className="py-16 text-center text-[14px] text-dim">Só o administrador acessa esta área.</p>
  return (
    <>
      <PageHeader title="Administração" subtitle="Quem entra na plataforma, o que cada um pode fazer e as regras do programa." />
      <nav aria-label="Áreas da administração" className="sem-barra mb-6 flex gap-1 overflow-x-auto rounded-[14px] bg-panel p-1.5 shadow-card">
        {ABAS.map(({ href, rotulo, Icone }) => {
          const ativa = caminho.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              aria-current={ativa ? 'page' : undefined}
              className={cx('clicavel flex h-10 shrink-0 items-center gap-2 rounded-[10px] px-4 text-[13.5px] font-semibold whitespace-nowrap', ativa ? 'bg-sunken-2 text-ink' : 'text-dim hover:bg-sunken hover:text-ink')}
            >
              <Icone className="h-4 w-4" /> {rotulo}
            </Link>
          )
        })}
      </nav>
      {children}
    </>
  )
}
