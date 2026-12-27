// Conta única das LPs. Imóvel usa os padrões da calculadora do Raul (28% de taxa + 2% de reserva, 240 meses, 12% a.a. no banco, 30% de entrada).
// Carro, máquina e reforma são hipóteses: confirmar com o Raul.
export type Bem = "casa" | "carro" | "maquina" | "reforma";
type Regra = { um: string; seu: string; prazo: number; taxa: number; juros: number; mesesBanco: number; entrada: number; min: number; max: number; passo: number; inicio: number };
export const BENS: Record<Bem, Regra> = {
  casa: { um: "uma casa", seu: "Sua casa nova", prazo: 240, taxa: 0.3, juros: 1.12 ** (1 / 12) - 1, mesesBanco: 240, entrada: 0.3, min: 100e3, max: 1e6, passo: 10e3, inicio: 300e3 },
  carro: { um: "um carro", seu: "Seu carro novo", prazo: 80, taxa: 0.17, juros: 0.018, mesesBanco: 60, entrada: 0.3, min: 30e3, max: 300e3, passo: 5e3, inicio: 90e3 },
  maquina: { um: "uma máquina", seu: "Sua máquina nova", prazo: 100, taxa: 0.18, juros: 0.015, mesesBanco: 60, entrada: 0.3, min: 100e3, max: 1.5e6, passo: 10e3, inicio: 400e3 },
  reforma: { um: "uma reforma", seu: "Sua reforma", prazo: 40, taxa: 0.2, juros: 0.03, mesesBanco: 36, entrada: 0, min: 10e3, max: 150e3, passo: 5e3, inicio: 40e3 },
};
export function conta(bem: Bem, valor: number) {
  const b = BENS[bem], total = valor * (1 + b.taxa), financiado = valor * (1 - b.entrada);
  const parcelaBanco = (financiado * b.juros) / (1 - (1 + b.juros) ** -b.mesesBanco);
  const banco = valor * b.entrada + parcelaBanco * b.mesesBanco;
  return { parcela: Math.round(total / b.prazo / 5) * 5, total, parcelaBanco: Math.round(parcelaBanco / 5) * 5, banco, entrada: valor * b.entrada, diferenca: banco - total };
}
/** Quanto de bem cabe numa parcela, arredondado para baixo no passo da régua. */
export const cabe = (bem: Bem, parcela: number) => { const b = BENS[bem]; return Math.floor((parcela * b.prazo) / (1 + b.taxa) / b.passo) * b.passo; };
export const brl = (v: number) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
export const curto = (v: number) => (v >= 999500 ? `R$\u00a0${(v / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 2 })}\u00a0${v < 1995000 ? "milhão" : "milhões"}` : `R$\u00a0${Math.round(v / 1000)}\u00a0mil`);
export const tempo = (m: number) => { const a = Math.floor(m / 12), r = m % 12; return `${a} anos${r ? ` e ${r} meses` : ""}`; };
export function nota(bem: Bem) {
  const b = BENS[bem], pct = (v: number) => (v * 100).toLocaleString("pt-BR", { maximumFractionDigits: 2 });
  return `Estimativa. Consórcio em ${b.prazo} meses com ${pct(b.taxa)}% de taxas no total. Banco em ${b.mesesBanco} meses, ${b.entrada ? `com ${pct(b.entrada)}% de entrada e ` : "com "}juros de ${pct(b.juros)}% ao mês. No consórcio, o seguro entra à parte e a parcela é corrigida uma vez por ano junto com o valor da carta.`;
}
