/* ¿Las hojas son hojas? Cada genoma, a varios tamaños, edades y madureces: el contorno es
 * un polígono simple con el giro de siempre, los agujeros quedan adentro y al revés, la
 * misma semilla da la misma hoja, y las hojas cambian como deben con la edad. */

import { describe, expect, it } from "vitest";
import { rng } from "../src/core/rng";
import { FLESH_PX, area, buildLeaf, inPoly, type LeafGeom } from "../src/leaves/build";
import { LEAVES, type LeafName, type LeafSpec } from "../src/leaves/spec";

type Pt = [number, number];
const pts = (a: Float32Array): Pt[] => Array.from({ length: a.length / 2 }, (_, i) => [a[i * 2], a[i * 2 + 1]] as Pt);
const names = (Object.keys(LEAVES) as LeafName[]).filter((n) => n !== "needle");

function crosses(p: Pt[]): number {
  // pares de segmentos no vecinos que se cruzan
  const n = p.length;
  let c = 0;
  const side = (a: Pt, b: Pt, q: Pt) => Math.sign((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]));
  for (let i = 0; i < n; i++) {
    const a = p[i], b = p[(i + 1) % n];
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const c1 = p[j], d = p[(j + 1) % n];
      if (side(a, b, c1) * side(a, b, d) < 0 && side(c1, d, a) * side(c1, d, b) < 0) c++;
    }
  }
  return c;
}

describe("geometría de las hojas", () => {
  it.each(names)("%s: contorno simple, giro constante, agujeros adentro", (name) => {
    const spec = LEAVES[name] as LeafSpec;
    let crossings = 0, built = 0;
    for (let seed = 1; seed <= 10; seed++) for (const size of [10, 60]) {
      const age = (seed % 4) / 3, maturity = (seed % 5) / 4;
      const g = buildLeaf(spec, rng(seed * 7 + size), { size, age, maturity, width: 1 });
      built++;
      const o = pts(g.outline);
      expect(o.length).toBeGreaterThanOrEqual(4);
      for (const [x, y] of o) { expect(Number.isFinite(x)).toBe(true); expect(Number.isFinite(y)).toBe(true); }
      expect(area(o)).toBeLessThan(0);
      expect(g.apex).toBeGreaterThan(0);
      expect(g.apex).toBeLessThan(o.length);
      for (const h of g.holes) {
        const hp = pts(h);
        expect(area(hp)).toBeGreaterThan(0);
        for (const p of hp) expect(inPoly(p, o)).toBe(true);
      }
      if (size === 60) crossings += crosses(o);
      // t5: una hoja carnosa lleva su detalle desde FLESH_PX (5 px): su grosor es lo que la hace suculenta
      // integración: y no una hoja angosta sin dibujo propio (el folíolo de una palmera)
      expect(g.detailed).toBe(size >= (spec.fleshy ? FLESH_PX : 22) && (!!spec.fleshy || spec.aspect * size >= 6 || !!spec.pattern || (!!(spec.color?.vein ?? spec.color?.midrib) && spec.veins.width * size > 1)));
      if (!g.detailed) { expect(g.patches.length).toBe(0); expect(g.strokes.length).toBe(0); }
    }
    expect(crossings).toBe(0);
    void built;
  });

  it("misma semilla, misma hoja; otra semilla, otra", () => {
    const s = LEAVES.monstera as LeafSpec;
    const a = buildLeaf(s, rng(5), { size: 90, age: 0.8, maturity: 0.9, width: 1 });
    const b = buildLeaf(s, rng(5), { size: 90, age: 0.8, maturity: 0.9, width: 1 });
    const c = buildLeaf(s, rng(6), { size: 90, age: 0.8, maturity: 0.9, width: 1 });
    expect(Array.from(a.outline)).toEqual(Array.from(b.outline));
    expect(Array.from(a.outline)).not.toEqual(Array.from(c.outline));
  });

  it("la Monstera juvenil es entera; la adulta, cortada y agujereada", () => {
    const s = LEAVES.monstera as LeafSpec;
    const stats = (maturity: number) => {
      let pts = 0, holes = 0;
      for (let seed = 0; seed < 30; seed++) {
        // edad cero: sin agujeros de insecto, solo los que da la madurez
        const g = buildLeaf(s, rng(seed), { size: 90, age: 0, maturity, width: 1 });
        pts += g.outline.length / 2; holes += g.holes.length;
      }
      return { pts: pts / 30, holes: holes / 30 };
    };
    const young = stats(0), adult = stats(1);
    expect(young.holes).toBe(0);
    expect(adult.holes).toBeGreaterThan(1);
    // los cortes agregan sus bordes al contorno
    expect(adult.pts).toBeGreaterThan(young.pts * 1.5);
  });

  it("las hojas viejas tienen más daño que las jóvenes", () => {
    const s = LEAVES.elliptic as LeafSpec;
    const damage = (age: number) => {
      let d = 0;
      for (let seed = 0; seed < 60; seed++) {
        const g: LeafGeom = buildLeaf(s, rng(seed), { size: 60, age, maturity: 1, width: 1 });
        d += g.holes.length + g.patches.length + g.strokes.length;
      }
      return d / 60;
    };
    expect(damage(0)).toBeLessThan(0.2);
    expect(damage(1)).toBeGreaterThan(damage(0) + 1);
  });

  it("ninguna hoja es igual a otra: las mitades y las siluetas varían", () => {
    const s = LEAVES.ovate as LeafSpec;
    const widths: number[] = [];
    for (let seed = 0; seed < 40; seed++) {
      const g = buildLeaf(s, rng(seed), { size: 60, age: 0.5, maturity: 1, width: 1 });
      let r = 0, l = 0;
      for (let i = 1; i < g.outline.length; i += 2) { r = Math.max(r, g.outline[i]); l = Math.min(l, g.outline[i]); }
      widths.push(r / -l);
    }
    const mean = widths.reduce((a, b) => a + b) / widths.length;
    const sd = Math.sqrt(widths.reduce((a, b) => a + (b - mean) ** 2, 0) / widths.length);
    // asimetría real: las dos mitades difieren en un ~5-15 %, distinto en cada hoja
    expect(sd).toBeGreaterThan(0.04);
    expect(Math.abs(mean - 1)).toBeLessThan(0.05);
  });

  it("una hoja chica se simplifica: menos puntos que la misma a tamaño grande", () => {
    const s = LEAVES.maple as LeafSpec;
    const small = buildLeaf(s, rng(1), { size: 12, age: 0.3, maturity: 1, width: 1 });
    const big = buildLeaf(s, rng(1), { size: 80, age: 0.3, maturity: 1, width: 1 });
    expect(small.outline.length).toBeLessThan(big.outline.length / 2);
    expect(small.outline.length / 2).toBeGreaterThan(14); // los cinco lóbulos siguen ahí
  });
});

describe("integración: hojas angostas", () => {
  it("un folíolo de palmera no lleva detalle; la Sansevieria y la cinta sí", () => {
    const g = (n: LeafName, size: number) => buildLeaf(LEAVES[n] as LeafSpec, rng(3), { size, age: 0.5, maturity: 0.5, width: 1 });
    expect(g("areca", 40).detailed).toBe(false);
    expect(g("kentia", 50).detailed).toBe(false);
    expect(g("willow", 30).detailed).toBe(false);
    expect(g("monstera", 30).detailed).toBe(true);
    expect(g("sansevieria", 40).detailed).toBe(true);
    expect(g("chlorophytum", 60).detailed).toBe(true);
  });
});
