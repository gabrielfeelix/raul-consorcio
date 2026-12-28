'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter, usePathname } from 'next/navigation'
import { Bell, LogOut, Moon, Search, Sun, Compass } from 'lucide-react'
import { abrirAcao, abrirPaleta, GatilhoBusca, Paleta } from '@/components/busca/Paleta'
import { Avatar, cx, Medalha } from '@/components/ds'
import { useLoja, useParceiroAtual, useUsuarioAtual } from '@/lib/loja'
import { ehParceiroCliente, haQuanto, linkWhatsApp, nivelDoParceiro, primeiroNome } from '@/lib/regras'
import { BOTAO_WHATS, IconeWhatsApp } from '@/components/ds/WhatsApp'
import { NAV, itemAtivo } from './navegacao'
import { Marca } from './Marca'

function useFora(ref: React.RefObject<HTMLElement | null>, fn: () => void) {
  useEffect(() => {
    const h = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && fn()
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [ref, fn])
}

function Notificacoes() {
  const { dados, sessao, marcarNotificacoesLidas } = useLoja()
  const [aberta, setAberta] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useFora(ref, () => aberta && abrir())

  const [permissao, setPermissao] = useState<string>('granted')
  useEffect(() => {
    if (typeof Notification !== 'undefined') setPermissao(Notification.permission)
  }, [aberta])

  const itens = dados.notificacoes.slice(0, 20)
  const novas = dados.notificacoes.filter((n) => !n.lida).length

  function abrir() {
    // marca ao fechar, para a pessoa ver quais são as novas
    if (aberta && novas) void marcarNotificacoesLidas()
    setAberta(!aberta)
  }

  return (
    <div ref={ref} className="relative" data-tour="notificacoes">
      <button onClick={abrir} aria-label="Atualizações" aria-expanded={aberta} className="clicavel relative flex h-10 w-10 items-center justify-center rounded-[9px] text-ink hover:bg-ink/[0.07]">
        <Bell className="h-[19px] w-[19px]" strokeWidth={1.8} />
        {novas > 0 && <span className="absolute top-[9px] right-[9px] h-[7px] w-[7px] rounded-full bg-brand ring-2 ring-canvas" />}
      </button>
      {aberta && (
        <div className="entra-menu absolute top-[calc(100%+6px)] right-0 z-40 w-[380px] overflow-hidden rounded-[12px] border border-line bg-panel shadow-pop max-sm:fixed max-sm:inset-x-3 max-sm:top-[64px] max-sm:w-auto">
          <div className="flex items-baseline justify-between gap-3 border-b border-line-soft px-4 pt-3.5 pb-3">
            <p className="font-title text-[15px] font-semibold text-ink">{sessao?.papel === 'raul' ? 'Avisos' : 'Novidades'}</p>
            {novas > 0 && <span className="shrink-0 text-[12px] font-medium text-dim">{novas} {novas === 1 ? 'nova' : 'novas'}</span>}
          </div>
          <div className="rolagem-fina max-h-[min(420px,60dvh)] overflow-y-auto p-1.5">
            {itens.length === 0 && (
              <div className="px-4 py-8 text-center">
                <p className="text-[13.5px] font-medium text-ink">Nenhuma atualização</p>
                <p className="mt-1 text-[12.5px] text-dim">{sessao?.papel === 'raul' ? 'Novas indicações aparecem aqui.' : 'Cada passo das suas indicações aparece aqui.'}</p>
              </div>
            )}
            {itens.map((n) => (
              <Link key={n.id} href={n.href} onClick={abrir} className="clicavel flex items-start gap-3 rounded-[9px] px-2.5 py-2.5 hover:bg-sunken">
                <span className="min-w-0 flex-1">
                  <span className="block text-[13.5px] leading-snug font-semibold text-ink">{n.titulo}</span>
                  {n.corpo && <span className="block text-[13px] leading-snug text-soft">{n.corpo}</span>}
                  <span className="mt-0.5 block text-[12px] text-faint">{haQuanto(n.em)}</span>
                </span>
                <span className={cx('mt-2 h-[7px] w-[7px] shrink-0 rounded-full', n.lida ? 'bg-transparent' : 'bg-brand')} aria-label={n.lida ? undefined : 'Nova'} />
              </Link>
            ))}
          </div>
          {permissao === 'default' && (
            <div className="flex items-center gap-3 border-t border-line-soft px-4 py-3">
              <p className="flex-1 text-[12.5px] leading-snug text-dim">{sessao?.papel === 'raul' ? 'Receba um aviso do navegador quando chegar indicação.' : 'Receba um aviso do navegador quando sair campanha nova.'}</p>
              <button
                onClick={() => Notification.requestPermission().then(setPermissao)}
                className="clicavel h-8 shrink-0 rounded-[10px] bg-sunken px-3 text-[12.5px] font-semibold text-ink hover:bg-sunken-2"
              >
                Ativar avisos
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export function alternarTema() {
  const escuro = document.documentElement.classList.toggle('dark')
  try {
    localStorage.setItem('rc-connect-tema', escuro ? 'dark' : 'light')
  } catch {}
}

function MenuUsuario() {
  const { sessao, sair, dados } = useLoja()
  const parceiro = useParceiroAtual()
  const usuario = useUsuarioAtual()
  const router = useRouter()
  const [aberto, setAberto] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useFora(ref, () => setAberto(false))
  const nome = sessao?.papel === 'raul' ? (usuario.nome) : parceiro?.nome ?? ''
  const nivel = parceiro ? nivelDoParceiro(dados, parceiro.id).atual : undefined

  const item = 'clicavel flex w-full items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-left text-[13.5px] font-medium text-soft hover:bg-sunken hover:text-ink [&_svg]:size-4 [&_svg]:text-dim'

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setAberto(!aberto)} className="clicavel flex items-center gap-2 rounded-[9px] py-1 pr-2 pl-1 hover:bg-ink/[0.07]">
        <Avatar nome={nome} foto={parceiro?.foto} tamanho={32} />
        <span className="hidden text-left lg:block">
          <span className="block text-[13px] leading-tight font-semibold text-ink">{primeiroNome(nome)}</span>
          <span className="block text-[11.5px] leading-tight text-dim">{sessao?.papel === 'raul' ? ({ admin: 'Administrador', equipe: 'Equipe', financeiro: 'Financeiro' } as const)[usuario.funcao] : nivel?.nome}</span>
        </span>
      </button>
      {aberto && (
        <div className="entra-menu absolute top-[calc(100%+6px)] right-0 z-40 w-[264px] rounded-[12px] border border-line bg-panel p-1.5 shadow-pop">
          <div className="flex items-center gap-3 px-2.5 pt-2 pb-3">
            <Avatar nome={nome} foto={parceiro?.foto} tamanho={38} />
            <div className="min-w-0">
              <p className="truncate text-[14px] font-semibold text-ink">{nome}</p>
              {nivel ? <Medalha nivel={nivel} /> : <p className="text-[12px] text-dim">Raul Consórcio</p>}
            </div>
          </div>
          <div className="h-px bg-line-soft" />
          <div className="pt-1.5">
            {sessao?.papel === 'parceiro' && (
              <button
                className={item}
                onClick={() => {
                  setAberto(false)
                  window.dispatchEvent(new Event('rc-tour'))
                }}
              >
                <Compass /> Rever o onboarding
              </button>
            )}
            <button className={item} onClick={alternarTema}>
              <Moon className="dark:hidden" />
              <Sun className="hidden dark:block" />
              <span className="dark:hidden">Tema escuro</span>
              <span className="hidden dark:inline">Tema claro</span>
            </button>
            <button
              className={item}
              onClick={() => {
                void sair().then(() => router.push('/login'))
              }}
            >
              <LogOut /> Sair
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function FalarComRaul() {
  const { sessao, dados } = useLoja()
  const parceiro = useParceiroAtual()
  if (sessao?.papel !== 'parceiro') return null
  return (
    <a href={linkWhatsApp(dados.configuracoes.whatsapp, `Oi, Raul! Aqui é ${parceiro ? primeiroNome(parceiro.nome) : ''}, do programa de parceiros.`)} target="_blank" rel="noreferrer" className={cx(BOTAO_WHATS, 'mr-2 h-9')}>
      <IconeWhatsApp className="h-4 w-4" /> Falar com o Raul
    </a>
  )
}

export function Header() {
  return (
    <header className="relative z-30 hidden h-16 shrink-0 items-center gap-3 md:flex">
      <GatilhoBusca />
      <Paleta />
      <div className="ml-auto flex items-center gap-1">
        <FalarComRaul />
        <Notificacoes />
        <div className="ml-1.5">
          <MenuUsuario />
        </div>
      </div>
    </header>
  )
}

/** Celular: topo + barra de baixo. */
export function BarraCelular() {
  const { sessao } = useLoja()
  const parceiro = useParceiroAtual()
  const caminho = usePathname()
  const ativo = itemAtivo(caminho)
  if (!sessao) return null
  // itens só de cliente não aparecem para o parceiro indicador
  const itens = NAV[sessao.papel]
    .flatMap((g) => g.itens)
    .filter((it) => !it.soCliente || sessao.papel !== 'parceiro' || ehParceiroCliente(parceiro))
    .slice(0, 5)
  return (
    <>
      <div className="fixed inset-x-0 top-0 z-30 flex h-[60px] items-center gap-2 border-b border-line-soft bg-canvas/70 px-3 backdrop-blur-xl backdrop-saturate-150 md:hidden">
        <Marca />
        <div className="ml-auto flex items-center">
          <button onClick={abrirPaleta} aria-label="Buscar" className="clicavel flex h-10 w-10 items-center justify-center rounded-[9px] text-ink hover:bg-ink/[0.07]">
            <Search className="h-[19px] w-[19px]" strokeWidth={1.8} />
          </button>
          <Notificacoes />
          <MenuUsuario />
        </div>
      </div>
      <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-line-soft bg-canvas/75 px-1 pt-1.5 pb-[max(8px,env(safe-area-inset-bottom))] backdrop-blur-xl backdrop-saturate-150 md:hidden">
        {itens.map((it) => {
          const Icone = it.icone
          const aceso = ativo === it.chave
          const acao = (it as { acao?: string }).acao
          const rotulo = it.rotulo.replace('Minhas indicações', 'Indicações').replace('Níveis e prêmios', 'Prêmios').replace('Indicar alguém', 'Indicar')
          const miolo = (
            <>
              <span className={cx('flex h-7 w-11 items-center justify-center rounded-full transition-colors', aceso && 'ouro-suave')}>
                <Icone className="h-[18px] w-[18px]" strokeWidth={1.9} />
              </span>
              <span className="max-w-full truncate px-0.5">{rotulo}</span>
            </>
          )
          const classe = cx('flex flex-1 flex-col items-center gap-1 rounded-[9px] py-1 text-[10.5px] font-medium', aceso ? 'text-ink' : 'text-faint')
          return acao ? (
            <button key={it.chave} onClick={() => abrirAcao(acao as 'nova-indicacao')} className={classe}>
              {miolo}
            </button>
          ) : (
            <Link key={it.chave} href={it.href} aria-current={aceso ? 'page' : undefined} className={classe}>
              {miolo}
            </Link>
          )
        })}
      </nav>
    </>
  )
}
