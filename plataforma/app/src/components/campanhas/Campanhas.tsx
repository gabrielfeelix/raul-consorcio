'use client'

import { useRef, useState } from 'react'
import { ImageUp, Link2, Trash2 } from 'lucide-react'
import { Botao, Campo, cx, Marcador, Modal, PainelLateral } from '@/components/ds'
import { CampoData } from '@/components/ds/controles'
import { useAvisar } from '@/components/ds/Avisos'
import { useLoja } from '@/lib/loja'
import { dataCurta, niveisOrdenados, plural, seloCampanha, statusCampanha } from '@/lib/regras'
import type { Campanha, Nivel } from '@/lib/tipos'

type Tamanho = 'destaque' | 'normal' | 'mini'

const ALTURA: Record<Tamanho, string> = { destaque: 'min-h-[340px]', normal: 'min-h-[232px]', mini: 'min-h-[150px]' }

/** Selo por cima da foto: vidro escuro, ponto colorido. "Termina em X dias" em âmbar, "Nova" em branco, ativa em verde. */
export function SeloCampanha({ c, className }: { c: Campanha; className?: string }) {
  const s = seloCampanha(c)
  return (
    <span className={cx('inline-flex h-7 items-center gap-2 rounded-full bg-black/55 px-3 text-[12px] font-semibold text-white backdrop-blur-md', className)}>
      <span className={cx('h-1.5 w-1.5 rounded-full', s.tom === 'ok' && 'bg-[#3dcb82]', s.tom === 'aviso' && 'bg-[#f0ae4a]', s.tom === 'nova' && 'bg-white', s.tom === 'neutro' && 'bg-white/50')} />
      {s.texto}
    </span>
  )
}

export function quemParticipa(c: Campanha, niveis: Nivel[]) {
  return c.niveis.length === 0 ? 'Todos os níveis' : niveisOrdenados(niveis).filter((n) => c.niveis.includes(n.id)).map((n) => n.nome).join(', ')
}

/**
 * Cartão de campanha (referência App Store): a foto do prêmio ocupa o cartão, título por cima de um degradê.
 * Agendada fica em preto e branco ("vai começar"); encerrada, apagada.
 */
export function CartaoCampanha({ c, niveis, tamanho = 'normal', onClick, className, acao }: { c: Campanha; niveis: Nivel[]; tamanho?: Tamanho; onClick?: () => void; className?: string; acao?: React.ReactNode }) {
  const st = statusCampanha(c)
  const Raiz = onClick ? 'button' : 'div'
  return (
    <Raiz
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cx('group relative isolate flex w-full flex-col justify-between overflow-hidden rounded-[16px] bg-sunken text-left text-white', ALTURA[tamanho], onClick && 'clicavel', className)}
    >
      {c.imagem ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={c.imagem}
          alt=""
          className={cx('absolute inset-0 -z-10 h-full w-full object-cover transition-transform duration-700 ease-suave group-hover:scale-[1.03]', st === 'agendada' && 'grayscale', st === 'encerrada' && 'opacity-50 grayscale')}
        />
      ) : (
        <span className="absolute inset-0 -z-10 bg-gradient-to-br from-[#2a2a2e] to-[#121214]" />
      )}
      <span className="vela-foto absolute inset-0 -z-10" />

      <span className={cx('flex items-start justify-between gap-2', tamanho === 'mini' ? 'p-3' : 'p-4')}>
        <SeloCampanha c={c} />
        {acao}
      </span>

      <span className={cx('flex flex-col', tamanho === 'destaque' ? 'items-center px-8 pb-8 text-center' : tamanho === 'mini' ? 'px-4 pb-3.5' : 'px-5 pb-5')}>
        <span className={cx('font-medium text-white/75', tamanho === 'destaque' ? 'text-[14px]' : 'text-[12.5px]')}>{c.nome}</span>
        <span className={cx('mt-1 font-title leading-[1.05] font-bold tracking-[-0.025em]', tamanho === 'destaque' ? 'text-[40px]' : tamanho === 'mini' ? 'text-[18px]' : 'text-[24px]')}>{c.premio}</span>
        {tamanho !== 'mini' && c.descricao && <span className={cx('mt-2 leading-snug text-white/80', tamanho === 'destaque' ? 'max-w-[46ch] text-[14.5px]' : 'line-clamp-2 text-[13px]')}>{c.descricao}</span>}
        {tamanho !== 'mini' && (
          <span className={cx('mt-3 text-[12px] font-medium text-white/60')}>
            {dataCurta(c.inicio)} a {dataCurta(c.fim)} · {quemParticipa(c, niveis)}
          </span>
        )}
      </span>
    </Raiz>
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
  const [erro, setErro] = useState('')
  const [confirmando, setConfirmando] = useState(false)

  const previa: Campanha = { id: campanha?.id ?? 'previa', nome: nome || 'Nome da campanha', premio: premio || 'Prêmio', descricao, imagem, inicio: `${inicio}T00:00:00`, fim: `${fim}T23:59:00`, niveis, criadaEm: campanha?.criadaEm ?? new Date().toISOString() }

  function salvar() {
    if (!premio.trim() || !nome.trim()) return setErro('Dê um nome e diga qual é o prêmio.')
    if (!imagem) return setErro('Envie a foto do prêmio: é ela que chama a atenção do parceiro.')
    if (fim < inicio) return setErro('O fim tem que ser depois do início.')
    salvarCampanha({ id: campanha?.id, nome: nome.trim(), premio: premio.trim(), descricao: descricao.trim(), imagem, inicio: `${inicio}T00:00:00`, fim: `${fim}T23:59:00`, niveis })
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
        <Campo rotulo="Como funciona">
          <textarea className="campo min-h-[76px] py-2" value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="Ex.: quem fechar 2 contratos até o fim do mês ganha um iPhone." />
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
          <CartaoCampanha c={previa} niveis={dados.niveis} />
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
