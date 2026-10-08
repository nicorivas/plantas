/* Ruido de gradiente en 1D y 2D. Lo usa el viento: ráfagas que viajan por el jardín
   en vez de un seno que mueve todas las plantas a la vez. */

import { rng } from "./rng";

export class Noise {
  private perm = new Uint8Array(512);
  private grad = new Float32Array(512);
  private gx = new Float32Array(512);
  private gy = new Float32Array(512);

  constructor(seed: number) {
    const r = rng(seed);
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      const t = p[i]; p[i] = p[j]; p[j] = t;
    }
    for (let i = 0; i < 512; i++) {
      this.perm[i] = p[i & 255];
      this.grad[i] = r() * Math.PI * 2;
    }
    // el seno y el coseno de cada gradiente, una sola vez: el viento consulta el ruido
    // miles de veces por cuadro
    for (let i = 0; i < 512; i++) { this.gx[i] = Math.cos(this.grad[i]); this.gy[i] = Math.sin(this.grad[i]); }
  }

  /** En [-1, 1] aproximadamente. */
  n1(x: number): number {
    const i = Math.floor(x), f = x - i;
    const ga = this.gx[this.perm[i & 255]] * f, gb = this.gx[this.perm[(i + 1) & 255]] * (f - 1);
    const u = f * f * (3 - 2 * f);
    return (ga + (gb - ga) * u) * 2;
  }

  /** En [-1, 1] aproximadamente. */
  n2(x: number, y: number): number {
    const ix = Math.floor(x), iy = Math.floor(y);
    const fx = x - ix, fy = y - iy;
    const P = this.perm, GX = this.gx, GY = this.gy;
    const g = (cx: number, cy: number, dx: number, dy: number) => {
      const k = P[(P[cx & 255] + cy) & 511];
      return GX[k] * dx + GY[k] * dy;
    };
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const n00 = g(ix, iy, fx, fy), n10 = g(ix + 1, iy, fx - 1, fy);
    const n01 = g(ix, iy + 1, fx, fy - 1), n11 = g(ix + 1, iy + 1, fx - 1, fy - 1);
    const a = n00 + (n10 - n00) * u, b = n01 + (n11 - n01) * u;
    return (a + (b - a) * v) * 1.4;
  }
}
