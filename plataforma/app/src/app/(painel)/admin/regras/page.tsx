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
 * e a regra de inadimplência é a que o banco aplica nas campanhas. Ele escreve só o que o parceiro precisa ler.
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
              Conta as parcelas sem pagar do mesmo consórcio, marcadas na ficha do parceiro. Quem chega ao limite sai das campanhas em aberto; a campanha que começar depois parte do zero.
            </p>
          </div>
          <label className="flex items-center gap-2 text-[13px] font-medium text-soft">
            Inadimplente com
            <input
              type="number"
              min={1}
              max={12}
              className="campo h-10 w-20 text-center"
              value={inad.parcelas}
              onChange={(e) => setR({ ...r, inadimplencia: { ...inad, parcelas: Math.max(1, Math.min(12, Math.round(Number(e.target.value) || 1))) } })}
            />
            {inad.parcelas === 1 ? 'parcela' : 'parcelas'}
          </label>
        </div>
        <p className="mt-5 mb-2 text-[13px] font-medium text-dim">O que o inadimplente ainda pode fazer. Clique num sinal para trocar.</p>
        <div>
          <TabelaInadimplencia
            regras={inad}
            onChange={modo === 'editar' ? (d, v) => setR({ ...r, inadimplencia: { ...inad, direitos: { ...inad.direitos, [d]: v } } }) : undefined}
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
