'use client'

/**
 * Blocos do design system (rodada 3). Todas as telas montam a partir daqui:
 * Secao (cabeçalho de grupo), Estatistica (rótulo + número), Lista/ItemLista, Tabela,
 * AlternarVisao (cartões × tabela, salvo no navegador), PontoStatus, ContagemData (folha de calendário),
 * PainelLateral e BarraProgresso (com a parte que falta hachurada).
 */
import Link from 'next/link'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { LayoutGrid, Rows3, X } from 'lucide-react'
import { cx } from './cx'
import { Portal } from './controles'

/* ---------------- Seção ---------------- */

/** Cabeçalho de um grupo de conteúdo. Fica fora dos cartões, colado no grupo (proximidade). */
export function Secao({ titulo, descricao, acao, children, className, centro }: { titulo: ReactNode; descricao?: ReactNode; acao?: ReactNode; children?: ReactNode; className?: string; centro?: boolean }) {
  return (
    <section className={cx('mt-8 first:mt-0', className)}>
      <header className={cx('mb-3 flex flex-wrap items-end gap-x-4 gap-y-1 px-1', centro && 'flex-col items-center text-center')}>
        <div className="min-w-0 flex-1">
          <h2 className="font-title text-[18px] leading-tight font-semibold tracking-[-0.015em] text-ink">{titulo}</h2>
          {descricao && <p className="mt-1 text-[13px] text-dim">{descricao}</p>}
        </div>
        {acao && <div className="flex shrink-0 items-center gap-2">{acao}</div>}
      </header>
      {children}
    </section>
  )
}

/* ---------------- Estatística ---------------- */

const TAM_VALOR = { sm: 'text-[22px]', md: 'text-[30px]', lg: 'text-[44px]', xl: 'text-[56px]' } as const

/** Rótulo pequeno em cinza acima, número grande embaixo. A variação vai num selo, não em texto solto. */
export function Estatistica({
  rotulo,
  valor,
  detalhe,
  variacao,
  icone,
  tamanho = 'md',
  alinhar = 'esq',
  tom,
  className,
}: {
  rotulo: ReactNode
  valor: ReactNode
  detalhe?: ReactNode
  variacao?: number
  icone?: ReactNode
  tamanho?: keyof typeof TAM_VALOR
  alinhar?: 'esq' | 'centro'
  tom?: 'ok' | 'apagado'
  className?: string
}) {
  const temVar = variacao !== undefined && isFinite(variacao)
  return (
    <div className={cx('flex min-w-0 flex-col', alinhar === 'centro' && 'items-center text-center', className)}>
      <span className="flex items-center gap-2 text-[13px] font-medium text-dim">
        {icone && <span className="flex h-7 w-7 items-center justify-center rounded-[10px] bg-sunken text-dim [&_svg]:size-[15px]">{icone}</span>}
        {rotulo}
      </span>
      <span className={cx('mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1', alinhar === 'centro' && 'justify-center')}>
        <span className={cx('font-title leading-none font-semibold tracking-[-0.03em] tabular-nums', TAM_VALOR[tamanho], tom === 'ok' && 'text-ok', tom === 'apagado' && 'text-soft')}>{valor}</span>
        {temVar && (
          <span
            title="Comparado ao período anterior, de mesmo tamanho"
            className={cx('inline-flex h-6 items-center rounded-full px-2 text-[12px] font-semibold tabular-nums', variacao! > 0 ? 'bg-ok-weak text-ok' : variacao! < 0 ? 'bg-danger-weak text-danger' : 'bg-sunken text-faint')}
          >
            {variacao! > 0 ? '+' : variacao! < 0 ? '−' : ''}
            {Math.abs(Math.round(variacao!))}%
          </span>
        )}
      </span>
      {detalhe && <span className="mt-2 text-[12.5px] leading-snug text-faint">{detalhe}</span>}
    </div>
  )
}

/* ---------------- Barra de progresso ---------------- */

/** Barra grossa: a parte feita em cor cheia, a que falta hachurada (referência Outcrowd). */
export function BarraProgresso({ valor, tom = 'ink', altura = 10, className }: { valor: number; tom?: 'ink' | 'ok' | 'marca'; altura?: number; className?: string }) {
  const pct = Math.max(0, Math.min(100, valor))
  return (
    <span className={cx('hachura block overflow-hidden rounded-full bg-sunken', className)} style={{ height: altura }} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <span className={cx('cresce-x-lento block h-full rounded-full', tom === 'ink' && 'bg-ink', tom === 'ok' && 'bg-ok', tom === 'marca' && 'bg-brand')} style={{ width: `${pct}%` }} />
    </span>
  )
}

/* ---------------- Ponto de status ---------------- */

export type TomStatus = 'ok' | 'aviso' | 'perigo' | 'neutro' | 'ink'

const COR_PONTO: Record<TomStatus, string> = { ok: 'bg-ok', aviso: 'bg-warn', perigo: 'bg-danger', neutro: 'bg-faint', ink: 'bg-ink' }

/** Status com um ponto colorido em vez de selo cheio: menos ruído em listas e tabelas. */
export function PontoStatus({ tom, children, className }: { tom: TomStatus; children: ReactNode; className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-2 text-[13px] font-medium whitespace-nowrap text-soft', className)}>
      <span className={cx('h-2 w-2 shrink-0 rounded-full', COR_PONTO[tom])} />
      {children}
    </span>
  )
}

/* ---------------- Lista ---------------- */

export function Lista({ children, className }: { children: ReactNode; className?: string }) {
  return <ul className={cx('flex flex-col gap-0.5', className)}>{children}</ul>
}

/** Linha de lista: começo (avatar/ícone), título e subtítulo, fim (valor/ação). Separação por espaço, sem linhas. */
export function ItemLista({ inicio, titulo, sub, fim, href, onClick, ativo, className }: { inicio?: ReactNode; titulo: ReactNode; sub?: ReactNode; fim?: ReactNode; href?: string; onClick?: () => void; ativo?: boolean; className?: string }) {
  const classe = cx('flex w-full items-center gap-3 rounded-[12px] px-3 py-2.5 text-left', (href || onClick) && 'clicavel hover:bg-sunken', ativo && 'bg-sunken', className)
  const miolo = (
    <>
      {inicio && <span className="shrink-0">{inicio}</span>}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14px] font-semibold text-ink">{titulo}</span>
        {sub && <span className="mt-0.5 block truncate text-[12.5px] text-dim">{sub}</span>}
      </span>
      {fim && <span className="shrink-0 text-right">{fim}</span>}
    </>
  )
  return (
    <li>
      {href ? (
        <Link href={href} className={classe}>
          {miolo}
        </Link>
      ) : onClick ? (
        <button type="button" onClick={onClick} className={classe}>
          {miolo}
        </button>
      ) : (
        <div className={classe}>{miolo}</div>
      )}
    </li>
  )
}

/* ---------------- Tabela ---------------- */

export interface Coluna<T> {
  id: string
  rotulo: ReactNode
  render: (linha: T) => ReactNode
  alinhar?: 'esq' | 'dir' | 'centro'
  className?: string
}

export function Tabela<T>({ colunas, linhas, chave, onLinha, vazio, className }: { colunas: Coluna<T>[]; linhas: T[]; chave: (l: T) => string; onLinha?: (l: T) => void; vazio?: ReactNode; className?: string }) {
  const al = (a?: Coluna<T>['alinhar']) => (a === 'dir' ? 'text-right' : a === 'centro' ? 'text-center' : 'text-left')
  return (
    <div className={cx('overflow-x-auto rolagem-fina', className)}>
      <table className="w-full min-w-[640px] border-separate border-spacing-0 text-[13.5px]">
        <thead>
          <tr>
            {colunas.map((c) => (
              <th key={c.id} scope="col" className={cx('px-4 pt-1 pb-3 text-[12px] font-medium whitespace-nowrap text-faint first:pl-5 last:pr-5', al(c.alinhar), c.className)}>
                {c.rotulo}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {linhas.map((l) => (
            <tr
              key={chave(l)}
              onClick={onLinha ? () => onLinha(l) : undefined}
              onKeyDown={onLinha ? (e) => e.key === 'Enter' && onLinha(l) : undefined}
              tabIndex={onLinha ? 0 : undefined}
              className={cx('group', onLinha && 'cursor-pointer')}
            >
              {colunas.map((c) => (
                <td
                  key={c.id}
                  className={cx(
                    'border-t border-line-soft px-4 py-3 align-middle text-soft transition-colors first:pl-5 last:pr-5',
                    onLinha && 'group-hover:bg-sunken/70 group-focus-visible:bg-sunken/70',
                    al(c.alinhar),
                    c.className,
                  )}
                >
                  {c.render(l)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {linhas.length === 0 && vazio}
    </div>
  )
}

/* ---------------- Cartões × tabela ---------------- */

export type Visao = 'cartoes' | 'tabela'

/** Escolha de visualização que fica salva no navegador (o Raul prefere cartões; outros preferem tabela). */
export function useVisao(chave: string, padrao: Visao = 'cartoes') {
  const [v, setV] = useState<Visao>(padrao)
  useEffect(() => {
    try {
      const s = localStorage.getItem('rc-visao-' + chave)
      if (s === 'cartoes' || s === 'tabela') setV(s)
    } catch {}
  }, [chave])
  const mudar = (n: Visao) => {
    setV(n)
    try {
      localStorage.setItem('rc-visao-' + chave, n)
    } catch {}
  }
  return [v, mudar] as const
}

export function AlternarVisao({ valor, onChange }: { valor: Visao; onChange: (v: Visao) => void }) {
  const op = [
    { id: 'cartoes' as const, rotulo: 'Cartões', Icone: LayoutGrid },
    { id: 'tabela' as const, rotulo: 'Tabela', Icone: Rows3 },
  ]
  return (
    <div role="tablist" aria-label="Visualização" className="inline-flex rounded-[12px] bg-sunken p-1">
      {op.map(({ id, rotulo, Icone }) => (
        <button
          key={id}
          role="tab"
          aria-selected={valor === id}
          onClick={() => onChange(id)}
          className={cx('clicavel flex h-8 items-center gap-1.5 rounded-[9px] px-3 text-[13px] font-semibold', valor === id ? 'bg-panel text-ink shadow-[0_1px_3px_rgb(0_0_0/0.18)] dark:bg-sunken-2' : 'text-dim hover:text-ink')}
        >
          <Icone className="h-4 w-4" />
          {rotulo}
        </button>
      ))}
    </div>
  )
}

/* ---------------- Contagem até uma data ---------------- */

const MES = (d: Date) => d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')

/**
 * Folha de calendário com os dias que faltam (referência: calendário de destacar).
 * Duas folhas atrás sugerem o bloco; o número grande é o que importa.
 */
export function ContagemData({ data, className, compacta }: { data: string; className?: string; compacta?: boolean }) {
  const alvo = new Date(data)
  const hoje = new Date()
  hoje.setHours(0, 0, 0, 0)
  const b = new Date(alvo)
  b.setHours(0, 0, 0, 0)
  const dias = Math.round((b.getTime() - hoje.getTime()) / 86_400_000)
  return (
    <div className={cx('relative shrink-0', compacta ? 'h-[112px] w-[96px]' : 'h-[150px] w-[132px]', className)} aria-label={dias < 0 ? 'Pagamento em processamento' : dias === 0 ? 'Previsto para hoje' : `Faltam ${dias} dias`}>
      <span className="absolute inset-x-2 top-3 bottom-0 rotate-[4deg] rounded-[16px] bg-sunken-2/60" />
      <span className="absolute inset-x-1 top-1.5 bottom-1 -rotate-[2deg] rounded-[16px] bg-sunken-2" />
      <span className="absolute inset-0 flex flex-col overflow-hidden rounded-[16px] bg-ink text-on-ink shadow-[0_18px_40px_-18px_rgb(0_0_0/0.6)]">
        <span className={cx('flex items-center justify-center bg-on-ink/[0.08] font-semibold tracking-[0.08em] uppercase opacity-75', compacta ? 'h-6 text-[10px]' : 'h-8 text-[11.5px]')}>
          {alvo.getDate()} {MES(alvo)}
        </span>
        <span className="flex flex-1 flex-col items-center justify-center">
          {dias < 0 ? (
            <span className={cx('px-2 text-center font-title leading-tight font-bold', compacta ? 'text-[13px]' : 'text-[17px]')}>Em processamento</span>
          ) : (
            <span className={cx('font-title leading-none font-bold tracking-[-0.05em] tabular-nums', compacta ? (dias === 0 ? 'text-[28px]' : 'text-[38px]') : dias === 0 ? 'text-[40px]' : 'text-[56px]')}>{dias === 0 ? 'Hoje' : dias}</span>
          )}
          {dias > 0 && <span className="mt-1 text-[12.5px] font-semibold opacity-70">{dias === 1 ? 'dia' : 'dias'}</span>}
        </span>
      </span>
    </div>
  )
}

/* ---------------- Painel lateral ---------------- */

/** Abre à direita, por cima, com a tela atrás visível (referência ChronoTask). Esc ou clique fora fecha. */
export function PainelLateral({ aberto, onFechar, titulo, subtitulo, children, rodape, largura = 480 }: { aberto: boolean; onFechar: () => void; titulo: ReactNode; subtitulo?: ReactNode; children: ReactNode; rodape?: ReactNode; largura?: number }) {
  const caixa = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!aberto) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && !document.querySelector('.fixed.z-\\[80\\]') && onFechar()
    window.addEventListener('keydown', k)
    requestAnimationFrame(() => caixa.current?.focus())
    return () => window.removeEventListener('keydown', k)
  }, [aberto, onFechar])
  if (!aberto) return null
  return (
    <Portal>
      <div className="fixed inset-0 z-[60]">
        <div className="entra-fundo absolute inset-0 bg-overlay" onClick={onFechar} />
        <div ref={caixa} tabIndex={-1} role="dialog" aria-modal className="entra-direita absolute top-2 right-2 bottom-2 flex w-[calc(100%-16px)] flex-col rounded-[20px] bg-panel shadow-modal outline-none" style={{ maxWidth: largura }}>
          <div className="flex items-start gap-3 px-6 pt-6 pb-4">
            <div className="min-w-0 flex-1">
              <h2 className="font-title text-[20px] leading-tight font-semibold tracking-[-0.015em] text-ink">{titulo}</h2>
              {subtitulo && <p className="mt-1 text-[13px] text-dim">{subtitulo}</p>}
            </div>
            <button onClick={onFechar} aria-label="Fechar" className="clicavel -mt-1 -mr-1 flex h-9 w-9 items-center justify-center rounded-full bg-sunken text-dim hover:text-ink">
              <X className="h-[18px] w-[18px]" />
            </button>
          </div>
          <div className="rolagem-fina min-h-0 flex-1 overflow-y-auto px-6 pb-6">{children}</div>
          {rodape && <div className="flex flex-wrap justify-end gap-2 px-6 pt-3 pb-5">{rodape}</div>}
        </div>
      </div>
    </Portal>
  )
}

/* ---------------- Recebimento (valor + data) ---------------- */

const dataLonga = (d: Date) => d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })

/**
 * Próximo pagamento como um componente só (pedido de 06/12): o valor é o protagonista, a data vem logo abaixo,
 * e uma linha do fechamento até o pagamento mostra a data se aproximando.
 */
export function Recebimento({ valor, data, desde, rotulo = 'Próximo pagamento', tamanho = 'lg', className }: { valor: ReactNode; data: string; desde?: string; rotulo?: ReactNode; tamanho?: 'md' | 'lg'; className?: string }) {
  const alvo = new Date(data)
  const hoje = new Date()
  hoje.setHours(0, 0, 0, 0)
  const b = new Date(alvo)
  b.setHours(0, 0, 0, 0)
  const dias = Math.round((b.getTime() - hoje.getTime()) / 86_400_000)
  const ini = desde ? new Date(desde).getTime() : undefined
  const pct = ini !== undefined ? Math.max(4, Math.min(100, ((Date.now() - ini) / Math.max(1, alvo.getTime() - ini)) * 100)) : undefined
  const quando = dias < 0 ? 'em processamento' : dias === 0 ? 'hoje' : dias === 1 ? 'amanhã' : `em ${dias} dias`
  return (
    <div className={cx('flex flex-col', className)}>
      <span className="text-[13px] font-medium text-dim">{rotulo}</span>
      <span className={cx('mt-2 font-title leading-none font-semibold tracking-[-0.035em] text-ink tabular-nums', tamanho === 'lg' ? 'text-[48px]' : 'text-[34px]')}>{valor}</span>
      <span className={cx('mt-3 flex flex-wrap items-baseline gap-x-2', tamanho === 'lg' ? 'text-[16px]' : 'text-[14px]')}>
        <span className="font-semibold text-ink">{dataLonga(alvo)}</span>
        <span className={cx('font-medium', dias < 0 ? 'text-warn' : dias <= 7 ? 'text-ok' : 'text-dim')}>{quando}</span>
      </span>
      {pct !== undefined && (
        <span className="mt-4 block">
          <span className="relative block h-2 rounded-full bg-sunken hachura">
            <span className={cx('cresce-x-lento absolute inset-y-0 left-0 rounded-full', dias < 0 ? 'bg-warn' : 'bg-ink')} style={{ width: `${pct}%` }} />
          </span>
          <span className="mt-1.5 flex justify-between text-[11.5px] text-faint">
            <span>Fechado em {new Date(ini!).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '')}</span>
            <span>Pagamento</span>
          </span>
        </span>
      )}
    </div>
  )
}
