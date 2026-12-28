// Lê o banco de tempos em tempos para o Supabase grátis não pausar o projeto.
// Quem chama é o agendamento do vercel.json. A tabela `documentos` é pública para leitura.
export const dynamic = 'force-dynamic'

const LEITURAS = 5

export async function GET(req: Request) {
  const segredo = process.env.CRON_SECRET
  if (!segredo || req.headers.get('authorization') !== `Bearer ${segredo}`) {
    return Response.json({ ok: false }, { status: 401 })
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const chave = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !chave) {
    return Response.json({ ok: false, erro: 'Supabase não configurado' }, { status: 503 })
  }

  try {
    for (let i = 0; i < LEITURAS; i++) {
      const r = await fetch(`${url}/rest/v1/documentos?select=*&limit=1`, {
        headers: { apikey: chave },
        cache: 'no-store',
        signal: AbortSignal.timeout(8000),
      })
      if (!r.ok) throw new Error(`Supabase respondeu ${r.status}`)
      await r.arrayBuffer()
    }
  } catch (e) {
    console.error('manter-ativo:', e)
    return Response.json({ ok: false, erro: 'Falha ao ler o banco' }, { status: 502 })
  }

  return Response.json({ ok: true, leituras: LEITURAS })
}
