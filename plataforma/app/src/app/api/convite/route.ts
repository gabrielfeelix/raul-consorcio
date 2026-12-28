import { admin, erro, SENHA_MINIMA, senhaValida } from '@/lib/servidor'

/** Aceita o convite: cria o login com a senha escolhida e liga ao parceiro. */
export async function POST(req: Request) {
  const { codigo, senha } = (await req.json().catch(() => ({}))) as { codigo?: string; senha?: string }
  if (typeof codigo !== 'string' || !/^[0-9a-f]{64}$/.test(codigo)) return erro('Convite inválido ou vencido.')
  if (!senhaValida(senha)) return erro(`A senha precisa ter pelo menos ${SENHA_MINIMA} caracteres.`)
  const db = admin()
  const { data: convite } = await db.rpc('ver_convite', { p_token: codigo }).maybeSingle<{ nome: string; email: string }>()
  if (!convite) return erro('Convite inválido ou vencido. Peça um novo ao Raul.')
  const { data, error } = await db.auth.admin.createUser({ email: convite.email, password: senha, email_confirm: true })
  if (error) return erro(error.code === 'email_exists' ? 'Este e-mail já tem um acesso. Entre pela tela de login ou fale com o Raul.' : 'Não deu para criar o acesso. Tente de novo.')
  const r = await db.rpc('aceitar_convite', { p_token: codigo, p_usuario: data.user.id })
  if (r.error) {
    await db.auth.admin.deleteUser(data.user.id)
    return erro(r.error.code === 'P0001' ? r.error.message : 'Não deu para criar o acesso. Tente de novo.')
  }
  return Response.json({ email: convite.email })
}
