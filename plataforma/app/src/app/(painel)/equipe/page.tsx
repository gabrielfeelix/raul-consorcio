'use client'

import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Avatar, Botao, Campo, Card, Modal, PageHeader, Segmentado } from '@/components/ds'
import { useAvisar } from '@/components/ds/Avisos'
import { useLoja, usePodeEditarPrograma } from '@/lib/loja'
import type { Usuario } from '@/lib/tipos'

const FUNCOES = [
  { id: 'equipe' as const, rotulo: 'Equipe' },
  { id: 'admin' as const, rotulo: 'Administrador' },
]

const PODE: Record<Usuario['funcao'], string[]> = {
  admin: ['Tudo da equipe', 'Edita níveis, comissões e prazos', 'Cria campanhas', 'Gerencia a equipe'],
  equipe: ['Vê e move indicações no quadro', 'Fala com os parceiros', 'Registra fechamentos e pagamentos', 'Vê relatórios'],
}

export default function Equipe() {
  const { dados, salvarUsuario, removerUsuario } = useLoja()
  const admin = usePodeEditarPrograma()
  const avisar = useAvisar()
  const [editando, setEditando] = useState<Usuario | 'novo' | null>(null)
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [funcao, setFuncao] = useState<Usuario['funcao']>('equipe')

  if (!admin) return <p className="py-10 text-center text-[14px] text-dim">Só o administrador gerencia a equipe.</p>

  const abrir = (u: Usuario | 'novo') => {
    setEditando(u)
    setNome(u === 'novo' ? '' : u.nome)
    setEmail(u === 'novo' ? '' : u.email)
    setFuncao(u === 'novo' ? 'equipe' : u.funcao)
  }

  return (
    <>
      <PageHeader
        title="Equipe"
        subtitle="Quem usa a plataforma do lado do Raul e o que cada um pode fazer."
        actions={
          <Botao variante="marca" tamanho="lg" onClick={() => abrir('novo')}>
            <Plus /> Adicionar pessoa
          </Botao>
        }
      />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {(dados.usuarios ?? []).map((u) => (
          <Card key={u.id} className="flex flex-col items-center p-6 text-center">
            <Avatar nome={u.funcao === 'admin' ? 'Raul Carvalho' : u.nome} tamanho={56} />
            <p className="mt-3 font-title text-[18px] font-bold">{u.funcao === 'admin' && u.nome === 'Raul' ? 'Raul Carvalho' : u.nome}</p>
            <p className="text-[12.5px] text-dim">{u.email}</p>
            <span className="mt-2 rounded-full bg-sunken-2 px-2.5 py-1 text-[11.5px] font-semibold text-soft">{u.funcao === 'admin' ? 'Administrador' : 'Equipe'}</span>
            <ul className="mt-4 flex flex-col gap-1 text-[12.5px] text-soft">
              {PODE[u.funcao].map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
            <Botao variante="secundario" className="mt-5" onClick={() => abrir(u)}>
              Editar
            </Botao>
          </Card>
        ))}
      </div>

      <Modal
        aberto={!!editando}
        onFechar={() => setEditando(null)}
        titulo={editando === 'novo' ? 'Adicionar pessoa' : 'Editar pessoa'}
        largura={460}
        rodape={
          <>
            {editando && editando !== 'novo' && editando.funcao !== 'admin' && (
              <Botao
                variante="perigo"
                className="mr-auto"
                onClick={() => {
                  removerUsuario(editando.id)
                  setEditando(null)
                }}
              >
                Remover
              </Botao>
            )}
            <Botao variante="secundario" onClick={() => setEditando(null)}>
              Cancelar
            </Botao>
            <Botao
              variante="marca"
              disabled={!nome.trim() || !email.includes('@')}
              onClick={() => {
                salvarUsuario({ id: editando === 'novo' ? undefined : editando?.id, nome: nome.trim(), email: email.trim().toLowerCase(), funcao })
                avisar('Equipe atualizada')
                setEditando(null)
              }}
            >
              Salvar
            </Botao>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Campo rotulo="Nome" obrigatorio>
            <input className="campo" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Lorena" />
          </Campo>
          <Campo rotulo="E-mail de acesso" obrigatorio>
            <input className="campo" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nome@raulconsorcios.com.br" />
          </Campo>
          <Campo rotulo="Função" grupo dica={PODE[funcao].join(' · ')}>
            <Segmentado opcoes={FUNCOES} valor={funcao} onChange={setFuncao} />
          </Campo>
        </div>
      </Modal>
    </>
  )
}
