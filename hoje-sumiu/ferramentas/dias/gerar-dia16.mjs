// Gera hoje-sumiu/episodios/dia16.json e a voz unida (public/hoje-sumiu-dia16.mp3).
// FASE NOVA ("O Avesso", aprovada pelo Vito em 18/11/2026), episódio 1: "Hoje sumiu o Seu Nilo" (ele acha o sol: volta ou fica?).
// Roteiro: temporada2-estudo/TEMPORADA-2-historia.md, seção 6. Medido com a voz: 16 falas davam ~75 s, então saíram as falas
// 5 ("Vocês pediram...") e 10 ("Lá em cima, ninguém notou..."), como o roteiro previa, e a pausa entre falas é de 0,5 s.
// A cena 3D é a do avesso (src/avesso), ligada por `cena.avesso`; os tempos dela vêm daqui, com marcas "@fala:palavra".
// Ritmo da temporada: um episódio dia sim, dia não. Por isso a última fala diz "No próximo episódio", e não "Amanhã".
import { writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const RAIZ = "C:/Users/User/Documents/Origem Digital/4-midia/posts-automaticos/hoje-sumiu/";
const BIN = "C:/Users/User/Documents/hoje-sumiu/node_modules/@remotion/compositor-win32-x64-msvc/";
const FF = BIN + "ffmpeg.exe", FP = BIN + "ffprobe.exe";
const VOZ = process.env.VOZ ?? "C:/Users/User/AppData/Local/Temp/claude/bc88afa6adac9a0f/bf3c00df-bf9e-4837-b039-126c1536f033/scratchpad/voz16/";
const GAP = 0.5;

// [arquivo do clipe, fala, legenda]. O clipe 08 (guia) é o mesmo dos Dias 13 a 15.
const F = [
  ["00", "Hoje sumiu o Seu Nilo.", "Hoje sumiu o *Seu Nilo.*"],
  ["01", "Ontem ele pegou a borracha. Quis apagar uma linha do caderno.", "Ontem ele pegou a *borracha.* Quis apagar uma linha do *caderno.*"],
  ["02", "Apagou com tanta força que a página rasgou.", "Apagou com tanta *força* que a página *rasgou.*"],
  ["03", "E ele caiu. Para o outro lado da página.", "E ele *caiu.* Para o outro *lado* da página."],
  ["05", "Aqui é o avesso. É para cá que vem tudo o que some.", "Aqui é o *avesso.* É para cá que vem *tudo* o que some."],
  ["06", "A cor azul. O vermelho. As nuvens. O uaifai.", "A cor *azul.* O *vermelho.* As *nuvens.* O *Wi-Fi.*"],
  ["07", "As placas. As casas. Os tênis. Até os boletos, em fila.", "As *placas.* As *casas.* Os *tênis.* Até os *boletos,* em fila."],
  ["08", "Feito sem câmera. Comente GUIA.", "*Feito* sem *câmera.* Comente *GUIA.*"],
  ["10", "Agora só uma pessoa lembra. Você.", "Agora só uma pessoa *lembra.* *Você.*"],
  ["11", "E ele achou a primeira coisa. O sol. Iluminando o avesso inteiro.", "E ele achou a *primeira* coisa. O *sol.* Iluminando o avesso *inteiro.*"],
  ["12", "Mas ele só consegue carregar uma coisa por vez.", "Mas ele só consegue carregar *uma* coisa por *vez.*"],
  ["13", "Se o sol voltar, o mundo acorda. E o avesso fica no escuro, com ele dentro.", "Se o sol *voltar,* o mundo *acorda.* E o avesso fica no *escuro,* com ele dentro."],
  ["14", "Se o sol ficar, ele enxerga o caminho. E lá em cima continua noite.", "Se o sol *ficar,* ele *enxerga* o caminho. E lá em cima continua *noite.*"],
  ["15", "O sol volta ou fica? Comenta aqui embaixo. No próximo episódio, ele faz o que vocês mandarem.", "O sol *volta* ou *fica?* Comenta aqui *embaixo.* No próximo episódio, ele faz o que vocês *mandarem.*"],
];
const FALAS = F.map((x) => x[1]), LEG = F.map((x) => x[2]);
LEG.forEach((l, i) => { const a = l.split(/\s+/).length, b = FALAS[i].split(/\s+/).length; if (a !== b) throw new Error(`fala ${i}: legenda ${a} palavras, fala ${b}`); });

// 1. voz unida com pausas de 0,5 s; os cortes vêm da duração de cada clipe
const clipes = F.map((x) => VOZ + x[0] + ".mp3");
const DUR = clipes.map((f) => Number(execFileSync(FP, ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString().trim()));
const sil = VOZ + "sil.wav";
execFileSync(FF, ["-y", "-loglevel", "error", "-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo", "-t", String(GAP), sil]);
const args = ["-y", "-loglevel", "error"], ordem = [];
clipes.forEach((f, i) => { ordem.push(f); if (i < clipes.length - 1) ordem.push(sil); });
ordem.forEach((f) => args.push("-i", f));
const filtro = ordem.map((_, i) => `[${i}:a]aformat=sample_rates=44100:channel_layouts=stereo[a${i}]`).join(";") + ";" + ordem.map((_, i) => `[a${i}]`).join("") + `concat=n=${ordem.length}:v=0:a=1[out]`;
args.push("-filter_complex", filtro, "-map", "[out]", "-c:a", "libmp3lame", "-q:a", "2", RAIZ + "public/hoje-sumiu-dia16.mp3");
execFileSync(FF, args);
let ini = 0;
const cortes = DUR.map((d) => { const c = [Math.round(ini * 100) / 100, Math.round((ini + d + 0.05) * 100) / 100]; ini += d + GAP; return c; });

// ---------- cena ----------
const VIRA = 1.25; // o Seu Nilo vira do avesso (cinza) logo depois de a voz dizer o nome
const cena = {
  motor: "livro",            // só para a legenda em tira de papel; a câmera e a cena são as do avesso
  cor: "#e8a23a",
  titulo: "o seu nilo",
  onda: VIRA,
  lufs: -14,
  avesso: {
    vira: VIRA,
    rasga: "@2:rasgou-0.3",
    cai: "@3:caiu-0.12",
    levanta: "@4:avesso",
    desce: "@10:inicio-0.1",
    chegou: "@10:inicio+2.3",
    cartao: "@13:inicio",
    passaEm: -1, passaAte: -1,
    lanternas: { azul: "@5:azul", vermelho: "@5:vermelho", nuvem: "@5:nuvens", wifi: "@5:fim-0.75", /* "Wi-Fi" tem hífen e não passa no leitor de marcas */ placa: "@6:placas", casa: "@6:casas", tenis: "@6:tênis", boletos: "@6:boletos", sol: "@9:sol" },
    divisoes: [
      { em: "@11:inicio-0.1", ate: "@12:inicio-0.1", cima: "dia", baixo: "apaga", rotuloCima: "O MUNDO ACORDA", rotuloBaixo: "O AVESSO APAGA" },
      { em: "@12:inicio-0.1", ate: "@13:inicio-0.05", cima: "noite", baixo: "acende", rotuloCima: "CONTINUA NOITE", rotuloBaixo: "ELE ENXERGA" },
    ],
  },
  lembranca: { em: "@1:voz-0.05", ate: "@1:fim", rotulo: "ONTEM, NO DIA 15", linhas: ["Dia 13: o sol", "Dia 14: as nuvens", "Dia 15: os tênis"] },
  cabecalho: { antes: "15 COISAS SUMIRAM · SÓ 1 PESSOA LEMBRA", depois: "16 COISAS SUMIRAM · SÓ VOCÊ LEMBRA", destaque: "SÓ VOCÊ LEMBRA", pulsos: ["@8:Você", "@8:lembra"] },
  cartaoVoto: { achou: "ELE ACHOU O SOL" },
  sumiram: ["Dia 1: a cor vermelha", "Dia 2: o frio", "Dia 3: o boleto", "Dia 4: a energia", "Dia 5: as placas", "Dia 6: o Wi-Fi", "Dia 7: os veículos", "Dia 8: o sono", "Dia 9: os apartamentos", "Dia 10: o chuveiro", "Dia 11: os espelhos", "Dia 12: a cor azul", "Dia 13: o sol", "Dia 14: as nuvens", "Dia 15: os tênis"],
  trilha: { nome: "misterio", constroi: ["@4:voz", "@6:voz", "@9:voz", "@11:voz"], climax: "@9:sol-0.15" },
  impactos: [{ em: "@3:caiu", silencio: 0.5, volta: 0.4 }, { em: "@9:sol", silencio: 0.5, volta: 0.5 }],
  divulgacao: { em: "@7:voz-0.05", ate: "@7:fim-0.05", titulo: "SEM CÂMERA", sub: "COMENTE GUIA", chamada: "LINK NA BIO" },
  selos: [
    { txt: "O AVESSO", em: "@4:avesso-0.1", ate: "@5:inicio", cor: "#fffdf6", fundo: "#4a4e5a", borda: "#fffdf6", r: -2 },
    { txt: "SÓ UMA POR VEZ", em: "@10:uma-0.1", ate: "@11:inicio-0.15", cor: "#16233f", fundo: "#ffd23f", r: 2, tam: 86 },
  ],
  sons: [],
  transicoes: [],
};

const ep = { id: "hoje-sumiu-dia16", dia: 16, coisa: "o Seu Nilo", velocidade: 1, falas: FALAS.map((fala, i) => ({ fala, legenda: LEG[i] })), cortes, cena };
writeFileSync(RAIZ + "episodios/dia16.json", JSON.stringify(ep, null, 1));
console.log("ok: episodios/dia16.json e public/hoje-sumiu-dia16.mp3, voz unida", Math.round(ini * 100) / 100, "s");
