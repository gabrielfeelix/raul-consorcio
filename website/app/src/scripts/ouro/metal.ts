import * as THREE from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// Estúdio de joalheria: fundo preto e poucas luzes longas. É o reflexo delas que faz o ouro parecer ouro.
function estudio(r: THREE.WebGLRenderer) {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 512; const x = c.getContext("2d")!;
  const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, "#2c2a26"); g.addColorStop(0.5, "#0b0a09"); g.addColorStop(1, "#1c1a17"); x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
  const caixa = (px: number, py: number, w: number, h: number, cor: string, b: number) => { x.filter = `blur(${b}px)`; x.fillStyle = cor; x.fillRect(px, py, w, h); };
  caixa(110, 60, 60, 330, "#fff6df", 7); caixa(330, 120, 150, 46, "#fff0cf", 9); caixa(560, 40, 34, 420, "#fff1cc", 5); caixa(690, 200, 190, 70, "#cdbb95", 16); caixa(900, 90, 46, 240, "#fffaf0", 8); caixa(230, 400, 520, 34, "#8d8068", 14);
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
  const pm = new THREE.PMREMGenerator(r), env = pm.fromEquirectangular(t).texture; t.dispose(); pm.dispose(); return env;
}
function base(cv: HTMLCanvasElement) {
  const r = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: "high-performance" });
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.25;
  const cena = new THREE.Scene(); cena.environment = estudio(r); cena.environmentIntensity = 1.9;
  const ouro = new THREE.MeshStandardMaterial({ color: "#f3c14b", metalness: 1, roughness: 0.17 });
  return { r, cena, ouro };
}
const calmo = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export async function criarMonograma(cv: HTMLCanvasElement) {
  const { r, cena, ouro } = base(cv), cam = new THREE.PerspectiveCamera(28, 1, 1, 9000);
  const svg = await new SVGLoader().loadAsync("/marca/simbolo-branco.svg");
  const formas = svg.paths.flatMap((p) => p.toShapes());
  const geo = toCreasedNormals(new THREE.ExtrudeGeometry(formas, { depth: 74, bevelEnabled: true, bevelThickness: 13, bevelSize: 6, bevelSegments: 5, curveSegments: 14 }), 0.8);
  // centro da peça na origem; y do SVG é invertido
  geo.computeBoundingBox(); const bb = geo.boundingBox!, cx = (bb.min.x + bb.max.x) / 2, cy = (bb.min.y + bb.max.y) / 2;
  geo.translate(-cx, -cy, -37); const peca = new THREE.Mesh(geo, ouro); peca.scale.y = -1; ouro.side = THREE.DoubleSide;
  const grupo = new THREE.Group(); grupo.add(peca); cena.add(grupo);
  const alt = bb.max.y - bb.min.y, larg = bb.max.x - bb.min.x, vao = new THREE.Vector2(1052 - cx, -(372 - cy)); // vão do C
  let p = 0, alvo = 0, mx = 0, my = 0, ax = 0, ay = 0, visivel = true; const nasceu = performance.now(), parado = calmo();
  const medir = () => { r.setPixelRatio(Math.min(devicePixelRatio, 1.75)); r.setSize(cv.clientWidth, cv.clientHeight, false); cam.aspect = cv.clientWidth / cv.clientHeight; cam.updateProjectionMatrix(); };
  medir(); addEventListener("resize", medir); new IntersectionObserver(([e]) => (visivel = e.isIntersecting)).observe(cv);
  addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") { ax = (e.clientX / innerWidth) * 2 - 1; ay = (e.clientY / innerHeight) * 2 - 1; } }, { passive: true });
  const tan = Math.tan((28 * Math.PI) / 360);
  function quadro(t: number) {
    requestAnimationFrame(quadro); if (!visivel || cv.style.visibility === "hidden") return;
    p += (alvo - p) * (parado ? 1 : 0.14); mx += (ax - mx) * 0.05; my += (ay - my) * 0.05;
    const s = parado ? 0 : (t - nasceu) / 1000, chega = parado ? 1 : 1 - Math.pow(1 - Math.min(1, s / 2.2), 4), solto = 1 - Math.min(1, p * 1.7);
    const longe = Math.max(alt / 0.5, larg / 0.7 / cam.aspect) / (2 * tan), k = p * p * (3 - 2 * p);
    cam.position.set(vao.x * Math.min(1, k * 1.25), vao.y * Math.min(1, k * 1.25), longe * Math.pow(1 - k, 1.35) - 60 * k); 
    grupo.rotation.set((my * 0.22 + Math.sin(s * 0.5) * 0.05) * solto, ((1 - chega) * -2.6 + Math.sin(s * 0.42) * 0.34 + mx * 0.4) * solto, 0);
    cena.environmentRotation.set(0, s * 0.12 + 1.1 + mx * 0.5 + p * 2, 0); r.render(cena, cam);
  }
  requestAnimationFrame(quadro);
  return (v: number) => { alvo = v; };
}

// Um fio de ouro só, que desce a seção e no fim vira uma chave. Pontos em fração da seção.
export function criarFio(cv: HTMLCanvasElement, pontos: () => [number, number][]) {
  const { r, cena, ouro } = base(cv), cam = new THREE.OrthographicCamera(0, 1, 0, 1, -500, 500); let fio: THREE.Mesh | null = null, p = 0, alvo = 0, rodando = false;
  const dentes = new THREE.Group(); cena.add(dentes); const ponta = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), ouro); cena.add(ponta); let curva: THREE.CatmullRomCurve3;
  function montar() {
    const W = cv.clientWidth, H = cv.clientHeight, raio = W < 760 ? 10 : 19, k = W < 760 ? 0.6 : 1;
    r.setPixelRatio(Math.min(devicePixelRatio, W < 760 ? 2 : 1.25)); r.setSize(W, H, false); cam.right = W; cam.top = 0; cam.bottom = -H; cam.left = 0; cam.updateProjectionMatrix();
    // entre um ponto e outro a curva entra e sai na vertical: vira um S macio, sem quina
    const as = pontos(), ps: THREE.Vector3[] = [];
    as.forEach(([x, y], i) => { const n = as[i + 1]; if (!n) { ps.push(new THREE.Vector3(x * W, -y * H, 0)); return; } for (let k = 0; k < 14; k++) { const q = k / 14, s = (1 - Math.cos(Math.PI * q)) / 2; ps.push(new THREE.Vector3((x + (n[0] - x) * s) * W, -(y + (n[1] - y) * q) * H, 0)); } });
    const f = ps[ps.length - 1];
    // haste reta e argola da chave
    const R = 62 * k, haste = 250 * k; ps.push(new THREE.Vector3(f.x, f.y - haste * 0.5, 0), new THREE.Vector3(f.x, f.y - haste, 0));
    for (let a = 0; a <= 12; a++) { const g = Math.PI / 2 - (a / 12) * Math.PI * 2; ps.push(new THREE.Vector3(f.x + Math.cos(g) * R, f.y - haste - R + Math.sin(g) * R, a * 1.5)); }
    curva = new THREE.CatmullRomCurve3(ps, false, "centripetal"); fio?.geometry.dispose(); if (fio) cena.remove(fio);
    const geo = new THREE.TubeGeometry(curva, 900, raio, 20); fio = new THREE.Mesh(geo, ouro); cena.add(fio); ponta.scale.setScalar(raio);
    dentes.clear(); [[0.12, 46], [0.27, 34], [0.4, 46]].forEach(([d, w]) => { const g = new THREE.CapsuleGeometry(raio * 0.62, w * k, 8, 18); g.rotateZ(Math.PI / 2); g.translate((w * k) / 2, 0, 0); const m = new THREE.Mesh(g, ouro); m.position.set(f.x + raio * 0.5, f.y - haste * d, 0); dentes.add(m); });
    pintar();
  }
  function pintar() {
    const seg = Math.floor(900 * p); fio!.geometry.setDrawRange(0, seg * 20 * 6); ponta.position.copy(curva.getPointAt(Math.min(1, seg / 900))); ponta.visible = p > 0.002;
    dentes.children.forEach((d, i) => { const e = Math.max(0, Math.min(1, (p - 0.86 - i * 0.035) * 14)); d.scale.set(Math.max(0.001, e), 1, 1); }); cena.environmentRotation.y = p * 3.4; r.render(cena, cam);
  }
  function andar() { p += (alvo - p) * (calmo() ? 1 : 0.13); if (Math.abs(alvo - p) < 0.0006) { p = alvo; rodando = false; } pintar(); if (rodando) requestAnimationFrame(andar); }
  montar(); let w = cv.clientWidth; addEventListener("resize", () => { if (cv.clientWidth !== w) { w = cv.clientWidth; montar(); } });
  return (v: number) => { alvo = Math.max(alvo, v); if (!rodando) { rodando = true; requestAnimationFrame(andar); } };
}
