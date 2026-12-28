import { admin, adminDoPedido, erro, SENHA_MINIMA, senhaValida } from '@/lib/servidor'

/** Logins da equipe. Só o administrador cria, muda e exclui. */

const FUNCOES = ['admin', 'equipe', 'financeiro']
const SENHA_CURTA = `A senha precisa de pelo menos ${SENHA_MINIMA} caracteres.`

async function preparar(req: Request) {
  const db = admin()
  const eu = await adminDoPedido(req, db)
  const corpo = (await req.json().catch(() => ({}))) as { id?: string; nome?: string; email?: string; funcao?: string; ativo?: boolean; senha?: string }
  return { db, eu, corpo }
}

function conferir(c: { nome?: string; email?: string; funcao?: string }) {
  if (typeof c.nome !== 'string' || !c.nome.trim()) return 'Informe o nome.'
  if (typeof c.email !== 'string' || !/^\S+@\S+\.\S+$/.test(c.email.trim())) return 'Confira o e-mail.'
  if (!c.funcao || !FUNCOES.includes(c.funcao)) return 'Escolha a função.'
}

export async function POST(req: Request) {
  const { db, eu, corpo } = await preparar(req)
  if (!eu) return erro('Só o administrador cria usuários.', 403)
  const problema = conferir(corpo)
  if (problema) return erro(problema)
  if (!senhaValida(corpo.senha)) return erro(SENHA_CURTA)
  const email = corpo.email!.trim().toLowerCase()
  const { data, error } = await db.auth.admin.createUser({ email, password: corpo.senha, email_confirm: true })
  if (error) return erro(error.code === 'email_exists' ? 'Já existe um acesso com este e-mail.' : 'Não deu para criar o acesso.')
  const r = await db.from('equipe').insert({ id: data.user.id, nome: corpo.nome!.trim(), email, funcao: corpo.funcao, ativo: corpo.ativo !== false })
  if (r.error) {
    await db.auth.admin.deleteUser(data.user.id)
    return erro('Não deu para criar o acesso.')
  }
  return Response.json({ ok: true })
}

export async function PATCH(req: Request) {
  const { db, eu, corpo } = await preparar(req)
  if (!eu) return erro('Só o administrador muda usuários.', 403)
  const problema = conferir(corpo)
  if (problema) return erro(problema)
  if (corpo.senha && !senhaValida(corpo.senha)) return erro(SENHA_CURTA)
  // o id precisa ser da equipe: por aqui não se troca a senha de um parceiro
  const { data: alvo } = await db.from('equipe').select('id, email').eq('id', corpo.id ?? '').maybeSingle()
  if (!alvo) return erro('Usuário não encontrado.', 404)
  const email = corpo.email!.trim().toLowerCase()
  const r = await db.from('equipe').update({ nome: corpo.nome!.trim(), funcao: corpo.funcao, ativo: corpo.ativo !== false }).eq('id', alvo.id)
  if (r.error) return erro(r.error.code === 'P0001' ? r.error.message : 'Não deu para salvar.')
  if (corpo.senha || email !== alvo.email) {
    const u = await db.auth.admin.updateUserById(alvo.id, { ...(corpo.senha ? { password: corpo.senha } : {}), ...(email !== alvo.email ? { email, email_confirm: true } : {}) })
    if (u.error) return erro(u.error.code === 'email_exists' ? 'Já existe um acesso com este e-mail.' : 'O nome e a função foram salvos, mas o e-mail ou a senha não.')
    if (email !== alvo.email) await db.from('equipe').update({ email }).eq('id', alvo.id)
  }
  return Response.json({ ok: true })
}

export async function DELETE(req: Request) {
  const { db, eu, corpo } = await preparar(req)
  if (!eu) return erro('Só o administrador exclui usuários.', 403)
  if (corpo.id === eu) return erro('Você não pode excluir o próprio acesso.')
  const { data, error } = await db.from('equipe').delete().eq('id', corpo.id ?? '').select('id')
  if (error) return erro(error.code === 'P0001' ? error.message : 'Não deu para excluir.')
  if (!data.length) return erro('Usuário não encontrado.', 404)
  await db.auth.admin.deleteUser(data[0].id)
  return Response.json({ ok: true })
}
