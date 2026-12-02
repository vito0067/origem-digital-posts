// Bastidor do Hoje Sumiu ("como este vídeo foi feito", 30/11/2026): prepara public/bastidor.json, as miniaturas e o som.
// Uso: node ferramentas/bastidor.mjs            (usa bastidor/alinhado.json se existir; senão inventa tempos para as fotos de teste)
// A voz é UMA tomada só (bastidor/voz.mp3), alinhada palavra por palavra com:
//   python ../"Origem Digital"/5-sem-camera/modelos/projeto/ferramentas/alinhar.py  (ver bastidor/LEIA-ME.md)
// Tudo o que a imagem e o som fazem sai das marcas daqui (fonte única dos tempos).
import { existsSync, readFileSync, writeFileSync, mkdirSync, copyFileSync, renameSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { lerAudio } from "./som/mixagem.mjs";
import { TAXA, Faixa, SFX, pad, sino, filtro, ruido, decai, reverb, curvaDucking, salvarWav } from "./som/sintetizador.mjs";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const B = join(RAIZ, "bastidor"), PUB = join(RAIZ, "public", "bastidor");
const FF = join(RAIZ, "node_modules", "@remotion", "compositor-win32-x64-msvc", "ffmpeg.exe");
mkdirSync(PUB, { recursive: true });

// ---------- 1. palavras (medidas na voz, ou de mentira para o teste)
const texto = readFileSync(join(B, "roteiro.txt"), "utf8").trim();
const paragrafos = texto.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
let al, teste = false;
if (existsSync(join(B, "alinhado.json"))) al = JSON.parse(readFileSync(join(B, "alinhado.json"), "utf8"));
else { // teste: 2,6 palavras por segundo, 0,45 s entre frases
  teste = true; let t = 0.15; const palavras = [];
  paragrafos.forEach((p, f) => { for (const w of p.split(/\s+/)) { palavras.push({ texto: w, de: t, ate: t + 0.34, frase: f }); t += 0.385; } t += 0.45; });
  al = { palavras, voz: t };
}
const P = al.palavras;
// legenda: as palavras de destaque ganham * (marca-texto); GUIA sai em maiúsculas
const DESTAQUE = /^(câmera|código|inteligência|artificial|voz|legenda|instante|quadro|mil|minuto|rosto|aparecer|guia|bio|nilo|papel|lanternas)/i;
const leg = (w) => { const limpo = w.replace(/[.,:?!]+$/, ""), fim = w.slice(limpo.length); const t = /^guia$/i.test(limpo) ? "GUIA" : limpo; return DESTAQUE.test(limpo) ? `*${t}${fim}*` : t + fim; };
const cenas = paragrafos.map((p, i) => {
  const ws = P.filter((w) => w.frase === i), vozEm = ws[0].de, fimVoz = ws.at(-1).ate;
  return { i, fala: p, legenda: ws.map((w) => leg(w.texto)).join(" "), inicio: vozEm - 0.05, vozEm, vozDur: fimVoz - vozEm, fim: fimVoz + 0.3, palavras: ws.map((w) => ({ w: leg(w.texto), em: w.de })) };
});
// cada cena vai até o começo da próxima (a legenda não pisca entre frases)
cenas.forEach((c, i) => { if (cenas[i + 1]) c.fim = cenas[i + 1].inicio; });
const em = (frase, comeco, desloc = 0) => { const w = P.find((x) => x.frase === frase && x.texto.toLowerCase().replace(/[^a-zà-ú]/g, "").startsWith(comeco)); if (!w) throw new Error(`marca não achada: ${frase}:${comeco}`); return w.de + desloc; };
const fimDe = (frase, comeco) => P.find((x) => x.frase === frase && x.texto.toLowerCase().replace(/[^a-zà-ú]/g, "").startsWith(comeco)).ate;
const duracao = Math.ceil((P.at(-1).ate + 1.6) * 30) / 30;
const m = {
  onda: -1,
  s2: cenas[1].inicio, s3: cenas[2].inicio, s4: cenas[3].inicio, s5: cenas[4].inicio, s6: cenas[5].inicio, cta: cenas[6].inicio,
  nilo: em(1, "nilo"), papel: em(1, "papel"), lanternas: em(1, "lanternas"), codigo: em(1, "código"),
  voz: em(2, "voz"), legenda: em(2, "legenda"), instante: em(2, "instante"),
  quadro: em(3, "quadro"), mil: em(3, "mil"), quatro: fimDe(3, "um"),
  camera: em(4, "câmera"), rosto: em(4, "rosto"), aparecer: em(4, "aparecer"),
  guiaLivro: em(5, "guia"), guiaCta: em(6, "guia"), bio: em(6, "bio"),
  fim: duracao,
};

// ---------- 2. o Dia 16 como matéria-prima: tempos do avesso, primeiras palavras e o desenho da voz
const d16 = JSON.parse(readFileSync(join(RAIZ, "public", "hoje-sumiu-dia16.json"), "utf8"));
const palavras16 = d16.cenas[0].palavras.map((p) => ({ w: p.w.replace(/\*/g, ""), em: p.em }));
const ONDA_SEG = 2.2, BARRAS = 88;
let onda = [];
{ const v = lerAudio(join(RAIZ, "public", "hoje-sumiu-dia16.mp3")); const n = Math.round(ONDA_SEG * TAXA), passo = n / BARRAS;
  for (let b = 0; b < BARRAS; b++) { let s = 0; for (let i = Math.round(b * passo); i < Math.round((b + 1) * passo); i++) s = Math.max(s, Math.abs(v.L[i] ?? 0)); onda.push(s); }
  const mx = Math.max(...onda) || 1; onda = onda.map((x) => Math.round((x / mx) * 1000) / 1000); }

// ---------- 3. 64 quadros reais do Dia 16 (miniaturas 135x240) e a capa do guia
const QUADROS = 64, video16 = join(RAIZ, "saida", "hoje-sumiu-dia16.mp4");
if (!existsSync(join(PUB, "q64.jpg"))) {
  const dur16 = d16.duracao;
  for (let i = 1; i <= QUADROS; i++) execFileSync(FF, ["-y", "-loglevel", "error", "-ss", ((i - 0.5) * dur16 / QUADROS).toFixed(2), "-i", video16, "-frames:v", "1", "-vf", "scale=135:240", "-q:v", "4", join(PUB, `q${String(i).padStart(2, "0")}.jpg`)]);
}
copyFileSync("C:/Users/User/Documents/Origem Digital/5-sem-camera/kiwify/capa-produto.png", join(PUB, "capa.png"));
const quadros16 = Math.round(d16.duracao * 30);

const linha = { id: "bastidor", dia: 16, coisa: "bastidor", duracao, teste, marcas: m, cenas, avesso: d16.cena.avesso, palavras16, onda, ondaSeg: ONDA_SEG, quadros: QUADROS, quadros16, seg16: Math.round(d16.duracao) };
writeFileSync(join(RAIZ, "public", "bastidor.json"), JSON.stringify(linha, null, 1));
console.log(`${teste ? "TESTE (tempos inventados)" : "voz alinhada"}: ${duracao.toFixed(2)} s, ${P.length} palavras, quadros do Dia 16 = ${quadros16}`);
Object.entries(m).forEach(([k, v]) => console.log(`  ${k.padEnd(10)} ${v.toFixed(2)}`));

// ---------- 4. som: voz + fundo composto em código + efeitos presos às marcas (só quando há voz de verdade)
if (!teste) {
  const voz = lerAudio(join(B, "voz.mp3")); const tudo = new Faixa(duracao + 1), fundo = new Faixa(duracao + 1), fx = new Faixa(duracao + 1);
  // voz: normaliza o pico e põe a partir de 0
  let pico = 0; for (let i = 0; i < voz.L.length; i++) pico = Math.max(pico, Math.abs(voz.L[i])); const g = 0.85 / (pico || 1);
  for (let i = 0; i < voz.L.length && i < tudo.L.length; i++) { tudo.L[i] += voz.L[i] * g; tudo.R[i] += voz.R[i] * g; }
  // fundo: acorde grave parado (o "avesso") e, quando a cor volta, o acorde abre (o sol)
  fundo.soma(pad([36, 43, 48, 55], m.s5 + 1, { brilho: 700, ataque: 1.2 }), 0, 0.5);
  fundo.soma(pad([48, 55, 60, 64, 67], duracao - m.s5 + 0.5, { brilho: 1600, ataque: 0.6 }), m.s5 - 0.1, 0.42);
  reverb(fundo, { mistura: 0.3 });
  // efeitos
  fx.soma(SFX.whoosh(0.9, false), 0.25, 0.35, -0.6);                                   // o scanner atravessa
  for (let t = m.s2 + 0.2; t < m.s3 - 0.3; t += 0.075 + Math.random() * 0.05) fx.soma(SFX.clique(), t, 0.07 + Math.random() * 0.05, (Math.random() - 0.5) * 0.6); // digitando
  for (const [k, n] of [["nilo", 76], ["papel", 79], ["lanternas", 83]]) fx.soma(sino(n, 1.2, 0.5), m[k] + 0.05, 0.4);
  fx.soma(SFX.whoosh(0.6, true), m.s3 - 0.2, 0.3);
  { const vel = Math.max(1.4, (m.s4 - m.s3 - 1.0) / ONDA_SEG); // a mesma velocidade da agulha da tela (Bastidor.tsx)
    palavras16.forEach((p, i) => fx.soma(SFX.tique(), m.s3 + 0.5 + p.em * vel, 0.25, -0.3 + i * 0.15)); } // a agulha passa por cada palavra
  fx.soma(SFX.whoosh(0.6, true), m.s4 - 0.2, 0.3);
  for (let i = 0; i < QUADROS; i++) fx.soma(SFX.clique(), m.s4 + 0.15 + (i / QUADROS) * (m.quatro - m.s4 - 0.15), 0.12, ((i % 8) / 7 - 0.5) * 0.8); // um clique por quadro
  fx.soma(SFX.carimbo(), m.quatro + 0.05, 0.5);
  fx.soma(SFX.whoosh(0.9, false), m.s5 - 0.15, 0.35, 0.6);
  for (const k of ["camera", "rosto", "aparecer"]) fx.soma(SFX.carimbo(), m[k] + 0.02, 0.45);
  fx.soma(SFX.subida(0.6), m.guiaLivro - 0.5, 0.3); fx.soma(SFX.pop(), m.guiaLivro + 0.05, 0.5);
  fx.soma(SFX.pop(), m.guiaCta + 0.05, 0.5, -0.3); fx.soma(SFX.pop(), m.bio + 0.05, 0.5, 0.3); fx.soma(SFX.sucesso(), m.bio + 0.5, 0.35);
  // fundo abaixa quando a voz fala (voz pelo menos 12 dB acima)
  const falas = cenas.map((c) => [c.vozEm, c.vozEm + c.vozDur]); const duck = curvaDucking(falas, { fundo: 0.28 });
  for (let i = 0; i < tudo.L.length; i++) { const d = typeof duck === "function" ? duck(i / TAXA) : 1; tudo.L[i] += fundo.L[i] * 0.35 * d + fx.L[i] * 0.7; tudo.R[i] += fundo.R[i] * 0.35 * d + fx.R[i] * 0.7; }
  const wav = join(RAIZ, "public", "bastidor.wav"), tmp = join(RAIZ, "public", "bastidor.norm.wav");
  salvarWav(wav, tudo);
  execFileSync(FF, ["-y", "-loglevel", "error", "-i", wav, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", "44100", "-c:a", "pcm_s16le", tmp]); renameSync(tmp, wav);
  console.log("som: public/bastidor.wav (-14 LUFS)");
}
