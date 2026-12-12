// Confere os posts do estoque sem renderizar (as mesmas regras da fábrica) e mostra o calendário.
// Uso: node estoque/conferir.mjs
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { validar } from "../ferramentas/validar.mjs";
import { linhaDoTempo } from "../src/post/tempos.ts";

const AQUI = fileURLToPath(new URL(".", import.meta.url));
const DIAS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
let ruins = 0;
for (const id of readdirSync(AQUI).sort()) {
  const arq = join(AQUI, id, "post.json");
  if (!existsSync(arq)) continue;
  const p = JSON.parse(readFileSync(arq, "utf8"));
  const pr = validar(p, id);
  const tags = (p.legenda.match(/#[\p{L}\d_]+/gu) ?? []).length;
  if (tags > 5) pr.push(`${tags} hashtags (use até 5)`);
  if (/R\$/.test(JSON.stringify(p))) pr.push("tem preço (o padrão dos posts é sem preço)");
  if (/alliance|dna lustres|yasuda/i.test(JSON.stringify(p))) pr.push("cita cliente que não pode");
  if (p.narracao || p.cenas.some((c) => c.fala)) pr.push("tem narração (custa crédito)");
  const d = new Date(p.publicar_em);
  const dur = p.formato === "reel" ? ` ${linhaDoTempo(p.cenas).total}s` : ` ${p.cenas.length + 1} fotos`;
  console.log(pr.length ? "✗" : "✓", DIAS[d.getDay()], p.publicar_em.slice(0, 16), p.formato + dur, p.tema, "|", p.cenas[0].texto.replace(/\*/g, ""), pr.length ? "\n   - " + pr.join("\n   - ") : "");
  ruins += pr.length;
}
console.log(ruins ? `\n${ruins} problema(s).` : "\nTudo certo.");
process.exit(ruins ? 1 : 0);
