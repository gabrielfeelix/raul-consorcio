import { BarChart3, Gift, Home, KanbanSquare, Megaphone, Plus, Settings2, Users, Wallet, ListChecks, type LucideIcon } from 'lucide-react'
import type { Papel, Tela } from '@/lib/tipos'

export interface ItemNav {
  chave: string
  rotulo: string
  href: string
  icone: LucideIcon
  tour?: string
  contagem?: 'novas' | 'aPagar' | 'sugestoes'
  /** Tela na matriz de permissões (lado do Raul): sem acesso, o item some do menu. */
  tela?: Tela
  /** Abre um modal em vez de navegar. */
  acao?: 'nova-indicacao'
  /** Só para parceiro cliente (quem já comprou). O indicador não vê. (Raul, 13/12/2026.) */
  soCliente?: boolean
}

export const NAV: Record<Papel, { nome?: string; itens: ItemNav[] }[]> = {
  raul: [
    {
      itens: [
        { chave: 'inicio', rotulo: 'Início', href: '/inicio', icone: Home, tela: 'inicio' },
        { chave: 'indicacoes', rotulo: 'Indicações', href: '/indicacoes', icone: KanbanSquare, contagem: 'novas', tela: 'indicacoes' },
        { chave: 'parceiros', rotulo: 'Parceiros', href: '/parceiros', icone: Users, tela: 'parceiros' },
      ],
    },
    {
      nome: 'Financeiro',
      itens: [
        { chave: 'pagamentos', rotulo: 'Pagamentos', href: '/pagamentos', icone: Wallet, contagem: 'aPagar', tela: 'pagamentos' },
        { chave: 'relatorios', rotulo: 'Relatórios', href: '/relatorios', icone: BarChart3, tela: 'relatorios' },
      ],
    },
    {
      nome: 'Programa',
      itens: [
        { chave: 'campanhas', rotulo: 'Campanhas', href: '/campanhas', icone: Megaphone, contagem: 'sugestoes', tela: 'campanhas' },
        { chave: 'premios', rotulo: 'Níveis e prêmios', href: '/premios', icone: Gift, tela: 'premios' },
      ],
    },
    {
      nome: 'Configurações',
      itens: [{ chave: 'admin', rotulo: 'Administração', href: '/admin/usuarios', icone: Settings2, tela: 'admin' }],
    },
  ],
  parceiro: [
    {
      itens: [
        { chave: 'inicio', rotulo: 'Início', href: '/inicio', icone: Home, tour: 'nav-inicio' },
        { chave: 'nova', rotulo: 'Indicar alguém', href: '/indicacoes/nova', icone: Plus, tour: 'nav-indicar', acao: 'nova-indicacao' },
        { chave: 'indicacoes', rotulo: 'Minhas indicações', href: '/indicacoes', icone: ListChecks, tour: 'nav-indicacoes' },
        { chave: 'campanhas', rotulo: 'Campanhas', href: '/campanhas', icone: Megaphone, tour: 'nav-campanhas', soCliente: true },
        { chave: 'premios', rotulo: 'Níveis e prêmios', href: '/premios', icone: Gift, tour: 'nav-premios' },
      ],
    },
  ],
}

export function itemAtivo(caminho: string) {
  if (caminho.startsWith('/indicacoes/nova')) return 'nova'
  const seg = caminho.split('/')[1]
  return seg || 'inicio'
}
