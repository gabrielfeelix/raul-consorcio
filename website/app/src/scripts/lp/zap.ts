import { wa } from "../../data/site";
// indicação de parceiro: ?ref=CODIGO acompanha a pessoa até a mensagem do WhatsApp
const veio = new URLSearchParams(location.search).get("ref")?.slice(0, 40);
let ref = veio ?? null;
try { if (veio) sessionStorage.setItem("raul_ref", veio); else ref = sessionStorage.getItem("raul_ref"); } catch {}
export const linkZap = (msg: string) => wa(msg + (ref ? `\n\nIndicação: ${ref}` : ""));
document.querySelectorAll<HTMLAnchorElement>("a[data-msg]").forEach((a) => (a.href = linkZap(a.dataset.msg!)));
