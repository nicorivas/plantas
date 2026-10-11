/* Flores silvestres, chilenas y prados mezclados (f3-silvestres): cada especie es su genoma
 * (`flowers/wild.ts`), una mata de `flowering()` con el porte de la especie y sus variedades. El
 * copihue es una enredadera (`vine`) que florece; los prados, muchas especies a lo largo de un borde.
 *
 *   ananuca({ variety: "red" })          una variedad (por omisión, la primera)
 *   poppy({ scale: 2.5 })                todo más grande: para mirarla de cerca
 *   poppy.varieties                      los nombres de sus variedades
 *   wildMeadow({ mix: "chilean" })       un prado de añañucas, azulillos, alstroemerias y capachitos
 *
 * Los números (alto, flor, varas, hojas) salen de referencias/flores-especies.md §2 y §3, a ~2,5 px
 * por cm, recortados a la página donde la planta es enorme (el chagual).
 */

import { mix } from "../core/color";
import { gauss, range } from "../core/rng";
import {
  ALSTROEMERIAS, ANANUCAS, BELLFLOWERS, BUTTERCUP, CALCEOLARIAS, CLOVERS, COPIHUES, CORNFLOWERS, DAISIES, DANDELIONS, DANDELION_CLOCK, PASITHEA, POPPIES, PUYAS, YARROWS,
} from "../flowers/wild";
import { type InflorescenceSpec, growInflorescence } from "../flowers/inflorescence";
import type { FlowerSpec } from "../flowers/spec";
import { LEAVES, type LeafSpec } from "../leaves/spec";
import { type BendParams, DEFAULT_BEND } from "../physics/bend";
import { DEFAULT_LEAF } from "../physics/leaves";
import { SkeletonBuilder } from "../skeleton";
import { type FloweringOptions, flowering } from "./blooms";
import { elastica, varied } from "./elastica";
import { bandOf, eachAlongEdge, stalk } from "./meadow";
import type { ColorOverride, GrowContext, Grown, Look, Palette, Pin, Species } from "./types";
import { type VineOptions, vine } from "./vine";

export interface WildFlowerOptions extends FloweringOptions {
  /** La variedad (ver `.varieties` de cada especie). */
  variety?: string;
  /** Todo más grande o más chico (alto, flor, hojas, inflorescencia; el grosor con la raíz). */
  scale?: number;
}

export type WildFlower<O = WildFlowerOptions> = ((o?: O) => Species) & { varieties: readonly string[] };

interface WildDef {
  /** Un genoma por variedad; la primera es la de omisión. */
  flower: Record<string, FlowerSpec>;
  /** El porte de la especie. */
  base: FloweringOptions;
  /** Lo que cambia el porte de alguna variedad (la margarita de césped es enana). */
  per?: Record<string, FloweringOptions>;
  /** El verde de sus hojas, si no es el de la paleta. */
  leaves?: (p: Palette, look: Look) => string[];
}

/** Escala lo que mide de una mata (para mirarla de cerca sin cambiar su forma). */
export function scaleWild(m: FloweringOptions, s: number): FloweringOptions {
  const I: InflorescenceSpec | undefined = m.inflorescence && {
    ...m.inflorescence,
    length: m.inflorescence.length !== undefined ? m.inflorescence.length * s : undefined,
    pedicel: m.inflorescence.pedicel ? [m.inflorescence.pedicel[0] * s, m.inflorescence.pedicel[1] * s] : undefined,
  };
  const H = m.height ?? 90;
  // la cabeza no cabe si la vara nace más cerca de la pared que su alcance: se achicaría
  const depth = m.depth ?? Math.round(Math.max(18, Math.min(60, H * 0.22), (m.size ?? 10) * 1.6 + 6));
  if (s === 1) return { ...m, depth };
  return {
    ...m, depth: depth * s, inflorescence: I, height: H * s, size: (m.size ?? 10) * s, leafSize: (m.leafSize ?? H * 0.3) * s,
    thickness: (m.thickness ?? 1.4) * Math.sqrt(s), clump: m.clump !== undefined ? m.clump * s : undefined,
  };
}

/** Una especie silvestre: el genoma de la variedad pedida sobre el porte de la especie. */
export function wildSpecies(def: WildDef): WildFlower {
  const names = Object.keys(def.flower);
  const make = (o: WildFlowerOptions = {}): Species => {
    const { variety, scale = 1, ...rest } = o;
    const v = variety && def.flower[variety] ? variety : names[0];
    const sp = flowering(scaleWild({ ...def.base, ...def.per?.[v], flower: def.flower[v], ...rest }, scale));
    if (!def.leaves || o.colors?.leaves) return sp;
    const look = sp.look;
    return { ...sp, look: (p: Palette) => { const l = look(p); return { ...l, leaves: def.leaves!(p, l) }; } };
  };
  return Object.assign(make, { varieties: names as readonly string[] });
}

/** Hojas gris verdosas: el verde de la paleta hacia el gris (el aciano, lanoso; el chagual). */
const grey = (k = 0.4) => (p: Palette, l: Look): string[] =>
  p.name === "mocha" || p.name === "latte" ? l.leaves.map((c) => mix(c, p.name === "latte" ? "#8a9a92" : "#6f7d78", k)) : l.leaves;

/* ─── las hojas ─────────────────────────────────────────────────────────────── */

const LEAF: Record<string, LeafSpec> = {
  /** Runcinada: lóbulos que miran hacia la base (el «diente de león»). */
  dandelion: { ...LEAVES.pinna, name: "diente de león", aspect: 0.26, margin: { type: "lobed", count: 6, depth: 0.5 }, curl: 0.2, defects: 0.4 },
  /** Espatulada: la de la margarita de césped. */
  bellis: { ...LEAVES.obovate, name: "bellis", aspect: 0.5, petiole: 0.5, margin: { type: "serrate", count: 8, depth: 0.02 } },
  /** Tres folíolos redondos sobre un pecíolo largo. */
  clover: { ...LEAVES.ivy, name: "trébol", lobes: { count: 3, spread: 2.5, depth: 0.93, sharp: 0.5 }, veins: { pattern: "palmate", count: 3, angle: 0, tone: "pale", width: 0.01 }, petiole: 1.4, color: undefined, tone: undefined, defects: 0.3 },
  /** Lineal, gris, lanosa. */
  cornflower: { ...LEAVES.willow, name: "aciano", aspect: 0.1, margin: undefined, color: { blade: "glaucous" }, defects: 0.2 },
  /** Lanceolada y torcida (resupinada: el envés queda arriba). */
  alstroemeria: { ...LEAVES.lanceolate, name: "alstroemeria", aspect: 0.2, roll: 1.2, curl: 0.35, defects: 0.2 },
  /** En cinta, como de pasto. */
  ribbon: { ...LEAVES.strap, name: "cinta", aspect: 0.06, defects: 0.4 },
  /** Rugosa y dentada: la del capachito. */
  calceolaria: { ...LEAVES.serrate, name: "capachito", aspect: 0.48, margin: { type: "serrate", count: 14, depth: 0.03 } },
  /** Cinta larga, gris, con espinas en el borde: la del chagual. */
  puya: { ...LEAVES.strap, name: "chagual", aspect: 0.065, margin: { type: "serrate", count: 34, depth: 0.03 }, color: { blade: "glaucous" }, curl: 0.5, defects: 0.25 },
  /** Acorazonada, coriácea y brillante, de 3 a 5 nervios: la del copihue. */
  copihue: { ...LEAVES.cordate, name: "copihue", aspect: 0.55, glossy: true, color: { blade: "dark" }, veins: { pattern: "palmate", count: 5, angle: 0, tone: "pale", width: 0.01 }, petiole: 0.12, defects: 0.2 },
};

/* ─── las silvestres ────────────────────────────────────────────────────────── */

/** Amapola: varas finas y largas, una flor de papel cada una; botón colgante; hojas basales partidas. */
export const poppy = wildSpecies({
  flower: POPPIES,
  base: { stems: [2, 4], height: 95, size: 14, lean: 0.18, sag: 0.35, lift: 0.75, thickness: 1.1, leaf: "pinna", basal: 6, leafSize: 26, stemLeaves: 1 },
  per: { iceland: { stems: [3, 5], height: 70, basal: 8, leafSize: 22, stemLeaves: 0 } },
});

/** Margarita: varas con un capítulo cada una; hojas basales espatuladas y dentadas. */
export const daisy = wildSpecies({
  flower: DAISIES,
  base: { stems: [3, 5], height: 75, size: 10, lean: 0.16, sag: 0.4, lift: 0.7, thickness: 1.1, leaf: "serrate", basal: 7, leafSize: 18, stemLeaves: 2, stemLeafSize: 0.6 },
  per: {
    shasta: { stems: [3, 4], height: 95, size: 15, thickness: 1.5, leafSize: 24 },
    bellis: { stems: [5, 8], height: 26, size: 5.5, thickness: 0.8, leaf: LEAF.bellis, basal: 10, leafSize: 13, basalLean: [1.15, 1.5], stemLeaves: 0, lean: 0.25, sag: 0.2 },
    marguerite: { stems: [6, 9], height: 55, size: 9, clump: 46, stemLeaves: 3, stemLeafSize: 0.8, basal: 4 },
  },
});

/**
 * Diente de león: una roseta chata de hojas runcinadas y escapos huecos sin hojas, cada uno con un
 * capítulo. En la misma mata hay cabezas abiertas y relojes, en escapos más altos (el escapo se
 * alarga al madurar el fruto). La variedad `clock` es la mata ya pasada: casi todo relojes.
 */
export const dandelion = wildSpecies({
  flower: DANDELIONS,
  base: {
    stems: [3, 6], height: 42, size: 11, lean: 0.28, sag: 0.35, lift: 0.85, thickness: 1.3, leaf: LEAF.dandelion, basal: 12, leafSize: 32, basalLean: [1.25, 1.5], stemLeaves: 0,
    alternates: [{ flower: DANDELION_CLOCK, share: 0.3, height: 1.5, open: 0.06 }],
  },
  per: { clock: { height: 62, alternates: [{ flower: DANDELIONS.common, share: 0.2, height: 0.7 }] } },
});

/** Campanula: varas finísimas con un racimo laxo de campanas colgantes; hojas del tallo angostas. */
export const bellflower = wildSpecies({
  flower: BELLFLOWERS,
  base: {
    stems: [2, 4], height: 80, size: 9, lean: 0.2, sag: 0.6, lift: 0.4, thickness: 0.9, leaf: "lanceolate", basal: 4, leafSize: 16, stemLeaves: 3, stemLeafSize: 0.9,
    inflorescence: { kind: "raceme", count: [3, 5], length: 26, pedicel: [11, 7], angle: [0.75, 0.5], size: [1, 0.85], order: "up", span: 0.3, rise: 0.2 },
  },
});

/** Aciano: una planta gris y ramificada, con un capítulo al final de cada rama; hojas lineales. */
export const cornflower = wildSpecies({
  flower: CORNFLOWERS,
  base: {
    stems: [1, 3], height: 80, size: 9, lean: 0.12, sag: 0.3, lift: 0.75, thickness: 1.1, leaf: LEAF.cornflower, basal: 4, leafSize: 30, stemLeaves: 5, stemLeafSize: 0.7,
    inflorescence: { kind: "corymb", count: [3, 5], length: 34, pedicel: [16, 8], angle: [0.6, 0.3], order: "up", span: 0.4 },
  },
  leaves: grey(0.45),
});

/**
 * Trébol: el blanco, rastrero, con hojas de tres folíolos en pecíolos largos que salen del suelo y
 * cabezuelas en pedúnculos algo más altos; el rojo, erguido, con hojas en el tallo.
 */
export const clover = wildSpecies({
  flower: CLOVERS,
  base: { stems: [5, 8], height: 26, size: 7, lean: 0.22, sag: 0.3, lift: 0.9, thickness: 0.8, leaf: LEAF.clover, basal: 16, leafSize: 11, basalLean: [0.55, 1.25], stemLeaves: 0, clump: 54 },
  per: { red: { stems: [3, 5], height: 46, size: 8.5, thickness: 1.1, basal: 7, leafSize: 14, stemLeaves: 2, stemLeafSize: 1, clump: 34 } },
});

/* ─── las chilenas ──────────────────────────────────────────────────────────── */

/** Alstroemeria: varas con hojas torcidas a lo largo y una umbela de trompetas en la punta. */
export const alstroemeria = wildSpecies({
  flower: ALSTROEMERIAS,
  base: {
    stems: [3, 5], height: 100, size: 11, lean: 0.1, sag: 0.3, lift: 0.8, thickness: 1.5, leaf: LEAF.alstroemeria, basal: 0, leafSize: 22, stemLeaves: 7, stemLeafSize: 1,
    inflorescence: { kind: "umbel", count: [4, 7], length: 16, cap: 0.85, order: "out", span: 0.3 },
  },
});

/** Añañuca: uno a tres escapos desnudos con una umbela de embudos; casi sin hojas al florecer. */
export const ananuca = wildSpecies({
  flower: ANANUCAS,
  base: {
    stems: [1, 3], height: 60, size: 13, lean: 0.08, sag: 0.2, lift: 0.85, thickness: 1.6, leaf: LEAF.ribbon, basal: 2, leafSize: 38, basalLean: [0.9, 1.3], stemLeaves: 0,
    inflorescence: { kind: "umbel", count: [3, 5], length: 11, cap: 0.75, order: "out", span: 0.2 },
  },
});

/** Topa-topa, capachito: una mata baja de hojas rugosas con corimbos de zapatitos que abren por pisos. */
export const calceolaria = wildSpecies({
  flower: CALCEOLARIAS,
  base: {
    stems: [3, 5], height: 46, size: 6, lean: 0.14, sag: 0.3, lift: 0.75, thickness: 1.2, leaf: LEAF.calceolaria, basal: 6, leafSize: 20, stemLeaves: 3, stemLeafSize: 0.8,
    inflorescence: { kind: "corymb", count: [8, 12], length: 16, pedicel: [7, 4], angle: [0.8, 0.45], order: "up", span: 0.35 },
  },
});

/**
 * Chagual: una roseta de hojas en cinta, grises y espinosas, y una vara leñosa cubierta de brácteas
 * con una panícula piramidal: cada rama lleva sus flores en la mitad de abajo y termina en una punta
 * sin flores (la percha de los pájaros). Real: vara de 2–3 m; aquí, la página.
 */
export const chagual = wildSpecies({
  flower: PUYAS,
  base: {
    stems: 1, height: 250, size: 11, lean: 0.04, sag: 0.08, lift: 0.95, thickness: 5, leaf: LEAF.puya, basal: 42, leafSize: 105, basalLean: [0.45, 1.45], stemLeaves: 8, stemLeafSize: 0.14,
    inflorescence: { kind: "panicle", branches: 18, count: 90, length: 130, pedicel: [34, 10], angle: [1.25, 0.7], order: "up", span: 0.45, rise: 0.7, branchTip: 0.45 },
    open: 0.55, bend: { bend: 0.15, sway: 2 },
  },
  per: { alpestris: { height: 270 } },
});

/** Azulillo: hojas como pasto y una vara delgada con una panícula rala de estrellas azules. */
export const pasithea = wildSpecies({
  flower: { blue: PASITHEA },
  base: {
    stems: [1, 3], height: 100, size: 6, lean: 0.1, sag: 0.35, lift: 0.8, thickness: 0.9, leaf: LEAF.ribbon, basal: 8, leafSize: 48, basalLean: [0.35, 0.9], stemLeaves: 0,
    inflorescence: { kind: "panicle", branches: 5, count: 15, length: 55, pedicel: [12, 6], angle: [0.85, 0.55], order: "up", span: 0.4 },
  },
});

/* ─── el copihue ────────────────────────────────────────────────────────────── */

export interface CopihueOptions extends VineOptions {
  variety?: string;
  scale?: number;
}

/**
 * Copihue: una enredadera voluble de hojas acorazonadas, coriáceas y brillantes, con campanas
 * colgantes en las axilas; sobre la enredadera de siempre (`vine`), que florece con su genoma.
 */
export const copihue: WildFlower<CopihueOptions> = Object.assign(
  (o: CopihueOptions = {}): Species => {
    const { variety, scale = 1, ...rest } = o;
    const flower = (variety && COPIHUES[variety]) || COPIHUES.red;
    return vine({
      leaf: LEAF.copihue, leafSize: 12 * scale, blossoms: 0.16, flowerSize: 19 * scale, strands: 0.35, strandLength: 80 * scale, drape: 0.25, length: 0.6, tendrils: 0,
      ...rest, flower,
    });
  },
  { varieties: Object.keys(COPIHUES) as readonly string[] },
);

/* ─── los prados ────────────────────────────────────────────────────────────── */

/** Una especie de un prado: su genoma, cuánto abunda, su altura y su flor. */
export interface MeadowEntry {
  flower: FlowerSpec;
  /** Cuánto abunda, relativo a las demás. */
  weight: number;
  /** Altura de la vara, en px. */
  height: number;
  /** Tamaño de la flor, en px. */
  size: number;
  inflorescence?: InflorescenceSpec;
  /** Hojas al pie, en roseta (el diente de león, el trébol), en vez de en la vara. */
  rosette?: boolean;
}

/**
 * Las especies de cada prado y su proporción (flores-especies.md §2: amapolas y acianos sobre el
 * pasto, margaritas y milenrama a media altura, trébol y diente de león abajo; §3 y el desierto
 * florido: añañucas que cubren el suelo, azulillos y alstroemerias entre ellas, capachitos bajos).
 */
export const MEADOWS: Record<string, MeadowEntry[]> = {
  wild: [
    { flower: POPPIES.red, weight: 1.3, height: 78, size: 10 },
    { flower: CORNFLOWERS.blue, weight: 0.7, height: 72, size: 6.5 },
    { flower: DAISIES.common, weight: 1.2, height: 54, size: 7 },
    { flower: YARROWS.white, weight: 0.5, height: 52, size: 2.4, inflorescence: { kind: "corymb", count: [9, 13], length: 9, pedicel: [9, 4], angle: [0.75, 0.3], order: "out", span: 0.25 } },
    { flower: BUTTERCUP, weight: 0.9, height: 48, size: 5.5 },
    { flower: BELLFLOWERS.blue, weight: 0.4, height: 50, size: 5.5, inflorescence: { kind: "raceme", count: [2, 3], length: 10, pedicel: [6, 4], angle: [0.7, 0.5], order: "up", span: 0.25 } },
    { flower: CLOVERS.white, weight: 0.8, height: 17, size: 5, rosette: true },
    { flower: CLOVERS.red, weight: 0.4, height: 26, size: 6, rosette: true },
    { flower: DANDELIONS.common, weight: 0.7, height: 22, size: 7, rosette: true },
    { flower: DANDELION_CLOCK, weight: 0.3, height: 32, size: 7, rosette: true },
  ],
  chilean: [
    { flower: ANANUCAS.fuchsia, weight: 1.4, height: 40, size: 9, inflorescence: { kind: "umbel", count: [2, 4], length: 7, cap: 0.75, order: "out", span: 0.2 } },
    { flower: ANANUCAS.yellow, weight: 0.4, height: 36, size: 9, inflorescence: { kind: "umbel", count: [2, 3], length: 7, cap: 0.75, order: "out", span: 0.2 } },
    { flower: PASITHEA, weight: 0.8, height: 70, size: 4.5, inflorescence: { kind: "panicle", branches: 4, count: 8, length: 26, pedicel: [8, 4], angle: [0.85, 0.55], order: "up", span: 0.4 } },
    { flower: ALSTROEMERIAS.ligtu, weight: 0.7, height: 60, size: 7.5, inflorescence: { kind: "umbel", count: [3, 5], length: 10, cap: 0.85, order: "out", span: 0.3 } },
    { flower: CALCEOLARIAS.spotted, weight: 0.6, height: 32, size: 4.5, inflorescence: { kind: "corymb", count: [4, 7], length: 10, pedicel: [7, 3], angle: [0.8, 0.4], order: "up", span: 0.3 } },
  ],
};

export interface WildMeadowOptions {
  /** Qué prado: "wild" (silvestre, por omisión), "chilean" (el desierto florido), o una lista propia. */
  mix?: "wild" | "chilean" | MeadowEntry[];
  /** Varas por px de borde. Por omisión, 0,07. */
  density?: number;
  /** Escala de las alturas y las flores. */
  scale?: number;
  /** Pasto entre las flores. Por omisión, sí. */
  grass?: boolean;
  /** Fondo de la franja en que crecen, en veces su alto. Por omisión, 0,6. */
  depth?: number;
  /** De lejos o de cerca: "auto" (por el tamaño en pantalla) o "card" (siempre tarjetas: un prado de miles). */
  lod?: "auto" | "card";
  /** Si sigue floreciendo después de crecer (reloj de flores por segundo): unas se van y otras abren. */
  bloomSpeed?: number;
  colors?: ColorOverride;
  bend?: Partial<BendParams>;
}

/**
 * Un prado mezclado: a lo largo de un borde, varas de muchas especies en **manchas** (las de una
 * especie juntas, con algunas sueltas entre las otras, como en un prado de verdad: van Muijden 2017),
 * cada una con su altura, su flor y su inflorescencia; pasto entre ellas. Las flores abren a lo largo
 * del crecimiento: al terminar hay botones, flores y algunas ya pasadas (una amapola dura un día).
 */
export function wildMeadow(o: WildMeadowOptions = {}): Species {
  const list = Array.isArray(o.mix) ? o.mix : MEADOWS[o.mix ?? "wild"];
  const S = o.scale ?? 1;
  const specs = list.map((e) => (o.lod === "card" ? { ...e.flower, lod: "card" as const } : e.flower));
  const H = Math.max(...list.map((e) => e.height)) * S;
  const total = list.reduce((a, e) => a + e.weight, 0);
  const cum: number[] = [];
  list.reduce((a, e) => { cum.push((a + e.weight) / total); return a + e.weight; }, 0);
  return {
    kind: "flowers",
    reach: H * 1.5 + 30,
    bloomSpeed: o.bloomSpeed,
    bend: { ...DEFAULT_BEND, bend: 0.45, sway: 5, swayTrunk: 3.4, damping: 0.26, stiffness: 1, ...o.bend },
    leaf: { ...DEFAULT_LEAF, flutter: 0.35 },
    look: (p: Palette) => ({
      stems: o.colors?.stems ?? [p.stem, ...p.grass],
      leaves: o.colors?.leaves ?? p.grass,
      flowers: o.colors?.flowers ?? p.flowers,
      pollen: o.colors?.pollen ?? p.pollen,
      leaf: LEAVES.strap as LeafSpec,
      blades: o.grass === false ? undefined : 1,
      blooms: specs,
    }),
    grow(ctx: GrowContext): Grown {
      const r = ctx.rng;
      const b = new SkeletonBuilder(ctx.z);
      const pins: Pin[] = [];
      const band = bandOf(ctx, H * 0.7, o.depth ?? 0.6);
      const cx = { solids: ctx.solids, zMin: band.lo, up: [ctx.ux, ctx.uy, 0] as [number, number, number] };
      // la fase de las manchas: otra en cada borde
      const ph = (ctx.at * 97.3) % 1 * 10;
      eachAlongEdge(ctx, o.density ?? 0.07, (t, x, y) => {
        // la especie: un ruido lento a lo largo del borde (manchas) con algo de azar (mezcla)
        const v = 0.5 + 0.32 * Math.sin(t * 9.1 + ph) + 0.18 * Math.sin(t * 23.7 + 1.3 + ph) + (r() - 0.5) * 0.4;
        const u = Math.min(0.999, Math.max(0, v));
        let g = cum.findIndex((c) => u < c);
        if (g < 0) g = list.length - 1;
        const e = list[g];
        const z = band.at(r());
        const root = b.node(x, y, -1, 0, 0, 0, z);
        pins.push({ node: root, side: ctx.side, t, off: 0 });
        const h = e.height * S * range(r, 0.75, 1.15);
        const lean = gauss(r, 0.12);
        const birth0 = r() * 0.3;
        const sgn = Math.abs(lean) > 0.03 ? Math.sign(lean) : r() < 0.5 ? -1 : 1;
        const psi = band.flat ? (sgn > 0 ? 0 : Math.PI) : (sgn > 0 ? 0 : Math.PI) + sgn * gauss(r, 0.9);
        const segs = Math.max(3, Math.min(7, Math.round(h / 8)));
        const phi = elastica(segs, varied({ lean: Math.abs(lean) + 0.06, settle: 0.5, sag: 0.4, load: 0.7, taper: 0.5, lift: 0.75, liftFrom: 0.45 }, r));
        const nodes = stalk(b, ctx, root, x, y, z, h, phi, psi, band.lo, 1 * Math.sqrt(S), 0, birth0);
        if (nodes.length < 2) return;
        const tip = nodes[nodes.length - 1], prev = nodes[nodes.length - 2];
        const d = [b.x(tip) - b.x(prev), b.y(tip) - b.y(prev), b.z(tip) - b.z(prev)];
        const dl = Math.hypot(d[0], d[1], d[2]) || 1;
        // abren repartidas en el crecimiento: al final, botones, flores y algunas pasadas
        const open = range(r, 0.5, 1.08);
        const I = e.inflorescence ? { ...e.inflorescence, length: (e.inflorescence.length ?? 0) * S, pedicel: e.inflorescence.pedicel && ([e.inflorescence.pedicel[0] * S, e.inflorescence.pedicel[1] * S] as [number, number]) } : { kind: "solitary" as const };
        growInflorescence(b, cx, tip, [d[0] / dl, d[1] / dl, d[2] / dl], I, { genome: g, spec: specs[g], size: e.size * S * range(r, 0.85, 1.15), open, birth: Math.max(birth0 + 0.1, open - 0.35), seed: r() * 1e9 }, r, 0.6, 0);
        // las hojas: en roseta al pie (el diente de león, el trébol) o una o dos en la vara
        if (e.rosette) {
          for (let q = 0, nq = 2 + Math.floor(r() * 3); q < nq; q++)
            b.leaf(root, (q % 2 ? 1 : -1) * range(r, 0.9, 1.4), e.height * S * range(r, 0.5, 0.8), range(r, 1.3, 1.8), Math.floor(r() * 4), birth0 + 0.05);
        } else {
          const k = Math.min(nodes.length - 2, 1 + Math.floor(r() * 2));
          b.leaf(nodes[k], (r() < 0.5 ? -1 : 1) * range(r, 0.5, 0.8), h * range(r, 0.22, 0.32), range(r, 1.4, 2), Math.floor(r() * 4), birth0 + 0.2);
        }
      });
      if (o.grass !== false) {
        eachAlongEdge(ctx, 0.3, (t, x, y) => {
          const z = band.at(r());
          const root = b.node(x, y, -1, 0, 0, 0, z);
          pins.push({ node: root, side: ctx.side, t, off: 0 });
          const lean = gauss(r, 0.25);
          const phi = elastica(4, varied({ lean: Math.abs(lean), settle: 1.5, sag: 0.3, taper: 0.85 }, r));
          const psi = band.flat ? (lean >= 0 ? 0 : Math.PI) : r() * Math.PI * 2;
          stalk(b, ctx, root, x, y, z, H * range(r, 0.18, 0.4), phi, psi, band.lo, 1.2, 1 + Math.floor(r() * 3), r() * 0.4);
        });
      }
      return { skeleton: b.build({ radius: "given" }), pins };
    },
  };
}
