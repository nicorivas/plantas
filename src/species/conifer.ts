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

// el helecho vive en fern.ts (b3-guias); se reexporta aquí para no romper importaciones
export { type FernOptions, fern } from "./fern";
