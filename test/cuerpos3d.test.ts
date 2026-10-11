/* El cuerpo 3D de los cactus (render3d/body3d.ts): lo que se arma en node, sin WebGL. Que el
 * cuerpo quede cerrado y con las caras hacia afuera, delante de la pared, que las partes se
 * coloquen donde está su nodo y crezcan desde su base, y que los brazos y las hijas tengan
 * profundidad propia (no en un plano). */

import { describe, expect, it } from "vitest";
import { linearRGB } from "../src/render3d/light";
import { DOT, buildCactus, poseParts } from "../src/render3d/body3d";
import { mocha } from "../src/render/palette";
import { copiapoa, mammillaria, oldMan, opuntia, saguaro, schlumbergera, trigona } from "../src/species/cactus";
import type { Species } from "../src/species/types";
import { GROUND, context, growIn } from "./helpers";

const rgb = (c: string) => linearRGB(c) as [number, number, number];
const ALL: [string, () => Species][] = [
  ["saguaro", () => saguaro({ height: 260, width: 40, arms: 3, flowers: 2 })],
  ["oldMan", () => oldMan()],
  ["mammillaria", () => mammillaria({ flowers: 6 })],
  ["copiapoa", () => copiapoa({ heads: 4 })],
  ["opuntia", () => opuntia({ segments: 10, fruits: 3 })],
  ["trigona", () => trigona()],
];

function grow(sp: Species, seed = 7) {
  const { grown } = growIn(sp, context(GROUND, 0, 0.5, [GROUND], seed));
  const sk = grown.skeleton;
  return { sk, look: sp.look(mocha) };
}

/** Los vértices del cuerpo, en página, en reposo: la base de su parte más lo local. */
function restVertices(sk: ReturnType<typeof grow>["sk"], G: ReturnType<typeof buildCactus>) {
  const out: number[][] = [];
  const P = G.body.position;
  for (let v = 0; v < G.body.part.length; v++) {
    const b = G.parts[G.body.part[v]].base;
    out.push([sk.x[b] + P[v * 3], sk.y[b] + P[v * 3 + 1], sk.z[b] + P[v * 3 + 2]]);
  }
  return out;
}

describe("el cuerpo 3D de un cactus", () => {
  it("cerrado, con las caras hacia afuera y delante de la pared", () => {
    for (const [name, make] of ALL) {
      const { sk, look } = grow(make());
      const G = buildCactus(sk, look.body!, rgb);
      expect(G.parts.length, name).toBe(sk.body!.parts.length);
      expect(G.body.index.length, name).toBeGreaterThan(0);
      const V = restVertices(sk, G);
      // nada detrás de la pared (con medio px de tolerancia por la curva del eje)
      let zmin = Infinity;
      for (const p of V) zmin = Math.min(zmin, p[2]);
      expect(zmin, name).toBeGreaterThan(-0.5);
      // cada triángulo tiene su cara del lado de sus normales
      const I = G.body.index, P = G.body.position, N = G.body.normal;
      let bad = 0;
      for (let t = 0; t < I.length; t += 3) {
        const [a, b, c] = [I[t], I[t + 1], I[t + 2]];
        const u = [P[b * 3] - P[a * 3], P[b * 3 + 1] - P[a * 3 + 1], P[b * 3 + 2] - P[a * 3 + 2]];
        const w = [P[c * 3] - P[a * 3], P[c * 3 + 1] - P[a * 3 + 1], P[c * 3 + 2] - P[a * 3 + 2]];
        const f = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
        const n = [N[a * 3] + N[b * 3] + N[c * 3], N[a * 3 + 1] + N[b * 3 + 1] + N[c * 3 + 1], N[a * 3 + 2] + N[b * 3 + 2] + N[c * 3 + 2]];
        if (f[0] * n[0] + f[1] * n[1] + f[2] * n[2] < 0) bad++;
      }
      expect(bad, name).toBe(0);
    }
  });

  it("las costillas: la sección es una estrella con N crestas", () => {
    const { sk, look } = grow(saguaro({ height: 200, width: 40, arms: 0 }));
    const G = buildCactus(sk, look.body!, rgb);
    const N = sk.body!.parts[0].ribs;
    // los anillos van seguidos, M vértices cada uno: M es dónde cambia la altura
    const P = G.body.position;
    let M = 1;
    while (Math.abs(P[M * 3 + 1] - P[1]) < 0.75) M++;
    const j = Math.floor(G.body.part.filter((k) => k === 0).length / M / 2);
    let cx = 0, cy = 0, cz = 0;
    for (let v = j * M; v < (j + 1) * M; v++) { cx += P[v * 3]; cy += P[v * 3 + 1]; cz += P[v * 3 + 2]; }
    cx /= M; cy /= M; cz /= M;
    const ring: number[] = [];
    for (let v = j * M; v < (j + 1) * M; v++) ring.push(Math.hypot(P[v * 3] - cx, P[v * 3 + 1] - cy, P[v * 3 + 2] - cz));
    let peaks = 0;
    for (let k = 0; k < ring.length; k++) {
      const a = ring[(k + ring.length - 1) % ring.length], b = ring[k], c = ring[(k + 1) % ring.length];
      if (b > a && b >= c) peaks++;
    }
    expect(peaks).toBe(N);
  });

  it("espinas, lana y flores por instancias; los puntos chicos no dan sombra", () => {
    const { sk, look } = grow(mammillaria({ flowers: 6 }));
    const G = buildCactus(sk, look.body!, rgb);
    expect(G.ribbons.count).toBeGreaterThan(100);
    expect(G.petals.count).toBeGreaterThan(20);
    for (let i = 0; i < G.dots.count; i++) expect(Math.max(G.dots.scale[i * 3], G.dots.scale[i * 3 + 1], G.dots.scale[i * 3 + 2])).toBeLessThan(DOT);
    for (let i = 0; i < G.blobs.count; i++) expect(Math.max(G.blobs.scale[i * 3], G.blobs.scale[i * 3 + 1], G.blobs.scale[i * 3 + 2])).toBeGreaterThanOrEqual(DOT);
    // ninguna espina más angosta que lo que se ve (~0,7 px)
    for (let i = 0; i < G.ribbons.count; i++) expect(G.ribbons.scale[i * 3 + 1]).toBeGreaterThanOrEqual(0.69);
  });

  it("cada parte se pone en su nodo, gira con su cuerda y crece desde la base", () => {
    const { sk, look } = grow(saguaro({ height: 220, width: 40, arms: 2 }));
    const G = buildCactus(sk, look.body!, rgb);
    const out = new Float32Array(G.parts.length * 8);
    // en reposo y crecida: sin giro, escala 1, en su base
    poseParts(sk, G.parts, sk.x, sk.y, sk.z, 1, out);
    G.parts.forEach((p, i) => {
      expect(out[i * 8]).toBeCloseTo(sk.x[p.base]);
      expect(out[i * 8 + 2]).toBeCloseTo(sk.z[p.base]);
      expect(out[i * 8 + 3]).toBe(1);
      expect(out[i * 8 + 7]).toBeCloseTo(1);
    });
    // al empezar, nada crecido
    poseParts(sk, G.parts, sk.x, sk.y, sk.z, 0, out);
    G.parts.forEach((_p, i) => expect(out[i * 8 + 3]).toBe(0));
    // la punta corrida 10 px a la derecha: el cuaternión lleva la cuerda de reposo a la nueva
    const x = Float32Array.from(sk.x);
    const p0 = G.parts[0];
    x[p0.tip] += 10;
    poseParts(sk, G.parts, x, sk.y, sk.z, 1, out);
    const [qx, qy, qz, qw] = [out[4], out[5], out[6], out[7]];
    const r = [sk.x[p0.tip] - sk.x[p0.base], sk.y[p0.tip] - sk.y[p0.base], sk.z[p0.tip] - sk.z[p0.base]];
    // v' = v + 2q×(q×v + w v)
    const t = [qy * r[2] - qz * r[1] + qw * r[0], qz * r[0] - qx * r[2] + qw * r[1], qx * r[1] - qy * r[0] + qw * r[2]];
    const v = [r[0] + 2 * (qy * t[2] - qz * t[1]), r[1] + 2 * (qz * t[0] - qx * t[2]), r[2] + 2 * (qx * t[1] - qy * t[0])];
    const want = [x[p0.tip] - sk.x[p0.base], r[1], r[2]];
    const L = Math.hypot(...want), Lv = Math.hypot(...v);
    for (let k = 0; k < 3; k++) expect(v[k] / Lv).toBeCloseTo(want[k] / L, 3);
  });

  it("con profundidad propia: brazos en azimut, hijas delante y detrás, paletas a distinto z", () => {
    const spread = (sp: Species) => {
      let most = 0;
      for (const seed of [3, 7, 11]) {
        const { sk } = grow(sp, seed);
        let z0 = Infinity, z1 = -Infinity;
        for (let i = 0; i < sk.count; i++) { z0 = Math.min(z0, sk.z[i]); z1 = Math.max(z1, sk.z[i]); }
        most = Math.max(most, z1 - z0);
      }
      return most;
    };
    expect(spread(saguaro({ height: 260, width: 40, arms: 4 }))).toBeGreaterThan(10);
    expect(spread(copiapoa({ heads: 5 }))).toBeGreaterThan(5);
    expect(spread(opuntia({ segments: 10 }))).toBeGreaterThan(5);
    expect(spread(schlumbergera())).toBeGreaterThan(2);
  });
});
