import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

/** Tons de dourado da marca, do brilho à sombra. */
const OUROS = ['#FFF4D0', '#F6D77A', '#E9BC45', '#DDAE35', '#B8892A'];

interface Brilho {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  cor: string;
  atraso: number;
  vida: number;
  giro: number;
}

/** Estrela de quatro pontas, fina: o "glint" de metal polido. */
function estrela(ctx: CanvasRenderingContext2D, r: number) {
  const f = r * 0.18;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(f, -f, r, 0);
  ctx.quadraticCurveTo(f, f, 0, r);
  ctx.quadraticCurveTo(-f, f, -r, 0);
  ctx.quadraticCurveTo(-f, -f, 0, -r);
  ctx.fill();
}

/**
 * Brilhos dourados que se abrem a partir de um elemento (a carta) quando `disparo` muda.
 * Curto, de uma cor só e preso ao que foi conquistado: comemora sem virar festa.
 */
export function Confete({ disparo, alvo }: { disparo: number; alvo: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!disparo) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cv = ref.current;
    const ctx = cv?.getContext('2d');
    const el = document.querySelector(alvo);
    if (!cv || !ctx || !el) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = window.innerWidth;
    const H = window.innerHeight;
    cv.width = W * dpr;
    cv.height = H * dpr;
    ctx.scale(dpr, dpr);

    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const brilhos: Brilho[] = [];
    for (let i = 0; i < 34; i++) {
      // nascem na borda da carta e se afastam devagar
      const ang = Math.random() * Math.PI * 2;
      const ox = Math.cos(ang) * (r.width / 2) * (0.7 + Math.random() * 0.35);
      const oy = Math.sin(ang) * (r.height / 2) * (0.7 + Math.random() * 0.35);
      const v = 0.6 + Math.random() * 1.6;
      brilhos.push({
        x: cx + ox,
        y: cy + oy,
        vx: Math.cos(ang) * v,
        vy: Math.sin(ang) * v - 0.4,
        r: 3 + Math.random() * (i < 6 ? 9 : 5),
        cor: OUROS[(Math.random() * OUROS.length) | 0],
        atraso: Math.random() * 420,
        vida: 700 + Math.random() * 700,
        giro: (Math.random() - 0.5) * 0.6,
      });
    }

    let raf = 0;
    const t0 = performance.now();
    const quadro = (t: number) => {
      const dt = t - t0;
      ctx.clearRect(0, 0, W, H);
      let vivos = 0;
      for (const b of brilhos) {
        const idade = dt - b.atraso;
        if (idade < 0) {
          vivos++;
          continue;
        }
        const k = idade / b.vida;
        if (k >= 1) continue;
        vivos++;
        // cresce rápido, cintila, some devagar
        const escala = k < 0.25 ? k / 0.25 : 1 - (k - 0.25) * 0.6;
        const alfa = k < 0.2 ? k / 0.2 : Math.pow(1 - (k - 0.2) / 0.8, 1.6);
        const cintila = 0.75 + 0.25 * Math.sin(idade / 45);
        const s = idade / 16.7;
        ctx.save();
        ctx.translate(b.x + b.vx * s, b.y + b.vy * s);
        ctx.rotate(b.giro * k);
        ctx.globalAlpha = alfa * cintila;
        ctx.shadowColor = 'rgba(233, 188, 69, 0.8)';
        ctx.shadowBlur = b.r * 1.6;
        ctx.fillStyle = b.cor;
        estrela(ctx, b.r * escala);
        ctx.restore();
      }
      if (vivos > 0) raf = requestAnimationFrame(quadro);
      else ctx.clearRect(0, 0, W, H);
    };
    raf = requestAnimationFrame(quadro);
    return () => {
      cancelAnimationFrame(raf);
      ctx.clearRect(0, 0, W, H);
    };
  }, [disparo, alvo]);

  return createPortal(<canvas ref={ref} className="confete" aria-hidden="true" />, document.body);
}
