'use client'

import { TabelaInadimplencia, TextoRegras } from '@/components/regras/Regras'
import { regrasDe } from '@/lib/regrasPrograma'

import { useEffect, useState } from 'react'
import { Check, Gift, LayoutGrid, Lock, Pencil, Plus, Rows3 } from 'lucide-react'
import { Botao, Card, CardHeader, cx, PageHeader, Pilula, Progresso } from '@/components/ds'
import { useAvisar } from '@/components/ds/Avisos'
import { InsigniaNivel } from '@/components/niveis/Insignia'
import { ModalNivel } from '@/components/niveis/ModalNivel'
import { useAcesso, useLoja, useParceiroAtual } from '@/lib/loja'
import { ConfigNiveis } from '@/components/niveis/ConfigNiveis'
import type { Nivel } from '@/lib/tipos'
import { comissao, ehParceiroCliente, fechadasDoParceiro, niveisOrdenados, nivelDoParceiro, reais, soDigitos } from '@/lib/regras'

function prazoTexto(n: Nivel) {
  return n.mesmoMes ? 'No mesmo mês do fechamento' : `${n.prazoDias} dias após o fechamento`
}
function aPartir(n: Nivel) {
  return n.minFechadas === 0 ? 'Nível inicial' : `A partir de ${n.minFechadas} contrato${n.minFechadas === 1 ? '' : 's'} fechado${n.minFechadas === 1 ? '' : 's'}`
}

/* ---------------- Visão do parceiro ---------------- */

function PremiosParceiro() {
  const { dados } = useLoja()
  const parceiro = useParceiroAtual()
  if (!parceiro) return null
  // Parceiro indicador (ainda não é cliente) evolui de nível e acompanha o progresso, mas não
  // acessa os benefícios do nível: prêmios, presentes e experiências são de quem é cliente.
  const cliente = ehParceiroCliente(parceiro)
  const niveis = niveisOrdenados(dados.niveis)
  const n = nivelDoParceiro(dados, parceiro.id)
  const fechadas = fechadasDoParceiro(dados, parceiro.id)

  return (
    <>
      <PageHeader
        title={cliente ? 'Níveis e prêmios' : 'Seus níveis'}
        subtitle={
          cliente
            ? 'Cada contrato fechado conta para o próximo nível. Quanto mais alto, maior a comissão e mais rápido o pagamento.'
            : 'Cada contrato fechado conta para o próximo nível. Quanto mais alto, maior a comissão e mais rápido o pagamento. Os prêmios do programa são para quem também é cliente do Raul.'
        }
      />

      <Card className="mb-3 flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-6">
        <InsigniaNivel nivel={n.atual} niveis={niveis} tamanho={88} className="sobe-nivel self-start sm:self-center" />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-medium text-dim">Seu nível</p>
          <p className="font-title text-[30px] leading-tight font-bold tracking-[-0.02em]">{n.atual.nome}</p>
          <p className="mt-1 text-[13.5px] text-soft">
            {fechadas} contrato{fechadas === 1 ? '' : 's'} fechado{fechadas === 1 ? '' : 's'} até hoje
          </p>
        </div>
        <div className="w-full sm:w-[320px]">
          {n.proximo ? (
            <>
              <p className="flex items-baseline justify-between gap-3 text-[13px]">
                <span className="text-soft">
                  Faltam <b className="font-semibold text-ink">{n.faltam}</b> para o {n.proximo.nome}
                </span>
                <span className="font-mono text-[12px] text-faint">
                  {fechadas} de {n.proximo.minFechadas}
                </span>
              </p>
              <Progresso valor={(fechadas / n.proximo.minFechadas) * 100} className="mt-2 h-2" />
              <p className="mt-2 text-[12.5px] text-dim">
                No {n.proximo.nome}: {reais(comissao(n.proximo, 300_000))} numa carta de R$ 300 mil, {n.proximo.mesmoMes ? 'recebendo no mesmo mês' : `recebendo em ${n.proximo.prazoDias} dias`}.
              </p>
            </>
          ) : (
            <p className="text-[13.5px] text-soft">Você chegou ao nível mais alto do programa.</p>
          )}
        </div>
      </Card>

      <Card>
        <CardHeader title="Todos os níveis" />
        <ol className="pb-2">
          {niveis.map((nv, k) => {
            const atual = k === n.indice
            const passou = k < n.indice
            const bloqueado = k > n.indice
            const faltam = nv.minFechadas - fechadas
            return (
              <li key={nv.id} className={cx('relative flex flex-col gap-4 border-t border-line-soft px-4 py-5 sm:flex-row sm:px-5', atual && 'bg-sunken/60')}>
                <div className="flex items-center gap-3.5 sm:w-[240px] sm:shrink-0">
                  <InsigniaNivel nivel={nv} niveis={niveis} tamanho={52} apagada={bloqueado} />
                  <div className="min-w-0">
                    <p className={cx('font-title text-[18px] leading-tight font-bold', bloqueado && 'text-soft')}>{nv.nome}</p>
                    <p className="text-[12.5px] text-dim">{aPartir(nv)}</p>
                    <div className="mt-1.5">
                      {atual ? (
                        <Pilula tom="escuro">Seu nível</Pilula>
                      ) : passou ? (
                        <Pilula tom="ok">
                          <Check className="h-3 w-3" /> Conquistado
                        </Pilula>
                      ) : (
                        <Pilula>
                          <Lock className="h-3 w-3" /> Faltam {faltam}
                        </Pilula>
                      )}
                    </div>
                  </div>
                </div>
                <dl className={cx('grid flex-1 grid-cols-2 gap-x-4 gap-y-3 text-[13px]', cliente ? 'sm:grid-cols-[1fr_1fr_1.3fr]' : 'sm:grid-cols-2')}>
                  <div>
                    <dt className="text-[12px] text-dim">Por contrato</dt>
                    <dd className="mt-0.5 font-semibold">
                      {reais(nv.valorFixo)} + {reais(nv.valorPor100k)}
                      <span className="block text-[12px] font-normal text-dim">a cada R$ 100 mil de carta</span>
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[12px] text-dim">Você recebe</dt>
                    <dd className="mt-0.5 font-semibold">{nv.mesmoMes ? 'No mesmo mês' : `${nv.prazoDias} dias após fechar`}</dd>
                  </div>
                  {cliente && (
                  <div className="col-span-2 sm:col-span-1">
                    <dt className="text-[12px] text-dim">Prêmios</dt>
                    <dd className="mt-1 flex flex-col gap-1.5">
                      {nv.premios.length === 0 && <span className="text-faint">—</span>}
                      {nv.premios.map((p) => (
                        <span key={p} className={cx('flex items-start gap-2', bloqueado ? 'text-faint' : 'text-ink')}>
                          {bloqueado ? <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" /> : <Gift className="mt-0.5 h-3.5 w-3.5 shrink-0 text-dim" />}
                          {p}
                        </span>
                      ))}
                    </dd>
                  </div>
                  )}
                </dl>
              </li>
            )
          })}
        </ol>
      </Card>

      <Card className="mt-3 p-5 sm:p-6">
        <h2 className="font-title text-[15.5px] font-semibold">Como funciona</h2>
        <ol className="mt-4 grid gap-4 sm:grid-cols-4">
          {[
            ['Você indica', 'Nome, telefone e quem é a pessoa. Leva um minuto.'],
            ['O Raul conversa', 'Cada etapa da conversa aparece para você na plataforma.'],
            ['O contrato fecha', 'A comissão é calculada pelo seu nível no dia do fechamento.'],
            ['Você recebe', 'Na data do fechamento mais o prazo do seu nível.'],
          ].map(([t, d], i) => (
            <li key={t} className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-sunken font-mono text-[12px] font-semibold text-soft">{i + 1}</span>
              <span>
                <span className="block text-[13.5px] font-semibold">{t}</span>
                <span className="mt-0.5 block text-[12.5px] leading-snug text-dim">{d}</span>
              </span>
            </li>
          ))}
        </ol>
      </Card>

      <Card className="mt-4 p-6 sm:p-8">
        <h2 className="text-center font-title text-[20px] font-semibold tracking-[-0.015em]">Regras do programa</h2>
        <p className="mt-1 text-center text-[13px] text-dim">Como funciona o RC Connect para clientes e indicadores.</p>
        <div className="mx-auto mt-7 max-w-[760px]">
          <TextoRegras texto={regrasDe(dados).programa} />
          {cliente && (
            <>
              <h3 className="mt-8 font-title text-[16px] font-semibold">Tabela de inadimplência</h3>
              <p className="mt-1 mb-3 text-[13px] text-dim">Conta a partir do vencimento da parcela do seu consórcio.</p>
              <TabelaInadimplencia regras={regrasDe(dados).inadimplencia} />
            </>
          )}
        </div>
      </Card>
    </>
  )
}

/* ---------------- Visão do Raul ---------------- */

export default function Premios() {
  const { sessao } = useLoja()
  const acesso = useAcesso('premios')
  if (sessao?.papel !== 'raul') return <PremiosParceiro />
  if (acesso === 'nenhum') return <p className="py-10 text-center text-[14px] text-dim">Sua função não tem acesso aos níveis.</p>
  return <ConfigNiveis podeEditar={acesso === 'editar'} />
}
