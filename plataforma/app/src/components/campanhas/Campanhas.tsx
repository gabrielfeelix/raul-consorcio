'use client'

import { useRef, useState } from 'react'
import { ChevronDown, ChevronRight, ImageUp, Link2, Plus, Trash2 } from 'lucide-react'
import { Botao, Campo, cx, Marcador, Modal, PainelLateral, Segmentado } from '@/components/ds'
import { CampoData } from '@/components/ds/controles'
import { useAvisar } from '@/components/ds/Avisos'
import { abrirNovaIndicacao } from '@/components/acoes/Acoes'
import { useLoja, useParceiroAtual } from '@/lib/loja'
import { regrasDe } from '@/lib/regrasPrograma'
import { TextoRegras } from '@/components/regras/Regras'
import { data, dataCurta, niveisOrdenados, plural, progressoCampanha, regraCampanha, seloCampanha, statusCampanha } from '@/lib/regras'
import type { Campanha, Nivel } from '@/lib/tipos'

type Tamanho = 'destaque' | 'normal' | 'mini'

/** Selo de prazo: ponto colorido + texto. "Termina em X dias" em âmbar, ativa em verde, futura em cinza. */
export function SeloCampanha({ c, className }: { c: Campanha; className?: string }) {
  const s = seloCampanha(c)
  return (
    <span className={cx('inline-flex h-7 items-center gap-2 rounded-full bg-sunken px-3 text-[12px] font-semibold whitespace-nowrap', s.tom === 'aviso' ? 'text-warn' : s.tom === 'neutro' ? 'text-dim' : 'text-ink', className)}>
      <span className={cx('h-1.5 w-1.5 rounded-full', s.tom === 'ok' && 'bg-ok', s.tom === 'aviso' && 'bg-warn', s.tom === 'nova' && 'bg-brand', s.tom === 'neutro' && 'bg-faint')} />
      {s.texto}
    </span>
  )
}

export function quemParticipa(c: Campanha, niveis: Nivel[]) {
  return c.niveis.length === 0 ? 'Todos os níveis' : niveisOrdenados(niveis).filter((n) => c.niveis.includes(n.id)).map((n) => n.nome).join(', ')
}

/** A meta em casinhas: uma por contrato. Cheias = fechados no período. */
function Casinhas({ feitos, meta, ok }: { feitos: number; meta: number; ok: boolean }) {
  const n = Math.min(meta, 10)
  return (
    <span className="flex gap-1.5" aria-hidden>
      {Array.from({ length: n }, (_, k) => (
        <span key={k} className={cx('h-2.5 flex-1 rounded-full', k < feitos ? (ok ? 'barra-verde' : 'barra-ouro') : 'hachura bg-sunken')} />
      ))}
    </span>
  )
}

/** O que o parceiro já fez na campanha (ou, para o Raul, a regra e o período). */
function Progresso({ c, niveis, compacto }: { c: Campanha; niveis: Nivel[]; compacto?: boolean }) {
  const { dados } = useLoja()
  const parceiro = useParceiroAtual()
  const st = statusCampanha(c)
  if (st === 'agendada' || !parceiro)
    return (
      <p className={cx('text-dim', compacto ? 'text-[12px]' : 'text-[13px]')}>
        {dataCurta(c.inicio)} a {dataCurta(c.fim)} · {quemParticipa(c, niveis)}
      </p>
    )
  const p = progressoCampanha(dados, c, parceiro.id)
  const texto = p.desclassificado
    ? 'Desclassificado: parcela em atraso no encerramento'
    : p.inadimplente && st === 'ativa'
      ? 'Parcela em atraso: o que fechar agora não conta para a campanha'
      : st === 'encerrada'
      ? p.bateu
        ? c.tipo === 'sorteio' ? 'Você participou do sorteio' : 'Você ganhou esta campanha'
        : `Você fechou ${p.fechados} de ${p.meta}`
      : p.bateu
        ? c.tipo === 'sorteio' ? `Você já está concorrendo${p.fechados > 1 ? ` com ${p.fechados} cupons` : ''}` : 'Meta batida: o prêmio é seu'
        : c.tipo === 'sorteio' ? `Feche ${p.faltam} ${p.faltam === 1 ? 'contrato' : 'contratos'} até ${dataCurta(c.fim)} para concorrer` : `Falta${p.faltam > 1 ? 'm' : ''} ${p.faltam} ${p.faltam === 1 ? 'contrato' : 'contratos'} · até ${dataCurta(c.fim)}`
  return (
    <div>
      {!compacto && (
        <p className="mb-2 flex items-baseline justify-between text-[12.5px]">
          <span className="font-medium text-dim">Seu progresso</span>
          <span className="font-semibold text-ink tabular-nums">
            {p.fechados} de {p.meta}
          </span>
        </p>
      )}
      <Casinhas feitos={p.fechados} meta={p.meta} ok={p.bateu} />
      <p className={cx('mt-2 font-medium', compacto ? 'text-[12px]' : 'text-[13px]', p.desclassificado || p.inadimplente ? 'text-warn' : p.bateu ? 'text-ok' : 'text-soft')}>{texto}</p>
      {!compacto && p.descontados > 0 && (
        <p className="mt-1 text-[12px] text-dim">
          {p.descontados} {p.descontados === 1 ? 'contrato fechado' : 'contratos fechados'} durante a inadimplência {p.descontados === 1 ? 'não conta' : 'não contam'} (a bonificação continua).
        </p>
      )}
    </div>
  )
}

function FotoPremio({ c, className }: { c: Campanha; className?: string }) {
  const st = statusCampanha(c)
  return (
    <span className={cx('relative block overflow-hidden rounded-[14px] bg-sunken', className)}>
      {c.imagem && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={c.imagem} alt={c.premio} className={cx('absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-suave group-hover:scale-[1.04]', st === 'agendada' && 'grayscale', st === 'encerrada' && 'opacity-60 grayscale')} />
      )}
    </span>
  )
}

/**
 * Cartão de campanha (rodada 3, ajuste de 06/12): cara de "feche X e ganhe", não de banner.
 * A foto do prêmio é um objeto dentro do cartão; o centro é a regra, o prêmio e o progresso do parceiro.
 */
export function CartaoCampanha({ c, niveis, tamanho = 'normal', onClick, className, semDetalhe }: { c: Campanha; niveis: Nivel[]; tamanho?: Tamanho; onClick?: () => void; className?: string; semDetalhe?: boolean }) {
  const [detalhe, setDetalhe] = useState(false)
  if (!onClick && !semDetalhe)
    return (
      <>
        <CartaoCampanha c={c} niveis={niveis} tamanho={tamanho} className={className} onClick={() => setDetalhe(true)} />
        <DetalheCampanha c={c} niveis={niveis} aberto={detalhe} onFechar={() => setDetalhe(false)} />
      </>
    )
  const Raiz = onClick ? 'button' : 'div'
  const base = cx('vidro group flex w-full overflow-hidden rounded-[18px] text-left', onClick && 'clicavel', className)

  // Destaque: um retângulo deitado só para o prêmio (o quadrado ficava alto demais), com a foto ocupando tudo e o texto por cima, no pé, centralizado
  // (como um tile da App Store). Sempre escuro, mesmo no tema claro: é foto.
  if (tamanho === 'destaque')
    return (
      <Raiz type={onClick ? 'button' : undefined} onClick={onClick} className={cx('dark group relative isolate flex aspect-[4/3] w-full flex-col overflow-hidden rounded-[22px] sm:aspect-[16/10] lg:aspect-auto lg:min-h-[380px] bg-[#0c0b0a] text-left text-ink shadow-[0_30px_60px_-30px_rgb(0_0_0/0.8)]', onClick && 'clicavel', className)}>
        <FotoPremio c={c} className="!absolute inset-0 -z-10 rounded-none" />
        <span aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(0_0_0/0.45)_0%,rgb(0_0_0/0)_26%,rgb(0_0_0/0.15)_46%,rgb(0_0_0/0.82)_72%,rgb(0_0_0/0.94)_100%)]" />
        <span className="flex items-center justify-between gap-2 p-5">
          <span className="text-[11.5px] font-semibold tracking-[0.22em] text-[#f1d98f] uppercase">Campanha do mês</span>
          <SeloCampanha c={c} className="bg-black/45 backdrop-blur" />
        </span>
        <span className="mt-auto flex flex-col items-center px-6 pb-6 text-center sm:px-8 sm:pb-7">
          <span className="text-[14px] font-medium text-white/75">{regraCampanha(c)}</span>
          <span className="mt-1 font-title text-[34px] leading-[1.04] font-semibold tracking-[-0.03em] text-white sm:text-[40px]">{c.premio}</span>
          <span className="mt-4 block w-full max-w-[360px]">
            <Progresso c={c} niveis={niveis} compacto />
          </span>
          <span className="mt-4 inline-flex items-center gap-1 text-[13px] font-semibold text-[#f1d98f]">
            Ver como funciona <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </span>
      </Raiz>
    )

  // Mini: quadradinho com foto e o prêmio por cima, para ficarem lado a lado.
  if (tamanho === 'mini')
    return (
      <Raiz type={onClick ? 'button' : undefined} onClick={onClick} className={cx('dark group relative isolate flex aspect-square w-full flex-col justify-end overflow-hidden rounded-[18px] bg-[#0c0b0a] text-left text-ink', onClick && 'clicavel', className)}>
        <FotoPremio c={c} className="!absolute inset-0 -z-10 rounded-none" />
        <span aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(0_0_0/0.35)_0%,rgb(0_0_0/0)_30%,rgb(0_0_0/0.85)_100%)]" />
        <SeloCampanha c={c} className="absolute top-3 left-3 h-6 bg-black/45 px-2.5 text-[11px] backdrop-blur" />
        <span className="block p-3.5 text-center">
          <span className="block font-title text-[15px] leading-tight font-semibold text-white">{c.premio}</span>
          <span className="mt-0.5 block truncate text-[11.5px] text-white/70">{regraCampanha(c)}</span>
        </span>
      </Raiz>
    )

  return (
    <Raiz type={onClick ? 'button' : undefined} onClick={onClick} className={cx(base, 'flex-col p-3')}>
      <FotoPremio c={c} className="aspect-[21/9] w-full" />
      <span className="flex flex-1 flex-col px-2.5 pt-4 pb-2">
        <span className="flex items-center justify-between gap-2">
          <SeloCampanha c={c} />
        </span>
        <span className="mt-3 text-[13px] font-medium text-dim">{regraCampanha(c)}</span>
        <span className="mt-0.5 font-title text-[24px] leading-tight font-semibold tracking-[-0.025em] text-ink">{c.premio}</span>
        <span className="mt-auto block pt-4">
          <Progresso c={c} niveis={niveis} compacto />
        </span>
      </span>
    </Raiz>
  )
}

/* ---------------- Detalhe da campanha (modal) ---------------- */

function Pergunta({ p, r }: { p: string; r: string }) {
  const [aberta, setAberta] = useState(false)
  return (
    <div className="rounded-[12px] bg-sunken">
      <button type="button" onClick={() => setAberta(!aberta)} aria-expanded={aberta} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-[13.5px] font-semibold text-ink">
        {p}
        <ChevronDown className={cx('h-4 w-4 shrink-0 text-dim transition-transform', aberta && 'rotate-180')} />
      </button>
      {aberta && <p className="entra-pagina px-4 pb-3.5 text-[13px] leading-relaxed text-dim">{r}</p>}
    </div>
  )
}

/** Regras gerais das campanhas, escritas pelo Raul em Administração → Regras. */
function RegrasGerais() {
  const { dados } = useLoja()
  const [aberta, setAberta] = useState(false)
  return (
    <div className="rounded-[12px] bg-sunken">
      <button type="button" onClick={() => setAberta(!aberta)} aria-expanded={aberta} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-[13.5px] font-semibold text-ink">
        Regras gerais das campanhas
        <ChevronDown className={cx('h-4 w-4 shrink-0 text-dim transition-transform', aberta && 'rotate-180')} />
      </button>
      {aberta && <TextoRegras texto={regrasDe(dados).campanhas} className="entra-pagina px-4 pb-4" />}
    </div>
  )
}

/** Tudo sobre a campanha: o que ganha, o passo a passo, as regras e as dúvidas. Os cartões ficam enxutos e o detalhe mora aqui. */
export function DetalheCampanha({ c, niveis, aberto, onFechar }: { c: Campanha; niveis: Nivel[]; aberto: boolean; onFechar: () => void }) {
  const parceiro = useParceiroAtual()
  const st = statusCampanha(c)
  const m = Math.max(1, c.meta || 1)
  const passos = [
    { t: 'Indique quem você conhece', d: 'Pelo botão Indicar alguém. Leva um minuto.' },
    { t: 'O Raul conversa e fecha o contrato', d: `Valem os contratos de indicação fechados de ${dataCurta(c.inicio)} a ${dataCurta(c.fim)}.` },
    c.tipo === 'sorteio'
      ? { t: 'Cada contrato vira um cupom', d: m === 1 ? 'Com 1 contrato você já concorre. Quanto mais contratos, mais cupons.' : `Com ${m} contratos você entra no sorteio.` }
      : { t: `Bateu ${m} ${m === 1 ? 'contrato' : 'contratos'}, o prêmio é seu`, d: 'O Raul entra em contato para combinar a entrega.' },
  ]
  const duvidas = [
    { p: 'Indicações antigas contam?', r: 'Conta a data em que o contrato fecha. Se você indicou antes e o contrato fechar dentro do período, vale.' },
    { p: 'E se o contrato fechar depois do fim?', r: `Não entra nesta campanha. O período vai até ${data(c.fim)}.` },
    { p: 'Quem pode participar?', r: c.niveis.length === 0 ? 'Todos os parceiros, de qualquer nível.' : `Parceiros do nível ${quemParticipa(c, niveis)}.` },
    { p: 'A campanha muda minha comissão?', r: 'Não. A comissão do contrato continua a do seu nível; o prêmio da campanha vem além dela.' },
  ]
  return (
    <Modal
      aberto={aberto}
      onFechar={onFechar}
      titulo={c.nome}
      largura={620}
      rodape={
        <>
          <Botao variante="secundario" onClick={onFechar}>
            Fechar
          </Botao>
          {parceiro && st !== 'encerrada' && (
            <Botao
              variante="marca"
              onClick={() => {
                onFechar()
                abrirNovaIndicacao()
              }}
            >
              <Plus /> Indicar alguém
            </Botao>
          )}
        </>
      }
    >
      <div className="flex flex-col gap-6">
        <FotoPremio c={c} className="aspect-[2/1] w-full rounded-[16px]" />
        <div className="flex flex-col items-center text-center">
          <SeloCampanha c={c} />
          <p className="mt-4 text-[14px] font-medium text-dim">{regraCampanha(c)}</p>
          <p className="mt-1 font-title text-[34px] leading-tight font-semibold tracking-[-0.03em]">{c.premio}</p>
        </div>
        {parceiro && st !== 'agendada' && (
          <div className="rounded-[14px] bg-sunken p-4">
            <Progresso c={c} niveis={niveis} />
          </div>
        )}
        <div>
          <p className="mb-3 font-title text-[15px] font-semibold">Como participar</p>
          <ol className="flex flex-col gap-3">
            {passos.map((x, k) => (
              <li key={k} className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-[13px] font-bold text-on-ink">{k + 1}</span>
                <span>
                  <span className="block text-[14px] font-semibold">{x.t}</span>
                  <span className="block text-[13px] text-dim">{x.d}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
        {c.descricao && (
          <div>
            <p className="mb-1.5 font-title text-[15px] font-semibold">Detalhes</p>
            <p className="text-[13.5px] leading-relaxed text-dim">{c.descricao}</p>
          </div>
        )}
        <div>
          <p className="mb-3 font-title text-[15px] font-semibold">Dúvidas</p>
          <div className="flex flex-col gap-2">
            <RegrasGerais />
            {duvidas.map((d) => (
              <Pergunta key={d.p} {...d} />
            ))}
          </div>
        </div>
      </div>
    </Modal>
  )
}

/* ---------------- Imagem: envio ou link ---------------- */

/** Reduz a foto enviada para no máximo 1400px em JPEG, para caber no navegador (no banco, vai para o storage). */
function reduzir(arquivo: File): Promise<string> {
  return new Promise((ok, erro) => {
    const leitor = new FileReader()
    leitor.onerror = () => erro(new Error('Não consegui ler a imagem'))
    leitor.onload = () => {
      const img = new Image()
      img.onerror = () => erro(new Error('Arquivo não é uma imagem'))
      img.onload = () => {
        const k = Math.min(1, 1400 / Math.max(img.width, img.height))
        const cv = document.createElement('canvas')
        cv.width = Math.round(img.width * k)
        cv.height = Math.round(img.height * k)
        cv.getContext('2d')!.drawImage(img, 0, 0, cv.width, cv.height)
        ok(cv.toDataURL('image/jpeg', 0.8))
      }
      img.src = leitor.result as string
    }
    leitor.readAsDataURL(arquivo)
  })
}

function CampoImagem({ valor, onChange }: { valor: string; onChange: (v: string) => void }) {
  const entrada = useRef<HTMLInputElement>(null)
  const [porLink, setPorLink] = useState(false)
  const [arrastando, setArrastando] = useState(false)
  const [erro, setErro] = useState('')
  const receber = async (f?: File | null) => {
    if (!f) return
    setErro('')
    try {
      onChange(await reduzir(f))
    } catch (e) {
      setErro((e as Error).message)
    }
  }
  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setArrastando(true)
        }}
        onDragLeave={() => setArrastando(false)}
        onDrop={(e) => {
          e.preventDefault()
          setArrastando(false)
          receber(e.dataTransfer.files?.[0])
        }}
        className={cx('relative flex h-[168px] items-center justify-center overflow-hidden rounded-[14px] bg-sunken transition-colors', arrastando && 'bg-sunken-2')}
      >
        {valor ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={valor} alt="Foto da campanha" className="absolute inset-0 h-full w-full object-cover" />
            <span className="absolute right-2 bottom-2 flex gap-1.5">
              <Botao tamanho="sm" variante="secundario" className="bg-black/60 text-white backdrop-blur hover:bg-black/75" onClick={() => entrada.current?.click()}>
                <ImageUp /> Trocar
              </Botao>
              <Botao tamanho="sm" variante="secundario" className="bg-black/60 text-white backdrop-blur hover:bg-black/75" aria-label="Remover foto" onClick={() => onChange('')}>
                <Trash2 />
              </Botao>
            </span>
          </>
        ) : (
          <button type="button" onClick={() => entrada.current?.click()} className="clicavel flex flex-col items-center gap-2 px-6 text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-panel text-soft">
              <ImageUp className="h-5 w-5" />
            </span>
            <span className="text-[13.5px] font-semibold text-ink">Enviar foto do prêmio</span>
            <span className="text-[12px] text-dim">Clique ou arraste aqui. JPG ou PNG, de preferência na horizontal.</span>
          </button>
        )}
        <input ref={entrada} type="file" accept="image/*" className="hidden" onChange={(e) => receber(e.target.files?.[0])} />
      </div>
      <div className="mt-2 flex items-center justify-between gap-3">
        {erro ? <p className="text-[12.5px] text-danger">{erro}</p> : <span />}
        <button type="button" onClick={() => setPorLink(!porLink)} className="flex items-center gap-1.5 text-[12.5px] font-medium text-dim hover:text-ink">
          <Link2 className="h-3.5 w-3.5" /> {porLink ? 'Fechar' : 'Usar um link de imagem'}
        </button>
      </div>
      {porLink && <input className="campo mt-2" placeholder="https://…" value={valor.startsWith('data:') ? '' : valor} onChange={(e) => onChange(e.target.value.trim())} />}
    </div>
  )
}

/* ---------------- Criar / editar campanha ---------------- */

const hojeISO = () => new Date().toISOString().slice(0, 10)
const emDias = (d: number) => {
  const x = new Date()
  x.setDate(x.getDate() + d)
  return x.toISOString().slice(0, 10)
}

/** Formulário completo, em painel lateral, com a prévia do cartão como o parceiro vai ver. */
export function PainelCampanha({ campanha, aberto, onFechar }: { campanha?: Campanha; aberto: boolean; onFechar: () => void }) {
  const { dados, salvarCampanha, removerCampanha } = useLoja()
  const avisar = useAvisar()
  const [nome, setNome] = useState(campanha?.nome ?? '')
  const [premio, setPremio] = useState(campanha?.premio ?? '')
  const [descricao, setDescricao] = useState(campanha?.descricao ?? '')
  const [imagem, setImagem] = useState(campanha?.imagem ?? '')
  const [inicio, setInicio] = useState(campanha?.inicio.slice(0, 10) ?? hojeISO())
  const [fim, setFim] = useState(campanha?.fim.slice(0, 10) ?? emDias(30))
  const [niveis, setNiveis] = useState<string[]>(campanha?.niveis ?? [])
  const [meta, setMeta] = useState(campanha?.meta ?? 2)
  const [tipo, setTipo] = useState<Campanha['tipo']>(campanha?.tipo ?? 'ganha')
  const [erro, setErro] = useState('')
  const [confirmando, setConfirmando] = useState(false)

  const previa: Campanha = { id: campanha?.id ?? 'previa', nome: nome || 'Nome da campanha', premio: premio || 'Prêmio', descricao, imagem, meta, tipo, inicio: `${inicio}T00:00:00`, fim: `${fim}T23:59:00`, niveis, criadaEm: campanha?.criadaEm ?? new Date().toISOString() }

  function salvar() {
    if (!premio.trim() || !nome.trim()) return setErro('Dê um nome e diga qual é o prêmio.')
    if (!imagem) return setErro('Envie a foto do prêmio: é ela que chama a atenção do parceiro.')
    if (fim < inicio) return setErro('O fim tem que ser depois do início.')
    salvarCampanha({ id: campanha?.id, nome: nome.trim(), premio: premio.trim(), descricao: descricao.trim(), imagem, meta: Math.max(1, meta), tipo, inicio: `${inicio}T00:00:00`, fim: `${fim}T23:59:00`, niveis })
    avisar?.(campanha ? 'Campanha atualizada' : 'Campanha publicada: os parceiros foram avisados')
    onFechar()
  }

  return (
    <PainelLateral
      aberto={aberto}
      onFechar={onFechar}
      largura={560}
      titulo={campanha ? 'Editar campanha' : 'Nova campanha'}
      subtitulo="Os parceiros dos níveis escolhidos veem a campanha no início e recebem um aviso."
      rodape={
        <>
          {campanha && (
            <Botao variante="perigo" className="mr-auto" onClick={() => setConfirmando(true)}>
              <Trash2 /> Excluir
            </Botao>
          )}
          <Botao variante="secundario" onClick={onFechar}>
            Cancelar
          </Botao>
          <Botao variante="marca" onClick={salvar}>
            {campanha ? 'Salvar' : 'Publicar campanha'}
          </Botao>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <Campo rotulo="Foto do prêmio" grupo obrigatorio>
          <CampoImagem valor={imagem} onChange={setImagem} />
        </Campo>
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo rotulo="Prêmio" obrigatorio>
            <input className="campo" value={premio} onChange={(e) => setPremio(e.target.value)} placeholder="Ex.: iPhone 16" />
          </Campo>
          <Campo rotulo="Nome da campanha" obrigatorio>
            <input className="campo" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Dezembro premiado" />
          </Campo>
        </div>
        <div className="grid gap-4 sm:grid-cols-[150px_1fr]">
          <Campo rotulo="Meta (contratos)" dica="Fechados dentro do período.">
            <input className="campo" type="number" min={1} max={20} value={meta} onChange={(e) => setMeta(Math.max(1, Math.min(20, Number(e.target.value) || 1)))} />
          </Campo>
          <Campo rotulo="Ao bater a meta" grupo>
            <Segmentado
              opcoes={[
                { id: 'ganha' as const, rotulo: 'Ganha o prêmio' },
                { id: 'sorteio' as const, rotulo: 'Concorre no sorteio' },
              ]}
              valor={tipo}
              onChange={setTipo}
            />
          </Campo>
        </div>
        <Campo rotulo="Detalhes">
          <textarea className="campo min-h-[76px] py-2" value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="Ex.: vale para contratos de indicação fechados até 31/12." />
        </Campo>
        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo="Começa em" grupo>
            <CampoData valor={inicio} onChange={setInicio} rotuloAria="Início da campanha" />
          </Campo>
          <Campo rotulo="Termina em" grupo>
            <CampoData valor={fim} onChange={setFim} rotuloAria="Fim da campanha" />
          </Campo>
        </div>
        <Campo rotulo="Vale para" grupo dica="Nenhum marcado: vale para todos os níveis.">
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {niveisOrdenados(dados.niveis).map((n) => (
              <Marcador key={n.id} marcado={niveis.includes(n.id)} onChange={(v) => setNiveis(v ? [...niveis, n.id] : niveis.filter((x) => x !== n.id))}>
                {n.nome}
              </Marcador>
            ))}
          </div>
        </Campo>
        <div>
          <p className="mb-2 text-[13px] font-medium text-soft">Como o parceiro vai ver</p>
          <CartaoCampanha c={previa} niveis={dados.niveis} semDetalhe />
        </div>
        {erro && <p className="text-[13px] font-medium text-danger">{erro}</p>}
      </div>
      <Modal
        aberto={confirmando}
        onFechar={() => setConfirmando(false)}
        titulo="Excluir esta campanha?"
        subtitulo="Ela some para todos os parceiros. Não dá para desfazer."
        largura={420}
        rodape={
          <>
            <Botao variante="secundario" onClick={() => setConfirmando(false)}>
              Cancelar
            </Botao>
            <Botao
              variante="perigo"
              onClick={() => {
                if (campanha) removerCampanha(campanha.id)
                setConfirmando(false)
                avisar?.('Campanha excluída')
                onFechar()
              }}
            >
              Excluir
            </Botao>
          </>
        }
      >
        <span />
      </Modal>
    </PainelLateral>
  )
}

export function ModalSugestao({ parceiroId, aberto, onFechar }: { parceiroId: string; aberto: boolean; onFechar: () => void }) {
  const { enviarSugestao } = useLoja()
  const avisar = useAvisar()
  const [texto, setTexto] = useState('')
  return (
    <Modal
      aberto={aberto}
      onFechar={onFechar}
      titulo="Sugerir uma campanha"
      subtitulo="Tem uma ideia de prêmio ou campanha? O Raul lê todas."
      largura={480}
      rodape={
        <>
          <Botao variante="secundario" onClick={onFechar}>
            Cancelar
          </Botao>
          <Botao
            variante="marca"
            disabled={!texto.trim()}
            onClick={() => {
              enviarSugestao(parceiroId, texto.trim())
              setTexto('')
              avisar?.('Sugestão enviada para o Raul')
              onFechar()
            }}
          >
            Enviar
          </Botao>
        </>
      }
    >
      <textarea className="campo min-h-[110px] w-full py-2" autoFocus value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Ex.: uma campanha de Dia das Mães, com um vale-presente para quem indicar." />
    </Modal>
  )
}

export function contarCampanhas(campanhas: Campanha[]) {
  const ativas = campanhas.filter((c) => statusCampanha(c) === 'ativa').length
  return plural(ativas, 'campanha ativa', 'campanhas ativas')
}
