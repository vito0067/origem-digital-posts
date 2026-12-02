// A cena 3D do Avesso (fase nova) dentro da linha de produção: DiaDados usa isto no lugar do livro quando o episódio tem `cena.avesso`.
// Os tempos vêm do episódio (`cena.avesso`, em segundos). `div` = 1 desenha a tela dividida (em cima o mundo de cima, embaixo o avesso).
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { continueRender, delayRender } from "remotion";
import { loadFont as caveat } from "@remotion/google-fonts/Caveat";
import * as THREE from "three";
import { montarAvesso } from "./avesso";
import { definirAvesso } from "./tempos";

const fC = caveat("normal", { weights: ["700"], subsets: ["latin"] });
let W: any = null;
function mundo() {
  if (!W) {
    const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setSize(1080, 1920, false);
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.outputColorSpace = THREE.SRGBColorSpace; r.toneMappingExposure = 1.0;
    r.domElement.style.width = "100%"; r.domElement.style.height = "100%";
    W = { r, ...montarAvesso(fC.fontFamily) };
  }
  return W;
}
export const AvessoCena3D: React.FC<{ t: number; k: number; cfg: any; div: number; fio?: number }> = ({ t, k, cfg, div, fio }) => {
  definirAvesso(cfg); // antes de montar: as lanternas e as folhas guardam os tempos na montagem
  const ref = useRef<HTMLDivElement>(null), [pronto, setPronto] = useState(false);
  useEffect(() => { const h = delayRender("fonte do avesso"); fC.waitUntilDone().catch(() => 0).then(() => { setPronto(true); continueRender(h); }); }, []);
  useLayoutEffect(() => {
    if (!pronto) return; const h = delayRender("avesso " + k);
    try { const w = mundo(); if (ref.current && w.r.domElement.parentElement !== ref.current) ref.current.appendChild(w.r.domElement); if (fio != null) w.renderizarFio(w.r, t, fio); else w.renderizar(w.r, t, div); }
    finally { continueRender(h); }
  }, [k, pronto]);
  return <div ref={ref} style={{ position: "absolute", inset: 0, filter: "saturate(1.14) contrast(1.05)" }} />;
};
