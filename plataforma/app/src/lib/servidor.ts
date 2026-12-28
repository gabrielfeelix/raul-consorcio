import { createClient } from '@supabase/supabase-js'

/** Só no servidor: a chave secreta passa por cima das permissões. Nunca importar em tela. */
export function admin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !chave) throw new Error('Supabase não configurado no servidor')
  return createClient(url, chave, { auth: { persistSession: false, autoRefreshToken: false } })
}

export const erro = (mensagem: string, status = 400) => Response.json({ erro: mensagem }, { status })

export const SENHA_MINIMA = 8
export const senhaValida = (s: unknown): s is string => typeof s === 'string' && s.length >= SENHA_MINIMA && s.length <= 72

/** Id do administrador ativo que fez o pedido, ou null. */
export async function adminDoPedido(req: Request, db: ReturnType<typeof admin>) {
  const token = req.headers.get('authorization')?.replace(/^Bearer /, '')
  if (!token) return null
  const { data } = await db.auth.getUser(token)
  if (!data.user) return null
  const { data: eu } = await db.from('equipe').select('id').eq('id', data.user.id).eq('funcao', 'admin').eq('ativo', true).maybeSingle()
  return eu ? (eu.id as string) : null
}
