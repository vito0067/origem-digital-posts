// Prévia COM narração e mídia externa de um post fora da fila (não toca em docs/ nem em fila/).
// Uso: node estoque/piloto.mjs <pasta-do-post> <pasta-de-saida> [--video]
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { gerarTrilha } from "../ferramentas/trilha.mjs";
import { validar } from "../ferramentas/validar.mjs";
import { lerAudio } from "../ferramentas/mixagem.mjs";
import { cortarNarracao } from "../ferramentas/narracao.mjs";
import { linhaDoTempo, SAIDA } from "../src/post/tempos.ts";

const RAIZ = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const [pastaPost, saida] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const video = process.argv.includes("--video");
const post = JSON.parse(readFileSync(join(pastaPost, "post.json"), "utf8"));
const problemas = validar(post, basename(pastaPost));
if (problemas.length) { console.log("✗", problemas.join(" | ")); process.exit(1); }
const tmp = `_tmp/piloto-${post.id}`;
rmSync(join(RAIZ, "public", tmp), { recursive: true, force: true });
mkdirSync(join(RAIZ, "public", tmp), { recursive: true });
async function baixar(url, nome) {
  const r = await fetch(url); if (!r.ok) throw new Error(`baixar ${nome}: ${r.status}`);
  const ext = url.match(/\.(png|jpe?g|webp|mp4|mp3|wav)(\?|$)/i)?.[1]?.toLowerCase() ?? "bin";
  writeFileSync(join(RAIZ, "public", tmp, `${nome}.${ext}`), Buffer.from(await r.arrayBuffer()));
  return `${tmp}/${nome}.${ext}`;
}
for (const [i, c] of post.cenas.entries()) {
  if (c.tipo === "imagem" && /^https?:/.test(c.imagem)) c.imagem = await baixar(c.imagem, `img-${i + 1}`);
  if (c.fundo && /^https?:/.test(c.fundo)) c.fundo = await baixar(c.fundo, `fundo-${i + 1}`);
}
let narracao = null;
if (post.narracao?.audio) {
  if (/^https?:/.test(post.narracao.audio)) post.narracao.audio = await baixar(post.narracao.audio, "narracao");
  const slots = [...post.cenas.map((c, i) => (c.fala ? i : null)).filter((i) => i !== null), ...(post.falaFinal ? [-1] : [])];
  const faixa = lerAudio(join(RAIZ, "public", post.narracao.audio));
  const pecas = cortarNarracao(faixa, slots.map((i) => (i === -1 ? post.falaFinal : post.cenas[i].fala)));
  pecas.forEach((p, k) => { const d = +(p.ate - p.de).toFixed(2); if (slots[k] === -1) post.vozFinalDur = d; else post.cenas[slots[k]].vozDur = d; });
  narracao = { faixa, pecas, slots };
  console.log("falas:", pecas.map((p) => (p.ate - p.de).toFixed(1) + "s").join(" "));
}
mkdirSync(saida, { recursive: true });
if (post.formato === "reel") { gerarTrilha(post, join(RAIZ, "public", tmp, "trilha.wav"), narracao); post.audio = `${tmp}/trilha.wav`; }
const serveUrl = await bundle({ entryPoint: join(RAIZ, "src", "index.ts") });
if (post.formato === "reel") {
  const inputProps = { post };
  const composition = await selectComposition({ serveUrl, id: "Reel", inputProps });
  const lt = linhaDoTempo(post.cenas, post.vozFinalDur);
  const momentos = [0.4, ...lt.itens.map((it) => it.ini + it.dur - SAIDA - 0.1), lt.total - 0.1];
  for (const [k, s] of momentos.entries())
    await renderStill({ serveUrl, composition, inputProps, frame: Math.min(composition.durationInFrames - 1, Math.round(s * 30)), output: join(saida, `cena-${k}.jpg`), imageFormat: "jpeg", jpegQuality: 88 });
  if (video) await renderMedia({ serveUrl, composition, inputProps, codec: "h264", crf: 20, pixelFormat: "yuv420p", audioCodec: "aac", outputLocation: join(saida, "reel.mp4") });
  console.log("ok reel", lt.total + "s");
} else {
  for (let indice = 0; indice <= post.cenas.length; indice++) {
    const inputProps = { post, indice };
    const composition = await selectComposition({ serveUrl, id: "Slide", inputProps });
    await renderStill({ serveUrl, composition, inputProps, frame: composition.durationInFrames - 1, output: join(saida, `slide-${indice + 1}.jpg`), imageFormat: "jpeg", jpegQuality: 92 });
  }
  console.log("ok carrossel");
}
rmSync(join(RAIZ, "public", tmp), { recursive: true, force: true });
// o navegador do Remotion às vezes fica aberto e prende o programa (aconteceu em 12/12)
process.exit(0);
