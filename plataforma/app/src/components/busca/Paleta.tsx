'use client'

/**
 * Busca (Ctrl/Cmd + K): indicações e parceiros, recentes e atalhos para as ações mais comuns. Toda pelo teclado.
 * No desktop é o campo do topo com dropdown; no celular, a lupa abre a busca em tela cheia.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { BarChart3, Clock, Compass, CornerDownLeft, Gift, ListChecks, PauseCircle, Plus, Search, UserPlus, Wallet, X } from 'lucide-react'
import { Avatar, cx, Medalha, Portal } from '@/components/ds'
import { EtapaParceiro, EtapaPilula } from '@/components/indicacoes/Etapa'
import { useAcesso, useLoja } from '@/lib/loja'
import { formatarTelefone, nivelDoParceiro } from '@/lib/regras'

const CHAVE_RECENTES = 'rc-recentes'

type Recente = { tipo: 'indicacao' | 'parceiro'; id: string }

function lerRecentes(): Recente[] {
  try {
    const v = JSON.parse(localStorage.getItem(CHAVE_RECENTES) ?? '[]')
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}
function guardarRecente(r: Recente) {
  try {
    const lista = [r, ...lerRecentes().filter((x) => !(x.tipo === r.tipo && x.id === r.id))].slice(0, 6)
    localStorage.setItem(CHAVE_RECENTES, JSON.stringify(lista))
  } catch {}
}

function normal(t: string) {
  return t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

export function abrirAcao(tipo: 'nova-indicacao' | 'novo-parceiro') {
  window.dispatchEvent(new CustomEvent('rc-acao', { detail: { tipo } }))
}

export function abrirPaleta() {
  window.dispatchEvent(new Event('rc-paleta'))
}

interface Item {
  chave: string
  grupo: string
  icone: ReactNode
  titulo: ReactNode
  detalhe?: ReactNode
  fim?: ReactNode
  executar: () => void
}

function IconeAcao({ children }: { children: ReactNode }) {
  return <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-sunken text-soft [&_svg]:size-4">{children}</span>
}

/** Monta os resultados da busca (ações, recentes, indicações e parceiros) para o texto digitado. */
function useBusca(q: string, aberta: boolean, fechar: () => void) {
  const { dados, sessao } = useLoja()
  const router = useRouter()
  const [recentes, setRecentes] = useState<Recente[]>([])
  const ehRaul = sessao?.papel === 'raul'
  const podeIndicar = useAcesso('indicacoes') === 'editar'
  const podeCadastrar = useAcesso('parceiros') === 'editar'
  useEffect(() => {
    if (aberta) setRecentes(lerRecentes())
  }, [aberta])
  const ir = (href: string, r?: Recente) => {
    if (r) guardarRecente(r)
    fechar()
    router.push(href)
  }

  const itens = useMemo<Item[]>(() => {
    if (!sessao) return []
    const t = normal(q.trim())
    const minhas = ehRaul ? dados.indicacoes : dados.indicacoes.filter((i) => i.parceiroId === sessao.parceiroId)

    const acoes: Item[] = (
      ehRaul
        ? [
            ...(podeIndicar ? [{ chave: 'a-nova', icone: <Plus />, titulo: 'Nova indicação', detalhe: 'Cadastrar em nome de um parceiro', executar: () => (fechar(), abrirAcao('nova-indicacao')) }] : []),
            ...(podeCadastrar ? [{ chave: 'a-parceiro', icone: <UserPlus />, titulo: 'Novo parceiro', detalhe: 'Criar acesso e enviar convite', executar: () => (fechar(), abrirAcao('novo-parceiro')) }] : []),
            { chave: 'a-pagar', icone: <Wallet />, titulo: 'Ver bonificações a pagar', detalhe: 'Pagamentos', executar: () => ir('/pagamentos') },
            { chave: 'a-parados', icone: <PauseCircle />, titulo: 'Leads parados', detalhe: 'Indicações sem movimento', executar: () => ir('/indicacoes?filtro=parados') },
            { chave: 'a-relatorios', icone: <BarChart3 />, titulo: 'Relatórios', detalhe: 'Por parceiro, interesse e perfil', executar: () => ir('/relatorios') },
            { chave: 'a-niveis', icone: <Gift />, titulo: 'Níveis e prêmios', detalhe: 'Bonificações, prazos e prêmios', executar: () => ir('/premios') },
          ]
        : [
            { chave: 'a-indicar', icone: <Plus />, titulo: 'Indicar alguém', detalhe: 'Leva cerca de 1 minuto', executar: () => (fechar(), abrirAcao('nova-indicacao')) },
            { chave: 'a-minhas', icone: <ListChecks />, titulo: 'Minhas indicações', detalhe: 'Acompanhe cada etapa', executar: () => ir('/indicacoes') },
            { chave: 'a-niveis', icone: <Gift />, titulo: 'Níveis e prêmios', detalhe: 'Quanto falta para o próximo nível', executar: () => ir('/premios') },
            {
              chave: 'a-onboarding',
              icone: <Compass />,
              titulo: 'Rever o onboarding',
              detalhe: 'Apresentação guiada da plataforma',
              executar: () => {
                fechar()
                window.dispatchEvent(new Event('rc-tour'))
              },
            },
          ]
    )
      .filter((a) => !t || normal(`${a.titulo} ${a.detalhe}`).includes(t))
      .map((a) => ({ ...a, grupo: 'Ações rápidas', icone: <IconeAcao>{a.icone}</IconeAcao> }))

    const itemIndicacao = (i: (typeof minhas)[number], grupo: string): Item => {
      const p = dados.parceiros.find((x) => x.id === i.parceiroId)
      return {
        chave: `i-${i.id}-${grupo}`,
        grupo,
        icone: <Avatar nome={i.nome} tamanho={32} />,
        titulo: i.nome,
        detalhe: (
          <>
            <span className="font-mono">{formatarTelefone(i.telefone)}</span>
            {ehRaul && <span> · {p ? `de ${p.nome.split(' ')[0]}` : 'pelo site'}</span>}
          </>
        ),
        fim: ehRaul ? <EtapaPilula etapa={i.etapa} /> : <EtapaParceiro etapa={i.etapa} />,
        executar: () => ir(`/indicacoes/${i.id}`, { tipo: 'indicacao', id: i.id }),
      }
    }
    const itemParceiro = (p: (typeof dados.parceiros)[number], grupo: string): Item => ({
      chave: `p-${p.id}-${grupo}`,
      grupo,
      icone: <Avatar nome={p.nome} tamanho={32} />,
      titulo: p.nome,
      detalhe: (
        <>
          <span className="font-mono">{formatarTelefone(p.telefone)}</span> · {p.cidade}
        </>
      ),
      fim: <Medalha nivel={nivelDoParceiro(dados, p.id).atual} />,
      executar: () => ir(`/parceiros/${p.id}`, { tipo: 'parceiro', id: p.id }),
    })

    if (!t) {
      const rec: Item[] = []
      for (const r of recentes) {
        if (r.tipo === 'indicacao') {
          const i = minhas.find((x) => x.id === r.id)
          if (i) rec.push({ ...itemIndicacao(i, 'Recentes'), icone: <IconeAcao><Clock /></IconeAcao> })
        } else if (ehRaul) {
          const p = dados.parceiros.find((x) => x.id === r.id)
          if (p) rec.push({ ...itemParceiro(p, 'Recentes'), icone: <IconeAcao><Clock /></IconeAcao> })
        }
      }
      return [...acoes, ...rec]
    }

    const digitos = q.replace(/\D/g, '')
    const ind = minhas
      .filter((i) => normal(`${i.nome} ${i.quemE}`).includes(t) || (digitos.length >= 3 && i.telefone.includes(digitos)))
      .slice(0, 6)
      .map((i) => itemIndicacao(i, 'Indicações'))
    const par = ehRaul
      ? dados.parceiros
          .filter((p) => normal(`${p.nome} ${p.cidade} ${p.email}`).includes(t) || (digitos.length >= 3 && p.telefone.includes(digitos)))
          .slice(0, 4)
          .map((p) => itemParceiro(p, 'Parceiros'))
      : []
    return [...ind, ...par, ...acoes]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, dados, sessao, recentes, ehRaul, podeIndicar, podeCadastrar])

  return { itens, ehRaul }
}

/** Lista de resultados, igual no dropdown do topo e na busca do celular. */
function ListaResultados({ itens, ativo, setAtivo, q, lista }: { itens: Item[]; ativo: number; setAtivo: (i: number) => void; q: string; lista: React.RefObject<HTMLDivElement | null> }) {
  let grupoAnterior = ''
  return (
    <div ref={lista} id="paleta-lista" role="listbox" className="rolagem-fina min-h-0 flex-1 overflow-y-auto p-2">
      {itens.length === 0 && (
        <div className="px-4 py-8 text-center">
          <p className="text-[14px] font-medium text-ink">Nenhum resultado para “{q.trim()}”</p>
          <p className="mt-1 text-[13px] text-dim">Tente pelo nome, pelo telefone com DDD ou pelo que a pessoa procura.</p>
        </div>
      )}
      {itens.map((it, i) => {
        const cab = it.grupo !== grupoAnterior ? it.grupo : null
        grupoAnterior = it.grupo
        return (
          <div key={it.chave}>
            {cab && <p className={cx('px-2.5 pb-1.5 text-[11.5px] font-medium text-faint', i > 0 ? 'pt-3' : 'pt-1')}>{cab}</p>}
            <button
              id={`paleta-${i}`}
              role="option"
              aria-selected={i === ativo}
              data-i={i}
              onMouseDown={(e) => e.preventDefault()}
              onMouseMove={() => i !== ativo && setAtivo(i)}
              onClick={it.executar}
              className={cx('flex w-full items-center gap-3 rounded-[10px] px-2.5 py-2 text-left transition-colors duration-100', i === ativo ? 'bg-sunken' : '')}
            >
              {it.icone}
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-medium text-ink">{it.titulo}</span>
                {it.detalhe && <span className="block truncate text-[12.5px] text-dim">{it.detalhe}</span>}
              </span>
              {it.fim && <span className="hidden shrink-0 sm:block">{it.fim}</span>}
              <CornerDownLeft className={cx('h-4 w-4 shrink-0 text-faint transition-opacity', i === ativo ? 'opacity-100' : 'opacity-0')} />
            </button>
          </div>
        )
      })}
    </div>
  )
}

/** Setas, Enter e Esc no campo de busca. */
function useTeclas(itens: Item[], fechar: () => void) {
  const [ativo, setAtivo] = useState(0)
  const lista = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (ativo >= itens.length) setAtivo(Math.max(0, itens.length - 1))
  }, [itens.length, ativo])
  useEffect(() => {
    lista.current?.querySelector(`[data-i="${ativo}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [ativo])
  function teclas(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setAtivo((a) => (itens.length ? (a + 1) % itens.length : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setAtivo((a) => (itens.length ? (a - 1 + itens.length) % itens.length : 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      itens[ativo]?.executar()
    } else if (e.key === 'Escape') {
      fechar()
    }
  }
  return { ativo, setAtivo, lista, teclas }
}

/** Celular: a lupa do topo abre a busca em tela cheia (no desktop a busca é o campo do topo, sem modal). */
export function Paleta() {
  const { sessao } = useLoja()
  const [aberta, setAberta] = useState(false)
  const [q, setQ] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const fechar = () => setAberta(false)
  const { itens, ehRaul } = useBusca(q, aberta, fechar)
  const { ativo, setAtivo, lista, teclas } = useTeclas(itens, fechar)

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        // desktop: foca o campo do topo; celular: abre a busca em tela cheia
        const campo = document.getElementById('busca-topo') as HTMLInputElement | null
        if (campo && campo.offsetParent) campo.focus()
        else setAberta((a) => !a)
      }
    }
    const abrir = () => setAberta(true)
    window.addEventListener('keydown', k)
    window.addEventListener('rc-paleta', abrir)
    return () => {
      window.removeEventListener('keydown', k)
      window.removeEventListener('rc-paleta', abrir)
    }
  }, [])

  useEffect(() => {
    if (!aberta) return
    setQ('')
    setAtivo(0)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const t = setTimeout(() => input.current?.focus(), 30)
    return () => {
      clearTimeout(t)
      document.body.style.overflow = overflow
    }
  }, [aberta, setAtivo])

  if (!aberta || !sessao) return null
  return (
    <Portal>
      <div role="dialog" aria-modal aria-label="Buscar" onKeyDown={teclas} className="entra-fundo fixed inset-0 z-[70] flex flex-col bg-canvas/90 backdrop-blur-xl">
        <div className="flex items-center gap-2 px-3 pt-3">
          <div className="vidro flex h-12 flex-1 items-center gap-2.5 rounded-full px-4">
            <Search className="h-[18px] w-[18px] shrink-0 text-brand" />
            <input
              ref={input}
              value={q}
              onChange={(e) => {
                setQ(e.target.value)
                setAtivo(0)
              }}
              role="combobox"
              aria-expanded
              aria-controls="paleta-lista"
              placeholder={ehRaul ? 'Buscar indicação ou parceiro' : 'Buscar nas minhas indicações'}
              className="h-full min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-faint"
            />
          </div>
          <button onClick={fechar} className="clicavel h-12 rounded-full px-3 text-[14px] font-semibold text-soft">
            Cancelar
          </button>
        </div>
        <ListaResultados itens={itens} ativo={ativo} setAtivo={setAtivo} q={q} lista={lista} />
      </div>
    </Portal>
  )
}

/**
 * Busca do topo (desktop): um campo de vidro de verdade. Ao focar, abre um dropdown logo embaixo com ações e
 * recentes; ao digitar, os resultados aparecem ali mesmo. Sem modal (pedido do Gabriel, 12/12).
 */
export function GatilhoBusca() {
  const [q, setQ] = useState('')
  const [aberta, setAberta] = useState(false)
  const [mac, setMac] = useState(false)
  const caixa = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => setMac(/Mac|iPhone|iPad/.test(navigator.platform)), [])
  const fechar = () => {
    setAberta(false)
    setQ('')
    input.current?.blur()
  }
  const { itens, ehRaul } = useBusca(q, aberta, fechar)
  const { ativo, setAtivo, lista, teclas } = useTeclas(itens, fechar)

  useEffect(() => {
    if (!aberta) return
    const fora = (e: MouseEvent) => !caixa.current?.contains(e.target as Node) && setAberta(false)
    document.addEventListener('mousedown', fora)
    return () => document.removeEventListener('mousedown', fora)
  }, [aberta])

  return (
    <div ref={caixa} className="relative w-full max-w-[460px]">
      <label
        className={cx(
          'vidro group flex h-11 w-full cursor-text items-center gap-2.5 rounded-full pr-2 pl-4 text-[14px] transition-shadow',
          aberta && 'shadow-[var(--vidro-borda),0_0_0_1px_rgb(221_176_69/0.45),var(--vidro-sombra)]',
        )}
      >
        <Search className="h-[17px] w-[17px] shrink-0 text-brand" />
        <input
          ref={input}
          id="busca-topo"
          value={q}
          onChange={(e) => {
            setQ(e.target.value)
            setAtivo(0)
            setAberta(true)
          }}
          onFocus={() => setAberta(true)}
          onKeyDown={teclas}
          role="combobox"
          aria-expanded={aberta}
          aria-controls="paleta-lista"
          aria-activedescendant={aberta && itens[ativo] ? `paleta-${ativo}` : undefined}
          placeholder={ehRaul ? 'Buscar indicação, parceiro ou telefone' : 'Buscar nas minhas indicações'}
          className="h-full min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-dim"
        />
        {q ? (
          <button type="button" onClick={() => (setQ(''), input.current?.focus())} aria-label="Limpar" className="clicavel flex h-7 w-7 items-center justify-center rounded-full text-dim hover:bg-sunken hover:text-ink">
            <X className="h-4 w-4" />
          </button>
        ) : (
          <kbd className="rounded-full bg-sunken px-2.5 py-1 font-mono text-[11px] text-dim">{mac ? '⌘ K' : 'Ctrl K'}</kbd>
        )}
      </label>

      {aberta && (
        <div className="entra-menu absolute inset-x-0 top-[calc(100%+8px)] z-50 flex max-h-[min(460px,70dvh)] flex-col overflow-hidden rounded-[18px] bg-panel/95 shadow-pop ring-1 ring-line backdrop-blur-xl" style={{ transformOrigin: 'top center' }}>
          <ListaResultados itens={itens} ativo={ativo} setAtivo={setAtivo} q={q} lista={lista} />
        </div>
      )}
    </div>
  )
}
