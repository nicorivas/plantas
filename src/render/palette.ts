/* Paletas. Catppuccin, apagada: los verdes y los rosados de Mocha mezclados con el
   fondo para que la planta acompañe al contenido en vez de competir con él. Latte es
   la versión para fondos claros, con la misma gramática. */

import { mix, shift } from "../core/color";
import type { Palette } from "../species/types";
import type { BarkColors } from "./bark";

export { mix };

const M = {
  base: "#1e1e2e", surface2: "#585b70", overlay0: "#6c7086", overlay1: "#7f849c", text: "#cdd6f4",
  green: "#a6e3a1", teal: "#94e2d5", yellow: "#f9e2af", peach: "#fab387", maroon: "#eba0ac",
  red: "#f38ba8", pink: "#f5c2e7", mauve: "#cba6f7", lavender: "#b4befe", rosewater: "#f5e0dc", flamingo: "#f2cdcd",
};

const L = {
  base: "#eff1f5", surface2: "#acb0be", overlay0: "#9ca0b0", subtext0: "#6c6f85", text: "#4c4f69",
  green: "#40a02b", teal: "#179299", yellow: "#df8e1d", peach: "#fe640b", maroon: "#e64553",
  red: "#d20f39", pink: "#ea76cb", mauve: "#8839ef", lavender: "#7287fd", rosewater: "#dc8a78", flamingo: "#dd7878",
};

/* — t6: maceteros nuevos —
   Tonos de las terminaciones nuevas, con los hex de referencias/especies-y-maceteros.md. Van
   como claves extra de `pots` (el tipo de `Palette` pide solo las seis de siempre): `pot.ts`
   las busca por nombre y, en una paleta que no las tenga, las deriva de las seis. */
const mochaPots = {
  clay: mix(mix(M.peach, M.maroon, 0.35), M.base, 0.3),
  ceramic: mix(M.rosewater, M.overlay1, 0.25),
  dark: mix(M.surface2, M.base, 0.25),
  stone: mix(M.overlay1, M.base, 0.25),
  wicker: mix(mix(M.yellow, M.peach, 0.4), M.base, 0.4),
  wood: mix(mix(M.peach, M.overlay0, 0.5), M.base, 0.3),
  // esmalte reactivo azul: el cuerpo, el chorro claro y el quiebre donde el esmalte es delgado
  reactive: "#59719e", reactiveRun: "#93ccef", reactiveBreak: "#8a6561",
  speckled: "#ccc0c6", speck: "#3f343b",
  concrete: "#55576c", concretePore: "#353748",
  // negro mate: no puede ser más oscuro que el fondo de mocha
  matteblack: "#38394c", matteEdge: "#4c4f63",
  terrazzo: "#999fb9", chipRed: "#ae7986", chipGreen: "#537679", chipBlack: "#181825", chipOchre: "#e8c49c", chipGray: M.overlay1,
  copper: "#b77a5f", copperDark: "#5f4a4c", verdigris: "#87c5b1", verdigrisLight: "#abdde1",
  painted: "#d8c9cc", paintStripe: "#6e8fc7", paintDot: "#e9a08c",
  dipped: "#90b8ad", dippedRim: "#e9d8c8", dippedClay: "#b58175",
  moss: "#7f9475", jute: "#a18872",
  glass: "#62657b", glassShine: "#878ca5",
  water: mix("#74c7ec", M.base, 0.35),
};

const lattePots = {
  clay: mix(mix(mix(L.peach, L.maroon, 0.3), L.subtext0, 0.35), L.base, 0.12),
  ceramic: "#f7f4ee",
  dark: mix(L.text, L.base, 0.2),
  stone: mix(L.overlay0, L.base, 0.15),
  wicker: mix(mix(L.yellow, L.peach, 0.35), L.subtext0, 0.5),
  wood: mix(mix(L.peach, L.subtext0, 0.55), L.base, 0.1),
  reactive: "#5070ae", reactiveRun: "#68bccb", reactiveBreak: "#b58674",
  speckled: "#ece6da", speck: "#67525b",
  concrete: "#b9bcc8", concretePore: "#787c90",
  matteblack: "#35374a", matteEdge: "#64677e",
  terrazzo: "#f5f7f9", chipRed: "#ea8a94", chipGreen: "#277e8b", chipBlack: "#4c4f69", chipOchre: "#e5b169", chipGray: L.overlay0,
  copper: "#b8653f", copperDark: "#7e5256", verdigris: "#58afb5", verdigrisLight: "#8ec6cc",
  painted: "#f7f4ee", paintStripe: mix("#1e66f5", L.base, 0.2), paintDot: "#d15c45",
  dipped: "#84c1a4", dippedRim: "#f4efe1", dippedClay: "#cb7359",
  moss: "#678838", jute: "#ab774e",
  glass: "#adb0be", glassShine: "#ffffff",
  water: mix("#209fb5", L.base, 0.3),
};

export const mocha: Palette = {
  name: "mocha",
  bark: mix(M.overlay0, M.peach, 0.12),
  stem: mix(M.green, M.base, 0.45),
  leaves: [mix(M.green, M.base, 0.28), mix(M.teal, M.base, 0.35), mix(M.green, M.yellow, 0.25), mix(M.green, M.base, 0.5)],
  needles: [mix(M.teal, M.base, 0.42), mix(M.green, M.base, 0.48), mix(mix(M.teal, M.green, 0.5), M.base, 0.35), mix(M.teal, M.base, 0.62)],
  grass: [mix(M.green, M.base, 0.35), mix(M.teal, M.base, 0.45), mix(M.green, M.yellow, 0.3), mix(M.green, M.base, 0.55)],
  autumn: [mix(M.peach, M.base, 0.15), mix(M.maroon, M.base, 0.2), mix(M.yellow, M.base, 0.18), mix(M.red, M.base, 0.3)],
  flowers: [M.pink, M.mauve, M.rosewater, M.lavender, mix(M.yellow, M.base, 0.1), M.flamingo],
  pollen: mix(M.yellow, M.peach, 0.3),
  ink: M.text,
  cream: mix(M.rosewater, M.yellow, 0.35),
  dry: mix(mix(M.peach, M.yellow, 0.3), M.base, 0.42),
  halo: mix(M.yellow, M.green, 0.25),
  purple: mix(M.maroon, M.mauve, 0.5),
  pots: mochaPots,
  soil: mix(M.base, "#000000", 0.35),
};

export const latte: Palette = {
  name: "latte",
  bark: mix(L.subtext0, L.peach, 0.15),
  stem: mix(L.green, L.base, 0.3),
  leaves: [mix(L.green, L.base, 0.2), mix(L.teal, L.base, 0.25), mix(L.green, L.yellow, 0.3), mix(L.green, L.base, 0.45)],
  needles: [mix(L.teal, L.text, 0.25), mix(L.green, L.text, 0.35), mix(L.teal, L.base, 0.25), mix(L.teal, L.text, 0.45)],
  grass: [mix(L.green, L.base, 0.25), mix(L.teal, L.base, 0.35), mix(L.green, L.yellow, 0.35), mix(L.green, L.base, 0.45)],
  autumn: [mix(L.peach, L.base, 0.38), mix(L.maroon, L.base, 0.42), mix(L.yellow, L.base, 0.3), mix(L.red, L.base, 0.5)],
  flowers: [L.pink, L.mauve, L.rosewater, L.lavender, L.yellow, L.flamingo],
  pollen: L.yellow,
  ink: L.text,
  cream: "#f2edd7",
  dry: mix(mix(L.peach, L.yellow, 0.35), L.subtext0, 0.4),
  halo: mix(L.yellow, L.green, 0.3),
  purple: mix(L.maroon, L.mauve, 0.45),
  pots: lattePots,
  soil: mix(L.text, "#000000", 0.2),
};

/** Un solo color para todo: la planta como dibujo a tinta. */
export function monochrome(ink: string, name = "ink"): Palette {
  return {
    name, bark: ink, stem: ink, leaves: [ink], needles: [ink], grass: [ink], autumn: [ink], flowers: [ink], pollen: ink, ink,
    cream: ink, dry: ink, halo: ink, purple: ink, pots: { clay: ink, ceramic: ink, dark: ink, stone: ink, wicker: ink, wood: ink }, soil: ink,
  };
}

/* — t1: cortezas —
   De referencias/arboles-y-tallos.md (§3): la receta de cada especie sobre Mocha y Latte.
   base es el tronco; dark, fisuras y lenticelas; light, crestas y placas; alt, el segundo
   color de los parches; top, el color hacia la copa. */
const barkM: Record<string, BarkColors> = {
  oak: { base: "#7d7886", dark: "#52505e", light: "#9392a5" },
  birch: { base: "#cebdbd", dark: "#2a2a3b", light: "#e0d3d0", foot: "#2a2a3b" },
  pine: { base: "#857579", dark: "#4f4550", light: "#a08a84", top: "#b8866c" },
  stonePine: { base: "#9f736b", dark: "#262637", light: "#b88a7c" },
  plane: { base: "#8b90a9", dark: "#5b5f74", light: "#eadec7", alt: "#769083" },
  eucalyptus: { base: "#aab1cc", dark: "#5d6178", light: "#bda1a5", alt: "#b8866c" },
  olive: { base: "#808a9f", dark: "#4e5568", light: "#9aa3b5" },
  beech: { base: "#8389a4", dark: "#646a83", light: "#9ba1ba" },
  ficus: { base: "#969db6", dark: "#6c7189", light: "#aab0c6" },
  araucaria: { base: "#585c70", dark: "#34364a", light: "#6e7287" },
  sequoia: { base: "#936a6a", dark: "#5a3f48", light: "#a8807a" },
  alerce: { base: "#907384", dark: "#5b4655", light: "#a68a98" },
  quillay: { base: "#5c6074", dark: "#393b4c", light: "#747890" },
  peumo: { base: "#81898b", dark: "#5c6163", light: "#96a09c" },
  cypress: { base: "#7a6f78", dark: "#4d4550", light: "#958a92" },
};
const barkL: Record<string, BarkColors> = {
  oak: { base: "#826d73", dark: "#5a5161", light: "#a49ba3" },
  birch: { base: "#cfd2db", dark: "#545770", light: "#e4e6ec", foot: "#545770" },
  pine: { base: "#7d676c", dark: "#574a52", light: "#9a8079", top: "#ae6a4e" },
  stonePine: { base: "#b16454", dark: "#5c5f77", light: "#c47a68" },
  plane: { base: "#9ca0b0", dark: "#6c6f85", light: "#e8c494", alt: "#86ac87" },
  eucalyptus: { base: "#b9bcc8", dark: "#7c7f93", light: "#c1767b", alt: "#bc6942" },
  olive: { base: "#687186", dark: "#474d60", light: "#8a92a6" },
  beech: { base: "#999eb5", dark: "#7a7f96", light: "#b4b8ca" },
  ficus: { base: "#a8acba", dark: "#80849a", light: "#bfc3cf" },
  araucaria: { base: "#62657d", dark: "#45475a", light: "#7a7d93" },
  sequoia: { base: "#ae615c", dark: "#7a3f3f", light: "#c27a70" },
  alerce: { base: "#965a6d", dark: "#6a3d4d", light: "#ad7486" },
  quillay: { base: "#6c6f85", dark: "#4c4f62", light: "#8a8da0" },
  peumo: { base: "#949b8d", dark: "#6f7569", light: "#a9b0a1" },
  cypress: { base: "#857077", dark: "#5e4f58", light: "#a3939a" },
};
Object.assign(mocha, { barks: barkM, shoot: "#698a6d", barkShade: "rgba(17,17,27,0.3)", barkShine: "rgba(205,214,244,0.09)" });
Object.assign(latte, { barks: barkL, shoot: "#4f8f4a", barkShade: "rgba(76,79,105,0.17)", barkShine: "rgba(255,255,255,0.24)" });

export const palettes = { mocha, latte } as const;

/* ─── t2: tonos de hoja por especie ─────────────────────────────────────────────

   Los verdes de `leaves` son los de una planta cualquiera. Una especie tiene los suyos: el
   verde casi negro de un anthurium de terciopelo, el glauco del eucalipto, el lima del
   pothos neón, la lámina rosada del caladio, y venas blancas, plata, rosadas o rojas. El
   genoma pide un tono por nombre y la paleta lo resuelve, para que mocha y latte sigan
   cada una su gramática. Las recetas salen de las fotos y patentes de
   `referencias/hojas-y-nervaduras.md`, con el contraste vena/lámina de cada especie. */

export type LeafTone =
  // láminas
  | "deep" | "dark" | "glossy" | "teal" | "medium" | "glaucous" | "lime" | "chartreuse"
  | "grayGreen" | "pinkBlade" | "burgundy" | "silver" | "silverGreen" | "orbifolia"
  // venas, rayas y bandas
  | "white" | "ivory" | "cream" | "pink" | "rose" | "red" | "crimson" | "veinDark" | "limeHalo" | "creamHalo"
  | "flame" | "blotch" | "edge" | "rosyEdge" | "green"
  // envés, brotes y vejez
  | "purple" | "bronze" | "redYoung" | "paleYoung" | "yellow";

const OVERLAY1_L = "#8c8fa1";

const mochaTones: Record<LeafTone, string> = {
  deep: mix(M.green, M.base, 0.72),
  dark: mix(M.green, M.base, 0.62),
  glossy: mix(mix(M.green, M.teal, 0.3), M.base, 0.55),
  teal: mix(M.teal, M.base, 0.72),
  medium: mix(M.green, M.base, 0.35),
  glaucous: mix(mix(M.teal, M.overlay1, 0.55), M.base, 0.25),
  // el pothos neón es la hoja más encendida de la casa: mezclar con amarillo y fondo daba un caqui
  lime: shift(M.green, -35, 0.2, -0.1),
  chartreuse: mix(mix(M.green, M.yellow, 0.45), M.base, 0.22),
  grayGreen: mix(mix(M.green, M.mauve, 0.45), M.base, 0.55),
  pinkBlade: mix(mix(M.pink, M.rosewater, 0.5), M.base, 0.12),
  burgundy: mix(mix(M.maroon, M.mauve, 0.5), M.base, 0.45),
  silver: mix(M.text, M.overlay1, 0.35),
  silverGreen: mix(M.text, M.green, 0.35),
  orbifolia: mix(mix(M.text, M.teal, 0.45), M.green, 0.3),
  white: mix(M.text, M.green, 0.15),
  ivory: mix(M.text, M.yellow, 0.25),
  cream: mix(M.rosewater, M.yellow, 0.35),
  pink: mix(M.pink, M.rosewater, 0.5),
  rose: mix(M.red, M.pink, 0.3),
  red: mix(M.red, M.maroon, 0.4),
  crimson: mix(mix(M.red, M.maroon, 0.5), M.base, 0.28),
  veinDark: mix(M.base, M.maroon, 0.15),
  limeHalo: mix(M.green, M.yellow, 0.35),
  creamHalo: mix(M.rosewater, M.green, 0.25),
  flame: mix(M.yellow, M.green, 0.4),
  blotch: mix(M.green, M.base, 0.75),
  edge: mix(M.green, M.base, 0.42),
  rosyEdge: mix(M.pink, M.base, 0.45),
  green: mix(M.green, M.base, 0.4),
  purple: mix(M.maroon, M.mauve, 0.5),
  bronze: mix(mix(M.peach, M.maroon, 0.45), M.base, 0.35),
  redYoung: mix(M.red, M.base, 0.3),
  paleYoung: mix(mix(M.green, M.yellow, 0.45), M.base, 0.25),
  yellow: mix(mix(M.yellow, M.green, 0.3), M.base, 0.2),
};

const latteTones: Record<LeafTone, string> = {
  deep: mix(L.green, L.text, 0.62),
  dark: mix(L.green, L.text, 0.5),
  glossy: mix(mix(L.green, L.teal, 0.3), L.text, 0.42),
  teal: mix(L.teal, L.text, 0.65),
  medium: mix(L.green, L.base, 0.15),
  glaucous: mix(mix(mix(L.teal, OVERLAY1_L, 0.7), L.green, 0.15), L.base, 0.1),
  lime: shift(L.green, -30, 0.15, 0.06),
  chartreuse: mix(L.green, L.yellow, 0.4),
  grayGreen: mix(mix(L.green, L.mauve, 0.45), L.text, 0.4),
  pinkBlade: mix(L.pink, L.base, 0.55),
  burgundy: mix(mix(L.maroon, L.mauve, 0.45), L.text, 0.35),
  silver: mix(L.base, OVERLAY1_L, 0.3),
  silverGreen: mix(L.base, L.green, 0.3),
  orbifolia: mix(mix(L.base, L.teal, 0.35), L.green, 0.15),
  white: mix(L.base, L.green, 0.1),
  ivory: mix(L.base, L.yellow, 0.2),
  cream: "#f2edd7",
  pink: mix(L.base, L.pink, 0.4),
  rose: mix(L.red, L.base, 0.38),
  red: mix(mix(L.red, L.maroon, 0.4), L.base, 0.3),
  crimson: mix(L.red, L.maroon, 0.5),
  veinDark: mix(L.text, "#000000", 0.3),
  limeHalo: mix(L.green, L.yellow, 0.3),
  creamHalo: mix(L.base, L.green, 0.2),
  flame: mix(L.yellow, L.base, 0.45),
  blotch: mix(L.green, L.text, 0.72),
  edge: mix(L.green, L.base, 0.12),
  rosyEdge: mix(L.pink, L.base, 0.5),
  green: mix(L.green, L.text, 0.25),
  purple: mix(L.maroon, L.mauve, 0.45),
  bronze: mix(mix(L.peach, L.maroon, 0.45), L.text, 0.3),
  redYoung: mix(L.red, L.text, 0.15),
  paleYoung: mix(mix(L.green, L.yellow, 0.35), L.base, 0.3),
  yellow: mix(L.yellow, L.green, 0.35),
};

const toneTables: Record<string, Record<LeafTone, string>> = { mocha: mochaTones, latte: latteTones };

/**
 * Un tono de hoja con nombre, resuelto contra una paleta. Una paleta propia que no lo
 * define lo saca de sus propios colores: las láminas, corriendo su verde; las venas y
 * los acentos, de sus flores, su crema y su morado. Una paleta de un solo color da ese color.
 */
export function leafTone(p: Palette, name: LeafTone): string {
  const t = toneTables[p.name];
  if (t) return t[name];
  const g = p.leaves[0];
  if (p.leaves.every((c) => c === p.ink)) return p.ink;
  switch (name) {
    case "deep": return shift(g, 0, -0.12, -0.2);
    case "dark": case "blotch": return shift(g, 0, -0.08, -0.14);
    case "glossy": return shift(g, 8, -0.04, -0.12);
    case "teal": return shift(g, 30, -0.1, -0.18);
    case "medium": case "green": case "edge": return g;
    case "glaucous": return shift(g, 40, -0.25, 0.02);
    case "lime": case "chartreuse": case "paleYoung": case "limeHalo": return shift(g, -25, 0.1, 0.1);
    case "grayGreen": return mix(g, p.purple, 0.35);
    case "silver": case "silverGreen": case "orbifolia": case "white": case "ivory": return shift(g, 0, -0.3, 0.25);
    case "cream": case "creamHalo": case "flame": return p.cream;
    case "pink": case "pinkBlade": case "rosyEdge": return p.flowers[0];
    case "rose": case "red": case "crimson": case "redYoung": return p.autumn[p.autumn.length - 1];
    case "burgundy": case "purple": case "veinDark": return p.purple;
    case "bronze": return mix(p.autumn[0], g, 0.4);
    case "yellow": return p.halo;
  }
}
