/* Genomas de las flores de jardín y de florista (f2-jardin), con sus variedades de color.
 *
 * Cuentas, tamaños, formas y colores de referencias/flores-especies.md §1 (con su fuente: patentes
 * de plantas, nzflora, HortFlora); los arquetipos, de su §5: verticilos libres, doble en espiral,
 * capítulo, tubo o campana, bilabiada, espata, bola estéril. Una variedad es el mismo genoma con
 * otros colores (`recolor`). Los colores van por paleta: en mocha un rojo oscuro sale rosado (la
 * paleta no tiene rojo oscuro), así que los rojos se escriben hacia el durazno y el `base`.
 */

import { mix } from "../core/color";
import { type Cat, LATTE, MOCHA, PARTS, cat, pair } from "./colors";
import type { Hue, PetalPattern } from "./petal";
import type { FlowerSpec, Whorl } from "./spec";
import { pistil, sepals, stamens } from "./spec";

/** Un color con una receta por paleta. */
const two = (m: (c: Cat) => string, l: (c: Cat) => string): Hue => pair(m(MOCHA), l(LATTE));

/**
 * Otra variedad del mismo genoma: `paint` recibe cada verticilo y devuelve lo que cambia (color,
 * envés, dibujo). Lo que no devuelve queda igual.
 */
export function recolor(f: FlowerSpec, name: string, paint: (w: Whorl, i: number) => Partial<Whorl> & { pattern?: PetalPattern } | undefined): FlowerSpec {
  return {
    ...f, name,
    whorls: f.whorls.map((w, i) => {
      const c = paint(w, i);
      if (!c) return w;
      const { pattern, ...rest } = c;
      return { ...w, ...rest, petal: pattern ? { ...w.petal, pattern: { ...w.petal.pattern, ...pattern } } : w.petal };
    }),
  };
}

/** Lo que es corola (pétalos, tépalos, lígulas). */
const corolla = (w: Whorl) => w.organ === "petal" || w.organ === "tepal" || w.organ === "ligule";

/** Una variedad que solo cambia el color de la corola (y, si se da, su dibujo). */
const tint = (f: FlowerSpec, name: string, color: Hue, pattern?: PetalPattern, back?: Hue) =>
  recolor(f, name, (w) => (corolla(w) ? { color, back, pattern } : undefined));

/* ─── tulipán ───────────────────────────────────────────────────────────────── */

const TULIP_RED = two((c) => mix(mix(c.red, c.maroon, 0.3), c.base, 0.12), (c) => mix(c.peach, c.red, 0.8));

/**
 * Tulipán (Tulipa gesneriana): 6 tépalos libres en dos verticilos de 3 (el de adentro girado 60°),
 * anchos y de punta redonda, en copa erguida que se abre en estrella al envejecer; satinados, con
 * la mancha basal oscura; 6 estambres de antera negra alrededor del pistilo de estigma de tres
 * lóbulos. Botón erguido, casi del tamaño de la flor, que se colorea al abrir. Suelta los tépalos.
 */
export const TULIP: FlowerSpec = {
  name: "tulipán", face: "up", open: 0.12, last: 0.5, wilt: 0.15, fate: "drop",
  whorls: [
    {
      organ: "tepal", count: 3, color: TULIP_RED, length: 1, radius: 0.1, angle: [0.05, 0.42, 0.75], budLength: 0.8, budCurl: 0.25,
      petal: { aspect: 0.66, widest: 0.62, claw: 0.45, tip: 0.15, cup: 1.0, curl: 0.18, reflex: 0.1, thickness: 0.016, finish: "satin", translucency: 0.6, pigment: 0.62,
        pattern: { eye: PARTS.discDark, eyeTo: 0.13, veins: 7, veinDark: 0.05 } },
    },
    {
      organ: "tepal", count: 3, color: TULIP_RED, length: 0.95, radius: 0.07, height: 0.01, angle: [0.03, 0.3, 0.6], budLength: 0.8, budCurl: 0.25,
      petal: { aspect: 0.72, widest: 0.62, claw: 0.45, tip: 0.1, cup: 1.1, curl: 0.14, thickness: 0.016, finish: "satin", translucency: 0.6, pigment: 0.62,
        pattern: { eye: PARTS.discDark, eyeTo: 0.15, veins: 7, veinDark: 0.05 } },
    },
    stamens(6, { anther: PARTS.anther, length: 0.38, radius: 0.08, angle: [0.08, 0.28, 0.2] }),
    pistil({ length: 0.3, color: pair("#c9d3a6", "#a9b65f"), petal: { aspect: 0.22, widest: 0.6, claw: 1, tip: 0, cup: 0, curl: 0, reflex: -1, thickness: 0.05, translucency: 0.2,
      pattern: { tip: pair("#e6e0b8", "#c5bc72"), tipFrom: 0.78 } } }),
  ],
};

export const TULIPS: Record<string, FlowerSpec> = {
  red: TULIP,
  yellow: tint(TULIP, "tulipán amarillo", two((c) => mix(c.yellow, c.peach, 0.6), (c) => mix(c.yellow, "#f0c020", 0.5)), { eye: two((c) => mix(c.green, c.yellow, 0.5), (c) => mix(c.green, c.yellow, 0.6)), eyeTo: 0.1 }),
  pink: tint(TULIP, "tulipán rosado", two((c) => mix(c.red, c.pink, 0.55), (c) => mix(c.pink, c.red, 0.35)), { eye: two((c) => mix(c.yellow, c.base, 0.1), (c) => c.yellow), eyeTo: 0.1 }),
  white: tint(TULIP, "tulipán blanco", PARTS.white, { eye: two((c) => mix(c.green, c.yellow, 0.4), (c) => mix(c.green, c.yellow, 0.5)), eyeTo: 0.12 }),
  // 'Queen of Night': un granate casi negro, que en mocha sólo puede ser un ciruela hondo
  purple: tint(TULIP, "tulipán púrpura", two((c) => mix(mix(c.red, c.mauve, 0.55), c.base, 0.42), (c) => mix(mix(c.red, c.mauve, 0.55), c.text, 0.55)), { eye: PARTS.eye, eyeTo: 0.12 }),
  // 'Flaming Parrot', o los tulipanes de Rembrandt: amarillo con llamas rojas desde el borde
  flamed: tint(TULIP, "tulipán flameado", two((c) => mix(c.yellow, c.peach, 0.5), () => "#d29a24"),
    { edge: TULIP_RED, edgeWidth: 0.3, veins: 9, veinDark: 0, veinColor: TULIP_RED, eye: two((c) => mix(c.green, c.yellow, 0.5), (c) => mix(c.green, c.yellow, 0.6)), eyeTo: 0.1 }),
};
