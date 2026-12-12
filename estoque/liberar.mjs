// Passa os próximos posts do ESTOQUE para a FILA (fila/<id>/post.json).
//
// ATENÇÃO: com --enviar, o GitHub renderiza os posts e o n8n manda UM WhatsApp de aprovação POR POST para o Vito.
// Por isso o padrão é só MOSTRAR o que seria liberado. Quem decide liberar é o Vito.
//
// Uso:
//   node estoque/liberar.mjs            → mostra os 4 próximos (não mexe em nada)
//   node estoque/liberar.mjs 2          → mostra os 2 próximos
//   node estoque/liberar.mjs 4 --enviar → move os 4 próximos para fila/, confere, faz o commit e o push
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, renameSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { validar } from "../ferramentas/validar.mjs";

const AQUI = fileURLToPath(new URL(".", import.meta.url)), RAIZ = join(AQUI, "..");
const args = process.argv.slice(2), enviar = args.includes("--enviar");
const quantos = Number(args.find((a) => /^\d+$/.test(a)) ?? 4);
const git = (...a) => execFileSync("git", a, { cwd: RAIZ, stdio: "inherit" });

const agora = Date.now() + 60 * 60e3; // o n8n só pede aprovação com 30 min de folga; aqui pedimos 1 h
const estoque = readdirSync(AQUI).filter((id) => existsSync(join(AQUI, id, "post.json"))).sort()
  .map((id) => ({ id, post: JSON.parse(readFileSync(join(AQUI, id, "post.json"), "utf8")) }));
const vencidos = estoque.filter((e) => Date.parse(e.post.publicar_em) < agora);
const proximos = estoque.filter((e) => Date.parse(e.post.publicar_em) >= agora).slice(0, quantos);

if (vencidos.length) console.log(`Ficam no estoque (data já passou): ${vencidos.map((e) => e.id).join(", ")}`);
if (!proximos.length) { console.log("Não há post futuro no estoque."); process.exit(0); }
let ruins = 0;
for (const { id, post } of proximos) {
  const pr = validar(post, id);
  if (existsSync(join(RAIZ, "fila", id))) pr.push("já existe em fila/");
  console.log(pr.length ? "✗" : "→", post.publicar_em.slice(0, 16).replace("T", " "), post.formato, id, pr.length ? "\n   - " + pr.join("\n   - ") : "");
  ruins += pr.length;
}
if (ruins) { console.log("\nCorrija antes de liberar."); process.exit(1); }
if (!enviar) { console.log(`\nNada foi movido. Para liberar estes ${proximos.length} (chega 1 WhatsApp de aprovação por post):\n  node estoque/liberar.mjs ${proximos.length} --enviar`); process.exit(0); }

git("pull", "--rebase", "--autostash", "origin", "main");
for (const { id } of proximos) renameSync(join(AQUI, id), join(RAIZ, "fila", id));
git("add", "--", ...proximos.map((e) => `fila/${e.id}`));
git("commit", "-m", `social-media: estoque liberado (${proximos.map((e) => e.id.slice(5, 10)).join(", ")})`, "--", ...proximos.map((e) => `fila/${e.id}`));
git("push", "origin", "HEAD:main");
console.log(`\nLiberados: ${proximos.length}. O GitHub renderiza (uns 5 a 20 min) e o pedido de aprovação chega no WhatsApp.`);
