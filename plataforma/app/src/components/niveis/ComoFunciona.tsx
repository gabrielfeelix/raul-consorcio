'use client'

import { useState } from 'react'
import { BadgeCheck, CalendarClock, HandCoins, MessageCircle, UserPlus } from 'lucide-react'
import { Botao, cx, Modal } from '@/components/ds'
import { useLoja, useParceiroAtual } from '@/lib/loja'
import { ehParceiroCliente, niveisOrdenados, reais } from '@/lib/regras'
import { Insignia } from './Insignia'
import { ilustracaoDoNivel } from '@/lib/regras'

/** Ilustração de cada passo: ícone grande num círculo, com dois anéis atrás. Simples e sem cara de banco de imagens. */
function Ilustra({ children }: { children: React.ReactNode }) {
  return (
    <span className="relative mx-auto flex h-[132px] w-[132px] items-center justify-center">
      <span className="absolute inset-0 rounded-full bg-sunken" />
      <span className="absolute inset-[18px] rounded-full bg-sunken-2" />
      <span className="relative flex h-[64px] w-[64px] items-center justify-center rounded-full bg-ink text-on-ink [&_svg]:size-7">{children}</span>
    </span>
  )
}

/** Onboarding em modal: como funciona o programa e como subir de nível. Abre pelo "?" do nível e no primeiro acesso. */
export function ComoFunciona({ aberto, onFechar, onTerminar }: { aberto: boolean; onFechar: () => void; onTerminar?: () => void }) {
  const { dados } = useLoja()
  const niveis = niveisOrdenados(dados.niveis)
  const [passo, setPasso] = useState(0)
  const quando = dados.etapasPagamento.map((e) => `${e.percentual}% na ${e.parcelaGatilho}ª parcela`).join(' e ')
  const cliente = ehParceiroCliente(useParceiroAtual())
  const passos = [
    { ilustra: <UserPlus />, titulo: 'Você indica alguém', texto: 'Só o nome, o telefone e quem é a pessoa. Leva um minuto. Pode ser seu pai, um colega, o vizinho que quer sair do aluguel.' },
    { ilustra: <MessageCircle />, titulo: 'O Raul conversa com ela', texto: 'Ele entende o momento da pessoa sem empurrar nada. Você acompanha cada passo aqui: contato, negociação e fechamento.' },
    { ilustra: <HandCoins />, titulo: 'Fechou, você recebe', texto: `A bonificação aparece com o valor e a previsão. Você recebe ${quando}, quando a pessoa que você indicou paga.` },
    {
      ilustra: <BadgeCheck />,
      titulo: 'Cada contrato fechado sobe você de nível',
      texto: 'Os níveis contam os contratos fechados das suas indicações. Subindo, a sua bonificação aumenta.',
      extra: (
        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-5">
          {niveis.map((n) => (
            <div key={n.id} className="flex flex-col items-center rounded-[14px] bg-sunken px-2 py-3 text-center">
              <Insignia cor={n.cor} tipo={ilustracaoDoNivel(dados.niveis, n)} tamanho={36} />
              <span className="mt-1.5 text-[13px] font-semibold text-ink">{n.nome}</span>
              <span className="text-[11.5px] text-dim">{n.minFechadas === 0 ? 'ao entrar' : `${n.minFechadas} contratos`}</span>
              <span className="mt-1 text-[11.5px] font-medium text-soft">{reais(n.valorPor100k)}/100 mil</span>
            </div>
          ))}
        </div>
      ),
    },
    // campanha é só de quem é cliente
    ...(cliente ? [{ ilustra: <CalendarClock />, titulo: 'Fique de olho nas campanhas', texto: 'Além dos níveis, o Raul lança campanhas com prêmios por tempo limitado (iPhone, viagem, jantar). Você recebe um aviso quando sai uma nova.' }] : []),
  ]
  const p = passos[passo]
  const ultimo = passo === passos.length - 1
  const fechar = () => {
    setPasso(0)
    onFechar()
  }
  return (
    <Modal
      aberto={aberto}
      onFechar={fechar}
      titulo="Como funciona o programa"
      largura={560}
      rodape={
        <>
          <span className="mr-auto flex items-center gap-1.5" aria-label={`Passo ${passo + 1} de ${passos.length}`}>
            {passos.map((_, i) => (
              <span key={i} className={cx('h-1.5 rounded-full transition-all', i === passo ? 'w-5 bg-ink' : 'w-1.5 bg-sunken-2')} />
            ))}
          </span>
          {passo > 0 && (
            <Botao variante="secundario" onClick={() => setPasso(passo - 1)}>
              Voltar
            </Botao>
          )}
          <Botao
            variante={ultimo ? 'marca' : 'primario'}
            onClick={() => {
              if (!ultimo) return setPasso(passo + 1)
              fechar()
              onTerminar?.()
            }}
          >
            {ultimo ? (onTerminar ? 'Fazer o tour pela tela' : 'Entendi') : 'Próximo'}
          </Botao>
        </>
      }
    >
      <div key={passo} className="entra-pagina flex flex-col items-center pt-2 pb-2 text-center">
        <Ilustra>{p.ilustra}</Ilustra>
        <p className="mt-5 text-[12px] font-semibold tracking-[0.06em] text-faint uppercase">
          Passo {passo + 1} de {passos.length}
        </p>
        <h3 className="mt-1.5 font-title text-[22px] leading-tight font-semibold tracking-[-0.02em] text-ink">{p.titulo}</h3>
        <p className="mt-2 max-w-[44ch] text-[14px] leading-relaxed text-dim">{p.texto}</p>
        {'extra' in p && p.extra}
      </div>
    </Modal>
  )
}
