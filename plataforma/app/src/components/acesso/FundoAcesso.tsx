/** Troque aqui a foto do login/convite (arquivo em public/). */
export const FOTO_ACESSO = { src: '/login-raul.webp', posicao: '22% 30%' }

/**
 * Fundo das telas de acesso (RC Connect): a foto do Raul ocupando a tela, bem escurecida, com luz dourada no centro,
 * para o cartão de vidro ter o que desfocar. Só uma aproximação lenta da foto na entrada.
 */
export function FundoAcesso() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden bg-[#09090a]">
      <div className="fundo-foto absolute inset-0 bg-cover opacity-70" style={{ backgroundImage: `url(${FOTO_ACESSO.src})`, backgroundPosition: FOTO_ACESSO.posicao }} />
      <div className="absolute inset-0 bg-[radial-gradient(70%_60%_at_50%_42%,rgb(9_9_10/0.55)_0%,rgb(9_9_10/0.88)_70%,#09090a_100%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(40%_30%_at_50%_30%,rgb(221_176_69/0.12),transparent_70%)]" />
    </div>
  )
}
