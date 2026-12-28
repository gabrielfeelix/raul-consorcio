import { admin, adminDoPedido, erro, SENHA_MINIMA, senhaValida } from '@/lib/servidor'

/** Login do parceiro: trocar e-mail ou senha e excluir. Só o administrador. */

async function preparar(req: Request) {
  const db = admin()
  const eu = await adminDoPedido(req, db)
  const corpo = (await req.json().catch(() => ({}))) as { id?: string; email?: string; senha?: string }
  const { data: alvo } = eu ? await db.from('parceiros').select('id, email, usuario_id').eq('id', String(corpo.id ?? '')).maybeSingle() : { data: null }
  return { db, eu, corpo, alvo }
}

export async function PATCH(req: Request) {
  const { db, eu, corpo, alvo } = await preparar(req)
  if (!eu) return erro('Só o administrador muda o acesso do parceiro.', 403)
  if (!alvo) return erro('Parceiro não encontrado.', 404)
  const email = typeof corpo.email === 'string' ? corpo.email.trim().toLowerCase() : alvo.email
  if (!/^\S+@\S+\.\S+$/.test(email)) return erro('Confira o e-mail.')
  if (corpo.senha && !senhaValida(corpo.senha)) return erro(`A senha precisa de pelo menos ${SENHA_MINIMA} caracteres.`)
  if (corpo.senha && !alvo.usuario_id) return erro('Este parceiro ainda não aceitou o convite. Envie o link para ele criar a senha.')
  const mudouEmail = email !== alvo.email
  if (mudouEmail) {
    const r = await db.from('parceiros').update({ email }).eq('id', alvo.id)
    if (r.error) return erro(r.error.code === '23505' ? 'Outro parceiro já usa esse e-mail.' : 'Não deu para salvar.')
  }
  if (alvo.usuario_id && (mudouEmail || corpo.senha)) {
    const u = await db.auth.admin.updateUserById(alvo.usuario_id, { ...(mudouEmail ? { email, email_confirm: true } : {}), ...(corpo.senha ? { password: corpo.senha } : {}) })
    if (u.error) {
      if (mudouEmail) await db.from('parceiros').update({ email: alvo.email }).eq('id', alvo.id)
      return erro(u.error.code === 'email_exists' ? 'Já existe um acesso com este e-mail.' : 'Não deu para salvar.')
    }
  }
  return Response.json({ ok: true })
}

export async function DELETE(req: Request) {
  const { db, eu, alvo } = await preparar(req)
  if (!eu) return erro('Só o administrador exclui parceiros.', 403)
  if (!alvo) return erro('Parceiro não encontrado.', 404)
  const { error } = await db.from('parceiros').delete().eq('id', alvo.id)
  if (error) return erro(error.code === 'P0001' ? error.message : error.code === '23503' ? 'Este parceiro tem indicações ou pagamentos. Bloqueie o acesso em vez de excluir.' : 'Não deu para excluir.')
  if (alvo.usuario_id) await db.auth.admin.deleteUser(alvo.usuario_id)
  return Response.json({ ok: true })
}
