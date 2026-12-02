// "O Avesso" em movimento: a página rasga, o Seu Nilo cai, e as coisas que sumiram acendem como lanternas de papel.
// Tudo é função do tempo (t): qualquer quadro pode ser desenhado fora de ordem. Os tempos vêm de tempos.mjs.
import * as THREE from "three";
import { CONFIG, Fantoche, caixa, lim, novoPapel, papel, recorte, sCalombos, sCirc, sOval, sRet, sm, sorteio, texto, volta } from "../mundo-papel";
import { G, LANTERNAS, T, X_COL, Y_PAGINA, Y_PILHA, luzEm } from "./tempos";

type V3 = [number, number, number];
const FOV = 40, TG = Math.tan((FOV / 2) * Math.PI / 180);
const mix = (a: number, b: number, p: number) => a + (b - a) * p;
const voo = (x: number) => { const t = lim(x); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };

// ---------------------------------------------------------------- câmera: sempre de lado (teatro de papel), um voo por fala
export const CAM_A: V3 = [0.3, 18.0, 24];      // em cima da página
export const CAM_W: V3 = [0, 8.38, 34];        // o avesso inteiro
export const CAM_F: V3 = [-3.13, 1.99, 24.3]; // o sol de perto, com o Seu Nilo ao lado
export const CAM_C: V3 = [1.4, 21.4, 21];     // corte para o mundo de cima (gente passando sem olhar)
const DB = 2.4, DD = 2.8;
/** 0 a 1: o quanto o corte para o mundo de cima está valendo (com entrada e saída curtas de luz) */
export const noCorte = (t: number) => (T.passaEm >= 0 ? sm((t - T.passaEm) / 0.25) * (1 - sm((t - T.passaAte + 0.25) / 0.25)) : 0);
export function camEm(t: number): V3 {
  const TB = T.cai + 0.05;
  if (T.passaEm >= 0 && t >= T.passaEm && t < T.passaAte) return CAM_C;
  // lenta aproximação enquanto a história se explica; começa 1,3 mais alta para o título não cobrir a cabeça do Seu Nilo (Dia 16)
  const a: V3 = [CAM_A[0], CAM_A[1] + 1.3 - 2.2 * lim(t / TB), CAM_A[2] - 3.0 * lim(t / TB)];
  const w: V3 = [-0.6 + 1.0 * lim((t - (TB + DB)) / (T.desce - TB - DB)), CAM_W[1], CAM_W[2]];
  const f: V3 = [CAM_F[0], CAM_F[1], CAM_F[2] - 0.6 * lim((t - T.desce - DD) / 6)];
  let p: V3 = a;
  if (t >= TB) { const k = voo((t - TB) / DB); p = [mix(a[0], w[0], k), mix(a[1], w[1], k), mix(a[2], w[2], k)]; }
  if (t >= T.desce) { const k = voo((t - T.desce) / DD); p = [mix(w[0], f[0], k), mix(w[1], f[1], k), mix(w[2], f[2], k)]; }
  const d = t - T.pousa; if (d > 0 && d < 0.5) { const A = 0.11 * Math.exp(-d * 9); p = [p[0] + Math.sin(d * 70) * A * 0.5, p[1] + Math.cos(d * 60) * A, p[2]]; }
  return p;
}
/** quantos pixels vale 1 unidade do mundo, no plano z, para a câmera em z = cz */
export const pxPorUn = (cz: number, z = 0) => 1920 / (2 * (cz - z) * TG);
// tela -> mundo, para a câmera aberta do avesso (CAM_W)
const UW = (2 * CAM_W[2] * TG) / 1920;
const tela = (xs: number, ys: number, z = 0): V3 => { const k = (CAM_W[2] - z) / CAM_W[2]; return [(xs - 540) * UW * k, CAM_W[1] + (960 - ys) * UW * k, z]; };

// ---------------------------------------------------------------- materiais de luz
const luzM = (cor: string) => new THREE.MeshBasicMaterial({ color: cor, toneMapped: false });
const cinzaDe = (cor: string) => { const c = new THREE.Color(cor), l = 0.3 * c.r + 0.59 * c.g + 0.11 * c.b, v = 0.2 + Math.sqrt(l) * 0.22; return "#" + new THREE.Color().setRGB(v, v, v * 1.05, THREE.SRGBColorSpace).getHexString(); };
let HALO: any = null;
function mapaHalo() { if (!HALO) { const c = document.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d")!, gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.18, "rgba(255,255,255,.62)"); gr.addColorStop(0.45, "rgba(255,255,255,.2)"); gr.addColorStop(0.75, "rgba(255,255,255,.05)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); HALO = new THREE.CanvasTexture(c); } return HALO; }
function halo(cor: string, tam: number, op = 0.5, soma = true) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: mapaHalo(), color: cor, blending: soma ? THREE.AdditiveBlending : THREE.NormalBlending, transparent: true, opacity: op, depthWrite: false, toneMapped: false })); s.scale.setScalar(tam); s.renderOrder = 5; (s as any).op0 = op; return s; }
/** pele de lanterna de papel: mais clara no miolo (a luz está dentro), gomos e fibra do papel */
function peleLanterna(cor: string, clara: string) {
  const N = 384, c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d")!, r = sorteio(5);
  const gr = g.createRadialGradient(N / 2, N * 0.52, N * 0.04, N / 2, N / 2, N * 0.52); gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.22, clara); gr.addColorStop(0.7, cor); gr.addColorStop(1, cor); g.fillStyle = gr; g.fillRect(0, 0, N, N);
  g.globalCompositeOperation = "multiply"; const b = g.createLinearGradient(0, 0, 0, N); b.addColorStop(0, "rgba(120,120,140,1)"); b.addColorStop(0.2, "rgba(255,255,255,1)"); b.addColorStop(0.8, "rgba(255,255,255,1)"); b.addColorStop(1, "rgba(110,110,130,1)"); g.fillStyle = b; g.fillRect(0, 0, N, N);
  g.globalCompositeOperation = "source-over";
  for (let i = -4; i <= 4; i++) { if (!i) continue; g.strokeStyle = "rgba(20,20,40,.2)"; g.lineWidth = 5; g.beginPath(); g.ellipse(N / 2, N / 2, (Math.abs(i) / 4.6) * N * 0.5, N * 0.52, 0, i < 0 ? Math.PI * 0.5 : -Math.PI * 0.5, i < 0 ? Math.PI * 1.5 : Math.PI * 0.5); g.stroke(); g.strokeStyle = "rgba(255,255,255,.2)"; g.lineWidth = 3; g.beginPath(); g.ellipse(N / 2 + (i < 0 ? 5 : -5), N / 2, (Math.abs(i) / 4.6) * N * 0.5, N * 0.52, 0, i < 0 ? Math.PI * 0.5 : -Math.PI * 0.5, i < 0 ? Math.PI * 1.5 : Math.PI * 0.5); g.stroke(); }
  g.strokeStyle = "rgba(255,255,255,.1)"; g.lineWidth = 1; for (let i = 0; i < 260; i++) { const x = r() * N, y = r() * N, a = r() * 6.3, l = 8 + r() * 20; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/** chapa recortada deitada: a forma fica no plano (x, z) e a espessura desce em y */
function chapa(s: any, esp: number, m: any) { const g = new THREE.ExtrudeGeometry(s, { depth: esp, bevelEnabled: false }); g.rotateX(Math.PI / 2); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 0.3, u.getY(i) * 0.3); const r = new THREE.Mesh(g, m); r.castShadow = true; r.receiveShadow = true; return r; }
/** cortina de papel plissado (sanfona): as dobras pegam a luz das lanternas */
function sanfona(w: number, h: number, n: number, cor: string, fundo = 0.28) { const g = new THREE.PlaneGeometry(w, h, n * 2, 1).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = Math.round((p.getX(i) / w + 0.5) * n * 2); p.setZ(i, k % 2 ? fundo : 0); if (p.getY(i) < 0) p.setY(i, p.getY(i) + (k % 2 ? 0.5 : 0)); } g.computeVertexNormals(); return new THREE.Mesh(g, novoPapel(cor, { flatShading: true, side: THREE.DoubleSide })); }

export const SUMIRAM = ["a cor vermelha", "o frio", "o boleto", "a energia", "as placas", "o Wi-Fi", "os veículos", "o sono", "as casas", "o chuveiro quente", "os espelhos", "a cor azul", "o sol", "as nuvens", "os tênis"];

type Lanterna = { id: string; em: number; pos: V3; acende: (k: number, t: number) => void };

export function montarAvesso(fonteLetra: string) {
  CONFIG.descalco = true; // os tênis sumiram no Dia 15: todo mundo anda descalço
  const c = new THREE.Scene(), R = sorteio(33); c.background = new THREE.Color("#1b1d24"); c.fog = new THREE.Fog("#1b1d24", 40, 74);
  const cam = new THREE.PerspectiveCamera(FOV, 1080 / 1920, 0.1, 400);
  const Gp = (p: number[], pai: any = c) => { const g = new THREE.Group(); g.position.set(p[0], p[1], p[2]); pai.add(g); return g; };
  const TETO = Y_PAGINA - 1.2;

  // ---------------------------------------------------------------- luzes
  const hemi = new THREE.HemisphereLight("#c9cbd6", "#34363f", 0.5); c.add(hemi);
  const frente = new THREE.DirectionalLight("#e2e0dc", 0.5); frente.position.set(-3, 12, 30); c.add(frente);
  const facho = new THREE.SpotLight("#ffd9a0", 0, 34, 0.26, 0.7, 1.1); facho.position.set(X_COL, 21, 3.4); facho.target.position.set(X_COL, 4, 0); facho.castShadow = true; facho.shadow.mapSize.set(2048, 2048); facho.shadow.bias = -0.0006; c.add(facho); c.add(facho.target);
  const fogo = new THREE.PointLight("#ffd9ae", 62, 30, 1.5); fogo.position.set(X_COL - 3.3, 17.6, 2.8); c.add(fogo);
  const luzNilo = new THREE.PointLight("#fff0dc", 0, 13, 1.5); c.add(luzNilo);

  // ---------------------------------------------------------------- o avesso: parede do fundo, camadas, dobras, chão
  const fundo = new THREE.Mesh(new THREE.PlaneGeometry(80, 40), novoPapel("#454955")); fundo.position.set(0, 6, -14); fundo.receiveShadow = true; c.add(fundo);
  for (let i = 0; i < 9; i++) { const l = caixa(80, 0.05, 0.02, papel("#5a5f6c")); l.position.set(0, -0.6 + i * 1.72, -13.9); l.castShadow = false; c.add(l); }
  // a letra do caderno, vista pelo avesso (espelhada): a lista de tudo o que sumiu
  { const cv = document.createElement("canvas"); cv.width = 2048; cv.height = 1400; const g = cv.getContext("2d")!; g.fillStyle = "#ffffff"; g.font = `700 104px ${fonteLetra}, cursive`; g.textBaseline = "middle";
    SUMIRAM.forEach((s, i) => { const col = i < 8 ? 0 : 1, lin = i < 8 ? i : i - 8; g.fillText(`Dia ${i + 1}: ${s}`, 60 + col * 1010, 90 + lin * 168); });
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(23, 15.7), new THREE.MeshBasicMaterial({ map: tx, transparent: true, opacity: 0.1, color: "#aeb4c6", side: THREE.DoubleSide, depthWrite: false, toneMapped: false })); m.scale.x = -1; m.position.set(0.4, 6.6, -13.85); c.add(m); (c as any).letra = m; }
  [["#565a66", 8.6, 9, -11, 61, 0], ["#6a6e79", 6.4, 8, -8.6, 62, 2], ["#81858e", 4.4, 7, -6.2, 63, -3], ["#989ba3", 2.7, 8, -3.8, 64, 1]].forEach(([cor, h, n, z, sem, x]) => { const m = recorte(sCalombos(38, h as number, n as number, sem as number), papel(cor as string), 0.08); m.position.set(x as number, 0, z as number); c.add(m); });
  [["#343741", 4.4, 9, -9.4, 71], ["#434753", 2.9, 8, -6.8, 72], ["#525662", 1.7, 9, -4.4, 73]].forEach(([cor, h, n, z, sem]) => { const m = recorte(sCalombos(38, h as number, n as number, sem as number), papel(cor as string), 0.08); m.rotation.z = Math.PI; m.position.set(0, TETO + 0.02, z as number); c.add(m); });
  // cortinas plissadas (as dobras do livro por dentro)
  for (const [x, w, h, z, cor] of [[-8.6, 4.6, 10.5, -5.2, "#7c808b"], [8.9, 4.8, 9.2, -5.6, "#70747f"], [-11.5, 5, 13, -8, "#5f636e"], [11.8, 5, 12.4, -7.8, "#5f636e"]] as [number, number, number, number, string][]) { const s = sanfona(w, h, 9, cor); s.position.set(x, TETO - h / 2, z); s.castShadow = true; s.receiveShadow = true; c.add(s); }
  // mecanismos do pop-up vistos por trás: as abas em "V" que seguram as peças do lado de lá
  for (const [x, z, e] of [[-6.6, -2.6, 1], [6.3, -3.0, 0.85], [4.9, -7.4, 1.25], [-3.4, -7.8, 1.1]]) { const g = Gp([x, 0, z]); g.scale.setScalar(e); for (const s of [-1, 1]) { const p = caixa(0.09, 3.3, 1.3, papel("#aeb1b9")); p.position.set(s * 0.72, 1.5, 0); p.rotation.z = s * 0.44; g.add(p); const col = caixa(0.6, 0.06, 1.3, papel("#c5c8cf")); col.position.set(s * 1.62, 0.04, 0); g.add(col); } }
  const chao = caixa(70, 1.2, 36, papel("#7b7e88")); chao.position.set(0, -0.6, 4.5); c.add(chao);
  // folhas antigas espalhadas pelo chão
  for (let i = 0; i < 26; i++) { const f = caixa(0.9 + R() * 0.5, 0.025, 0.7 + R() * 0.4, papel(["#a5a8b0", "#b9bbc2", "#8f929b", "#c9c6ba"][i % 4])); f.position.set(-9 + R() * 18, 0.02 + i * 0.002, -2.5 + R() * 9.5); f.rotation.y = R() * 3; c.add(f); }
  for (let i = 0; i < 34; i++) { const f = caixa(0.9 + R() * 0.5, 0.025, 0.7 + R() * 0.4, papel(["#a5a8b0", "#b9bbc2", "#8f929b", "#c9c6ba"][i % 4])); f.position.set(-11 + R() * 20, 0.02 + i * 0.002, 7.5 + R() * 12); f.rotation.y = R() * 3; c.add(f); }
  // bastidores escuros na frente (dão profundidade quando a câmera anda de lado)
  { const m = recorte(sCalombos(30, 0.55, 8, 81), papel("#191b21"), 0.06); m.rotation.z = -Math.PI / 2; m.position.set(6.45, 5, 6); m.castShadow = false; c.add(m);
    const e = recorte(sCalombos(9, 0.55, 4, 79), papel("#191b21"), 0.06); e.rotation.z = Math.PI / 2; e.position.set(-6.9, 10.4, 6); e.castShadow = false; c.add(e); }
  // o miolo do livro visto de lado (as folhas empilhadas embaixo da página): esconde o avesso até a queda
  const miolo = new THREE.Group(); c.add(miolo); { const mm = new THREE.MeshStandardMaterial({ color: "#6f727c", roughness: 0.95, transparent: true }); const mm2 = new THREE.MeshStandardMaterial({ color: "#8d9099", roughness: 0.95, transparent: true }); (miolo as any).mats = [mm, mm2];
    const p = new THREE.Mesh(new THREE.PlaneGeometry(80, 18), mm); p.position.set(0, Y_PAGINA - 1.2 - 9, 5.3); miolo.add(p); for (let i = 0; i < 44; i++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(80, 0.09 + (i % 3) * 0.03), mm2); f.position.set(0, Y_PAGINA - 1.3 - i * 0.4 - (i % 2) * 0.08, 5.31); miolo.add(f); } }

  // ---------------------------------------------------------------- a página (o teto do avesso) com o rasgo
  const X0 = X_COL, ZF = 5, ZT = -13;
  { const s = new THREE.Shape(); s.moveTo(-34, ZT); s.lineTo(34, ZT); s.lineTo(34, ZF); s.lineTo(X0 + 1.3, ZF); s.lineTo(X0 + 1.3, -1.4); s.lineTo(X0, -2.8); s.lineTo(X0 - 1.3, -1.4); s.lineTo(X0 - 1.3, ZF); s.lineTo(-34, ZF); s.closePath();
    const cima = chapa(s, 0.22, papel("#e4d6b8")); cima.position.y = Y_PAGINA; c.add(cima); const baixo = chapa(s, 0.98, papel("#8a8e98")); baixo.position.y = Y_PAGINA - 0.22; c.add(baixo);
    for (const [xa, xb] of [[-34, X0 - 1.3], [X0 + 1.3, 34]]) for (let i = 0; i < 6; i++) { const f = caixa(xb - xa, 0.08, 0.06, papel(i % 2 ? "#c9c5b8" : "#a3a6ae")); f.position.set((xa + xb) / 2, Y_PAGINA - 0.32 - i * 0.15, ZF + 0.02); f.castShadow = false; c.add(f); } }
  // as duas abas rasgadas (em camadas, para parecer papel que desfolhou)
  const zig: [number, number][] = []; { let k = 0; for (let z = ZF; z > -1.4; z -= 0.56) zig.push([(k++ % 2 ? 1 : -1) * (0.12 + R() * 0.16), z]); }
  const abas = [-1, 1].map((lado) => { const g = Gp([X0 + lado * 1.3, Y_PAGINA, 0]); const cam: any[] = [];
    ["#e4d6b8", "#b9bcc3", "#8f939d", "#a7aab2"].forEach((cor, i) => { const s = new THREE.Shape(), e = 1 - i * 0.07; s.moveTo(0, ZF); zig.forEach(([d, z]) => s.lineTo(-lado * (1.3 + lado * d) * e, z)); s.lineTo(-lado * 1.3 * e, -2.8 + i * 0.12); s.lineTo(0, -1.4); s.closePath(); const m = chapa(s, 0.2, papel(cor)); m.position.y = -i * 0.2; const gi = new THREE.Group(); gi.add(m); g.add(gi); cam.push(gi); });
    return { lado, cam }; });
  // visto de baixo, o rasgo é claro (a luz da fogueira); visto de cima, este plano não aparece
  const claro = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 7.8), new THREE.MeshBasicMaterial({ color: "#ffe2a8", toneMapped: false, side: THREE.FrontSide, transparent: true, fog: false })); claro.rotation.x = Math.PI / 2; claro.position.set(X0, Y_PAGINA + 0.04, 1.1); c.add(claro);
  // o facho de luz que desce pelo rasgo (três lâminas, para ter volume)
  const fachos: any[] = []; { const cv = document.createElement("canvas"); cv.width = 128; cv.height = 256; const g = cv.getContext("2d")!; const id = g.createImageData(128, 256); for (let y = 0; y < 256; y++) for (let x = 0; x < 128; x++) { const u = Math.abs(x / 127 - 0.5) * 2, v = y / 255, a = Math.pow(1 - u, 1.6) * (0.25 + 0.75 * Math.pow(1 - v, 1.3)); const i = (y * 128 + x) * 4; id.data[i] = id.data[i + 1] = id.data[i + 2] = 255; id.data[i + 3] = a * 255; } g.putImageData(id, 0, 0); const tx = new THREE.CanvasTexture(cv);
    for (const [z, la, op] of [[-0.9, 5.4, 0.2], [0.5, 4.3, 0.26], [1.9, 3.2, 0.16]]) { const g2 = new THREE.PlaneGeometry(1, 1), p = g2.attributes.position; p.setXYZ(0, -1.15, TETO, 0); p.setXYZ(1, 1.15, TETO, 0); p.setXYZ(2, -la / 2, 0, 0); p.setXYZ(3, la / 2, 0, 0); const m = new THREE.Mesh(g2, new THREE.MeshBasicMaterial({ map: tx, color: "#ffdf9f", transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })); m.position.set(X0, 0, z); (m as any).op0 = op; m.renderOrder = 4; c.add(m); fachos.push(m); } }

  // ---------------------------------------------------------------- o mundo de cima (noite: sem sol, sem azul, sem nuvens; só fogo e estrelas)
  { const ceu = new THREE.Mesh(new THREE.PlaneGeometry(90, 34), new THREE.MeshBasicMaterial({ color: "#2c2c35" })); ceu.position.set(0, Y_PAGINA + 16.5, ZT + 0.05); c.add(ceu);
    for (let i = 0; i < 46; i++) { const e = new THREE.Mesh(new THREE.CircleGeometry(0.04 + R() * 0.06, 8), luzM("#efe9d6")); e.position.set(-16 + R() * 32, Y_PAGINA + 4.5 + R() * 13, ZT + 0.1); c.add(e); }
    [["#4c4d56", 5.6, 9, -10.5, 41], ["#63646b", 3.4, 8, -7.4, 42]].forEach(([cor, h, n, z, sem]) => { const m = recorte(sCalombos(46, h as number, n as number, sem as number), papel(cor as string), 0.08); m.position.set(0, Y_PAGINA, z as number); c.add(m); });
    // o mural do Seu Nilo, com uma nota por coisa que sumiu
    const mu = Gp([X0 + 4.1, Y_PAGINA, -2.4]); for (const x of [-1.3, 1.3]) { const p = caixa(0.16, 3.6, 0.12, papel("#6b4a2e")); p.position.set(x, 1.8, 0); mu.add(p); } const q = caixa(3.3, 2.5, 0.1, papel("#a9794a")); q.position.set(0, 3.0, 0.08); mu.add(q);
    for (let i = 0; i < 15; i++) { const n = recorte(sRet(0.46, 0.4, 0.02), papel(i % 3 === 1 ? "#ffe9a6" : "#f6f1e2"), 0.01); n.position.set(-1.2 + (i % 5) * 0.6, 3.6 - Math.floor(i / 5) * 0.62, 0.15); n.rotation.z = (R() - 0.5) * 0.2; mu.add(n); } }
  // a fogueira: o que ainda ilumina o mundo
  const chamas: any[] = []; { const g = Gp([X0 - 3.3, Y_PAGINA, 1.0]); for (const [dx, rz] of [[-0.3, 0.5], [0.3, -0.5], [0, 1.57]]) { const t = caixa(1.2, 0.2, 0.2, papel("#5b4030")); t.position.set(dx as number, 0.12, 0); t.rotation.z = (rz as number) * 0.3; t.rotation.y = rz as number; g.add(t); }
    [["#ff7a1a", 0.62, 1.7, 0], ["#ffb42e", 0.44, 1.25, 0.04], ["#ffe680", 0.26, 0.8, 0.08]].forEach(([cor, w, h, z]) => { const s = new THREE.Shape(); s.moveTo(-(w as number), 0.15); s.quadraticCurveTo(-(w as number) * 1.2, (h as number) * 0.5, -(w as number) * 0.2, (h as number) * 0.72); s.quadraticCurveTo(-(w as number) * 0.1, (h as number) * 0.9, 0.05, h as number); s.quadraticCurveTo((w as number) * 0.5, (h as number) * 0.7, (w as number) * 0.35, (h as number) * 0.55); s.quadraticCurveTo((w as number) * 1.25, (h as number) * 0.4, w as number, 0.15); s.closePath(); const m = recorte(s, luzM(cor as string), 0.03, luzM("#fff0c0")); m.position.z = z as number; g.add(m); chamas.push(m); }); const h = halo("#ff9a3c", 5.5, 0.4); h.position.set(0, 0.9, 0.3); g.add(h); }

  // ---------------------------------------------------------------- a pilha de folhas onde ele cai (três degraus)
  const pilha: { m: any; y: number; topo: boolean }[] = [];
  for (const [xa, xb, ya, yb, za, zb] of [[-2.4, 3.1, 0, 2.3, -1.3, 1.6], [-1.5, 2.5, 2.3, 4.4, -1.2, 1.5], [-0.5, 1.9, 4.4, Y_PILHA, -1.1, 1.4]]) { const n = Math.round((yb - ya) / 0.118); for (let i = 0; i < n; i++) { const y = ya + ((i + 0.5) * (yb - ya)) / n, m = caixa(xb - xa + (R() - 0.5) * 0.22, (yb - ya) / n - 0.012, zb - za, papel(["#9da0a8", "#b3b6bd", "#8c9099", "#a6a9b1", "#d2cdbd"][Math.floor(R() * 4.3)])); m.position.set((xa + xb) / 2 + (R() - 0.5) * 0.2, y, (za + zb) / 2 + (R() - 0.5) * 0.12); m.rotation.y = (R() - 0.5) * 0.09; c.add(m); pilha.push({ m, y, topo: yb === Y_PILHA && i >= n - 6 }); } }
  const alturaEm = (x: number) => (x > -0.5 && x < 1.9 ? Y_PILHA : x > -1.5 && x < 2.5 ? 4.4 : x > -2.4 && x < 3.1 ? 2.3 : 0);

  // ---------------------------------------------------------------- lanternas: as coisas que sumiram
  const lans: Lanterna[] = [];
  /** `montar` desenha a coisa duas vezes: apagada (papel cinza do avesso) e acesa (luz por dentro, por cima). */
  function lanterna(id: string, pos: V3, o: { luz: string; forca: number; alcance?: number; halos: [number, number][]; haloY?: number; pendura?: boolean; fioY?: number; escala?: number; montar: (M: { c: (cor: string) => any; pele: (cor: string, clara: string) => any; aceso: boolean }, g: any) => void; anima?: (g: any, k: number, t: number) => void }) {
    const piv = Gp(o.pendura ? [pos[0], TETO, pos[2]] : pos), corpo = Gp(o.pendura ? [0, pos[1] - TETO, 0] : [0, 0, 0], piv); corpo.scale.setScalar(o.escala ?? 1);
    if (o.pendura) { const L = TETO - pos[1] - (o.fioY ?? 0); const f = caixa(0.028, L, 0.02, papel("#14161b")); f.position.set(0, -L / 2, -0.06); f.castShadow = false; piv.add(f); }
    const mats: any[] = [], gg = new THREE.Group(), gc = new THREE.Group(); gc.position.z = 0.03; corpo.add(gg); corpo.add(gc);
    o.montar({ c: (cor) => papel(cinzaDe(cor)), pele: (cor) => papel(cinzaDe(cor)), aceso: false }, gg);
    o.montar({ c: (cor) => { const m = luzM(cor); mats.push(m); return m; }, pele: (cor, clara) => { const m = new THREE.MeshBasicMaterial({ map: peleLanterna(cor, clara), toneMapped: false }); mats.push(m); return m; }, aceso: true }, gc);
    gc.traverse((x: any) => { if (x.isMesh) { x.castShadow = false; (Array.isArray(x.material) ? x.material : [x.material]).forEach((m: any) => { if (m.isMeshBasicMaterial && !mats.includes(m)) mats.push(m); }); } });
    const hs = o.halos.map(([tam, op], i) => { const h = halo(o.luz, tam, op); h.position.z = i === o.halos.length - 1 ? -1.6 : 0.25; h.position.y = o.haloY ?? 0; corpo.add(h); return h; });
    const mi = halo("#ffffff", o.halos[0][0] * 0.3, id === "sol" ? 0.16 : 0.42); mi.position.z = 0.3; mi.position.y = o.haloY ?? 0; corpo.add(mi); hs.push(mi);
    const pl = new THREE.PointLight(o.luz, 0, o.alcance ?? 11, 1.7); pl.position.set(0, o.haloY ?? 0, 1.3); corpo.add(pl);
    const fase = R() * 6.3, em = luzEm(id);
    lans.push({ id, em, pos, acende: (k, t) => { const q = lim(k); mats.forEach((m) => { const tr = q < 0.999; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = q; }); gc.visible = q > 0.001; hs.forEach((h: any) => { h.material.opacity = h.op0 * k; }); pl.intensity = o.forca * k; if (o.pendura) piv.rotation.z = Math.sin(t * 1.1 + fase) * 0.035 + (t > em ? Math.exp(-(t - em) * 2.2) * Math.sin((t - em) * 7) * 0.07 : 0); const p = t > em ? 1 + 0.16 * Math.exp(-(t - em) * 6) * Math.sin((t - em) * 16) : 1; corpo.scale.setScalar((o.escala ?? 1) * p); o.anima?.(gc, k, t); } });
  }
  const disco = (rx: number, ry: number, m: any) => { const d = new THREE.Mesh(new THREE.CircleGeometry(1, 48), m); d.scale.set(rx, ry, 1); return d; };
  const redonda = (id: string, pos: V3, r: number, cor: string, clara: string, luz: string, nome: string) => lanterna(id, pos, { luz, forca: 13, halos: [[r * 5.2, 0.55], [r * 11, 0.2], [r * 15, 0.16]], pendura: true, fioY: r * 1.25, montar: (M, g) => {
    g.add(recorte(sOval(r * 1.04, r * 1.12), M.c(clara), 0.04)); const p = disco(r, r * 1.08, M.pele(cor, clara)); p.position.z = 0.05; g.add(p);
    for (const s of [-1, 1]) { const t = recorte(sRet(r * 0.86, r * 0.2, 0.04, s > 0 ? r * 1.03 : -r * 1.23), papel("#1c1e25"), 0.07); t.position.z = 0.01; g.add(t); }
    const b = recorte(sRet(0.05, r * 0.5, 0, -r * 1.7), papel("#1c1e25"), 0.02); g.add(b); const bo = recorte(sCirc(r * 0.1, 0, -r * 1.76), M.c(cor), 0.03); g.add(bo);
    if (nome && M.aceso) { const t = new THREE.Mesh(new THREE.PlaneGeometry(r * 1.9, r * 0.95), texto(nome, { cor: "#ffffff", fonte: "900 120px Arial" })); t.position.set(0, 0, 0.09); g.add(t); } } });
  redonda("azul", tela(172, 800, -0.5), 0.84, "#1668ff", "#7cc0ff", "#3a8cff", "AZUL");
  redonda("vermelho", tela(380, 965, -0.3), 0.6, "#ee1c2c", "#ff8a7c", "#ff3a3a", "");
  // o sol: fica no chão, e é a lâmpada do avesso
  const SOL: V3 = [-4.6, 1.99, 0.6];
  lanterna("sol", SOL, { luz: "#ffc24a", forca: 60, alcance: 22, escala: 1.25, halos: [[4.6, 0.34], [10, 0.2], [20, 0.13]], montar: (M, g) => {
    const raios = new THREE.Group(); raios.name = "raios"; g.add(raios);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, s = new THREE.Shape(); s.moveTo(-0.2, 0); s.lineTo(0.2, 0); s.lineTo(0, 0.62); s.closePath(); const r = recorte(s, M.c(i % 2 ? "#ffb526" : "#ffd75e"), 0.03, M.c("#ffe9a8")); r.rotation.z = a; r.position.set(Math.cos(a + Math.PI / 2) * 0.86, Math.sin(a + Math.PI / 2) * 0.86, -0.03); raios.add(r); }
    g.add(recorte(sCirc(0.95), M.c("#ffc933"), 0.06, M.c("#fff0b8"))); const d2 = recorte(sCirc(0.68), M.c("#ffe26e"), 0.03, M.c("#fff0b8")); d2.position.z = 0.07; g.add(d2); const d3 = recorte(sCirc(0.36), M.c("#fff6c8"), 0.02, M.c("#fff6c8")); d3.position.z = 0.11; g.add(d3); },
    });
  lanterna("nuvem", tela(858, 1005, -1.2), { luz: "#dfe8ff", forca: 7, halos: [[4.2, 0.45], [8, 0.16], [11, 0.12]], pendura: true, fioY: 0.55, escala: 0.95, montar: (M, g) => { [[0, -0.3, 1.25, 0.42, "#d6e0f2"], [0, 0, 0.95, 0.66, "#f4f8ff"], [-0.85, -0.14, 0.7, 0.58, "#eef3fc"], [0.9, -0.1, 0.78, 0.62, "#f4f8ff"], [0.1, 0.42, 0.58, 0.45, "#ffffff"]].forEach(([x, y, rx, ry, cor], i) => { const o = recorte(sOval(rx as number, ry as number), M.c(cor as string), 0.03, M.c("#ffffff")); o.position.set(x as number, y as number, i * 0.014); g.add(o); }); } });
  lanterna("wifi", tela(172, 1090, -2.2), { luz: "#56e0ff", forca: 5, alcance: 8, halos: [[3.0, 0.5], [6, 0.18], [8, 0.12]], pendura: true, fioY: 1.05, escala: 1.25, montar: (M, g) => { for (let i = 0; i < 3; i++) { const r1 = 0.3 + i * 0.27, s = new THREE.Shape(); s.absarc(0, 0, r1 + 0.13, Math.PI * 0.25, Math.PI * 0.75, false); s.absarc(0, 0, r1, Math.PI * 0.75, Math.PI * 0.25, true); s.closePath(); g.add(recorte(s, M.c("#4fdcff"), 0.04, M.c("#d8f8ff"))); } g.add(recorte(sCirc(0.13), M.c("#4fdcff"), 0.04, M.c("#d8f8ff"))); } });
  lanterna("placa", tela(885, 690, -1.6), { luz: "#ff4a3a", forca: 6, alcance: 9, halos: [[3.4, 0.5], [6.5, 0.18], [9, 0.12]], pendura: true, fioY: 0.62, escala: 1.25, montar: (M, g) => { const oct = (r: number) => { const o = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + (i / 8) * Math.PI * 2; if (i) o.lineTo(Math.cos(a) * r, Math.sin(a) * r); else o.moveTo(Math.cos(a) * r, Math.sin(a) * r); } o.closePath(); return o; }; g.add(recorte(oct(0.66), M.c("#ffe1dc"), 0.04)); const f = recorte(oct(0.58), M.c("#ee1c2c"), 0.03, M.c("#ffd0c8")); f.position.z = 0.045; g.add(f); if (M.aceso) { const t = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.5), texto("PARE")); t.position.z = 0.09; g.add(t); } } });
  lanterna("casa", [tela(880, 0, -1.4)[0], 0, -1.4], { luz: "#ffb070", forca: 8, alcance: 9, escala: 0.78, halos: [[4.4, 0.4], [8, 0.16], [10, 0.12]], montar: (M, g) => { g.add(recorte(sRet(1.7, 1.5, 0.04), M.c("#ff9e57"), 0.08, M.c("#ffd9b0"))); const t = new THREE.Shape(); t.moveTo(-1.05, 1.5); t.lineTo(1.05, 1.5); t.lineTo(0, 2.45); t.closePath(); const te = recorte(t, M.c("#ee1c2c"), 0.1, M.c("#ffc0b8")); te.position.z = 0.02; g.add(te); for (const x of [-0.42, 0.42]) { const j = recorte(sRet(0.42, 0.5, 0.04, 0.62, x), M.c("#fff6c8"), 0.02, M.c("#fff6c8")); j.position.z = 0.09; g.add(j); } }, haloY: 1.1 });
  lanterna("tenis", tela(338, 640, -0.9), { luz: "#ffb46a", forca: 6, alcance: 8, halos: [[3.8, 0.4], [6.5, 0.16], [9, 0.12]], pendura: true, fioY: 1.15, escala: 1.0, montar: (M, g) => {
    for (const x of [-0.95, 0.95]) { const f = caixa(0.028, 1.2, 0.02, papel("#14161b")); f.position.set(x * 0.5 + (x < 0 ? -0.24 : 0.24), 0.55, -0.05); f.rotation.z = x < 0 ? -0.62 : 0.62; f.castShadow = false; g.add(f); }
    const pr = recorte(sRet(2.3, 0.1, 0.03, -0.12), M.c("#d9c9a8"), 0.3, M.c("#fff6e6")); pr.position.z = -0.12; g.add(pr);
    // tênis de lado: sola grossa branca, corpo laranja de cano médio, biqueira e faixa brancas
    for (const [x, z, cor] of [[0.32, -0.06, "#e86a10"], [-0.3, 0.06, "#ff7d1a"]] as [number, number, string][]) { const pe = new THREE.Group(); pe.position.set(x, 0, z); g.add(pe);
      const s = new THREE.Shape(); s.moveTo(-0.62, 0.1); s.lineTo(0.5, 0.1); s.quadraticCurveTo(0.74, 0.12, 0.7, 0.3); s.quadraticCurveTo(0.6, 0.46, 0.3, 0.5); s.lineTo(0.02, 0.62); s.lineTo(-0.1, 0.95); s.quadraticCurveTo(-0.36, 1.02, -0.62, 0.95); s.closePath(); pe.add(recorte(s, M.c(cor), 0.05, M.c("#ffe0b8")));
      const so = recorte(sRet(1.42, 0.2, 0.09, -0.08, 0.05), M.c("#fff6e6"), 0.07, M.c("#ffffff")); so.position.z = 0.01; pe.add(so);
      const bi = new THREE.Shape(); bi.moveTo(0.34, 0.12); bi.lineTo(0.72, 0.12); bi.quadraticCurveTo(0.74, 0.32, 0.6, 0.4); bi.quadraticCurveTo(0.4, 0.36, 0.34, 0.12); const bm = recorte(bi, M.c("#fff6e6"), 0.012); bm.position.z = 0.055; pe.add(bm);
      const fx = recorte(sRet(0.1, 0.5, 0.03, 0.18, -0.34), M.c("#fff6e6"), 0.012); fx.position.z = 0.055; pe.add(fx);
      for (let k = 0; k < 3; k++) { const l = recorte(sRet(0.22, 0.05, 0.02, 0, 0), M.c("#fff6e6"), 0.012); l.position.set(0.2 - k * 0.11, 0.5 + k * 0.11, 0.055); l.rotation.z = -0.9; pe.add(l); } } } });
  // os boletos, em fila, num degrau
  { const d = caixa(3.0, 0.8, 1.5, papel("#9da0a8")); d.position.set(2.3, 0.4, 2.3); c.add(d); for (let i = 0; i < 5; i++) { const f = caixa(3.0, 0.07, 0.04, papel(i % 2 ? "#b9bbc2" : "#8d9099")); f.position.set(2.3, 0.74 - i * 0.15, 3.06); f.castShadow = false; c.add(f); } }
  const boletos: any[] = [];
  lanterna("boletos", [2.3, 0.8, 2.4], { luz: "#fff0c0", forca: 7, alcance: 7, halos: [[4.6, 0.3], [7, 0.12], [9, 0.1]], montar: (M, g) => { for (let i = 0; i < 3; i++) { const b = new THREE.Group(); b.position.set(-0.8 + i * 0.8, 0, -i * 0.12); b.rotation.z = (i % 2 ? 1 : -1) * 0.05; g.add(b); boletos.push(b);
    for (const x of [-0.11, 0.11]) { const pe = caixa(0.05, 0.3, 0.04, papel("#23252d")); pe.position.set(x, 0.15, 0); b.add(pe); }
    b.add(recorte(sRet(0.62, 0.9, 0.03, 0.26), M.c("#fffdf6"), 0.03)); const tp = recorte(sRet(0.62, 0.17, 0.02, 0.99), M.c("#ffd23f"), 0.012); tp.position.z = 0.03; b.add(tp);
    [-0.22, -0.15, -0.1, -0.02, 0.04, 0.12, 0.17, 0.23].forEach((x, j) => { const br = recorte(sRet(j % 3 ? 0.03 : 0.05, 0.3, 0, 0.36, x), papel("#20232b"), 0.004); br.position.z = 0.032; b.add(br); });
    for (const y of [0.76, 0.86]) { const l = recorte(sRet(0.42, 0.035, 0, y, -0.05), papel("#8a909d"), 0.004); l.position.z = 0.032; b.add(l); }
    for (const s of [-1, 1]) { const o = recorte(sCirc(0.035, s * 0.1, 0.93), papel("#20232b"), 0.004); o.position.z = 0.046; b.add(o); } } },
    haloY: 0.75, anima: (g, k, t) => { const e = luzEm("boletos"); boletos.forEach((b, j) => { const i = j % 3, d = t - e - i * 0.12; b.position.y = d > 0 ? Math.abs(Math.sin(d * 7)) * 0.3 * Math.exp(-d * 2.2) : 0; }); } });

  // ---------------------------------------------------------------- Seu Nilo (colorido e a versão "virada do avesso", cinza)
  const ESC = 2.45, MEIO = 1.08; // 2,45 (no estudo 1,9): o Seu Nilo estava pequeno no plano aberto
  const fazNilo = (cores: any) => { const f = new Fantoche({ ...cores, oculos: true, bigode: true, careca: true }); const p = new THREE.Group(); f.raiz.position.y = -MEIO; p.add(f.raiz); c.add(p); return { f, p }; };
  const nCor = fazNilo({ pele: "#eec39a", roupa: "#c9a772", calca: "#5b4a36", cabelo: "#efeee9" }), nCin = fazNilo({ pele: "#a9b0c2", roupa: "#7f8798", calca: "#565c6c", cabelo: "#cfd4e0" });
  // gente do mundo de cima, passando sem olhar para o rasgo (só aparece no corte para cima; `T.passaEm` a `T.passaAte`)
  const passantes = [["#e0a97e", "#ffb703", "#334466", "#2b1c14"], ["#8a5a3c", "#f28aa5", "#4a4036", "#17110c"], ["#f0c6a0", "#45c46b", "#334466", "#7a7a7a"], ["#c98e6a", "#b794e6", "#3a3a50", "#5a2f1c"]].map(([pele, roupa, calca, cabelo], i) => {
    const f = new Fantoche({ pele, roupa, calca, cabelo }); const p = new THREE.Group(); f.raiz.position.y = -MEIO; p.add(f.raiz); p.scale.setScalar(2.0); p.visible = false; c.add(p); return { f, p, i }; });
  // o caderno e a borracha
  const cad = Gp([0, 0, 0]); const fol: any[] = []; for (const s of [-1, 1]) { const g = new THREE.Group(); const f = recorte(sRet(0.62, 0.84, 0.04, -0.42, s * 0.31), papel("#fffdf6"), 0.03); g.add(f); for (let i = 0; i < 5; i++) { const l = recorte(sRet(0.44, 0.03, 0, 0.26 - i * 0.14, s * 0.31), papel("#7f8796"), 0.004); l.position.z = 0.034; g.add(l); } const capa = recorte(sRet(0.66, 0.88, 0.04, -0.44, s * 0.32), papel("#3d5a4a"), 0.02); capa.position.z = -0.025; g.add(capa); cad.add(g); fol.push(g); } { const lo = caixa(0.07, 0.88, 0.08, papel("#2c4236")); cad.add(lo); } cad.scale.setScalar(1.25);
  const bor = Gp([0, 0, 0]); { const b1 = caixa(0.26, 0.42, 0.14, papel("#ff9aa8")); b1.position.y = 0.2; bor.add(b1); const b2 = caixa(0.28, 0.2, 0.16, papel("#fff3d6")); b2.position.y = 0.0; bor.add(b2); }
  // folhas soltas do caderno: caem devagar, balançando (o ar segura o papel)
  const quedaLenta = (tau: number, vt: number, k: number) => vt * (tau - (1 - Math.exp(-k * tau)) / k);
  const MAO: V3 = [X_COL + 1.3, Y_PAGINA + 1.45, 0.7];
  const folhas = Array.from({ length: 11 }, (_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.74), novoPapel(i % 4 === 3 ? "#f1e8cf" : "#fffdf6", { side: THREE.DoubleSide })); m.castShadow = true; c.add(m);
    for (let j = 0; j < 4; j++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.028), new THREE.MeshBasicMaterial({ color: "#8a909d", side: THREE.DoubleSide })); l.position.set(0, 0.2 - j * 0.13, 0.002); m.add(l); }
    const o = { m, s: T.cai + 0.04 + i * 0.075, vt: 1.9 + R() * 1.7, dir: (i % 2 ? 1 : -1) * (0.5 + R() * 2.6), w: 1.6 + R() * 2.2, f: R() * 6.3, z: -0.8 + R() * 2.6, giro: 2.5 + R() * 3, tl: 99, yl: 0 };
    const x = (ta: number) => MAO[0] + o.dir * (1 - Math.exp(-ta * 0.7)) + 0.42 * Math.sin(ta * o.w + o.f) * lim(ta), y = (ta: number) => MAO[1] - quedaLenta(ta, o.vt, 2.4);
    for (let ta = 0; ta < 30; ta += 1 / 60) { const ch = alturaEm(x(ta)) + 0.03 + i * 0.006; if (y(ta) <= ch) { o.tl = ta; o.yl = ch; break; } }
    return { ...o, x, y }; });
  // poeira de papel: brilha quando atravessa o facho
  const poeira = Array.from({ length: 200 }, (_, i) => { const s = halo("#ffe6b4", 0.07 + R() * 0.12, 0, true); c.add(s); return { s, x: i % 2 ? X_COL - 2.2 + R() * 4.4 : -8 + R() * 16, y: R() * TETO, z: -3 + R() * 8, v: 0.1 + R() * 0.25, f: R() * 6.3 }; });
  const sopro = Array.from({ length: 12 }, (_, i) => { const s = halo("#cfd2da", 1, 0, false); s.renderOrder = 6; c.add(s); return { s, a: (i / 12) * Math.PI * 2 + R() * 0.4, v: 0.7 + R() * 0.6 }; });

  // ---------------------------------------------------------------- animação
  const Y0 = Y_PAGINA + MEIO * ESC, DEITADO = Y_PILHA + 0.62, EMPE = Y_PILHA + MEIO * ESC;
  const NOS: V3[] = [[X_COL, Y_PILHA, 0.4], [-1.0, 4.4, 0.4], [-1.95, 2.3, 0.6], [-1.35, 0, 2.0]];
  const estalo = (t: number, t0: number, amp: number) => (t >= t0 ? amp * (1 + 0.7 * Math.exp(-(t - t0) * 13) * Math.cos((t - t0) * 42)) : 0);
  function atualizar(t: number, div = 0) {
    const tau = t - T.cai, u = t - T.pousa;
    // abas do rasgo
    const aPre = Math.max(estalo(t, T.rasga, 0.05), estalo(t, T.rasga + 0.3, 0.11), estalo(t, T.rasga + 0.6, 0.19));
    const ang = tau < 0 ? aPre : 0.19 + 1.2 * (1 - Math.exp(-5 * tau) * Math.cos(9 * tau));
    abas.forEach(({ lado, cam: cs }) => cs.forEach((g, i) => { g.rotation.z = lado * ang * (1 + i * 0.07); }));
    const aberto = sm((ang - 0.19) / 0.9);
    // luzes
    const kSol = lim((t - luzEm("sol")) / 0.6), acesas = LANTERNAS.filter((l) => t >= l.em).length, embaixo = sm((t - T.cai - 0.5) / 1.5);
    // (estudo: 0,21 e 0,05; o trecho logo depois da queda ficava escuro demais, então o piso do avesso sobe para 0,38 e 0,17)
    const corte = Math.max(noCorte(t), div);
    hemi.intensity = mix(0.62, 0.38, embaixo) + 0.26 * kSol + 0.022 * acesas + 0.3 * corte; frente.intensity = mix(0.5, 0.17, embaixo) + 0.3 * kSol + 0.25 * corte;
    { const km = 1 - sm((t - T.cai - 0.1) / 0.55); miolo.visible = km > 0.002; (miolo as any).mats.forEach((m: any) => { m.opacity = km; }); }
    facho.intensity = 46 * aberto; fachos.forEach((m: any) => { m.material.opacity = m.op0 * aberto * (0.92 + 0.08 * Math.sin(t * 1.3)); }); claro.material.opacity = aberto;
    fogo.intensity = 70 * Math.max(1 - embaixo, corte) * (0.92 + 0.08 * Math.sin(t * 13) * Math.sin(t * 7.3)); chamas.forEach((m, i) => { m.scale.set(1 + 0.06 * Math.sin(t * 11 + i * 2), 1 + 0.1 * Math.sin(t * 9 + i), 1); });
    (c as any).letra.material.opacity = 0.07 + 0.14 * kSol;
    // lanternas: piscam duas vezes e firmam, uma a uma
    lans.forEach((l) => { const d = t - l.em; let k = 0; if (d > 0) k = d < 0.07 ? 0.75 : d < 0.15 ? 0.12 : d < 0.22 ? 0.9 : d < 0.28 ? 0.4 : Math.min(1, 0.4 + (d - 0.28) / 0.2 * 0.6); if (d > 0.5) k = 1 + 0.035 * Math.sin(t * 2.3 + l.em * 5); if (l.id !== "sol") k *= 1 - 0.62 * sm((t - T.chegou + 0.5) / 0.9); l.acende(k, t); });

    // ---- Seu Nilo
    let pos: V3 = [X_COL, Y0, 0.4], rot = 0, sx = 1, sy = 1, espelho = 1; const pose: any = { boca: "neutra" }; let cinza = 0; // cinza: 0 colorido, 1 cinza; virada: ângulo do cartão
    let virada = 0;
    if (tau < 0) {
      const medo = lim((t - T.rasga) / 0.12); pos = [X_COL, Y0 - 1.2 * Math.sin(aPre), 0.4]; rot = medo * Math.sin(t * 31) * 0.035;
      Object.assign(pose, { brE: mix(-0.12, -1.5 + 0.4 * Math.sin(t * 23), medo), brD: mix(0.5, 1.5 + 0.4 * Math.cos(t * 19), medo), boca: medo > 0.5 ? "aberta" : "sorriso", olho: 1 + 0.35 * medo, sobr: medo, olhar: [0, -medo], anda: medo * Math.sin(t * 26) * 0.5 });
      virada = sm((t - T.vira) / 0.3) * Math.PI; cinza = virada > Math.PI / 2 ? 1 : 0; if (cinza) virada -= Math.PI;
    } else if (u < 0) {
      pos = [X_COL + 0.05 * Math.sin(tau * 5), Y0 - 1.2 * Math.sin(0.19) - 0.5 * G * tau * tau, 0.4]; rot = -1.25 * sm(tau / 1.5) + 0.08 * Math.sin(tau * 13);
      Object.assign(pose, { brE: -2.55 + 0.4 * Math.sin(tau * 21), brD: 2.6 + 0.4 * Math.cos(tau * 24), boca: "aberta", olho: 1.4, sobr: 1, anda: tau * 17, olhar: [0, -1], cab: 0.1 * Math.sin(tau * 15) });
      virada = sm((tau - 0.95) / 0.36) * Math.PI; cinza = virada > Math.PI / 2 ? 0 : 1; if (!cinza) virada -= Math.PI;
    } else if (t < T.levanta) {
      const e = Math.exp(-u * 10), yq = Y0 - 1.2 * Math.sin(0.19) - (Y_PAGINA - Y_PILHA);
      pos = [X_COL, DEITADO + (yq - DEITADO) * Math.max(0, 1 - u / 0.07) + 0.55 * Math.exp(-u * 4.5) * Math.abs(Math.sin(u * 8.5)), 0.4]; rot = -1.42 + 0.14 * Math.exp(-u * 5) * Math.cos(u * 12); sx = 1 - 0.22 * e; sy = 1 + 0.12 * e;
      Object.assign(pose, { brE: -1.9 + 0.3 * Math.sin(u * 9) * Math.exp(-u * 2), brD: 2.0, boca: u < 0.45 ? "azedo" : "neutra", olho: u < 0.45 ? 0.1 : 1, anda: 1.1 * Math.exp(-u * 2.6) * Math.sin(u * 15), sobr: -0.5 });
    } else if (t < T.desce - 0.22) {
      const p = volta((t - T.levanta) / 0.55); pos = [X_COL, mix(DEITADO, EMPE, p), 0.4]; rot = -1.42 * (1 - p);
      // olha para a última lanterna que acendeu
      const ult = [...lans].reverse().find((l) => t >= l.em); let dx = Math.sin(t * 1.9) * 0.9, dy = 0.2, d = 9;
      if (ult) { d = t - ult.em; const vx = ult.pos[0] - X_COL, vy = ult.pos[1] - (Y_PILHA + 3.4), n = Math.hypot(vx, vy) || 1; dx = vx / n; dy = vy / n; }
      const ap = ult ? sm(d / 0.25) * (1 - sm((d - 0.55) / 0.3)) : 0, sol = t - luzEm("sol"), susto = sol > 0 && sol < 0.9 ? 1 : 0;
      Object.assign(pose, { olhar: [dx, dy], cab: -dx * 0.12, boca: susto || (ult && d < 0.35) ? "aberta" : ult ? "sorriso" : "neutra", olho: susto ? 1.35 : 1.05, sobr: ult ? 0.3 : 0.8,
        brD: susto ? 2.5 : mix(0.14, dx > 0 ? 1.55 + dy * 0.7 : 0.14, ap), brE: susto ? -2.5 : mix(-0.14, dx < 0 ? -(1.55 + dy * 0.7) : -0.14, ap), pulo: susto ? 0.3 * Math.abs(Math.sin(sol * 9)) * Math.exp(-sol * 2.5) : 0 });
    } else {
      espelho = Math.cos(lim((t - (T.desce - 0.22)) / 0.2) * Math.PI); // vira para a esquerda
      const PASSO = 0.82, DUR = 0.62; let k = Math.min(2, Math.floor(Math.max(0, t - T.desce) / PASSO)), p = lim((t - T.desce - k * PASSO) / DUR); if (t < T.desce) { k = 0; p = 0; }
      const a = NOS[k], b = NOS[k + 1], e = sm(p); const arco = 4 * p * (1 - p) * 1.25, agacha = p <= 0 ? 0.25 * lim((t - T.desce - k * PASSO + 0.2) / 0.2) : p >= 1 ? 0.3 * Math.exp(-(t - T.desce - k * PASSO - DUR) * 9) : 0;
      pos = [mix(a[0], b[0], e), mix(a[1], b[1], p) + arco + MEIO * ESC - agacha * 0.5, mix(a[2], b[2], e)]; sy = 1 - agacha * 0.3; sx = 1 + agacha * 0.18;
      const noAr = p > 0 && p < 1, fim = t >= T.chegou, duvida = sm((t - T.cartao - 0.1) / 0.4);
      Object.assign(pose, { brE: noAr ? -2.3 : fim ? mix(-0.14, -2.75, duvida) : -0.3, brD: noAr ? 2.3 : fim ? mix(1.6 + 0.06 * Math.sin(t * 2.2), 0.3, duvida) : 0.3, anda: noAr ? 1.1 : 0, boca: fim ? (duvida > 0.5 ? "neutra" : "sorriso") : noAr ? "aberta" : "sorriso", olhar: fim ? [1, 0.15 + 0.5 * duvida] : [0.8, -0.6], sobr: fim ? 0.25 + 0.5 * duvida : 0.4, cab: fim ? 0.06 + 0.1 * duvida : 0, olho: 1.05 });
    }
    for (const n of [nCor, nCin]) { n.p.position.set(pos[0], pos[1], pos[2]); n.p.rotation.set(0, virada, rot); n.p.scale.set(ESC * sx * espelho, ESC * sy, ESC); n.f.posar(pose); }
    nCor.p.visible = !cinza; nCin.p.visible = !!cinza;
    luzNilo.position.set(pos[0] + 0.8, pos[1] + 1.2, pos[2] + 5.5); luzNilo.intensity = 26 * embaixo * (0.45 + 0.55 * aberto);

    // ---- gente passando no mundo de cima (corte)
    { const dentro = T.passaEm >= 0 && t >= T.passaEm - 0.05 && t < T.passaAte + 0.05;
      passantes.forEach(({ f, p, i }) => { p.visible = dentro; if (!dentro) return; const ta = t - T.passaEm, v = 1.5 + 0.25 * (i % 2);
        p.position.set(-10.5 + ta * v + i * 2.7, Y_PAGINA + MEIO * 2.0 + 0.06 * Math.abs(Math.sin(ta * 6 + i)), -3.9 + (i % 2) * 1.0);
        f.posar({ boca: "neutra", olhar: [0.9, 0], anda: Math.sin(ta * 7 + i * 1.7) * 0.5, brE: 0.1 * Math.sin(ta * 7 + i), brD: -0.1 * Math.sin(ta * 7 + i) }); }); }
    // ---- caderno
    { const abre = tau < 0 ? 0.25 : 0.6 + 0.35 * Math.sin(tau * 9) * Math.exp(-tau * 0.6); let p: V3 = [pos[0] + 1.3, pos[1] - 0.6, 0.75], rz = -0.25, rx = 0;
      if (tau >= 0) { const ta = tau, y = MAO[1] - quedaLenta(ta, 4.9, 1.6), yF = Y_PILHA + 0.12, x = X_COL + 1.0 + 0.3 * Math.exp(-ta * 1.2) + 0.3 * Math.sin(ta * 3) * Math.exp(-ta * 0.5); if (y > yF) { p = [x, y, 0.75]; rz = -0.25 + ta * 2.6; rx = 0.5 * Math.sin(ta * 4); } else { p = [X_COL + 1.0, yF, 0.95]; rz = 0.3; rx = -1.15; } }
      cad.position.set(p[0], p[1], p[2]); cad.rotation.set(rx, 0, rz); fol.forEach((g, i) => { g.rotation.y = (i ? 1 : -1) * (1.25 - abre * 1.1); }); }
    // ---- borracha: cai junto e quica para longe
    { let p: V3 = [pos[0] - 0.95, pos[1] - 0.2, 0.75], rz = 0.2; if (tau >= 0 && u < 0) { p = [X_COL - 0.95, Y0 - 0.2 - 0.5 * G * tau * tau - 0.3, 0.75]; rz = tau * 5; } else if (u >= 0) { const x0 = X_COL - 0.9, y0 = Y_PILHA + 0.15, y = y0 + 3.2 * u - 0.5 * G * u * u; if (y > 0.12) { p = [x0 - 1.6 * u, y, 0.8 + u * 0.4]; rz = u * 6; } else { p = [x0 - 1.6 * 1.96, 0.12, 1.6]; rz = 1.57; } }
      bor.position.set(p[0], p[1], p[2]); bor.rotation.z = rz; }
    // ---- folhas soltas
    folhas.forEach((o, i) => { const ta = t - o.s; if (ta < 0) { o.m.visible = false; return; } o.m.visible = true; const q = Math.min(ta, o.tl), pousou = ta >= o.tl, pl = sm((ta - o.tl) / 0.25);
      o.m.position.set(o.x(q), pousou ? o.yl : o.y(q), o.z); o.m.rotation.set(pousou ? mix(Math.sin(q * o.giro) * 1.2, -Math.PI / 2, pl) : Math.sin(q * o.giro) * 1.2 + 0.3, Math.sin(q * 1.7 + o.f) * 0.9 * (1 - pl), Math.sin(q * o.w + o.f) * 0.7 + (pousou ? o.f : 0)); });
    // ---- folhas do topo da pilha pulam no impacto
    pilha.forEach((s, i) => { if (!s.topo) return; s.m.position.y = s.y + (u > 0 ? 0.42 * Math.exp(-u * 5) * Math.abs(Math.sin(u * 10 + i * 0.7)) * (0.4 + (i % 3) * 0.3) : 0); });
    // ---- sopro de pó no impacto
    sopro.forEach((o) => { if (u < 0 || u > 1.3) { o.s.material.opacity = 0; return; } const r = 2.6 * (1 - Math.exp(-u * 3)) * o.v; o.s.position.set(X_COL + Math.cos(o.a) * r, Y_PILHA + 0.3 + Math.abs(Math.sin(o.a)) * r * 0.45 + u * 0.4, 1.2); o.s.scale.setScalar(0.9 + u * 2.4); o.s.material.opacity = 0.3 * (1 - u / 1.3); });
    // ---- poeira
    poeira.forEach((o) => { const y = ((o.y - t * o.v) % TETO + TETO) % TETO, x = o.x + 0.35 * Math.sin(t * 0.5 + o.f), noFacho = Math.abs(x - X_COL) < 1.05 + (TETO - y) * 0.11 && o.z > -1.6 && o.z < 2.6;
      o.s.position.set(x, y, o.z); o.s.material.opacity = noFacho ? aberto * (0.5 + 0.4 * Math.sin(t * 2.1 + o.f)) : 0.04 * embaixo + 0.2 * kSol * (0.5 + 0.5 * Math.sin(t * 1.3 + o.f)); });
    // câmera
    const cp = camEm(t); cam.position.set(cp[0], cp[1], cp[2]); cam.lookAt(cp[0], cp[1], cp[2] - 10); cam.updateProjectionMatrix();
  }
  // tela dividida (as falas de "se voltar" e "se ficar"): em cima o mundo de cima, embaixo o avesso aberto. `div` = 0 (normal) ou 1 (dividida)
  const camTop = new THREE.PerspectiveCamera(20.6, 1080 / 960, 0.1, 400), camBot = new THREE.PerspectiveCamera(24, 1080 / 960, 0.1, 400);
  function renderizar(r: any, t: number, div: number) {
    atualizar(t, div);
    if (div <= 0.001) { r.setScissorTest(false); r.setViewport(0, 0, 1080, 1920); r.render(c, cam); return; }
    r.setScissorTest(true);
    camTop.position.set(1.6, 19.8, 24); camTop.lookAt(1.6, 19.8, 14); camTop.updateProjectionMatrix(); r.setViewport(0, 960, 1080, 960); r.setScissor(0, 960, 1080, 960); r.render(c, camTop);
    camBot.position.set(-0.4, 8.2, 34); camBot.lookAt(-0.4, 8.2, 24); camBot.updateProjectionMatrix(); r.setViewport(0, 0, 1080, 960); r.setScissor(0, 0, 1080, 960); r.render(c, camBot);
    r.setScissorTest(false); r.setViewport(0, 0, 1080, 1920);
  }
  // Bastidor (30/11/2026): a mesma cena vira "planta de arame". `corte` (0 a 1) = quanto da largura, a partir da esquerda, já virou arame;
  // `apaga` (0 a 1) escurece a parte colorida. As luzes (sprites) somem no arame; tudo volta ao normal depois do quadro.
  const fioM = new THREE.MeshBasicMaterial({ color: "#7fd0ff", wireframe: true, transparent: true, opacity: 0.38, depthWrite: true, toneMapped: false });
  const fundoFio = new THREE.Color("#06101d");
  function renderizarFio(r: any, t: number, corte: number) {
    atualizar(t, 0);
    r.setScissorTest(false); r.setViewport(0, 0, 1080, 1920);
    if (corte < 0.999) r.render(c, cam);
    if (corte <= 0.001) return;
    const w = Math.round(1080 * Math.min(1, corte));
    r.setScissorTest(true); r.setScissor(0, 0, w, 1920);
    const bg = c.background, fog = c.fog, trocas: any[] = [];
    c.background = fundoFio; c.fog = null;
    c.traverse((o: any) => { if (o.isMesh) { trocas.push([o, o.material]); o.material = fioM; } else if (o.isSprite && o.visible) { trocas.push([o, null]); o.visible = false; } });
    r.render(c, cam);
    trocas.forEach(([o, m]) => { if (m) o.material = m; else o.visible = true; });
    c.background = bg; c.fog = fog; r.setScissorTest(false);
  }
  return { cena: c, cam, atualizar, renderizar, renderizarFio };
}
