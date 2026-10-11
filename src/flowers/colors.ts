/* Los colores de las flores: Catppuccin entera (con el azul y el zafiro, que la paleta de las
 * plantas no usa), cómo se resuelve un `Hue` contra la paleta del jardín, y los colores de las
 * partes que rodean a la flor (referencias/flores-render.md §9, flores-morfologia.md §6,
 * flores-especies.md «Colores comunes»).
 *
 * Una especie escribe sus colores con `cat()`: `cat((c) => mix(c.peach, c.red, 0.45))` da un
 * `Hue` con la misma receta en mocha y en latte. Con la paleta de tinta (`style: "ink"`) todo
 * sale del color de la tinta.
 */

import { mix } from "../core/color";
import type { Palette } from "../species/types";
import type { Hue } from "./petal";

export interface Cat {
  base: string; crust: string; surface2: string; overlay0: string; overlay1: string; subtext0: string; text: string;
  green: string; teal: string; sky: string; sapphire: string; blue: string; lavender: string; mauve: string;
  pink: string; flamingo: string; rosewater: string; red: string; maroon: string; peach: string; yellow: string;
  /** El blanco de pétalo de cada paleta (en latte, el crema: el blanco puro se pierde en el fondo). */
  white: string;
}

export const MOCHA: Cat = {
  base: "#1e1e2e", crust: "#11111b", surface2: "#585b70", overlay0: "#6c7086", overlay1: "#7f849c", subtext0: "#a6adc8", text: "#cdd6f4",
  green: "#a6e3a1", teal: "#94e2d5", sky: "#89dceb", sapphire: "#74c7ec", blue: "#89b4fa", lavender: "#b4befe", mauve: "#cba6f7",
  pink: "#f5c2e7", flamingo: "#f2cdcd", rosewater: "#f5e0dc", red: "#f38ba8", maroon: "#eba0ac", peach: "#fab387", yellow: "#f9e2af",
  white: "#e2dcd7",
};

export const LATTE: Cat = {
  base: "#eff1f5", crust: "#dce0e8", surface2: "#acb0be", overlay0: "#9ca0b0", overlay1: "#8c8fa1", subtext0: "#6c6f85", text: "#4c4f69",
  green: "#40a02b", teal: "#179299", sky: "#04a5e5", sapphire: "#209fb5", blue: "#1e66f5", lavender: "#7287fd", mauve: "#8839ef",
  pink: "#ea76cb", flamingo: "#dd7878", rosewater: "#dc8a78", red: "#d20f39", maroon: "#e64553", peach: "#fe640b", yellow: "#df8e1d",
  white: "#f7f4ee",
};

/** Un color con la misma receta en las dos paletas. */
export function cat(f: (c: Cat) => string): Hue {
  return { mocha: f(MOCHA), latte: f(LATTE) };
}

/** Un color de cada paleta, dado a mano (los hex de `flores-especies.md`). */
export const pair = (mocha: string, latte: string): Hue => ({ mocha, latte });

/** El color de `h` en la paleta `p`. Una paleta que no es ni mocha ni latte (la tinta) lo da todo en su tinta. */
export function hue(h: Hue | undefined, p: Palette, fallback = "#808080"): string {
  if (h === undefined) return fallback;
  if (typeof h === "string") return p.name === "mocha" || p.name === "latte" ? h : p.ink;
  if (p.name === "latte") return h.latte;
  if (p.name === "mocha") return h.mocha;
  return p.ink;
}

/** Las partes que rodean a la flor (flores-render.md §9 y flores-especies.md «Colores comunes»). */
export const PARTS = {
  /** Sépalo, cáliz, receptáculo, botón verde. */
  sepal: pair("#779474", "#708339"),
  /** Bráctea del involucro de una compuesta. */
  bract: cat((c) => mix(c.green, c.base, 0.4)),
  /** El verde de un botón: el sépalo con algo de amarillo. */
  bud: pair("#85a07c", "#76ab4b"),
  /** Antera y polen. */
  pollen: pair("#f9d2a1", "#e78418"),
  /** Antera oscura (amapola, tulipán, anémona). */
  anther: pair("#493e5d", "#5e4891"),
  /** Filamento y estilo. */
  filament: pair("#e1e1cd", "#d9ecd5"),
  /** Estigma. */
  stigma: pair("#d0e2a8", "#909724"),
  /** Disco de una compuesta: amarillo (margarita), casi negro (girasol, rudbeckia). */
  discYellow: pair("#fab88b", "#df8e1d"),
  discDark: pair("#604b49", "#7a4c62"),
  /** Las flores del disco todavía cerradas: verde amarillo (el centro de una margarita recién abierta). */
  discBud: pair("#b9c58f", "#9aa531"),
  /** Blanco de pétalo. */
  white: pair("#e2dcd7", "#f7f4ee"),
  /** El ojo casi negro de una amapola. */
  eye: pair("#2c202c", "#2a2b3a"),
  /** Un pétalo marchito. */
  wilted: pair("#887270", "#bb856f"),
};
