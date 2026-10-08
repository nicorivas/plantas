/* Plantas de hoja grande: las hojas salen de la base (o a lo largo de un tallo) sobre
 * pecíolos largos que se arquean. Monstera, alocasia, calathea, banano, pilea, ficus.
 *
 * Lo que las hace parecer reales es la edad. Las hojas viejas están afuera y abajo: más
 * grandes, más maduras (en la Monstera, más cortadas), más oscuras y con más daño. Las
 * jóvenes están al centro, erguidas, chicas y claras; y la más nueva puede estar todavía
 * enrollada.
 */

import { segmentHitsAny } from "../core/geom";
import { gauss, range } from "../core/rng";
import { type LeafName, type LeafSpec, resolveLeaf } from "../leaves/spec";
import { type BendParams, DEFAULT_BEND } from "../physics/bend";
import { DEFAULT_LEAF, type LeafParams } from "../physics/leaves";
import { SkeletonBuilder } from "../skeleton";
import { elastica, varied } from "./elastica";
import { type ColorOverride, type GrowContext, type Grown, type Palette, type Pin, type Species, edgePoint } from "./types";

export interface RosetteOptions {
  leaf: LeafSpec | LeafName;
  /** Cuántas hojas. */
  count?: number;
  /** Largo típico de un pecíolo, en px. */
  height?: number;
  /** Largo de la lámina más grande, en px. */
  size?: number;
  /** Semiángulo del abanico de pecíolos, en radianes. */
  spread?: number;
  /** Cuánto se arquean los pecíolos hacia afuera y abajo, en radianes. */
  droop?: number;
  /**
   * En qué fracción del largo se endereza el pecíolo (elastica.ts): 0,3 sale abierto y sube
   * derecho, con un codo abajo; sin valor, no se endereza y sube inclinado.
   */
  settle?: number;
  /** El peso de la lámina en la punta, en pesos del pecíolo. Por omisión, 0,6. */
  load?: number;
  /** Cuánto vuelve la punta del pecíolo hacia arriba, de 0 a 1. Por omisión, 0,15. */
  lift?: number;
  /** Diferencia de curva entre los brotes, de 0 a 1. Por omisión, 0,3 (±30 %). */
  vary?: number;
  /** Cuánto cuelga la lámina respecto del pecíolo, en radianes. */
  hang?: number;
  /** Cuánto se arquea la lámina hacia el suelo a lo largo de su nervio, en radianes. */
  arch?: number;
  /** Qué tan grande sale la hoja más nueva, en fracción de la más vieja. Por omisión, 0,42. */
  youngSize?: number;
  /** Madurez media de 0 a 1: en la Monstera, cuántos cortes y agujeros. */
  maturity?: number;
  /** Alto de un tallo antes de las hojas (el pseudotallo del banano), en px. */
  stem?: number;
  /** Grosor del tallo, en px. */
  stemWidth?: number;
  /** El tallo verde, no de corteza (banano). */
  greenStem?: boolean;
  /** Hojas a lo largo del tallo en vez de en roseta (ficus lira). */
  along?: boolean;
  /**
   * Cuántos brotes: puntos de la tierra de los que nacen las hojas. Por omisión, uno por
   * hoja (una mata); uno solo si hay tallo.
   */
  shoots?: number;
  /** Ancho, en px, en que se reparten los brotes. Por omisión, el 70 % de la tierra del macetero. */
  clump?: number;
  /** Grosor del pecíolo en la base, en px. */
  petioleWidth?: number;
  /** La hoja más nueva, todavía enrollada. */
  unfurl?: boolean;
  colors?: ColorOverride;
  bend?: Partial<BendParams>;
  /** Cómo se mueven las hojas. */
  leafMotion?: Partial<LeafParams>;
}

export function rosette(o: RosetteOptions): Species {
  const spec = resolveLeaf(o.leaf, "elliptic");
  return {
    kind: "rosette",
    reach: (o.stem ?? 0) + (o.height ?? 120) + (o.size ?? 70) * 1.3 + 40,
    bend: { ...DEFAULT_BEND, bend: 0.32, sway: 3.2, swayTrunk: 1.5, damping: 0.3, stiffness: 1.4, ...o.bend },
    leaf: { ...DEFAULT_LEAF, flutter: 0.3, frequency: 7, ...o.leafMotion },
    look: (p: Palette) => ({
      stems: o.colors?.stems ?? [o.greenStem ? p.stem : p.bark, p.stem],
      leaves: o.colors?.leaves ?? p.leaves,
      flowers: o.colors?.flowers ?? p.flowers,
      pollen: o.colors?.pollen ?? p.pollen,
      leaf: spec,
    }),
    grow(ctx: GrowContext): Grown {
      const b = new SkeletonBuilder(ctx.z);
      const pins: Pin[] = [];
      growRosette(o, ctx, b, pins);
      return { skeleton: b.build({ radius: "given" }), pins };
    },
  };
}

/** Un brote de una mata: su raíz en la tierra, su tallo (si tiene) y la punta del tallo. */
export interface RosetteShoot { off: number; root: number; top: number; trunk: number[] }

/**
 * Hace crecer una roseta dentro de un esqueleto ajeno: así las especies que son una roseta
 * con algo más (las espatas del espatifilo, la flor de la Strelitzia, la estípula del gomero)
 * le agregan lo suyo. Devuelve los brotes.
 */
export function growRosette(o: RosetteOptions, ctx: GrowContext, b: SkeletonBuilder, pins: Pin[]): RosetteShoot[] {
  const n = Math.max(1, o.count ?? 8);
  const H = o.height ?? 120;
  const size = o.size ?? 70;
  const spread = o.spread ?? 1.1;
  const droop = o.droop ?? 0.7;
  const hang = o.hang ?? 0.5;
  const stem = o.stem ?? 0;
  const settle = o.settle ?? Infinity;
  const load = o.load ?? 0.6;
  const lift = o.lift ?? 0.15;
  const vary = o.vary ?? 0.3;
  const r = ctx.rng;
  const { ux, uy } = ctx;
  const px = -uy, py = ux;
  const up = Math.atan2(uy, ux);
  const A = ctx.anchor;
  const edgeLen = A ? (ctx.side % 2 === 0 ? A.w : A.h) : 0;

  // Los brotes: una planta en maceta es una mata, no un abanico que sale de un
  // punto. Los brotes se reparten en el ancho de la tierra; de cada uno salen una o
  // más hojas. Las especies de un solo tallo (pilea, banano, ficus) tienen un brote.
  const nShoots = Math.max(1, Math.min(n, o.shoots ?? (stem > 0 ? 1 : n)));
  const clump = nShoots === 1 ? 0 : o.clump ?? Math.min(edgeLen > 0 ? edgeLen * 0.7 : Infinity, H * 0.35);
  const shoots: RosetteShoot[] = [];
  for (let k = 0; k < nShoots; k++) {
    const off = nShoots === 1 ? 0 : (k / (nShoots - 1) - 0.5) * clump + gauss(r, clump * 0.06);
    const t = edgeLen > 0 ? Math.max(0, Math.min(1, ctx.at + off / edgeLen)) : ctx.at;
    const [bx, by] = A ? edgePoint(A, ctx.side, t, 0) : [ctx.x + px * off, ctx.y + py * off];
    const root = b.node(bx, by, -1, 0, stem ? (o.stemWidth ?? 6) / 2 : 1.2);
    pins.push({ node: root, side: ctx.side, t, off: 0 });
    // el tallo, si hay: recto, con un leve vaivén, afinándose
    const trunk = [root];
    if (stem > 0) {
      const segs = Math.max(2, Math.round(stem / 8));
      const w0 = (o.stemWidth ?? 6) / 2;
      const lean = gauss(r, 0.04) + (clump ? (off / clump) * 0.25 : 0);
      for (let q = 1; q <= segs; q++) {
        const prev = trunk[q - 1];
        const f = q / segs;
        const x = bx + ux * stem * f + px * (lean * stem * f + Math.sin(f * 3) * 1.5);
        const y = by + uy * stem * f + py * (lean * stem * f + Math.sin(f * 3) * 1.5);
        if (segmentHitsAny(b.x(prev), b.y(prev), x, y, ctx.solids, 1.5)) break;
        trunk.push(b.node(x, y, prev, f * 0.3, w0 * (1 - 0.35 * f), 0));
      }
    }
    shoots.push({ off, root, top: trunk[trunk.length - 1], trunk });
  }
  // las hojas viejas, en los brotes de afuera; las nuevas, en los del centro
  const order = shoots.map((_, k) => k).sort((a, c) => Math.abs(shoots[c].off) - Math.abs(shoots[a].off));

  for (let k = 0; k < n; k++) {
    // k = 0 la más vieja; la última, la más nueva
    const age = n === 1 ? 1 : 1 - k / (n - 1);
    const sh = shoots[order[Math.min(nShoots - 1, Math.floor((k * nShoots) / n))]];
    const side = sh.off !== 0 ? Math.sign(sh.off) : k % 2 === 0 ? 1 : -1;
    const unfurling = o.unfurl && k === n - 1;
    const trunk = sh.trunk;
    const from = o.along && trunk.length > 2
      ? trunk[Math.min(trunk.length - 1, Math.round((0.35 + 0.65 * (1 - age)) * (trunk.length - 1)))]
      : sh.top;
    // casi derechos: se inclinan según dónde nacen y cuán viejos son, no más
    const theta = (clump ? (sh.off / (clump / 2)) * spread * 0.3 : 0)
      + side * spread * (0.12 + 0.6 * age) * range(r, 0.7, 1.15) + gauss(r, 0.04);
    // una cúpula: las nuevas, al centro, en tallos largos; las viejas, afuera, en
    // tallos cortos y abiertos, casi sobre el borde del macetero
    const P = (o.along ? H : H * range(r, 0.78, 1.05) * (1 - 0.48 * age)) * (unfurling ? 0.9 : 1);
    const segs = Math.max(3, Math.round(P / 9));
    const outward = Math.sign(theta) || side;
    // la curva del pecíolo (elastica.ts): sale inclinado, se endereza en `settle` y cede
    // al peso de la lámina; las viejas, más abiertas, ceden más. Si se endereza, la base
    // sale más abierta, para que la hoja llegue igual de lejos
    const Lc = settle * (0.7 + 0.6 * age);
    const reachOf = Number.isFinite(Lc) ? Lc * (1 - Math.exp(-1 / Lc)) : 1;
    const curve = elastica(segs, varied({
      lean: Math.min(1.35, Math.abs(theta) / reachOf), settle: Lc,
      // `sag` es lo que caería un tallo horizontal; un pecíolo de 20–40° carga la mitad de
      // brazo o menos: con ×3 el arco de las viejas queda como el de antes de la curva elástica
      sag: droop * (0.15 + 0.85 * age) * 3, load, taper: 0.4, lift, liftFrom: 0.5,
    }, r, vary));
    let ang = up;
    let node = from, x = b.x(from), y = b.y(from);
    const birth0 = 0.1 + 0.7 * (1 - age) * range(r, 0.9, 1.05);
    const w0 = (o.petioleWidth ?? 1.8) / 2 * (0.7 + 0.3 * age);
    let made = 0;
    for (let q = 1; q <= segs; q++) {
      const t = q / segs;
      ang = up + outward * curve[q - 1];
      const nx = x + Math.cos(ang) * (P / segs), ny = y + Math.sin(ang) * (P / segs);
      if (segmentHitsAny(x, y, nx, ny, ctx.solids, 1.5)) break;
      node = b.node(nx, ny, node, Math.min(1, birth0 + 0.12 * t), w0 * (1 - 0.4 * t) + 0.3, 1);
      x = nx; y = ny; made++;
    }
    if (!made) continue;
    // la lámina se abre hacia afuera desde el extremo del pecíolo
    const tipDir = ang;
    // el sentido de giro que lleva la dirección del pecíolo hacia el suelo
    const towardDown = Math.sign(-uy * Math.cos(tipDir) + ux * Math.sin(tipDir)) || side;
    const rel = towardDown * hang * (0.5 + 0.5 * age) * range(r, 0.7, 1.2);
    const ys = o.youngSize ?? 0.42;
    const L = size * (ys + (1 - ys) * age) * range(r, 0.85, 1.1) * (unfurling ? 0.55 : 1);
    const maturity = unfurling ? 0 : Math.max(0, Math.min(1, (o.maturity ?? 0.8) * (0.2 + 1.0 * age) + gauss(r, 0.08)));
    const arch = unfurling ? 0 : towardDown * (o.arch ?? 0.3) * (0.4 + 0.6 * age) * range(r, 0.8, 1.2);
    b.leaf(node, unfurling ? gauss(r, 0.1) : rel, L, unfurling ? 0.2 : range(r, 0.9, 1.1), Math.floor(r() * 4), Math.min(1, birth0 + 0.15), age, maturity, arch);
  }
  return shoots;
}

type Preset = Partial<Omit<RosetteOptions, "leaf">> & { leaf?: LeafSpec | LeafName };

/**
 * Costilla de Adán: hojas cortadas y agujereadas, más cuanto más adulta; pecíolos que ceden a
 * la lámina y levantan la punta. Sin `settle`: con él la base salía más abierta y los pecíolos
 * quedaban como rayos rectos en V (se vio en la landing).
 */
export const monstera = (o: Preset = {}) =>
  rosette({ leaf: "monstera", count: 9, shoots: 4, height: 230, size: 100, spread: 0.65, droop: 0.3, hang: 0.8, maturity: 0.9, petioleWidth: 2.4, unfurl: true, lift: 0.25, ...o });

/** Alocasia: pecíolos que salen abiertos y se enderezan (un codo abajo), láminas en flecha que cuelgan con la punta hacia abajo. */
export const alocasia = (o: Preset = {}) =>
  rosette({ leaf: "alocasia", count: 6, shoots: 3, height: 190, size: 95, spread: 0.45, droop: 0.15, hang: 2.1, arch: 0.2, petioleWidth: 3, settle: 0.4, lift: 0.3, ...o });

/** Calathea: hojas dibujadas, de envés morado, que se abren desde el centro. */
export const calathea = (o: Preset = {}) =>
  rosette({ leaf: "calathea", count: 16, height: 125, size: 70, youngSize: 0.7, spread: 0.6, droop: 0.12, hang: 0.75, arch: 0.35, petioleWidth: 1.4, ...o });

/** Banano: un pseudotallo y hojas enormes que se arquean y se rasgan. */
export const banana = (o: Preset = {}) =>
  rosette({ leaf: "banana", count: 7, stem: 230, stemWidth: 14, greenStem: true, height: 60, size: 180, spread: 0.85, droop: 0.9, hang: 0.1, arch: 1.1, petioleWidth: 3, ...o });

/** Pilea: monedas sobre pecíolos finos que salen en todas direcciones. */
export const pilea = (o: Preset = {}) =>
  rosette({ leaf: "pilea", count: 14, height: 80, size: 32, spread: 1.3, droop: 0.25, hang: 1.2, petioleWidth: 0.8, stem: 18, stemWidth: 3, ...o });

/** Ficus lira: un tallo con hojas grandes y onduladas a lo largo. */
export const fiddleLeaf = (o: Preset = {}) =>
  rosette({ leaf: "fiddle", count: 10, along: true, stem: 170, stemWidth: 4, height: 12, size: 62, spread: 1.25, droop: 0.2, hang: 0.55, petioleWidth: 1.6, ...o });

// — t2: plantas de hoja de color —
// Las proporciones vistas de perfil salen de `referencias/hojas-y-nervaduras.md` (NCSU, RHS,
// patentes): una fitonia es una mata baja y tupida, una maranta abre sus hojas casi
// horizontales, un anthurium y una alocasia cuelgan las láminas de pecíolos erguidos.

/** Fitonia: mata baja y tupida de hojas chicas, de venas blancas (o rojas, con `leaf: "fittoniaRed"`). */
export const fittonia = (o: Preset = {}) =>
  rosette({ leaf: "fittonia", count: 22, shoots: 7, height: 42, size: 34, youngSize: 0.6, spread: 1.15, droop: 0.45, hang: 0.9, arch: 0.15, petioleWidth: 0.9, ...o });

/** Maranta: hojas que se abren casi horizontales, con la llama clara y las venas rojas. */
export const maranta = (o: Preset = {}) =>
  rosette({ leaf: "maranta", count: 11, shoots: 5, height: 70, size: 58, youngSize: 0.65, spread: 1.0, droop: 0.5, hang: 1.05, arch: 0.15, petioleWidth: 1.1, ...o });

/** Anthurium clarinervium: pocas hojas de terciopelo que cuelgan casi verticales de pecíolos erguidos. */
export const anthurium = (o: Preset = {}) =>
  rosette({ leaf: "anthurium", count: 5, shoots: 2, height: 135, size: 80, youngSize: 0.5, spread: 0.5, droop: 0.15, hang: 2.0, arch: 0.08, petioleWidth: 2, settle: 0.5, ...o });

/** Caladio: flechas rosadas de borde verde sobre pecíolos largos. */
export const caladium = (o: Preset = {}) =>
  rosette({ leaf: "caladium", count: 8, shoots: 4, height: 135, size: 66, youngSize: 0.6, spread: 0.6, droop: 0.2, hang: 1.7, arch: 0.15, petioleWidth: 1.6, settle: 0.5, ...o });

/** Begonia rex: hojas grandes y oblicuas, bajas, que se abren hacia los lados. */
export const begonia = (o: Preset = {}) =>
  rosette({ leaf: "begoniaRex", count: 7, shoots: 3, height: 70, size: 78, youngSize: 0.5, spread: 0.9, droop: 0.35, hang: 1.2, arch: 0.1, petioleWidth: 2, ...o });

/** Philodendron 'Birkin': un tallo corto con las hojas rayadas apiñadas a lo largo. */
export const birkin = (o: Preset = {}) =>
  rosette({ leaf: "birkin", count: 9, along: true, stem: 60, stemWidth: 4, greenStem: true, height: 26, size: 60, spread: 0.9, droop: 0.2, hang: 0.6, petioleWidth: 1.6, ...o });

/** Peperomia sandía: hojas peltadas plateadas sobre pecíolos que se abren en cúpula. */
export const peperomia = (o: Preset = {}) =>
  rosette({ leaf: "peperomia", count: 11, shoots: 5, height: 80, size: 44, youngSize: 0.6, spread: 0.85, droop: 0.3, hang: 1.0, arch: 0.05, petioleWidth: 1.3, ...o });

/** Coleus: un tallo con hojas opuestas a lo largo, chartreuse y magenta. */
export const coleus = (o: Preset = {}) =>
  rosette({ leaf: "coleus", count: 12, along: true, stem: 110, stemWidth: 3.5, greenStem: true, height: 14, size: 46, spread: 1.3, droop: 0.25, hang: 0.5, petioleWidth: 1.2, ...o });

/** Syngonium: flechas verdes con crema en las venas, en una mata. */
export const syngonium = (o: Preset = {}) =>
  rosette({ leaf: "syngonium", count: 10, shoots: 5, height: 105, size: 56, youngSize: 0.55, spread: 0.75, droop: 0.25, hang: 1.1, arch: 0.15, petioleWidth: 1.3, ...o });

/** Tradescantia zebrina: tallos que se arquean sobre el borde del macetero, con hojas rayadas de plata. */
export const tradescantia = (o: Preset = {}) =>
  rosette({ leaf: "tradescantia", count: 16, shoots: 6, height: 62, size: 30, youngSize: 0.7, spread: 1.2, droop: 0.9, hang: 0.5, arch: 0.1, petioleWidth: 1.1, greenStem: true, ...o });
