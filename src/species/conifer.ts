/* Coníferas y helechos: plantas de forma regular, que se arman por regla y no por
 * colonización. Responden al contenido de otra manera: una rama que choca con un div
 * deja de crecer ahí, como una rama que topa con una pared. */

import { segmentHitsAny } from "../core/geom";
import { gauss, range } from "../core/rng";
import { type BendParams, DEFAULT_BEND } from "../physics/bend";
import { DEFAULT_LEAF, type LeafParams } from "../physics/leaves";
import { mix } from "../render/palette";
import { SkeletonBuilder } from "../skeleton";
import { LEAVES, type LeafName, type LeafSpec, resolveLeaf } from "../leaves/spec";
import { type ColorOverride, type GrowContext, type Grown, type Palette, type Pin, type Species, edgePoint } from "./types";
import { clearTurn, elastica, varied } from "./elastica";

export interface ConiferOptions {
  height?: number;
  /** Ancho de la base del cono. */
  width?: number;
  /** Cuánto cuelgan las ramas de abajo, de 0 a 1. */
  droop?: number;
  /**
   * Cuánto suben las puntas de las ramas hacia la luz, de 0 a 1: la S de un abeto, que baja
   * por el peso y levanta la punta. Por omisión, 0,5.
   */
  upturn?: number;
  needleLength?: number;
  step?: number;
  colors?: ColorOverride;
  bend?: Partial<BendParams>;
  /** Cómo se mueven las hojas. */
  leafMotion?: Partial<LeafParams>;
}

export function conifer(o: ConiferOptions = {}): Species {
  const H = o.height ?? 280;
  const W = o.width ?? H * 0.46;
  const step = o.step ?? 7;
  const droop = o.droop ?? 0.5;
  const needle = o.needleLength ?? 8;
  const upturn = o.upturn ?? 0.5;
  return {
    kind: "conifer",
    reach: Math.max(H, W) + 30,
    bend: { ...DEFAULT_BEND, bend: 0.16, sway: 4.5, swayTrunk: 1.4, damping: 0.3, stiffness: 1.6, ...o.bend },
    leaf: { ...DEFAULT_LEAF, flutter: 0.12, frequency: 11, ...o.leafMotion },
    look: (p: Palette) => ({
      // el tronco es corteza; las ramas, del verde de sus agujas
      stems: o.colors?.stems ?? [p.bark, p.needles[p.needles.length - 1]],
      leaves: o.colors?.leaves ?? p.needles,
      flowers: o.colors?.flowers ?? p.flowers,
      pollen: o.colors?.pollen ?? p.pollen,
      leaf: LEAVES.needle as LeafSpec,
    }),
    grow(ctx: GrowContext): Grown {
      const r = ctx.rng;
      const b = new SkeletonBuilder(ctx.z);
      const { ux, uy } = ctx;
      const px = -uy, py = ux;
      const r0 = Math.max(1.6, H / 70);
      const trunk: number[] = [b.node(ctx.x, ctx.y, -1, 0, r0)];
      const segs = Math.round(H / step);
      for (let k = 1; k <= segs; k++) {
        const w = Math.sin(k * 0.3) * 0.25;
        const x = ctx.x + ux * k * step + px * w, y = ctx.y + uy * k * step + py * w;
        const prev = trunk[k - 1];
        if (segmentHitsAny(b.x(prev), b.y(prev), x, y, ctx.solids, 1.5)) break;
        trunk.push(b.node(x, y, prev, (k / segs) * 0.55, r0 * Math.pow(1 - k / (segs + 1), 0.8) + 0.35));
      }
      const top = trunk.length - 1;
      const bare = Math.round(segs * 0.1);
      // dos agujas por lado en cada nodo, abiertas en abanico hacia adelante
      const leaf = (node: number, side: number, scale: number, birth: number) => {
        b.leaf(node, side * range(r, 0.45, 0.75), needle * scale * range(r, 0.85, 1.2), 1, Math.floor(r() * 3), birth);
        b.leaf(node, side * range(r, 0.9, 1.25), needle * scale * range(r, 0.7, 1.0), 1, Math.floor(r() * 3), birth);
      };

      // verticilos: dos ramas por nivel, más cortas hacia la punta
      for (let k = bare; k <= top; k += 2 + (r() < 0.3 ? 1 : 0)) {
        const f = (k - bare) / Math.max(1, segs - bare);
        const len = (W / 2) * Math.pow(Math.max(0, 1 - f), 0.9) * range(r, 0.85, 1.12) + needle;
        const elev = -0.35 * droop + f * 0.75; // bajo cuelgan, arriba apuntan al cielo
        const birth0 = Math.min(1, (k / segs) * 0.55 + 0.1);
        const rb = Math.max(0.45, 0.35 + r0 * (1 - f) * 0.35);
        for (const side of [-1, 1]) {
          let dx = px * side * Math.cos(elev) + ux * Math.sin(elev);
          let dy = py * side * Math.cos(elev) + uy * Math.sin(elev);
          let node = trunk[k], x = b.x(node), y = b.y(node);
          const n = Math.max(1, Math.round(len / step));
          for (let s = 1; s <= n; s++) {
            // la rama se va doblando con su propio peso, y en el último tercio la punta vuelve
            // hacia la luz (Jirasek, Prusinkiewicz y Moulia 2000)
            dx -= ux * 0.04 * droop; dy -= uy * 0.04 * droop;
            if (s > n * 0.6) { const k = 0.05 * upturn * (1 - f * 0.5); dx += ux * k; dy += uy * k; }
            const L = Math.hypot(dx, dy); dx /= L; dy /= L;
            const nx = x + dx * step, ny = y + dy * step;
            if (segmentHitsAny(x, y, nx, ny, ctx.solids, 1.5)) break;
            const birth = Math.min(1, birth0 + 0.4 * (s / n));
            node = b.node(nx, ny, node, birth, rb * (1 - (s / (n + 1)) * 0.6), 1);
            x = nx; y = ny;
            leaf(node, 1, 1, birth); leaf(node, -1, 1, birth);
            // ramillas alternadas hacia arriba y hacia abajo
            if (s % 2 === 0 && s < n) {
              const sg = (s / 2) % 2 === 0 ? 1 : -1;
              const a = sg * 0.85;
              let bx = dx * Math.cos(a) - dy * Math.sin(a), by = dx * Math.sin(a) + dy * Math.cos(a);
              let bn = node, cx = x, cy = y;
              const m = Math.max(1, Math.round(((n - s) / n) * 3));
              for (let q = 0; q < m; q++) {
                bx -= ux * 0.05; by -= uy * 0.05;
                const BL = Math.hypot(bx, by); bx /= BL; by /= BL;
                const qx = cx + bx * step * 0.8, qy = cy + by * step * 0.8;
                if (segmentHitsAny(cx, cy, qx, qy, ctx.solids, 1.5)) break;
                bn = b.node(qx, qy, bn, birth, 0.3, 1);
                cx = qx; cy = qy;
                leaf(bn, 1, 0.8, birth); leaf(bn, -1, 0.8, birth);
              }
            }
          }
        }
      }
      // la punta del árbol
      for (let k = Math.max(1, top - 3); k <= top; k++) { leaf(trunk[k], 1, 0.9, 0.6); leaf(trunk[k], -1, 0.9, 0.6); }
      return { skeleton: b.build({ radius: "given" }), pins: [{ node: 0, side: ctx.side, t: ctx.at, off: 0 }] };
    },
  };
}

export interface FernOptions {
  height?: number;
  fronds?: number;
  /** Semiángulo del abanico de frondas, en radianes. */
  spread?: number;
  /** Cuánto se arquean las frondas por su peso: con 2 o más, las de afuera cuelgan bajo la base (helecho de Boston). */
  curl?: number;
  /** Cuánto vuelve la punta de cada fronda hacia arriba, de 0 a 1. */
  lift?: number;
  /**
   * Báculos: cuántas frondas nuevas salen todavía enrolladas. Se desenrollan de la base a
   * la punta, así que el báculo está arriba, con las pinnas chicas. Por omisión, 1.
   */
  croziers?: number;
  /**
   * Las frondas que topan con algo (el borde del macetero) se apoyan y siguen por encima,
   * en vez de cortarse: así cuelga un helecho de Boston.
   */
  drape?: boolean;
  /** Estolones: hilos sin hojas que salen de la base y cuelgan. Por omisión, 0. */
  runners?: number;
  /**
   * Coronas: en maceta un helecho es una mata, no un abanico que sale de un punto; las
   * frondas se reparten en coronas a lo ancho de la tierra, las de afuera en las de afuera.
   * Por omisión, 1.
   */
  shoots?: number;
  /** El genoma de las pinnas. Por omisión, "pinna". */
  leaf?: LeafSpec | LeafName;
  /** Largo de una pinna al medio de la fronda, en fracción del largo de la fronda. Por omisión, 0,2. */
  pinna?: number;
  step?: number;
  colors?: ColorOverride;
  bend?: Partial<BendParams>;
  /** Cómo se mueven las hojas. */
  leafMotion?: Partial<LeafParams>;
}

export function fern(o: FernOptions = {}): Species {
  const H = o.height ?? 120;
  const F = o.fronds ?? 7;
  const spread = o.spread ?? 1.15;
  const curl = o.curl ?? 1;
  const step = o.step ?? 6;
  const spec = resolveLeaf(o.leaf, "pinna");
  const croziers = o.croziers ?? 1;
  const pinna = o.pinna ?? 0.2;
  return {
    kind: "fern",
    reach: H * 1.3 + 30,
    bend: { ...DEFAULT_BEND, bend: 0.4, sway: 5, swayTrunk: 3, stiffness: 1.2, ...o.bend },
    leaf: { ...DEFAULT_LEAF, flutter: 0.3, frequency: 8, ...o.leafMotion },
    look: (p: Palette) => ({
      // el raquis y, para los estolones, un verde pardo
      stems: o.colors?.stems ?? [p.stem, mix(p.stem, p.bark, 0.45)],
      leaves: o.colors?.leaves ?? p.leaves,
      flowers: o.colors?.flowers ?? p.flowers,
      pollen: o.colors?.pollen ?? p.pollen,
      leaf: spec,
    }),
    grow(ctx: GrowContext): Grown {
      const r = ctx.rng;
      const b = new SkeletonBuilder(ctx.z);
      const up = Math.atan2(ctx.uy, ctx.ux);
      // las coronas, repartidas en la tierra (con una sola, no se consume azar: el helecho de
      // siempre queda igual)
      const nC = Math.max(1, Math.min(F, Math.round(o.shoots ?? 1)));
      const A = ctx.anchor;
      const edgeLen = A ? (ctx.side % 2 === 0 ? A.w : A.h) : 0;
      const width = nC === 1 ? 0 : Math.min(edgeLen > 0 ? edgeLen * 0.6 : Infinity, H * 0.3);
      const roots: number[] = [], pins: Pin[] = [];
      for (let k = 0; k < nC; k++) {
        const off = nC === 1 ? 0 : (k / (nC - 1) - 0.5) * width + gauss(r, width * 0.05);
        const t = edgeLen > 0 ? Math.max(0, Math.min(1, ctx.at + off / edgeLen)) : ctx.at;
        const [x, y] = nC === 1 ? [ctx.x, ctx.y] : A ? edgePoint(A, ctx.side, t, 0) : [ctx.x - ctx.uy * off, ctx.y + ctx.ux * off];
        roots.push(b.node(x, y, -1, 0, 1.6));
        pins.push({ node: roots[k], side: ctx.side, t: nC === 1 ? ctx.at : t, off: 0 });
      }
      const rootOf = (a: number) => roots[Math.max(0, Math.min(nC - 1, Math.round((a / spread * 0.5 + 0.5) * (nC - 1))))];
      // las frondas nuevas, de las del centro: las que salen enrolladas
      const young = new Set<number>();
      for (let k = 0; k < Math.min(croziers, F); k++) young.add(Math.round((F - 1) / 2 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 1.5) % F);
      for (let f = 0; f < F; f++) {
        const a0 = (F === 1 ? 0 : -spread + (2 * spread * f) / (F - 1)) + gauss(r, 0.06);
        const outer = Math.min(1, Math.abs(a0) / spread);
        const crozier = young.has(f);
        const L = H * range(r, 0.7, 1.0) * (1 - 0.3 * outer) * (crozier ? 0.6 : 1);
        const n = Math.max(3, Math.round(L / step));
        const sgn = Math.abs(a0) < 0.05 ? (r() < 0.5 ? -1 : 1) : Math.sign(a0);
        // la fronda sube y se arquea por su peso (elastica.ts): las de afuera, más
        // inclinadas, cargan más brazo y caen más; las del centro quedan casi derechas
        const phi = elastica(n, varied({ lean: Math.max(0.1, 0.8 * Math.abs(a0)), settle: Infinity, sag: curl * (0.5 + 1.3 * outer), taper: 0.55, lift: o.lift ?? 0.1, liftFrom: 0.6 }, r, 0.25));
        // el báculo: la punta se enrolla hacia adentro, en espiral, con tramos cada vez más cortos
        const coil = crozier ? Math.round(n * 0.45) : 0;
        let node = rootOf(a0), x = b.x(node), y = b.y(node), roll = 0, rest = 0;
        const start = (f / F) * 0.3 + r() * 0.05 + (crozier ? 0.25 : 0);
        const tone = Math.floor(r() * 4);
        for (let s = 1; s <= n; s++) {
          const u = s / n;
          const c = coil ? Math.max(0, s - (n - coil)) / coil : 0;
          if (c > 0) roll += 4.2 / coil * (0.4 + 1.2 * c);
          let ang = up + sgn * (phi[s - 1] - roll - rest);
          const len = step * (1 - 0.7 * c);
          if (o.drape) {
            // se apoya en el borde y pasa por encima; lo apoyado vuelve a caer de a poco
            const d = clearTurn(x, y, ang, len, sgn, ctx.solids);
            if (!Number.isFinite(d)) break;
            rest = (rest + d) * 0.8; ang -= sgn * d;
          }
          const nx = x + Math.cos(ang) * len, ny = y + Math.sin(ang) * len;
          if (!o.drape && segmentHitsAny(x, y, nx, ny, ctx.solids, 1.5)) break;
          const birth = Math.min(1, start + 0.65 * u);
          node = b.node(nx, ny, node, birth, 1.3 * (1 - u) + 0.35);
          x = nx; y = ny;
          if (u < 0.12) continue;
          // pinnas: largas al medio, cortas en la base y en la punta; en el báculo, apenas
          // asoman, enrolladas contra el raquis
          const p = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.85)), 0.9);
          const len2 = (L * pinna * p + 2.5) * (crozier ? (c > 0 ? 0.25 : 0.6) : 1);
          const tilt = (1.05 - 0.35 * u) * (c > 0 ? 0.5 : 1);
          b.leaf(node, tilt, len2, range(r, 0.85, 1.1), tone, birth);
          b.leaf(node, -tilt, len2, range(r, 0.85, 1.1), tone, birth);
        }
      }
      // estolones: hilos sin hojas, más finos que un raquis, que salen abiertos y cuelgan
      for (let k = 0; k < (o.runners ?? 0); k++) {
        const sgn = k % 2 === 0 ? 1 : -1;
        const L = H * range(r, 0.3, 0.6), n = Math.max(4, Math.round(L / 5));
        const phi = elastica(n, varied({ lean: 1.0, settle: Infinity, sag: 2.5, taper: 0.2 }, r));
        let node = roots[sgn > 0 ? nC - 1 : 0], x = b.x(node), y = b.y(node), rest = 0;
        for (let s = 1; s <= n; s++) {
          let ang = up + sgn * (phi[s - 1] - rest);
          const d = clearTurn(x, y, ang, L / n, sgn, ctx.solids);
          if (!Number.isFinite(d)) break;
          rest = (rest + d) * 0.8; ang -= sgn * d;
          const nx = x + Math.cos(ang) * (L / n), ny = y + Math.sin(ang) * (L / n);
          node = b.node(nx, ny, node, Math.min(1, 0.3 + 0.5 * (s / n)), 0.4, 1);
          x = nx; y = ny;
        }
      }
      return { skeleton: b.build({ radius: "given" }), pins };
    },
  };
}
