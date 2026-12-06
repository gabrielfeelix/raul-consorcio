'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ArrowRight, Gift, Lightbulb, Lock, Plus } from 'lucide-react'
import { CartaoCampanha, ModalSugestao } from '@/components/campanhas/Campanhas'
import { MarcaDagua } from '@/components/layout/Marca'
import { abrirNovaIndicacao } from '@/components/acoes/Acoes'
import { InsigniaNivel } from '@/components/niveis/Insignia'
import { NovoNivel } from './NovoNivel'
import { Botao, BotaoLink, Card, CardHeader, cx, Numero, PageHeader } from '@/components/ds'
import { useLoja, useParceiroAtual } from '@/lib/loja'
import { campanhasDoNivel, dataCurta, diasAte, fechouContrato, haQuanto, niveisOrdenados, nivelDoParceiro, pagamentos, primeiroNome, reais } from '@/lib/regras'
import type { Nivel } from '@/lib/tipos'

const comoGanha = (n: Nivel) => `${reais(n.valorFixo)} + ${reais(n.valorPor100k)} a cada R$ 100 mil`
const quandoRecebe = (n: Nivel) => (n.mesmoMes ? 'Recebe no mesmo mês do fechamento' : `Recebe ${n.prazoDias} dias após o fechamento`)

export function InicioParceiro() {
  const { dados } = useLoja()
  const parceiro = useParceiroAtual()
  const [sugerindo, setSugerindo] = useState(false)
  if (!parceiro) return null

  const minhas = dados.indicacoes.filter((i) => i.parceiroId === parceiro.id).sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
  const nivel = nivelDoParceiro(dados, parceiro.id)
  const niveis = niveisOrdenados(dados.niveis)
  const fechadas = minhas.filter(fechouContrato).length
  const meusPags = pagamentos(dados).filter((p) => p.parceiro.id === parceiro.id)
  const aReceber = meusPags.filter((p) => !p.pago)
  const recebido = meusPags.filter((p) => p.pago).reduce((s, p) => s + p.valor, 0)
  const proximoPag = aReceber[0]
  const emAndamento = minhas.filter((i) => ['nova', 'contato', 'sem_resposta', 'negociacao'].includes(i.etapa)).length

  const campanhas = campanhasDoNivel(dados.campanhas ?? [], nivel.atual.id)

  const novidades = minhas
    .flatMap((i) => i.eventos.filter((e) => e.visivelParceiro && e.tipo !== 'criada' && new Date(e.em) <= new Date()).map((e) => ({ e, i })))
    .sort((a, b) => b.e.em.localeCompare(a.e.em))
    .slice(0, 6)

  return (
    <>
      <PageHeader
        title={`Olá, ${primeiroNome(parceiro.nome)}`}
        subtitle="Aqui você acompanha suas indicações e o que vai receber."
        actions={
          <Botao variante="marca" tamanho="lg" data-tour="btn-indicar" onClick={() => abrirNovaIndicacao()}>
            <Plus /> Indicar alguém
          </Botao>
        }
      />

      {/* 1ª linha: onde estou (nível) e o que vou receber */}
      <div className="grid gap-3 lg:grid-cols-[1.35fr_1fr]">
        <section data-tour="card-nivel" className="relative overflow-hidden rounded-[12px] bg-[#141518] p-5 text-white shadow-card ring-1 ring-white/[0.06] sm:p-6">
          <MarcaDagua className="-right-16 -bottom-24 w-[340px]" />
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <InsigniaNivel nivel={nivel.atual} niveis={dados.niveis} tamanho={56} className="sobe-nivel" />
              <div>
                <p className="text-[13px] font-medium text-white/55">Seu nível</p>
                <p className="mt-1 font-title text-[30px] leading-none font-bold tracking-[-0.02em]">{nivel.atual.nome}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="font-title text-[30px] leading-none font-bold">
                <Numero valor={fechadas} />
              </p>
              <p className="mt-1 text-[12px] text-white/55">contrato{fechadas === 1 ? '' : 's'} fechado{fechadas === 1 ? '' : 's'}</p>
            </div>
          </div>

          <div className="mt-6">
            <p className="text-[14px] text-white/80">
              {nivel.proximo ? (
                <>
                  Faltam <b className="text-white">{nivel.faltam} contrato{nivel.faltam > 1 ? 's' : ''}</b> para o <b className="text-white">{nivel.proximo.nome}</b>
                </>
              ) : (
                'Você está no nível mais alto do programa.'
              )}
            </p>
            <div className="mt-3 flex items-center gap-1.5">
              {niveis.map((n, k) => {
                const passou = k < nivel.indice
                const atual = k === nivel.indice
                return (
                  <div key={n.id} className="flex flex-1 flex-col gap-2">
                    <span className="h-1.5 overflow-hidden rounded-full bg-white/10">
                      <span className="cresce-x-lento block h-full rounded-full bg-white" style={{ width: passou ? '100%' : atual ? `${nivel.proximo ? Math.max(6, ((fechadas - nivel.atual.minFechadas) / (nivel.proximo.minFechadas - nivel.atual.minFechadas)) * 100) : 100}%` : '0%', animationDelay: `${250 + k * 180}ms` }} />
                    </span>
                    <span className={cx('flex items-center gap-1.5 text-[11.5px] font-medium', k <= nivel.indice ? 'text-white' : 'text-white/40')}>
                      <span className="h-1.5 w-1.5 rounded-full" style={{ background: n.cor }} />
                      {n.nome}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>

          <dl className="relative mt-6 grid gap-x-6 gap-y-4 border-t border-white/[0.08] pt-5 text-[13px] sm:grid-cols-2">
            <div>
              <dt className="text-white/50">No {nivel.atual.nome}, hoje</dt>
              <dd className="mt-1 font-semibold">{comoGanha(nivel.atual)}</dd>
              <dd className="mt-0.5 text-white/60">{quandoRecebe(nivel.atual)}</dd>
              {nivel.atual.premios.map((p) => (
                <dd key={p} className="mt-1.5 flex items-center gap-2 font-medium">
                  <Gift className="h-3.5 w-3.5 text-white/60" /> {p}
                </dd>
              ))}
            </div>
            {nivel.proximo ? (
              <div className="rounded-[10px] bg-white/[0.05] p-3.5">
                <dt className="flex items-center justify-between text-white/50">
                  No {nivel.proximo.nome}
                  <Link href="/premios" className="text-[12px] font-medium text-white/60 hover:text-white">
                    Ver níveis
                  </Link>
                </dt>
                <dd className="mt-1 font-semibold text-white/85">{comoGanha(nivel.proximo)}</dd>
                <dd className="mt-0.5 text-white/55">{quandoRecebe(nivel.proximo)}</dd>
                {nivel.proximo.premios
                  .filter((p) => !nivel.atual.premios.includes(p))
                  .map((p) => (
                    <dd key={p} className="mt-1.5 flex items-center gap-2 text-white/55">
                      <Lock className="h-3.5 w-3.5" /> {p}
                    </dd>
                  ))}
              </div>
            ) : (
              <div>
                <dt className="text-white/50">Nível mais alto</dt>
                <dd className="mt-1 text-white/70">Você já tem todos os benefícios do programa.</dd>
              </div>
            )}
          </dl>
        </section>

        <Card data-tour="card-receber" className="flex flex-col p-5 sm:p-6">
          <p className="text-[13px] font-medium text-dim">A receber</p>
          <p className="mt-1.5 font-title text-[34px] leading-none font-bold tracking-[-0.02em]">
            <Numero valor={aReceber.reduce((s, p) => s + p.valor, 0)} formato={reais} />
          </p>
          <div className="mt-3 flex items-baseline justify-between rounded-[9px] bg-sunken px-3.5 py-2.5 text-[13px]">
            <span className="text-dim">Total já recebido</span>
            <b className="font-mono text-[15px] font-semibold text-ok">{reais(recebido)}</b>
          </div>

          {proximoPag ? (
            <div className="mt-5 flex items-center gap-3 rounded-[9px] bg-sunken p-3.5">
              <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-[8px] bg-panel shadow-card">
                <span className="text-[10px] leading-none text-dim uppercase">{new Date(proximoPag.previsto).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}</span>
                <span className="font-title text-[17px] leading-tight font-bold">{new Date(proximoPag.previsto).getDate()}</span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[13.5px] font-semibold">Próximo pagamento: {reais(proximoPag.valor)}</p>
                <p className="truncate text-[12.5px] text-dim">
                  Indicação de {proximoPag.indicacao.nome.split(' ')[0]} · {diasAte(proximoPag.previsto) === 0 ? 'previsto para hoje' : diasAte(proximoPag.previsto) < 0 ? 'em processamento' : diasAte(proximoPag.previsto) === 1 ? 'falta 1 dia' : `faltam ${diasAte(proximoPag.previsto)} dias`}
                </p>
              </div>
            </div>
          ) : (
            <p className="mt-5 rounded-[9px] border border-dashed border-line p-4 text-[13px] text-dim">Quando um contrato de indicação sua fechar, a data e o valor aparecem aqui.</p>
          )}

          {aReceber.length > 1 && (
            <ul className="mt-auto pt-4">
              {aReceber.slice(1, 4).map((p) => (
                <li key={p.indicacao.id} className="flex items-center justify-between border-t border-line-soft py-2.5 text-[13px]">
                  <span className="text-soft">{p.indicacao.nome}</span>
                  <span className="font-mono">
                    {reais(p.valor)} <span className="text-faint">· {dataCurta(p.previsto)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {/* 2ª linha: campanhas (o Raul pediu como prioridade, acima das indicações) */}
      <Card className="mt-3">
        <CardHeader
          title="Campanhas"
          extra={campanhas.length ? `${campanhas.filter((c) => new Date(c.inicio) <= new Date()).length} ativa${campanhas.filter((c) => new Date(c.inicio) <= new Date()).length === 1 ? '' : 's'} para você` : undefined}
          action={
            <Botao variante="fantasma" tamanho="sm" onClick={() => setSugerindo(true)}>
              <Lightbulb /> Sugerir campanha
            </Botao>
          }
        />
        {campanhas.length === 0 ? (
          <p className="px-5 pb-5 text-[13px] text-dim">Nenhuma campanha no momento. Quando o Raul lançar uma, ela aparece aqui.</p>
        ) : (
          <div className="flex flex-wrap justify-center gap-3 px-5 pb-5">
            {campanhas.map((c) => (
              <CartaoCampanha key={c.id} c={c} niveis={dados.niveis} className="w-full sm:w-[calc(50%-6px)] xl:w-[calc(33.333%-8px)]" />
            ))}
          </div>
        )}
      </Card>

      {/* 3ª linha: atalho para as indicações e o que aconteceu com elas */}
      <div className="mt-3 grid gap-3 lg:grid-cols-[1.35fr_1fr]">
        <Card data-tour="lista-indicacoes" className="flex flex-col items-center justify-center gap-4 px-6 py-8 text-center">
          <div>
            <p className="font-title text-[44px] leading-none font-bold tracking-[-0.03em]">
              <Numero valor={minhas.length} />
            </p>
            <p className="mt-2 text-[14px] text-dim">
              {minhas.length === 1 ? 'indicação' : 'indicações'} · {emAndamento} em andamento · {fechadas} fechada{fechadas === 1 ? '' : 's'}
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <BotaoLink href="/indicacoes" tamanho="lg">
              Ver minhas indicações <ArrowRight />
            </BotaoLink>
            <Botao variante="secundario" tamanho="lg" onClick={() => abrirNovaIndicacao()}>
              <Plus /> Indicar alguém
            </Botao>
          </div>
        </Card>

        <Card>
          <CardHeader title="Atualizações" />
          {novidades.length === 0 ? (
            <p className="px-5 pb-5 text-[13px] text-dim">Cada avanço nas suas indicações aparece aqui.</p>
          ) : (
            <ul className="relative px-5 pb-4">
              {novidades.map(({ e, i }, k) => (
                <li key={e.id} className="relative flex gap-3 pb-3.5">
                  {k < novidades.length - 1 && <span className="absolute top-3 left-[5px] h-full w-px bg-line" />}
                  <span className={cx('relative mt-1.5 h-[11px] w-[11px] shrink-0 rounded-full border-2 border-panel', e.tipo === 'fechado' || e.tipo === 'pago' ? 'bg-ok' : e.tipo === 'sem_resposta' ? 'bg-warn' : 'bg-ink')} />
                  <span className="min-w-0">
                    <Link href={`/indicacoes/${i.id}`} className="block text-[13.5px] hover:underline">
                      <b className="font-semibold">{i.nome.split(' ')[0]}</b> · {e.texto.replace(/^Movido para (Em )?/, (_m, em) => (em ? 'agora em ' : 'agora: '))}
                    </Link>
                    <span className="text-[12px] text-faint">{haQuanto(e.em)}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {parceiro.viuTour && <NovoNivel parceiro={parceiro} />}
      <ModalSugestao parceiroId={parceiro.id} aberto={sugerindo} onFechar={() => setSugerindo(false)} />
    </>
  )
}
