// Monta os posts do estilo novo: estoque/<id>/post.json + resultados.json (Higgsfield) -> estoque-novo/<id>/post.json
// Uso: node estoque-novo/montar.mjs [id ...]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { PLANO } from "./plano.mjs";

const AQUI = fileURLToPath(new URL(".", import.meta.url)), RAIZ = join(AQUI, "..");
const R = JSON.parse(readFileSync(join(AQUI, "resultados.json"), "utf8"));
const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(PLANO);
for (const id of ids) {
  const plano = PLANO[id], post = JSON.parse(readFileSync(join(RAIZ, "estoque", id, "post.json"), "utf8"));
  const falta = [];
  post.cenas.forEach((c, k) => {
    const chave = k === 0 && plano.video ? `${id}|video` : `${id}|${k + 1}`;
    const url = R[chave]?.url ?? (k === 0 && plano.video ? R[`${id}|1`]?.url : null);
    if (!url) { falta.push(chave); return; }
    c.fundo = url; c.veu = "leve"; delete c.foco; delete c.artefatos;
    if (c.tipo === "objeto") { c.tipo = "frase"; delete c.objeto; } // a foto nova já traz o objeto
    delete c.composicao;
    if ((post.formato === "carrossel" ? c.tipo === "frase" : ["contador", "numero"].includes(c.tipo)) && plano.fotos[k]?.includes("still life")) c.composicao = "alto";
  });
  if (plano.falas) {
    const voz = R[`${id}|voz`]?.url;
    if (!voz) falta.push(`${id}|voz`);
    else {
      const saida = join(RAIZ, "public", "narracoes", `${id}.wav`);
      if (!existsSync(saida)) execFileSync("node", [join(AQUI, "..", "estoque", "ajustar-narracao.mjs"), voz, String(plano.falas.length), saida], { stdio: "inherit" });
      post.narracao = { audio: `narracoes/${id}.wav` };
      post.cenas.forEach((c, k) => { c.fala = plano.falas[k]; });
      post.falaFinal = plano.falas[post.cenas.length];
    }
  }
  mkdirSync(join(AQUI, id), { recursive: true });
  writeFileSync(join(AQUI, id, "post.json"), JSON.stringify(post, null, 2) + "\n");
  console.log(falta.length ? `⚠ ${id}: faltam ${falta.join(", ")}` : `ok ${id}`);
}
