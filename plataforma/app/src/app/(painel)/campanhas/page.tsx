'use client'

import { TextoRegras } from '@/components/regras/Regras'
import { regrasDe } from '@/lib/regrasPrograma'

import { useEffect, useState } from 'react'
import { Lightbulb, Settings2 } from 'lucide-react'
import { Avatar, Botao, BotaoLink, Card, Lista, ItemLista, PageHeader, Secao } from '@/components/ds'
import { CartaoCampanha, ModalSugestao } from '@/components/campanhas/Campanhas'
import { AvisoAtraso } from '@/components/inicio/AvisoAtraso'
import { useLoja, useAcesso, useParceiroAtual } from '@/lib/loja'
import { ehParceiroCliente, haQuanto, ordenarParaDestaque, statusCampanha } from '@/lib/regras'

/** Campanhas: o parceiro vê as do nível dele (ativas, próximas, encerradas); o Raul vê todas e as sugestões. */
export default function Campanhas() {
  const { dados, sessao, marcarSugestoesLidas } = useLoja()
  const parceiro = useParceiroAtual()
  const acesso = useAcesso('campanhas')
  const [sugerindo, setSugerindo] = useState(false)
  const sugestoes = dados.sugestoes ?? []
  const naoLidas = sugestoes.some((s) => !s.lida)
  const ehRaul = sessao?.papel === 'raul'

  // o Raul abrir a página conta como ler as sugestões
  useEffect(() => {
    if (ehRaul && naoLidas && acesso === 'editar') {
      const t = setTimeout(() => void marcarSugestoesLidas(), 1500)
      return () => clearTimeout(t)
    }
  }, [ehRaul, naoLidas, acesso, marcarSugestoesLidas])

  if (ehRaul && acesso === 'nenhum') return <p className="py-10 text-center text-[14px] text-dim">Sua função não tem acesso às campanhas.</p>
  // campanhas são do parceiro cliente; o indicador não entra nem pelo endereço direto
  if (!ehRaul && parceiro && !ehParceiroCliente(parceiro))
    return <p className="py-10 text-center text-[14px] text-dim">As campanhas são para parceiros que também são clientes do Raul. Fale com ele para saber como participar.</p>

  const base = dados.campanhas
  const ativas = ordenarParaDestaque(base.filter((c) => statusCampanha(c) === 'ativa'))
  const proximas = base.filter((c) => statusCampanha(c) === 'agendada').sort((a, b) => a.inicio.localeCompare(b.inicio))
  const encerradas = base.filter((c) => statusCampanha(c) === 'encerrada').sort((a, b) => b.fim.localeCompare(a.fim))

  return (
    <>
      {parceiro && <AvisoAtraso parceiro={parceiro} />}
      <PageHeader
        title="Campanhas"
        subtitle={parceiro ? 'Prêmios por tempo limitado. Valem os contratos fechados dentro do período.' : 'Prêmios por tempo limitado, separados dos níveis. Cada parceiro vê as do nível dele.'}
        actions={
          parceiro ? (
            <Botao variante="secundario" tamanho="lg" onClick={() => setSugerindo(true)}>
              <Lightbulb /> Sugerir campanha
            </Botao>
          ) : (
            acesso === 'editar' && (
              <BotaoLink href="/admin/campanhas" variante="secundario" tamanho="lg">
                <Settings2 /> Gerenciar campanhas
              </BotaoLink>
            )
          )
        }
      />

      {ativas.length > 0 && (
        <Secao titulo="Ativas agora" descricao={ativas.length === 1 ? 'Uma campanha valendo.' : `${ativas.length} campanhas valendo.`}>
          <div className="grid gap-4 lg:grid-cols-2">
            {ativas.map((c, i) => (
              <CartaoCampanha key={c.id} c={c} niveis={dados.niveis} tamanho={i === 0 && ativas.length % 2 === 1 ? 'destaque' : 'normal'} className={i === 0 && ativas.length % 2 === 1 ? 'lg:col-span-2' : undefined} />
            ))}
          </div>
        </Secao>
      )}

      {proximas.length > 0 && (
        <Secao titulo="Próximas" descricao="Já anunciadas. Começam a valer na data indicada.">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {proximas.map((c) => (
              <CartaoCampanha key={c.id} c={c} niveis={dados.niveis} />
            ))}
          </div>
        </Secao>
      )}

      {encerradas.length > 0 && (
        <Secao titulo="Encerradas">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-5">
            {encerradas.map((c) => (
              <CartaoCampanha key={c.id} c={c} niveis={dados.niveis} tamanho="mini" />
            ))}
          </div>
        </Secao>
      )}

      {ativas.length + proximas.length + encerradas.length === 0 && <p className="py-16 text-center text-[14px] text-dim">{ehRaul ? 'Nenhuma campanha publicada.' : 'Nenhuma campanha por enquanto. Quando o Raul lançar uma, você recebe um aviso.'}</p>}

      {ehRaul && (
        <Secao titulo="Sugestões dos parceiros" descricao="Ideias que os parceiros mandaram pela tela de campanhas.">
          <Card className="p-2">
            {sugestoes.length === 0 ? (
              <p className="px-4 py-6 text-center text-[13px] text-dim">Quando um parceiro sugerir uma campanha, aparece aqui.</p>
            ) : (
              <Lista>
                {sugestoes.map((s) => {
                  const p = dados.parceiros.find((x) => x.id === s.parceiroId)
                  return (
                    <ItemLista
                      key={s.id}
                      inicio={<Avatar nome={p?.nome ?? '?'} tamanho={34} foto={p?.foto} />}
                      titulo={<span className="font-medium whitespace-normal">{s.texto}</span>}
                      sub={`${p?.nome ?? 'Parceiro'} · ${haQuanto(s.em)}`}
                      fim={!s.lida && <span className="text-[12px] font-semibold text-ink">Nova</span>}
                    />
                  )
                })}
              </Lista>
            )}
          </Card>
        </Secao>
      )}

      <Secao titulo="Regras das campanhas" descricao={ehRaul ? 'O texto que os parceiros leem. Edite em Administração → Regras.' : 'Como as campanhas funcionam no RC Connect.'}>
        <Card className="p-6 sm:p-8">
          <TextoRegras texto={regrasDe(dados).campanhas} className="mx-auto max-w-[760px]" />
        </Card>
      </Secao>

      {parceiro && <ModalSugestao aberto={sugerindo} onFechar={() => setSugerindo(false)} />}
    </>
  )
}
