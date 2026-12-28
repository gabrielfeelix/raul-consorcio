'use client'

import { useState } from 'react'
import { Eye, EyeOff, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { Avatar, Botao, BotaoIcone, Campo, Card, Marcador, Modal, PainelLateral, PontoStatus, Segmentado, Tabela, type Coluna } from '@/components/ds'
import { useAvisar } from '@/components/ds/Avisos'
import { useLoja, useUsuarioAtual } from '@/lib/loja'
import { FUNCOES } from '@/lib/regras'
import type { Funcao, Usuario } from '@/lib/tipos'

const ROTULO_FUNCAO = Object.fromEntries(FUNCOES.map((f) => [f.id, f.rotulo])) as Record<Funcao, string>

function gerarSenha() {
  const c = 'abcdefghjkmnpqrstuvwxyz23456789'
  return Array.from(crypto.getRandomValues(new Uint32Array(12)), (n) => c[n % c.length]).join('')
}

/** Cria e edita quem usa o lado do Raul: login (e-mail), senha, função e se está ativo. */
function PainelUsuario({ usuario, aberto, onFechar }: { usuario?: Usuario; aberto: boolean; onFechar: () => void }) {
  const { dados, salvarUsuario, removerUsuario } = useLoja()
  const eu = useUsuarioAtual()
  const avisar = useAvisar()
  const [nome, setNome] = useState(usuario?.nome ?? '')
  const [email, setEmail] = useState(usuario?.email ?? '')
  const [senha, setSenha] = useState(usuario ? '' : gerarSenha())
  const [verSenha, setVerSenha] = useState(!usuario)
  const [funcao, setFuncao] = useState<Funcao>(usuario?.funcao ?? 'equipe')
  const [ativo, setAtivo] = useState(usuario?.ativo ?? true)
  const [erro, setErro] = useState('')
  const [confirmando, setConfirmando] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const souEu = usuario?.id === eu.id
  const ultimoAdmin = usuario?.funcao === 'admin' && dados.usuarios.filter((u) => u.funcao === 'admin' && u.ativo).length <= 1

  async function salvar() {
    const e = email.trim().toLowerCase()
    if (!nome.trim()) return setErro('Informe o nome.')
    if (!/^\S+@\S+\.\S+$/.test(e)) return setErro('O login é o e-mail: confira se está certo.')
    if (dados.usuarios.some((u) => u.email === e && u.id !== usuario?.id)) return setErro('Já existe um usuário com esse e-mail.')
    if (!usuario && senha.length < 8) return setErro('A senha precisa de pelo menos 8 caracteres.')
    if (usuario && senha && senha.length < 8) return setErro('A nova senha precisa de pelo menos 8 caracteres.')
    if (ultimoAdmin && (funcao !== 'admin' || !ativo)) return setErro('Precisa ficar pelo menos um administrador ativo.')
    setErro('')
    setSalvando(true)
    const deu = await salvarUsuario({ id: usuario?.id, nome: nome.trim(), email: e, funcao, ativo, senha: senha || undefined })
    setSalvando(false)
    if (!deu) return
    avisar?.(usuario ? 'Usuário salvo' : `Acesso criado para ${nome.trim().split(' ')[0]}`)
    onFechar()
  }

  return (
    <PainelLateral
      aberto={aberto}
      onFechar={onFechar}
      titulo={usuario ? usuario.nome : 'Novo usuário'}
      subtitulo={usuario ? usuario.email : 'A pessoa entra com o e-mail e a senha que você definir aqui.'}
      rodape={
        <>
          {usuario && !souEu && !ultimoAdmin && (
            <Botao variante="perigo" className="mr-auto" onClick={() => setConfirmando(true)}>
              <Trash2 /> Excluir
            </Botao>
          )}
          <Botao variante="secundario" onClick={onFechar}>
            Cancelar
          </Botao>
          <Botao variante="marca" onClick={salvar} disabled={salvando}>
            {salvando ? 'Salvando…' : usuario ? 'Salvar' : 'Criar acesso'}
          </Botao>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <Campo rotulo="Nome" obrigatorio>
          <input className="campo" autoFocus value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Lorena Souza" />
        </Campo>
        <Campo rotulo="Login (e-mail)" obrigatorio>
          <input className="campo" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nome@raulconsorcio.com.br" />
        </Campo>
        <Campo rotulo={usuario ? 'Nova senha' : 'Senha'} obrigatorio={!usuario} dica={usuario ? 'Deixe em branco para manter a senha atual.' : 'Mande a senha para a pessoa. Ela pode trocar depois.'}>
          <span className="flex gap-2">
            <span className="relative flex-1">
              <input className="campo pr-10 font-mono" type={verSenha ? 'text' : 'password'} value={senha} onChange={(e) => setSenha(e.target.value)} placeholder={usuario ? '••••••••' : ''} />
              <button type="button" onClick={() => setVerSenha(!verSenha)} aria-label={verSenha ? 'Esconder senha' : 'Mostrar senha'} className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md text-faint hover:text-ink">
                {verSenha ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </span>
            <BotaoIcone
              rotulo="Gerar senha"
              onClick={() => {
                setSenha(gerarSenha())
                setVerSenha(true)
              }}
              className="h-[42px] w-[42px]"
            >
              <RefreshCw />
            </BotaoIcone>
          </span>
        </Campo>
        <Campo rotulo="Função (nível de acesso)" grupo dica={FUNCOES.find((f) => f.id === funcao)?.descricao + '. O detalhe fica em Permissões.'}>
          <Segmentado opcoes={FUNCOES.map((f) => ({ id: f.id, rotulo: f.rotulo }))} valor={funcao} onChange={setFuncao} />
        </Campo>
        <div className="rounded-[14px] bg-sunken p-4">
          <Marcador marcado={ativo} onChange={setAtivo}>
            <span className="block font-semibold text-ink">Acesso ativo</span>
            <span className="block text-[12.5px] text-dim">Desmarque para bloquear a entrada sem apagar o histórico.</span>
          </Marcador>
        </div>
        {erro && <p className="text-[13px] font-medium text-danger">{erro}</p>}
      </div>
      <Modal
        aberto={confirmando}
        onFechar={() => setConfirmando(false)}
        titulo={`Excluir ${usuario?.nome}?`}
        subtitulo="A pessoa perde o acesso na hora. Se for só uma pausa, prefira desativar."
        largura={440}
        rodape={
          <>
            <Botao variante="secundario" onClick={() => setConfirmando(false)}>
              Cancelar
            </Botao>
            <Botao
              variante="perigo"
              onClick={async () => {
                if (!usuario || !(await removerUsuario(usuario.id))) return
                avisar?.('Usuário excluído')
                setConfirmando(false)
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

export default function Usuarios() {
  const { dados } = useLoja()
  const eu = useUsuarioAtual()
  const [editando, setEditando] = useState<Usuario | 'novo' | null>(null)
  const usuarios = [...(dados.usuarios ?? [])].sort((a, b) => Number(b.ativo) - Number(a.ativo) || a.nome.localeCompare(b.nome))

  const colunas: Coluna<Usuario>[] = [
    {
      id: 'nome',
      rotulo: 'Pessoa',
      render: (u) => (
        <span className="flex items-center gap-3">
          <Avatar nome={u.nome} tamanho={34} />
          <span className="min-w-0">
            <span className="block font-semibold text-ink">
              {u.nome} {u.id === eu.id && <span className="ml-1 text-[12px] font-medium text-faint">(você)</span>}
            </span>
            <span className="block text-[12.5px] text-dim">{u.email}</span>
          </span>
        </span>
      ),
    },
    { id: 'funcao', rotulo: 'Função', render: (u) => <span className="font-medium text-ink">{ROTULO_FUNCAO[u.funcao]}</span> },
    { id: 'status', rotulo: 'Status', render: (u) => <PontoStatus tom={u.ativo ? 'ok' : 'neutro'}>{u.ativo ? 'Ativo' : 'Desativado'}</PontoStatus> },
    {
      id: 'acoes',
      rotulo: '',
      alinhar: 'dir',
      render: () => (
        <span className="inline-flex h-8 items-center gap-1.5 rounded-[10px] px-2.5 text-[12.5px] font-semibold text-dim group-hover:bg-panel group-hover:text-ink">
          <Pencil className="h-3.5 w-3.5" /> Editar
        </span>
      ),
    },
  ]

  return (
    <>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3 px-1">
        <div>
          <h2 className="font-title text-[18px] font-semibold">
            Usuários <span className="ml-1 text-faint">{usuarios.length}</span>
          </h2>
          <p className="mt-1 text-[13px] text-dim">Quem usa a plataforma do lado do Raul. Ao criar, escolha a função: ela define o que a pessoa vê e edita.</p>
        </div>
        <Botao variante="marca" tamanho="lg" onClick={() => setEditando('novo')}>
          <Plus /> Novo usuário
        </Botao>
      </div>
      <Card className="pt-4 pb-2">
        <Tabela colunas={colunas} linhas={usuarios} chave={(u) => u.id} onLinha={(u) => setEditando(u)} />
      </Card>
      {editando && <PainelUsuario key={editando === 'novo' ? 'novo' : editando.id} usuario={editando === 'novo' ? undefined : editando} aberto onFechar={() => setEditando(null)} />}
    </>
  )
}
