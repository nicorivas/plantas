/* Árboles y arbustos: los que crecen por colonización del espacio. */

import { segmentHitsAny, wrapAngle } from "../core/geom";
import { type Rng, gauss, range } from "../core/rng";
import { type BendParams, DEFAULT_BEND } from "../physics/bend";
import { DEFAULT_LEAF, type LeafParams } from "../physics/leaves";
import { SkeletonBuilder } from "../skeleton";
import { mix } from "../core/color";
import { type BarkName, type BarkSpec, barkLook, resolveBark } from "../render/bark";
import { type Architecture, type CrownShape, type Frame, growScaffolds, sag, sowCrown, stemTones } from "./architecture";
import { colonize, smooth, sowEllipse } from "./colonize";
import { freeDistance, lightAt } from "./light";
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
  whorl?: number;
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
}

/** La arquitectura por omisión de cada copa (referencias/arboles-y-tallos.md, §4). */
const CROWNS: Record<CrownShape, Omit<Architecture, "shape"> & { w: number }> = {
  round: { w: 0.85, bole: 0.26, crownBase: 0.3, excurrent: false, angleLow: 62, angleHigh: 32, scaffolds: 6, whorl: 1, divergence: 137.5, reach: 0.95, rise: 0.0035, droop: 0.6, upturn: 0.6, zigzag: 0.07, forks: 2 },
  spreading: { w: 1.2, bole: 0.2, crownBase: 0.26, excurrent: false, angleLow: 72, angleHigh: 42, scaffolds: 6, whorl: 1, divergence: 140, reach: 1, rise: 0.003, droop: 0.5, upturn: 0.5, zigzag: 0.08, forks: 3 },
  weeping: { w: 0.85, bole: 0.2, crownBase: 0.24, excurrent: false, angleLow: 55, angleHigh: 35, scaffolds: 6, whorl: 1, divergence: 120, reach: 0.95, rise: 0.002, droop: 0.45, upturn: -0.4, zigzag: 0, forks: 2 },
  columnar: { w: 0.32, bole: 0.08, crownBase: 0.1, excurrent: true, angleLow: 28, angleHigh: 14, scaffolds: 11, whorl: 1, divergence: 137.5, reach: 1, rise: 0.006, droop: 0.08, upturn: 0.4, zigzag: 0.04, forks: 0 },
  conical: { w: 0.5, bole: 0.12, crownBase: 0.14, excurrent: true, angleLow: 92, angleHigh: 55, scaffolds: 13, whorl: 1, divergence: 137.5, reach: 1, rise: 0.002, droop: 0.5, upturn: 0.55, zigzag: 0.03, forks: 0 },
  flame: { w: 0.45, bole: 0.15, crownBase: 0.18, excurrent: true, angleLow: 60, angleHigh: 30, scaffolds: 10, whorl: 1, divergence: 137.5, reach: 1, rise: 0.004, droop: 0.25, upturn: 0.5, zigzag: 0.05, forks: 0 },
  umbrella: { w: 1.25, bole: 0.55, crownBase: 0.6, excurrent: false, angleLow: 55, angleHigh: 38, scaffolds: 4, whorl: 1, divergence: 150, reach: 1, rise: 0.002, droop: 0.25, upturn: 0.25, zigzag: 0.05, forks: 3 },
};

const DEG = Math.PI / 180;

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
    scaffolds: o.scaffolds ?? C.scaffolds, whorl: o.whorl ?? C.whorl, divergence: C.divergence * DEG,
    droop: o.droop ?? C.droop, upturn: o.upturn ?? C.upturn, zigzag: o.zigzag ?? C.zigzag,
  };
  const barkSpec = resolveBark(o.bark, "oak");
  const slender = o.slender ?? 30;
  return {
    kind: "tree",
    reach: Math.max(H, W) + 60,
    bend: { ...DEFAULT_BEND, bend: 0.26, sway: 5.5, swayTrunk: 1.6, damping: 0.25, ...o.bend },
    leaf: { ...DEFAULT_LEAF, shed: o.shed ?? 0, regrow: o.regrow ?? 0, ...o.leafMotion },
    look: (p: Palette) => {
      const bark = barkLook(p, barkSpec);
      return {
        stems: o.colors?.stems ?? barkTones(p, bark),
        leaves: o.colors?.leaves ?? (o.autumn ? p.autumn : o.needles ? p.needles : p.leaves),
        flowers: o.colors?.flowers ?? p.flowers,
        pollen: o.colors?.pollen ?? p.pollen,
        leaf: resolveLeaf(o.leaf, "elliptic"),
        bark: o.colors?.stems ? undefined : bark,
      };
    },
    grow(ctx: GrowContext): Grown {
      const r = ctx.rng;
      const ra = W / 2;
      const reach = H * 1.1;
      const rTrunk = (H / slender / 2) * (o.trunk ?? 1);

      // primero el tronco, hacia la luz; la copa va donde él llegue, no encima de la base
      const b = new SkeletonBuilder();
      b.node(ctx.x, ctx.y, -1, 0);
      const crownBase = arch.crownBase * H;
      const top = arch.excurrent ? H * 0.96 : crownBase + (H - crownBase) * 0.32;
      const tr = growTrunk(b, r, ctx, step, top, reach, rTrunk, o.gnarl ?? 0);
      const T = b.count;
      const lateral = (tr.x - ctx.x) * -ctx.uy + (tr.y - ctx.y) * ctx.ux;
      const frame: Frame = { trunk: T, H, ra, step, lateral, scaffoldR: rTrunk * 0.55 };
      // después las ramas madre, y la colonización llena la copa desde ellas
      const b0 = growScaffolds(b, r, ctx, arch, frame);
      const area = H * (1 - arch.crownBase) * ra * 1.6;
      const count = Math.round(((o.density ?? 1) * area * 0.75) / (step * step * 0.9));
      const [ax, ay] = sowCrown(r, ctx, arch, frame, count, reach);
      const hBole = arch.bole * H;
      const iters = colonize(b, ax, ay, {
        step, influence: step * (o.influence ?? 6.5), kill: step * (o.kill ?? 1.4), tropism: 0.16, ux: ctx.ux, uy: ctx.uy, jitter: 0.25,
        maxIter: 260, maxNodes: 6000, solids: ctx.solids, margin: 2, bounds: ctx.bounds, rng: r, birth0: b0 + 1, spaced: true,
        skip: (i) => i < T && (b.x(i) - ctx.x) * ctx.ux + (b.y(i) - ctx.y) * ctx.uy < hBole,
      });
      smooth(b, T, 2, ctx.solids, 2);
      sag(b, r, ctx, arch, frame);
      if (crown === "weeping") weep(b, r, ctx, step, b0 + iters);
      else if (o.pendulous) weep(b, r, ctx, step, b0 + iters, o.pendulous.fraction, o.pendulous.length[0], o.pendulous.length[1]);
      normalizeBirth(b, b0 + iters + (crown === "weeping" || o.pendulous ? 14 : 0));
      foliate(b, r, {
        size: o.leafSize ?? Math.min(14, Math.max(7, H / 34)), foliage: o.foliage ?? 0.9, tones: 4,
        spec: resolveLeaf(o.leaf, "elliptic"), blossoms: o.blossoms ?? 0, nearTip: o.clothed === true ? 60 : typeof o.clothed === "number" ? o.clothed : 24,
        tuft: resolveLeaf(o.leaf, "elliptic").form === "needle" ? (o.tuft ?? 4) : 0,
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
}

export function bush(o: BushOptions = {}): Species {
  const H = o.height ?? 100;
  const W = o.width ?? H * 1.8;
  const step = o.step ?? 6;
  return {
    kind: "bush",
    reach: Math.max(H, W) + 40,
    bend: { ...DEFAULT_BEND, bend: 0.32, sway: 6, swayTrunk: 2.5, ...o.bend },
    leaf: { ...DEFAULT_LEAF, shed: o.shed ?? 0, regrow: o.regrow ?? 0, ...o.leafMotion },
    look: (p: Palette) => ({
      stems: o.colors?.stems ?? [p.bark],
      leaves: o.colors?.leaves ?? (o.autumn ? p.autumn : p.leaves),
      flowers: o.colors?.flowers ?? p.flowers,
      pollen: o.colors?.pollen ?? p.pollen,
      leaf: resolveLeaf(o.leaf, "orbicular"),
    }),
    grow(ctx: GrowContext): Grown {
      const r = ctx.rng;
      const b = new SkeletonBuilder();
      const pins: Pin[] = [];
      const stems = Math.max(1, o.stems ?? 4);
      const edgeLen = ctx.anchor ? (ctx.side % 2 === 0 ? ctx.anchor.w : ctx.anchor.h) : 0;
      for (let k = 0; k < stems; k++) {
        const off = (k - (stems - 1) / 2) * W * 0.06 + gauss(r, W * 0.01);
        const t = edgeLen > 0 ? ctx.at + off / edgeLen : ctx.at;
        const [x, y] = ctx.anchor ? edgePoint(ctx.anchor, ctx.side, t, 0) : [ctx.x - ctx.uy * off, ctx.y + ctx.ux * off];
        pins.push({ node: b.node(x, y, -1, 0), side: ctx.side, t, off: 0 });
      }
      const rb = H * 0.6, ra = W / 2;
      const cx = ctx.x + ctx.ux * H * 0.42, cy = ctx.y + ctx.uy * H * 0.42;
      const count = Math.round(((o.density ?? 1) * Math.PI * ra * rb) / (step * step * 0.8));
      // media elipse: un arbusto no crece bajo tierra
      const [ax, ay] = sowEllipse(r, cx, cy, ctx.ux, ctx.uy, ra, rb, count, ctx.solids, step, ctx.bounds, undefined, (u) => u > -0.62);
      const iters = colonize(b, ax, ay, {
        step, influence: step * 7, kill: step * 1.3, tropism: 0.06, ux: ctx.ux, uy: ctx.uy, jitter: 0.35,
        maxIter: 200, maxNodes: 4000, solids: ctx.solids, margin: 2, bounds: ctx.bounds, rng: r, birth0: 0,
      });
      smooth(b, stems, 2, ctx.solids, 2);
      normalizeBirth(b, iters);
      foliate(b, r, { size: o.leafSize ?? 7, foliage: o.foliage ?? 0.95, tones: 4, spec: resolveLeaf(o.leaf, "orbicular"), blossoms: o.berries ?? 0, nearTip: 14 });
      const skeleton = b.build({ radius: "leonardo", tipRadius: 0.45, leonardo: 2.4 });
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
function growTrunk(b: SkeletonBuilder, r: Rng, ctx: GrowContext, step: number, top: number, reach: number, rTrunk = 0, gnarl = 0) {
  const { ux, uy, solids } = ctx;
  const up = Math.atan2(uy, ux);
  const px = -uy, py = ux;
  // adónde ir: el punto con luz a la altura de la copa que menos se aparta de la vertical
  const [tx, ty] = lightTarget(ctx, top, reach);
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
      const free = freeDistance(x, y, cx, cy, solids, CLEAR, LOOK) / LOOK;
      const lit = lightAt(x + cx * step * 6, y + cy * step * 6, ux, uy, solids, reach);
      const score = 1.6 * Math.cos(a - goal) + 0.8 * lit + 0.4 * Math.cos(d) - 3 * (1 - free) ** 2;
      if (score > bestS) { bestS = score; bestA = a; }
    }
    ang += Math.max(-MAX_TURN, Math.min(MAX_TURN, wrapAngle(bestA - ang)));
    // un vaivén leve, el de un tronco que no es una regla; el de un olivo, una torsión
    let a = ang + Math.sin(k * 0.45 + ph) * 0.012 + gnarl * (Math.sin(k * 0.21 + ph) * 0.09 + Math.sin(k * 0.53 + ph * 2) * 0.05);
    let nx = x + Math.cos(a) * step, ny = y + Math.sin(a) * step;
    if (segmentHitsAny(x, y, nx, ny, solids, k > 3 ? hit : 2)) {
      // no lo vio venir: un giro más fuerte, o se detiene ahí
      let ok = false;
      for (const d of [0.25, -0.25, 0.5, -0.5, 0.8, -0.8]) {
        a = ang + d; nx = x + Math.cos(a) * step; ny = y + Math.sin(a) * step;
        if (!segmentHitsAny(x, y, nx, ny, solids, k > 3 ? hit : 2)) { ang = a; ok = true; break; }
      }
      if (!ok) break;
    }
    i = b.node(nx, ny, i, k);
    x = nx; y = ny; path += step;
    const h = (x - ctx.x) * ux + (y - ctx.y) * uy;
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
function lightTarget(ctx: GrowContext, top: number, reach: number): [number, number] {
  const { ux, uy, solids } = ctx;
  const px = -uy, py = ux;
  let best: [number, number] = [ctx.x + ux * top, ctx.y + uy * top], bestS = -Infinity;
  for (const hf of [0.8, 1, 1.25]) for (let k = -24; k <= 24; k++) {
    const h = top * hf, sd = (k / 24) * reach * 0.8;
    const x = ctx.x + ux * h + px * sd, y = ctx.y + uy * h + py * sd;
    const B = ctx.bounds;
    if (x < B.x || x > B.x + B.w || y < B.y || y > B.y + B.h) continue;
    let inside = false;
    for (const s of solids) if (x > s.x - 24 && x < s.x + s.w + 24 && y > s.y - 24 && y < s.y + s.h + 24) { inside = true; break; }
    if (inside) continue;
    const score = lightAt(x, y, ux, uy, solids, reach) - (0.6 * Math.abs(sd)) / reach - (0.15 * Math.abs(hf - 1));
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
  for (let i = 1; i < n; i++) {
    if (kids[i] !== 0 || r() > frac) continue;
    const p = b.parentOf(i);
    let dx = b.x(i) - b.x(p), dy = b.y(i) - b.y(p);
    let x = b.x(i), y = b.y(i), parent = i;
    const segs = segsMin + Math.floor(r() * (segsMax - segsMin));
    for (let s = 0; s < segs; s++) {
      dx = dx * 0.55 + gx * 0.45 * step + (r() - 0.5) * 1.2;
      dy = dy * 0.55 + gy * 0.45 * step + (r() - 0.5) * 1.2;
      const L = Math.hypot(dx, dy) || 1;
      dx = (dx / L) * step; dy = (dy / L) * step;
      const nx = x + dx, ny = y + dy;
      // no bajo el suelo, ni a través de un div
      if ((nx - ctx.x) * ctx.ux + (ny - ctx.y) * ctx.uy < 10) break;
      if (segmentHitsAny(x, y, nx, ny, ctx.solids, 2)) break;
      parent = b.node(nx, ny, parent, birth0 + s);
      x = nx; y = ny;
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
  /** Solo nodos con a lo más tantos descendientes: hojas cerca de las puntas. */
  nearTip?: number;
  /** Agujas por nodo, en abanico (pinos). Sin esto, hojas sueltas. */
  tuft?: number;
}

/** Viste las ramas: hojas cerca de las puntas, un racimo en cada punta, flores si hay. */
export function foliate(b: SkeletonBuilder, r: Rng, o: FoliateOptions) {
  const n = b.count;
  const sub = new Int32Array(n).fill(1), kids = new Int32Array(n);
  for (let i = n - 1; i > 0; i--) {
    const p = b.parentOf(i);
    if (p >= 0) { sub[p] += sub[i]; kids[p]++; }
  }
  const near = o.nearTip ?? 6;
  const narrow = o.spec.form === "needle" || o.spec.aspect < 0.2;
  for (let i = 1; i < n; i++) {
    if (b.parentOf(i) < 0 || sub[i] > near) continue;
    const birth = Math.min(1, b.birthOf(i) + 0.05);
    // las de la punta son las más nuevas y las más chicas
    const young = Math.min(1, sub[i] / near);
    const add = (ang: number, scale: number) => {
      const L = o.size * scale * range(r, 0.7, 1.25) * (0.7 + 0.3 * young);
      b.leaf(i, ang, L, range(r, 0.85, 1.15), Math.floor(r() * o.tones), birth);
    };
    if (o.tuft && o.tuft > 1) {
      // agujas en fascículos: un abanico en cada nodo, más lleno en las puntas
      const m = kids[i] === 0 ? o.tuft + 2 : r() < o.foliage ? o.tuft : 0;
      for (let q = 0; q < m; q++) add(((q + 0.5) / m - 0.5) * 2.2 + gauss(r, 0.08), kids[i] === 0 ? 1 : 0.9);
      continue;
    }
    if (kids[i] === 0) {
      add(-0.65 + gauss(r, 0.1), 0.9);
      add(gauss(r, 0.12), 1);
      add(0.65 + gauss(r, 0.1), 0.9);
      if (o.blossoms > 0 && r() < o.blossoms) b.flower(i, o.size * range(r, 0.45, 0.65), 5, Math.floor(r() * 4), Math.min(1, birth + 0.08));
      continue;
    }
    if (r() > o.foliage) continue;
    const side = r() < 0.5 ? -1 : 1;
    add(side * range(r, 0.5, 1.05), 1);
    if (!narrow && r() < 0.75) add(-side * range(r, 0.5, 1.05), 0.9);
  }
}

