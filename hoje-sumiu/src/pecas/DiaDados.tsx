// Um dia inteiro a partir do arquivo de dados: câmera, peças, etiquetas e a edição da série.
// Do Dia 3 em diante, um dia novo é só episodios/diaNN.json. O formato está em PECAS.md.
import React, { useMemo } from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { CONFIG, sm } from "../mundo-papel";
import { AMAR, AZUL, CAVEAT, CENARIOS, CINZA, Cena3D, Comentario, Contador, Etiqueta, LILITA, Legenda, LinhaDia, NAVY, Tomada, V, adesivo, camBase, lim, sai, volta } from "../Dia";
import { Spec, montaCena } from "./objetos";
// fase nova, "O Avesso" (aprovada em 18/11/2026): com `cena.avesso`, a cena 3D é a do avesso (src/avesso) e não a do livro
import { AvessoCena3D } from "../avesso/AvessoCena3D";
// motor 3D v2 (só quando o episódio tem `cena.motor: "v2"`): câmera calma, luz "papel-quente" e pulso de luz no impacto
import { cameraV2 } from "../../motor/camera-calma.mjs";
import { CLIMAS, montarLuz } from "../../motor/index.mjs";

const CORES: Record<string, string> = { azul: AZUL, cinza: CINZA, amarelo: "#ffc400", verde: "#2fd46b", laranja: "#ff9f1c", gelo: "#19a7e0", rosa: "#d77fbb", ouro: AMAR };
const cor = (c?: string) => (c ? CORES[c] ?? c : undefined);
export type LinhaDados = LinhaDia & { cena: Spec };

// lugares do livro e de onde a câmera olha para eles
const LUGARES: Record<string, { geral: Partial<Tomada>; perto: Partial<Tomada> }> = {
  praca: { geral: { pos: [0.1, 3.6, 33], alvo: [0.1, 3, 17.5], fov: 44, deriva: [0, 0, -0.4], foco: 0.55 }, perto: { pos: [0.1, 3.2, 27], alvo: [0.1, 2.9, 17.5], fov: 42, deriva: [0, 0, -0.3], foco: 0.7 } },
  esquerda: { geral: { pos: [-13.6, 4.4, 31.5], alvo: [-14.1, 3.2, 13.5], fov: 44, deriva: [0, -0.06, -0.35], foco: 0.6 }, perto: { pos: [-12.4, 3.3, 27], alvo: [-12.8, 3, 15.5], fov: 40, deriva: [0, 0, -0.35], foco: 0.75 } },
  direita: { geral: { pos: [13.2, 4.6, 27], alvo: [11.6, 2.3, 13.5], fov: 44, deriva: [-0.1, -0.08, -0.7], foco: 0.6 }, perto: { pos: [12, 3, 27.4], alvo: [11.9, 2.2, 16], fov: 42, deriva: [0, 0, -0.3], foco: 0.75 } },
  ceu: { geral: { pos: [0, 24.5, 19], alvo: [0, 26.6, -14], fov: 34, deriva: [0, 0.05, -0.5], foco: 0.3 }, perto: { pos: [0, 25, 12], alvo: [0, 26.6, -14], fov: 34, deriva: [0, 0, -0.3], foco: 0.3 } },
  rua: { geral: { pos: [0.3, 2.4, 22.5], alvo: [0.3, 2, 9], fov: 46, deriva: [0, 0, -0.45], foco: 0.3 }, perto: { pos: [0.3, 2.2, 17], alvo: [0.3, 1.8, 9], fov: 44, deriva: [0, 0, -0.3], foco: 0.4 } },
  semaforo: { geral: { pos: [1.25, 1.5, 23], alvo: [3, 5.2, 5.4], fov: 46, deriva: [0.1, 0.12, -1], foco: 0.55 }, perto: { pos: [5.4, 5.5, 16], alvo: [3.5, 5.3, 5.4], fov: 36, deriva: [0, 0, -0.35], foco: 0.75 } },
  transito: { geral: { pos: [11, 31, 26], alvo: [0, 0, 1.5], fov: 50, deriva: [-0.5, 0.35, -0.2], foco: 0.75 }, perto: { pos: [9.5, 7.5, 17], alvo: [0.4, 1, 2], fov: 50, deriva: [-0.5, 0, -0.3], foco: 0.5 } },
  cidade: { geral: { pos: [10, 34, 88], alvo: [0, 12, -6], fov: 44, deriva: [-0.4, 0.1, -0.7], foco: 0.15 }, perto: { pos: [0, 16, 48], alvo: [0, 8, -4], fov: 46, deriva: [0, 0, -0.4], foco: 0.15 } },
};
function tomadas(l: LinhaDados): Tomada[] {
  const c = l.cenas, m = l.marcas, h = l.cena.heroi ?? {};
  const T: Tomada[] = [
    { t: 0, dur: 0.01, pos: h.camera ?? [0.5, 3.4, 29], alvo: h.alvo ?? [0, 7.2, 16], fov: 44, deriva: [0.1, 0.02, -0.5], foco: 0.45 },
    { t: m.onda + 0.2, dur: 2.05, pos: [10, 34, 88], alvo: [0, 12, -6], fov: 44, deriva: [-0.4, 0.1, -0.7], foco: 0.15 },
  ];
  for (const k of l.cena.cameras ?? []) { const lg = LUGARES[k.lugar]; if (k.lugar && !lg) throw new Error("lugar desconhecido: " + k.lugar); const b = lg ? (k.perto ? lg.perto : lg.geral) : {}; T.push({ dur: k.perto ? 0.6 : 1.1, arco: k.perto ? 0 : 3, ...b, ...k, t: k.em } as Tomada); }
  T.push(
    { t: c[m.iVirada].inicio - 0.15, dur: 1.6, pos: [0, 4.2, 31], alvo: [0, 4.2, -2], fov: 50, deriva: [0, 0.12, 0.25], arco: 3, foco: 0.35 },
    { t: m.nilo, dur: 0.85, pos: [0.7, 3.3, 31.2], alvo: [0.05, 2.7, 18], fov: 44, deriva: [-0.1, 0, -0.3], foco: 0.5 },
    { t: c[m.iChamado].inicio - 0.25, dur: 1.9, pos: [0, 30, 90], alvo: [0, 16, -8], fov: 44, deriva: [0, -0.05, -0.8], foco: 0.1 },
    { t: m.comenta - 0.2, dur: 1.2, pos: [0, 26, 74], alvo: [0, 18, -8], fov: 44, deriva: [0, 0, -0.3], foco: 0.05 },
  );
  return T.sort((a, b) => a.t - b.t);
}

// ---------------------------------------------------------------- pedaços da edição
const Credito: React.FC<{ t: number; em: number; ate: number; d: Spec }> = ({ t, em, ate, d }) => {
  if (t < em || t > ate + 0.2) return null;
  const e = volta((t - em) / 0.3) * (t > ate ? 1 - sai((t - ate) / 0.2) : 1);
  return <div style={{ position: "absolute", top: 470, left: 56, right: 56, display: "flex", flexDirection: "column", alignItems: "center", gap: 22, transform: `rotate(-1.5deg) scale(${e})` }}>
    <div style={{ background: NAVY, color: AMAR, fontFamily: LILITA, fontSize: 56, lineHeight: 1, padding: "16px 30px 11px", borderRadius: 16, border: "6px solid #fffdf6" }}>{d.rotulo ?? "O MAIS CURTIDO"}</div>
    <div style={{ width: "100%", boxSizing: "border-box", background: "#fffdf6", borderRadius: 30, padding: "30px 34px 24px", fontFamily: LILITA, color: NAVY, boxShadow: "0 12px 0 rgba(22,35,63,.3)" }}>
      <div style={{ fontSize: 55, lineHeight: 1.05, color: AZUL }}>{d.conta}</div>
      <div style={{ fontSize: d.texto.length > 12 ? 96 : 150, lineHeight: 1.1 }}>{d.texto}</div>
      {d.curtidas != null && <div style={{ fontSize: 58, lineHeight: 1 }}>♥ {d.curtidas} curtidas</div>}
    </div>
  </div>;
};
const Regra: React.FC<{ t: number; em: number; ate: number; linhas: string[] }> = ({ t, em, ate, linhas }) => t < em || t >= ate ? null : <div style={{ position: "absolute", top: 400, width: "100%", display: "flex", justifyContent: "center" }}><div style={{ background: "#fffdf6", color: NAVY, fontFamily: LILITA, textAlign: "center", padding: "24px 44px 16px", borderRadius: 18, border: `9px solid ${NAVY}`, transform: `rotate(-3deg) scale(${volta((t - em) / 0.22)})`, boxShadow: "0 11px 0 rgba(22,35,63,.28)" }}><div style={{ fontSize: 48, color: AZUL, lineHeight: 1.1 }}>REGRA DO SEU NILO</div><div style={{ fontSize: 80, lineHeight: 1.08 }}>{linhas.map((x) => <div key={x}>{x}</div>)}</div></div></div>;

// cartão de divulgação no meio do vídeo: { em, ate, titulo, sub, chamada }. A regra está em PECAS.md.
const Divulgacao: React.FC<{ t: number; d: Spec }> = ({ t, d }) => {
  if (t < d.em || t > d.ate + 0.2) return null;
  const e = volta((t - d.em) / 0.3) * (t > d.ate ? 1 - sai((t - d.ate) / 0.2) : 1);
  return <div style={{ position: "absolute", top: 420, left: 70, right: 70, display: "flex", flexDirection: "column", alignItems: "center", transform: `rotate(-2deg) scale(${e})` }}>
    <div style={{ width: "100%", boxSizing: "border-box", background: "#fffdf6", borderRadius: 30, border: `9px solid ${NAVY}`, padding: "44px 30px 34px", fontFamily: LILITA, textAlign: "center", color: NAVY, boxShadow: "0 14px 0 rgba(22,35,63,.3)" }}>
      <div style={{ fontSize: 132, lineHeight: 1, color: AZUL }}>{d.titulo}</div>
      <div style={{ fontSize: 88, lineHeight: 1.1, marginTop: 14 }}>{d.sub}</div>
    </div>
    <div style={{ marginTop: -22, background: AMAR, color: NAVY, fontFamily: LILITA, fontSize: 80, lineHeight: 1, padding: "16px 36px 9px", borderRadius: 14, border: "7px solid #fffdf6", transform: "rotate(3deg)", boxShadow: "0 9px 0 rgba(22,35,63,.3)" }}>{d.chamada}</div>
  </div>;
};

// ícones de papel das opções de voto (viewBox 100x100)
const ICONES: Record<string, React.ReactNode> = {
  chuva: <g><circle cx="34" cy="44" r="19" fill="#a9bdd6" /><circle cx="56" cy="36" r="24" fill="#b9cbe2" /><circle cx="76" cy="48" r="16" fill="#a9bdd6" /><rect x="22" y="46" width="66" height="18" rx="9" fill="#a9bdd6" /><path d="M34 70 q8 11 0 17 q-8 -6 0 -17z" fill="#3f86ee" /><path d="M54 74 q8 11 0 17 q-8 -6 0 -17z" fill="#3f86ee" /><path d="M74 70 q8 11 0 17 q-8 -6 0 -17z" fill="#3f86ee" /></g>,
  queijo: <g><circle cx="44" cy="56" r="30" fill="#e8a53a" /><circle cx="44" cy="56" r="25" fill="#f4bf55" /><circle cx="33" cy="48" r="4" fill="#e29a2c" /><circle cx="52" cy="62" r="5" fill="#e29a2c" /><circle cx="46" cy="44" r="3" fill="#e29a2c" /><circle cx="64" cy="34" r="18" fill="#e8a53a" /><circle cx="64" cy="34" r="14" fill="#f4bf55" /><circle cx="60" cy="31" r="3" fill="#e29a2c" /></g>,
  despertador: <g><circle cx="26" cy="22" r="12" fill="#ffd23f" /><circle cx="74" cy="22" r="12" fill="#ffd23f" /><circle cx="50" cy="56" r="34" fill="#3ec1a8" /><circle cx="50" cy="56" r="26" fill="#fffdf6" /><path d="M50 56 V38 M50 56 L62 64" stroke="#16233f" strokeWidth="6" strokeLinecap="round" fill="none" /><path d="M32 90 l-6 8 M68 90 l6 8" stroke="#16233f" strokeWidth="6" strokeLinecap="round" /></g>,
  fotos: <g transform="rotate(-8 50 50)"><rect x="12" y="20" width="76" height="62" rx="5" fill="#fffdf6" stroke="#cdbf9c" strokeWidth="4" /><rect x="20" y="28" width="60" height="42" fill="#dcc08f" /><circle cx="64" cy="40" r="7" fill="#f3e3bd" /><path d="M20 70 L38 46 L52 62 L62 52 L80 70 Z" fill="#9b7b4a" /></g>,
  aviao: <g transform="rotate(-20 50 50)"><path d="M10 52 Q50 44 90 50 Q50 58 10 52z" fill="#fffdf6" stroke="#8c98a6" strokeWidth="3" /><path d="M44 50 L28 22 L40 22 L62 50z" fill="#3f86ee" /><path d="M44 52 L28 80 L40 80 L62 52z" fill="#3f86ee" /><path d="M14 51 L8 38 L16 38 L24 50z" fill="#3f86ee" /></g>,
  mala: <g><path d="M38 28 V20 H62 V28" stroke="#16233f" strokeWidth="6" fill="none" /><rect x="18" y="28" width="64" height="52" rx="8" fill="#e8553a" /><rect x="18" y="46" width="64" height="7" fill="#b93d27" /><rect x="44" y="42" width="12" height="16" rx="2" fill="#ffd23f" /><circle cx="32" cy="86" r="5" fill="#16233f" /><circle cx="68" cy="86" r="5" fill="#16233f" /></g>,
  predio: <g><rect x="18" y="20" width="36" height="72" rx="3" fill="#f4bf55" /><rect x="50" y="38" width="32" height="54" rx="3" fill="#5cb8e4" />{[0, 1, 2, 3, 4].map((i) => <g key={i}><rect x="25" y={28 + i * 12} width="8" height="7" fill="#fffdf6" /><rect x="39" y={28 + i * 12} width="8" height="7" fill="#fffdf6" /></g>)}{[0, 1, 2].map((i) => <rect key={i} x="57" y={46 + i * 13} width="18" height="7" fill="#fffdf6" />)}</g>,
  sombra: <g><ellipse cx="50" cy="90" rx="38" ry="7" fill="rgba(22,35,63,.28)" /><rect x="44" y="58" width="12" height="32" rx="3" fill="#7a5230" /><circle cx="50" cy="36" r="26" fill="#4cae5c" /><circle cx="30" cy="52" r="17" fill="#3f9a4f" /><circle cx="70" cy="52" r="17" fill="#3f9a4f" /></g>,
};
// cartão final com várias opções de voto: { opcoes: [{ n, txt, icone, em }] }. O narrador fala "Comente o número" e cada linha entra na palavra dela.
const Opcoes: React.FC<{ t: number; d: Spec; em: number }> = ({ t, d, em }) => {
  const R = [-1.6, 1.2, -1, 1.5, -1.3];
  return <div style={{ position: "absolute", top: 342, left: 56, right: 56, display: "flex", flexDirection: "column", gap: 14 }}>
    <div style={{ textAlign: "center", fontFamily: LILITA, fontSize: 108, lineHeight: 0.98, color: NAVY, ...adesivo(18, 9), transform: `rotate(-2deg) scale(${volta((t - em) / 0.28)})`, marginBottom: 10 }}>O QUE SOME <span style={{ color: AZUL }}>AMANHÃ?</span></div>
    {(d.opcoes as Spec[]).map((o, i) => {
      if (t < o.em) return null;
      const e = volta((t - o.em) / 0.28);
      return <div key={o.n} style={{ display: "flex", alignItems: "center", gap: 20, height: 106, boxSizing: "border-box", background: "#fffdf6", borderRadius: 30, padding: "0 26px 0 12px", fontFamily: LILITA, color: NAVY, boxShadow: "0 9px 0 rgba(22,35,63,.28)", transform: `rotate(${R[i % 5]}deg) scale(${e})` }}>
        <span style={{ width: 82, height: 82, borderRadius: 82, background: AMAR, border: `6px solid ${NAVY}`, boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 58, paddingTop: 5 }}>{o.n}</span>
        <span style={{ flex: 1, fontSize: 64, lineHeight: 1, paddingTop: 5 }}>{String(o.txt).toUpperCase()}</span>
        <svg width={90} height={90} viewBox="0 0 100 100">{ICONES[o.icone]}</svg>
      </div>;
    })}
  </div>;
};

// ---------------------------------------------------------------- aberturas (Dia 8 em diante)
// `abertura: { tipo, linhas: [..], ate }`: o gancho do primeiro segundo, antes da onda. Cada dia usa um tipo
// diferente do dia anterior. Banco: manchete, alarme, contagem, pergunta, iris (o catálogo está em PECAS.md).
const Abertura: React.FC<{ t: number; d: Spec; ate: number }> = ({ t, d, ate }) => {
  if (t > ate + 0.25) return null;
  const sai2 = t > ate ? 1 - sai((t - ate) / 0.25) : 1, L: string[] = d.linhas ?? [], k = volta(t / 0.22);
  if (d.tipo === "manchete") return <div style={{ position: "absolute", top: 400, left: 50, right: 50, opacity: sai2, transform: `rotate(${-4 + 4 * k}deg) scale(${0.4 + 0.6 * k})`, background: "#f6f1e4", border: `8px solid ${NAVY}`, borderRadius: 10, padding: "18px 30px 26px", fontFamily: LILITA, color: NAVY, textAlign: "center", boxShadow: "0 16px 0 rgba(22,35,63,.3)" }}>
    <div style={{ fontSize: 46, borderBottom: `6px double ${NAVY}`, paddingBottom: 8, letterSpacing: 4 }}>EDIÇÃO EXTRA · DIA {d.dia}</div>
    {L.map((x, i) => <div key={i} style={{ fontSize: i ? 66 : 120, lineHeight: 1.02, marginTop: 12, color: i ? "#5a6170" : NAVY, opacity: lim((t - 0.25 - i * 0.35) * 5) }}>{x}</div>)}
  </div>;
  if (d.tipo === "alarme") { const pisca = Math.floor(t * 6) % 2; return <>
    <AbsoluteFill style={{ boxShadow: `inset 0 0 ${pisca ? 160 : 90}px rgba(255,90,40,${0.55 * sai2})` }} />
    <div style={{ position: "absolute", top: 1170, left: 60, right: 60, opacity: sai2, transform: `scale(${k})`, display: "flex", flexDirection: "column", alignItems: "center", gap: 18, fontFamily: LILITA }}>
      <div style={{ background: pisca ? "#ff5a3c" : AMAR, color: NAVY, fontSize: 64, padding: "12px 34px 6px", borderRadius: 14, border: "7px solid #fffdf6", transform: "rotate(-2deg)" }}>⚠ ALERTA</div>
      {L.map((x, i) => <div key={i} style={{ fontSize: i ? 72 : 104, lineHeight: 1.02, color: NAVY, textAlign: "center", ...adesivo(18, 9), opacity: lim((t - 0.2 - i * 0.4) * 5), transform: `scale(${volta((t - 0.2 - i * 0.4) / 0.2)})` }}>{x}</div>)}
    </div></>; }
  if (d.tipo === "contagem") { const n = Math.max(1, 3 - Math.floor(t / (ate / 3))); return <div style={{ position: "absolute", top: 380, width: "100%", textAlign: "center", fontFamily: LILITA, opacity: sai2, color: NAVY }}>
    <div style={{ fontSize: 330, lineHeight: 1, ...adesivo(24, 12), transform: `scale(${volta(((t % (ate / 3)) / (ate / 3)) * 3)})` }}>{n}</div>
    {L.map((x, i) => <div key={i} style={{ fontSize: 70, ...adesivo(16, 8) }}>{x}</div>)}
  </div>; }
  if (d.tipo === "pergunta") { const txt = L.join(" "), n = Math.floor(lim(t / (ate * 0.8)) * txt.length); return <div style={{ position: "absolute", top: 430, left: 80, right: 80, opacity: sai2, transform: "rotate(-2deg)", background: "#fffdf6", borderRadius: 14, padding: "30px 36px", fontFamily: CAVEAT, fontSize: 96, lineHeight: 1.05, color: "#23304f", boxShadow: "0 14px 0 rgba(22,35,63,.28)" }}>{txt.slice(0, n)}<span style={{ opacity: Math.floor(t * 4) % 2 }}>|</span></div>; }
  // carimbo (Dia 10): um carimbo azul bate na tela com tremida e clarão, e embaixo vem a coisa que sumiu
  if (d.tipo === "carimbo") {
    const k = lim(t / 0.16), pancada = t > 0.16 && t < 0.6 ? Math.sin((t - 0.16) * 70) * (1 - (t - 0.16) / 0.44) * 16 : 0;
    const esc = t < 0.16 ? 2.8 - 1.8 * k : 1 + Math.max(0, 0.06 - (t - 0.16) * 0.3), flash = t > 0.14 && t < 0.36 ? 0.7 * (1 - (t - 0.14) / 0.22) : 0;
    return <>
      <AbsoluteFill style={{ background: "#fffdf6", opacity: flash * sai2 }} />
      <div style={{ position: "absolute", top: 380 + pancada, left: 50, right: 50, opacity: sai2 * lim(t * 12), transform: `translateX(${pancada * 0.6}px) rotate(-7deg) scale(${esc})`, textAlign: "center", fontFamily: LILITA }}>
        <div style={{ display: "inline-block", color: "#fff", background: AZUL, border: "14px solid #fffdf6", borderRadius: 18, padding: "6px 54px 0", fontSize: 250, lineHeight: 1.05, boxShadow: "0 18px 0 rgba(22,35,63,.35)" }}>SUMIU</div>
        {L.map((x, i) => <div key={i} style={{ fontSize: 88, lineHeight: 1.05, marginTop: 26, color: NAVY, ...adesivo(16, 8), opacity: lim((t - 0.35 - i * 0.25) * 6) }}>{x}</div>)}
      </div></>;
  }
  if (d.tipo === "iris") { const r = 1500 * (1 - sm(t / ate)) + 330; return <><AbsoluteFill style={{ background: `radial-gradient(circle at 50% 46%, transparent ${r}px, ${NAVY} ${r + 4}px)`, opacity: sai2 }} />
    <div style={{ position: "absolute", top: 1380, width: "100%", textAlign: "center", fontFamily: LILITA, fontSize: 80, color: "#fff", opacity: sai2 * lim((t - 0.3) * 4) }}>{L[0]}</div></>; }
  return null;
};
// selos (Dia 10): cartões de papel FIXOS na tela, que nunca saem do enquadramento (ao contrário de letreiros e etiquetas no mundo):
// `selos: [{ txt, em, ate, topo?, tam?, cor?, fundo?, borda?, r? }]`
const Selo: React.FC<{ t: number; s: Spec }> = ({ t, s }) => {
  if (t < s.em || t > s.ate + 0.2) return null;
  const e = volta((t - s.em) / 0.25) * (t > s.ate ? 1 - sai((t - s.ate) / 0.2) : 1);
  return <div style={{ position: "absolute", top: s.topo ?? 380, left: 0, right: 0, display: "flex", justifyContent: "center", transform: `scale(${e}) rotate(${s.r ?? -2}deg)` }}>
    <div style={{ maxWidth: 940, textAlign: "center", fontFamily: LILITA, fontSize: s.tam ?? 100, lineHeight: 1.02, color: s.cor ?? NAVY, background: s.fundo ?? "#fffdf6", border: `8px solid ${s.borda ?? NAVY}`, borderRadius: 26, padding: "16px 38px 10px", boxShadow: "0 12px 0 rgba(22,35,63,.3)" }}>{s.txt}</div>
  </div>;
};
// transições à mão (o Remotion 4.0.300 não tem light-leaks): { em, tipo: "flash" | "luz" | "pisca", dur }
const Transicoes: React.FC<{ t: number; lista: Spec[] }> = ({ t, lista }) => <>{lista.map((x, i) => {
  const q = (t - x.em) / (x.dur ?? 0.5); if (q < 0 || q > 1) return null;
  if (x.tipo === "flash") return <AbsoluteFill key={i} style={{ background: "#fffdf6", opacity: Math.pow(1 - q, 2) }} />;
  if (x.tipo === "pisca") return <AbsoluteFill key={i} style={{ background: NAVY, opacity: q < 0.5 ? 1 : 2 - 2 * q }} />;
  return <AbsoluteFill key={i} style={{ background: `linear-gradient(${110 + q * 40}deg, transparent ${q * 120 - 40}%, rgba(255,200,110,.75) ${q * 120 - 15}%, rgba(255,240,200,.85) ${q * 120}%, transparent ${q * 120 + 25}%)`, mixBlendMode: "screen", opacity: Math.sin(q * Math.PI) }} />;
})}</>;

// ---------------------------------------------------------------- fase nova (O Avesso): peças da edição
// lembrança rápida do dia anterior: `lembranca: { em, ate, rotulo, linhas }`. A tela escurece, o caderno aparece e a borracha esfrega a última linha.
const Lembranca: React.FC<{ t: number; d: Spec }> = ({ t, d }) => {
  if (t < d.em - 0.05 || t > d.ate + 0.3) return null;
  const e = sm((t - d.em) / 0.25) * (1 - sm((t - d.ate) / 0.3)), ap = lim((t - d.em - 0.6) / Math.max(0.6, d.ate - d.em - 0.9)), bx = Math.sin((t - d.em) * 9) * 120, L: string[] = d.linhas ?? [];
  return <AbsoluteFill style={{ opacity: e }}>
    <AbsoluteFill style={{ background: "rgba(14,13,20,.66)" }} />
    <div style={{ position: "absolute", top: 380, width: "100%", display: "flex", justifyContent: "center" }}><div style={{ background: AMAR, color: NAVY, fontFamily: LILITA, fontSize: 56, lineHeight: 1, padding: "12px 30px 7px", borderRadius: 12, border: "6px solid #fffdf6", transform: "rotate(-2deg)" }}>{d.rotulo ?? "ONTEM"}</div></div>
    <div style={{ position: "absolute", left: 110, right: 110, top: 480, transform: "rotate(-2deg)", background: "#fffdf6", borderRadius: 14, padding: "26px 30px 30px 86px", boxShadow: "0 16px 0 rgba(0,0,0,.3)", backgroundImage: "repeating-linear-gradient(transparent 0 80px, #bcd8f2 80px 84px)", backgroundPositionY: "20px" }}>
      <div style={{ position: "absolute", left: 52, top: 0, bottom: 0, width: 5, background: "#f2b8c6" }} />
      {L.map((x, i) => <div key={x} style={{ fontFamily: CAVEAT, fontSize: 92, lineHeight: "84px", color: i === L.length - 1 ? "#23304f" : "#6b7079", opacity: i === L.length - 1 ? 1 - 0.85 * ap : 1 }}>{x}</div>)}
    </div>
    <div style={{ position: "absolute", left: 360 + bx, top: 470 + 84 * Math.max(0, L.length - 1) + 40, width: 280, height: 140, transform: `rotate(-9deg) scale(${volta((t - d.em - 0.35) / 0.3)})` }}>
      <div style={{ position: "absolute", inset: 0, background: "#ff9ec2", borderRadius: 24, border: "8px solid #fffdf6", boxShadow: "0 12px 0 rgba(0,0,0,.3)" }} />
      <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 140, background: "#fffdf6", borderRadius: "24px 0 0 24px", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: LILITA, fontSize: 54, color: "#59616f" }}>NILO</div>
    </div>
  </AbsoluteFill>;
};
// tela dividida: `avesso.divisoes: [{ em, ate, cima: "dia"|"noite", baixo: "apaga"|"acende", rotuloCima, rotuloBaixo }]`. Em cima o mundo de cima, embaixo o avesso.
const Divisao: React.FC<{ t: number; w: Spec }> = ({ t, w }) => {
  const k = sm((t - w.em - 0.15) / Math.min(2.6, Math.max(0.8, w.ate - w.em - 0.6))), e = volta((t - w.em) / 0.3);
  const chip = (txt: string, top: number, bg: string, cor: string, r: number) => <div style={{ position: "absolute", top, width: "100%", display: "flex", justifyContent: "center" }}><div style={{ background: bg, color: cor, fontFamily: LILITA, fontSize: 54, lineHeight: 1, padding: "12px 28px 7px", borderRadius: 12, border: "6px solid #fffdf6", transform: `rotate(${r}deg) scale(${e})`, boxShadow: "0 8px 0 rgba(0,0,0,.35)" }}>{txt}</div></div>;
  return <AbsoluteFill>
    {w.cima === "dia" ? <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 960, background: `linear-gradient(180deg, rgba(255,214,140,${0.62 * k}) 0%, rgba(255,236,190,${0.4 * k}) 70%, rgba(255,236,190,${0.25 * k}) 100%)`, mixBlendMode: "screen" }} />
      <div style={{ position: "absolute", left: 150, top: 900 - 330 * k, width: 190, height: 190, borderRadius: 190, background: "radial-gradient(circle, #fff6c8 0%, #ffd23f 55%, #ffb526 100%)", boxShadow: `0 0 ${60 + 120 * k}px rgba(255,200,80,${0.8 * k})`, opacity: k }} />
    </> : <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 960, background: "rgba(10,14,40,.32)" }} />}
    {w.baixo === "apaga" ? <div style={{ position: "absolute", left: 0, right: 0, top: 960, bottom: 0, background: `rgba(6,6,12,${0.78 * k})` }} />
      : <div style={{ position: "absolute", left: 0, right: 0, top: 960, bottom: 0, background: `rgba(255,214,140,${0.22 * k})`, mixBlendMode: "screen" }} />}
    <div style={{ position: "absolute", left: -20, right: -20, top: 951, height: 18, background: "#fffdf6", transform: "rotate(-0.6deg)", boxShadow: "0 6px 14px rgba(0,0,0,.45)" }} />
    {w.rotuloCima && chip(w.rotuloCima, 840, w.cima === "dia" ? AMAR : "#4a4e5a", w.cima === "dia" ? NAVY : "#fffdf6", -2)}
    {w.rotuloBaixo && chip(w.rotuloBaixo, 1000, w.baixo === "apaga" ? "#4a4e5a" : AMAR, w.baixo === "apaga" ? "#fffdf6" : NAVY, 2)}
  </AbsoluteFill>;
};
// cartão do voto da fase nova: `cartaoVoto: { achou }`, a partir do começo da última fala. Fundo escurece só em cima (no estudo a parte de baixo ficava preta).
const CartaoVoto: React.FC<{ t: number; em: number; d: Spec }> = ({ t, em, d }) => {
  const q = t - em; if (q < 0) return null;
  const e = (a: number, dur = 0.3) => volta((q - a) / dur), vis = (a: number) => (q >= a ? 1 : 0);
  const Opcao: React.FC<{ a: number; txt: string; sub: string; bg: string; cor: string; r: number; seta: string }> = ({ a, txt, sub, bg, cor: c, r, seta }) => (
    <div style={{ width: 400, background: bg, color: c, borderRadius: 18, border: "8px solid #fffdf6", padding: "16px 0 10px", textAlign: "center", transform: `rotate(${r}deg) scale(${e(a) * (1 + 0.03 * Math.sin((q - a) * 3.2))})`, opacity: vis(a), boxShadow: "0 12px 0 rgba(10,12,22,.45)" }}>
      <div style={{ fontSize: 100, lineHeight: 1 }}>{txt}</div>
      <div style={{ fontSize: 36, lineHeight: 1.1, opacity: 0.9, marginTop: 4 }}>{seta} {sub}</div>
    </div>);
  return <AbsoluteFill style={{ fontFamily: LILITA }}>
    <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 780, background: "linear-gradient(180deg, rgba(14,15,22,.78) 0%, rgba(14,15,22,.66) 70%, rgba(14,15,22,0) 100%)", opacity: lim(q / 0.4) }} />
    <div style={{ position: "absolute", left: 0, right: 0, top: 1300, height: 420, background: "radial-gradient(ellipse at 50% 40%, rgba(14,15,22,.5) 0%, rgba(14,15,22,0) 70%)", opacity: lim(q / 0.4) }} />
    <div style={{ position: "absolute", top: 388, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <div style={{ background: AMAR, color: NAVY, fontSize: 50, lineHeight: 1, padding: "12px 28px 7px", borderRadius: 10, border: "6px solid #fffdf6", transform: `rotate(-2deg) scale(${e(0.05)})`, opacity: vis(0.05), boxShadow: "0 7px 0 rgba(10,12,22,.4)" }}>{d.achou}</div>
    </div>
    <div style={{ position: "absolute", top: 478, left: 0, right: 0, textAlign: "center", fontSize: 122, lineHeight: 1, color: NAVY, ...adesivo(22, 11), transform: `rotate(-1.5deg) scale(${e(0.25, 0.34)})`, opacity: vis(0.25), whiteSpace: "nowrap" }}>VOLTA <span style={{ color: "#e8a23a" }}>OU</span> FICA?</div>
    <div style={{ position: "absolute", top: 1290, left: 70, width: 940, display: "flex", justifyContent: "space-between" }}>
      <Opcao a={0.75} txt="VOLTA" sub="para o mundo" bg={AMAR} cor={NAVY} r={-2.5} seta="↑" />
      <Opcao a={1.05} txt="FICA" sub="no avesso" bg="#4a4e5a" cor="#fffdf6" r={2} seta="↓" />
    </div>
    <div style={{ position: "absolute", top: 1515, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <div style={{ background: "#fffdf6", color: NAVY, fontSize: 58, lineHeight: 1, padding: "14px 32px 9px", borderRadius: 14, transform: `rotate(1deg) scale(${e(1.5)}) translateY(${Math.sin(q * 5) * 5}px)`, opacity: vis(1.5), boxShadow: "0 9px 0 rgba(10,12,22,.45)", display: "flex", alignItems: "center", gap: 18 }}>COMENTA AQUI
        <span style={{ width: 0, height: 0, borderLeft: "20px solid transparent", borderRight: "20px solid transparent", borderTop: `28px solid ${NAVY}`, marginTop: -6 }} /></div>
    </div>
    <div style={{ position: "absolute", top: 1612, left: 0, right: 0, textAlign: "center", fontSize: 30, color: "rgba(255,253,246,.85)", opacity: lim((q - 1.7) / 0.4), letterSpacing: 1 }}>Ficção criada com IA</div>
  </AbsoluteFill>;
};

// virada de página (motor "livro"): uma folha maior que a tela atravessa da direita para a esquerda em 0,56 s.
// No instante `em` ela cobre a tela inteira: é ali, escondida, que a cena troca. A borda da frente tem a sombra da dobra.
const Pagina: React.FC<{ t: number; em: number }> = ({ t, em }) => {
  const q = (t - em + 0.28) / 0.56; if (q <= 0 || q >= 1) return null;
  const p = q < 0.5 ? 0.5 * Math.pow(q * 2, 1.6) : 1 - 0.5 * Math.pow((1 - q) * 2, 1.6), x = 1080 - p * (1080 + 1500), curva = Math.sin(Math.PI * q);
  return <AbsoluteFill style={{ pointerEvents: "none" }}>
    <div style={{ position: "absolute", top: -60, bottom: -60, left: x - 90, width: 90, background: "linear-gradient(90deg, rgba(60,35,10,0), rgba(60,35,10,.28))" }} />
    <div style={{ position: "absolute", top: -60, bottom: -60, left: x, width: 1500, transform: `skewY(${(-2.2 * curva).toFixed(2)}deg)`, background: "linear-gradient(90deg, #d9c39a 0%, #f3e4c6 5%, #fbf3e0 16%, #f7ead0 60%, #efdcb8 92%, #cdb489 100%)", boxShadow: "30px 0 60px rgba(60,35,10,.30)" }}>
      {[0, 1, 2, 3, 4, 5, 6].map((k) => <div key={k} style={{ position: "absolute", left: 150, right: 130, top: 330 + k * 210, height: 7, borderRadius: 7, background: "rgba(120,90,50,.13)" }} />)}
    </div>
  </AbsoluteFill>;
};
export const DiaDados: React.FC<{ linha: LinhaDados }> = ({ linha: l }) => {
  const f = useCurrentFrame(), t = f / 30, m = l.marcas, c = l.cenas, d = l.cena, final = c[c.length - 1];
  CONFIG.descalco = !!d.descalco; // `cena.descalco: true` (Dia 15, os tênis sumiram): todo boneco, o fundo inclusive, nasce com o pé da cor da pele
  CENARIOS[l.dia] = (w) => {
    // `semEnergia` (Dia 15): a energia sumiu no Dia 4, então o semáforo e os postes ficam apagados (cinza) o vídeo inteiro
    if (d.semEnergia) { for (const mt of (w as any).lampadasSemaforo ?? []) mt?.color?.set("#4a4f5a"); for (const lp of (w as any).lampadasLuz ?? []) lp.traverse((o: any) => { const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const mt of ms) mt?.color?.set("#4a4f5a"); }); } montaCena(w, [...(d.heroi?.peca ? [d.heroi.peca] : []), ...(d.pecas ?? [])]);
    // motor v2 + `luzMotor: true` (a luz é opção à parte: deixa o livro ~14% mais escuro e contrastado; aguarda o voto do Vito): troca as três luzes do livro pelo jogo de luz "papel-quente". Ajuste deste perfil: a luz fica 3,5x mais longe
    // (o livro tem ~100 unidades; na distância padrão do motor metade do cenário ficaria atrás da luz, sem sombra) e a neblina do livro é mantida.
    let luz: any = null;
    if ((d.motor === "v2" || d.motor === "livro") && d.luzMotor) { const nb = w.cena.fog, fundo = w.cena.background; [...w.cena.children].filter((o: any) => o.isLight).forEach((o: any) => w.cena.remove(o)); const k = CLIMAS["papel-quente"] as any; luz = montarLuz(THREE, w.cena, { ...k, principal: [k.principal[0], k.principal[1], [24.5, 42, 21]], recorte: [k.recorte[0], k.recorte[1], [-21, 17.5, -24.5]], ...(d.luz ?? {}) }, { alcance: 50, alvo: [0, 0, -2], mapa: 4096 }); if (!d.luz?.neblina) w.cena.fog = nb; if (!d.luz?.fundo) w.cena.background = fundo; }
    const fim = w.extra; w.extra = (q) => { fim?.(q); if (luz) { let ult = -99; for (const i of d.impactos ?? []) if (i.em <= q && i.em > ult) ult = i.em; luz.pulso(q - ult, 0.5); } if (d.calor) w.sol.scale.setScalar(1 + 0.45 * sm((q - m.onda - 0.5) / 5));
    // `semSol` (Dia 13, o sol sumiu): o sol de papel do céu encolhe nesse tempo e não volta (negativo = já sumiu antes do vídeo)
    // `semNuvens` (Dia 14, as nuvens sumiram): as nuvens brancas do céu encolhem uma depois da outra nesse tempo e não voltam (negativo = já sumiram)
    if (d.semNuvens !== undefined) (w.nuvensCeu ?? []).forEach((g: any, i: number) => { const k = sm((q - d.semNuvens - i * 0.07) / 0.35); g.scale.setScalar(Math.max(0.001, 1 - k)); g.visible = k < 0.99; });
    if (d.semPlacas && w.placaG) w.placaG.visible = false; // as placas sumiram no Dia 5: a placa PARE não aparece mais
    if (d.semSol !== undefined) { const k = sm((q - d.semSol) / 0.4); w.sol.scale.setScalar(Math.max(0.001, 1 - k)); w.sol.visible = k < 0.99; }
    // `somemCarros`: os carros do trânsito do fundo encolhem em onda nesse tempo e não voltam (dia em que os veículos somem)
    // `semCarros`: os veículos já sumiram em um dia anterior (Dia 7): nenhum carro, caminhão ou giroflex aparece em lugar nenhum
    if (d.semCarros) { w.carros.forEach((c: any) => { c.raiz.visible = false; }); if (w.caminhao) w.caminhao.visible = false; if (w.giroflex) w.giroflex.visible = false; }
    // `somemPredios`: os prédios do fundo (os apartamentos) dobram como papel em onda e somem; ordem: do centro para as bordas
    if (d.somemPredios !== undefined) w.tetos.forEach((p: any) => { const dt = d.somemPredios + Math.hypot(p.x, p.z + 6) * 0.05, k = 1 - sm((q - dt) / 0.5); p.g.scale.y = k >= 1 ? 1 : Math.max(0.02, Math.cos((1 - k) * Math.PI / 2)); p.g.visible = k > 0.02; });
    if (d.somemCarros !== undefined) w.carros.forEach((c: any, i: number) => { const k = 1 - sm((q - d.somemCarros - (i % 13) * 0.08) / 0.35); if (k < 1) { c.raiz.scale.multiplyScalar(Math.max(0.002, k)); c.raiz.visible = c.raiz.visible && k > 0.01; } }); }; };
  const T = useMemo(() => tomadas(l), [l]);
  const V2 = useMemo(() => (!d.avesso && (d.motor === "v2" || d.motor === "livro") ? cameraV2(l) : null), [l]);
  // fase nova: tela dividida nas janelas de `avesso.divisoes`
  const divAtual: Spec | undefined = d.avesso ? (d.avesso.divisoes ?? []).find((w: Spec) => t >= w.em && t < w.ate) : undefined;
  // motor "livro": a troca de plano é VIRAR A PÁGINA (não corte seco) e as peças andam de dois em dois quadros (stop motion)
  const viras: number[] = d.motor === "livro" && V2 ? V2.viradas : [];
  const tStop = d.motor === "livro" ? Math.floor(f / 2) * 2 / 30 : t;
  const cam: any = V2 ? (() => { const k = V2.camera(t); return { pos: [...k.pos], alvo: k.alvo, fov: k.fov, foco: V2.foco(t), arrasto: 0 }; })() : camBase(T, t);
  for (const [e, a] of [[m.onda, 0.12], [m.regra, 0.06], [m.interrogacao, 0.14], ...(d.tremores ?? []).map((x: number) => [x, 0.1])] as [number, number][]) { const q = t - e; if (q > 0 && q < 0.55) { const A = a * Math.exp(-q * 8); cam.pos[0] += Math.sin(t * 71) * A; cam.pos[1] += Math.cos(t * 63) * A; cam.fov -= A * 16; } }
  const P = (v: V) => { const k = new THREE.PerspectiveCamera(cam.fov, 1080 / 1920, 0.1, 900); k.position.set(...cam.pos); k.lookAt(...cam.alvo); k.updateMatrixWorld(); k.updateProjectionMatrix(); const q = new THREE.Vector3(...v).project(k); return { x: (q.x + 1) * 540, y: (1 - q.y) * 960 }; };
  const virou = t >= m.onda + 0.15, gancho = t < m.onda + 0.55 ? (t < m.onda + 0.3 ? 1 : 1 - sai((t - m.onda - 0.3) / 0.25)) : 0, flipV = sm((t - m.onda) / 0.3);
  const corDia = cor(d.cor) ?? AZUL, calor = d.calor ? 0.16 * sm((t - m.onda - 0.5) / 5) * (t > c[m.iVirada].inicio ? 0.6 : 1) : 0;
  // `cadernoFica: true` (Dia 15, o caderno cheio): o caderno continua na tela durante o chamado, até o cartão final; `cadernoLinhas: N` mostra as N últimas linhas (letra menor)
  const fimCad = d.cadernoFica ? m.comenta - 0.05 : c[m.iChamado].inicio;
  const cad = sai((t - m.anotou + 0.15) / 0.3) * (t > fimCad ? 1 - sai((t - fimCad) / 0.2) : 1);
  const nLin: number = d.cadernoLinhas ?? 2, fsCad = nLin > 3 ? 62 : 104, lhCad = nLin > 3 ? 54 : 88;
  const atual = `Dia ${l.dia}: ${l.coisa}`, nCad = Math.floor(lim((t - m.anotou) / 1.2) * atual.length + 0.001), antes: string[] = (d.sumiram ?? []).slice(-(nLin));
  // borracha (Dia 15): `borracha: { em, ate }`: uma borracha cai sobre o caderno e esfrega as linhas de cima, que ficam sumindo
  const brk = d.borracha ? { e: volta((t - d.borracha.em) / 0.3) * (t > d.borracha.ate ? 0 : 1), x: Math.sin((t - d.borracha.em) * 9) * 150, apaga: lim((t - d.borracha.em - 0.3) / Math.max(0.5, d.borracha.ate - d.borracha.em - 0.3)) } : null;
  const semAzul: number = d.semAzul === undefined ? 0 : sm((t - d.semAzul) / 0.5);
  // visual "livro" + `noite` (Dia 13, o sol sumiu): escurece só o mundo 3D; cabeçalho, selos e legenda continuam claros
  const escuro: number = d.visual === "livro" ? Math.max(0, ...(d.noite ?? []).map((n: Spec) => sm((t - n.em) / 0.5) * (1 - sm((t - n.ate) / 0.5)) * (n.forca ?? 0.8))) : 0;
  const fimCard = t >= m.comenta - 0.05, ate = final.vozEm + final.vozDur;
  const coisas = (n: number) => `${n} COISA${n === 1 ? "" : "S"} SUMI${n === 1 ? "U" : "RAM"} · SÓ 1 PESSOA LEMBRA`;
  return (
    <AbsoluteFill style={{ background: "#f5e3c8", overflow: "hidden", ...(semAzul > 0 ? { filter: "url(#sem-azul)" } : {}) }}>
      {/* `semAzul` (Dia 12, a cor azul sumiu): tudo o que é azul na tela inteira (céu, água, roupa, letra) vira cinza. Número = quando some; negativo = já sumiu antes do vídeo.
          O filtro mede o quanto cada ponto é azul (azul acima do vermelho e do verde) e troca só esses pontos pela versão cinza. */}
      {semAzul > 0 && <svg width="0" height="0" style={{ position: "absolute" }}><filter id="sem-azul" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
        <feColorMatrix in="SourceGraphic" type="matrix" values="0.30 0.59 0.11 0 0.03  0.30 0.59 0.11 0 0.03  0.30 0.59 0.11 0 0.03  0 0 0 1 0" result="cinza" />
        <feColorMatrix in="SourceGraphic" type="matrix" values={`0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  ${-7 * semAzul} 0 ${7 * semAzul} 0 ${-0.25 * semAzul}`} result="m1" />
        <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 -7 7 0 1.0" result="m2" />
        <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  -8 8 0 0 0.7" result="m3" />{/* roxo e rosa têm mais vermelho que verde: ficam de fora */}
        <feComposite in="m1" in2="m2" operator="in" result="m12" />
        <feComposite in="m12" in2="m3" operator="in" result="mascara" />
        <feComposite in="cinza" in2="mascara" operator="in" result="cinzaSo" />
        <feComposite in="cinzaSo" in2="SourceGraphic" operator="over" />
      </filter></svg>}
      {/* visual "livro" (Dia 11 v2): cores mais vivas e quentes, luz de sol vindo de cima à esquerda e bordas escurecidas, como um livro iluminado na mesa */}
      {d.avesso ? <AbsoluteFill style={{ background: "#1b1d24" }}><AvessoCena3D t={t} k={f} cfg={d.avesso} div={divAtual ? 1 : 0} /></AbsoluteFill>
        : <AbsoluteFill style={d.visual === "livro" ? { filter: `saturate(${1.28 - 0.5 * escuro}) contrast(1.08) brightness(${1.03 - 0.62 * escuro})` } : undefined}><Cena3D t={tStop} c={cam} m={m} k={f} /></AbsoluteFill>}
      {divAtual && <Divisao t={t} w={divAtual} />}
      {d.visual === "livro" && <AbsoluteFill style={{ background: "linear-gradient(155deg, rgba(255,214,130,.34) 0%, rgba(255,214,130,0) 42%, rgba(40,30,90,.20) 100%)", mixBlendMode: "soft-light" }} />}
      {d.visual === "livro" && <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 44%, transparent 52%, rgba(40,22,8,.36) 100%)" }} />}
      {viras.map((ini: number, i: number) => <Pagina key={i} t={t} em={ini} />)}
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 520, backdropFilter: "blur(7px)", WebkitMaskImage: "linear-gradient(to bottom, black 20%, transparent)", maskImage: "linear-gradient(to bottom, black 20%, transparent)", opacity: d.avesso ? 0 : cam.foco }} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 520, backdropFilter: "blur(7px)", WebkitMaskImage: "linear-gradient(to top, black 20%, transparent)", maskImage: "linear-gradient(to top, black 20%, transparent)", opacity: d.avesso ? 0 : cam.foco }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 46%, transparent 58%, rgba(70,40,10,.2) 100%)" }} />
      {d.visual !== "livro" && (d.noite ?? []).map((n: Spec, i: number) => { const k = sm((t - n.em) / 0.5) * (1 - sm((t - n.ate) / 0.5)); return k > 0 ? <AbsoluteFill key={"n" + i} style={{ background: "radial-gradient(ellipse at 50% 40%, rgba(30,40,110,.35), rgba(12,18,60,.78))", opacity: k * (n.forca ?? 0.8) }} /> : null; })}
      {calor > 0 && <AbsoluteFill style={{ background: "radial-gradient(ellipse at 70% 10%, rgba(255,150,40,.9), rgba(255,130,30,.45) 70%)", opacity: calor }} />}
      <div style={{ position: "absolute", top: 138, width: "100%", display: "flex", flexDirection: "column", alignItems: "center", gap: 6, fontFamily: LILITA }}>
        <div style={{ background: AMAR, color: NAVY, fontSize: 84, lineHeight: 1, padding: "12px 42px 6px", borderRadius: 12, transform: "rotate(-2deg)", boxShadow: "0 8px 0 rgba(22,35,63,.3)", border: "7px solid #fffdf6" }}>DIA {l.dia}</div>
        {/* `cabecalho: { antes, depois, destaque, pulsos }` (fase nova): troca a linha de baixo na virada e pulsa nos tempos de `pulsos` */}
        {d.cabecalho ? (() => { const h = d.cabecalho, p = Math.max(0, ...((h.pulsos ?? []) as number[]).map((x) => (t >= x ? 0.16 * Math.exp(-(t - x) * 4) * Math.abs(Math.cos((t - x) * 9)) : 0))), txt: string = virou ? h.depois : h.antes, i = h.destaque && virou ? txt.indexOf(h.destaque) : -1;
          return <div style={{ background: "#fffdf6", color: NAVY, fontSize: 38, lineHeight: 1, padding: "11px 24px 8px", borderRadius: 10, transform: `rotate(1deg) scale(${(virou ? volta((t - m.onda - 0.15) / 0.3) : 1) * (1 + p)})`, boxShadow: "0 6px 0 rgba(22,35,63,.25)", whiteSpace: "nowrap" }}>
            {i < 0 ? txt : <>{txt.slice(0, i)}<span style={{ backgroundImage: `linear-gradient(${AMAR}, ${AMAR})`, backgroundRepeat: "no-repeat", backgroundPosition: "0 80%", backgroundSize: "100% 48%" }}>{h.destaque}</span>{txt.slice(i + h.destaque.length)}</>}</div>; })()
          : <div style={{ background: "#fffdf6", color: NAVY, fontSize: 38, lineHeight: 1, padding: "11px 24px 8px", borderRadius: 10, transform: "rotate(1deg)", boxShadow: "0 6px 0 rgba(22,35,63,.25)" }}>{coisas(virou ? l.dia : l.dia - 1)}</div>}
      </div>
      {gancho > 0 && <div style={{ position: "absolute", top: 440, width: "100%", textAlign: "center", fontFamily: LILITA, opacity: gancho, transform: `scale(${d.motor === "livro" ? 1 : volta(t / 0.3)})` /* livro: o título já está inteiro no quadro 0 (capa e primeiro segundo) */ }}>
        <div style={{ fontSize: 118, color: NAVY, lineHeight: 1, ...adesivo(20, 10), transform: "rotate(-3deg)" }}>HOJE SUMIU</div>
        <div style={{ fontSize: (d.titulo ?? l.coisa).length > 9 ? 130 : 190, lineHeight: 1.04, color: t < m.onda + 0.15 ? corDia : CINZA, ...adesivo(26, 12), transform: `rotate(2deg) perspective(900px) rotateX(${flipV * 360}deg)` }}>{(d.titulo ?? l.coisa).toUpperCase()}</div>
      </div>}
      {d.credito && <Credito t={t} em={m.credito - 0.05} ate={c[m.iCredito].fim - 0.1} d={d.credito} />}
      {(d.selos ?? []).map((s: Spec, i: number) => <Selo key={i} t={t} s={s} />)}
      {(d.etiquetas ?? []).map((e: Spec) => { if (t < e.em || t > e.ate + 0.2) return null; const p = P(e.pos); return <Etiqueta key={e.txt + e.em} txt={e.txt} x={p.x} y={p.y} t={t} em={e.em} ate={e.ate} cor={cor(e.cor) ?? AZUL} r={e.r ?? -2} />; })}
      {d.divulgacao && <Divulgacao t={t} d={d.divulgacao} />}
      {d.lembranca && <Lembranca t={t} d={d.lembranca} />}
      {fimCard && d.cartaoVoto && <CartaoVoto t={t} em={m.comenta - 0.05} d={d.cartaoVoto} />}
      {([] as Spec[]).concat(d.contador ?? [], d.contadores ?? []).map((k: Spec, i: number) => <Contador key={"c" + i} rot={k.rot} num={k.de !== undefined ? Math.round(k.de + (k.para - k.de) * sm((t - k.em - 0.2) / (k.conta ?? 1.5))).toLocaleString("pt-BR") + (k.suf ?? "") : k.num} t={t} em={k.em} ate={k.ate} />)}
      {d.abertura && <Abertura t={t} d={{ dia: l.dia, ...d.abertura }} ate={d.abertura.ate ?? m.onda - 0.1} />}
      <Transicoes t={t} lista={d.transicoes ?? []} />
      {m.regra < 1e5 && <Regra t={t} em={m.regra - 0.1} ate={m.anotou - 0.1} linhas={d.regra ?? ["NÃO SOME GOVERNO", "NEM PESSOA"]} />}
      {cad > 0 && <div style={{ position: "absolute", left: 90, right: 90, top: 400, transform: `translateY(${(1 - cad) * -620}px) rotate(-2deg)`, background: "#fffdf6", borderRadius: 14, padding: "30px 34px 34px 92px", boxShadow: "0 16px 0 rgba(22,35,63,.28)", backgroundImage: `repeating-linear-gradient(transparent 0 ${lhCad - 4}px, #bcd8f2 ${lhCad - 4}px ${lhCad}px)`, backgroundPositionY: "22px", minHeight: 250 }}>
        <div style={{ position: "absolute", left: 56, top: 0, bottom: 0, width: 5, background: "#f2b8c6" }} />
        {[...Array(5)].map((_, i) => <div key={i} style={{ position: "absolute", left: 16, top: 26 + i * 50, width: 26, height: 26, borderRadius: 26, background: "#d9d3c2", boxShadow: "inset 0 3px 3px rgba(0,0,0,.25)" }} />)}
        {antes.map((x, i) => <div key={x} style={{ fontFamily: CAVEAT, fontSize: fsCad, lineHeight: `${lhCad}px`, color: "#6b7079", opacity: brk && i < antes.length - 1 ? 1 - brk.apaga * (0.85 - 0.12 * i) : 1 }}>{x}</div>)}
        <div style={{ fontFamily: CAVEAT, fontSize: fsCad, lineHeight: `${lhCad}px`, color: "#23304f", opacity: brk ? 1 - brk.apaga * 0.7 : 1 }}>{atual.slice(0, nCad)}<span style={{ opacity: nCad < atual.length ? 1 : 0, color: "#7a7f8a" }}>|</span></div>
      </div>}
      {brk && brk.e > 0 && <div style={{ position: "absolute", left: 330 + brk.x, top: 470 + (1 - brk.e) * -300, width: 300, height: 150, transform: `rotate(-9deg) scale(${0.6 + 0.4 * brk.e})`, zIndex: 5 }}>
        <div style={{ position: "absolute", inset: 0, background: "#ff9ec2", borderRadius: 26, border: "8px solid #fffdf6", boxShadow: "0 14px 0 rgba(22,35,63,.30)" }} />
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: 150, background: "#fffdf6", borderRadius: "26px 0 0 26px", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: LILITA, fontSize: 58, color: "#59616f" }}>NILO</div>
      </div>}
      {d.semInterrogacao ? null : t >= m.interrogacao - 0.1 && !fimCard && <div style={{ position: "absolute", top: 390, width: "100%", textAlign: "center", fontFamily: LILITA, fontSize: 118, lineHeight: 1.02, color: NAVY, ...adesivo(20, 10), transform: `rotate(-2deg) scale(${volta((t - m.interrogacao + 0.1) / 0.3)})` }}>AMANHÃ SOME<br />OUTRA COISA</div>}
      {fimCard && d.opcoes && <Opcoes t={t} d={d} em={m.comenta} />}
      {fimCard && !d.opcoes && !d.cartaoVoto && <div style={{ position: "absolute", top: 360, left: 60, right: 60, display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ textAlign: "center", fontFamily: LILITA, fontSize: 124, lineHeight: 1, color: NAVY, ...adesivo(20, 10), transform: `rotate(-2deg) scale(${volta((t - m.comenta) / 0.28)})` }}>{(d.fimTitulo ?? ["O QUE SOME", "AMANHÃ?"])[0]}<br /><span style={{ color: AZUL }}>{(d.fimTitulo ?? ["O QUE SOME", "AMANHÃ?"])[1]}</span></div>
        <div style={{ height: 8 }} />
        {((d.exemplos ?? ["o boleto", "as chaves", "o despertador"]) as string[]).map((x, i) => <Comentario key={x} txt={x} t={t} em={m.comenta + 0.55 + i * (d.motor === "livro" ? 1.3 : 0.45)} r={[-2, 1.5, -1][i % 3]} />)}
        <div style={{ alignSelf: "center", fontFamily: LILITA, fontSize: 30, color: "#fff", background: "rgba(22,35,63,.82)", padding: "7px 18px 5px", borderRadius: 10, opacity: lim((t - m.comenta - 1.6) * 4) }}>COMENTÁRIOS DE EXEMPLO · FICÇÃO CRIADA COM IA</div>
      </div>}
      {fimCard && !d.cartaoVoto && t > ate - 0.1 && <div style={{ position: "absolute", top: d.opcoes ? 1205 : 1085, width: "100%", display: "flex", flexDirection: "column", alignItems: "center", fontFamily: LILITA, fontSize: d.opcoes ? 84 : 96, color: NAVY, transform: `scale(${volta((t - ate + 0.1) / 0.25)})` }}>
        <div style={{ ...adesivo(18, 8) }}>{d.opcoes ? "COMENTE O NÚMERO" : "COMENTA AQUI"}</div>
        <svg width={d.opcoes ? 120 : 170} height={d.opcoes ? 120 : 170} viewBox="0 0 100 100" style={{ marginTop: 4, transform: `translateY(${Math.sin(t * 7) * 16}px)`, filter: "drop-shadow(0 7px 0 rgba(22,35,63,.4))" }}><path d="M36 8 H64 V50 H86 L50 94 L14 50 H36 Z" fill={AZUL} stroke="#fff" strokeWidth={7} strokeLinejoin="round" /></svg>
      </div>}
      <Legenda l={l} t={t} onda={m.onda} escondida={t < c[1].inicio || t > ate - 0.1} corAntes={corDia} papel={d.motor === "livro"} cartao={!!d.cartaoVoto && t >= m.comenta} />
      <Audio src={staticFile(`${l.id}.wav`)} />
    </AbsoluteFill>
  );
};
