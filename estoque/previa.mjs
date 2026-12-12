// Prévia dos posts do ESTOQUE sem tocar em docs/ nem em fila/ (não dispara nada, não avisa ninguém).
// Uso: node estoque/previa.mjs <pasta-de-saida> [--video] [id ...]
//   carrossel: slide-N.jpg (1080x1350) · reel: uma foto por cena + cartão final (1080x1920); com --video, também reel.mp4
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { gerarTrilha } from "../ferramentas/trilha.mjs";
import { validar } from "../ferramentas/validar.mjs";
import { linhaDoTempo, SAIDA } from "../src/post/tempos.ts";

const AQUI = fileURLToPath(new URL(".", import.meta.url)), RAIZ = join(AQUI, "..");
const args = process.argv.slice(2), video = args.includes("--video");
const [saida, ...pedidos] = args.filter((a) => a !== "--video");
if (!saida) { console.error("Uso: node estoque/previa.mjs <pasta-de-saida> [--video] [id ...]"); process.exit(1); }
const ids = (pedidos.length ? pedidos : readdirSync(AQUI)).filter((id) => existsSync(join(AQUI, id, "post.json")));
const serveUrl = await bundle({ entryPoint: join(RAIZ, "src", "index.ts") });
for (const id of ids) {
  const post = JSON.parse(readFileSync(join(AQUI, id, "post.json"), "utf8"));
  const problemas = validar(post, id);
  if (problemas.length) { console.log("✗", id, problemas.join(" | ")); continue; }
  const pasta = join(saida, id);
  mkdirSync(pasta, { recursive: true });
  if (post.formato === "reel") {
    const tmp = `_tmp/previa-${id}`;
    mkdirSync(join(RAIZ, "public", tmp), { recursive: true });
    gerarTrilha(post, join(RAIZ, "public", tmp, "trilha.wav"), null);
    post.audio = `${tmp}/trilha.wav`;
    const inputProps = { post };
    const composition = await selectComposition({ serveUrl, id: "Reel", inputProps });
    const lt = linhaDoTempo(post.cenas, post.vozFinalDur);
    const momentos = [...lt.itens.map((it) => it.ini + it.dur - SAIDA - 0.1), lt.total - 0.1];
    for (const [k, s] of momentos.entries())
      await renderStill({ serveUrl, composition, inputProps, frame: Math.min(composition.durationInFrames - 1, Math.round(s * 30)), output: join(pasta, `cena-${k + 1}.jpg`), imageFormat: "jpeg", jpegQuality: 88 });
    if (video) await renderMedia({ serveUrl, composition, inputProps, codec: "h264", crf: 20, pixelFormat: "yuv420p", audioCodec: "aac", outputLocation: join(pasta, "reel.mp4") });
    rmSync(join(RAIZ, "public", tmp), { recursive: true, force: true });
    console.log("ok", id, `reel ${lt.total}s`);
  } else {
    for (let indice = 0; indice <= post.cenas.length; indice++) {
      const inputProps = { post, indice };
      const composition = await selectComposition({ serveUrl, id: "Slide", inputProps });
      await renderStill({ serveUrl, composition, inputProps, frame: composition.durationInFrames - 1, output: join(pasta, `slide-${indice + 1}.jpg`), imageFormat: "jpeg", jpegQuality: 92 });
    }
    console.log("ok", id, `carrossel ${post.cenas.length + 1} fotos`);
  }
}
