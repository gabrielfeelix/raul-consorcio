'use client'

import { useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { useAvisar } from '@/components/ds/Avisos'
import { useLoja } from '@/lib/loja'
import { campanhasDoParceiro, ehParceiroCliente, nivelDoParceiro, primeiroNome } from '@/lib/regras'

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

/**
 * Vigia os dados (que chegam de outras abas pela loja) e avisa em tempo real:
 * parceiro: campanha nova para o nível dele; Raul e equipe: indicação nova.
 * No protótipo o "tempo real" é entre abas do mesmo navegador; com o banco, vira assinatura no Supabase.
 */
export function TempoReal() {
  const { dados, sessao } = useLoja()
  const avisar = useAvisar()
  const router = useRouter()
  const vistos = useRef<Set<string> | null>(null)

  // trocou de perfil: começa a memória de novo (fica antes do vigia, para rodar primeiro)
  useEffect(() => {
    vistos.current = null
  }, [sessao?.papel, sessao?.parceiroId, sessao?.usuarioId])

  useEffect(() => {
    if (!sessao) return
    let atuais: { id: string; titulo: string; corpo: string; href: string; icone?: string }[] = []
    // idem: campanha não chega para o parceiro indicador
    if (sessao.papel === 'parceiro' && sessao.parceiroId && ehParceiroCliente(dados.parceiros.find((x) => x.id === sessao.parceiroId))) {
      const nivel = nivelDoParceiro(dados, sessao.parceiroId).atual
      atuais = campanhasDoParceiro(dados.campanhas ?? [], nivel.id).map((c) => ({ id: 'c:' + c.id, titulo: 'Nova campanha do Raul', corpo: `${c.premio} · ${c.nome}`, href: '/campanhas', icone: c.imagem.startsWith('http') ? c.imagem : undefined }))
    } else if (sessao.papel === 'raul') {
      // as que o próprio Raul cadastrou não precisam de aviso
      atuais = dados.indicacoes.filter((i) => !i.eventos[0]?.texto.startsWith('Raul cadastrou')).map((i) => {
        const p = dados.parceiros.find((x) => x.id === i.parceiroId)
        return { id: 'i:' + i.id, titulo: 'Nova indicação', corpo: p ? `${i.nome}, indicação de ${primeiroNome(p.nome)}` : `${i.nome}, pelo site`, href: `/indicacoes/${i.id}` }
      })
    }
    // primeira passada só memoriza o que já existia
    if (!vistos.current) {
      vistos.current = new Set(atuais.map((a) => a.id))
      return
    }
    for (const a of atuais) {
      if (vistos.current.has(a.id)) continue
      vistos.current.add(a.id)
      avisar(`${a.titulo}: ${a.corpo}`, { acao: { rotulo: 'Ver', fn: () => router.push(a.href) } })
      notificar(a.titulo, a.corpo, a.icone, () => router.push(a.href))
    }
  }, [dados, sessao, avisar, router])

  return null
}
