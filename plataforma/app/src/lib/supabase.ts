import { createClient } from '@supabase/supabase-js'

/** Cliente do navegador: usa só a chave pública. Quem pode ver ou mudar cada coisa é decidido no banco. */
export const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'http://localhost', process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? 'sem-chave')
