'use client'

import { useEffect, useState } from 'react'
import { Eye, PencilLine, RotateCcw } from 'lucide-react'
import { Botao, Card, Segmentado } from '@/components/ds'
import { useAvisar } from '@/components/ds/Avisos'
import { TabelaInadimplencia, TextoRegras } from '@/components/regras/Regras'
import { RegrasPagamento } from '@/components/regras/RegrasPagamento'
import { useLoja } from '@/lib/loja'
import { regrasDe } from '@/lib/regrasPrograma'
import type { RegrasPrograma } from '@/lib/tipos'

/**
 * Regras do programa, das campanhas e da inadimplência (pedido do Raul, 14/12/2026: "um lugar que eu possa
 * alterar, eu mesmo faço"). O que ele salva aqui é o que o parceiro lê em "Seus níveis" e em "Campanhas",
 * e a tabela de inadimplência vale para o aviso que o parceiro em atraso recebe.
 */
export default function RegrasPage() {
  const { dados, salvarRegras } = useLoja()
  const avisar = useAvisar()
  const [r, setR] = useState<RegrasPrograma>(() => regrasDe(dados))
  const [modo, setModo] = useState<'editar' | 'ver'>('editar')
  // só troca o rascunho quando as regras salvas mudam, não a cada atualização dos outros dados
  const salvas = JSON.stringify(regrasDe(dados))
  useEffect(() => setR(JSON.parse(salvas)), [salvas])
  const mudou = JSON.stringify(r) !== salvas
  const inad = r.inadimplencia

  const caixaTexto = (campo: 'programa' | 'campanhas', titulo: string, dica: string) => (
    <Card className="p-6">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="font-title text-[17px] font-semibold">{titulo}</h2>
          <p className="mt-0.5 text-[13px] text-dim">{dica}</p>
        </div>
      </div>
      {modo === 'editar' ? (
        <textarea className="campo min-h-[280px] font-mono text-[13px] leading-relaxed" value={r[campo]} onChange={(e) => setR({ ...r, [campo]: e.target.value })} spellCheck />
      ) : (
        <div className="rounded-[14px] bg-sunken p-5">
          <TextoRegras texto={r[campo]} />
        </div>
      )}
    </Card>
  )

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-[70ch] text-[13.5px] text-dim">
          Escreva do seu jeito. Uma linha começando com <b className="text-soft">##</b> vira título e com <b className="text-soft">-</b> vira item. Veja como o parceiro vai ler em “Como o parceiro vê”.
        </p>
        <div className="flex items-center gap-2">
          <Segmentado
            opcoes={[
              { id: 'editar', rotulo: 'Editar' },
              { id: 'ver', rotulo: 'Como o parceiro vê' },
            ]}
            valor={modo}
            onChange={setModo}
          />
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        {caixaTexto('programa', 'Regras do programa', 'Aparece para todos os parceiros em “Seus níveis”.')}
        {caixaTexto('campanhas', 'Regras das campanhas', 'Aparece para o parceiro cliente na tela de Campanhas e em cada campanha.')}
      </div>

      <RegrasPagamento />

      <Card className="p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-title text-[17px] font-semibold">Inadimplência do parceiro cliente</h2>
            <p className="mt-0.5 max-w-[64ch] text-[13px] text-dim">
              Conta a partir do vencimento da parcela em atraso, marcado na ficha do parceiro. Clique num sinal para trocar o que vale em cada fase.
            </p>
          </div>
          <label className="flex items-center gap-2 text-[13px] font-medium text-soft">
            Tolerância
            <input
              type="number"
              min={0}
              max={365}
              className="campo h-10 w-20 text-center"
              value={inad.toleranciaDias}
              onChange={(e) => setR({ ...r, inadimplencia: { ...inad, toleranciaDias: Math.max(0, Math.min(365, Math.round(Number(e.target.value) || 0))) } })}
            />
            dias corridos
          </label>
        </div>
        <div className="mt-5">
          <TabelaInadimplencia
            regras={inad}
            onChange={modo === 'editar' ? (d, col, v) => setR({ ...r, inadimplencia: { ...inad, direitos: { ...inad.direitos, [d]: { ...inad.direitos[d], [col]: v } } } }) : undefined}
          />
        </div>
      </Card>

      <div className="sticky bottom-3 z-10 flex flex-wrap items-center justify-end gap-2 rounded-[16px] vidro p-3">
        <Botao variante="fantasma" disabled={!mudou} onClick={() => setR(regrasDe(dados))}>
          <RotateCcw /> Desfazer mudanças
        </Botao>
        {modo === 'ver' ? (
          <Botao variante="secundario" onClick={() => setModo('editar')}>
            <PencilLine /> Editar
          </Botao>
        ) : (
          <Botao variante="secundario" onClick={() => setModo('ver')}>
            <Eye /> Prévia
          </Botao>
        )}
        <Botao
          variante="marca"
          disabled={!mudou}
          onClick={async () => {
            if (await salvarRegras(r)) avisar?.('Regras salvas. Os parceiros já veem a versão nova.')
          }}
        >
          Salvar regras
        </Botao>
      </div>
    </div>
  )
}
