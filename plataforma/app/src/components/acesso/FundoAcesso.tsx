/** Troque aqui a foto do login/convite (arquivo em public/). */
export const FOTO_ACESSO = { src: '/login-raul-mesa.webp', posicao: '18% 30%' }

/**
 * Fundo das telas de acesso (RC Connect): a foto do Raul ocupando a tela, bem escurecida, com luz dourada no centro,
 * para o cartão de vidro ter o que desfocar. Só uma aproximação lenta da foto na entrada.
 */
export function FundoAcesso() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden bg-[#09090a]">
      <div className="fundo-foto absolute inset-0 bg-cover opacity-90" style={{ backgroundImage: `url(${FOTO_ACESSO.src})`, backgroundPosition: FOTO_ACESSO.posicao }} />
      <div className="absolute inset-0 bg-[#09090a]/[0.84] lg:bg-transparent lg:bg-[radial-gradient(34%_75%_at_50%_50%,rgb(9_9_10/0.82)_0%,rgb(9_9_10/0.68)_55%,rgb(9_9_10/0.38)_100%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(40%_30%_at_50%_30%,rgb(221_176_69/0.12),transparent_70%)]" />
    </div>
  )
}
