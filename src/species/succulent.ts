/* Suculentas: rosetas carnosas, un arbolito de jade, colas que cuelgan y piedras vivas.
 *
 * Una roseta suculenta es 3D, y la librería dibuja de perfil (referencias/cactus-y-suculentas.md,
 * §4). La hoja n va en el azimut n·137,5° y con una elevación que sube de afuera hacia
 * adentro: las externas casi horizontales, las internas casi verticales. Se proyecta: su
 * dirección en pantalla es (cos e · sin φ, sin e) y su profundidad z = cos e · cos φ. Las de
 * los costados se ven largas; las de adelante y atrás, cortas y anchas. Se pintan de atrás
 * hacia adelante, y cada una sabe qué cara muestra: las de atrás, la de arriba; las de
 * adelante, la quilla; las de los costados, el canto. Eso es lo que da la alcachofa.
 *
 * Las hojas son carnosas (`leaves/fleshy.ts`): grosor, pruina, punta roja, ventanas, dientes.
 * Casi no se mueven con el viento.
 */

import { insideAny3, segmentHitsAny, segmentHitsAny3 } from "../core/geom";
import { norm, perpFrame } from "../core/quat";
import { branchDir } from "./phyllotaxis";
import { potGuide } from "./trail";
import { type Rng, gauss, range } from "../core/rng";
import { fleshGreens, fleshTone } from "../leaves/fleshy";
import { type LeafName, type LeafSpec, resolveLeaf } from "../leaves/spec";
import { mix } from "../core/color";
import { type BendParams, DEFAULT_BEND } from "../physics/bend";
import type { BarkSpec } from "../render/bark";
import { DEFAULT_LEAF, type LeafParams } from "../physics/leaves";
import { SkeletonBuilder } from "../skeleton";
import { type BarkLook, type ColorOverride, type GrowContext, type Grown, type Palette, type Pin, type Species, edgePoint } from "./types";

const GOLDEN = (137.508 * Math.PI) / 180;
const DEG = Math.PI / 180;

interface Common {
  /** El genoma de las hojas: por omisión, el de la especie. */
  leaf?: LeafSpec | LeafName;
  colors?: ColorOverride;
  bend?: Partial<BendParams>;
  leafMotion?: Partial<LeafParams>;
}

/** Rígidas: una roseta carnosa no se mece como un helecho. */
const STIFF: BendParams = { ...DEFAULT_BEND, bend: 0.05, sway: 5, swayTrunk: 3, damping: 0.45, stiffness: 1.2 };
const STIFF_LEAF: LeafParams = { ...DEFAULT_LEAF, flutter: 0.04, frequency: 6, damping: 0.4 };

/** Una hoja que espera su turno: se agregan al esqueleto de atrás hacia adelante. */
interface Pending {
  node: number;
  angle: number;
  length: number;
  width: number;
  tone: number;
  birth: number;
  age: number;
  face: number;
  curl: number;
  z: number;
  /** La orientación 3D de verdad (punta y normal de la cara de arriba); con ella, `length` es el largo real. */
  tip?: V3;
  nrm?: V3;
}

type V3 = [number, number, number];

function emit(b: SkeletonBuilder, leaves: Pending[]) {
  leaves.sort((a, c) => a.z - c.z);
  for (const l of leaves) {
    const k = b.leaf(l.node, l.angle, l.length, l.width, l.tone, l.birth, l.age, l.face, l.curl);
    if (l.tip && l.nrm) b.leafPose(k, l.tip, l.nrm);
  }
}

/**
 * El ancho que se le pide al genoma para el dibujo 2D, que proyecta la pose 3D: lo que
 * mostraba antes (`apparent` veces su ancho), pero nunca más ancho que el genoma. Agrandarlo
 * para que una hoja de canto se viera gruesa en 2D ensanchaba las sondas de la física, y una
 * tarjeta que bajaba sobre la echeveria o el agave dejaba hojas apoyadas entrando 0,2–14 px. El
 * 3D no usa este ancho: dibuja el grosor. Es la misma cuenta que `project` en physics/leaves.ts
 * (con su mínimo de 0,08).
 */
function fit2D(d: V3, n: V3, apparent: number): number {
  const wx = n[1] * d[2] - n[2] * d[1], wy = n[2] * d[0] - n[0] * d[2];
  const f = Math.hypot(d[0], d[1]), fo = Math.max(0.25, f);
  const pw = f > 1e-6 ? Math.abs(wx * -d[1] + wy * d[0]) / f : Math.hypot(wx, wy);
  const ws = Math.min(1.6, Math.max(0.08, pw / fo));
  return Math.min(1.0, apparent / ws);
}

/**
 * Una hoja que no pasa detrás de la pared: si la punta quedaría a menos de 2 px de ella, la
 * parte de la dirección que va hacia atrás se achica (la hoja se abre más hacia el costado).
 */
function keepFront(d: V3, z0: number, L: number): V3 {
  const zt = z0 + d[2] * L;
  if (d[2] >= 0 || zt >= 2) return d;
  const want = -Math.max(0, z0 - 2) / L, side = Math.hypot(d[0], d[1]) || 1e-6;
  const k = Math.sqrt(Math.max(0, 1 - want * want)) / side;
  return [d[0] * k, d[1] * k, want];
}

/** El marco de una planta: dónde nace, hacia dónde es arriba y el ancho de la tierra. */
interface Frame {
  ux: number; uy: number; px: number; py: number; up: number;
  /** Largo del borde en que nace (la tierra del macetero), o 0 sin ancla. */
  edge: number;
}

function frame(ctx: GrowContext): Frame {
  const { ux, uy } = ctx;
  const A = ctx.anchor;
  return { ux, uy, px: -uy, py: ux, up: Math.atan2(uy, ux), edge: A ? (ctx.side % 2 === 0 ? A.w : A.h) : 0 };
}

/** Un punto de la tierra corrido `off` px del punto de nacimiento, y su proporción en el borde. */
function soil(ctx: GrowContext, f: Frame, off: number): { x: number; y: number; t: number } {
  const A = ctx.anchor;
  const t = f.edge > 0 ? Math.max(0, Math.min(1, ctx.at + off / f.edge)) : ctx.at;
  const [x, y] = A ? edgePoint(A, ctx.side, t, 0) : [ctx.x + f.px * off, ctx.y + f.py * off];
  return { x, y, t };
}

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/* ─── la roseta proyectada ──────────────────────────────────────────────────── */

interface Ring {
  root: number;
  x: number;
  y: number;
  count: number;
  /** Largo de la hoja más vieja (la de afuera), px. */
  length: number;
  /** Cuánto más corta es la más nueva, en fracción. */
  shrink: number;
  /** Elevación de la hoja de afuera y la de adentro, en radianes. */
  e0: number;
  e1: number;
  /** Alto del eje en que se insertan las hojas, px. */
  height: number;
  /** Grosor sobre ancho de la hoja, y ancho sobre largo. */
  thick: number;
  aspect: number;
  /** Curvatura del nervio: positiva hacia el suelo, negativa hacia el cielo. */
  arch: number;
  /** Cómo sube la elevación hacia el centro: más de 1 deja más hojas abiertas. */
  ePow?: number;
  /** Dos filas opuestas en vez de espiral: el abanico del aloe joven. */
  distich?: boolean;
  /** Profundidad del centro de la roseta, px: un hijuelo de atrás se pinta antes que la madre. */
  zc: number;
  /** La z de su eje (la de la base más zc). */
  z: number;
  birth0: number;
}

function ring(b: SkeletonBuilder, f: Frame, o: Ring, r: Rng, out: Pending[]) {
  // el eje: las hojas de afuera se insertan un poco sobre la tierra, no en ella. En una
  // roseta de hojas erguidas (aloe, haworthia, cooperi) ese poco es 1,5 px: si las de afuera
  // salieran a 4 px, el eje asomaría bajo ellas como un palito
  const H = Math.max(o.height, 4);
  const segs = Math.max(1, Math.round(H / 4));
  const low = o.e0 >= 25 * DEG ? 1.5 : 0;
  const axis = [o.root];
  for (let k = 1; k <= segs; k++) {
    const h = low ? low + ((H - low) * (k - 1)) / Math.max(1, segs - 1) : (H * k) / segs;
    axis.push(b.node(o.x + f.ux * h, o.y + f.uy * h, axis[k - 1], o.birth0 * 0.5, 1.6, 1, o.z));
  }
  const n = o.count, phase = r() * Math.PI * 2;
  for (let k = 0; k < n; k++) {
    // t = 0 la de afuera, la más vieja; t = 1 la del centro, la más nueva
    const t = n === 1 ? 1 : k / (n - 1);
    const age = 1 - t;
    const phi = o.distich ? phase + (k % 2) * Math.PI + gauss(r, 0.1) : phase + k * GOLDEN + gauss(r, 0.05);
    const e = o.e0 + (o.e1 - o.e0) * Math.pow(t, o.ePow ?? 1) + gauss(r, 0.05);
    const L = o.length * (1 - o.shrink * Math.pow(t, 1.2)) * range(r, 0.9, 1.08);
    const sx = Math.cos(e) * Math.sin(phi), sy = Math.sin(e);
    const z = Math.cos(e) * Math.cos(phi);
    // el ancho aparente que dibujaba el 2D: la proyección del largo, del ancho y del grosor (una
    // hoja de canto se ve más ancha que su grosor: es cóncava y se curva en la punta)
    const lp = Math.max(1e-3, Math.hypot(sx, sy));
    const Wa = o.aspect, Ta = o.thick * Wa;
    const Aa = (Wa * Math.abs(Math.cos(phi) * Math.sin(e)) + Ta * Math.abs(Math.sin(phi) * Math.cos(2 * e))) / lp;
    const apparent = Math.max(0.62, Math.min(2.4, Aa / (Wa * Math.max(0.3, lp))));
    // la dirección en pantalla, desde el eje
    const dx = f.px * sx + f.ux * sy, dy = f.py * sx + f.uy * sy;
    const ang = Math.atan2(dy, dx);
    // cuánto se ve de la cara de arriba: la normal de la hoja contra quien mira
    const face = 0.5 - 0.5 * Math.sin(e) * Math.cos(phi);
    const down = Math.sign(-f.uy * Math.cos(ang) + f.ux * Math.sin(ang)) || 1;
    const curl = down * o.arch * (0.3 + 0.7 * age) * range(r, 0.8, 1.2);
    const tone = t > 0.75 ? 1 : z < -0.3 ? 2 : 0;
    // en 3D: la dirección de verdad (el azimut áureo y la elevación) y la normal de la cara de
    // arriba, que mira al centro y al cielo. El largo es el real: la proyección la hace quien dibuja
    const hx = f.px * Math.sin(phi), hy = f.py * Math.sin(phi), hz = Math.cos(phi);
    const d = keepFront([Math.cos(e) * hx + Math.sin(e) * f.ux, Math.cos(e) * hy + Math.sin(e) * f.uy, Math.cos(e) * hz], o.z, L);
    const up: V3 = [f.ux, f.uy, 0];
    const du = d[0] * up[0] + d[1] * up[1];
    const nrm: V3 = [up[0] - du * d[0], up[1] - du * d[1], -du * d[2]];
    out.push({
      node: axis[Math.min(segs, Math.max(1, Math.round(Math.pow(t, 0.8) * segs)))], angle: wrap(ang - f.up), length: L, width: fit2D(d, nrm, apparent), tone,
      birth: Math.min(1, o.birth0 + 0.6 * t * range(r, 0.9, 1.05)), age, face, curl, z: o.zc + z * L, tip: d, nrm,
    });
  }
  return axis[axis.length - 1];
}

export interface SucculentOptions extends Common {
  /** Ancho de la roseta, px (en el aloe y el agave, su alto). */
  size?: number;
  /** Hojas de la roseta madre. */
  count?: number;
  /** Hijuelos a los lados. */
  pups?: number;
  /** Vara floral: sí, no, o la probabilidad de que la tenga. */
  flower?: boolean | number;
  /** Agave: el cultivar `Marginata`, de margen amarillo. */
  marginata?: boolean;
}

interface RosetteKind {
  kind: string;
  leaf: LeafName;
  tone: Parameters<typeof fleshTone>[1];
  size: number;
  count: number;
  /** Largo de la hoja de afuera, en fracción de `size`. */
  length: number;
  shrink: number;
  e0: number;
  e1: number;
  /** Alto del eje, en fracción de `size`. */
  height: number;
  ePow?: number;
  arch: number;
  pups: number;
  /** Hojas y largo de un hijuelo, en fracción de los de la madre; y si es un abanico. */
  pupCount: number;
  pupLength: number;
  pupDistich?: boolean;
  flower: number;
  /** La vara: alto en fracción de `size`, colores de flor (función de la paleta), cuántas. */
  stalk?: { height: number; flowers: (p: Palette) => string[]; stalk: (p: Palette) => string; n: number; size: number; petals: number };
}

function rosetteSpecies(K: RosetteKind, o: SucculentOptions): Species {
  let spec = resolveLeaf(o.leaf, K.leaf);
  if (o.marginata && spec.fleshy) spec = { ...spec, fleshy: { ...spec.fleshy, rim: 0.018, tones: { ...spec.fleshy.tones, rim: "marginata" } } };
  const size = o.size ?? K.size;
  const count = Math.max(3, o.count ?? K.count);
  const stalkH = K.stalk ? K.stalk.height * size : 0;
  return {
    kind: K.kind,
    reach: size * 0.75 + stalkH + 30,
    // en 3D la roseta es un volumen: las hojas de atrás llegan a la pared si nace pegada a ella
    depth: K.length * size * Math.cos(K.e0) + 3,
    bend: { ...STIFF, ...o.bend },
    leaf: { ...STIFF_LEAF, ...o.leafMotion },
    look: (p: Palette) => ({
      stems: o.colors?.stems ?? [mix(fleshTone(p, K.tone), p.bark, 0.5), K.stalk ? K.stalk.stalk(p) : fleshTone(p, K.tone)],
      leaves: o.colors?.leaves ?? fleshGreens(p, K.tone),
      flowers: o.colors?.flowers ?? (K.stalk ? K.stalk.flowers(p) : p.flowers),
      pollen: o.colors?.pollen ?? p.pollen,
      leaf: spec,
    }),
    grow(ctx: GrowContext): Grown {
      const r = ctx.rng, f = frame(ctx), b = new SkeletonBuilder(ctx.z);
      const pins: Pin[] = [];
      const leaves: Pending[] = [];
      const thick = spec.fleshy?.thick ?? 0.4;
      const L = K.length * size;
      const base = soil(ctx, f, 0);
      const root = b.node(base.x, base.y, -1, 0, 2, 0);
      pins.push({ node: root, side: ctx.side, t: base.t, off: 0 });
      const z0 = b.z0;
      const top = ring(b, f, {
        root, x: base.x, y: base.y, count, length: L, shrink: K.shrink, e0: K.e0, e1: K.e1, height: K.height * size,
        thick, aspect: spec.aspect, arch: K.arch, ePow: K.ePow, zc: 0, z: z0, birth0: 0.05,
      }, r, leaves);
      // hijuelos: rosetas chicas a los lados, dentro de la tierra
      const nPups = Math.max(0, Math.round(o.pups ?? K.pups));
      const room = f.edge > 0 ? f.edge * 0.42 : size * 0.6;
      const a0 = r() * Math.PI * 2;
      for (let k = 0; k < nPups; k++) {
        // alrededor de la madre, a 137,5° uno del siguiente (a todos lados, no solo a izquierda y
        // derecha); del tercero en adelante, más cerca
        const rho = Math.min(room, size * range(r, 0.32, 0.5)) * (k < 2 ? 1 : 0.55), a = a0 + k * 2.39996;
        const off = rho * Math.cos(a);
        const at = soil(ctx, f, off);
        const sc = range(r, 0.75, 1.15);
        // el hijuelo, delante o detrás de la madre, sin que sus hojas de atrás pasen la pared
        const zc = Math.max(-(z0 - 2 - L * K.pupLength * sc * 0.5), rho * Math.sin(a));
        const pr = b.node(at.x, at.y, -1, 0.3, 1.5, 0, z0 + zc);
        pins.push({ node: pr, side: ctx.side, t: at.t, off: 0 });
        ring(b, f, {
          root: pr, x: at.x, y: at.y, count: Math.max(3, Math.round(count * K.pupCount * sc)), length: L * K.pupLength * sc,
          shrink: K.shrink, e0: K.e0 + 0.1, e1: K.e1, height: K.height * size * 0.4, thick, aspect: spec.aspect,
          arch: K.arch * 0.6, ePow: K.ePow, distich: K.pupDistich, zc, z: z0 + zc, birth0: 0.35,
        }, r, leaves);
      }
      // la vara floral: sale del centro y se arquea hacia un lado, con flores en la punta
      const wants = typeof o.flower === "boolean" ? o.flower : r() < (o.flower ?? K.flower);
      if (K.stalk && wants) {
        const S = K.stalk, H = S.height * size * range(r, 0.85, 1.1);
        const segs = Math.max(4, Math.round(H / 7));
        // se arquea hacia un lado, en cualquier azimut (si iría contra la pared, hacia adelante)
        const lean = range(r, 0.25, 0.5), psi = r() * Math.PI * 2;
        const hx = f.px * Math.cos(psi), hy = f.py * Math.cos(psi), hz = Math.sin(psi) < 0 && z0 < H * 0.5 ? -Math.sin(psi) : Math.sin(psi);
        let x = b.x(top), y = b.y(top), z = b.z(top), node = top, el = lean * 0.3;
        for (let q = 1; q <= segs; q++) {
          const t = q / segs;
          el += (lean * 1.6) / segs * (t < 0.6 ? 0.4 : 1.6);
          const c = Math.cos(el), sn = Math.sin(el), l = H / segs;
          const nx = x + (f.ux * c + hx * sn) * l, ny = y + (f.uy * c + hy * sn) * l, nz = Math.max(3, z + hz * sn * l);
          if (segmentHitsAny3(x, y, z, nx, ny, nz, ctx.solids, 2)) break;
          node = b.node(nx, ny, node, 0.75 + 0.15 * t, 1.6 - 0.7 * t, 1, nz);
          x = nx; y = ny; z = nz;
          if (t > 0.55 && (q % 2 === 0 || q === segs)) for (let j = 0; j < Math.max(1, Math.round(S.n / 4)); j++)
            b.flower(node, S.size * range(r, 0.75, 1.1) * (0.7 + 0.3 * t), S.petals, Math.floor(r() * 3), 0.88 + 0.1 * t);
        }
      }
      emit(b, leaves);
      return { skeleton: b.build({ radius: "given" }), pins };
    },
  };
}

/** Echeveria: roseta compacta de ángulo áureo, azulada de pruina, con las puntas rosadas. */
export const echeveria = (o: SucculentOptions = {}) => rosetteSpecies({
  kind: "echeveria", leaf: "echeveria", tone: "echeveria", size: 92, count: 36, length: 0.44, shrink: 0.6,
  e0: 7 * DEG, e1: 74 * DEG, ePow: 1.7, height: 0.1, arch: -0.12, pups: 0, pupCount: 0.4, pupLength: 0.45, flower: 0.3,
  // E. elegans: vara rosada de 25 cm, flores rosadas de punta amarilla (§4)
  stalk: {
    height: 0.8, n: 14, size: 5.5, petals: 5,
    stalk: (p) => mix(fleshTone(p, "blush"), fleshTone(p, "echeveria"), 0.45),
    flowers: (p) => [fleshTone(p, "blush"), mix(fleshTone(p, "blush"), p.pollen, 0.4), mix(fleshTone(p, "blush"), "#ffffff", 0.2)],
  },
}, o);

/** Aloe vera: hojas largas y erguidas con dientes pálidos y manchas, y hijuelos en abanico. */
export const aloe = (o: SucculentOptions = {}) => rosetteSpecies({
  kind: "aloe", leaf: "aloe", tone: "aloe", size: 110, count: 13, length: 0.68, shrink: 0.4,
  e0: 34 * DEG, e1: 82 * DEG, ePow: 1.2, height: 0.04, arch: 0.22, pups: 2, pupCount: 0.38, pupLength: 0.4, pupDistich: true, flower: 0,
  // vara de hasta 1 m con flores tubulares amarillas o naranja pálido
  stalk: {
    height: 1.4, n: 14, size: 3, petals: 0,
    stalk: (p) => mix(fleshTone(p, "aloe"), p.bark, 0.35),
    flowers: (p) => [mix(p.flowers[4] ?? p.pollen, p.pollen, 0.3), p.pollen, mix(p.pollen, fleshTone(p, "blush"), 0.4)],
  },
}, o);

/** Haworthia cebra: roseta de hojas angostas y erguidas con bandas blancas, en mata. */
export const haworthia = (o: SucculentOptions = {}) => rosetteSpecies({
  kind: "haworthia", leaf: "haworthia", tone: "haworthia", size: 62, count: 24, length: 0.56, shrink: 0.5,
  e0: 30 * DEG, e1: 82 * DEG, height: 0.05, arch: 0.08, pups: 2, pupCount: 0.5, pupLength: 0.6, flower: 0,
}, o);

/** Haworthia cooperi: rosetas chicas de hojas regordetas con la punta translúcida. */
export const cooperi = (o: SucculentOptions = {}) => rosetteSpecies({
  kind: "cooperi", leaf: "cooperi", tone: "cooperi", size: 60, count: 18, length: 0.4, shrink: 0.35,
  e0: 27 * DEG, e1: 76 * DEG, ePow: 0.8, height: 0.06, arch: -0.16, pups: 3, pupCount: 0.6, pupLength: 0.75, flower: 0,
}, o);

/** Agave americana: hojas rígidas y glaucas, con dientes pardos y espina; las de afuera se arquean. */
export const agave = (o: SucculentOptions = {}) => rosetteSpecies({
  kind: "agave", leaf: "agave", tone: "agave", size: 170, count: 20, length: 0.55, shrink: 0.55,
  e0: 6 * DEG, e1: 78 * DEG, ePow: 1.5, height: 0.03, arch: 0.32, pups: 1, pupCount: 0.35, pupLength: 0.3, flower: 0,
}, o);

/* ─── jade ──────────────────────────────────────────────────────────────────── */

export interface JadeOptions extends Common {
  /** Alto, px. */
  height?: number;
  /** Ancho de la copa, px. */
  width?: number;
  /** Largo de las hojas más grandes, px. */
  leafSize?: number;
  /** Ramilletes de flores estrelladas en las puntas: sí, no, o la probabilidad. */
  flowers?: boolean | number;
}

/** La piel del jade: lisa, con los anillos claros donde cayeron hojas (`render/bark.ts`). */
const JADE_BARK: BarkSpec = { name: "jade", pattern: "smooth", scale: 0.35, density: 1.6, flare: 0.45, buttress: 0 };

/**
 * Crassula ovata: un arbolito de tronco y ramas gruesos (más que la regla de Leonardo), que
 * se bifurca en horquetas; las hojas solo en las puntas, en pares que giran 90° de un par
 * al siguiente. Un par de costado se ve entero; uno de frente, una hoja corta adelante y
 * otra atrás. El tronco pasa de pardo grisáceo a verde hacia las puntas.
 */
export function jade(o: JadeOptions = {}): Species {
  const spec = resolveLeaf(o.leaf, "jade");
  const H = o.height ?? 110, Wc = o.width ?? H * 1.1, LS = o.leafSize ?? Math.max(10, H * 0.15);
  const R0 = H / 13;
  return {
    kind: "jade",
    reach: H + LS + 30,
    // los pares que van hacia atrás necesitan su largo entre el tallo y la pared
    depth: LS + 3,
    bend: { ...STIFF, bend: 0.09, sway: 4, swayTrunk: 2.2, damping: 0.35, stiffness: 1.6, ...o.bend },
    leaf: { ...STIFF_LEAF, flutter: 0.06, ...o.leafMotion },
    look: (p: Palette) => {
      const g = fleshTone(p, "jade");
      // el tronco viejo es pardo grisáceo con un dejo verde; las ramas nuevas, verdes (§4)
      const old = mix(p.bark, g, 0.22);
      const bark: BarkLook = {
        spec: JADE_BARK,
        colors: { base: old, dark: mix(old, "#000000", 0.32), light: mix(old, p.ink, 0.2) },
        shade: p.barkShade ?? "rgba(0,0,0,0.22)", shine: p.barkShine ?? "rgba(255,255,255,0.1)",
      };
      return {
        stems: o.colors?.stems ?? [old, mix(old, g, 0.5), mix(g, p.bark, 0.15)],
        bark: o.colors?.stems ? undefined : bark,
        leaves: o.colors?.leaves ?? fleshGreens(p, "jade"),
        flowers: o.colors?.flowers ?? [mix(p.flowers[2] ?? p.pollen, "#ffffff", 0.3), p.flowers[0], p.flowers[2] ?? p.pollen],
        pollen: o.colors?.pollen ?? p.pollen,
        leaf: spec,
      };
    },
    grow(ctx: GrowContext): Grown {
      const r = ctx.rng, f = frame(ctx), b = new SkeletonBuilder(ctx.z);
      const base = soil(ctx, f, 0);
      const root = b.node(base.x, base.y, -1, 0, R0, 0);
      const leaves: Pending[] = [];
      const tips: { node: number; z: number }[] = [];
      const toneOf = (rad: number) => (rad > R0 * 0.5 ? 0 : rad > R0 * 0.28 ? 1 : 2);
      // largo de cada orden, en fracción del alto: un tronco corto que se abre bajo, en ramas
      // gruesas, y cuatro órdenes de horquetas: una copa de 16 a 30 puntas, no un ramillete
      // en cada una de cuatro varas
      const LENS = [0.2, 0.22, 0.18, 0.14, 0.11];
      // entrenudo: un par de hojas cada ~0,4 de su largo, también en un jade grande (si no,
      // los pares se amontonan y un jade de 260 px pinta mil hojas)
      const step = Math.max(6, LS * 0.4);
      // en 3D: la copa es redonda vista desde arriba; las horquetas se abren cada una en el plano
      // perpendicular a la anterior (decusadas, como sus hojas), no todas en la página
      const z0 = ctx.z, zMin = (ctx.anchor?.back ?? 0) + 2;
      const up: V3 = [f.ux, f.uy, 0];
      const branch = (from: number, d: V3, len: number, rad: number, depth: number, birth0: number, az: number) => {
        const segs = Math.max(2, Math.round(len / step));
        let node = from, x = b.x(from), y = b.y(from), z = b.z(from);
        for (let q = 1; q <= segs; q++) {
          // sube hacia la luz con un zigzag leve; no se sale de la copa
          const lat = Math.hypot((x - base.x) * f.px + (y - base.y) * f.py, z - z0);
          const k = 0.03 + (lat > Wc / 2 ? 0.25 : 0);
          d = norm([d[0] + (up[0] - d[0]) * k + gauss(r, 0.06), d[1] + (up[1] - d[1]) * k + gauss(r, 0.06), d[2] * (1 - k) + gauss(r, 0.06)]);
          const L = len / segs, rr = rad * (1 - 0.16 * (q / segs));
          const nx = x + d[0] * L, ny = y + d[1] * L, nz = Math.max(zMin + rr + LS * 0.5, z + d[2] * L);
          if (segmentHitsAny3(x, y, z, nx, ny, nz, ctx.solids, rr + LS * 0.6)) { if (node !== from) tips.push({ node, z: gauss(r, H * 0.2) }); return; }
          node = b.node(nx, ny, node, Math.min(0.9, birth0 + 0.22 * (q / segs)), rr, toneOf(rr), nz);
          x = nx; y = ny; z = nz;
        }
        if (depth >= 4 || rad < 1.2) { tips.push({ node, z: gauss(r, H * 0.2) }); return; }
        const k = r() < (depth === 0 ? 0.5 : 0.25) ? 3 : 2;
        const spread = range(r, 0.45, 0.75) * (depth === 0 ? 1.1 : depth >= 2 ? 0.85 : 1);
        const azc = az + Math.PI / 2 + gauss(r, 0.25);
        for (let j = 0; j < k; j++) {
          // dos: a uno y otro lado; tres: además, una que sigue derecha
          const mid = k === 3 && j === 1;
          const c = branchDir(d, mid ? Math.abs(gauss(r, 0.1)) : (k === 2 ? spread * 0.5 : spread) + gauss(r, 0.1), azc + (j === 0 ? 0 : Math.PI) + gauss(r, 0.15));
          const cd = norm([c[0] + (up[0] - c[0]) * 0.1, c[1] + (up[1] - c[1]) * 0.1, c[2] * 0.9]);
          branch(node, cd, H * LENS[depth + 1] * range(r, 0.8, 1.15), rad * 0.72, depth + 1, Math.min(0.9, birth0 + 0.22), azc);
        }
      };
      const a0 = r() * Math.PI * 2;
      branch(root, branchDir(up, Math.abs(gauss(r, 0.1)), a0), H * LENS[0] * range(r, 0.8, 1.15), R0, 0, 0, a0);
      // las hojas: pares decusados en los cuatro últimos nodos de cada punta
      const used = new Set<number>();
      for (const tip of tips) {
        const chain = [tip.node];
        // una horqueta lleva un solo par aunque dos puntas lleguen a ella
        for (let k = b.parentOf(tip.node); chain.length < 4 && k > 0 && !used.has(k); k = b.parentOf(k)) chain.push(k);
        for (const k of chain) used.add(k);
        const phi0 = r() * Math.PI;
        chain.forEach((node, j) => {
          const phi = phi0 + j * Math.PI / 2;
          const L = LS * Math.min(1, 0.5 + 0.25 * j) * range(r, 0.88, 1.1);
          const age = Math.min(1, j / 2.5), birth = Math.min(1, 0.55 + 0.3 * (1 - age));
          // en 3D: el par se abre en el plano que forman el tallo y su azimut (pares decusados:
          // uno de costado, el siguiente hacia quien mira y hacia atrás), con la cara de arriba
          // hacia el tallo
          const pp = b.parentOf(node);
          const T = norm(pp >= 0 ? [b.x(node) - b.x(pp), b.y(node) - b.y(pp), b.z(node) - b.z(pp)] : [f.ux, f.uy, 0]);
          const tx = T[0], ty = T[1], tz = T[2];
          // alrededor del tallo: `phi` desde el lado de quien mira (en un tallo de la página, su costado es u)
          const [u, v] = perpFrame(T);
          const open = Math.min(1.3, 0.55 + 0.22 * j) + gauss(r, 0.06);
          for (const s of [1, -1]) {
            const hx = Math.sin(phi) * u[0] + Math.cos(phi) * v[0], hy = Math.sin(phi) * u[1] + Math.cos(phi) * v[1], hz = Math.sin(phi) * u[2] + Math.cos(phi) * v[2];
            // de costado en la página (para el dibujo 2D): lo que se abre más a lo ancho que hacia quien mira
            const side = Math.abs(hz) < 0.8;
            const d0: V3 = [Math.cos(open) * tx + s * Math.sin(open) * hx, Math.cos(open) * ty + s * Math.sin(open) * hy, Math.cos(open) * tz + s * Math.sin(open) * hz];
            const d = keepFront(d0, b.z(node), L);
            const dt = d[0] * tx + d[1] * ty + d[2] * tz;
            const nrm: V3 = norm([tx - dt * d[0], ty - dt * d[1], tz - dt * d[2]]);
            leaves.push(side
              ? { node, angle: s * open, length: L, width: fit2D(d, nrm, range(r, 0.92, 1.05)), tone: Math.floor(r() * 3), birth, age, face: 0.72, curl: NaN, z: tip.z + s * 0.1 * LS, tip: d, nrm }
              : { node, angle: s * (0.18 + 0.08 * j) + gauss(r, 0.05), length: L, width: fit2D(d, nrm, 1.25), tone: s > 0 ? 0 : 2, birth, age, face: s > 0 ? 0.25 : 0.85, curl: NaN, z: tip.z + s * LS, tip: d, nrm });
          }
        });
        const fl = typeof o.flowers === "boolean" ? (o.flowers ? 1 : 0) : o.flowers ?? 0;
        if (r() < fl) for (let j = 0; j < 5; j++) b.flower(tip.node, range(r, 3, 4.2), 5, Math.floor(r() * 3), 0.92);
      }
      emit(b, leaves);
      return { skeleton: b.build({ radius: "given" }), pins: [{ node: root, side: ctx.side, t: base.t, off: 0 }] };
    },
  };
}

/* ─── las que cuelgan ───────────────────────────────────────────────────────── */

export interface TrailOptions extends Common {
  /** Cuántas colas. */
  strands?: number;
  /** Largo típico de una cola, px. */
  length?: number;
  /** Largo de una hoja (o de una perla), px. */
  leafSize?: number;
}

interface TrailKind {
  kind: string;
  leaf: LeafName;
  tone: Parameters<typeof fleshTone>[1];
  strands: number;
  length: number;
  leafSize: number;
  /** Distancia entre hojas a lo largo de la cola, en fracción del largo de la hoja. */
  spacing: number;
  /** Perlas: de a una, alternadas, sobre un pecíolo; si no, una trenza en espiral. */
  beads: boolean;
  stem: number;
}

/**
 * Una cola que sale de la tierra, sube un poco, pasa sobre el borde del macetero (o del
 * elemento) y cuelga casi derecha por su peso: sin la S de una guía de pothos (§4).
 */
function trailing(K: TrailKind, o: TrailOptions): Species {
  const spec = resolveLeaf(o.leaf, K.leaf);
  const n = Math.max(1, o.strands ?? K.strands), LEN = o.length ?? K.length, LS = o.leafSize ?? K.leafSize;
  return {
    kind: K.kind,
    reach: LEN + LS * 2 + 40,
    depth: LS * 1.4 + 3,
    bend: { ...DEFAULT_BEND, bend: 0.3, sway: 2.6, swayTrunk: 2, damping: 0.3, stiffness: 1, ...o.bend },
    leaf: { ...STIFF_LEAF, flutter: 0.06, ...o.leafMotion },
    look: (p: Palette) => ({
      stems: o.colors?.stems ?? [mix(fleshTone(p, K.tone), p.bark, 0.35), mix(fleshTone(p, K.tone), p.bark, 0.15)],
      leaves: o.colors?.leaves ?? fleshGreens(p, K.tone),
      flowers: o.colors?.flowers ?? p.flowers,
      pollen: o.colors?.pollen ?? p.pollen,
      leaf: spec,
    }),
    grow(ctx: GrowContext): Grown {
      const r = ctx.rng, f = frame(ctx), b = new SkeletonBuilder(ctx.z);
      const pins: Pin[] = [];
      const leaves: Pending[] = [];
      // los bordes del elemento, medidos a lo largo de él desde el punto de nacimiento
      const edgeL = f.edge > 0 ? -ctx.at * f.edge : -LS * 2, edgeR = f.edge > 0 ? (1 - ctx.at) * f.edge : LS * 2;
      const clear = (K.beads ? LS * (1 + (spec.petiole ?? 0)) : LS * 0.85) + 2;
      const step = 3;
      // en un macetero, las colas salen hacia todos lados (a 137,5° una de la siguiente) y cuelgan
      // por fuera de él; sobre un div, a los costados, en el plano
      const potted = !!ctx.pot && ctx.side === 0, psi0 = r() * Math.PI * 2;
      for (let k = 0; k < n; k++) {
        // alguna cola nueva, corta, que todavía no llega al borde
        const total = LEN * (r() < 0.2 ? range(r, 0.2, 0.35) : range(r, 0.6, 1.15));
        const lift = clear * range(r, 0.6, 1.1);
        const dz = gauss(r, LS);
        let nodes: number[], used = 0;
        if (potted) {
          const g = potGuide(b, ctx, pins, r, {
            psi: psi0 + k * 2.39996 + gauss(r, 0.15), rho0: ctx.pot!.r * 0.45 * Math.sqrt(r()), len: total, lift, clear, step,
            sway: LS * 0.4, radius: (u) => K.stem * (1 - 0.3 * u), birth: [0, 0.9], tone: 1,
          });
          nodes = [g.root, ...g.nodes];
          used = g.nodes.length * step;
        } else {
        const off = (n === 1 ? 0 : (k / (n - 1) - 0.5) * (edgeR - edgeL) * 0.78) + gauss(r, 2);
        const s = off > 0.5 ? 1 : off < -0.5 ? -1 : k % 2 ? 1 : -1;
        const at = soil(ctx, f, off);
        const root = b.node(at.x, at.y, -1, 0, K.stem, 0);
        pins.push({ node: root, side: ctx.side, t: at.t, off: 0 });
        const rim = (s > 0 ? edgeR : edgeL) * s + clear;
        let a = off, h = 0, th = Math.atan2(rim - s * off, lift), node = root, x = at.x, y = at.y;
        nodes = [root];
        // en 3D cada cola cuelga a su profundidad (unas delante de otras), sin pasar la pared
        const zs = Math.max(LS * 1.1 + 2, b.z0 + Math.max(-LS, Math.min(LS * 1.5, dz)));
        while (used < total) {
          // sube, se tiende sobre la tierra hasta pasar el borde y ahí cae
          // la dirección que quiere: hacia un punto sobre el borde, a la altura `lift`; pasado
          // el borde, hacia abajo. Con un tope de giro por paso, la curva sale redonda
          const want = s * a > rim ? Math.PI - 0.04 : Math.atan2(rim - s * a + 2, Math.max(0, lift - h) + 1.5);
          th += Math.max(-0.22, Math.min(0.22, want - th)) + gauss(r, 0.02);
          let da = s * Math.sin(th) * step, dh = Math.cos(th) * step;
          let nx = at.x + f.px * (a - off + da) + f.ux * (h + dh), ny = at.y + f.py * (a - off + da) + f.uy * (h + dh);
          if (segmentHitsAny(x, y, nx, ny, ctx.solids, clear)) {
            // sobre la tierra todavía: se tiende en vez de bajar; colgando, se detiene donde topa
            if (s * a > rim) break;
            th = Math.PI / 2; da = s * step; dh = 0;
            nx = at.x + f.px * (a - off + da) + f.ux * h; ny = at.y + f.py * (a - off + da) + f.uy * h;
            if (segmentHitsAny(x, y, nx, ny, ctx.solids, clear)) break;
          }
          a += da; h += dh; used += step;
          node = b.node(nx, ny, node, Math.min(1, 0.05 + 0.85 * (used / LEN)), K.stem * (1 - 0.3 * used / total), 1, b.z0 + (zs - b.z0) * Math.min(1, used / (clear * 2)));
          nodes.push(node);
          x = nx; y = ny;
        }
        }
        // las hojas a lo largo de la cola, de la base a la punta
        const sp = LS * K.spacing;
        for (let q = 0, d = 3; d < used; q++, d += sp * range(r, 0.85, 1.15)) {
          const node = nodes[Math.min(nodes.length - 1, Math.max(1, Math.round(d / step)))];
          const t = d / Math.max(1, used);
          // la punta y la base, más chicas: hojas nuevas y hojas que se cayeron
          const taper = Math.min(1, (1 - t) / 0.2) * 0.55 + 0.45;
          const age = 1 - t;
          const birth = Math.min(1, 0.08 + 0.85 * (d / LEN));
          // el tallo en ese nodo (en 3D) y su marco: v, hacia quien mira; u, su costado (en un tallo
          // de la página, el costado en la página). Las hojas giran alrededor de él
          const pp = b.parentOf(node);
          const T = norm(pp >= 0 ? [b.x(node) - b.x(pp), b.y(node) - b.y(pp), b.z(node) - b.z(pp)] : [f.ux, f.uy, 0]);
          const tx = T[0], ty = T[1], tz = T[2];
          const vz: V3 = Math.abs(tz) < 0.98 ? norm([-tz * tx, -tz * ty, 1 - tz * tz]) : perpFrame(T)[0];
          const uu: V3 = [vz[1] * tz - vz[2] * ty, vz[2] * tx - vz[0] * tz, vz[0] * ty - vz[1] * tx];
          const around = (al: number, phi: number, L: number): { tip: V3; nrm: V3 } => {
            const sp = Math.sin(phi), cp = Math.cos(phi);
            const hx = uu[0] * sp + vz[0] * cp, hy = uu[1] * sp + vz[1] * cp, hz = uu[2] * sp + vz[2] * cp;
            const d = keepFront([Math.cos(al) * tx + Math.sin(al) * hx, Math.cos(al) * ty + Math.sin(al) * hy, Math.cos(al) * tz + Math.sin(al) * hz], b.z(node), L);
            // la cara de arriba mira al tallo y hacia la punta de la cola
            const dt = d[0] * tx + d[1] * ty + d[2] * tz;
            return { tip: d, nrm: norm([tx - dt * d[0], ty - dt * d[1], tz - dt * d[2]]) };
          };
          // una hoja que entraría en algo (en la tierra, junto a la raíz) se da vuelta alrededor del
          // tallo; si tampoco cabe así, no sale
          const X = b.x(node), Y = b.y(node), Z = b.z(node);
          const inside = (P: { tip: V3 }, L: number) => [0.3, 0.55, 1].some((a) => insideAny3(X + P.tip[0] * a * L, Y + P.tip[1] * a * L, Z + P.tip[2] * a * L, ctx.solids, 0.5 + L * spec.aspect * 0.5));
          const fit = (al: number, phi: number, L: number) => { let P = around(al, phi, L); if (inside(P, L)) P = around(al, phi + Math.PI, L); return inside(P, L) ? null : P; };
          if (K.beads) {
            const side = q % 2 ? 1 : -1;
            const L = LS * range(r, 0.85, 1.1) * (0.7 + 0.3 * taper), al = range(r, 0.85, 1.35);
            // de a una, alternadas alrededor del hilo (no solo a los costados)
            // una perla es casi una esfera: su normal, hacia quien mira (la ventana de media luna a la vista)
            const P = fit(al, (side > 0 ? Math.PI / 2 : -Math.PI / 2) + gauss(r, 0.7), L);
            if (!P) continue;
            const dn = P.tip[2];
            P.nrm = [-dn * P.tip[0], -dn * P.tip[1], 1 - dn * P.tip[2]];
            leaves.push({ node, angle: side * al, length: L, width: fit2D(P.tip, P.nrm, 1), tone: Math.floor(r() * 3), birth, age, face: 0.8, curl: NaN, z: dz + gauss(r, 1), ...P });
          } else {
            // una trenza: hojas en espiral que apuntan hacia la punta
            const phi = q * GOLDEN + gauss(r, 0.1), al = 0.5 + gauss(r, 0.05);

            const L = LS * taper * range(r, 0.9, 1.08);
            const lp = Math.hypot(Math.cos(al), Math.sin(al) * Math.sin(phi));
            const P = fit(al, phi, L);
            if (!P) continue;
            leaves.push({
              node, angle: Math.atan2(Math.sin(al) * Math.sin(phi), Math.cos(al)), length: L,
              width: fit2D(P.tip, P.nrm, Math.max(0.85, Math.min(1.6, 0.95 / lp))), tone: Math.cos(phi) < -0.3 ? 2 : Math.floor(r() * 2), birth, age,
              face: 0.5 - 0.3 * Math.cos(phi), curl: NaN, z: dz + Math.sin(al) * Math.cos(phi) * LS, ...P,
            });
          }
        }
      }
      emit(b, leaves);
      return { skeleton: b.build({ radius: "given" }), pins };
    },
  };
}

/** Sedum morganianum, cola de burro: trenzas gruesas de hojas glaucas que cuelgan del macetero. */
export const burrosTail = (o: TrailOptions = {}) => trailing({
  kind: "burrosTail", leaf: "sedum", tone: "sedum", strands: 6, length: 120, leafSize: 12, spacing: 0.36, beads: false, stem: 1.4,
}, o);

/** Curio rowleyanus, collar de perlas: hilos finos con perlas de media luna translúcida. */
export const pearls = (o: TrailOptions = {}) => trailing({
  kind: "pearls", leaf: "pearl", tone: "pearl", strands: 8, length: 130, leafSize: 6.5, spacing: 1.25, beads: true, stem: 0.45,
}, o);

/* ─── piedras vivas ─────────────────────────────────────────────────────────── */

export interface LithopsOptions extends Common {
  /** Cuántos pares de hojas. */
  count?: number;
  /** Alto de un par, px. */
  size?: number;
  /** Margaritas que salen de la fisura: sí, no, o la probabilidad por par. */
  flower?: boolean | number;
}

/** Lithops: pares de hojas casi enterradas, como piedras partidas, con la ventana arriba. */
export function lithops(o: LithopsOptions = {}): Species {
  const spec = resolveLeaf(o.leaf, "lithops");
  const n = Math.max(1, o.count ?? 5), S = o.size ?? 16;
  return {
    kind: "lithops",
    reach: S * 4 + 30,
    depth: S * 0.7 + 3,
    bend: { ...STIFF, bend: 0.02, ...o.bend },
    leaf: { ...STIFF_LEAF, flutter: 0.01, ...o.leafMotion },
    look: (p: Palette) => ({
      stems: o.colors?.stems ?? [fleshTone(p, "lithops"), fleshTone(p, "lithops")],
      leaves: o.colors?.leaves ?? fleshGreens(p, "lithops"),
      // margarita amarilla, naranja pálido o blanca
      flowers: o.colors?.flowers ?? [mix(p.pollen, p.flowers[4] ?? p.pollen, 0.4), mix(p.pollen, "#ffffff", 0.35), mix(p.pollen, fleshTone(p, "blush"), 0.3)],
      // el centro son estambres claros, no un botón pardo
      pollen: o.colors?.pollen ?? mix(p.pollen, p.cream, 0.45),
      leaf: spec,
    }),
    grow(ctx: GrowContext): Grown {
      const r = ctx.rng, f = frame(ctx), b = new SkeletonBuilder(ctx.z);
      const pins: Pin[] = [];
      const leaves: Pending[] = [];
      const clump = f.edge > 0 ? f.edge * 0.62 : S * 2 * n;
      const fl = typeof o.flower === "boolean" ? (o.flower ? 1 : 0) : o.flower ?? 0.35;
      for (let k = 0; k < n; k++) {
        const off = (n === 1 ? 0 : (k / (n - 1) - 0.5) * clump) + gauss(r, S * 0.12);
        const at = soil(ctx, f, off);
        const L = S * range(r, 0.75, 1.15), tilt = range(r, 0.16, 0.3), tone = Math.floor(r() * 4), zc = gauss(r, S);
        // en 3D la mata tiene fondo: cada par a su profundidad, sin tocar la pared
        const zp = b.z0 + Math.max(-(b.z0 - L * 0.5 - 1), Math.min(S, zc));
        const root0 = b.node(at.x, at.y, -1, 0, 1, 0, zp);
        pins.push({ node: root0, side: ctx.side, t: at.t, off: 0 });
        // el par nace de la tierra: casi enterrado, sin tallo que asome (§4). Sale 1,2 px
        // arriba, lo justo para que la esquina de su base inclinada no entre al macetero
        const root = b.node(at.x + f.ux * 1.2, at.y + f.uy * 1.2, root0, 0, 1, 0, zp);
        for (const s of [-1, 1]) {
          // las dos mitades, de cara a quien mira, abiertas hacia los lados por la fisura
          const a = s * tilt + gauss(r, 0.03), c = Math.cos(a), sn = Math.sin(a);
          const tip: V3 = [c * f.ux + sn * f.px, c * f.uy + sn * f.py, 0];
          leaves.push({ node: root, angle: a, length: L * range(r, 0.92, 1.05), width: range(r, 0.85, 1), tone, birth: 0.1 + 0.3 * r(), age: 0.5, face: 0.6, curl: 0, z: zc + s * 0.2, tip, nrm: [0, 0, 1] });
        }
        if (r() < fl) {
          const top = b.node(at.x + f.ux * L * 0.95, at.y + f.uy * L * 0.95, root, 0.7, 0.8, 1, zp);
          // la margarita tapa el par, pero no lo dobla: 1,3–4 cm sobre un cuerpo de 2,5–7,5 (§4)
          b.flower(top, L * range(r, 0.36, 0.48), 16, Math.floor(r() * 3), 0.85);
        }
      }
      emit(b, leaves);
      return { skeleton: b.build({ radius: "given" }), pins };
    },
  };
}
