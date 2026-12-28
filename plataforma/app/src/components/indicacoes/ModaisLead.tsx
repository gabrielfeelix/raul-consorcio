'use client'

/** Modais da tela do lead: contrato fechado, ajuste do contrato e edição dos dados. */
import { useState } from 'react'
import { Botao, Campo, CampoData, cx, Marcador, Modal, Segmentado } from '@/components/ds'
import { useAvisar } from '@/components/ds/Avisos'
import { soDia, useAcesso, useLoja } from '@/lib/loja'
import type { Contrato, Genero, Indicacao, Nivel, TipoBem } from '@/lib/tipos'
import { comissao, formatarTelefone, nivelDoParceiro, primeiroNome, reais, soDigitos, TIPOS_BEM } from '@/lib/regras'

const hojeIso = () => soDia(new Date())
const moeda = (t: string) => {
  const n = Number(soDigitos(t))
  return n ? n.toLocaleString('pt-BR') : ''
}
const numero = (t: string) => Number(soDigitos(t)) || 0

export function CampoReais({ valor, onChange, placeholder = '0', autoFocus }: { valor: string; onChange: (v: string) => void; placeholder?: string; autoFocus?: boolean }) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[13.5px] text-faint">R$</span>
      <input className="campo pl-9 font-mono" inputMode="numeric" autoFocus={autoFocus} value={valor} onChange={(e) => onChange(moeda(e.target.value))} placeholder={placeholder} />
    </div>
  )
}

/** De onde sai a bonificação: valor do nível a cada R$ 100 mil de carta. */
export function ContaComissao({ nivel, carta, className }: { nivel: Nivel; carta: number; className?: string }) {
  return (
    <div className={cx('rounded-[12px] bg-sunken p-4 text-[13px]', className)}>
      <dl className="grid grid-cols-[1fr_auto] gap-y-1.5">
        <dt className="text-soft">
          Nível {nivel.nome}: {reais(nivel.valorPor100k)} a cada R$ 100 mil
        </dt>
        <dd className="text-right font-mono font-semibold">{reais(comissao(nivel, carta))}</dd>
      </dl>
    </div>
  )
}

/** Mesmo dia do mês seguinte (31/01 vira 28/02). */
function mesSeguinte(dia: string) {
  const d = new Date(`${dia}T12:00:00`)
  const n = new Date(d.getFullYear(), d.getMonth() + 1, 1, 12)
  n.setDate(Math.min(d.getDate(), new Date(n.getFullYear(), n.getMonth() + 1, 0).getDate()))
  return soDia(n)
}

/* ---------------- Contrato fechado (a primeira cota ou mais uma) ---------------- */

export function ModalFechamento({ indicacao, onFechar }: { indicacao: Indicacao | null; onFechar: () => void }) {
  if (!indicacao) return null
  return <ConteudoFechamento key={indicacao.id} indicacao={indicacao} onFechar={onFechar} />
}

function ConteudoFechamento({ indicacao, onFechar }: { indicacao: Indicacao; onFechar: () => void }) {
  const { dados, registrarContrato } = useLoja()
  const avisar = useAvisar()
  const outra = indicacao.contratos.length > 0
  const [dia, setDia] = useState(hojeIso())
  const [vencimento, setVencimento] = useState(mesSeguinte(hojeIso()))
  const [valor, setValor] = useState(outra ? '' : moeda(String(indicacao.credito ?? '')))
  const [salvando, setSalvando] = useState(false)
  const parceiro = dados.parceiros.find((p) => p.id === indicacao.parceiroId)
  const nivel = parceiro ? nivelDoParceiro(dados, parceiro.id).atual : undefined
  const v = numero(valor)
  const quando = dados.etapasPagamento.map((e) => `${e.percentual}% na ${e.parcelaGatilho}ª parcela`).join(' e ')

  async function confirmar() {
    setSalvando(true)
    const deu = await registrarContrato(indicacao.id, { valor: v, contratadoEm: dia, primeiroVencimento: vencimento })
    setSalvando(false)
    if (!deu) return
    avisar(outra ? 'Cota registrada' : 'Contrato fechado registrado')
    onFechar()
  }

  return (
    <Modal
      aberto
      onFechar={onFechar}
      titulo={outra ? 'Registrar mais uma cota' : 'Contrato fechado'}
      subtitulo={`${indicacao.nome}${parceiro ? ` · indicação de ${parceiro.nome}` : ' · contato direto'}`}
      rodape={
        <>
          <Botao variante="secundario" onClick={onFechar}>
            Cancelar
          </Botao>
          <Botao disabled={!v || !dia || !vencimento || vencimento < dia || salvando} onClick={confirmar}>
            {salvando ? 'Salvando…' : 'Confirmar contrato'}
          </Botao>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo rotulo="Valor da carta" obrigatorio className="sm:col-span-2" dica={!outra && indicacao.credito && v !== indicacao.credito ? `Na indicação: ${reais(indicacao.credito)}` : undefined}>
          <CampoReais valor={valor} onChange={setValor} placeholder="300.000" autoFocus />
        </Campo>
        <Campo grupo rotulo="Data do contrato" obrigatorio>
          <CampoData
            valor={dia}
            onChange={(d) => {
              setDia(d)
              if (d) setVencimento(mesSeguinte(d))
            }}
            max={hojeIso()}
            rotuloAria="Data do contrato"
          />
        </Campo>
        <Campo grupo rotulo="Vencimento da 1ª parcela" obrigatorio dica={vencimento && vencimento < dia ? <span className="font-medium text-danger">Não pode ser antes do contrato.</span> : undefined}>
          <CampoData valor={vencimento} onChange={setVencimento} rotuloAria="Vencimento da 1ª parcela" />
        </Campo>
      </div>
      {nivel && parceiro ? (
        <>
          <ContaComissao nivel={nivel} carta={v} className="mt-5" />
          <p className="mt-3 text-[13px] text-soft">
            {primeiroNome(parceiro.nome)} recebe {quando}, quando o cliente pagar. Se houver adicional de recorrência, ele entra sozinho ao confirmar.
          </p>
        </>
      ) : (
        <p className="mt-5 rounded-[12px] bg-sunken p-4 text-[13px] text-dim">Contato direto: não gera bonificação.</p>
      )}
    </Modal>
  )
}

/* ---------------- Ajuste de um contrato ---------------- */

export function ModalAjusteContrato({ ind, contrato, onFechar }: { ind: Indicacao; contrato: Contrato; onFechar: () => void }) {
  const { corrigirContrato, ajustarBonificacao, excluirContrato } = useLoja()
  const avisar = useAvisar()
  const podeValor = useAcesso('indicacoes') === 'editar'
  const podeBonificacao = useAcesso('pagamentos') === 'editar'
  const b = contrato.bonificacoes.find((x) => x.origem === 'venda')
  const [valor, setValor] = useState(moeda(String(Math.round(contrato.valorCarta))))
  const [manual, setManual] = useState(!!b?.manual)
  const [valorManual, setValorManual] = useState(b?.manual ? moeda(String(Math.round(b.manual.valor))) : '')
  const [motivo, setMotivo] = useState(b?.manual?.motivo ?? '')
  const [confirmando, setConfirmando] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const v = numero(valor)
  const vm = numero(valorManual)
  const temPago = contrato.bonificacoes.some((x) => x.pagamentos.some((e) => e.pagoEm))
  const invalido = !v || (manual && (!vm || !motivo.trim()))

  async function salvar() {
    setSalvando(true)
    let deu = true
    if (podeValor && v !== Math.round(contrato.valorCarta)) deu = await corrigirContrato(contrato.id, v)
    if (deu && b && podeBonificacao) {
      if (manual && (vm !== b.manual?.valor || motivo.trim() !== b.manual?.motivo)) deu = await ajustarBonificacao(b.id, vm, motivo.trim())
      else if (!manual && b.manual) deu = await ajustarBonificacao(b.id, null)
    }
    setSalvando(false)
    if (!deu) return
    avisar('Contrato ajustado')
    onFechar()
  }

  return (
    <Modal
      aberto
      onFechar={onFechar}
      largura={560}
      titulo={confirmando ? 'Excluir este contrato?' : 'Ajustar contrato'}
      subtitulo={confirmando ? 'Use só para lançamento por engano. Se o cliente desistiu, cancele o contrato.' : ind.nome}
      rodape={
        confirmando ? (
          <>
            <Botao variante="secundario" onClick={() => setConfirmando(false)}>
              Voltar
            </Botao>
            <Botao
              variante="perigo"
              onClick={async () => {
                if (!(await excluirContrato(contrato.id))) return
                avisar('Contrato excluído')
                onFechar()
              }}
            >
              Excluir contrato
            </Botao>
          </>
        ) : (
          <>
            {podeValor && !temPago && (
              <Botao variante="perigo" className="mr-auto" onClick={() => setConfirmando(true)}>
                Excluir
              </Botao>
            )}
            <Botao variante="secundario" onClick={onFechar}>
              Cancelar
            </Botao>
            <Botao disabled={invalido || salvando} onClick={salvar}>
              {salvando ? 'Salvando…' : 'Salvar ajuste'}
            </Botao>
          </>
        )
      }
    >
      {confirmando ? (
        <span />
      ) : (
        <>
          {podeValor && (
            <Campo rotulo="Valor da carta" obrigatorio dica="A bonificação é recalculada pelo mesmo nível.">
              <CampoReais valor={valor} onChange={setValor} />
            </Campo>
          )}
          {b && podeBonificacao && (
            <div className="mt-5 rounded-[12px] border border-line p-4">
              <Marcador marcado={manual} onChange={setManual}>
                <span className="font-medium text-ink">Definir a bonificação à mão</span>
                <span className="block text-[12px] text-dim">Vale só para este contrato. O que falta pagar é redividido.</span>
              </Marcador>
              {manual && (
                <div className="entra-pagina mt-4 grid gap-4 sm:grid-cols-[180px_1fr]">
                  <Campo rotulo="Bonificação total" obrigatorio>
                    <CampoReais valor={valorManual} onChange={setValorManual} placeholder={String(Math.round(b.valorCalculado))} />
                  </Campo>
                  <Campo rotulo="Motivo" obrigatorio>
                    <input className="campo" value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Ex.: valor combinado na negociação" />
                  </Campo>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </Modal>
  )
}

/* ---------------- Dados do lead ---------------- */

function Chips<T extends string>({ opcoes, valor, onChange }: { opcoes: { id: T; rotulo: string }[]; valor: T | ''; onChange: (v: T | '') => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {opcoes.map((o) => (
        <button
          type="button"
          key={o.id}
          aria-pressed={valor === o.id}
          onClick={() => onChange(valor === o.id ? '' : o.id)}
          className={cx('clicavel h-8 rounded-full border px-3 text-[13px] font-medium', valor === o.id ? 'border-ink bg-ink text-on-ink' : 'border-line bg-panel text-soft hover:border-ink/40 hover:text-ink')}
        >
          {o.rotulo}
        </button>
      ))}
    </div>
  )
}

export function ModalEditarLead({ ind, onFechar, onSalvo }: { ind: Indicacao; onFechar: () => void; onSalvo: () => void }) {
  const { atualizarIndicacao } = useLoja()
  const [f, setF] = useState({
    nome: ind.nome,
    telefone: formatarTelefone(ind.telefone),
    quemE: ind.quemE,
    email: ind.email ?? '',
    credito: moeda(String(ind.credito ?? '')),
    tipoBem: (ind.tipoBem ?? '') as TipoBem | '',
    genero: (ind.genero ?? '') as Genero,
    idade: ind.idade ? String(ind.idade) : '',
  })
  const invalido = !f.nome.trim() || soDigitos(f.telefone).length < 10 || !f.quemE.trim()
  return (
    <Modal
      aberto
      onFechar={onFechar}
      largura={620}
      titulo="Editar dados do lead"
      subtitulo="O parceiro vê estes dados na ficha da indicação."
      rodape={
        <>
          <Botao variante="secundario" onClick={onFechar}>
            Cancelar
          </Botao>
          <Botao
            disabled={invalido}
            onClick={async () => {
              const deu = await atualizarIndicacao(ind.id, {
                nome: f.nome.trim(),
                telefone: soDigitos(f.telefone),
                quemE: f.quemE.trim(),
                email: f.email.trim() || undefined,
                credito: numero(f.credito) || undefined,
                tipoBem: f.tipoBem || undefined,
                genero: f.genero,
                idade: Number(f.idade) || undefined,
              })
              if (deu) onSalvo()
            }}
          >
            Salvar
          </Botao>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo rotulo="Nome" obrigatorio>
          <input className="campo" value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} />
        </Campo>
        <Campo rotulo="Telefone / WhatsApp" obrigatorio>
          <input className="campo font-mono" inputMode="tel" value={f.telefone} onChange={(e) => setF({ ...f, telefone: formatarTelefone(e.target.value) })} />
        </Campo>
        <Campo rotulo="Quem é" obrigatorio className="sm:col-span-2">
          <textarea className="campo" value={f.quemE} onChange={(e) => setF({ ...f, quemE: e.target.value })} />
        </Campo>
        <Campo rotulo="E-mail">
          <input className="campo" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="email@exemplo.com" />
        </Campo>
        <Campo rotulo="Crédito pretendido">
          <CampoReais valor={f.credito} onChange={(v) => setF({ ...f, credito: v })} />
        </Campo>
        <Campo grupo rotulo="Interesse" className="sm:col-span-2">
          <Chips opcoes={TIPOS_BEM} valor={f.tipoBem} onChange={(v) => setF({ ...f, tipoBem: v })} />
        </Campo>
        <Campo grupo rotulo="Gênero">
          <Segmentado
            opcoes={[
              { id: '', rotulo: 'Não informado' },
              { id: 'feminino', rotulo: 'Feminino' },
              { id: 'masculino', rotulo: 'Masculino' },
            ]}
            valor={f.genero === 'outro' ? '' : f.genero}
            onChange={(v) => setF({ ...f, genero: v as Genero })}
            className="max-w-full overflow-x-auto"
          />
        </Campo>
        <Campo rotulo="Idade">
          <input className="campo font-mono" inputMode="numeric" value={f.idade} onChange={(e) => setF({ ...f, idade: soDigitos(e.target.value).slice(0, 3) })} placeholder="—" />
        </Campo>
      </div>
    </Modal>
  )
}
