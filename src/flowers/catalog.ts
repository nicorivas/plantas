/* Genomas de flor del motor: las cuatro de prueba (amapola, campanula, margarita, dedalera), las
 * del prado de siempre y las de lo que ya florecía (cerezo, orquídea, espatifilo). Las especies de
 * jardín y silvestres de las pistas siguientes agregan las suyas en sus archivos.
 *
 * Cuentas, formas y colores, de referencias/flores-especies.md (con su fuente); el arquetipo de
 * cada una, de su §5: pétalos libres, tubo o campana, capítulo, racimo, espata.
 */

import { mix } from "../core/color";
import { LATTE, MOCHA, PARTS, pair } from "./colors";
import type { FlowerSpec, Whorl } from "./spec";
import { pistil, sepals, stamens } from "./spec";

/** El rojo de la amapola: mocha `mix(peach, red, 0,45)`, latte `mix(peach, red, 0,65)` (flores-especies.md §2). */
export const POPPY_RED = pair(mix(MOCHA.peach, MOCHA.red, 0.45), mix(LATTE.peach, LATTE.red, 0.65));

/**
 * Amapola (Papaver rhoeas): 2 sépalos híspidos que caen al abrir; 4 pétalos de papel más anchos
 * que largos, en dos pares cruzados, arrugados, con la mancha basal casi negra; muchos estambres
 * de antera oscura alrededor de la cápsula con su disco de rayos. El botón cuelga del gancho del
 * pedúnculo y se endereza al abrir; la flor dura un día y suelta los pétalos.
 */
export const POPPY: FlowerSpec = {
  name: "amapola", face: "up", budNod: 2.5, open: 0.1, last: 0.45, wilt: 0.12, fate: "drop",
  whorls: [
    // el botón son los dos sépalos, verdes y peludos, que envuelven los pétalos arrugados
    sepals(2, { length: 0.62, radius: 0.05, angle: [0.16, 0.6, 0.3], budLength: 1, fate: "open", color: PARTS.bud,
      petal: { aspect: 0.8, widest: 0.42, claw: 0.75, tip: 0.35, cup: 1.4, curl: -0.35, thickness: 0.03, translucency: 0.3 } }),
    {
      organ: "petal", count: 2, length: 1, radius: 0.08, height: 0.02, angle: [0.08, 0.95, 0.5], turn: Math.PI / 2, budLength: 0.4,
      color: POPPY_RED,
      petal: {
        aspect: 1.3, widest: 0.62, claw: 0.3, tip: 0, cup: 0.8, curl: 0.45, reflex: 0.2, wave: 0.07, waves: 4,
        thickness: 0.011, finish: "paper", translucency: 0.82, pigment: 0.5,
        pattern: { eye: PARTS.eye, eyeTo: 0.2, veins: 9, veinDark: 0.12 },
      },
    },
    {
      organ: "petal", count: 2, length: 0.9, radius: 0.07, height: 0.03, angle: [0.06, 0.82, 0.5], turn: Math.PI / 2, budLength: 0.4,
      color: POPPY_RED,
      petal: {
        aspect: 1.2, widest: 0.6, claw: 0.3, tip: 0, cup: 0.9, curl: 0.4, reflex: 0.15, wave: 0.07, waves: 4,
        thickness: 0.011, finish: "paper", translucency: 0.82, pigment: 0.5,
        pattern: { eye: PARTS.eye, eyeTo: 0.22, veins: 9, veinDark: 0.12 },
      },
    },
    stamens(28, { color: pair("#3a3346", "#4c4f69"), anther: PARTS.anther, length: 0.22, radius: 0.1, angle: [0.2, 0.75, 0.4], fate: "drop" }),
    // la cápsula: un tonel verde con el disco de rayos encima
    { organ: "pistil", count: 1, color: pair("#8aa385", "#6f9a4a"), length: 0.24, radius: 0.09, height: 0, angle: [0, 0.05], fuse: 1, budLength: 1,
      petal: { aspect: 1, claw: 1, widest: 0.5, tip: 0, cup: 0, curl: -0.6, thickness: 0.05, translucency: 0.2 } },
    { organ: "disc", count: 1, color: pair("#3c3343", "#4f4566"), length: 0.13, radius: 0, height: 0.21, angle: [1.45, 1.55], fuse: 1, budLength: 1,
      petal: { aspect: 1, claw: 1, widest: 0.5, tip: 0, cup: 0, curl: 0.4, thickness: 0.03, translucency: 0.1, pattern: { veins: 8, veinDark: -0.5 } } },
  ],
};

/**
 * Campanula (C. rotundifolia): campanas de 5 lóbulos cortos y anchos, colgantes, con el cáliz de
 * lóbulos lineales y el estilo blanco que asoma con sus 3 estigmas. Azul profundo.
 */
export const BELLFLOWER: FlowerSpec = {
  name: "campanula", face: "down", droop: 0.85, open: 0.12, last: 0.55, wilt: 0.15, fate: "wither",
  whorls: [
    sepals(5, { length: 0.32, radius: 0.08, angle: [0.25, 0.75, 0.3], petal: { aspect: 0.12, widest: 0.3, claw: 0.8, tip: 1, cup: 0, curl: 0.3, thickness: 0.03, translucency: 0.3 } }),
    {
      organ: "petal", count: 5, length: 1, radius: 0.15, height: 0.02, angle: [0.03, 0.24, 0.25], fuse: 0.72, budCurl: 0.9, budLength: 0.6,
      color: pair("#988ed0", "#546cd2"),
      petal: { aspect: 0.62, widest: 0.42, claw: 1, tip: 0.55, cup: 0.15, curl: 0.4, reflex: 0.5, thickness: 0.014, finish: "powder", translucency: 0.7, pigment: 0.5,
        pattern: { veins: 3, veinDark: 0.12 } },
    },
    pistil({ length: 0.82, radius: 0, color: pair("#d9d4ea", "#e6e4f0"), petal: { aspect: 0.07, widest: 0.5, claw: 1, tip: 0, cup: 0, curl: 0, reflex: 0, thickness: 0.03, translucency: 0.2, pattern: { tip: pair("#e8e4f3", "#f2f0f7"), tipFrom: 0.8 } } }),
  ],
};

/**
 * Margarita (Leucanthemum vulgare): un capítulo. Brácteas con borde pardo abajo; ~21 lígulas
 * blancas de punta con tres dientes, en filotaxis áurea alrededor del disco; el disco de flores
 * amarillas que abren de afuera hacia adentro. Las lígulas pasan de casi verticales a horizontales
 * al abrir y caen al marchitarse.
 */
export const DAISY: FlowerSpec = {
  name: "margarita", face: "stalk", open: 0.12, last: 0.6, wilt: 0.2, fate: "wither",
  whorls: [
    { organ: "bract", count: 13, color: PARTS.bract, length: 0.3, radius: 0.28, height: -0.06, angle: [0.4, 1.9, 0.1], spiral: true, budLength: 1,
      petal: { aspect: 0.45, widest: 0.5, claw: 0.7, tip: 0.5, cup: 0.3, curl: 0.2, thickness: 0.03, translucency: 0.3, pattern: { edge: pair("#7d6b5c", "#8c6b4f"), edgeWidth: 0.18 } } },
    {
      organ: "ligule", count: 21, spiral: true, length: 1, radius: 0.36, height: 0.02, angle: [0.05, 1.48, 0.7], jitter: 0.07, budLength: 0.22,
      color: PARTS.white,
      petal: { aspect: 0.27, widest: 0.62, claw: 0.55, tip: 0.2, teeth: 3, toothDepth: 0.05, cup: 0.25, curl: 0.12, reflex: 0.18, thickness: 0.012,
        finish: "satin", translucency: 0.75, pigment: 0.5, pattern: { veins: 4, veinDark: 0.06 } },
    },
    { organ: "disc", count: 1, color: PARTS.discYellow, back: PARTS.discBud, length: 0.42, radius: 0, height: 0.1, angle: [1.45, 1.5], fuse: 1, budLength: 1,
      petal: { aspect: 1, claw: 1, widest: 0.5, tip: 0, cup: 0, curl: 0.75, thickness: 0.05, translucency: 0.15, finish: "powder" } },
  ],
};

/**
 * Dedalera (Digitalis purpurea): tubos colgantes, una campana inflada sobre una base angosta, con
 * lóbulos cortos y redondos (el de abajo más largo) y, por dentro, manchas púrpura oscuro con un
 * halo blanco. Abren de abajo hacia arriba en un racimo que mira hacia un lado.
 */
export const FOXGLOVE: FlowerSpec = {
  name: "dedalera", face: "down", droop: 0.6, open: 0.1, last: 0.4, wilt: 0.12, fate: "drop",
  whorls: [
    sepals(5, { length: 0.22, radius: 0.08, angle: [0.3, 0.6, 0.2], petal: { aspect: 0.3, widest: 0.4, claw: 0.7, tip: 0.8, cup: 0.3, curl: 0.1, thickness: 0.03, translucency: 0.3 } }),
    {
      organ: "petal", count: 5, length: 1, radius: 0.11, height: 0.02, angle: [0.04, 0.17, 0.2], fuse: 0.84, budCurl: 0.35, budLength: 0.55,
      color: pair("#bd7ca6", "#b75c99"),
      // por pieza desde la de arriba: el labio de abajo (las piezas 2 y 3) más largo y más abierto
      zygo: { length: [0.94, 0.98, 1.06, 1.06, 0.98], angle: [-0.08, 0, 0.12, 0.12, 0] },
      petal: {
        aspect: 0.7, widest: 0.4, claw: 1, tip: 0, cup: 0.1, curl: 0.28, reflex: 0.45, thickness: 0.015, finish: "plain", translucency: 0.65, pigment: 0.42,
        pattern: { spots: pair("#5e3f53", "#733c65"), spotCount: 18, spotFrom: 0.35, spotTo: 0.82, spotHalo: PARTS.white, veins: 4, veinDark: 0.08 },
      },
    },
  ],
};

/* ─── lo que ya florecía ────────────────────────────────────────────────────── */

/** Cerezo (Prunus serrulata): 5 pétalos escotados y algo ondulados, blanco rosado, sépalos magenta. */
export const CHERRY: FlowerSpec = {
  name: "cerezo", face: "stalk", open: 0.1, last: 0.6, wilt: 0.15, fate: "drop",
  whorls: [
    sepals(5, { length: 0.35, color: pair("#a8728f", "#9b5a7a"), angle: [0.25, 1.4, 0.3] }),
    { organ: "petal", count: 5, length: 1, radius: 0.12, angle: [0.15, 1.15, 0.5], color: pair("#f1dbe0", "#e3bfd0"),
      petal: { aspect: 0.82, widest: 0.6, claw: 0.25, tip: 0, notch: 0.12, cup: 0.45, curl: 0.25, wave: 0.03, thickness: 0.012, finish: "satin", translucency: 0.8, pigment: 0.75,
        pattern: { claw: pair("#f5c2e7", "#ea9cc8"), clawTo: 0.35, veins: 7, veinDark: 0.06 } } },
    stamens(24, { length: 0.4, radius: 0.08, angle: [0.15, 0.55, 0.3], anther: PARTS.pollen }),
  ],
};

/**
 * Orquídea (Phalaenopsis): zigomorfa. Tres sépalos (el de arriba y dos abajo), dos pétalos anchos
 * a los costados y el labelo, chico y de otro color, abajo al centro. Plana, de frente a quien mira.
 */
export function orchidFlower(color: string | { mocha: string; latte: string }, lip: string | { mocha: string; latte: string }): FlowerSpec {
  return {
    name: "orquídea", face: "viewer", open: 0.1, last: 2, wilt: 0.2, fate: "wither",
    whorls: [
      { organ: "sepal", count: 3, color, length: 0.85, radius: 0.04, angle: [0.2, 1.42, 0.4], turn: 0, zygo: { length: [1, 0.95, 0.95] },
        petal: { aspect: 0.48, widest: 0.55, claw: 0.3, tip: 0.35, cup: 0.25, curl: 0.12, thickness: 0.02, finish: "wax", translucency: 0.45, pigment: 0.6 } },
      { organ: "petal", count: 2, color, length: 0.9, radius: 0.04, angle: [0.2, 1.45, 0.4], turn: Math.PI / 3 + Math.PI / 6,
        petal: { aspect: 1.05, widest: 0.6, claw: 0.2, tip: 0, cup: 0.2, curl: 0.15, thickness: 0.02, finish: "wax", translucency: 0.5, pigment: 0.6, pattern: { veins: 9, veinDark: 0.06 } } },
      { organ: "petal", count: 1, color: lip, length: 0.5, radius: 0.04, height: 0.04, angle: [0.2, 1.1, 0.3], turn: Math.PI - Math.PI / 2 - Math.PI / 6,
        petal: { aspect: 0.7, widest: 0.7, claw: 0.4, tip: 0.3, cup: 1.2, curl: 0.3, thickness: 0.03, finish: "wax", translucency: 0.3, pigment: 0.6, pattern: { claw: PARTS.pollen, clawTo: 0.3 } } },
    ],
  };
}

/** Espatifilo: la espata blanca (una pieza ancha y en punta que envuelve al principio) y el espádice crema. */
export function spatheFlower(spathe: string | { mocha: string; latte: string }, spadix: string | { mocha: string; latte: string }): FlowerSpec {
  return {
    name: "espata", face: "out", open: 0.12, last: 3, wilt: 0.3, fate: "never",
    whorls: [
      // la espata detrás del espádice: hacia lo dorsal, que en una flor que mira arriba es la pared
      { organ: "spathe", count: 1, color: spathe, length: 1, radius: 0.04, height: -0.05, angle: [0.05, 0.5, 0.2], turn: 0, budLength: 0.7, budCurl: 0.5,
        petal: { aspect: 0.58, widest: 0.4, claw: 0.25, tip: 0.85, cup: 0.6, curl: -0.2, reflex: 0.25, thickness: 0.02, finish: "wax", translucency: 0.45, pigment: 0.5, pattern: { veins: 7, veinDark: 0.05 } } },
      { organ: "spadix", count: 1, color: spadix, length: 0.42, radius: 0.07, height: 0, angle: [0.05, 0.12], fuse: 1, budLength: 0.8,
        petal: { aspect: 1, claw: 1, widest: 0.5, tip: 0, cup: 0, curl: 0, reflex: -1.6, thickness: 0.04, finish: "powder", translucency: 0.15 } },
    ],
  };
}

/** Flores del prado de siempre: cinco formas distintas que se reparten en un borde (`flowers()`). */
export function meadowFlowers(colors: readonly (string | { mocha: string; latte: string })[], pollen: string | { mocha: string; latte: string }): FlowerSpec[] {
  const petal = (o: Partial<Whorl["petal"]>) => ({ aspect: 0.62, widest: 0.6, claw: 0.25, tip: 0.1, cup: 0.4, curl: 0.25, thickness: 0.013, translucency: 0.7, pigment: 0.7, ...o });
  const center = (r: number): Whorl => ({ organ: "disc", count: 1, color: pollen, length: r, radius: 0, height: 0.05, angle: [1.45, 1.5], fuse: 1, budLength: 1,
    petal: { aspect: 1, claw: 1, widest: 0.5, tip: 0, cup: 0, curl: 0.4, thickness: 0.04, translucency: 0.15, finish: "powder" } });
  const c = (k: number) => colors[k % colors.length];
  return [
    // cinco pétalos redondos (el botón de oro, la jara), brillo de espejo
    { name: "prado-cinco", face: "stalk", fate: "drop", whorls: [sepals(5, { length: 0.35 }), { organ: "petal", count: 5, color: c(4), length: 1, radius: 0.1, angle: [0.15, 1.0, 0.5], petal: petal({ aspect: 0.85, widest: 0.62, finish: "gloss", cup: 0.6 }) }, stamens(14, { length: 0.3 }), center(0.22)] },
    // estrella de seis tépalos (azulillo)
    { name: "prado-estrella", face: "stalk", fate: "wither", whorls: [{ organ: "tepal", count: 6, color: c(1), length: 1, radius: 0.08, angle: [0.12, 1.25, 0.5], petal: petal({ aspect: 0.4, widest: 0.5, tip: 0.7, cup: 0.25, curl: 0.15, finish: "powder" }) }, stamens(6, { length: 0.4, anther: PARTS.pollen }), center(0.14)] },
    // copa de cinco pétalos escotados (geranio silvestre)
    { name: "prado-copa", face: "stalk", fate: "drop", whorls: [sepals(5, { length: 0.4 }), { organ: "petal", count: 5, color: c(0), length: 1, radius: 0.1, angle: [0.12, 0.85, 0.5], petal: petal({ aspect: 0.75, notch: 0.1, cup: 0.7, curl: 0.3, pattern: { veins: 5, veinDark: 0.2 } }) }, center(0.18)] },
    // una compuesta chica (manzanilla): lígulas y disco
    { name: "prado-compuesta", face: "stalk", fate: "wither", whorls: [{ organ: "ligule", count: 13, spiral: true, color: c(2), length: 1, radius: 0.32, angle: [0.15, 1.5, 0.7], petal: petal({ aspect: 0.3, widest: 0.6, teeth: 3, cup: 0.2, curl: 0.12, reflex: 0.2, finish: "satin" }) },
      { organ: "disc", count: 1, color: PARTS.discYellow, back: PARTS.discBud, length: 0.38, radius: 0, height: 0.08, angle: [1.45, 1.5], fuse: 1, budLength: 1, petal: { aspect: 1, claw: 1, widest: 0.5, tip: 0, cup: 0, curl: 0.7, thickness: 0.05, translucency: 0.15, finish: "powder" } }] },
    // una campanita (campanula, azulejo)
    { name: "prado-campana", face: "out", fate: "wither", whorls: [sepals(5, { length: 0.3, petal: { aspect: 0.15, widest: 0.3, claw: 0.8, tip: 1, cup: 0, curl: 0.3, thickness: 0.03, translucency: 0.3 } }),
      { organ: "petal", count: 5, color: c(3), length: 1, radius: 0.18, angle: [0.06, 0.38, 0.2], fuse: 0.6, petal: petal({ aspect: 0.6, widest: 0.42, claw: 1, tip: 0.5, curl: 0.5, reflex: 0.45, cup: 0.1, finish: "powder" }) }] },
  ];
}
