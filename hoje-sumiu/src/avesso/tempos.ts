// Tempos do Avesso (fase nova) em produção: a cena 3D lê daqui. Diferente do estudo (tempos fixos de 21,5 s),
// aqui os tempos vêm do episódio (`cena.avesso`, já resolvidos em segundos por ferramentas/preparar-dia.mjs).
// `definirAvesso(cfg)` precisa rodar ANTES de montar a cena (as lanternas guardam o tempo em que acendem).
export const FPS = 30;
export const G = 6.5;            // gravidade do mundo de papel (unidades/s²)
export const Y_PAGINA = 16;      // onde o Seu Nilo está em pé (lado de cima da página)
export const Y_PILHA = 6.2;      // topo da pilha de folhas onde ele cai
export const X_COL = 0.7;        // coluna da queda

export const T: Record<string, number> = {
  rasga: 0.55,                   // primeiro estalo da página
  vira: 0.95,                    // o Seu Nilo vira do avesso (fica cinza)
  cai: 1.45,                     // a página abre e ele cai
  pousa: 1.45 + Math.sqrt((2 * (Y_PAGINA - Y_PILHA)) / G),
  levanta: 3.95,
  desce: 12.9,                   // ele desce a pilha em 3 pulos
  chegou: 15.4,
  cartao: 16.6,
  passaEm: -1,                   // janela do corte para o mundo de cima: gente passando sem olhar
  passaAte: -1,
};

// As coisas que sumiram, na ordem do estudo. `nota` = nota MIDI do sininho quando acende; `em` vem do episódio.
export const LANTERNAS: { id: string; em: number; dia: number; nota: number }[] = [
  { id: "azul", em: 5.3, dia: 12, nota: 76 },
  { id: "vermelho", em: 6.1, dia: 1, nota: 79 },
  { id: "sol", em: 6.9, dia: 13, nota: 72 },
  { id: "nuvem", em: 7.95, dia: 14, nota: 81 },
  { id: "wifi", em: 8.7, dia: 6, nota: 84 },
  { id: "placa", em: 9.45, dia: 5, nota: 83 },
  { id: "casa", em: 10.2, dia: 9, nota: 79 },
  { id: "tenis", em: 10.95, dia: 15, nota: 86 },
  { id: "boletos", em: 11.85, dia: 3, nota: 88 },
];
export const luzEm = (id: string) => LANTERNAS.find((l) => l.id === id)!.em;

/** cfg = `cena.avesso` do episódio: { rasga, vira, cai, levanta, desce, chegou, cartao, passaEm, passaAte, lanternas: { id: tempo } } */
export function definirAvesso(cfg: any) {
  for (const k of ["rasga", "vira", "cai", "levanta", "desce", "chegou", "cartao", "passaEm", "passaAte"]) if (typeof cfg?.[k] === "number") T[k] = cfg[k];
  T.pousa = T.cai + Math.sqrt((2 * (Y_PAGINA - Y_PILHA)) / G);
  for (const l of LANTERNAS) { const em = cfg?.lanternas?.[l.id]; if (typeof em === "number") l.em = em; }
}
