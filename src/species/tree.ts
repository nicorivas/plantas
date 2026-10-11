/* Árboles y arbustos: los que crecen por colonización del espacio, en 3D.
 *
 * El pie nace bajo el centro de la copa, apartado de la pared lo que mide el fondo de la copa,
 * y el tronco sube derecho: así las ramas madre salen alrededor de él en todas direcciones.
 * Con el pie cerca de la pared y la copa adelante, la copa era un abanico que crecía solo hacia
 * quien mira (informes/2026-10-11-arboles/diagnostico.md). Si un macetero fija el pie más
 * atrás, el tronco se inclina hacia afuera mientras sube y la pared recorta la copa de atrás,
 * como en un árbol contra un muro. La copa es un volumen de profundidad `depth` veces su ancho, y
 * las hojas salen alrededor de cada ramita (filotaxis) mirando hacia la luz de arriba y de
 * adelante, cada una con la inclinación de su especie.
 */

import { type Box, insideAny3, segmentHitsAny3, wrapAngle } from "../core/geom";
import { type Vec3, norm } from "../core/quat";
import { type Rng, gauss, range } from "../core/rng";
import { type BendParams, DEFAULT_BEND } from "../physics/bend";
import { DEFAULT_LEAF, type LeafParams } from "../physics/leaves";
import { type Crown, SkeletonBuilder, crownShell } from "../skeleton";
import { CHERRY } from "../flowers/catalog";
import { unitReach } from "../flowers/inflorescence";
import type { FlowerSpec } from "../flowers/spec";
import { isDark, mix } from "../core/color";
import { type BarkName, type BarkSpec, barkLook, resolveBark } from "../render/bark";
import { type Architecture, type CrownShape, type Frame, growScaffolds, sag, sowCrown, stemTones } from "./architecture";
import { colonize, smooth, sowEllipse } from "./colonize";
import { freeDistance, lightAt } from "./light";
import { TwigBuilder, freeRadius, twigDir } from "./twigs";
import { DIVERGENCE, LEAF_ANGLES, type LeafAim, aimLeaf, branchDir } from "./phyllotaxis";
import { type LeafName, type LeafSpec, resolveLeaf } from "../leaves/spec";
import { type BarkLook, type ColorOverride, type GrowContext, type Grown, type Palette, type Pin, type Species, edgePoint } from "./types";

export interface TreeOptions {
  /** Alto total en px, de la base a la copa. */
  height?: number;
  /** Ancho de la copa en px. */
  width?: number;
  crown?: CrownShape;
  /** Largo de cada segmento. Por omisión crece con el alto, para que un gigante no tenga diez veces más nodos. */
  step?: number;
  /** Multiplica la cantidad de atractores: más denso, más ramas. */
  density?: number;
  /** Hasta dónde ve una rama la luz, en segmentos. Más corto, más ramificado. */
  influence?: number;
  /** A qué distancia una rama consume la luz, en segmentos. Más corto, más ramitas. */
  kill?: number;
  leafSize?: number;
  /** Probabilidad de hoja en cada nodo elegible, de 0 a 1. */
  foliage?: number;
  /** El genoma de las hojas: un nombre ("maple", "oak", "birch", "ginkgo"…) o uno propio. */
  leaf?: LeafSpec | LeafName;
  /** Fracción de puntas con flor, de 0 a 1. Un cerezo. */
  blossoms?: number;
  /** El genoma de esas flores (flowers/spec.ts). Por omisión, la flor del cerezo (`CHERRY`). */
  bloom?: FlowerSpec;
  /** Multiplica el grosor del tronco. */
  trunk?: number;
  /** Esbeltez: alto sobre diámetro del tronco (`H/D`). Un árbol de jardín, 25 a 45. */
  slender?: number;
  /** Exponente de la regla de Leonardo (Δ, entre 1,8 y 2,3 en las especies medidas). */
  leonardo?: number;
  /** La corteza: un nombre ("oak", "birch", "plane"…) o una propia. */
  bark?: BarkSpec | BarkName;
  /** Fuste limpio: fracción del alto bajo la primera rama. */
  bole?: number;
  /** El tronco llega a la punta (coníferas) en vez de abrirse en horquetas. */
  excurrent?: boolean;
  /** Ángulo de las ramas madre con el tronco, abajo y arriba, en grados. */
  angles?: [number, number];
  /** Niveles de ramas madre, y cuántas por nivel. */
  scaffolds?: number;
  /** Giro entre ramas madre seguidas alrededor del tronco, en grados (137,5 en casi todas las copas). */
  divergence?: number;
  whorl?: number;
  /** Decurrente: en cuántas ramas gruesas se abre el tronco, y su ángulo con la vertical (grados, de–a). */
  forks?: number;
  forkAngle?: [number, number];
  /** Dónde termina el tronco de un decurrente, en fracción de la copa sobre su base. Por omisión, 0,32. */
  trunkTop?: number;
  /**
   * Reiteración, de 0 a 1: qué parte de la copa va en cúpulas propias de las ramas gruesas (un
   * roble viejo es una copa de copas, abollada). Por omisión, 0: una sola copa lisa.
   */
  reiteration?: number;
  /** Cuánto bajan las ramas largas por su peso (radianes en el largo del radio de la copa). */
  droop?: number;
  /** Cuánto vuelven las puntas hacia la luz; negativo, cuelgan. */
  upturn?: number;
  /** Zigzag simpodial de las ramitas, en radianes. */
  zigzag?: number;
  /** Tronco torcido, de 0 a 1 (el olivo). */
  gnarl?: number;
  /** Ramitas colgantes desde las puntas (abedul, quillay): fracción de puntas y largo en segmentos. */
  pendulous?: { fraction: number; length: [number, number] };
  /** Las hojas también a lo largo de las ramas, no solo cerca de las puntas (araucaria). */
  clothed?: boolean | number;
  /** Hojas de otoño. */
  autumn?: boolean;
  /** Hojas del verde de las agujas de la paleta (pinos, araucaria, ciprés). */
  needles?: boolean;
  /** Agujas por nodo cuando la hoja es una aguja. */
  tuft?: number;
  /** Probabilidad por segundo de que una hoja se suelte con viento unitario. */
  shed?: number;
  /** Segundos que tarda en volver a crecer una hoja caída. 0 = no vuelve. */
  regrow?: number;
  colors?: ColorOverride;
  bend?: Partial<BendParams>;
  /** Cómo se mueven las hojas. */
  leafMotion?: Partial<LeafParams>;
  /**
   * Profundidad de la copa, en fracción de su ancho (kz, 0,9 por omisión: casi redonda vista
   * desde arriba). Con un tope de 240 px de medio fondo (`MAX_HALF_DEPTH`): en un gigante, el
   * fondo proporcional pasaba de 700 px, y la sombra de la copa caería lejos sobre la página. En el
   * escenario de una vista (`Garden.view`) no hay página y no hay tope.
   */
  depth?: number;
  /**
   * Inclinación de las hojas: (μ, ν) de la beta de De Wit para el ángulo de la lámina con la
   * horizontal (`LEAF_ANGLES`: `beech` 18°, `oak` 27°, `birch` 56°, `hanging` el eucalipto).
   */
  leafAngles?: readonly [number, number];
  /** Divergencia entre hojas seguidas de una ramita, en grados: 137,5 en espiral, 180 en dos filas (haya). */
  phyllotaxis?: number;
  /** Racimos de hojas al final de las ramas (solo los dibuja el 3D); `false`, sin racimos. */
  clusters?: ClusterOptions | false;
  /**
   * Los verdes de la copa desde la paleta del jardín (así siguen al tema), cuando los de la
   * paleta no son los de la especie: el verde casi negro de un ciprés. `colors.leaves` gana.
   */
  leafColors?: (p: Palette) => string[];
}

/** La arquitectura por omisión de cada copa (referencias/arboles-y-tallos.md, §4). */
const CROWNS: Record<CrownShape, Omit<Architecture, "shape" | "forkLow" | "forkHigh" | "reiteration"> & { w: number }> = {
  round: { w: 0.85, bole: 0.26, crownBase: 0.3, excurrent: false, angleLow: 62, angleHigh: 32, scaffolds: 6, whorl: 1, divergence: 137.5, reach: 0.95, rise: 0.0035, droop: 0.6, upturn: 0.6, zigzag: 0.07, forks: 2 },
  spreading: { w: 1.2, bole: 0.2, crownBase: 0.26, excurrent: false, angleLow: 72, angleHigh: 42, scaffolds: 6, whorl: 1, divergence: 140, reach: 1, rise: 0.003, droop: 0.5, upturn: 0.5, zigzag: 0.08, forks: 3 },
  weeping: { w: 0.85, bole: 0.2, crownBase: 0.24, excurrent: false, angleLow: 55, angleHigh: 35, scaffolds: 6, whorl: 1, divergence: 120, reach: 0.95, rise: 0.002, droop: 0.45, upturn: -0.4, zigzag: 0, forks: 2 },
  columnar: { w: 0.32, bole: 0.08, crownBase: 0.1, excurrent: true, angleLow: 28, angleHigh: 14, scaffolds: 11, whorl: 1, divergence: 137.5, reach: 1, rise: 0.006, droop: 0.08, upturn: 0.4, zigzag: 0.04, forks: 0 },
  conical: { w: 0.5, bole: 0.12, crownBase: 0.14, excurrent: true, angleLow: 92, angleHigh: 55, scaffolds: 13, whorl: 1, divergence: 137.5, reach: 1, rise: 0.002, droop: 0.5, upturn: 0.55, zigzag: 0.03, forks: 0 },
  flame: { w: 0.45, bole: 0.15, crownBase: 0.18, excurrent: true, angleLow: 60, angleHigh: 30, scaffolds: 10, whorl: 1, divergence: 137.5, reach: 1, rise: 0.004, droop: 0.25, upturn: 0.5, zigzag: 0.05, forks: 0 },
  umbrella: { w: 1.25, bole: 0.55, crownBase: 0.6, excurrent: false, angleLow: 55, angleHigh: 38, scaffolds: 4, whorl: 1, divergence: 150, reach: 1, rise: 0.002, droop: 0.25, upturn: 0.25, zigzag: 0.05, forks: 3 },
};

const DEG = Math.PI / 180;
/** El medio fondo de una copa no pasa de esto, en px. */
export const MAX_HALF_DEPTH = 240;
/** Cuántos atractores más pide la copa por su fondo (× kz), y a cuántos pasos se consumen en 3D. */
export let DEPTH_ATTRACTORS = 0;
export let KILL_3D = 3.0;
/** Solo para afinar desde las pruebas. */
export function tuneCrown(attractors: number, kill: number) { DEPTH_ATTRACTORS = attractors; KILL_3D = kill; }

export function tree(o: TreeOptions = {}): Species {
  const H = o.height ?? 320;
  const crown = o.crown ?? "round";
  const C = CROWNS[crown];
  const W = o.width ?? H * C.w;
  // el paso crece con el alto pasados los 600 px: los nodos de un gigante no se multiplican
  const step = o.step ?? 8 * Math.pow(Math.max(1, H / 600), 0.42);
  const arch: Architecture = {
    ...C, shape: crown,
    bole: o.bole ?? C.bole, crownBase: Math.max(o.bole ?? C.bole, C.crownBase + ((o.bole ?? C.bole) - C.bole)),
    excurrent: o.excurrent ?? C.excurrent,
    angleLow: (o.angles?.[0] ?? C.angleLow) * DEG, angleHigh: (o.angles?.[1] ?? C.angleHigh) * DEG,
    scaffolds: o.scaffolds ?? C.scaffolds, whorl: o.whorl ?? C.whorl, divergence: (o.divergence ?? C.divergence) * DEG,
    droop: o.droop ?? C.droop, upturn: o.upturn ?? C.upturn, zigzag: o.zigzag ?? C.zigzag,
    forks: o.forks ?? C.forks, forkLow: o.forkAngle ? o.forkAngle[0] * DEG : 0.3, forkHigh: o.forkAngle ? o.forkAngle[1] * DEG : 0.55,
    reiteration: Math.max(0, Math.min(1, o.reiteration ?? 0)),
  };
  const barkSpec = resolveBark(o.bark, "oak");
  const slender = o.slender ?? 30;
  // la copa en profundidad: kz de su ancho, con el pie bajo su centro
  const kz = Math.max(0.2, Math.min(1, o.depth ?? 0.9));
  const ra0 = W / 2;
  const rTrunk0 = (H / slender / 2) * (o.trunk ?? 1);
  return {
    kind: "tree",
    reach: Math.max(H, W) + 60,
    depth: Math.max(rTrunk0 + 3, Math.min(kz * ra0, MAX_HALF_DEPTH) + step),
    bend: { ...DEFAULT_BEND, bend: 0.26, sway: 5.5, swayTrunk: 1.6, damping: 0.25, ...o.bend },
    leaf: { ...DEFAULT_LEAF, shed: o.shed ?? 0, regrow: o.regrow ?? 0, ...o.leafMotion },
    look: (p: Palette) => {
      const bark = barkLook(p, barkSpec);
      return {
        stems: o.colors?.stems ?? barkTones(p, bark),
        leaves: o.colors?.leaves ?? o.leafColors?.(p) ?? (o.autumn ? p.autumn : o.needles ? p.needles : crownGreens(p)),
        flowers: o.colors?.flowers ?? p.flowers,
        pollen: o.colors?.pollen ?? p.pollen,
        leaf: resolveLeaf(o.leaf, "elliptic"),
        bark: o.colors?.stems ? undefined : bark,
        blooms: o.blossoms ? [o.bloom ?? CHERRY] : undefined,
      };
    },
    grow(ctx: GrowContext): Grown {
      const r = ctx.rng;
      const ra = W / 2;
      const reach = H * 1.1;
      const rTrunk = (H / slender / 2) * (o.trunk ?? 1);

      // primero el tronco, hacia la luz; la copa va donde él llegue, no encima de la base
      const wall = ctx.anchor?.back ?? 0;
      // el tope de fondo cuida la página (la sombra de un gigante caería lejos sobre el texto); en el
      // escenario de una vista no hay página: un roble de 6 m tiene la copa tan honda como ancha
      const rz = Math.min(kz * ra, ctx.stage ? Infinity : MAX_HALF_DEPTH);
      // el centro de la copa, encima del pie. Si el pie está más cerca de la pared que medio
      // fondo de la copa (un macetero), la copa se aparta hasta ahí y la pared recorta el resto
      const cz = Math.max(ctx.z, wall + rz * 0.5 + step);
      const b = new SkeletonBuilder(ctx.z);
      b.node(ctx.x, ctx.y, -1, 0);
      const crownBase = arch.crownBase * H;
      const top = arch.excurrent ? H * 0.96 : crownBase + (H - crownBase) * (o.trunkTop ?? 0.32);
      const tr = growTrunk(b, r, ctx, step, top, reach, rTrunk, o.gnarl ?? 0, cz, crownBase);
      const T = b.count;
      const lateral = (tr.x - ctx.x) * -ctx.uy + (tr.y - ctx.y) * ctx.ux;
      const frame: Frame = { trunk: T, H, ra, step, lateral, scaffoldR: rTrunk * 0.55, cz, kz: rz / ra, wall };
      // después las ramas madre, y la colonización llena la copa desde ellas
      const { birth: b0, domes } = growScaffolds(b, r, ctx, arch, frame);
      // en volumen hacen falta más atractores que en el plano, pero no tantos como pide el
      // mismo espaciado en 3D (decenas de veces más): la copa se vería igual de llena en la
      // página y costaría varias veces los nodos. Por lo mismo una rama consume la luz desde
      // más lejos (`kill`): en 3D barre un tubo y no una franja
      const area = H * (1 - arch.crownBase) * ra * 1.6;
      const count = Math.round((((o.density ?? 1) * area * 0.75) / (step * step * 0.9)) * (1 + DEPTH_ATTRACTORS * kz));
      const [ax, ay, az] = sowCrown(r, ctx, arch, frame, count, reach, domes);
      const hBole = arch.bole * H;
      const iters = colonize(b, ax, ay, {
        step, influence: step * (o.influence ?? 6.5), kill: step * (o.kill ?? KILL_3D), tropism: 0.16, ux: ctx.ux, uy: ctx.uy, uz: 0.04, jitter: 0.25, inertia: 0.6,
        maxIter: 260, maxNodes: 7000, solids: ctx.solids, margin: 2, bounds: ctx.bounds, rng: r, birth0: b0 + 1, spaced: true, wall: wall + 2,
        skip: (i) => i < T && (b.x(i) - ctx.x) * ctx.ux + (b.y(i) - ctx.y) * ctx.uy < hBole,
      }, az);
      smooth(b, T, 2, ctx.solids, 2);
      sag(b, r, ctx, arch, frame);
      if (crown === "weeping") weep(b, r, ctx, step, b0 + iters);
      else if (o.pendulous) weep(b, r, ctx, step, b0 + iters, o.pendulous.fraction, o.pendulous.length[0], o.pendulous.length[1]);
      normalizeBirth(b, b0 + iters + (crown === "weeping" || o.pendulous ? 14 : 0));
      const spec = resolveLeaf(o.leaf, "elliptic");
      const center: Vec3 = [ctx.x - ctx.uy * lateral + ctx.ux * (crownBase + H) / 2, ctx.y + ctx.ux * lateral + ctx.uy * (crownBase + H) / 2, cz];
      const size = o.leafSize ?? Math.min(14, Math.max(7, H / 34));
      const aim: LeafAim = {
        up: [ctx.ux, ctx.uy, 0], front: 1, outWeight: 0.45, bend: 0.8,
        angles: o.leafAngles ?? (spec.form === "needle" ? LEAF_ANGLES.spherical : LEAF_ANGLES.woody),
      };
      const crownE: Crown = { x: center[0], y: center[1], z: cz, rx: ra, ry: (H - crownBase) / 2, rz };
      const fol = foliate(b, r, {
        size, foliage: o.foliage ?? 0.9, tones: 4, toneAt: crownTones(r, crownE, !!(o.autumn || o.needles)),
        spec, blossoms: o.blossoms ?? 0, bloom: o.blossoms ? o.bloom ?? CHERRY : undefined, nearTip: o.clothed === true ? 60 : typeof o.clothed === "number" ? o.clothed : 32,
        tuft: spec.form === "needle" ? (o.tuft ?? 4) : 0,
        aim, center, divergence: ((o.phyllotaxis ?? 137.5) * Math.PI) / 180, height: H, base: [ctx.x, ctx.y], maxLeaves: 11000,
      });
      const base = spec.form === "needle" ? NEEDLE_CLUSTERS : CLUSTERS;
      const twigs = o.clusters === false ? null : sprout(b, r, fol.first, {
        size, c: { ...base, phyllotaxis: o.phyllotaxis ?? base.phyllotaxis, ...o.clusters }, aim, crown: crownE, spec, area: fol.area,
        height: H, base: [ctx.x, ctx.y], solids: ctx.solids, wall: wall + 1,
      });

      const skeleton = b.build({ radius: "leonardo", tipRadius: 1, leonardo: o.leonardo ?? 2.3 });
      // alometría: el diámetro de la base es H/esbeltez. Leonardo es homogéneo, así que
      // escalar todos los radios por un factor la conserva
      const k = rTrunk / Math.max(1e-6, skeleton.radius[0]);
      for (let i = 0; i < skeleton.count; i++) skeleton.radius[i] *= k;
      const hn = new Float32Array(skeleton.count);
      for (let i = 0; i < skeleton.count; i++) hn[i] = ((skeleton.x[i] - ctx.x) * ctx.ux + (skeleton.y[i] - ctx.y) * ctx.uy) / H;
      stemTones(skeleton.parent, skeleton.radius, skeleton.birth, skeleton.tone, hn, T, barkSpec.foot ?? 0, barkSpec.top ?? 0);
      skeleton.seed = Math.floor(r() * 4294967296);
      skeleton.crown = crownE;
      if (twigs && twigs.count) skeleton.clusters = twigs.build();
      return { skeleton, pins: [{ node: 0, side: ctx.side, t: ctx.at, off: 0 }] };
    },
  };
}

/** Los seis tonos de tallo de un árbol: pie, tronco, ramas, tronco alto, ramitas, brotes. */
export function barkTones(p: Palette, bark: BarkLook): string[] {
  const c = bark.colors;
  const twig = mix(c.base, p.bark, 0.55);
  return [c.foot ? mix(c.base, c.foot, 0.45) : c.base, c.base, mix(c.base, twig, 0.5), c.top ?? c.base, twig, p.shoot ?? mix(p.stem, p.bark, 0.3)];
}

export interface BushOptions {
  height?: number;
  width?: number;
  /** Tallos que salen del suelo. */
  stems?: number;
  step?: number;
  density?: number;
  leafSize?: number;
  foliage?: number;
  leaf?: LeafSpec | LeafName;
  /** Fracción de puntas con baya o flor. */
  berries?: number;
  autumn?: boolean;
  shed?: number;
  regrow?: number;
  colors?: ColorOverride;
  bend?: Partial<BendParams>;
  /** Cómo se mueven las hojas. */
  leafMotion?: Partial<LeafParams>;
  /** Profundidad de la mata, en fracción de su ancho. */
  depth?: number;
  /** Inclinación de las hojas: (μ, ν) de la beta de De Wit (ver `tree`). */
  leafAngles?: readonly [number, number];
  /** Racimos de hojas en las puntas (ver `tree`); `false`, sin racimos. */
  clusters?: ClusterOptions | false;
}

export function bush(o: BushOptions = {}): Species {
  const H = o.height ?? 100;
  const W = o.width ?? H * 1.8;
  const step = o.step ?? 6;
  const kz = Math.max(0.2, Math.min(1, o.depth ?? 0.85));
  return {
    kind: "bush",
    reach: Math.max(H, W) + 40,
    // los tallos nacen bajo el centro de la mata, como el pie de un árbol (ver `tree`)
    depth: kz * (W / 2) * 0.85 + step,
    bend: { ...DEFAULT_BEND, bend: 0.32, sway: 6, swayTrunk: 2.5, ...o.bend },
    leaf: { ...DEFAULT_LEAF, shed: o.shed ?? 0, regrow: o.regrow ?? 0, ...o.leafMotion },
    look: (p: Palette) => ({
      stems: o.colors?.stems ?? [p.bark],
      leaves: o.colors?.leaves ?? (o.autumn ? p.autumn : crownGreens(p)),
      flowers: o.colors?.flowers ?? p.flowers,
      pollen: o.colors?.pollen ?? p.pollen,
      leaf: resolveLeaf(o.leaf, "orbicular"),
    }),
    grow(ctx: GrowContext): Grown {
      const r = ctx.rng;
      const b = new SkeletonBuilder(ctx.z);
      const pins: Pin[] = [];
      const stems = Math.max(1, o.stems ?? 4);
      const edgeLen = ctx.anchor ? (ctx.side % 2 === 0 ? ctx.anchor.w : ctx.anchor.h) : 0;
      const wall = ctx.anchor?.back ?? 0;
      const rb = H * 0.6, ra = W / 2, rc = kz * ra;
      for (let k = 0; k < stems; k++) {
        const off = (k - (stems - 1) / 2) * W * 0.06 + gauss(r, W * 0.01);
        const t = edgeLen > 0 ? ctx.at + off / edgeLen : ctx.at;
        const [x, y] = ctx.anchor ? edgePoint(ctx.anchor, ctx.side, t, 0) : [ctx.x - ctx.uy * off, ctx.y + ctx.ux * off];
        // los tallos de una mata salen repartidos también en profundidad
        const z = Math.max(wall + 2, ctx.z + gauss(r, rc * 0.25));
        pins.push({ node: b.node(x, y, -1, 0, 0, 0, z), side: ctx.side, t, off: 0 });
      }
      const cx = ctx.x + ctx.ux * H * 0.42, cy = ctx.y + ctx.uy * H * 0.42;
      const cz = Math.max(ctx.z, wall + rc * 0.5 + step);
      const count = Math.round((((o.density ?? 1) * Math.PI * ra * rb) / (step * step * 0.8)) * (1 + DEPTH_ATTRACTORS * kz));
      // medio elipsoide: un arbusto no crece bajo tierra, ni detrás de la pared
      const [ax, ay, az] = sowEllipse(r, cx, cy, ctx.ux, ctx.uy, ra, rb, count, ctx.solids, step, ctx.bounds, undefined, (u) => u > -0.62, cz, rc, wall + step);
      const iters = colonize(b, ax, ay, {
        step, influence: step * 7, kill: step * 1.3 * (KILL_3D / 1.4), tropism: 0.06, ux: ctx.ux, uy: ctx.uy, uz: 0.04, jitter: 0.35,
        maxIter: 200, maxNodes: 5000, solids: ctx.solids, margin: 2, bounds: ctx.bounds, rng: r, birth0: 0, wall: wall + 2,
      }, az);
      smooth(b, stems, 2, ctx.solids, 2);
      normalizeBirth(b, iters);
      const center: Vec3 = [cx, cy, cz];
      const spec = resolveLeaf(o.leaf, "orbicular"), size = o.leafSize ?? 7;
      const aim: LeafAim = { up: [ctx.ux, ctx.uy, 0], front: 1, outWeight: 0.5, bend: 0.8, angles: o.leafAngles ?? LEAF_ANGLES.woody };
      // la copa de la mata: medio elipsoide, así que su elipse de frente va de la base hacia arriba
      const crown: Crown = { x: cx, y: cy, z: cz, rx: ra, ry: rb, rz: rc };
      const fol = foliate(b, r, {
        size, foliage: o.foliage ?? 0.95, tones: 4, toneAt: crownTones(r, crown, !!o.autumn), spec, blossoms: o.berries ?? 0, nearTip: 14,
        aim, center, divergence: DIVERGENCE.golden, height: H, base: [ctx.x, ctx.y],
      });
      // una mata se ve de frente media elipse: la hoja que pide, sobre esa mitad
      const twigs = o.clusters === false ? null : sprout(b, r, fol.first, {
        size, c: { ...CLUSTERS, fullness: 2.6, nearTip: 14, inner: 0.15, twig: 1.2, ...o.clusters }, aim, crown, spec, area: fol.area,
        height: H, base: [ctx.x, ctx.y], solids: ctx.solids, wall: wall + 1,
      });
      const skeleton = b.build({ radius: "leonardo", tipRadius: 0.45, leonardo: 2.4 });
      skeleton.crown = crown;
      if (twigs && twigs.count) skeleton.clusters = twigs.build();
      return { skeleton, pins };
    },
  };
}

/* ─── piezas compartidas ─────────────────────────────────────────────────────── */

/**
 * El tronco crece hacia la luz. En cada paso mira algunas direcciones y prefiere la que
 * tiene más cielo por delante, la más cercana a la vertical, la que sigue su rumbo y la
 * que le deja espacio libre; y gira hacia ella con un tope por paso. Con eso un tronco
 * que va a quedar bajo una tarjeta se inclina temprano, en una curva amplia, hacia el lado
 * abierto, sale de la sombra y sigue hacia arriba desde ahí: no la bordea pegado ni vuelve
 * a ponerse encima de su base, porque no sabe dónde estaba su base, solo dónde hay luz.
 */
function growTrunk(
  b: SkeletonBuilder, r: Rng, ctx: GrowContext, step: number, top: number, reach: number, rTrunk = 0, gnarl = 0,
  cz = ctx.z, crownBase = top,
) {
  const { ux, uy, solids } = ctx;
  const up = Math.atan2(uy, ux);
  const px = -uy, py = ux;
  // en profundidad, el tronco se aparta de la pared mientras sube, más abajo que arriba (el
  // pie se inclina hacia afuera y la copa ya está derecha), y nunca más de ~12°: si el
  // centro de la copa queda más lejos, la copa se reparte desde donde él llegue
  const lean = Math.min(cz - ctx.z, 0.2 * Math.max(crownBase, top * 0.6));
  const zAt = (X: number, Y: number) => {
    const t = Math.max(0, Math.min(1, ((X - ctx.x) * ux + (Y - ctx.y) * uy) / Math.max(step, crownBase)));
    return ctx.z + lean * (1 - (1 - t) * (1 - t));
  };
  // adónde ir: el punto con luz a la altura de la copa que menos se aparta de la vertical
  const [tx, ty] = lightTarget(ctx, top, reach, zAt);
  let ang = up + gauss(r, 0.05);
  const ph = r() * 6;
  // un tronco grueso necesita más aire: lo que se aparta de un div es su radio, no su eje
  const LOOK = step * 25, CLEAR = Math.max(step * 3, rTrunk + step), MAX_TURN = 0.07;
  const hit = Math.max(2, Math.min(rTrunk * 0.8, 24));
  let i = 0, x = ctx.x, y = ctx.y, k = 0, path = 0, arrived = false;
  const maxPath = top * 2 + step * 4;
  while (path < maxPath && k < 400) {
    k++;
    // hacia el destino mientras no llega; después, hacia arriba
    if (!arrived && Math.hypot(tx - x, ty - y) < step * 4) arrived = true;
    const goal = arrived ? up : Math.atan2(ty - y, tx - x);
    let bestA = ang, bestS = -Infinity;
    for (const d of LOOKS) {
      const a = ang + d, cx = Math.cos(a), cy = Math.sin(a);
      // a la profundidad del tronco: una tarjeta que flota más adelante no le tapa la luz
      const z = zAt(x, y);
      const free = freeDistance(x, y, cx, cy, solids, CLEAR, LOOK, z) / LOOK;
      const lit = lightAt(x + cx * step * 6, y + cy * step * 6, ux, uy, solids, reach, z);
      const score = 1.6 * Math.cos(a - goal) + 0.8 * lit + 0.4 * Math.cos(d) - 3 * (1 - free) ** 2;
      if (score > bestS) { bestS = score; bestA = a; }
    }
    ang += Math.max(-MAX_TURN, Math.min(MAX_TURN, wrapAngle(bestA - ang)));
    // un vaivén leve, el de un tronco que no es una regla; el de un olivo, una torsión
    let a = ang + Math.sin(k * 0.45 + ph) * 0.012 + gnarl * (Math.sin(k * 0.21 + ph) * 0.09 + Math.sin(k * 0.53 + ph * 2) * 0.05);
    let nx = x + Math.cos(a) * step, ny = y + Math.sin(a) * step;
    const z0 = zAt(x, y), m = k > 3 ? hit : 2;
    if (segmentHitsAny3(x, y, z0, nx, ny, zAt(nx, ny), solids, m)) {
      // no lo vio venir: un giro más fuerte, o se detiene ahí
      let ok = false;
      for (const d of [0.25, -0.25, 0.5, -0.5, 0.8, -0.8]) {
        a = ang + d; nx = x + Math.cos(a) * step; ny = y + Math.sin(a) * step;
        if (!segmentHitsAny3(x, y, z0, nx, ny, zAt(nx, ny), solids, m)) { ang = a; ok = true; break; }
      }
      if (!ok) break;
    }
    const h = (nx - ctx.x) * ux + (ny - ctx.y) * uy;
    i = b.node(nx, ny, i, k, 0, 0, zAt(nx, ny));
    x = nx; y = ny; path += step;
    if (arrived && h >= top) break;
  }
  void px; void py;
  return { birth: k + 1, x, y };
}

/**
 * El destino del tronco: entre puntos a la altura de la copa, a un lado y al otro, el que
 * tiene más luz y menos se aparta de la vertical. Al aire libre es el punto de arriba;
 * bajo una tarjeta ancha, el borde más cercano por el que se sale a la luz.
 */
function lightTarget(ctx: GrowContext, top: number, reach: number, zAt: (x: number, y: number) => number): [number, number] {
  const { ux, uy, solids } = ctx;
  const px = -uy, py = ux;
  let best: [number, number] = [ctx.x + ux * top, ctx.y + uy * top], bestS = -Infinity;
  for (const hf of [0.8, 1, 1.25]) for (let k = -24; k <= 24; k++) {
    const h = top * hf, sd = (k / 24) * reach * 0.8;
    const x = ctx.x + ux * h + px * sd, y = ctx.y + uy * h + py * sd;
    const B = ctx.bounds;
    if (x < B.x || x > B.x + B.w || y < B.y || y > B.y + B.h) continue;
    const z = zAt(x, y);
    if (insideAny3(x, y, z, solids, 24)) continue;
    const score = lightAt(x, y, ux, uy, solids, reach, z) - (0.6 * Math.abs(sd)) / reach - (0.15 * Math.abs(hf - 1));
    if (score > bestS) { bestS = score; best = [x, y]; }
  }
  return best;
}

/** Las direcciones que mira el tronco en cada paso, respecto de su rumbo. */
const LOOKS = [0, -0.3, 0.3, -0.6, 0.6, -0.9, 0.9, -1.2, 1.2];

/**
 * Sauce: de las puntas de afuera cuelgan ramas largas hacia el suelo. Con una fracción y
 * un largo menores, las ramitas colgantes de un abedul o de un quillay.
 */
function weep(b: SkeletonBuilder, r: Rng, ctx: GrowContext, step: number, birth0: number, frac = 0.55, segsMin = 6, segsMax = 18) {
  const n = b.count;
  const kids = new Int32Array(n);
  for (let i = 1; i < n; i++) if (b.parentOf(i) >= 0) kids[b.parentOf(i)]++;
  const gx = -ctx.ux, gy = -ctx.uy;
  const wall = (ctx.anchor?.back ?? 0) + 2;
  for (let i = 1; i < n; i++) {
    if (kids[i] !== 0 || r() > frac) continue;
    const p = b.parentOf(i);
    let dx = b.x(i) - b.x(p), dy = b.y(i) - b.y(p), dz = b.z(i) - b.z(p);
    let x = b.x(i), y = b.y(i), z = b.z(i), parent = i;
    const segs = segsMin + Math.floor(r() * (segsMax - segsMin));
    for (let s = 0; s < segs; s++) {
      dx = dx * 0.55 + gx * 0.45 * step + (r() - 0.5) * 1.2;
      dy = dy * 0.55 + gy * 0.45 * step + (r() - 0.5) * 1.2;
      dz = dz * 0.55 + (r() - 0.5) * 1.2;
      const L = Math.hypot(dx, dy, dz) || 1;
      dx = (dx / L) * step; dy = (dy / L) * step; dz = (dz / L) * step;
      const nx = x + dx, ny = y + dy, nz = z + dz;
      // no bajo el suelo, ni detrás de la pared, ni a través de un sólido
      if ((nx - ctx.x) * ctx.ux + (ny - ctx.y) * ctx.uy < 10 || nz < wall) break;
      if (segmentHitsAny3(x, y, z, nx, ny, nz, ctx.solids, 2)) break;
      parent = b.node(nx, ny, parent, birth0 + s, 0, 0, nz);
      x = nx; y = ny; z = nz;
    }
  }
}

export function normalizeBirth(b: SkeletonBuilder, max: number) {
  const m = Math.max(1, max);
  for (let i = 0; i < b.count; i++) b.setBirth(i, Math.min(1, b.birthOf(i) / m));
}

interface FoliateOptions {
  size: number;
  foliage: number;
  tones: number;
  spec: LeafSpec;
  blossoms: number;
  /**
   * Las flores de las puntas con genoma (flowers/), el índice 0 de `look.blooms`: el cerezo. Sin
   * esto, las flores de siempre (las bayas del arbusto).
   */
  bloom?: FlowerSpec;
  /** Solo nodos con a lo más tantos descendientes: hojas cerca de las puntas. */
  nearTip?: number;
  /** Agujas por nodo, en abanico (pinos). Sin esto, hojas sueltas. */
  tuft?: number;
  /** Hacia dónde mira cada hoja (phyllotaxis.ts). */
  aim: LeafAim;
  /** El centro de la copa: las hojas miran también hacia afuera de él. */
  center: Vec3;
  /** Divergencia entre hojas seguidas a lo largo de una ramita, en radianes. */
  divergence: number;
  /**
   * El tono de una hoja según dónde está (las de la copa: por su lado de sol o de sombra). Sin
   * esto, uno al azar entre `tones`.
   */
  toneAt?: (x: number, y: number, z: number) => number;
  /** Alto de la planta y su base, para que las hojas de arriba sean más empinadas. */
  height: number;
  base: [number, number];
  /**
   * Tope de hojas: una copa en volumen tiene unas dos veces los nodos de la de 2D, y un
   * gigante de agujas pasaba de 19.000. Pasado el tope, cada hoja sale con la probabilidad
   * que lo respeta (la primera de cada nodo, siempre).
   */
  maxLeaves?: number;
}

/**
 * Viste las ramas, en 3D: hojas cerca de las puntas, un racimo en cada punta, flores si hay.
 * Cada hoja sale de su ramita con un pecíolo a 30–60° del eje y en el azimut que le toca por
 * la filotaxis (el n-ésimo nodo, n·δ), y se orienta hacia la luz con la inclinación de su
 * especie (`aimLeaf`). Las agujas salen en abanico alrededor del eje.
 */
export function foliate(b: SkeletonBuilder, r: Rng, o: FoliateOptions): Foliage {
  const n = b.count;
  let area = 0;
  // la primera hoja de cada nodo: los racimos toman de ella su forma y su color
  const first = new Int32Array(n).fill(-1);
  const sub = new Int32Array(n).fill(1), kids = new Int32Array(n), depth = new Int32Array(n);
  for (let i = n - 1; i > 0; i--) {
    const p = b.parentOf(i);
    if (p >= 0) { sub[p] += sub[i]; kids[p]++; }
  }
  for (let i = 1; i < n; i++) { const p = b.parentOf(i); depth[i] = p >= 0 ? depth[p] + 1 : 0; }
  const near = o.nearTip ?? 6;
  const narrow = o.spec.form === "needle" || o.spec.aspect < 0.2;
  const phase = r() * Math.PI * 2;
  const up = o.aim.up;
  // cuántas saldrían, para el tope
  let expected = 0;
  for (let i = 1; i < n; i++) {
    if (b.parentOf(i) < 0 || sub[i] > near) continue;
    expected += o.tuft && o.tuft > 1 ? (kids[i] === 0 ? o.tuft + 2 : o.tuft * o.foliage) : kids[i] === 0 ? 3 : o.foliage * (narrow ? 1 : o.size >= 12 ? 1.75 : 2.5);
  }
  const keep = Math.min(1, (o.maxLeaves ?? Infinity) / Math.max(1, expected));
  for (let i = 1; i < n; i++) {
    const p = b.parentOf(i);
    if (p < 0 || sub[i] > near) continue;
    const birth = Math.min(1, b.birthOf(i) + 0.05);
    // las de la punta son las más nuevas y las más chicas
    const young = Math.min(1, sub[i] / near);
    const X = b.x(i), Y = b.y(i), Z = b.z(i);
    const H = norm([X - b.x(p), Y - b.y(p), Z - b.z(p)]);
    // hacia afuera de la copa, y cuán arriba está (las de arriba, al sol, más empinadas)
    const out = norm([X - o.center[0], Y - o.center[1], Z - o.center[2]]);
    const hn = ((X - o.base[0]) * up[0] + (Y - o.base[1]) * up[1]) / Math.max(1, o.height);
    const aim: LeafAim = { ...o.aim, out, lean: (hn - 0.6) * 0.18 };
    const phi0 = phase + depth[i] * o.divergence;
    let added = 0;
    const add = (beta: number, phi: number, scale: number, needle = false) => {
      // pasado el tope, cada hoja con su probabilidad, salvo la primera de cada nodo
      if (keep < 1 && added++ > 0 && r() > keep) return;
      const L = o.size * scale * range(r, 0.7, 1.25) * (0.7 + 0.3 * young);
      const pet = branchDir(H, beta, phi);
      // el ángulo en la página respecto de la rama: lo que usa quien todavía piensa en 2D
      const ang = wrapAngle(Math.atan2(pet[1], pet[0]) - Math.atan2(H[1], H[0]));
      const tone = o.toneAt ? o.toneAt(X, Y, Z) : Math.floor(r() * o.tones);
      const k = b.leaf(i, ang, L, range(r, 0.85, 1.15), tone, birth);
      if (first[i] < 0) first[i] = k;
      area += leafArea(o.spec, L);
      if (needle) {
        // una aguja es una línea: su normal no importa, solo que sea perpendicular
        b.leafPose(k, pet, [-pet[1], pet[0], 0.3]);
        return;
      }
      const [t, nrm] = aimLeaf(r, H, pet, aim);
      b.leafPose(k, t, nrm);
    };
    if (o.tuft && o.tuft > 1) {
      // agujas en fascículos: un abanico alrededor del eje en cada nodo, más lleno en las puntas
      const m = kids[i] === 0 ? o.tuft + 2 : r() < o.foliage ? o.tuft : 0;
      for (let q = 0; q < m; q++) add(range(r, 0.45, 1.1), phi0 + (q * Math.PI * 2) / m + gauss(r, 0.2), kids[i] === 0 ? 1 : 0.9, true);
      continue;
    }
    if (kids[i] === 0) {
      // el racimo de la punta: una que sigue al eje y dos a los lados, alrededor
      add(range(r, 0.05, 0.25), phi0, 1);
      add(0.65 + gauss(r, 0.1), phi0 + 1.2 + gauss(r, 0.2), 0.9);
      add(0.65 + gauss(r, 0.1), phi0 + 3.3 + gauss(r, 0.2), 0.9);
      if (o.blossoms > 0 && r() < o.blossoms) {
        const sz = o.size * range(r, 0.45, 0.65), born = Math.min(1, birth + 0.08);
        if (o.bloom) {
          // un corimbo colgante de 2 a 5 flores (3–4 casi siempre), cada una en su pedicelo de 1 a
          // 1,8 veces la flor, abierto alrededor de la punta y hacia abajo (flores-especies.md, el
          // cerezo). Con una flor suelta por punta, un cerezo de 290 px tenía 30 flores y se veía verde
          const nf = 2 + Math.min(3, Math.floor(range(r, 0.6, 3.4)));
          const down: Vec3 = [-up[0], -up[1], 0];
          const reach = unitReach(o.bloom) * sz + 0.5;
          for (let q = 0; q < nf; q++) {
            const pet = branchDir(H, range(r, 0.55, 1.15), phi0 + (q * Math.PI * 2) / nf + gauss(r, 0.3));
            const d = norm([pet[0] + down[0] * 0.55, pet[1] + down[1] * 0.55, Math.abs(pet[2]) * 0.6 + 0.15]);
            const L = sz * range(r, 1, 1.8);
            const pn = b.node(X + d[0] * L, Y + d[1] * L, i, born - 0.08, 0.3, 0, Math.max(2, Z + d[2] * L));
            b.bloom(pn, 0, sz * range(r, 0.9, 1.08), born - 0.08, born + 0.025 * q, reach, undefined, 5);
          }
        } else b.flower(i, sz, 5, Math.floor(r() * 4), born);
      }
      continue;
    }
    if (r() > o.foliage) continue;
    // en volumen una hoja se ve, en promedio, con la mitad de su cara (de canto, inclinada,
    // escorzada): para la misma masa de follaje que en 2D, un nodo de hojas chicas lleva una
    // más, repartidas por la filotaxis alrededor de la ramita. Las grandes (un arce) ya llenan
    // la copa con las de antes, y cada una cuesta más de dibujar
    const m = narrow ? 1 : o.size >= 12 ? 1 + (r() < 0.75 ? 1 : 0) : 2 + (r() < 0.5 ? 1 : 0);
    for (let q = 0; q < m; q++) add(range(r, 0.5, 1.05), phi0 + q * o.divergence + gauss(r, 0.2), q ? 0.9 : 1);
  }
  return { first, area };
}

/** Lo que deja `foliate`: la primera hoja de cada nodo (o −1) y el área de todas, en px². */
export interface Foliage {
  first: Int32Array;
  area: number;
}

/**
 * El área de una hoja de largo `L`, en px²: el largo por el ancho por lo que llena la lámina de
 * su rectángulo (~0,6 una elíptica; una aguja, una línea de ~1,2 px).
 */
export function leafArea(spec: LeafSpec, L: number): number {
  return spec.form === "needle" ? L * 1.2 : L * L * spec.aspect * 0.6;
}

/** Los racimos de hojas de un árbol o un arbusto (`species/twigs.ts`). */
export interface ClusterOptions {
  /**
   * Cuánta hoja lleva la copa: el área de todas sus hojas (sueltas y de racimos) sobre el área de
   * la elipse de la copa vista de frente. Los racimos ponen lo que falta. Con 5, una copa de
   * verano cubre ~70 % de su elipse (las hojas se tapan entre sí); un abedul, ~3.
   */
  fullness?: number;
  /** Hojas por racimo, de a a b (se agrandan hasta el doble si con eso no alcanza). */
  leaves?: [number, number];
  /** Largo de sus hojas, en fracción del de las hojas sueltas. */
  size?: number;
  /** Largo de la ramita, en largos de hoja. */
  twig?: number;
  /** Solo en nodos con a lo más tantos descendientes: el final de las ramas. */
  nearTip?: number;
  /** Divergencia entre las hojas de la ramita, en grados (180: en dos filas, el haya). */
  phyllotaxis?: number;
  /** Ángulo de cada hoja con su ramita, de a a b, en grados (un pincel de agujas: abierto). */
  petiole?: [number, number];
  /**
   * Desde qué radio de la copa (0 el centro, 1 la cáscara) hay racimos: adentro llega poca luz
   * y hay pocas ramitas con hojas. Más chico, más lleno el interior.
   */
  inner?: number;
  /** Cuánto se levanta la ramita hacia la luz; negativo, cuelga (abedul, sauce). */
  lift?: number;
  /**
   * Cómo se reparten las hojas en la ramita. `spray`: en dos filas en un plano que mira hacia
   * afuera y hacia arriba de la copa (el mosaico de las hojas: cada una busca su luz y no tapa a
   * la de al lado; así un racimo se lee como una mancha y no como un erizo). `flat`: la ramita
   * horizontal y las hojas en ese plano (los «pisos» del haya). `brush`: en espiral alrededor de
   * la ramita (las agujas de un pino).
   */
  arrangement?: "spray" | "flat" | "brush";
}

const CLUSTERS: Required<ClusterOptions> = {
  fullness: 5, leaves: [5, 9], size: 1, twig: 1.1, nearTip: 10, phyllotaxis: 137.5, petiole: [42, 72], inner: 0.3, lift: 0.35, arrangement: "spray",
};
/** Hojas de racimo por planta, como mucho. */
export const MAX_CLUSTER_LEAVES = 45000;
/** Las agujas: pinceles al final de los brotes, abiertos alrededor de su eje (Pinus: hasta 20 por brote visible). */
export const NEEDLE_CLUSTERS: Required<ClusterOptions> = {
  fullness: 4, leaves: [12, 18], size: 1, twig: 0.55, nearTip: 10, phyllotaxis: 137.5, petiole: [30, 80], inner: 0.3, lift: 0.4, arrangement: "brush",
};

interface SproutOptions {
  size: number;
  c: Required<ClusterOptions>;
  aim: LeafAim;
  crown: Crown;
  spec: LeafSpec;
  /** El área de las hojas sueltas, px². */
  area: number;
  height: number;
  base: [number, number];
  solids: readonly Box[];
  wall: number;
}

/**
 * Racimos al final de las ramas: en las puntas y en parte de los nodos de cerca de las puntas,
 * más en la periferia de la copa que adentro (allá está la luz), hasta que la copa lleva la hoja
 * que pide `fullness`. La ramita sigue a su rama levantada hacia la luz y hacia afuera; sus hojas
 * toman la forma y el color de la hoja suelta de ese nodo (`first`, de `foliate`) o de uno cercano.
 */
export function sprout(b: SkeletonBuilder, r: Rng, first: Int32Array, o: SproutOptions): TwigBuilder {
  const tb = new TwigBuilder();
  const n = b.count, c = o.c;
  const sub = new Int32Array(n).fill(1), kids = new Int32Array(n);
  for (let i = n - 1; i > 0; i--) { const p = b.parentOf(i); if (p >= 0) { sub[p] += sub[i]; kids[p]++; } }
  const up = o.aim.up, div = (c.phyllotaxis * Math.PI) / 180;
  const pet: [number, number] = [c.petiole[0] * DEG, c.petiole[1] * DEG];
  const i0 = c.inner, i1 = Math.min(0.95, c.inner + 0.35);
  // los candidatos y su peso: las puntas casi siempre, los nodos de cerca de las puntas según su luz
  const cand: number[] = [], wt: number[] = [];
  let W = 0;
  for (let i = 1; i < n; i++) {
    if (b.parentOf(i) < 0 || sub[i] > c.nearTip) continue;
    const rr = crownShell(o.crown, b.x(i), b.y(i), b.z(i));
    const w = kids[i] === 0 ? 0.45 + 0.55 * smoothstep(i0 - 0.1, i1 - 0.1, rr) : 0.75 * smoothstep(i0, i1, rr);
    if (w <= 0.01) continue;
    cand.push(i); wt.push(w); W += w;
  }
  // cuántos racimos y de cuántas hojas: lo que falta para la hoja que pide la copa
  const cr = o.crown;
  const want = c.fullness * Math.PI * cr.rx * cr.ry - o.area;
  const leaf = leafArea(o.spec, o.size * c.size * 0.88);
  const m0 = (c.leaves[0] + c.leaves[1]) / 2;
  // con tope: cada hoja de racimo cuesta en la GPU (un gigante pedía 110.000)
  const N = Math.min(Math.max(0, want) / Math.max(1, m0 * leaf), MAX_CLUSTER_LEAVES / m0);
  const p0 = W > 0 ? N / W : 0;
  // si no alcanzan las puntas, más de una ramita por nodo (hasta 4, en otras direcciones: la capa
  // de ramitas finas que la colonización no llega a hacer) y racimos algo más grandes
  const grow = Math.min(1.3, Math.max(1, p0 / 4));
  const phase = r() * Math.PI * 2;
  for (let q = 0; q < cand.length; q++) {
    const e = Math.min(4, wt[q] * p0 / grow);
    const twigs = Math.floor(e) + (r() < e - Math.floor(e) ? 1 : 0);
    if (!twigs) continue;
    const i = cand[q], p = b.parentOf(i);
    const X = b.x(i), Y = b.y(i), Z = b.z(i);
    let ref = first[i];
    for (let k = p, d = 0; ref < 0 && k >= 0 && d < 6; k = b.parentOf(k), d++) ref = first[k];
    if (ref < 0) continue;
    const h = norm([X - b.x(p), Y - b.y(p), Z - b.z(p)]);
    const out = norm([X - cr.x, Y - cr.y, Z - cr.z]);
    const room = freeRadius(X, Y, Z, o.solids, o.wall) - 1.5;
    const hn = ((X - o.base[0]) * up[0] + (Y - o.base[1]) * up[1]) / Math.max(1, o.height);
    const aim: LeafAim = { ...o.aim, out, lean: (hn - 0.6) * 0.18 };
    for (let t = 0; t < twigs; t++) {
      // la primera sigue a su rama; las otras salen de lado, repartidas alrededor
      const h1 = t === 0 ? h : branchDir(h, range(r, 0.5, 0.95), phase + (q + t) * 2.4);
      let dir = twigDir(h1, up, out, c.lift, 0.35);
      // una ramita plana va horizontal: sin lo que tenga hacia arriba o abajo
      const flat = c.arrangement === "flat";
      if (flat) { const v = dir[0] * up[0] + dir[1] * up[1]; dir = norm([dir[0] - v * up[0], dir[1] - v * up[1], dir[2] + 1e-3]); }
      // nunca hacia la pared más que lo que ya iba la rama
      if (dir[2] < Math.min(0, h[2])) dir = norm([dir[0], dir[1], Math.min(0, h[2])]);
      // el plano del mosaico: hacia arriba en el haya, hacia afuera y arriba en lo demás
      // el piso del haya, inclinado hacia quien mira: horizontal del todo, de frente se ve de canto
      // y la copa se leía como persianas (una raya por ramita). Desde abajo y de costado, que es
      // como se mira un haya, cada piso muestra sus hojas
      const plane: Vec3 | undefined = flat ? norm([up[0] + gauss(r, 0.15), up[1], 0.8 + range(r, -0.25, 0.35)])
        : c.arrangement === "spray" ? norm([out[0] + 0.8 * up[0], out[1] + 0.8 * up[1], out[2] + 0.3]) : undefined;
      const m = Math.round(range(r, c.leaves[0], c.leaves[1]) * grow * (kids[i] === 0 && t === 0 ? 1.15 : 1));
      tb.add(r, i, [X, Y, Z], dir, { leaves: m, size: o.size * c.size, twig: c.twig, divergence: div, petiole: pet, aim, plane },
        Math.min(1, b.birthOf(i) + 0.08), ref, room);
    }
  }
  return tb;
}

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Los verdes de una copa con los papeles que les da `crownTones`: 0 el de siempre, 1 el raro,
 * 2 el del lado del sol, 3 el de la sombra. En mocha son los de la paleta tal cual (el 3, mezclado
 * con el fondo oscuro, es el más hondo). En latte la mezcla con el fondo los aclara: el 3 quedaba
 * pastel y el 2 oliva, y la copa salía lavada y con manchas caqui. Ahí la sombra sale del verde
 * llevado hacia la tinta de la paleta, y el del sol es un verde algo más amarillo.
 */
export function crownGreens(p: Palette): string[] {
  const L = p.leaves;
  if (!isDark(p.ink) || L.length < 4) return L;
  return [L[0], L[1], mix(L[0], L[2], 0.45), crownShade(p)];
}

/** El verde de la sombra de una copa, en cualquier tema. */
export function crownShade(p: Palette): string {
  const L = p.leaves;
  return !isDark(p.ink) ? L[3 % L.length] : mix(L[0], p.ink, 0.3);
}

/** Hacia el sol que sombrea, en coordenadas de página (render3d/light.ts `toSun`, con y hacia abajo). */
const SUN_PAGE = norm([-0.5, -0.62, 0.6]);

/**
 * Los tonos de una copa por dónde está cada hoja, no al azar: los cuatro verdes de la paleta
 * repartidos al azar hacían confeti (un turquesa junto a un verde limón). Una copa real es de un
 * verde, más amarillo en la cáscara del lado del sol y más oscuro adentro y a la sombra; el resto
 * lo pone la luz. Índices de la paleta: 0 verde, 1 turquesa, 2 verde amarillo, 3 verde oscuro.
 * `odd` deja el tono 1 de vez en cuando: el granate de un otoño, el verde de un pino; el
 * turquesa de las hojas de verano, nunca.
 */
export function crownTones(r: Rng, c: Crown, odd = false) {
  const g = [0, 0, 0];
  const o = odd ? 0.1 : 0;
  return (x: number, y: number, z: number) => {
    const rr = crownShell(c, x, y, z, g);
    const sun = g[0] * SUN_PAGE[0] + g[1] * SUN_PAGE[1] + g[2] * SUN_PAGE[2];
    const u = r();
    if (u < o) return 1;
    if (rr > 0.6 && sun > 0.25) return u < 0.45 ? 2 : 0;
    if (rr < 0.5 || sun < -0.3) return u < 0.62 ? 3 : 0;
    return u < 0.74 ? 0 : u < 0.9 ? 3 : 2;
  };
}
