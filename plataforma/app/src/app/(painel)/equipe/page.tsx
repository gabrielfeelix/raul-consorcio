import { redirect } from 'next/navigation'

/** A equipe agora fica em Administração > Usuários. */
export default function Equipe() {
  redirect('/admin/usuarios')
}
