// Antes de liberar: troca a voz .wav (pesada) por .mp3 e põe a versão nova do post no lugar da antiga em estoque/.
// Uso: node estoque-novo/preparar-liberacao.mjs <id> [id ...]   (depois: node estoque/liberar.mjs N)
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { cortarNarracao } from "../ferramentas/narracao.mjs";
import { lerAudio } from "../ferramentas/mixagem.mjs";

const AQUI = fileURLToPath(new URL(".", import.meta.url)), RAIZ = join(AQUI, "..");
const ffmpeg = execFileSync("python", ["-c", "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())"]).toString().trim();
for (const id of process.argv.slice(2)) {
  const arq = join(AQUI, id, "post.json"), post = JSON.parse(readFileSync(arq, "utf8"));
  if (post.narracao?.audio.endsWith(".wav")) {
    const wav = join(RAIZ, "public", post.narracao.audio), mp3 = wav.replace(/\.wav$/, ".mp3");
    execFileSync(ffmpeg, ["-hide_banner", "-loglevel", "error", "-y", "-i", wav, "-b:a", "160k", mp3]);
    const falas = [...post.cenas.map((c) => c.fala).filter(Boolean), post.falaFinal].filter(Boolean);
    const cortes = (f) => cortarNarracao(lerAudio(f), falas).map((p) => (p.ate - p.de).toFixed(1)).join(" ");
    console.log(id, "\n  wav", cortes(wav), "\n  mp3", cortes(mp3));
    post.narracao.audio = post.narracao.audio.replace(/\.wav$/, ".mp3");
    writeFileSync(arq, JSON.stringify(post, null, 2) + "\n");
  }
  if (existsSync(join(RAIZ, "estoque", id))) copyFileSync(arq, join(RAIZ, "estoque", id, "post.json"));
  console.log("pronto para liberar:", id);
}
