'use client'

import { useState } from 'react'
import { Check, SlidersHorizontal } from 'lucide-react'
import { Botao, Campo, CampoData, Card, cx, Modal, Pilula } from '@/components/ds'
import { useAvisar } from '@/components/ds/Avisos'
import { soDia, useAcesso, useLoja } from '@/lib/loja'
import { data, reais, SITUACAO_PAGAMENTO } from '@/lib/regras'
import type { Contrato, EtapaPaga, Indicacao } from '@/lib/tipos'
import { ModalAjusteContrato } from './ModaisLead'

const TOM = { ok: 'ok', warn: 'aviso', danger: 'aviso', neutro: undefined } as const

export function PilulaPagamento({ etapa }: { etapa: Pick<EtapaPaga, 'situacao' | 'parcelaGatilho'> }) {
  const s = SITUACAO_PAGAMENTO[etapa.situacao]
  return <Pilula tom={TOM[s.tom]}>{etapa.situacao === 'aguardando' ? `Aguarda a ${etapa.parcelaGatilho}ª parcela` : s.rotulo}</Pilula>
}

/** Pergunta uma data e confirma. Serve para parcela, pagamento, atraso e cancelamento. */
export function ModalData({ titulo, subtitulo, rotulo, acao, perigo, inicial, onFechar, onConfirmar }: { titulo: string; subtitulo?: string; rotulo: string; acao: string; perigo?: boolean; inicial?: string; onFechar: () => void; onConfirmar: (dia: string) => Promise<boolean> }) {
  const [dia, setDia] = useState(inicial ?? soDia(new Date()))
  const [salvando, setSalvando] = useState(false)
  return (
    <Modal
      aberto
      onFechar={onFechar}
      largura={440}
      titulo={titulo}
      subtitulo={subtitulo}
      rodape={
        <>
          <Botao variante="secundario" onClick={onFechar}>
            Voltar
          </Botao>
          <Botao
            variante={perigo ? 'perigo' : 'marca'}
            disabled={!dia || salvando}
            onClick={async () => {
              setSalvando(true)
              const deu = await onConfirmar(dia)
              setSalvando(false)
              if (deu) onFechar()
            }}
          >
            {salvando ? 'Salvando…' : acao}
          </Botao>
        </>
      }
    >
      <Campo grupo rotulo={rotulo} obrigatorio>
        <CampoData valor={dia} onChange={setDia} max={soDia(new Date())} rotuloAria={rotulo} />
      </Campo>
    </Modal>
  )
}

/** 10/02/27: cabe numa linha só ao lado do botão. */
const diaCurto = (iso: string) => new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' })

type Pergunta = { tipo: 'parcela'; numero: number } | { tipo: 'pagar'; etapa: EtapaPaga } | { tipo: 'atraso' } | { tipo: 'cancelar' }

/** Uma cota contratada: parcelas do indicado, que liberam a bonificação, e o que já foi pago ao parceiro. */
export function CartaoContrato({ ind, contrato: c, titulo }: { ind: Indicacao; contrato: Contrato; titulo: string }) {
  const { dados, confirmarParcela, registrarPagamento, marcarContratoEmAtraso, cancelarContrato } = useLoja()
  const avisar = useAvisar()
  const paga = useAcesso('pagamentos') === 'editar'
  const edita = useAcesso('indicacoes') === 'editar'
  const [pergunta, setPergunta] = useState<Pergunta | null>(null)
  const [ajustando, setAjustando] = useState(false)
  const proxima = c.parcelas.find((p) => !p.pagoEm)
  const ultima = [...c.parcelas].reverse().find((p) => p.pagoEm)
  const link = 'text-[12.5px] font-semibold text-dim underline decoration-line underline-offset-[3px] hover:text-ink'

  return (
    <Card className="p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[13px] font-medium text-dim">{titulo}</p>
        {c.canceladoEm ? <Pilula>Cancelado em {data(c.canceladoEm)}</Pilula> : c.inadimplenteDesde ? <Pilula tom="aviso">Em atraso</Pilula> : <Pilula tom="ok">Ativo</Pilula>}
      </div>
      <p className="mt-2 font-title text-[28px] leading-none font-bold tracking-[-0.02em]">{reais(c.valorCarta)}</p>
      <p className="mt-1.5 text-[12.5px] text-dim">Carta contratada em {data(c.contratadoEm)}</p>

      <p className="mt-5 mb-2 text-[12.5px] font-semibold text-soft">Parcelas do cliente</p>
      <ul className="flex flex-col gap-1.5">
        {c.parcelas.map((p) => (
          <li key={p.numero} className="flex min-h-8 items-center justify-between gap-3 text-[13px]">
            <span className={cx(p.pagoEm ? 'text-ink' : 'text-dim')}>
              {p.numero}ª parcela {!p.pagoEm && <span className="text-faint">· vence {diaCurto(p.vencimento)}</span>}
            </span>
            {p.pagoEm ? (
              <span className="flex items-center gap-1.5 text-[12.5px] font-medium text-ok">
                <Check className="h-3.5 w-3.5" /> {diaCurto(p.pagoEm)}
                {paga && !c.canceladoEm && ultima?.numero === p.numero && (
                  <button className={cx(link, 'ml-1')} onClick={async () => (await confirmarParcela(c.id, p.numero, null)) && avisar('Confirmação desfeita')}>
                    Desfazer
                  </button>
                )}
              </span>
            ) : (
              paga &&
              !c.canceladoEm &&
              proxima?.numero === p.numero && (
                <Botao tamanho="sm" variante="secundario" onClick={() => setPergunta({ tipo: 'parcela', numero: p.numero })}>
                  Confirmar paga
                </Botao>
              )
            )}
          </li>
        ))}
      </ul>

      {c.bonificacoes.map((b) => (
        <div key={b.id} className="mt-5 rounded-[12px] bg-sunken p-4">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-[13px] font-semibold">{b.origem === 'campanha' ? 'Bônus da campanha' : 'Bonificação do parceiro'}</p>
            <p className="font-mono text-[15px] font-semibold">{reais(b.valor)}</p>
          </div>
          <p className="mt-1 text-[12px] text-dim">
            {b.manual ? `Valor definido à mão: ${b.manual.motivo}` : `${dados.niveis.find((n) => n.id === b.nivelId)?.nome}: ${reais(b.valorPor100k)} a cada R$ 100 mil${b.adicionalPct ? `, mais ${b.adicionalPct}% de recorrência` : ''}`}
          </p>
          <ul className="mt-3 flex flex-col gap-2.5 border-t border-line pt-3">
            {b.pagamentos.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-[13px]">
                <span className={cx('font-mono font-medium', e.situacao === 'cancelado' && 'text-faint line-through')}>{reais(e.valor)}</span>
                <span className="flex items-center gap-2">
                  <PilulaPagamento etapa={e} />
                  {paga && e.situacao === 'liberado' && (
                    <Botao tamanho="sm" onClick={() => setPergunta({ tipo: 'pagar', etapa: e })}>
                      Pagar
                    </Botao>
                  )}
                  {paga && e.situacao === 'pago' && (
                    <button className={link} onClick={async () => (await registrarPagamento(e.id, null)) && avisar('Pagamento desfeito')}>
                      Desfazer
                    </button>
                  )}
                </span>
                <span className="w-full text-[12px] text-dim">{e.pagoEm ? `Pago em ${data(e.pagoEm)}` : e.situacao === 'cancelado' ? 'Não será pago' : `Previsto para ${data(e.previstoEm)}`}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}

      {(paga || edita) && (
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
          {!c.canceladoEm && (
            <Botao tamanho="sm" variante="secundario" onClick={() => setAjustando(true)}>
              <SlidersHorizontal /> Ajustar
            </Botao>
          )}
          {paga && !c.canceladoEm && (
            <button className={link} onClick={async () => (c.inadimplenteDesde ? (await marcarContratoEmAtraso(c.id, null)) && avisar('Parcelas regularizadas') : setPergunta({ tipo: 'atraso' }))}>
              {c.inadimplenteDesde ? 'Marcar como regularizado' : 'Marcar em atraso'}
            </button>
          )}
          {paga && (
            <button className={link} onClick={async () => (c.canceladoEm ? (await cancelarContrato(c.id, null)) && avisar('Contrato reaberto') : setPergunta({ tipo: 'cancelar' }))}>
              {c.canceladoEm ? 'Reabrir contrato' : 'Cancelar contrato'}
            </button>
          )}
        </div>
      )}

      {ajustando && <ModalAjusteContrato ind={ind} contrato={c} onFechar={() => setAjustando(false)} />}
      {pergunta?.tipo === 'parcela' && (
        <ModalData
          titulo={`${pergunta.numero}ª parcela paga`}
          subtitulo={c.bonificacoes.some((b) => b.pagamentos.some((e) => e.parcelaGatilho === pergunta.numero && e.situacao === 'aguardando')) ? 'Esta parcela libera um pagamento ao parceiro.' : ind.nome}
          rotulo="Dia em que o cliente pagou"
          acao="Confirmar"
          onFechar={() => setPergunta(null)}
          onConfirmar={async (dia) => {
            const deu = await confirmarParcela(c.id, pergunta.numero, dia)
            if (deu) avisar(`${pergunta.numero}ª parcela confirmada`)
            return deu
          }}
        />
      )}
      {pergunta?.tipo === 'pagar' && (
        <ModalData
          titulo={`Pagar ${reais(pergunta.etapa.valor)}`}
          subtitulo="Registre depois de fazer a transferência. O parceiro é avisado."
          rotulo="Dia do pagamento"
          acao="Marcar como paga"
          onFechar={() => setPergunta(null)}
          onConfirmar={async (dia) => {
            const deu = await registrarPagamento(pergunta.etapa.id, dia)
            if (deu) avisar('Bonificação marcada como paga')
            return deu
          }}
        />
      )}
      {pergunta?.tipo === 'atraso' && (
        <ModalData
          titulo="Cliente com parcela em atraso"
          subtitulo="A bonificação fica suspensa até regularizar. O parceiro é avisado."
          rotulo="Em atraso desde"
          acao="Marcar em atraso"
          onFechar={() => setPergunta(null)}
          onConfirmar={async (dia) => {
            const deu = await marcarContratoEmAtraso(c.id, dia)
            if (deu) avisar('Contrato marcado em atraso')
            return deu
          }}
        />
      )}
      {pergunta?.tipo === 'cancelar' && (
        <ModalData
          titulo="Cancelar contrato?"
          subtitulo="O que já foi pago ao parceiro continua dele. O restante deixa de ser pago."
          rotulo="Cancelado em"
          acao="Cancelar contrato"
          perigo
          onFechar={() => setPergunta(null)}
          onConfirmar={async (dia) => {
            const deu = await cancelarContrato(c.id, dia)
            if (deu) avisar('Contrato cancelado')
            return deu
          }}
        />
      )}
    </Card>
  )
}
