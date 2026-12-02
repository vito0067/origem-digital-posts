// fase nova, "O Avesso": marcas e efeitos de um episódio com `cena.avesso` (preparar-dia.mjs usa este arquivo no lugar de padrao.mjs).
// A ordem das falas é a do roteiro da temporada (TEMPORADA-2-historia.md), não a da fase 1: não há "ninguém reclama", Seu Nilo anotando nem "amanhã some".
// O som do avesso vem do estudo (temporada2-estudo/som-demo.mjs): papel rasgando, queda, folhas, acorde parado, um sininho por lanterna, três pulos.
import { decai, filtro, oscilador, pad, reverb, ruido, Faixa } from "../som/sintetizador.mjs";
const NUNCA = 1e6;

export const marcas = ({ cenas, tp, ep }) => {
  const n = cenas.length, iCredito = ep.cena.credito ? (ep.cena.iCredito ?? 4) : -1;
  return {
    iVirada: n - 1, iNilo: n - 1, iChamado: n - 1, iComenta: n - 1, iCredito,
    onda: typeof ep.cena.onda === "number" ? ep.cena.onda : cenas[0].vozEm + 1, // a virada do título (o Seu Nilo fica cinza)
    placaSobe: -1, placaVira: -99, trava: NUNCA,
    credito: iCredito >= 0 ? cenas[iCredito].vozEm : NUNCA,
    silencio: NUNCA, reclama: NUNCA, nilo: NUNCA, regra: NUNCA, anotou: NUNCA, amanha: NUNCA, interrogacao: NUNCA,
    comenta: cenas[n - 1].vozEm, // o cartão do voto entra na última fala
    fim: cenas[n - 1].fim,
  };
};

const rasgo = (seg, corte = 2600) => { const r = filtro(ruido(seg), "banda", (t) => corte + 1800 * Math.sin(t * 90), 0.8); for (let i = 0; i < r.length; i++) { const x = i / r.length; r[i] *= (0.5 + 0.5 * Math.sign(Math.sin(i / 37))) * Math.pow(1 - x, 1.2) * 1.5; } return r; };
const folha = () => decai(filtro(ruido(0.22), "banda", 1900, 0.7), 0.05, 0.004);

export function efeitos({ fx, marcas, cenas, rnd, SFX, sino, dobra, ep }) {
  const A = ep.cena.avesso, G = 6.5, pousa = A.cai + Math.sqrt((2 * (16 - 6.2)) / G), dur = marcas.fim + 0.5;
  // noite e fogueira em cima da página, até a queda
  for (let t = 0; t < A.cai; t += 0.09 + rnd() * 0.12) fx.soma(decai(filtro(ruido(0.03), "passa-alta", 2500), 0.006), t, 0.08 + rnd() * 0.1, -0.5);
  // a virada do Seu Nilo (fica cinza) e a página rasgando em três estalos
  fx.soma(SFX.whoosh(0.3, true), marcas.onda, 0.4); fx.soma(SFX.glitch(), marcas.onda - 0.03, 0.15);
  fx.soma(rasgo(0.12), A.rasga, 0.55); fx.soma(rasgo(0.14, 2200), A.rasga + 0.3, 0.65); fx.soma(rasgo(0.18, 1900), A.rasga + 0.6, 0.75);
  fx.soma(rasgo(0.5, 1500), A.cai - 0.03, 1.0); fx.soma(SFX.carimbo(), A.cai, 0.45);
  // a queda: assobio descendo e vento subindo; o impacto na pilha e as folhas
  { const seg = pousa - A.cai, a = oscilador("seno", 0, seg, { fase: 0, freqFn: (t) => 1500 * Math.pow(0.22, t / seg) }); for (let i = 0; i < a.length; i++) { const x = i / a.length; a[i] *= Math.sin(Math.PI * Math.min(1, x * 4) / 2) * (0.4 + 0.6 * x) * 0.5; } fx.soma(a, A.cai, 0.3);
    const v = filtro(ruido(seg), "banda", (t) => 400 + 2600 * (t / seg) ** 2, 0.8); for (let i = 0; i < v.length; i++) v[i] *= (i / v.length) ** 1.5; fx.soma(v, A.cai, 0.5); }
  fx.soma(SFX.impacto(), pousa, 0.95); for (let i = 0; i < 7; i++) fx.soma(folha(), pousa + 0.04 + i * 0.09, 0.5 - i * 0.05, i % 2 ? 0.5 : -0.5);
  for (let i = 0; i < 9; i++) fx.soma(folha(), pousa + 1 + i * 0.55, 0.12, Math.sin(i * 2.1) * 0.7);
  // o avesso: acorde grave e parado; quando o sol acende, o acorde abre
  const dr = new Faixa(dur + 1); const sol = A.lanternas?.sol ?? NUNCA;
  dr.soma(pad([36, 43, 48], Math.max(1, dur - pousa), { brilho: 500, ataque: 1.4 }), pousa + 0.2, 0.45);
  if (sol < dur) dr.soma(pad([48, 55, 60, 64, 67], dur - sol, { brilho: 1500, ataque: 0.5 }), sol, 0.38);
  reverb(dr, { mistura: 0.35 }); fx.somaEstereo(dr, 0, 0.75);
  // cada lanterna acende com uma nota (o sol, com um acorde)
  const NOTAS = { azul: 76, vermelho: 79, sol: 72, nuvem: 81, wifi: 84, placa: 83, casa: 79, tenis: 86, boletos: 88 };
  Object.entries(A.lanternas ?? {}).forEach(([id, em], i) => { const pan = [-0.6, -0.3, -0.7, 0.6, -0.8, 0.7, 0.6, -0.3, 0.3][i % 9]; fx.soma(SFX.tique(), em, 0.3, pan); fx.soma(sino(NOTAS[id] ?? 80, 1.8, 0.5), em + 0.16, 0.7, pan);
    if (id === "sol") { for (const n of [60, 64, 67, 72]) fx.soma(sino(n, 2.4, 0.4), em + 0.16, 0.55, 0); fx.soma(SFX.subida(0.5), em - 0.35, 0.3); }
    if (id === "boletos") for (let k = 0; k < 3; k++) fx.soma(SFX.pop(), em + 0.1 + k * 0.12, 0.35, -0.2 + k * 0.2); });
  // corte para o mundo de cima e tela dividida
  if (A.passaEm > 0) { fx.soma(SFX.whoosh(0.8, false), A.passaEm - 0.2, 0.3); fx.soma(SFX.whoosh(0.8, false), A.passaAte - 0.2, 0.3); }
  for (const w of A.divisoes ?? []) fx.soma(dobra(), w.em, 0.6);
  // os três pulos descendo a pilha
  for (let k = 0; k < 3; k++) { fx.soma(SFX.toc(), A.desce + k * 0.82 + 0.62, 0.7, -0.2); fx.soma(folha(), A.desce + k * 0.82 + 0.63, 0.35, -0.2); }
  // créditos, divulgação e o cartão do voto
  if (marcas.iCredito >= 0) { fx.soma(SFX.pop(), marcas.credito, 0.6); fx.soma(SFX.sucesso(), marcas.credito + 0.5, 0.25); }
  for (const s of ep.cena.sons ?? []) { const T = { pop: SFX.pop, carimbo: SFX.carimbo, clique: SFX.clique, impacto: SFX.impacto, glitch: SFX.glitch, whoosh: () => SFX.whoosh(0.8, false), subida: () => SFX.subida(1.2), dobra }; if (T[s.tipo]) fx.soma(T[s.tipo](), s.em, s.volume ?? 0.5, s.lado ?? 0); }
  fx.soma(SFX.carimbo(), marcas.comenta + 0.25, 0.7); fx.soma(SFX.pop(), marcas.comenta + 0.75, 0.55, -0.4); fx.soma(SFX.pop(), marcas.comenta + 1.05, 0.55, 0.4); fx.soma(SFX.sucesso(), marcas.comenta + 1.5, 0.45);
}
