// Deixa a narração "cortável" pela fábrica: acha as N-1 pausas mais longas (os parágrafos)
// e alonga cada uma para 1,4 s. Assim o corte automático (narracao.mjs) acerta as falas.
// Uso: node estoque/ajustar-narracao.mjs <url-ou-arquivo> <numero-de-falas> <saida.wav>
import { writeFileSync } from "node:fs";
import { lerAudio } from "../ferramentas/mixagem.mjs";
import { trechosDeFala } from "../ferramentas/narracao.mjs";
import { TAXA } from "../ferramentas/sintetizador.mjs";

const [fonte, nTxt, saida] = process.argv.slice(2);
const n = Number(nTxt);
let arq = fonte;
if (/^https?:/.test(fonte)) { const r = await fetch(fonte); arq = saida + ".orig.wav"; writeFileSync(arq, Buffer.from(await r.arrayBuffer())); }
const f = lerAudio(arq);
const t = trechosDeFala(f);
const pausas = t.slice(1).map((x, k) => ({ k: k + 1, de: t[k].ate, ate: x.de, tam: x.de - t[k].ate }));
const fixos = process.argv[5] ? process.argv[5].split(",").map(Number) : null; // índices k das pausas, quando a escolha automática erra
const cortes = fixos ? pausas.filter((p) => fixos.includes(p.k)) : [...pausas].sort((a, b) => b.tam - a.tam).slice(0, n - 1).sort((a, b) => a.k - b.k);
if (process.env.LISTAR) { console.log(t.map((x, i) => `${i}: ${x.de.toFixed(2)}-${x.ate.toFixed(2)}`).join("\n")); process.exit(0); }
if (cortes.length !== n - 1) throw new Error(`só achei ${pausas.length} pausas para ${n} falas`);
const PAUSA = 1.4, L = [], R = [];
let pos = 0;
const copia = (ate) => { const a = Math.round(pos * TAXA), b = Math.round(ate * TAXA); for (let i = a; i < b; i++) { L.push(f.L[i] ?? 0); R.push(f.R[i] ?? 0); } };
for (const c of cortes) {
  const meio = (c.de + c.ate) / 2; copia(c.de + 0.06);
  for (let i = 0; i < PAUSA * TAXA; i++) { L.push(0); R.push(0); }
  pos = c.ate - 0.06;
}
copia(f.L.length / TAXA);
const nAm = L.length, buf = Buffer.alloc(44 + nAm * 4);
buf.write("RIFF", 0); buf.writeUInt32LE(36 + nAm * 4, 4); buf.write("WAVE", 8); buf.write("fmt ", 12);
buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(TAXA, 24);
buf.writeUInt32LE(TAXA * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write("data", 36); buf.writeUInt32LE(nAm * 4, 40);
for (let i = 0; i < nAm; i++) { buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(L[i] * 32767))), 44 + i * 4); buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(R[i] * 32767))), 46 + i * 4); }
writeFileSync(saida, buf);
console.log(`ok: ${n} falas, cortes em`, cortes.map((c) => c.de.toFixed(2) + "s (" + c.tam.toFixed(2) + ")").join(", "));
