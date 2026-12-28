import type { Bem } from "../scripts/lp/conta";
// Os cinco sonhos da página. `bem` diz qual conta usar (Investir usa a conta de imóvel). Fotos reais do Unsplash em /img/exp.
export type Sonho = { id: string; nome: string; seu: string; doBem: string; bem: Bem; foto: string; mini: string; pos: string; frase: string; dica: string; botao: string };
const f = (id: string) => ({ id, foto: `/img/exp/${id}.webp`, mini: `/img/exp/${id}-m.webp` });
export const sonhos: Sonho[] = [
  { ...f("casa"), nome: "Casa", seu: "Sua casa", doBem: "da casa", bem: "casa", pos: "50% 40%",
    frase: "Prazo longo, para a parcela caber no lugar do aluguel.",
    dica: "O FGTS pode virar lance ou abater parcelas, e a carta serve para casa pronta, terreno ou construção.", botao: "Simular minha casa" },
  { ...f("carro"), nome: "Carro", seu: "Seu carro", doBem: "do carro", bem: "carro", pos: "50% 62%",
    frase: "Prazo curto e troca planejada, sem dívida com juros.",
    dica: "Vender o carro atual pode render o seu lance. Serve para carro novo, seminovo ou moto.", botao: "Simular meu carro" },
  { ...f("maquina"), nome: "Caminhão", seu: "Seu caminhão", doBem: "do caminhão", bem: "maquina", pos: "50% 62%",
    frase: "O equipamento entra sem prender o caixa do negócio.",
    dica: "Parcela previsível, com lance na época em que o dinheiro entra. Serve também para trator e implemento.", botao: "Simular meu caminhão" },
  { ...f("reforma"), nome: "Reforma", seu: "Sua reforma", doBem: "da reforma", bem: "reforma", pos: "50% 55%",
    frase: "Carta menor e plano curto, no lugar do parcelado do cartão.",
    dica: "Você faz a obra com o valor inteiro na mão. Também serve para estudo, saúde ou viagem.", botao: "Simular minha reforma" },
  { ...f("investir"), nome: "Investir", seu: "Seu imóvel para investir", doBem: "do imóvel", bem: "casa", pos: "50% 50%",
    frase: "Sem pressa para receber, dá para escolher a melhor hora.",
    dica: "Você pode comprar, alugar e usar o aluguel para ajudar na parcela.", botao: "Simular meu investimento" },
];
