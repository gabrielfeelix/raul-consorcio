// Uma foto noturna que acende: no escuro só a silhueta; conforme a luz sobe, os cômodos ligam um a um.
const VS = `#version 300 es
in vec2 p; out vec2 v; void main(){ v=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
const FS = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uA,uB; uniform vec4 uCA,uCB; uniform float uLuz,uTroca,uTempo,uFrio; uniform vec2 uLamp; uniform float uAsp;
float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
vec3 cena(sampler2D t,vec4 c){
  vec2 q=(v-.5)*c.xy+c.zw; vec3 f=texture(t,q).rgb, b=textureLod(t,q,5.5).rgb*.6+textureLod(t,q,7.).rgb*.4;
  float l=dot(f,vec3(.35,.5,.15)), quente=smoothstep(.02,.3,f.r-f.b), qb=smoothstep(.0,.22,b.r-b.b);
  float limiar=.06+.8*n(q*vec2(9.,5.)+3.7), liga=smoothstep(limiar-.05,limiar+.05,uLuz);
  float tremor=1.-.25*step(.96,n(vec2(uTempo*9.,limiar*40.)))*(1.-smoothstep(limiar+.05,limiar+.14,uLuz));
  vec3 apagado=mix(vec3(l),f,.35)*vec3(.62,.7,.86)*(.10+.30*uLuz)*(1.-.75*quente);
  vec3 aceso=f*vec3(1.1,1.,.86)*(.5+.85*max(quente,uFrio*.6))*liga*tremor;
  vec3 halo=vec3(1.,.66,.26)*b*qb*liga*.8*uLuz;
  vec2 d=v-uLamp; d.x*=uAsp; float la=exp(-dot(d,d)*11.)*.7;
  return max(apagado,aceso)+halo+f*la*(1.-liga*.8);
}
void main(){ float k=n(v*vec2(7.,4.))*.6+v.x*.4, m=smoothstep(k-.12,k+.12,uTroca*1.24-.12);
 vec3 c=mix(cena(uA,uCA),cena(uB,uCB),m); c+=(h(v*913.+fract(uTempo))-.5)*.022; o=vec4(c,1.); }`;

export type Quadro = { src: string; foco?: [number, number] };
export async function criarLuz(cv: HTMLCanvasElement, primeira: Quadro, frio = 0) {
  const gl = cv.getContext("webgl2", { alpha: false, antialias: false });
  if (!gl) return null;
  const pr = gl.createProgram()!;
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]] as const) { const sh = gl.createShader(t)!; gl.shaderSource(sh, s); gl.compileShader(sh); if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(sh)); return null; } gl.attachShader(pr, sh); }
  gl.linkProgram(pr); gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(gl.getAttribLocation(pr, "p"), 2, gl.FLOAT, false, 0, 0);
  const U = Object.fromEntries(["uA", "uB", "uCA", "uCB", "uLuz", "uTroca", "uTempo", "uFrio", "uLamp", "uAsp"].map((k) => [k, gl.getUniformLocation(pr, k)]));
  type Tex = { t: WebGLTexture; prop: number; foco: [number, number] };
  const guarda = new Map<string, Promise<Tex>>();
  const pegar = (q: Quadro) => {
    if (!guarda.has(q.src)) guarda.set(q.src, new Promise((ok, ruim) => { const i = new Image(); i.onerror = ruim; i.onload = () => {
      const t = gl.createTexture()!; gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);
      ok({ t, prop: i.width / i.height, foco: q.foco ?? [0.5, 0.5] }); }; i.src = q.src; }));
    return guarda.get(q.src)!;
  };
  let a = await pegar(primeira), b = a, inicio = -1e9, luz = 0, alvo = 0, lx = 0.5, ly = 3, ax = 0.5, ay = 3, visivel = true;
  const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const medir = () => { const d = Math.min(devicePixelRatio, 1.6); cv.width = Math.max(1, cv.clientWidth * d); cv.height = Math.max(1, cv.clientHeight * d); gl.viewport(0, 0, cv.width, cv.height); };
  medir(); new ResizeObserver(medir).observe(cv);
  new IntersectionObserver(([e]) => (visivel = e.isIntersecting)).observe(cv);
  cv.parentElement!.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; const r = cv.getBoundingClientRect(); ax = (e.clientX - r.left) / r.width; ay = 1 - (e.clientY - r.top) / r.height; }, { passive: true });
  const corte = (x: Tex): [number, number, number, number] => { const r = cv.width / cv.height, sx = Math.min(1, r / x.prop), sy = Math.min(1, x.prop / r); return [sx, sy, Math.min(1 - sx / 2, Math.max(sx / 2, x.foco[0])), Math.min(1 - sy / 2, Math.max(sy / 2, x.foco[1]))]; };
  function quadro(agora: number) {
    requestAnimationFrame(quadro); if (!visivel) return;
    luz += (alvo - luz) * (calmo ? 1 : 0.07); lx += (ax - lx) * 0.09; ly += (ay - ly) * 0.09;
    gl!.activeTexture(gl!.TEXTURE0); gl!.bindTexture(gl!.TEXTURE_2D, a.t); gl!.activeTexture(gl!.TEXTURE1); gl!.bindTexture(gl!.TEXTURE_2D, b.t);
    gl!.uniform1i(U.uA, 0); gl!.uniform1i(U.uB, 1); gl!.uniform4f(U.uCA, ...corte(a)); gl!.uniform4f(U.uCB, ...corte(b));
    gl!.uniform1f(U.uLuz, luz); gl!.uniform1f(U.uTroca, calmo ? 1 : Math.min(1, (agora - inicio) / 1300)); gl!.uniform1f(U.uTempo, calmo ? 0 : (agora / 1000) % 100);
    gl!.uniform1f(U.uFrio, frio); gl!.uniform2f(U.uLamp, lx, ly); gl!.uniform1f(U.uAsp, cv.width / cv.height); gl!.drawArrays(gl!.TRIANGLES, 0, 3);
  }
  requestAnimationFrame(quadro);
  let pedido = 0;
  return { luz: (v: number) => (alvo = v), pegar, async trocar(q: Quadro) { const n = ++pedido, t = await pegar(q); if (n !== pedido || t === b) return; a = b; b = t; inicio = performance.now(); } };
}
