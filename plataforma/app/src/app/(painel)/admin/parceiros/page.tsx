'use client'

import { useState } from 'react'
import { Eye, EyeOff, Pencil, Search } from 'lucide-react'
import { Avatar, Botao, Campo, Card, Marcador, Medalha, PainelLateral, PontoStatus, Segmentado, Tabela, type Coluna, type TomStatus } from '@/components/ds'
import { useAvisar } from '@/components/ds/Avisos'
import { useLoja } from '@/lib/loja'
import { haQuanto, nivelDoParceiro } from '@/lib/regras'
import { ConviteAcoes } from '@/components/parceiros/Convite'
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
  const { dados, atualizarParceiro, mudarAcesso } = useLoja()
  const avisar = useAvisar()
  const [email, setEmail] = useState(parceiro.email)
  const [senha, setSenha] = useState('')
  const [ver, setVer] = useState(false)
  const [bloqueado, setBloqueado] = useState(!!parceiro.bloqueado)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const atual = dados.parceiros.find((p) => p.id === parceiro.id) ?? parceiro

  async function salvar() {
    const e = email.trim().toLowerCase()
    if (!/^\S+@\S+\.\S+$/.test(e)) return setErro('Confira o e-mail.')
    if (senha && senha.length < 8) return setErro('A senha precisa de pelo menos 8 caracteres.')
    setErro('')
    setSalvando(true)
    const deu = (e === parceiro.email && !senha) || (await mudarAcesso(parceiro.id, { email: e, senha: senha || undefined }))
    const deu2 = deu && (bloqueado === !!parceiro.bloqueado || (await atualizarParceiro(parceiro.id, { bloqueado })))
    setSalvando(false)
    if (!deu2) return
    avisar('Acesso atualizado')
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
          <Botao variante="marca" onClick={salvar} disabled={salvando}>
            {salvando ? 'Salvando…' : 'Salvar'}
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
        {atual.status === 'ativo' && (
        <Campo rotulo="Nova senha" dica="Deixe em branco para manter a senha atual.">
          <span className="relative">
            <input className="campo pr-10 font-mono" type={ver ? 'text' : 'password'} value={senha} onChange={(e) => setSenha(e.target.value)} placeholder="••••••••" />
            <button type="button" onClick={() => setVer(!ver)} aria-label={ver ? 'Esconder senha' : 'Mostrar senha'} className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-faint hover:text-ink">
              {ver ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </span>
        </Campo>
        )}
        {atual.status === 'convidado' && (
          <div className="rounded-[14px] bg-sunken p-4">
            <p className="mb-3 text-[13px] font-semibold text-ink">Convite</p>
            <ConviteAcoes p={atual} />
          </div>
        )}
        <div className="rounded-[14px] p-4 ring-1 ring-line ring-inset">
          <Marcador marcado={bloqueado} onChange={setBloqueado}>
            <span className="block font-semibold text-ink">Bloquear acesso</span>
            <span className="block text-[12.5px] text-dim">O parceiro não entra mais. As indicações e bonificações dele continuam valendo.</span>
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
        <p className="mt-1 text-[13px] text-dim">Troque o e-mail de login ou a senha, gere o link do convite e bloqueie quem não deve mais entrar. Os dados de cadastro ficam em Parceiros.</p>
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
