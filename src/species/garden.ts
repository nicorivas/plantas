/* Flores de jardín y de florista (f2-jardin): cada especie es su genoma (`flowers/garden.ts`), una
 * mata de `flowering()` con el porte de la especie y sus variedades de color.
 *
 *   rose({ variety: "yellow" })          una variedad (por omisión, la primera)
 *   tulip({ scale: 2.5 })                todo más grande: para mirarla de cerca
 *   rose.varieties                       los nombres de sus variedades
 *
 * Los números (alto, tamaño de la flor, cuántas varas, hojas) salen de
 * referencias/flores-especies.md, a ~2,5 px por cm; las formas, de su §5.
 */

import { mix } from "../core/color";
import { TULIPS } from "../flowers/garden";
import type { FlowerSpec } from "../flowers/spec";
import { LEAVES } from "../leaves/spec";
import type { InflorescenceSpec } from "../flowers/inflorescence";
import { type FloweringOptions, flowering } from "./blooms";
import type { Look, Palette, Species } from "./types";

export interface GardenFlowerOptions extends FloweringOptions {
  /** La variedad de color (ver `.varieties` de cada especie). */
  variety?: string;
  /** Todo más grande o más chico (alto, flor, hojas, inflorescencia; el grosor con la raíz). */
  scale?: number;
}

export type GardenFlower = ((o?: GardenFlowerOptions) => Species) & { varieties: readonly string[] };

interface GardenDef {
  /** Un genoma por variedad; la primera es la de omisión. */
  flower: Record<string, FlowerSpec>;
  /** El porte de la especie. */
  base: FloweringOptions;
  /** Lo que cambia el porte de alguna variedad (una dalia pompón es más baja). */
  per?: Record<string, FloweringOptions>;
  /** El verde de sus hojas, si no es el de la paleta (gris verde de la lavanda, el clavel, el iris). */
  leaves?: (p: Palette, look: Look) => string[];
}

/** Escala lo que mide de una mata (para mirarla de cerca sin cambiar su forma). */
export function scaleFlowering(m: FloweringOptions, s: number): FloweringOptions {
  if (s === 1) return m;
  const I: InflorescenceSpec | undefined = m.inflorescence && {
    ...m.inflorescence,
    length: m.inflorescence.length !== undefined ? m.inflorescence.length * s : undefined,
    pedicel: m.inflorescence.pedicel ? [m.inflorescence.pedicel[0] * s, m.inflorescence.pedicel[1] * s] : undefined,
  };
  const H = m.height ?? 90;
  return {
    ...m, inflorescence: I, height: H * s, size: (m.size ?? 10) * s, leafSize: (m.leafSize ?? H * 0.3) * s,
    thickness: (m.thickness ?? 1.4) * Math.sqrt(s), clump: m.clump !== undefined ? m.clump * s : undefined,
  };
}

/** Una especie de jardín: el genoma de la variedad pedida sobre el porte de la especie. */
export function gardenSpecies(def: GardenDef): GardenFlower {
  const names = Object.keys(def.flower);
  const make = (o: GardenFlowerOptions = {}): Species => {
    const { variety, scale = 1, ...rest } = o;
    const v = variety && def.flower[variety] ? variety : names[0];
    const sp = flowering(scaleFlowering({ ...def.base, ...def.per?.[v], flower: def.flower[v], ...rest }, scale));
    if (!def.leaves || o.colors?.leaves) return sp;
    const look = sp.look;
    return { ...sp, look: (p: Palette) => { const l = look(p); return { ...l, leaves: def.leaves!(p, l) }; } };
  };
  return Object.assign(make, { varieties: names as readonly string[] });
}

/** Hojas glaucas: el verde de la paleta llevado hacia el gris azulado (tulipán, clavel, iris, lavanda). */
export const glaucous = (k = 0.4) => (p: Palette, l: Look): string[] =>
  p.name === "mocha" || p.name === "latte" ? l.leaves.map((c) => mix(c, p.name === "latte" ? "#7c8f94" : "#61716f", k)) : l.leaves;

/* ─── las especies ──────────────────────────────────────────────────────────── */

/**
 * Tulipán: un grupo de bulbos, cada uno con una vara erguida y rígida (casi no cede) y una flor en
 * copa; 2–3 hojas basales anchas, glaucas y algo onduladas, que abrazan el pie de la vara.
 */
export const tulip = gardenSpecies({
  flower: TULIPS,
  base: {
    stems: [3, 5], height: 100, size: 20, lean: 0.07, sag: 0.12, lift: 0.85, thickness: 2,
    leaf: { ...LEAVES.lanceolate, name: "tulipán", aspect: 0.28, curl: 0.3, defects: 0 }, basal: 9, basalLean: [0.3, 0.75], leafSize: 50, stemLeaves: 1, stemLeafSize: 0.7,
    open: 0.62, birth: 0.3,
  },
  leaves: glaucous(0.45),
});
