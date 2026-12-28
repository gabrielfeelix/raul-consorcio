// Comum às versões 13, 14 e 15: simulação e progresso de rolagem.
import { BENS, brl, conta, curto, nota, tempo, type Bem } from "./conta";
import { linkZap } from "./zap";
const $$ = <T extends HTMLElement>(s: string) => [...document.querySelectorAll<T>(s)];
export const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Chama `f` com 0 a 1 enquanto o topo de `el` vai de `de` até `ate` (frações da altura da tela). */
export function rolagem(el: HTMLElement, de: number, ate: number, f: (p: number) => void) {
  let q = 0;
  const ver = () => { q = 0; f(Math.max(0, Math.min(1, (de * innerHeight - el.getBoundingClientRect().top) / ((de - ate) * innerHeight)))); };
  const pedir = () => { q ||= requestAnimationFrame(ver); };
  addEventListener("scroll", pedir, { passive: true }); addEventListener("resize", pedir); ver();
}

const form = document.querySelector<HTMLFormElement>("[data-sim]");
if (form) {
  const nome: Record<Bem, string> = { casa: "Imóvel", carro: "Carro", maquina: "Máquina", reforma: "Reforma" };
  const campo = form.querySelector<HTMLInputElement>("[data-campo]"), faixa = form.querySelector<HTMLInputElement>("[data-faixa]");
  const mil = (v: number) => v.toLocaleString("pt-BR");
  let bem: Bem = "casa", valor = BENS.casa.inicio;
  const por = (o: Record<string, string>) => { for (const k in o) $$(`[data-o="${k}"]`).forEach((e) => { if (e.textContent !== o[k]) e.textContent = o[k]; }); };
  const calcular = () => {
    const c = conta(bem, valor), b = BENS[bem];
    por({ valor: brl(valor), parcela: brl(c.parcela), tempo: tempo(b.prazo), meses: `${b.prazo} meses`, total: curto(c.total), banco: curto(c.banco), dif: curto(c.diferenca), bem: nome[bem], nota: nota(bem), min: curto(b.min), max: curto(b.max) });
    if (faixa) { faixa.value = String(valor); faixa.style.setProperty("--v", `${((Number(faixa.value) - b.min) / (b.max - b.min)) * 100}%`); faixa.setAttribute("aria-valuetext", brl(valor)); }
    const h = linkZap(`Oi Raul! Simulei no site ${b.um} de ${brl(valor)}, com parcela perto de ${brl(c.parcela)}. Pode me ajudar com o plano?`);
    $$<HTMLAnchorElement>("[data-zap]").forEach((a) => (a.href = h));
  };
  const trocar = (n: Bem) => { bem = n; const b = BENS[n]; valor = b.inicio; if (faixa) { faixa.min = String(b.min); faixa.max = String(b.max); faixa.step = String(b.passo); } if (campo) campo.value = mil(valor); calcular(); };
  form.addEventListener("submit", (e) => e.preventDefault());
  form.querySelectorAll<HTMLInputElement | HTMLSelectElement>("[name=bem]").forEach((i) => i.addEventListener("change", () => trocar(i.value as Bem)));
  faixa?.addEventListener("input", () => { valor = Number(faixa.value); if (campo) campo.value = mil(valor); calcular(); });
  campo?.addEventListener("input", () => { const n = Math.min(5e6, Number(campo.value.replace(/\D/g, ""))); campo.value = n ? mil(n) : ""; if (n >= 5000) { valor = n; calcular(); } });
  campo?.addEventListener("blur", () => { campo.value = mil(valor); });
  const ini = form.querySelector<HTMLInputElement | HTMLSelectElement>("select[name=bem], [name=bem]:checked");
  trocar((ini?.value as Bem) || "casa");
}
