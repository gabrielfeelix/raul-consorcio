'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Pencil, Plus } from 'lucide-react'
import { Botao, Campo, CampoData, Card, Marcador, Modal, Pilula, Segmentado, Selecao } from '@/components/ds'
import { useAvisar } from '@/components/ds/Avisos'
import { ModalData } from '@/components/indicacoes/Contratos'
import { CampoReais } from '@/components/indicacoes/ModaisLead'
import { soDia, useAcesso, useLoja, usePodeEditarPrograma } from '@/lib/loja'
import { data, formatarTelefone, niveisOrdenados, nivelDoParceiro, reais, soDigitos, statusCampanha } from '@/lib/regras'
import type { Consorcio, Parceiro } from '@/lib/tipos'

const link = 'text-[12.5px] font-semibold text-dim underline decoration-line underline-offset-[3px] hover:text-ink'
const numero = (t: string) => Number(soDigitos(t)) || undefined
const texto = (n?: number) => (n ? Math.round(n).toLocaleString('pt-BR') : '')

/* ---------------- Dados pessoais ---------------- */

export function BotaoEditarParceiro({ p }: { p: Parceiro }) {
  const pode = useAcesso('parceiros') === 'editar'
  const [aberto, setAberto] = useState(false)
  if (!pode) return null
  return (
    <>
      <Botao tamanho="sm" variante="secundario" onClick={() => setAberto(true)}>
        <Pencil /> Editar
      </Botao>
      {aberto && <ModalDados p={p} onFechar={() => setAberto(false)} />}
    </>
  )
}

function ModalDados({ p, onFechar }: { p: Parceiro; onFechar: () => void }) {
  const { atualizarParceiro, excluirParceiro } = useLoja()
  const avisar = useAvisar()
  const router = useRouter()
  const ehAdmin = usePodeEditarPrograma()
  const [f, setF] = useState({ nome: p.nome, telefone: formatarTelefone(p.telefone), cidade: p.cidade, nascimento: p.nascimento ? soDia(p.nascimento) : '' })
  const [salvando, setSalvando] = useState(false)
  const [excluindo, setExcluindo] = useState(false)
  return (
    <Modal
      aberto
      onFechar={onFechar}
      titulo={excluindo ? `Excluir ${p.nome}?` : 'Editar parceiro'}
      subtitulo={excluindo ? 'O cadastro e o acesso somem. Quem já tem indicações não pode ser excluído, só bloqueado.' : 'O e-mail de login é trocado em Administração, Acesso dos parceiros.'}
      rodape={
        excluindo ? (
          <>
            <Botao variante="secundario" onClick={() => setExcluindo(false)}>
              Voltar
            </Botao>
            <Botao
              variante="perigo"
              disabled={salvando}
              onClick={async () => {
                setSalvando(true)
                const deu = await excluirParceiro(p.id)
                setSalvando(false)
                if (!deu) return
                avisar('Parceiro excluído')
                router.push('/parceiros')
              }}
            >
              Excluir parceiro
            </Botao>
          </>
        ) : (
          <>
            {ehAdmin && (
              <Botao variante="perigo" className="mr-auto" onClick={() => setExcluindo(true)}>
                Excluir
              </Botao>
            )}
            <Botao variante="secundario" onClick={onFechar}>
              Cancelar
            </Botao>
            <Botao
              disabled={!f.nome.trim() || soDigitos(f.telefone).length < 10 || salvando}
              onClick={async () => {
                setSalvando(true)
                const deu = await atualizarParceiro(p.id, { ...f, nascimento: f.nascimento || undefined })
                setSalvando(false)
                if (!deu) return
                avisar('Cadastro salvo')
                onFechar()
              }}
            >
              {salvando ? 'Salvando…' : 'Salvar'}
            </Botao>
          </>
        )
      }
    >
      {excluindo ? (
        <span />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo rotulo="Nome" obrigatorio className="sm:col-span-2">
            <input className="campo" value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} />
          </Campo>
          <Campo rotulo="WhatsApp" obrigatorio>
            <input className="campo font-mono" inputMode="tel" value={f.telefone} onChange={(e) => setF({ ...f, telefone: formatarTelefone(e.target.value) })} />
          </Campo>
          <Campo rotulo="Cidade">
            <input className="campo" value={f.cidade} onChange={(e) => setF({ ...f, cidade: e.target.value })} placeholder="Maringá/PR" />
          </Campo>
          <Campo grupo rotulo="Nascimento">
            <CampoData valor={f.nascimento} onChange={(v) => setF({ ...f, nascimento: v })} max={soDia(new Date())} rotuloAria="Data de nascimento" />
          </Campo>
        </div>
      )}
    </Modal>
  )
}

/* ---------------- Consórcios do parceiro ---------------- */

/** Ter um consórcio é o que torna o parceiro cliente. Os atrasos daqui valem para as campanhas. */
export function CartaoConsorcios({ p }: { p: Parceiro }) {
  const { dados, regularizarAtraso, excluirAtraso, registrarAtraso } = useLoja()
  const limite = dados.regras.inadimplencia.parcelas
  const avisar = useAvisar()
  const pode = useAcesso('parceiros') === 'editar'
  const [editando, setEditando] = useState<Consorcio | 'novo' | null>(null)
  const [atraso, setAtraso] = useState<{ consorcio: string } | { regularizar: string } | null>(null)
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[13px] font-medium text-dim">Consórcio do parceiro</p>
        {pode && (
          <Botao tamanho="sm" variante="secundario" onClick={() => setEditando('novo')}>
            <Plus /> Consórcio
          </Botao>
        )}
      </div>
      {p.consorcios.length === 0 && <p className="mt-3 text-[13px] text-dim">Nenhum. Sem consórcio ele é indicador: não vê campanhas nem prêmios.</p>}
      {p.consorcios.map((c) => {
        const abertos = c.atrasos.filter((a) => !a.regularizadoEm)
        const antigos = c.atrasos.filter((a) => a.regularizadoEm)
        return (
          <div key={c.id} className="mt-3 rounded-[12px] bg-sunken p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[14px] font-semibold">{c.valorCarta ? `Carta de ${reais(c.valorCarta)}` : 'Consórcio'}</p>
              {c.situacao !== 'ativo' ? <Pilula>{c.situacao === 'quitado' ? 'Quitado' : 'Cancelado'}</Pilula> : abertos.length ? <Pilula tom="aviso">{abertos.length === 1 ? '1 parcela sem pagar' : `${abertos.length} parcelas sem pagar`}</Pilula> : <Pilula tom="ok">Em dia</Pilula>}
            </div>
            <p className="mt-1 text-[12.5px] text-dim">
              Desde {data(c.contratadoEm)}
              {c.valorParcela ? `, parcela de ${reais(c.valorParcela)}` : ''}
              {c.encerradoEm ? `. ${c.situacao === 'quitado' ? 'Quitado' : 'Cancelado'} em ${data(c.encerradoEm)}` : ''}
            </p>
            {abertos.map((a) => (
              <div key={a.id} className="mt-2.5">
                <p className="text-[12.5px] font-medium text-warn">Parcela vencida em {data(a.vencimento)}</p>
                {pode && (
                  <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                    <button className={link} onClick={() => setAtraso({ regularizar: a.id })}>
                      Regularizar
                    </button>
                    <button className={link} onClick={async () => (await excluirAtraso(a.id)) && avisar('Atraso removido')}>
                      Marquei por engano
                    </button>
                  </div>
                )}
              </div>
            ))}
            {antigos.map((a) => (
              <p key={a.id} className="mt-1.5 text-[12px] text-dim">
                Atraso de {data(a.vencimento)} a {data(a.regularizadoEm)}
              </p>
            ))}
            {pode && (
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
                <button className={link} onClick={() => setEditando(c)}>
                  Editar
                </button>
                {c.situacao === 'ativo' && (
                  <button className={link} onClick={() => setAtraso({ consorcio: c.id })}>
                    {abertos.length ? 'Marcar outra parcela' : 'Marcar parcela sem pagar'}
                  </button>
                )}
              </div>
            )}
          </div>
        )
      })}
      {editando && <ModalConsorcio p={p} c={editando === 'novo' ? undefined : editando} onFechar={() => setEditando(null)} />}
      {atraso && (
        <ModalData
          titulo={'consorcio' in atraso ? 'Parcela sem pagar' : 'Regularizar parcela'}
          subtitulo={'consorcio' in atraso ? `O parceiro vê um aviso. Com ${limite} parcelas sem pagar, ele sai das campanhas em aberto. As bonificações continuam.` : 'Quem já saiu de uma campanha não volta a ela, mas participa da próxima.'}
          rotulo={'consorcio' in atraso ? 'Vencimento da parcela' : 'Dia em que pagou'}
          acao="Salvar"
          onFechar={() => setAtraso(null)}
          onConfirmar={async (dia) => {
            const deu = 'consorcio' in atraso ? await registrarAtraso(atraso.consorcio, dia) : await regularizarAtraso(atraso.regularizar, dia)
            if (deu) avisar('consorcio' in atraso ? 'Atraso registrado' : 'Parcela regularizada')
            return deu
          }}
        />
      )}
    </Card>
  )
}

function ModalConsorcio({ p, c, onFechar }: { p: Parceiro; c?: Consorcio; onFechar: () => void }) {
  const { salvarConsorcio, excluirConsorcio } = useLoja()
  const avisar = useAvisar()
  const [carta, setCarta] = useState(texto(c?.valorCarta))
  const [parcela, setParcela] = useState(texto(c?.valorParcela))
  const [em, setEm] = useState(c ? soDia(c.contratadoEm) : '')
  const [situacao, setSituacao] = useState<Consorcio['situacao']>(c?.situacao ?? 'ativo')
  const [fim, setFim] = useState(c?.encerradoEm ? soDia(c.encerradoEm) : '')
  const [excluindo, setExcluindo] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const encerrado = situacao !== 'ativo'
  // quem não mexeu no valor mantém os centavos que já estavam salvos
  const valor = (t: string, antes?: number) => (t === texto(antes) ? antes : numero(t))
  return (
    <Modal
      aberto
      onFechar={onFechar}
      titulo={excluindo ? 'Excluir este consórcio?' : c ? 'Editar consórcio' : 'Consórcio do parceiro'}
      subtitulo={excluindo ? 'Use só para cadastro por engano. Se ele desistiu, marque como cancelado.' : p.nome}
      rodape={
        excluindo ? (
          <>
            <Botao variante="secundario" onClick={() => setExcluindo(false)}>
              Voltar
            </Botao>
            <Botao
              variante="perigo"
              onClick={async () => {
                if (!(await excluirConsorcio(c!.id))) return
                avisar('Consórcio excluído')
                onFechar()
              }}
            >
              Excluir consórcio
            </Botao>
          </>
        ) : (
          <>
            {c && (
              <Botao variante="perigo" className="mr-auto" onClick={() => setExcluindo(true)}>
                Excluir
              </Botao>
            )}
            <Botao variante="secundario" onClick={onFechar}>
              Cancelar
            </Botao>
            <Botao
              disabled={!em || (encerrado && (!fim || fim < em)) || salvando}
              onClick={async () => {
                setSalvando(true)
                const deu = await salvarConsorcio(p.id, { id: c?.id, valorCarta: valor(carta, c?.valorCarta), valorParcela: valor(parcela, c?.valorParcela), contratadoEm: em, situacao, encerradoEm: encerrado ? fim : undefined })
                setSalvando(false)
                if (!deu) return
                avisar('Consórcio salvo')
                onFechar()
              }}
            >
              {salvando ? 'Salvando…' : 'Salvar'}
            </Botao>
          </>
        )
      }
    >
      {excluindo ? (
        <span />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo grupo rotulo="Contratado em" obrigatorio className="sm:col-span-2">
            <CampoData valor={em} onChange={setEm} max={soDia(new Date())} rotuloAria="Data do contrato" />
          </Campo>
          <Campo rotulo="Valor da carta">
            <CampoReais valor={carta} onChange={setCarta} placeholder="300.000" />
          </Campo>
          <Campo rotulo="Valor da parcela">
            <CampoReais valor={parcela} onChange={setParcela} placeholder="1.500" />
          </Campo>
          <Campo grupo rotulo="Situação" className="sm:col-span-2" dica={situacao === 'cancelado' ? 'Vira indicador e sai das campanhas.' : situacao === 'quitado' ? 'Termina as campanhas em que já estava, sem entrar em novas.' : undefined}>
            <Segmentado
              opcoes={[
                { id: 'ativo', rotulo: 'Ativo' },
                { id: 'quitado', rotulo: 'Quitado' },
                { id: 'cancelado', rotulo: 'Cancelado' },
              ]}
              valor={situacao}
              onChange={setSituacao}
            />
          </Campo>
          {encerrado && (
            <Campo grupo rotulo={situacao === 'quitado' ? 'Quitado em' : 'Cancelado em'} obrigatorio dica={fim && em && fim < em ? 'Não pode ser antes da contratação.' : undefined}>
              <CampoData valor={fim} onChange={setFim} max={soDia(new Date())} rotuloAria="Data do encerramento" />
            </Campo>
          )}
        </div>
      )}
    </Modal>
  )
}

/* ---------------- Exceções: dar um nível e liberar campanha ---------------- */

export function BotaoConcederNivel({ p }: { p: Parceiro }) {
  const { dados, concederNivel } = useLoja()
  const avisar = useAvisar()
  const pode = useAcesso('parceiros') === 'editar'
  const [aberto, setAberto] = useState(false)
  const [nivel, setNivel] = useState('')
  const [motivo, setMotivo] = useState('')
  const [salvando, setSalvando] = useState(false)
  const atual = nivelDoParceiro(dados, p.id).atual
  const acima = niveisOrdenados(dados.niveis).filter((n) => n.minFechadas > atual.minFechadas)
  if (!pode || !acima.length) return null
  return (
    <>
      <button className={`${link} mt-4`} onClick={() => setAberto(true)}>
        Dar um nível acima
      </button>
      <Modal
        aberto={aberto}
        onFechar={() => setAberto(false)}
        titulo="Dar um nível"
        subtitulo="Para uma negociação especial. Vale nos próximos contratos e não conta para campanhas."
        rodape={
          <>
            <Botao variante="secundario" onClick={() => setAberto(false)}>
              Cancelar
            </Botao>
            <Botao
              disabled={!nivel || !motivo.trim() || salvando}
              onClick={async () => {
                setSalvando(true)
                const deu = await concederNivel(p.id, nivel, motivo.trim())
                setSalvando(false)
                if (!deu) return
                avisar('Nível concedido')
                setAberto(false)
                setNivel('')
                setMotivo('')
              }}
            >
              {salvando ? 'Salvando…' : 'Dar nível'}
            </Botao>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Campo grupo rotulo="Nível" obrigatorio>
            <Selecao opcoes={acima.map((n) => ({ id: n.id, rotulo: n.nome, detalhe: `${reais(n.valorPor100k)} a cada R$ 100 mil` }))} valor={nivel} onChange={setNivel} placeholder="Escolher nível" rotuloAria="Nível" />
          </Campo>
          <Campo rotulo="Motivo" obrigatorio>
            <input className="campo" value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ex.: veio de outra administradora com carteira própria" />
          </Campo>
        </div>
      </Modal>
    </>
  )
}

/** Indicador não vê campanhas. Aqui o Raul abre uma só para ele. */
export function CampanhasLiberadas({ p }: { p: Parceiro }) {
  const { dados, liberarCampanha } = useLoja()
  const pode = useAcesso('parceiros') === 'editar'
  const abertas = dados.campanhas.filter((c) => ['ativa', 'agendada'].includes(statusCampanha(c)))
  if (!pode || (p.clienteDesde && p.consorcio !== 'cancelado') || !abertas.length) return null
  return (
    <Card className="p-5">
      <p className="text-[13px] font-medium text-dim">Campanhas liberadas</p>
      <p className="mt-1 mb-3 text-[12.5px] text-dim">Exceção para um indicador em negociação.</p>
      <div className="flex flex-col gap-3">
        {abertas.map((c) => (
          <Marcador key={c.id} marcado={p.campanhasLiberadas.includes(c.id)} onChange={(v) => void liberarCampanha(p.id, c.id, v)}>
            <span className="block font-semibold text-ink">{c.premio}</span>
            <span className="block text-[12.5px] text-dim">{c.nome}</span>
          </Marcador>
        ))}
      </div>
    </Card>
  )
}
