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
import {
  AGAPANTHI, CALLAS, CARNATIONS, COSMOSES, DAHLIAS, FOXGLOVES, HYDRANGEAS, IRISES, LAVENDERS, LILIES, LUPINES, MUMS, PEONIES, ROSES, SNAPDRAGONS, SUNFLOWERS, TULIPS,
  hydrangeaFlower,
} from "../flowers/garden";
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

export type GardenFlower<O extends GardenFlowerOptions = GardenFlowerOptions> = ((o?: O) => Species) & { varieties: readonly string[] };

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
  const I: InflorescenceSpec | undefined = m.inflorescence && {
    ...m.inflorescence,
    length: m.inflorescence.length !== undefined ? m.inflorescence.length * s : undefined,
    pedicel: m.inflorescence.pedicel ? [m.inflorescence.pedicel[0] * s, m.inflorescence.pedicel[1] * s] : undefined,
  };
  const H = m.height ?? 90;
  // la cabeza no cabe si la vara nace más cerca de la pared que su alcance: se achicaría
  const depth = m.depth ?? Math.round(Math.max(18, Math.min(60, H * 0.22), (m.size ?? 10) * 1.6 + 6));
  return {
    ...m, depth: depth * s, inflorescence: I, height: H * s, size: (m.size ?? 10) * s, leafSize: (m.leafSize ?? H * 0.3) * s,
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

/**
 * Rosa: un arbusto de varas leñosas, gruesas y rígidas, que salen de una corona y se arquean poco,
 * con hojas compuestas a lo largo (los folíolos aserrados como hojas sueltas) y una flor en la punta
 * de cada vara. La mosqueta, más alta y abierta, con flores chicas de a una a tres.
 */
export const rose = gardenSpecies({
  flower: ROSES,
  base: {
    stems: [3, 5], height: 115, size: 13, lean: 0.28, sag: 0.25, lift: 0.6, thickness: 2.6, clump: 26,
    leaf: { ...LEAVES.serrate, name: "rosa", aspect: 0.58, defects: 0.15 }, basal: 0, leafSize: 17, stemLeaves: 6, stemLeafSize: 1,
  },
  per: { wild: { stems: [4, 6], height: 125, size: 9, lean: 0.4, sag: 0.4, inflorescence: { kind: "corymb", count: [1, 3], length: 8, pedicel: [6, 4], angle: [0.7, 0.4], order: "out", span: 0.15 } } },
});

/**
 * Girasol: una vara gruesa y áspera, sin ramas, con hojas grandes acorazonadas alternas a lo largo, y
 * en la punta un capítulo que pesa: la vara cede y la cabeza cabecea, mirando al sol de la página
 * (el de la mañana, arriba a la izquierda). El de varias cabezas, más bajo y ramificado.
 */
export const sunflower = gardenSpecies({
  flower: SUNFLOWERS,
  base: {
    stems: 1, height: 190, size: 11, lean: 0.05, sag: 0.55, load: 1.6, lift: 0.35, thickness: 4,
    leaf: { ...LEAVES.cordate, name: "girasol", margin: { type: "serrate", count: 14, depth: 0.02 }, defects: 0.3 }, basal: 0, leafSize: 34, stemLeaves: 7, stemLeafSize: 1,
  },
  per: { lemon: { stems: [3, 4], height: 150, size: 8, thickness: 2.6, load: 0.9, stemLeaves: 5 } },
});

/**
 * Dalia: varas huecas y firmes de hojas compuestas (folíolos ovados aserrados), una cabeza por vara;
 * el pompón, más bajo y de cabeza chica; la sencilla, de hojas oscuras.
 */
export const dahlia = gardenSpecies({
  flower: DAHLIAS,
  base: {
    stems: [2, 3], height: 115, size: 11, lean: 0.18, sag: 0.35, lift: 0.6, thickness: 2.4,
    leaf: { ...LEAVES.serrate, name: "dalia", aspect: 0.55, defects: 0.2 }, basal: 0, leafSize: 22, stemLeaves: 5, stemLeafSize: 1,
  },
  per: { pompon: { height: 90, size: 8 }, single: { size: 12 } },
});

/**
 * Peonía: una mata de varas que salen juntas de la corona, con hojas partidas, brillantes, y una
 * cabeza grande por vara que la dobla con su peso (las dobles cabecean; la sencilla, no tanto).
 */
export const peony = gardenSpecies({
  flower: PEONIES,
  base: {
    stems: [3, 5], height: 105, size: 15, lean: 0.25, sag: 0.6, load: 1.3, lift: 0.45, thickness: 2.4, clump: 30,
    leaf: { ...LEAVES.lanceolate, name: "peonía", aspect: 0.32, defects: 0.1 }, basal: 0, leafSize: 26, stemLeaves: 5, stemLeafSize: 1,
  },
  per: { single: { load: 0.8, sag: 0.4, size: 14 } },
});

/** Cosmos: varas finas y altas, ramificadas, con hojas plumosas (partidas en lacinias) y capítulos sueltos en la punta de pedicelos largos. */
export const cosmos = gardenSpecies({
  flower: COSMOSES,
  base: {
    stems: [4, 6], height: 135, size: 11, lean: 0.3, sag: 0.45, lift: 0.6, thickness: 1.2, clump: 30,
    leaf: { ...LEAVES.pinna, name: "cosmos", aspect: 0.55, margin: { type: "lobed", count: 7, depth: 0.93 }, defects: 0 }, basal: 0, leafSize: 22, stemLeaves: 4, stemLeafSize: 1,
    inflorescence: { kind: "corymb", count: [2, 3], length: 26, pedicel: [26, 15], angle: [0.7, 0.3], order: "out", span: 0.25 },
  },
  per: { orange: { height: 100, size: 8 } },
});

/** Crisantemo: una mata de varas firmes con hojas lobuladas y un ramillete de capítulos en cada una. */
export const chrysanthemum = gardenSpecies({
  flower: MUMS,
  base: {
    stems: [7, 10], height: 62, size: 9, lean: 0.45, sag: 0.3, lift: 0.55, thickness: 1.6, clump: 40,
    leaf: { ...LEAVES.oak, name: "crisantemo", aspect: 0.6, defects: 0.1 }, basal: 0, leafSize: 20, stemLeaves: 6, stemLeafSize: 1,
    inflorescence: { kind: "corymb", count: [2, 3], length: 14, pedicel: [14, 7], angle: [0.7, 0.35], order: "out", span: 0.2 },
  },
  per: { single: { size: 9 } },
});

/** Clavel: varas rígidas con nudos y hojas angostas, opuestas y glaucas; una flor por vara, sobre su cáliz. */
export const carnation = gardenSpecies({
  flower: CARNATIONS,
  base: {
    stems: [3, 5], height: 85, size: 8, lean: 0.2, sag: 0.25, lift: 0.7, thickness: 1.4, clump: 24,
    leaf: { ...LEAVES.willow, name: "clavel", aspect: 0.1, margin: { type: "entire", count: 0, depth: 0 }, curl: 0.6, defects: 0 }, basal: 8, basalLean: [0.6, 1.1], leafSize: 20, stemLeaves: 4, stemLeafSize: 0.8,
  },
  leaves: glaucous(0.55),
});

/** Cala: escapos lisos y gruesos tan altos como las hojas, una espata cada uno; hojas sagitadas grandes sobre pecíolos largos. */
export const calla = gardenSpecies({
  flower: CALLAS,
  base: {
    stems: [2, 4], height: 90, size: 22, lean: 0.2, sag: 0.2, lift: 0.7, thickness: 2.6, clump: 26,
    leaf: { ...LEAVES.alocasia, name: "cala", aspect: 0.55, veins: { pattern: "pinnate", count: 5, angle: 0.9, tone: "pale", width: 0.012 }, color: undefined, under: undefined, glossy: true, petiole: 0.7, defects: 0.05 },
    basal: 6, basalLean: [0.3, 0.75], leafSize: 40, stemLeaves: 0,
  },
  // los híbridos de color son más chicos
  per: { yellow: { size: 15, height: 70 }, pink: { size: 15, height: 70 }, black: { size: 15, height: 70 }, orange: { size: 15, height: 70 } },
});

/** Iris: un abanico de hojas en espada, glaucas, y una o dos varas rígidas con dos o tres flores que abren desde la de arriba. */
export const iris = gardenSpecies({
  flower: IRISES,
  base: {
    stems: [1, 2], height: 120, size: 14, lean: 0.06, sag: 0.1, lift: 0.9, thickness: 2.4, clump: 18,
    leaf: { ...LEAVES.strap, name: "iris", aspect: 0.1, curl: 0.12, defects: 0.05 }, basal: 10, basalLean: [0.1, 0.45], leafSize: 72, stemLeaves: 2, stemLeafSize: 0.35,
    inflorescence: { kind: "raceme", count: [2, 3], length: 40, pedicel: [8, 3], angle: [0.5, 0.25], order: "down", span: 0.3, rise: 0.6 },
  },
  leaves: glaucous(0.45),
});

/**
 * Lirio: una o dos varas altas con hojas angostas a lo largo y un racimo en la punta que abre de abajo
 * arriba: el tigre cuelga sus turbantes, el oriental y el regio miran de costado, el asiático arriba.
 */
export const lily = gardenSpecies({
  flower: LILIES,
  base: {
    stems: [1, 2], height: 130, size: 14, lean: 0.1, sag: 0.3, lift: 0.7, thickness: 2.4, clump: 14,
    leaf: { ...LEAVES.lanceolate, name: "lirio", aspect: 0.16, defects: 0.05 }, basal: 0, leafSize: 22, stemLeaves: 10, stemLeafSize: 1,
    inflorescence: { kind: "raceme", count: [4, 7], length: 70, pedicel: [22, 12], angle: [1.0, 0.65], order: "up", span: 0.35, rise: 0.3 },
  },
  per: {
    oriental: { size: 16, inflorescence: { kind: "raceme", count: [3, 4], length: 45, pedicel: [20, 12], angle: [0.9, 0.6], order: "up", span: 0.3, rise: 0.3 } },
    regal: { size: 17, inflorescence: { kind: "raceme", count: [3, 5], length: 45, pedicel: [18, 10], angle: [1.1, 0.8], order: "up", span: 0.3, rise: 0.3 } },
    yellow: { height: 100, inflorescence: { kind: "corymb", count: [3, 5], length: 14, pedicel: [12, 6], angle: [0.55, 0.3], order: "out", span: 0.3 } },
  },
});

/** Agapanto: una mata de hojas acintadas que se arquean y uno o dos escapos altos y desnudos con su umbela. */
export const agapanthus = gardenSpecies({
  flower: AGAPANTHI,
  base: {
    stems: [1, 2], height: 150, size: 7, lean: 0.08, sag: 0.25, lift: 0.8, thickness: 2.2, clump: 20,
    leaf: { ...LEAVES.strap, name: "agapanto", aspect: 0.08, curl: 0.5, defects: 0.05 }, basal: 12, basalLean: [0.45, 1.1], leafSize: 55, stemLeaves: 0,
    inflorescence: { kind: "umbel", count: [40, 55], length: 24, cap: 1.5, order: "out", span: 0.35 },
  },
});

const hydrangeaBase = gardenSpecies({
  flower: HYDRANGEAS,
  base: {
    stems: [4, 6], height: 65, size: 5, lean: 0.42, sag: 0.45, load: 1.3, lift: 0.5, thickness: 2.6, clump: 40,
    leaf: { ...LEAVES.serrate, name: "hortensia", aspect: 0.62, defects: 0.15 }, basal: 0, leafSize: 26, stemLeaves: 6, stemLeafSize: 1,
    inflorescence: { kind: "ball", count: [40, 55], length: 22 },
  },
});

/**
 * Hortensia: un arbusto de varas con hojas grandes, ovadas y aserradas, opuestas, y una bola de
 * flores estériles en la punta de cada una, que pesa y la arquea. `ph` da el color del suelo: 4,5
 * azul, 6 rosada (el aluminio del suelo ácido).
 */
export const hydrangea: GardenFlower<GardenFlowerOptions & { ph?: number }> = Object.assign(
  (o: GardenFlowerOptions & { ph?: number } = {}) => {
    if (o.ph === undefined) return hydrangeaBase(o);
    const { ph, ...rest } = o;
    return hydrangeaBase({ ...rest, flower: hydrangeaFlower(ph) });
  },
  { varieties: hydrangeaBase.varieties },
);

/** Lavanda: una mata en domo de muchas varas finas que salen de una base leñosa con hojas angostas y glaucas; una espiga en cada una. */
export const lavender = gardenSpecies({
  flower: LAVENDERS,
  base: {
    stems: [14, 18], height: 55, size: 2.6, lean: 0.6, sag: 0.15, lift: 0.85, thickness: 0.7, clump: 34,
    leaf: { ...LEAVES.willow, name: "lavanda", aspect: 0.12, margin: { type: "entire", count: 0, depth: 0 }, defects: 0 }, basal: 16, basalLean: [0.5, 1.2], leafSize: 12, stemLeaves: 2, stemLeafSize: 0.6,
    inflorescence: { kind: "spike", count: 18, length: 26, pedicel: [0, 0], angle: [0.9, 0.7], order: "up", span: 0.35, crowd: 1.3 },
  },
  leaves: glaucous(0.6),
});

/** Dedalera: la del motor con sus variedades, y el ápice del racimo apretado (los botones de arriba juntos). */
export const foxglove = gardenSpecies({
  flower: FOXGLOVES,
  base: {
    stems: 1, height: 70, size: 11, lean: 0.06, sag: 0.25, lift: 0.8, thickness: 2.2, leaf: "elliptic", basal: 8, leafSize: 38, stemLeaves: 4, stemLeafSize: 0.5, open: 0.55,
    inflorescence: { kind: "raceme", count: [20, 26], length: 120, pedicel: [6, 3], angle: [1.05, 0.7], size: [1, 0.72], secund: 0.75, order: "up", span: 0.6, rise: 0.5, crowd: 1.7 },
  },
});

/** Lupino: una mata de hojas palmadas de pecíolo largo y varas gruesas con un racimo denso que abre de abajo arriba. */
export const lupine = gardenSpecies({
  flower: LUPINES,
  base: {
    stems: [3, 5], height: 60, size: 4.5, lean: 0.12, sag: 0.2, lift: 0.85, thickness: 2.2, clump: 30,
    leaf: { ...LEAVES.maple, name: "lupino", lobes: { count: 9, spread: 5.4, depth: 0.94, sharp: 1.4 }, margin: { type: "entire", count: 0, depth: 0 }, petiole: 1, defects: 0.1 },
    basal: 9, basalLean: [0.6, 1.2], leafSize: 22, stemLeaves: 2, stemLeafSize: 0.7,
    inflorescence: { kind: "raceme", count: [32, 40], length: 75, pedicel: [5, 2.5], angle: [1.15, 0.9], size: [1, 0.75], order: "up", span: 0.55, rise: 0.6, crowd: 1.4 },
  },
});

/** Boca de dragón: varas erguidas con hojas angostas y un racimo compacto que abre de abajo arriba. */
export const snapdragon = gardenSpecies({
  flower: SNAPDRAGONS,
  base: {
    stems: [3, 5], height: 55, size: 8, lean: 0.15, sag: 0.2, lift: 0.8, thickness: 1.8, clump: 24,
    leaf: { ...LEAVES.lanceolate, name: "boca de dragón", aspect: 0.2, defects: 0.05 }, basal: 0, leafSize: 16, stemLeaves: 6, stemLeafSize: 1,
    inflorescence: { kind: "raceme", count: [10, 15], length: 60, pedicel: [3, 2], angle: [0.95, 0.75], size: [1, 0.8], order: "up", span: 0.5, rise: 0.6, crowd: 1.4 },
  },
});
