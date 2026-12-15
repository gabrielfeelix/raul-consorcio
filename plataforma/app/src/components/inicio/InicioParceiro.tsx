'use client'

import Link from 'next/link'
import { useState } from 'react'
import { AlertTriangle, ArrowRight, CircleHelp, Gift, Lightbulb, Lock, Plus, Sparkles } from 'lucide-react'
import { CartaoCampanha, ModalSugestao } from '@/components/campanhas/Campanhas'
import { abrirNovaIndicacao } from '@/components/acoes/Acoes'
import { InsigniaNivel } from '@/components/niveis/Insignia'
import { ComoFunciona } from '@/components/niveis/ComoFunciona'
import { NovoNivel } from './NovoNivel'
import { BarraProgresso, Botao, Card, cx, Estatistica, ItemLista, Lista, Modal, Numero, Recebimento } from '@/components/ds'
import { useLoja, useParceiroAtual } from '@/lib/loja'
import { situacaoPagamento } from '@/lib/regrasPrograma'
import { baseComissao, campanhasVisiveis, comissao, ehParceiroCliente, dataCurta, diasAte, fechouContrato, nivelDoParceiro, ordenarParaDestaque, pagamentos, primeiroNome, reais, statusCampanha } from '@/lib/regras'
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

  // parceiro indicador (ainda não é cliente) não participa de campanhas nem dos prêmios do nível
  const cliente = ehParceiroCliente(parceiro)
  const atraso = situacaoPagamento(dados, parceiro)
  const campanhas = cliente ? ordenarParaDestaque(campanhasVisiveis(dados, parceiro).filter((c) => statusCampanha(c) !== 'encerrada')) : []
  const [destaque, ...outras] = campanhas

  const pctNivel = nivel.proximo ? Math.max(4, ((fechadas - nivel.atual.minFechadas) / (nivel.proximo.minFechadas - nivel.atual.minFechadas)) * 100) : 100

  return (
    <>
      {/* Topo centralizado: saudação, nível e um único CTA dourado */}
      <header className="mb-7 flex flex-col items-center pt-2 text-center sm:pt-4">
        <span className="inline-flex items-center gap-2 rounded-full bg-sunken py-1 pr-3 pl-1 text-[12.5px] font-semibold text-soft">
          <InsigniaNivel nivel={nivel.atual} niveis={dados.niveis} tamanho={22} />
          Parceiro {nivel.atual.nome}
        </span>
        <h1 className="mt-3 font-title text-[30px] leading-tight font-bold tracking-[-0.025em] text-ink sm:text-[36px]">Olá, {primeiroNome(parceiro.nome)}</h1>
        <p className="mt-1.5 max-w-[52ch] text-[14px] text-dim">
          {emAndamento ? `${emAndamento} ${emAndamento === 1 ? 'indicação sua está' : 'indicações suas estão'} em andamento com o Raul.` : 'Indique alguém e acompanhe tudo por aqui.'}
        </p>
        <Botao variante="marca" tamanho="lg" data-tour="btn-indicar" className="mt-5 h-12 rounded-full px-7 text-[15px]" onClick={() => abrirNovaIndicacao()}>
          <Plus /> Indicar alguém
        </Botao>
      </header>

      {atraso.situacao !== 'adimplente' && (
        <div className={`mb-5 flex flex-col items-center gap-1 rounded-[18px] px-5 py-4 text-center ring-1 ring-inset ${atraso.situacao === 'inadimplente' ? 'bg-warn-weak ring-warn/30' : 'bg-sunken ring-line'}`}>
          <p className="flex items-center gap-2 text-[14px] font-semibold text-ink">
            <AlertTriangle className="h-4 w-4 text-warn" />
            Parcela do seu consórcio em atraso há {atraso.dias} {atraso.dias === 1 ? 'dia' : 'dias'}
          </p>
          <p className="max-w-[70ch] text-[13px] text-soft">
            {atraso.situacao === 'tolerancia'
              ? `Até o ${atraso.tolerancia}º dia nada muda. A partir do ${atraso.tolerancia + 1}º, as indicações deixam de contar nas campanhas e você não conquista premiações (a bonificação continua).`
              : `Passou dos ${atraso.tolerancia} dias: ${atraso.suspensos.map((d) => d.rotulo.toLowerCase()).join(' e ')} ${atraso.suspensos.length === 1 ? 'está suspenso' : 'estão suspensos'} até regularizar. A bonificação e o seu nível continuam.`}
          </p>
        </div>
      )}

      {/* 1. Dinheiro: o próximo pagamento é a carta com fio dourado, no meio; a receber e já recebido ao lado */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,1fr)]">
        <Card className="order-2 flex flex-col items-center justify-center p-4 text-center sm:p-6 lg:order-1">
          <Estatistica alinhar="centro" rotulo="A receber" valor={<Numero valor={totalAReceber} formato={reais} />} detalhe={`${aReceber.length} ${aReceber.length === 1 ? 'comissão agendada' : 'comissões agendadas'}`} />
        </Card>

        <section data-tour="card-receber" className="dark carta order-1 col-span-2 flex flex-col items-center rounded-[22px] px-6 pt-7 pb-6 text-center lg:order-2 lg:col-span-1">
          {proximoPag ? (
            <>
              <Recebimento centro valor={<Numero valor={proximoPag.valor} formato={reais} />} data={proximoPag.previsto} desde={proximoPag.indicacao.fechadoEm} rotulo={<span className="tracking-[0.2em] text-[11.5px] font-semibold uppercase text-brand">Próximo pagamento</span>} className="w-full max-w-[340px]" />
              <Botao variante="secundario" className="mt-5 rounded-full" onClick={() => setVendoPagamentos(true)}>
                Ver pagamentos <ArrowRight />
              </Botao>
            </>
          ) : (
            <>
              <p className="text-[11.5px] font-semibold tracking-[0.2em] text-brand uppercase">Próximo pagamento</p>
              <p className="my-auto max-w-[32ch] py-8 text-[13.5px] text-dim">Quando um contrato de indicação sua fechar, o valor e a data aparecem aqui.</p>
            </>
          )}
        </section>

        <Card className="order-3 flex flex-col items-center justify-center p-4 text-center sm:p-6">
          <Estatistica alinhar="centro" rotulo="Já recebido" valor={<Numero valor={recebido} formato={reais} />} tom="ok" detalhe={`em ${meusPags.filter((p) => p.pago).length} ${meusPags.filter((p) => p.pago).length === 1 ? 'contrato' : 'contratos'}`} />
        </Card>
      </div>

      {/* 2. Campanha do mês (quadrado com foto) + nível */}
      <div className={cx('mt-4 grid gap-4', cliente && 'lg:grid-cols-2')}>
        {cliente && (
        <div data-tour="card-campanha">
          {destaque ? (
            <CartaoCampanha c={destaque} niveis={dados.niveis} tamanho="destaque" className="h-full" />
          ) : (
            <Card className="flex h-full min-h-[320px] flex-col items-center justify-center p-8 text-center">
              <Gift className="h-8 w-8 text-faint" />
              <p className="mt-3 font-title text-[18px] font-semibold">Nenhuma campanha no momento</p>
              <p className="mt-1 max-w-[40ch] text-[13.5px] text-dim">Quando o Raul lançar uma, ela aparece aqui e você recebe um aviso.</p>
            </Card>
          )}
        </div>
        )}

        <Card data-tour="card-nivel" className="flex flex-col items-center p-6 text-center sm:px-8">
          <p className="flex items-center gap-1.5 text-[11.5px] font-semibold tracking-[0.2em] text-dim uppercase">
            Seu nível
            <button onClick={() => setAjuda(true)} aria-label="Como funciona para subir de nível" className="clicavel flex h-6 w-6 items-center justify-center rounded-full text-faint hover:bg-sunken hover:text-ink">
              <CircleHelp className="h-4 w-4" />
            </button>
          </p>
          <div className="mt-2 flex items-center gap-3">
            <InsigniaNivel nivel={nivel.atual} niveis={dados.niveis} tamanho={54} className="sobe-nivel" />
            <div className="text-left">
              <p className="font-title text-[32px] leading-none font-semibold tracking-[-0.03em]">{nivel.atual.nome}</p>
              <p className="mt-1 text-[13px] text-dim">
                <Numero valor={fechadas} /> {fechadas === 1 ? 'contrato fechado' : 'contratos fechados'}
              </p>
            </div>
          </div>

          <div className="mt-5 w-full max-w-[400px]">
            <BarraProgresso valor={pctNivel} altura={8} />
            <p className="mt-2 text-[13.5px] text-soft">
              {nivel.proximo ? (
                <>
                  Faltam <b className="font-semibold text-ink">{nivel.faltam} {nivel.faltam > 1 ? 'contratos' : 'contrato'}</b> para o {nivel.proximo.nome}
                </>
              ) : (
                'Você está no nível mais alto do programa.'
              )}
            </p>
          </div>

          <div className="mt-5 grid w-full gap-3 text-left sm:grid-cols-2">
            <div className="rounded-[14px] bg-sunken p-4">
              <p className="text-[12.5px] font-medium text-dim">Hoje, no {nivel.atual.nome}</p>
              <p className="mt-1.5 text-[14px] font-semibold text-ink">{comoGanha(nivel.atual)}</p>
              <p className="mt-0.5 text-[13px] text-dim">{quandoRecebe(nivel.atual)}</p>
              {cliente && nivel.atual.premios.filter((p) => !/^recebe/i.test(p)).slice(0, 2).map((p) => (
                <p key={p} className="mt-2 flex items-center gap-2 text-[13px] font-medium text-soft">
                  <Gift className="h-3.5 w-3.5 text-brand" /> {p}
                </p>
              ))}
            </div>
            {nivel.proximo ? (
              <div className="rounded-[14px] p-4 ring-1 ring-brand/35 ring-inset">
                <p className="text-[12.5px] font-medium text-brand">No {nivel.proximo.nome}</p>
                <p className="mt-1.5 text-[14px] font-semibold text-ink">{comoGanha(nivel.proximo)}</p>
                <p className="mt-0.5 text-[13px] text-dim">{quandoRecebe(nivel.proximo)}</p>
                {(cliente ? nivel.proximo.premios : [])
                  .filter((p) => !nivel.atual.premios.includes(p) && !/^recebe/i.test(p))
                  .slice(0, 2)
                  .map((p) => (
                    <p key={p} className="mt-2 flex items-center gap-2 text-[13px] text-soft">
                      <Lock className="h-3.5 w-3.5 text-dim" /> {p}
                    </p>
                  ))}
              </div>
            ) : (
              <div className="flex items-center rounded-[14px] p-4 text-[13px] text-dim ring-1 ring-line ring-inset">{cliente ? 'Você já tem todos os benefícios do programa.' : 'Você chegou ao nível mais alto do programa.'}</div>
            )}
          </div>

          {nivel.proximo && seFosseProximo > totalAReceber && (
            <p className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-brand-weak px-4 py-2.5 text-[13px] text-soft">
              <Sparkles className="h-4 w-4 shrink-0 text-brand" />
              <span>
                No {nivel.proximo.nome}, essas mesmas indicações dariam <b className="texto-ouro font-semibold">{reais(seFosseProximo - totalAReceber)} a mais</b>
              </span>
            </p>
          )}
        </Card>
      </div>

      {/* 3. Outras campanhas: quadradinhos com foto, lado a lado (só parceiro cliente) */}
      {cliente && (
      <section className="mt-9">
        <div className="mb-4 flex flex-col items-center text-center">
          <h2 className="font-title text-[20px] font-semibold tracking-[-0.015em]">Outras campanhas</h2>
          <span className="mt-1 flex items-center gap-1">
            <button onClick={() => setSugerindo(true)} className="clicavel flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-dim hover:bg-sunken hover:text-ink">
              <Lightbulb className="h-3.5 w-3.5" /> Sugerir uma
            </button>
            <Link href="/campanhas" className="flex h-8 items-center gap-1 rounded-full px-3 text-[13px] font-medium text-dim hover:bg-sunken hover:text-ink">
              Ver todas <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </span>
        </div>
        <div className="mx-auto flex max-w-[1000px] flex-wrap justify-center gap-3 lg:gap-4 [&>*]:w-[calc(50%-6px)] sm:[&>*]:w-[220px]">
          {outras.slice(0, 3).map((c) => (
            <CartaoCampanha key={c.id} c={c} niveis={dados.niveis} tamanho="mini" />
          ))}
          <button onClick={() => setSugerindo(true)} className="vidro clicavel flex aspect-square flex-col items-center justify-center gap-2 rounded-[18px] p-5 text-center text-[13px] text-dim hover:text-ink">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-weak text-brand">
              <Lightbulb className="h-5 w-5" />
            </span>
            <span className="font-semibold text-ink">Tem ideia de campanha?</span>
            Mande para o Raul.
          </button>
        </div>
      </section>
      )}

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
