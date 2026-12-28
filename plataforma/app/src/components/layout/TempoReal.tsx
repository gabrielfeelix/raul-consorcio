'use client'

import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useAvisar } from '@/components/ds/Avisos'
import { useLoja } from '@/lib/loja'

/** Mostra a notificação do navegador (se a pessoa permitiu) e o aviso na tela. */
function notificar(titulo: string, corpo: string, icone?: string, aoClicar?: () => void) {
  try {
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && document.visibilityState !== 'visible') {
      const n = new Notification(titulo, { body: corpo, icon: icone ?? '/icon.svg', tag: titulo + corpo })
      n.onclick = () => {
        window.focus()
        aoClicar?.()
      }
    }
  } catch {}
}

/** Avisa na hora em que chega uma notificação nova do banco (a loja escuta o Supabase em tempo real). */
export function TempoReal() {
  const { dados, sessao } = useLoja()
  const avisar = useAvisar()
  const router = useRouter()
  const vistos = useRef<Set<string> | null>(null)

  useEffect(() => {
    if (!sessao) return
    // a primeira passada só memoriza o que já existia
    if (!vistos.current) {
      vistos.current = new Set(dados.notificacoes.map((n) => n.id))
      return
    }
    for (const n of dados.notificacoes) {
      if (vistos.current.has(n.id)) continue
      vistos.current.add(n.id)
      if (n.lida) continue
      const abrir = () => router.push(n.href)
      avisar(n.corpo ? `${n.titulo}: ${n.corpo}` : n.titulo, { acao: { rotulo: 'Ver', fn: abrir } })
      notificar(n.titulo, n.corpo, undefined, abrir)
    }
  }, [dados.notificacoes, sessao, avisar, router])

  return null
}
