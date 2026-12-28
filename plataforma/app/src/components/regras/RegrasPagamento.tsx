'use client'

import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { Botao, Card } from '@/components/ds'
import { useAvisar } from '@/components/ds/Avisos'
import { useLoja } from '@/lib/loja'
import { soDigitos } from '@/lib/regras'

const n = (t: string, max: number) => Math.min(max, Number(soDigitos(t)) || 0)

/** Em quais parcelas a bonificação é paga e o adicional de recorrência. Vale para os contratos registrados a partir de agora. */
export function RegrasPagamento() {
  const { dados } = useLoja()
  // remonta quando o que está salvo muda, para o rascunho nunca ficar velho
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Etapas key={JSON.stringify(dados.etapasPagamento)} />
      <Recorrencia key={JSON.stringify(dados.recorrencia)} />
    </div>
  )
}

function Etapas() {
  const { dados, salvarEtapasPagamento } = useLoja()
  const avisar = useAvisar()
  const [linhas, setLinhas] = useState(dados.etapasPagamento.map(({ percentual, parcelaGatilho }) => ({ percentual, parcelaGatilho })))
  const [salvando, setSalvando] = useState(false)
  const soma = linhas.reduce((s, l) => s + l.percentual, 0)
  const repetida = new Set(linhas.map((l) => l.parcelaGatilho)).size !== linhas.length
  const erro = soma !== 100 ? `As partes somam ${soma}%. Precisam somar 100%.` : repetida ? 'Duas partes estão na mesma parcela.' : linhas.some((l) => !l.parcelaGatilho || !l.percentual) ? 'Preencha todas as partes.' : ''
  const mudar = (k: number, p: Partial<(typeof linhas)[number]>) => setLinhas(linhas.map((l, i) => (i === k ? { ...l, ...p } : l)))
  return (
    <Card className="flex flex-col p-6">
      <h2 className="font-title text-[17px] font-semibold">Quando a bonificação é paga</h2>
      <p className="mt-0.5 text-[13px] text-dim">Cada parte é liberada quando o cliente indicado paga a parcela. Vale para os próximos contratos.</p>
      <ul className="mt-4 flex flex-col gap-2">
        {linhas.map((l, k) => (
          <li key={k} className="flex items-center gap-2 text-[13.5px] text-soft">
            <input aria-label="Porcentagem" className="campo h-10 w-[72px] text-center" inputMode="numeric" value={l.percentual || ''} onChange={(e) => mudar(k, { percentual: n(e.target.value, 100) })} />
            % na
            <input aria-label="Número da parcela" className="campo h-10 w-[72px] text-center" inputMode="numeric" value={l.parcelaGatilho || ''} onChange={(e) => mudar(k, { parcelaGatilho: n(e.target.value, 240) })} />
            ª parcela
            {linhas.length > 1 && (
              <button type="button" aria-label="Remover parte" onClick={() => setLinhas(linhas.filter((_, i) => i !== k))} className="clicavel ml-auto flex h-8 w-8 items-center justify-center rounded-lg text-faint hover:bg-sunken hover:text-ink">
                <X className="h-4 w-4" />
              </button>
            )}
          </li>
        ))}
      </ul>
      {erro && <p className="mt-3 text-[13px] font-medium text-danger">{erro}</p>}
      <div className="mt-auto flex justify-between gap-2 pt-5">
        <Botao variante="secundario" onClick={() => setLinhas([...linhas, { percentual: 0, parcelaGatilho: 0 }])}>
          <Plus /> Parte
        </Botao>
        <Botao
          disabled={!!erro || salvando || JSON.stringify(linhas) === JSON.stringify(dados.etapasPagamento.map(({ percentual, parcelaGatilho }) => ({ percentual, parcelaGatilho })))}
          onClick={async () => {
            setSalvando(true)
            if (await salvarEtapasPagamento(linhas)) avisar('Pagamento atualizado')
            setSalvando(false)
          }}
        >
          Salvar
        </Botao>
      </div>
    </Card>
  )
}

function Recorrencia() {
  const { dados, salvarRecorrencia } = useLoja()
  const avisar = useAvisar()
  const [linhas, setLinhas] = useState(dados.recorrencia)
  const [salvando, setSalvando] = useState(false)
  const erro = linhas.some((l) => !l.minConversoes || !l.adicionalPct) ? 'Preencha todas as faixas.' : new Set(linhas.map((l) => l.minConversoes)).size !== linhas.length ? 'Duas faixas têm o mesmo número de contratos.' : ''
  const mudar = (k: number, p: Partial<(typeof linhas)[number]>) => setLinhas(linhas.map((l, i) => (i === k ? { ...l, ...p } : l)))
  return (
    <Card className="flex flex-col p-6">
      <h2 className="font-title text-[17px] font-semibold">Adicional de recorrência</h2>
      <p className="mt-0.5 text-[13px] text-dim">Quem fechou contratos num bimestre recebe a mais nos contratos do bimestre seguinte.</p>
      <ul className="mt-4 flex flex-col gap-2">
        {linhas.map((l, k) => (
          <li key={k} className="flex items-center gap-2 text-[13.5px] text-soft">
            A partir de
            <input aria-label="Contratos no bimestre" className="campo h-10 w-[64px] text-center" inputMode="numeric" value={l.minConversoes || ''} onChange={(e) => mudar(k, { minConversoes: n(e.target.value, 999) })} />
            contratos, mais
            <input aria-label="Adicional em porcentagem" className="campo h-10 w-[64px] text-center" inputMode="numeric" value={l.adicionalPct || ''} onChange={(e) => mudar(k, { adicionalPct: n(e.target.value, 100) })} />%
            <button type="button" aria-label="Remover faixa" onClick={() => setLinhas(linhas.filter((_, i) => i !== k))} className="clicavel ml-auto flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-faint hover:bg-sunken hover:text-ink">
              <X className="h-4 w-4" />
            </button>
          </li>
        ))}
        {linhas.length === 0 && <li className="text-[13px] text-dim">Sem adicional de recorrência.</li>}
      </ul>
      {erro && <p className="mt-3 text-[13px] font-medium text-danger">{erro}</p>}
      <div className="mt-auto flex justify-between gap-2 pt-5">
        <Botao variante="secundario" onClick={() => setLinhas([...linhas, { minConversoes: 0, adicionalPct: 0 }])}>
          <Plus /> Faixa
        </Botao>
        <Botao
          disabled={!!erro || salvando || JSON.stringify(linhas) === JSON.stringify(dados.recorrencia)}
          onClick={async () => {
            setSalvando(true)
            if (await salvarRecorrencia(linhas)) avisar('Recorrência atualizada')
            setSalvando(false)
          }}
        >
          Salvar
        </Botao>
      </div>
    </Card>
  )
}
