'use client'

import { useState } from 'react'
import { Copy, Eye, EyeOff, Pencil, Search, Send } from 'lucide-react'
import { Avatar, Botao, Campo, Card, Marcador, Medalha, PainelLateral, PontoStatus, Segmentado, Tabela, type Coluna, type TomStatus } from '@/components/ds'
import { useAvisar } from '@/components/ds/Avisos'
import { useLoja } from '@/lib/loja'
import { haQuanto, nivelDoParceiro, statusCampanha, toleranciaDias } from '@/lib/regras'
import { CampoData } from '@/components/ds/controles'
import type { Parceiro } from '@/lib/tipos'

type Situacao = 'ativo' | 'convite' | 'bloqueado'

function situacao(p: Parceiro): Situacao {
  if (p.bloqueado) return 'bloqueado'
  return p.status === 'ativo' ? 'ativo' : 'convite'
}
const ROTULO: Record<Situacao, { texto: string; tom: TomStatus }> = {
  ativo: { texto: 'Acesso ativo', tom: 'ok' },
  convite: { texto: 'Convite pendente', tom: 'aviso' },
  bloqueado: { texto: 'Bloqueado', tom: 'neutro' },
}

/** Dados de acesso de um parceiro: e-mail de login, senha, bloqueio e convite. */
function PainelAcesso({ parceiro, aberto, onFechar }: { parceiro: Parceiro; aberto: boolean; onFechar: () => void }) {
  const { dados, atualizarParceiro, reenviarConvite } = useLoja()
  const avisar = useAvisar()
  const [email, setEmail] = useState(parceiro.email)
  const [senha, setSenha] = useState('')
  const [ver, setVer] = useState(false)
  const [bloqueado, setBloqueado] = useState(!!parceiro.bloqueado)
  const [erro, setErro] = useState('')
  // consórcio e campanhas (regras do Raul, 14/12/2026)
  const [consorcio, setConsorcio] = useState<'ativo' | 'cancelado' | 'quitado'>(parceiro.consorcio ?? 'ativo')
  const [encerradoEm, setEncerradoEm] = useState(parceiro.consorcioEncerradoEm?.slice(0, 10) ?? '')
  const [vencida, setVencida] = useState(parceiro.parcelaVencidaDesde?.slice(0, 10) ?? '')
  const [inadimplencias, setInadimplencias] = useState(parceiro.inadimplencias ?? [])
  const [liberadas, setLiberadas] = useState<string[]>(parceiro.campanhasLiberadas ?? [])
  const ehCliente = !!parceiro.clienteDesde
  const emAndamento = (dados.campanhas ?? []).filter((c) => statusCampanha(c) !== 'encerrada')
  const diasAtraso = vencida ? Math.max(0, Math.round((Date.now() - new Date(vencida).getTime()) / 86_400_000)) : 0
  const tol = toleranciaDias(dados)
  const atual = dados.parceiros.find((p) => p.id === parceiro.id) ?? parceiro
  const link = typeof window !== 'undefined' ? `${window.location.origin}/convite/${atual.convite}` : `/convite/${atual.convite}`
  const ultimoConvite = (dados.emails ?? []).find((e) => e.parceiroId === parceiro.id && e.assunto.startsWith('Convite'))

  function salvar() {
    const e = email.trim().toLowerCase()
    if (!/^\S+@\S+\.\S+$/.test(e)) return setErro('Confira o e-mail.')
    if (dados.parceiros.some((p) => p.email === e && p.id !== parceiro.id)) return setErro('Outro parceiro já usa esse e-mail.')
    if (senha && senha.length < 6) return setErro('A senha precisa de pelo menos 6 caracteres.')
    if (ehCliente && consorcio !== 'ativo' && !encerradoEm) return setErro(`Informe a data ${consorcio === 'quitado' ? 'da quitação' : 'do cancelamento'}.`)
    atualizarParceiro(parceiro.id, {
      email: e,
      bloqueado,
      ...(senha ? { senha } : {}),
      consorcio: ehCliente ? consorcio : undefined,
      consorcioEncerradoEm: ehCliente && consorcio !== 'ativo' ? encerradoEm : undefined,
      parcelaVencidaDesde: ehCliente && consorcio === 'ativo' && vencida ? vencida : undefined,
      inadimplencias,
      campanhasLiberadas: liberadas,
    })
    avisar?.('Acesso atualizado')
    onFechar()
  }

  return (
    <PainelLateral
      aberto={aberto}
      onFechar={onFechar}
      titulo={parceiro.nome}
      subtitulo="Dados de acesso à área do parceiro."
      rodape={
        <>
          <Botao variante="secundario" onClick={onFechar}>
            Cancelar
          </Botao>
          <Botao variante="marca" onClick={salvar}>
            Salvar
          </Botao>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <div className="flex items-center gap-3 rounded-[14px] bg-sunken p-4">
          <Avatar nome={parceiro.nome} tamanho={40} foto={parceiro.foto} />
          <span className="min-w-0 flex-1">
            <PontoStatus tom={ROTULO[situacao(atual)].tom}>{ROTULO[situacao(atual)].texto}</PontoStatus>
            <span className="mt-0.5 block text-[12.5px] text-dim">{parceiro.cidade}</span>
          </span>
          <Medalha nivel={nivelDoParceiro(dados, parceiro.id).atual} />
        </div>
        <Campo rotulo="Login (e-mail)" obrigatorio>
          <input className="campo" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Campo>
        <Campo rotulo="Nova senha" dica={atual.status === 'ativo' ? 'Deixe em branco para manter a senha atual.' : 'O parceiro ainda não criou a senha. Você pode definir uma aqui ou reenviar o convite.'}>
          <span className="relative">
            <input className="campo pr-10 font-mono" type={ver ? 'text' : 'password'} value={senha} onChange={(e) => setSenha(e.target.value)} placeholder="••••••••" />
            <button type="button" onClick={() => setVer(!ver)} aria-label={ver ? 'Esconder senha' : 'Mostrar senha'} className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-faint hover:text-ink">
              {ver ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </span>
        </Campo>
        <div className="rounded-[14px] bg-sunken p-4">
          <p className="text-[13px] font-semibold text-ink">Convite</p>
          <p className="mt-1 text-[12.5px] text-dim">{ultimoConvite ? `Último envio ${haQuanto(ultimoConvite.em)}.` : 'O link abaixo cria o acesso do parceiro.'} Reenviar gera um link novo e invalida o anterior.</p>
          <p className="mt-3 truncate rounded-[10px] bg-panel px-3 py-2 font-mono text-[12px] text-soft">{link}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Botao
              tamanho="sm"
              variante="secundario"
              className="bg-panel"
              onClick={() => {
                navigator.clipboard?.writeText(link)
                avisar?.('Link copiado')
              }}
            >
              <Copy /> Copiar link
            </Botao>
            <Botao
              tamanho="sm"
              variante="secundario"
              className="bg-panel"
              onClick={() => {
                reenviarConvite(parceiro.id)
                avisar?.(`Convite reenviado para ${email}`)
              }}
            >
              <Send /> Reenviar convite
            </Botao>
          </div>
        </div>
        {ehCliente ? (
          <div className="flex flex-col gap-4 rounded-[14px] bg-sunken p-4">
            <div>
              <p className="text-[13px] font-semibold text-ink">Consórcio do parceiro</p>
              <p className="mt-1 text-[12.5px] text-dim">Cancelado: vira indicador e sai das campanhas. Quitado: termina as campanhas em que já estava, sem entrar em novas.</p>
            </div>
            <Segmentado
              opcoes={[
                { id: 'ativo', rotulo: 'Ativo' },
                { id: 'quitado', rotulo: 'Quitado' },
                { id: 'cancelado', rotulo: 'Cancelado' },
              ]}
              valor={consorcio}
              onChange={setConsorcio}
            />
            {consorcio !== 'ativo' && (
              <Campo rotulo={consorcio === 'quitado' ? 'Data da quitação' : 'Data do cancelamento'} obrigatorio>
                <CampoData valor={encerradoEm} onChange={setEncerradoEm} rotuloAria="Data" />
              </Campo>
            )}
            {consorcio === 'ativo' && (
              <Campo rotulo="Parcela em atraso desde" dica={vencida ? (diasAtraso > tol ? `${diasAtraso} dias de atraso: passou da tolerância de ${tol} dias. As indicações deste período não contam nas campanhas.` : `${diasAtraso} dias de atraso, dentro da tolerância de ${tol} dias.`) : 'Vazio = em dia. Marque o vencimento da parcela atrasada.'}>
                <span className="flex items-center gap-2">
                  <CampoData valor={vencida} onChange={setVencida} rotuloAria="Vencimento da parcela em atraso" className="flex-1" />
                  {vencida && (
                    <Botao
                      tamanho="sm"
                      variante="secundario"
                      className="bg-panel"
                      onClick={() => {
                        // regularizou: o período fica guardado para não contar retroativamente
                        setInadimplencias([...inadimplencias, { de: vencida, ate: new Date().toISOString().slice(0, 10) }])
                        setVencida('')
                      }}
                    >
                      Regularizar
                    </Botao>
                  )}
                </span>
              </Campo>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-3 rounded-[14px] bg-sunken p-4">
            <div>
              <p className="text-[13px] font-semibold text-ink">Campanhas liberadas (exceção)</p>
              <p className="mt-1 text-[12.5px] text-dim">Indicador não vê campanhas. Durante uma negociação, você pode liberar uma campanha em andamento só para ele.</p>
            </div>
            {emAndamento.length === 0 && <p className="text-[12.5px] text-faint">Nenhuma campanha em andamento.</p>}
            {emAndamento.map((c) => (
              <Marcador key={c.id} marcado={liberadas.includes(c.id)} onChange={(v) => setLiberadas(v ? [...liberadas, c.id] : liberadas.filter((x) => x !== c.id))}>
                <span className="block font-semibold text-ink">{c.premio}</span>
                <span className="block text-[12.5px] text-dim">{c.nome}</span>
              </Marcador>
            ))}
          </div>
        )}
        <div className="rounded-[14px] p-4 ring-1 ring-line ring-inset">
          <Marcador marcado={bloqueado} onChange={setBloqueado}>
            <span className="block font-semibold text-ink">Bloquear acesso</span>
            <span className="block text-[12.5px] text-dim">O parceiro não entra mais. As indicações e comissões dele continuam valendo.</span>
          </Marcador>
        </div>
        {erro && <p className="text-[13px] font-medium text-danger">{erro}</p>}
      </div>
    </PainelLateral>
  )
}

export default function AdminParceiros() {
  const { dados } = useLoja()
  const [q, setQ] = useState('')
  const [filtro, setFiltro] = useState<Situacao | 'todos'>('todos')
  const [editando, setEditando] = useState<Parceiro | null>(null)
  const t = q.trim().toLowerCase()
  const lista = dados.parceiros.filter((p) => (filtro === 'todos' || situacao(p) === filtro) && (!t || p.nome.toLowerCase().includes(t) || p.email.includes(t))).sort((a, b) => a.nome.localeCompare(b.nome))
  const conta = (s: Situacao) => dados.parceiros.filter((p) => situacao(p) === s).length

  const colunas: Coluna<Parceiro>[] = [
    {
      id: 'parceiro',
      rotulo: 'Parceiro',
      render: (p) => (
        <span className="flex items-center gap-3">
          <Avatar nome={p.nome} tamanho={34} foto={p.foto} />
          <span className="min-w-0">
            <span className="block font-semibold text-ink">{p.nome}</span>
            <span className="block text-[12.5px] text-dim">{p.email}</span>
          </span>
        </span>
      ),
    },
    { id: 'nivel', rotulo: 'Nível', render: (p) => <Medalha nivel={nivelDoParceiro(dados, p.id).atual} /> },
    { id: 'situacao', rotulo: 'Acesso', render: (p) => <PontoStatus tom={ROTULO[situacao(p)].tom}>{ROTULO[situacao(p)].texto}</PontoStatus> },
    { id: 'desde', rotulo: 'Parceiro desde', render: (p) => haQuanto(p.desde).replace('há ', '') },
    {
      id: 'acoes',
      rotulo: '',
      alinhar: 'dir',
      render: () => (
        <span className="inline-flex h-8 items-center gap-1.5 rounded-[10px] px-2.5 text-[12.5px] font-semibold text-dim group-hover:bg-panel group-hover:text-ink">
          <Pencil className="h-3.5 w-3.5" /> Acesso
        </span>
      ),
    },
  ]

  return (
    <>
      <div className="mb-4 px-1">
        <h2 className="font-title text-[18px] font-semibold">
          Acesso dos parceiros <span className="ml-1 text-faint">{dados.parceiros.length}</span>
        </h2>
        <p className="mt-1 text-[13px] text-dim">Troque o e-mail de login ou a senha, reenvie o convite e bloqueie quem não deve mais entrar. Os dados de cadastro ficam em Parceiros.</p>
      </div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Segmentado
          opcoes={[
            { id: 'todos' as const, rotulo: `Todos ${dados.parceiros.length}` },
            { id: 'ativo' as const, rotulo: `Ativos ${conta('ativo')}` },
            { id: 'convite' as const, rotulo: `Convite pendente ${conta('convite')}` },
            { id: 'bloqueado' as const, rotulo: `Bloqueados ${conta('bloqueado')}` },
          ]}
          valor={filtro}
          onChange={setFiltro}
        />
        <span className="relative w-full sm:w-[260px]">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-faint" />
          <input className="campo pl-9" placeholder="Buscar por nome ou e-mail" value={q} onChange={(e) => setQ(e.target.value)} />
        </span>
      </div>
      <Card className="pt-4 pb-2">
        <Tabela colunas={colunas} linhas={lista} chave={(p) => p.id} onLinha={(p) => setEditando(p)} vazio={<p className="py-10 text-center text-[13.5px] text-dim">Nenhum parceiro encontrado.</p>} />
      </Card>
      {editando && <PainelAcesso key={editando.id} parceiro={editando} aberto onFechar={() => setEditando(null)} />}
    </>
  )
}
