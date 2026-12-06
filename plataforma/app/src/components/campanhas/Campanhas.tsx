'use client'

import { useState } from 'react'
import { Botao, Campo, cx, Marcador, Modal } from '@/components/ds'
import { CampoData } from '@/components/ds/controles'
import { useAvisar } from '@/components/ds/Avisos'
import { useLoja } from '@/lib/loja'
import { dataCurta, diasAte, niveisOrdenados, plural, statusCampanha } from '@/lib/regras'
import type { Campanha, Nivel } from '@/lib/tipos'

/** Cartão grande de campanha: o prêmio é o título. Ativa com contorno verde; agendada em cinza; encerrada apagada. */
export function CartaoCampanha({ c, niveis, onEditar, className }: { c: Campanha; niveis: Nivel[]; onEditar?: () => void; className?: string }) {
  const st = statusCampanha(c)
  const dias = diasAte(st === 'agendada' ? c.inicio : c.fim)
  const quem = c.niveis.length === 0 ? 'Todos os níveis' : niveisOrdenados(niveis).filter((n) => c.niveis.includes(n.id)).map((n) => n.nome).join(', ')
  const Raiz = onEditar ? 'button' : 'div'
  return (
    <Raiz
      type={onEditar ? 'button' : undefined}
      onClick={onEditar}
      className={cx(
        'flex min-h-[178px] flex-col items-center justify-between rounded-[14px] border p-5 text-center transition-colors',
        st === 'ativa' && 'border-ok/45 bg-ok-weak/50',
        st === 'agendada' && 'border-line bg-sunken/70',
        st === 'encerrada' && 'border-line bg-panel opacity-60',
        onEditar && 'clicavel hover:border-ink/30',
        className,
      )}
    >
      <span className={cx('rounded-full px-2.5 py-1 text-[11.5px] font-semibold', st === 'ativa' ? 'bg-ok text-white' : 'bg-sunken-2 text-dim')}>
        {st === 'ativa' ? `Ativa · ${dias <= 0 ? 'termina hoje' : `faltam ${dias} ${dias === 1 ? 'dia' : 'dias'}`}` : st === 'agendada' ? `Começa em ${dias} ${dias === 1 ? 'dia' : 'dias'}` : 'Encerrada'}
      </span>
      <span className="my-3 block">
        <span className={cx('block font-title text-[22px] leading-tight font-bold tracking-[-0.02em]', st !== 'ativa' && 'text-soft')}>{c.premio}</span>
        <span className="mt-1 block text-[13px] font-semibold text-soft">{c.nome}</span>
        {c.descricao && <span className="mx-auto mt-1.5 block max-w-[34ch] text-[12.5px] leading-snug text-dim">{c.descricao}</span>}
      </span>
      <span className="text-[12px] text-faint">
        {dataCurta(c.inicio)} a {dataCurta(c.fim)} · {quem}
      </span>
    </Raiz>
  )
}

const hojeISO = () => new Date().toISOString().slice(0, 10)
const emDias = (d: number) => {
  const x = new Date()
  x.setDate(x.getDate() + d)
  return x.toISOString().slice(0, 10)
}

export function ModalCampanha({ campanha, aberto, onFechar }: { campanha?: Campanha; aberto: boolean; onFechar: () => void }) {
  const { dados, salvarCampanha, removerCampanha } = useLoja()
  const avisar = useAvisar()
  const [nome, setNome] = useState(campanha?.nome ?? '')
  const [premio, setPremio] = useState(campanha?.premio ?? '')
  const [descricao, setDescricao] = useState(campanha?.descricao ?? '')
  const [inicio, setInicio] = useState(campanha?.inicio.slice(0, 10) ?? hojeISO())
  const [fim, setFim] = useState(campanha?.fim.slice(0, 10) ?? emDias(30))
  const [niveis, setNiveis] = useState<string[]>(campanha?.niveis ?? [])
  const [erro, setErro] = useState('')

  function salvar() {
    if (!premio.trim() || !nome.trim()) return setErro('Dê um nome e diga qual é o prêmio.')
    if (fim < inicio) return setErro('O fim tem que ser depois do início.')
    salvarCampanha({ id: campanha?.id, nome: nome.trim(), premio: premio.trim(), descricao: descricao.trim(), inicio: `${inicio}T00:00:00`, fim: `${fim}T23:59:00`, niveis })
    avisar?.(campanha ? 'Campanha atualizada' : 'Campanha criada')
    onFechar()
  }

  return (
    <Modal
      aberto={aberto}
      onFechar={onFechar}
      titulo={campanha ? 'Editar campanha' : 'Nova campanha'}
      subtitulo="Os parceiros dos níveis escolhidos veem a campanha no início deles."
      largura={540}
      rodape={
        <>
          {campanha && (
            <Botao
              variante="perigo"
              className="mr-auto"
              onClick={() => {
                removerCampanha(campanha.id)
                onFechar()
              }}
            >
              Excluir
            </Botao>
          )}
          <Botao variante="secundario" onClick={onFechar}>
            Cancelar
          </Botao>
          <Botao variante="marca" onClick={salvar}>
            {campanha ? 'Salvar' : 'Criar campanha'}
          </Botao>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Campo rotulo="Prêmio" obrigatorio>
          <input className="campo" value={premio} onChange={(e) => setPremio(e.target.value)} placeholder="Ex.: iPhone 16" />
        </Campo>
        <Campo rotulo="Nome da campanha" obrigatorio>
          <input className="campo" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Dezembro premiado" />
        </Campo>
        <Campo rotulo="Como funciona">
          <textarea className="campo min-h-[76px] py-2" value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="Ex.: quem fechar 2 contratos até o fim do mês ganha um iPhone." />
        </Campo>
        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo="Começa em">
            <CampoData valor={inicio} onChange={setInicio} rotuloAria="Início da campanha" />
          </Campo>
          <Campo rotulo="Termina em">
            <CampoData valor={fim} onChange={setFim} rotuloAria="Fim da campanha" />
          </Campo>
        </div>
        <Campo rotulo="Vale para" grupo dica="Nenhum marcado: vale para todos.">
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {niveisOrdenados(dados.niveis).map((n) => (
              <Marcador key={n.id} marcado={niveis.includes(n.id)} onChange={(v) => setNiveis(v ? [...niveis, n.id] : niveis.filter((x) => x !== n.id))}>
                {n.nome}
              </Marcador>
            ))}
          </div>
        </Campo>
        {erro && <p className="text-[13px] text-danger">{erro}</p>}
      </div>
    </Modal>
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
