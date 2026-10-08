/* Pasto y flores: especies que no nacen en un punto sino a lo largo de un borde. Cada
 * tallo es una raíz clavada al borde en proporción, así que si la tarjeta se ensancha
 * el pasto se reparte con ella. */

import { segmentHitsAny } from "../core/geom";
import { gauss, range } from "../core/rng";
import { type BendParams, DEFAULT_BEND } from "../physics/bend";
import { DEFAULT_LEAF, type LeafParams } from "../physics/leaves";
import { SkeletonBuilder } from "../skeleton";
import { LEAVES, type LeafSpec } from "../leaves/spec";
import { elastica, varied } from "./elastica";
import { type ColorOverride, type GrowContext, type Grown, type Palette, type Pin, type Species, edgePoint } from "./types";

export interface GrassOptions {
  /** Alto típico de una hoja de pasto. */
  height?: number;
  /** Hojas por px de borde. */
  density?: number;
  /** Cuánto se inclinan, en radianes. */
  lean?: number;
  /**
   * Cuánto se cae la punta de las hojas más largas, en radianes. La base sube derecha y la
   * punta cede cuando la hoja pasa de su largo elastogravitatorio: las más largas, más
   * (∝ largo³): una de 30 px apenas, una de 100 px se arquea entera. Por omisión, 1.
   */
  droop?: number;
  /** Grosor en la base. */
  thickness?: number;
  colors?: ColorOverride;
  bend?: Partial<BendParams>;
}

export function grass(o: GrassOptions = {}): Species {
  const H = o.height ?? 26;
  return {
    kind: "grass",
    reach: H * 1.6 + 20,
    bend: { ...DEFAULT_BEND, bend: 0.6, sway: 6.5, swayTrunk: 4, damping: 0.3, stiffness: 1, ...o.bend },
    leaf: { ...DEFAULT_LEAF },
    look: (p: Palette) => ({
      stems: o.colors?.stems ?? p.grass,
      leaves: o.colors?.leaves ?? p.grass,
      flowers: o.colors?.flowers ?? p.flowers,
      pollen: o.colors?.pollen ?? p.pollen,
      leaf: LEAVES.strap as LeafSpec,
    }),
    grow(ctx: GrowContext): Grown {
      const r = ctx.rng;
      const b = new SkeletonBuilder(ctx.z);
      const pins: Pin[] = [];
      const tones = 4;
      eachAlongEdge(ctx, o.density ?? 0.4, (t, x, y) => {
        const h = H * range(r, 0.5, 1.15);
        const lean = gauss(r, o.lean ?? 0.22);
        const root = b.node(x, y, -1, 0, 0);
        pins.push({ node: root, side: ctx.side, t, off: 0 });
        // la hoja cae hacia donde se inclina; las derechas, hacia cualquier lado
        const sgn = Math.abs(lean) > 0.05 ? Math.sign(lean) : r() < 0.5 ? -1 : 1;
        const segs = Math.max(3, Math.min(7, Math.round(h / 7)));
        const phi = elastica(segs, varied({ lean: Math.abs(lean), settle: 1.5, sag: (o.droop ?? 1) * Math.min(3.5, Math.pow(h / 45, 3)), taper: 0.85 }, r));
        stalk(b, ctx, root, x, y, h, phi, sgn, (o.thickness ?? 1.3), Math.floor(r() * tones), r() * 0.5);
      });
      return { skeleton: b.build({ radius: "given" }), pins };
    },
  };
}

export interface FlowersOptions {
  height?: number;
  /** Tallos por px de borde. */
  density?: number;
  /** Radio de la flor. */
  size?: number;
  /** Pétalos por flor. Sin valor, entre 5 y 7. 0 = solo el centro, como una baya. */
  petals?: number;
  /** Agrega pasto entre las flores. */
  grass?: boolean;
  /**
   * Fracción de flores que cabecean: el pedúnculo en gancho de la amapola, que cuelga el
   * botón y se endereza al abrir. Por omisión, 0,12.
   */
  nod?: number;
  colors?: ColorOverride;
  bend?: Partial<BendParams>;
  /** Cómo se mueven las hojas. */
  leafMotion?: Partial<LeafParams>;
}

export function flowers(o: FlowersOptions = {}): Species {
  const H = o.height ?? 64;
  const size = o.size ?? 5;
  return {
    kind: "flowers",
    reach: H * 1.5 + 20,
    bend: { ...DEFAULT_BEND, bend: 0.45, sway: 5, swayTrunk: 3.4, damping: 0.26, stiffness: 1, ...o.bend },
    leaf: { ...DEFAULT_LEAF, flutter: 0.35, ...o.leafMotion },
    look: (p: Palette) => ({
      stems: o.colors?.stems ?? [p.stem, ...p.grass],
      leaves: o.colors?.leaves ?? p.grass,
      flowers: o.colors?.flowers ?? p.flowers,
      pollen: o.colors?.pollen ?? p.pollen,
      leaf: LEAVES.strap as LeafSpec,
    }),
    grow(ctx: GrowContext): Grown {
      const r = ctx.rng;
      const b = new SkeletonBuilder(ctx.z);
      const pins: Pin[] = [];
      eachAlongEdge(ctx, o.density ?? 0.05, (t, x, y) => {
        const root = b.node(x, y, -1, 0, 0);
        pins.push({ node: root, side: ctx.side, t, off: 0 });
        const h = H * range(r, 0.6, 1.15);
        const lean = gauss(r, 0.12);
        const segs = 7;
        const birth0 = r() * 0.35;
        // la vara: sale un poco inclinada, la flor la carga y su punta vuelve a la luz (una
        // S suave); algunas cabecean
        const nods = r() < (o.nod ?? 0.12);
        const sgn = Math.abs(lean) > 0.03 ? Math.sign(lean) : r() < 0.5 ? -1 : 1;
        const phi = elastica(segs, varied(nods
          ? { lean: Math.abs(lean) + 0.08, settle: 0.6, sag: 1.6, load: 1.2, taper: 0.6, lift: -0.25, liftFrom: 0.7 }
          : { lean: Math.abs(lean) + 0.06, settle: 0.5, sag: 0.45, load: 0.8, taper: 0.5, lift: 0.7, liftFrom: 0.45 }, r));
        const nodes = stalk(b, ctx, root, x, y, h, phi, sgn, 1.1, 0, birth0);
        if (nodes.length < 3) return;
        const tip = nodes[nodes.length - 1];
        const petals = o.petals ?? 5 + Math.floor(r() * 3);
        b.flower(tip, size * range(r, 0.8, 1.3), petals, Math.floor(r() * 6), Math.min(1, birth0 + 0.6));
        // una o dos hojas en la mitad de abajo
        const k = Math.min(nodes.length - 2, 1 + Math.floor(r() * 2));
        const L = h * range(r, 0.22, 0.32);
        b.leaf(nodes[k], (r() < 0.5 ? -1 : 1) * range(r, 0.5, 0.8), L, range(r, 1.4, 2), Math.floor(r() * 4), birth0 + 0.2);
        // a veces una segunda flor, más baja
        if (r() < 0.3 && nodes.length > 4) {
          const from = nodes[Math.floor(nodes.length * 0.55)];
          const side = r() < 0.5 ? -1 : 1;
          const sub = stalk(b, ctx, from, b.x(from), b.y(from), h * 0.35, elastica(3, { lean: 0.6, settle: 0.8, sag: 0.3, load: 0.8, lift: 0.5 }), side, 0.6, 0, birth0 + 0.35, lean);
          if (sub.length) b.flower(sub[sub.length - 1], size * 0.8, petals, Math.floor(r() * 6), Math.min(1, birth0 + 0.7));
        }
      });
      if (o.grass) {
        eachAlongEdge(ctx, 0.25, (t, x, y) => {
          const root = b.node(x, y, -1, 0, 0);
          pins.push({ node: root, side: ctx.side, t, off: 0 });
          const lean = gauss(r, 0.25);
          const phi = elastica(4, varied({ lean: Math.abs(lean), settle: 1.5, sag: 0.3, taper: 0.85 }, r));
          stalk(b, ctx, root, x, y, H * range(r, 0.2, 0.42), phi, Math.sign(lean) || 1, 1.2, 1 + Math.floor(r() * 3), r() * 0.4);
        });
      }
      return { skeleton: b.build({ radius: "given" }), pins };
    },
  };
}

/** Recorre el tramo del borde y llama a `fn` con cada punto de nacimiento. */
function eachAlongEdge(ctx: GrowContext, density: number, fn: (t: number, x: number, y: number) => void) {
  const A = ctx.anchor;
  if (!A) { fn(ctx.at, ctx.x, ctx.y); return; }
  const len = ctx.side % 2 === 0 ? A.w : A.h;
  const [t0, t1] = ctx.span;
  const n = Math.max(1, Math.round(len * (t1 - t0) * density));
  for (let k = 0; k < n; k++) {
    const t = t0 + ((t1 - t0) * (k + ctx.rng())) / n;
    const [x, y] = edgePoint(A, ctx.side, t, 0);
    fn(t, x, y);
  }
}

/**
 * Un tallo de largo `h` desde (x, y), con la forma `phi` (el ángulo de cada tramo respecto
 * de arriba, de elastica.ts) hacia el lado `sgn`, y girado `turn` entero. El grosor se
 * afina hacia la punta. Se corta si topa con un div. Devuelve los nodos que creó.
 */
function stalk(
  b: SkeletonBuilder, ctx: GrowContext, from: number, x: number, y: number, h: number, phi: Float64Array,
  sgn: number, thick: number, tone: number, birth0: number, turn = 0,
): number[] {
  const out: number[] = [];
  const up = Math.atan2(ctx.uy, ctx.ux) + turn;
  const segs = phi.length;
  const L = h / segs;
  let node = from;
  for (let s = 1; s <= segs; s++) {
    const ang = up + sgn * phi[s - 1];
    const nx = x + Math.cos(ang) * L, ny = y + Math.sin(ang) * L;
    if (segmentHitsAny(x, y, nx, ny, ctx.solids, 1)) break;
    const u = s / segs;
    node = b.node(nx, ny, node, Math.min(1, birth0 + 0.5 * u), thick * (1 - u * 0.85) + 0.12, tone);
    out.push(node);
    x = nx; y = ny;
  }
  return out;
}
