import type { Bem } from "../scripts/lp/conta";
// Os cinco sonhos da página. `bem` diz qual conta usar (Investir usa a conta de imóvel).
export type Sonho = { id: string; nome: string; um: string; bem: Bem; foto: string; cena?: string; mini: string; pos?: string; frase: string; dicas: string[]; botao: string };
export const sonhos: Sonho[] = [
  { id: "casa", nome: "Casa", um: "uma casa", bem: "casa", foto: "/img/mod/imovel.webp", cena: "/img/b-hero.webp", mini: "/img/mod/imovel.webp", pos: "50% 72%",
    frase: "Prazo longo, para a parcela caber no lugar do aluguel.",
    dicas: ["O FGTS pode virar lance ou abater parcelas", "Serve para casa pronta, terreno ou construção", "Com a carta na mão, você negocia à vista"], botao: "Simular minha casa" },
  { id: "carro", nome: "Carro", um: "um carro", bem: "carro", foto: "/img/rev/veiculo.webp", mini: "/img/mod/veiculo.webp",
    frase: "Prazo curto e troca planejada, sem entrar em dívida com juros.",
    dicas: ["Vender o carro atual pode render o seu lance", "Serve para carro novo, seminovo ou moto", "Dá para planejar a próxima troca desde já"], botao: "Simular meu carro" },
  { id: "maquina", nome: "Máquinas", um: "uma máquina", bem: "maquina", foto: "/img/rev/pesados.webp", mini: "/img/mod/pesados.webp", pos: "50% 50%",
    frase: "O equipamento entra sem prender o caixa do negócio.",
    dicas: ["Parcela previsível, que entra no planejamento", "Lance na época em que o dinheiro da safra entra", "Serve para caminhão, trator e implemento"], botao: "Simular minha máquina" },
  { id: "reforma", nome: "Reforma", um: "uma reforma", bem: "reforma", foto: "/img/mod/servicos.webp", mini: "/img/mod/servicos.webp", pos: "50% 62%",
    frase: "Carta menor e plano curto, no lugar do parcelado do cartão.",
    dicas: ["Obra com o valor inteiro na mão, sem parar no meio", "Bom para o que você já sabe que vai fazer", "Também serve para estudo, saúde ou viagem"], botao: "Simular minha reforma" },
  { id: "investir", nome: "Investir", um: "um imóvel para investir", bem: "casa", foto: "/img/rev/investimento.webp", mini: "/img/mod/investimento.webp", pos: "60% 50%",
    frase: "Sem pressa para receber, dá para escolher a melhor hora.",
    dicas: ["Comprar para alugar e usar o aluguel na parcela", "Mais de uma carta, em momentos diferentes", "O patrimônio cresce junto com o plano"], botao: "Simular meu investimento" },
];
