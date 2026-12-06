'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ArrowRight, CircleHelp, Gift, Lightbulb, Lock, Plus } from 'lucide-react'
import { CartaoCampanha, ModalSugestao } from '@/components/campanhas/Campanhas'
import { abrirNovaIndicacao } from '@/components/acoes/Acoes'
import { InsigniaNivel } from '@/components/niveis/Insignia'
import { ComoFunciona } from '@/components/niveis/ComoFunciona'
import { NovoNivel } from './NovoNivel'
import { BarraProgresso, Botao, BotaoLink, Card, Estatistica, ItemLista, Lista, Modal, Numero, PageHeader, Recebimento } from '@/components/ds'
import { useLoja, useParceiroAtual } from '@/lib/loja'
import { baseComissao, campanhasDoParceiro, comissao, dataCurta, diasAte, fechouContrato, nivelDoParceiro, ordenarParaDestaque, pagamentos, primeiroNome, reais, statusCampanha } from '@/lib/regras'
import type { Nivel } from '@/lib/tipos'

const comoGanha = (n: Nivel) => `${reais(n.valorFixo)} + ${reais(n.valorPor100k)} a cada R$ 100 mil`
const quandoRecebe = (n: Nivel) => (n.mesmoMes ? 'Recebe no mesmo mês' : `Recebe em ${n.prazoDias} dias`)

/**
 * Início do parceiro. Hierarquia (o que o Raul pediu como mais importante primeiro):
 * 1. campanha em destaque (foto grande) e o próximo pagamento como uma data se aproximando;
 * 2. o nível, com o que muda no próximo, e as outras campanhas;
 * 3. o dinheiro em três números e o atalho para as indicações.
 */
export function InicioParceiro() {
  const { dados } = useLoja()
  const parceiro = useParceiroAtual()
  const [sugerindo, setSugerindo] = useState(false)
  const [ajuda, setAjuda] = useState(false)
  const [vendoPagamentos, setVendoPagamentos] = useState(false)
  if (!parceiro) return null

  const minhas = dados.indicacoes.filter((i) => i.parceiroId === parceiro.id)
  const nivel = nivelDoParceiro(dados, parceiro.id)
  const fechadas = minhas.filter(fechouContrato).length
  const emAndamento = minhas.filter((i) => ['nova', 'contato', 'sem_resposta', 'negociacao'].includes(i.etapa)).length
  const meusPags = pagamentos(dados).filter((p) => p.parceiro.id === parceiro.id)
  const aReceber = meusPags.filter((p) => !p.pago)
  const totalAReceber = aReceber.reduce((s, p) => s + p.valor, 0)
  const recebido = meusPags.filter((p) => p.pago).reduce((s, p) => s + p.valor, 0)
  const proximoPag = aReceber.find((p) => diasAte(p.previsto) >= 0) ?? aReceber[0]
  const seFosseProximo = nivel.proximo ? aReceber.reduce((s, p) => s + comissao(nivel.proximo!, baseComissao(p.indicacao)), 0) : 0

  const campanhas = ordenarParaDestaque(campanhasDoParceiro(dados.campanhas ?? [], nivel.atual.id).filter((c) => statusCampanha(c) !== 'encerrada'))
  const [destaque, ...outras] = campanhas

  const pctNivel = nivel.proximo ? Math.max(4, ((fechadas - nivel.atual.minFechadas) / (nivel.proximo.minFechadas - nivel.atual.minFechadas)) * 100) : 100

  return (
    <>
      <PageHeader
        title={`Olá, ${primeiroNome(parceiro.nome)}`}
        subtitle={emAndamento ? `${emAndamento} ${emAndamento === 1 ? 'indicação sua está' : 'indicações suas estão'} em andamento com o Raul.` : 'Indique alguém e acompanhe tudo por aqui.'}
        actions={
          <Botao variante="marca" tamanho="lg" data-tour="btn-indicar" onClick={() => abrirNovaIndicacao()}>
            <Plus /> Indicar alguém
          </Botao>
        }
      />

      {/* 1. Campanha em destaque + próximo pagamento */}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <div data-tour="card-campanha">
          {destaque ? (
            <CartaoCampanha c={destaque} niveis={dados.niveis} tamanho="destaque" className="h-full" />
          ) : (
            <Card className="flex h-full min-h-[340px] flex-col items-center justify-center p-8 text-center">
              <Gift className="h-8 w-8 text-faint" />
              <p className="mt-3 font-title text-[18px] font-semibold">Nenhuma campanha no momento</p>
              <p className="mt-1 max-w-[40ch] text-[13.5px] text-dim">Quando o Raul lançar uma, ela aparece aqui e você recebe um aviso.</p>
            </Card>
          )}
        </div>

        <Card data-tour="card-receber" className="flex flex-col p-6">
          {proximoPag ? (
            <>
              <Recebimento valor={<Numero valor={proximoPag.valor} formato={reais} />} data={proximoPag.previsto} desde={proximoPag.indicacao.fechadoEm} />
              <button onClick={() => setVendoPagamentos(true)} className="clicavel mt-auto flex w-full items-center justify-between rounded-[12px] bg-sunken px-4 py-3 text-[13px] hover:bg-sunken-2">
                <span className="font-semibold text-ink">Ver todos os pagamentos</span>
                <ArrowRight className="h-4 w-4 text-dim" />
              </button>
            </>
          ) : (
            <>
              <p className="text-[13px] font-medium text-dim">Próximo pagamento</p>
              <p className="my-auto max-w-[32ch] py-8 text-[13.5px] text-dim">Quando um contrato de indicação sua fechar, o valor e a data aparecem aqui.</p>
            </>
          )}
        </Card>
      </div>

      {/* 2. Nível + outras campanhas */}
      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <Card data-tour="card-nivel" className="p-6">
          <div className="flex items-start gap-4">
            <InsigniaNivel nivel={nivel.atual} niveis={dados.niveis} tamanho={60} className="sobe-nivel" />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 text-[13px] font-medium text-dim">
                Seu nível
                <button onClick={() => setAjuda(true)} aria-label="Como funciona para subir de nível" className="clicavel flex h-6 w-6 items-center justify-center rounded-full text-faint hover:bg-sunken hover:text-ink">
                  <CircleHelp className="h-4 w-4" />
                </button>
              </p>
              <p className="mt-0.5 font-title text-[32px] leading-none font-semibold tracking-[-0.03em]">{nivel.atual.nome}</p>
            </div>
            <Estatistica rotulo="Contratos fechados" valor={<Numero valor={fechadas} />} tamanho="sm" className="items-end text-right" />
          </div>

          <div className="mt-6">
            <BarraProgresso valor={pctNivel} />
            <p className="mt-2.5 text-[13.5px] text-soft">
              {nivel.proximo ? (
                <>
                  Faltam <b className="font-semibold text-ink">{nivel.faltam} {nivel.faltam > 1 ? 'contratos' : 'contrato'}</b> para o {nivel.proximo.nome}
                </>
              ) : (
                'Você está no nível mais alto do programa.'
              )}
            </p>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="rounded-[14px] bg-sunken p-4">
              <p className="text-[12.5px] font-medium text-dim">Hoje, no {nivel.atual.nome}</p>
              <p className="mt-1.5 text-[14px] font-semibold text-ink">{comoGanha(nivel.atual)}</p>
              <p className="mt-0.5 text-[13px] text-dim">{quandoRecebe(nivel.atual)}</p>
              {nivel.atual.premios.filter((p) => !/^recebe/i.test(p)).slice(0, 2).map((p) => (
                <p key={p} className="mt-2 flex items-center gap-2 text-[13px] font-medium text-soft">
                  <Gift className="h-3.5 w-3.5 text-dim" /> {p}
                </p>
              ))}
            </div>
            {nivel.proximo ? (
              <div className="rounded-[14px] p-4 ring-1 ring-line ring-inset">
                <p className="text-[12.5px] font-medium text-dim">No {nivel.proximo.nome}</p>
                <p className="mt-1.5 text-[14px] font-semibold text-ink">{comoGanha(nivel.proximo)}</p>
                <p className="mt-0.5 text-[13px] text-dim">{quandoRecebe(nivel.proximo)}</p>
                {nivel.proximo.premios
                  .filter((p) => !nivel.atual.premios.includes(p) && !/^recebe/i.test(p))
                  .slice(0, 2)
                  .map((p) => (
                    <p key={p} className="mt-2 flex items-center gap-2 text-[13px] text-dim">
                      <Lock className="h-3.5 w-3.5" /> {p}
                    </p>
                  ))}
              </div>
            ) : (
              <div className="flex items-center rounded-[14px] p-4 text-[13px] text-dim ring-1 ring-line ring-inset">Você já tem todos os benefícios do programa.</div>
            )}
          </div>
        </Card>

        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3 px-1">
            <p className="font-title text-[16px] font-semibold">Outras campanhas</p>
            <span className="flex items-center gap-1">
              <button onClick={() => setSugerindo(true)} className="clicavel flex h-8 items-center gap-1.5 rounded-[10px] px-2.5 text-[13px] font-medium text-dim hover:bg-sunken hover:text-ink">
                <Lightbulb className="h-3.5 w-3.5" /> Sugerir
              </button>
              <Link href="/campanhas" className="flex h-8 items-center gap-1 rounded-[10px] px-2.5 text-[13px] font-medium text-dim hover:bg-sunken hover:text-ink">
                Ver todas <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </span>
          </div>
          {outras.slice(0, 2).map((c) => (
            <div key={c.id} className="flex-1">
              <CartaoCampanha c={c} niveis={dados.niveis} tamanho="mini" className="h-full" />
            </div>
          ))}
          {outras.length === 0 && (
            <button onClick={() => setSugerindo(true)} className="clicavel flex flex-1 flex-col items-center justify-center gap-2 rounded-[16px] bg-panel p-6 text-center text-[13.5px] text-dim shadow-card hover:text-ink">
              <Lightbulb className="h-5 w-5" />
              <span className="font-semibold text-ink">Tem ideia de campanha?</span>
              Mande para o Raul.
            </button>
          )}
        </div>
      </div>

      {/* 3. Dinheiro + indicações */}
      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <Card className="grid gap-6 p-6 sm:grid-cols-3">
          <Estatistica rotulo="A receber" valor={<Numero valor={totalAReceber} formato={reais} />} detalhe={`${aReceber.length} ${aReceber.length === 1 ? 'comissão agendada' : 'comissões agendadas'}`} />
          <Estatistica rotulo="Já recebido" valor={<Numero valor={recebido} formato={reais} />} tom="ok" detalhe="Desde que você entrou" />
          {nivel.proximo ? (
            <Estatistica rotulo={`Se fosse ${nivel.proximo.nome}`} valor={<Numero valor={seFosseProximo} formato={reais} />} tom="apagado" detalhe={seFosseProximo > totalAReceber ? `${reais(seFosseProximo - totalAReceber)} a mais nessas mesmas indicações` : 'Indique mais para subir'} />
          ) : (
            <Estatistica rotulo="Em andamento" valor={<Numero valor={emAndamento} />} detalhe="indicações com o Raul" />
          )}
        </Card>

        <Card data-tour="lista-indicacoes" className="flex flex-col items-center justify-center p-6 text-center">
          <p className="font-title text-[40px] leading-none font-semibold tracking-[-0.03em]">
            <Numero valor={minhas.length} />
          </p>
          <p className="mt-2 text-[13px] text-dim">
            {minhas.length === 1 ? 'indicação' : 'indicações'} · {emAndamento} em andamento · {fechadas} {fechadas === 1 ? 'fechada' : 'fechadas'}
          </p>
          <BotaoLink href="/indicacoes" variante="secundario" tamanho="lg" className="mt-4">
            Ver minhas indicações <ArrowRight />
          </BotaoLink>
        </Card>
      </div>

      {parceiro.viuTour && <NovoNivel parceiro={parceiro} />}
      <ModalSugestao parceiroId={parceiro.id} aberto={sugerindo} onFechar={() => setSugerindo(false)} />
      <ComoFunciona aberto={ajuda} onFechar={() => setAjuda(false)} />
      <Modal aberto={vendoPagamentos} onFechar={() => setVendoPagamentos(false)} titulo="Seus pagamentos" subtitulo="O valor de cada comissão e quando cai na sua conta. O prazo vem do nível em que o contrato fechou." largura={520}>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-[14px] bg-sunken p-4">
            <Estatistica rotulo="A receber" valor={reais(totalAReceber)} tamanho="sm" />
          </div>
          <div className="rounded-[14px] bg-sunken p-4">
            <Estatistica rotulo="Já recebido" valor={reais(recebido)} tamanho="sm" tom="ok" />
          </div>
        </div>
        <p className="mt-5 mb-2 text-[13px] font-semibold">Agendados</p>
        <Lista>
          {aReceber.map((p) => (
            <ItemLista
              key={p.indicacao.id}
              href={`/indicacoes/${p.indicacao.id}`}
              titulo={reais(p.valor)}
              sub={`Indicação de ${p.indicacao.nome} · nível ${p.nivel.nome}`}
              fim={
                <span className="text-[12.5px]">
                  <span className="block font-semibold text-ink">{dataCurta(p.previsto)}</span>
                  <span className={diasAte(p.previsto) < 0 ? 'text-warn' : 'text-dim'}>{diasAte(p.previsto) < 0 ? 'processando' : diasAte(p.previsto) === 0 ? 'hoje' : `em ${diasAte(p.previsto)} dias`}</span>
                </span>
              }
            />
          ))}
        </Lista>
        {meusPags.some((p) => p.pago) && (
          <>
            <p className="mt-5 mb-2 text-[13px] font-semibold">Recebidos</p>
            <Lista>
              {meusPags
                .filter((p) => p.pago)
                .map((p) => (
                  <ItemLista key={p.indicacao.id} href={`/indicacoes/${p.indicacao.id}`} titulo={reais(p.valor)} sub={`Indicação de ${p.indicacao.nome}`} fim={<span className="text-[12.5px] text-ok">pago {dataCurta(p.indicacao.pagoEm)}</span>} />
                ))}
            </Lista>
          </>
        )}
      </Modal>
    </>
  )
}
