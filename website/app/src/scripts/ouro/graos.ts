// Grãos de ouro: cada grão é uma pessoa do grupo. O mesmo conjunto forma as fotos, a assembleia e o RC.
type Forma = { dados: Float32Array; gira: number };
const VS = `#version 300 es
in vec4 aA; in vec4 aB; in vec4 aR;
uniform float uT,uTempo,uGiraA,uGiraB,uDpr,uEntra; uniform vec2 uEsc,uDesl,uMouse; uniform float uForca;
out float vL; out float vS;
vec3 lugar(vec3 p,float g){
  if(g<.5) return p;
  float a=uTempo*.07; p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz;
  float i=.42; p.yz=mat2(cos(i),sin(i),-sin(i),cos(i))*p.yz; return p;
}
void main(){
  float t=smoothstep(0.,1.,clamp(uT*1.7-aR.x*.7,0.,1.));
  vec3 p=mix(lugar(aA.xyz,uGiraA),lugar(aB.xyz,uGiraB),t);
  float voo=sin(t*3.14159);
  vec3 rumo=vec3(sin(aR.y*40.+p.y*3.),cos(aR.z*40.+p.x*3.),aR.w*2.-1.);
  p+=rumo*voo*(.12+.32*aR.w);
  p+=(1.-uEntra)*vec3((aR.y-.5)*3.6,(aR.z-.5)*2.6,aR.w*1.6-.3);
  p.xy+=.0022*vec2(sin(uTempo*.9+aR.y*60.),cos(uTempo*.8+aR.z*60.));
  float per=1./(1.-p.z*.45);
  vec2 q=p.xy*per*uEsc+uDesl;
  vec2 d=q-uMouse; d.x*=uEsc.y/uEsc.x; float r=length(d); float f=exp(-r*r*26.)*uForca;
  q+=normalize(d+1e-4)*f*.075*(.4+aR.w);
  vL=mix(aA.w,aB.w,t)+f*.25; vL*=mix(.35,1.,uEntra);
  gl_Position=vec4(q,0.,1.);
  gl_PointSize=uDpr*per*(.8+2.1*vL+step(.997,aR.x)*1.6); vS=aR.z;
}`;
const FS = `#version 300 es
precision mediump float; in float vL; in float vS; out vec4 o;
void main(){ float r=length(gl_PointCoord-.5); float a=smoothstep(.5,.2,r);
 vec3 c=mix(vec3(.42,.26,.03),vec3(.93,.68,.2),smoothstep(.05,.55,vL)); c=mix(c,vec3(1.,.87,.5),smoothstep(.6,1.12,vL));
 o=vec4(c*a*clamp(.18+vL*1.1,0.,1.),1.); }`;

const carregar = (src: string) => new Promise<HTMLImageElement>((ok, ruim) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ruim; i.src = src; });

export async function criarGraos(cv: HTMLCanvasElement) {
  const gl = cv.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" });
  if (!gl) return null;
  const celular = innerWidth < 760;
  const N = celular ? 42000 : 92000;
  const pr = gl.createProgram()!;
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]] as const) {
    const sh = gl.createShader(t)!; gl.shaderSource(sh, s); gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(sh)); return null; }
    gl.attachShader(pr, sh);
  }
  gl.linkProgram(pr); gl.useProgram(pr);
  const u = (n: string) => gl.getUniformLocation(pr, n);
  const U = Object.fromEntries(["uT", "uTempo", "uGiraA", "uGiraB", "uDpr", "uEntra", "uEsc", "uDesl", "uMouse", "uForca"].map((n) => [n, u(n)]));
  const buf = (nome: string, d: Float32Array) => {
    const b = gl.createBuffer()!, l = gl.getAttribLocation(pr, nome);
    gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 0, 0); return b;
  };
  const por = (b: WebGLBuffer, d: Float32Array) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, d); };
  const sorte = new Float32Array(N * 4).map(() => Math.random());
  const formas: Record<string, Forma> = {};

  // amostra proporcional ao brilho: onde a foto tem luz, há mais grãos
  function deImagem(img: CanvasImageSource, prop: number, larg: number, ajuste: (l: number, x: number, y: number) => number, alfa = false, alto = 0): Float32Array {
    const W = 460, H = Math.round(W / prop), c = document.createElement("canvas"); c.width = W; c.height = H;
    const x = c.getContext("2d", { willReadFrequently: true })!; x.drawImage(img, 0, 0, W, H);
    const px = x.getImageData(0, 0, W, H).data, peso = new Float32Array(W * H); let soma = 0;
    const luz = (i: number) => (px[i * 4] * 0.35 + px[i * 4 + 1] * 0.5 + px[i * 4 + 2] * 0.15) / 255;
    for (let i = 0; i < W * H; i++) {
      let l = px[i * 4 + 3] / 255;
      if (!alfa) {
        // luz quente (janelas, faróis) e contorno desenham a cena; céu frio quase some
        const quente = Math.max(0, Math.min(1, (px[i * 4] - px[i * 4 + 2]) / 70)), dir = i + 1 < W * H ? luz(i + 1) : 0, bx = i + W < W * H ? luz(i + W) : 0, b = luz(i);
        l = b * (0.16 + 0.95 * quente) + Math.min(0.75, (Math.abs(b - dir) + Math.abs(b - bx)) * 2.4);
      }
      peso[i] = Math.max(0, ajuste(l, (i % W) / W, Math.floor(i / W) / H)); soma += peso[i];
    }
    const d = new Float32Array(N * 4), passo = soma / N; let alvo = passo * Math.random(), ac = 0, k = 0;
    const ordem = new Uint32Array(N).map((_, i) => i); for (let i = N - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [ordem[i], ordem[j]] = [ordem[j], ordem[i]]; }
    for (let i = 0; i < W * H && k < N; i++) {
      ac += peso[i];
      while (ac > alvo && k < N) {
        const o = ordem[k++] * 4, l = Math.min(1, peso[i]);
        d[o] = (((i % W) + Math.random()) / W - 0.5) * larg; d[o + 1] = (0.5 - (Math.floor(i / W) + Math.random()) / H) * (larg / prop) + alto;
        d[o + 2] = (l - 0.35) * 0.1; d[o + 3] = l; alvo += passo;
      }
    }
    return d;
  }
  const borda = (x: number, y: number) => Math.min(1, x * 7, (1 - x) * 7) * Math.min(1, y * 6, (1 - y) * 3.2);
  async function foto(nome: string, src: string, ganho = 1.25, corte = 0.07, alto = 0) {
    const img = await carregar(src);
    formas[nome] = { gira: 0, dados: deImagem(img, img.width / img.height, 3.2, (l, x, y) => Math.pow(Math.max(0, l - corte) * ganho, 1.25) * borda(x, y), false, alto) };
  }
  // a assembleia: anéis de pessoas; na versão "sorteio", uma delas sobe e brilha
  function assembleia(sorteio: boolean) {
    const d = new Float32Array(N * 4), aneis = 26, escolhido = Math.floor(N * 0.03);
    for (let i = 0; i < N; i++) {
      const o = i * 4;
      if (sorteio && i < escolhido) {
        // a pessoa da vez: núcleo aceso e um halo que se desfaz
        const a = Math.random() * 6.283, b = Math.acos(2 * Math.random() - 1), nucleo = i < escolhido * 0.4, r = nucleo ? 0.034 * Math.cbrt(Math.random()) : 0.034 + 0.42 * Math.pow(Math.random(), 2.6);
        d.set([r * Math.sin(b) * Math.cos(a), 0.3 + r * Math.cos(b), r * Math.sin(b) * Math.sin(a), nucleo ? 1.15 : 0.62 * Math.exp(-r * 6)], o); continue;
      }
      const q = Math.sqrt(Math.random()), n = Math.max(2, Math.round(q * aneis)), pessoas = n * 7;
      const a = (Math.floor(Math.random() * pessoas) / pessoas) * 6.283 + n * 0.37, r = (n / aneis) * 1.25;
      const b = Math.random() * 6.283, e = 0.0105 * Math.sqrt(Math.random());
      d.set([r * Math.cos(a) + e * Math.cos(b), (Math.random() * 0.03) - 0.28, r * Math.sin(a) + e * Math.sin(b), sorteio ? 0.09 + Math.random() * 0.12 + 0.95 * Math.exp(-r * r * 9) : 0.42 + Math.random() * 0.25], o);
    }
    return d;
  }
  formas.grupo = { gira: 1, dados: assembleia(false) };
  formas.sorteio = { gira: 1, dados: assembleia(true) };
  formas.rc = { gira: 0, dados: deImagem(await carregar("/marca/simbolo-branco.svg"), 1, 1.3, (l, x, y) => l * (0.5 + 0.36 * Math.sin((x * 1.3 + y) * 7.5)), true, 0.12) };
  await foto("casa", "/img/rev/imovel.webp", 1.5, 0.1);

  const bA = buf("aA", formas.casa.dados), bB = buf("aB", formas.casa.dados); buf("aR", sorte);
  gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.blendFunc(gl.ONE, gl.ONE); gl.clearColor(0, 0, 0, 1);

  let de = formas.casa, para = formas.casa, atual = "casa", inicio = -1e9, dur = 1900, visivel = true, mx = 9, my = 9, forca = 0, alvoF = 0;
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches, nasceu = performance.now();
  const medir = () => { const dpr = Math.min(devicePixelRatio, celular ? 2 : 1.5); cv.width = cv.clientWidth * dpr; cv.height = cv.clientHeight * dpr; gl.viewport(0, 0, cv.width, cv.height); gl.uniform1f(U.uDpr, dpr * (celular ? 0.85 : 1)); };
  medir(); addEventListener("resize", medir);
  addEventListener("pointermove", (e) => { mx = (e.clientX / innerWidth) * 2 - 1; my = 1 - (e.clientY / innerHeight) * 2; alvoF = 1; }, { passive: true });
  document.addEventListener("pointerleave", () => (alvoF = 0));

  // a foto real encaixa exatamente no mesmo lugar dos grãos
  const enquadrar = () => { const a = innerWidth / innerHeight, ex = a < 1 ? 1.02 : Math.max(0.56, 0.9 / a), subir = a < 1 ? 0.36 : 0.27; return { ex, ey: ex * a, subir }; };
  function quadro(agora: number) {
    requestAnimationFrame(quadro);
    if (!visivel) return;
    const t = calmo ? 1 : Math.min(1, (agora - inicio) / dur), { ex, ey, subir } = enquadrar();
    forca += (alvoF - forca) * 0.06;
    gl!.uniform1f(U.uT, t); gl!.uniform1f(U.uTempo, calmo ? 0 : (agora - nasceu) / 1000);
    const e = calmo ? 1 : Math.min(1, (agora - nasceu) / 2600); gl!.uniform1f(U.uEntra, 1 - Math.pow(1 - e, 4));
    gl!.uniform1f(U.uGiraA, de.gira); gl!.uniform1f(U.uGiraB, para.gira);
    gl!.uniform2f(U.uEsc, ex, ey); gl!.uniform2f(U.uDesl, 0, subir); gl!.uniform2f(U.uMouse, mx, my); gl!.uniform1f(U.uForca, calmo ? 0 : forca);
    gl!.clear(gl!.COLOR_BUFFER_BIT); gl!.drawArrays(gl!.POINTS, 0, N);
  }
  requestAnimationFrame(quadro);

  return {
    foto, enquadrar,
    ver: (v: boolean) => (visivel = v),
    ir(nome: string) {
      if (nome === atual || !formas[nome]) return;
      // partiu no meio do voo: congela onde estava para não pular
      const t = Math.min(1, (performance.now() - inicio) / dur);
      if (t < 1 && de.gira === para.gira) {
        const m = new Float32Array(N * 4);
        for (let i = 0; i < N; i++) { const s = Math.max(0, Math.min(1, t * 1.7 - sorte[i * 4] * 0.7)), k = s * s * (3 - 2 * s); for (let j = 0; j < 4; j++) m[i * 4 + j] = de.dados[i * 4 + j] * (1 - k) + para.dados[i * 4 + j] * k; }
        de = { dados: m, gira: para.gira };
      } else de = para;
      para = formas[nome]; atual = nome; por(bA, de.dados); por(bB, para.dados); inicio = performance.now();
    },
  };
}
