/* Racimos de hojas (species/twigs.ts, render3d/clusters.ts) y los verdes de la copa. */

import { describe, expect, it } from "vitest";
import { penetration3 } from "../src/core/geom";
import { rng } from "../src/core/rng";
import type { DomWorld, Solid } from "../src/dom";
import { Wind } from "../src/physics/wind";
import { Plant } from "../src/plant";
import { latte, mocha } from "../src/render/palette";
import { buildClusterInstances, patchRig } from "../src/render3d/clusters";
import { pickVariants } from "../src/render3d/atlas";
import { leafLook3D } from "../src/render3d/leaves3d";
import { crownGreens, crownShade, tree } from "../src/species/tree";
import { beech, oak, planeTree, stonePine } from "../src/species/trees";
import { CLUSTER_REACH, FACING, TwigBuilder, clusterProbes, faceViewer, freeRadius, prismDistance } from "../src/species/twigs";
import { LEAF_ANGLES } from "../src/species/phyllotaxis";
import { GROUND, context, growIn, tracked } from "./helpers";

const DT = 1 / 60;
const world = (solids: Solid[]) => ({ solids, docW: 1400, docH: 1400, layoutVersion: 0 }) as unknown as DomWorld;
const idle = (_x: number, _y: number, out: Float32Array) => { out[0] = 0; out[1] = 0; };

describe("una ramita con hojas", () => {
  const aim = { up: [0, -1, 0] as [number, number, number], front: 1, outWeight: 0.45, bend: 0.8, angles: LEAF_ANGLES.woody };
  const opts = { leaves: 9, size: 10, twig: 1.6, divergence: 2.4, petiole: [0.6, 1] as [number, number], aim };

  it("todas sus hojas caben en la esfera que declara, con su alcance", () => {
    const tb = new TwigBuilder();
    const R = tb.add(rng(3), 0, [100, 100, 50], [1, 0, 0], opts, 0.5, 0, 1000);
    expect(R).toBeGreaterThan(0);
    const C = tb.build();
    expect(C.count).toBe(1);
    expect(C.leaves).toBe(9);
    for (let j = 0; j < C.leaves; j++) {
      const o = [C.off[j * 3], C.off[j * 3 + 1], C.off[j * 3 + 2]];
      const t = [C.tip[j * 3], C.tip[j * 3 + 1], C.tip[j * 3 + 2]];
      const n = [C.normal[j * 3], C.normal[j * 3 + 1], C.normal[j * 3 + 2]];
      // punta y normal unitarias y perpendiculares
      expect(Math.hypot(...t)).toBeCloseTo(1, 4);
      expect(Math.hypot(...n)).toBeCloseTo(1, 4);
      expect(Math.abs(t[0] * n[0] + t[1] * n[1] + t[2] * n[2])).toBeLessThan(1e-3);
      expect(Math.hypot(...o) + C.length[j] * CLUSTER_REACH).toBeLessThanOrEqual(C.radius[0] + 1e-3);
    }
  });

  it("ninguna hoja de racimo queda de canto: gira sobre su nervio hasta mirar algo a quien mira", () => {
    const r = rng(9);
    for (let k = 0; k < 400; k++) {
      const t = [r() - 0.5, r() - 0.5, (r() - 0.5) * 0.6];
      const L = Math.hypot(t[0], t[1], t[2]); for (let q = 0; q < 3; q++) t[q] /= L;
      // una normal cualquiera perpendicular a t
      const a = [r() - 0.5, r() - 0.5, r() - 0.5];
      const d = a[0] * t[0] + a[1] * t[1] + a[2] * t[2];
      const n = a.map((v, q) => v - d * t[q]); const M = Math.hypot(n[0], n[1], n[2]); for (let q = 0; q < 3; q++) n[q] /= M;
      const m = faceViewer(t as never, n as never, FACING);
      expect(Math.hypot(m[0], m[1], m[2])).toBeCloseTo(1, 5);
      expect(Math.abs(m[0] * t[0] + m[1] * t[1] + m[2] * t[2])).toBeLessThan(1e-5);
      // del mismo lado (haz o envés) y, si se puede con esa punta, al menos FACING
      if (Math.abs(n[2]) > 1e-3) expect(Math.sign(m[2])).toBe(Math.sign(n[2]));
      if (Math.hypot(t[0], t[1]) > 0.95) expect(Math.abs(m[2])).toBeGreaterThanOrEqual(FACING - 1e-3);
    }
  });

  it("si no cabe, se achica hasta el espacio libre; si quedaría muy chico, no se pone", () => {
    const tb = new TwigBuilder();
    const full = tb.add(rng(3), 0, [0, 0, 50], [1, 0, 0], opts, 0, 0, 1000);
    const half = tb.add(rng(3), 1, [0, 0, 50], [1, 0, 0], opts, 0, 0, full * 0.7);
    expect(half).toBeCloseTo(full * 0.7, 3);
    expect(tb.add(rng(3), 2, [0, 0, 50], [1, 0, 0], opts, 0, 0, full * 0.3)).toBe(0);
    expect(tb.count).toBe(2);
  });

  it("el radio libre mide hasta el prisma y hasta la pared, y una tarjeta que flota deja libre su hueco", () => {
    const box = { x: 0, y: 0, w: 100, h: 50 };
    expect(prismDistance(150, 25, 10, box)).toBeCloseTo(50);
    expect(prismDistance(50, 25, 300, box)).toBe(0);
    // detrás de una tarjeta que flota a 60 px: libre hasta su cara de atrás
    expect(prismDistance(50, 25, 20, { ...box, back: 60 })).toBeCloseTo(40);
    expect(freeRadius(150, 25, 12, [box], 0)).toBeCloseTo(12);
  });
});

describe("los racimos de un árbol", () => {
  it("el roble, el haya y el piñonero llevan racimos que caben en su sitio en reposo", () => {
    const card = { x: 300, y: 560, w: 260, h: 60 };
    for (const make of [oak, beech, stonePine]) {
      const sk = growIn(make(), context(GROUND, 0, 0.3, [GROUND, card], 5)).grown.skeleton;
      const C = sk.clusters!;
      expect(C.count).toBeGreaterThan(50);
      // la copa lleva más hoja en racimos que suelta: es la masa
      expect(C.leaves).toBeGreaterThan(sk.leaves.count);
      for (let c = 0; c < C.count; c++) {
        const k = C.node[c];
        for (const s of [GROUND, card]) expect(prismDistance(sk.x[k], sk.y[k], sk.z[k], s)).toBeGreaterThanOrEqual(C.radius[c] - 1e-3);
        expect(sk.z[k] - C.radius[c]).toBeGreaterThan(0);
      }
    }
  });

  it("con viento y una tarjeta que baja sobre la copa, ninguna hoja de racimo entra en un sólido", () => {
    const ground = tracked({ x: 0, y: 840, w: 1340, h: 60 });
    const p = new Plant(oak({ height: 300, width: 320 }), { on: "x", at: 0.3 }, 9);
    p.anchor = ground;
    const base: Solid[] = [{ ...ground, ref: ground, glyph: -1 }];
    p.grow(world(base), 0, mocha, true);
    const top = Math.min(...Array.from(p.view!.bend.y));
    const card = tracked({ x: 300, y: top - 120, w: 220, h: 40 });
    const wind = new Wind(2, { strength: 0.8 });
    let w = 0;
    for (let k = 0; k < 240; k++) {
      card.y = top - 120 + Math.min(k, 120) * (150 / 120);
      const all: Solid[] = [...base, { ...card, ref: card, glyph: -1 }];
      wind.advance(DT);
      p.step(DT, k * DT, wind, world(all), [], null, idle);
      if (k % 20 === 19) {
        let a = 0, b = 0;
        clusterProbes(p.view!, (x, y, z) => { for (const s of all) a = Math.max(a, penetration3(x, y, z, s, 0)); }, all);
        // la poda por esfera no esconde nada: sin ella, lo mismo
        clusterProbes(p.view!, (x, y, z) => { for (const s of all) b = Math.max(b, penetration3(x, y, z, s, 0)); });
        expect(a).toBe(b);
        w = Math.max(w, a);
      }
    }
    expect(w).toBeLessThan(0.5);
  });
});

describe("las hojas vestidas de un racimo (revisión)", () => {
  // la esfera se mide al crecer con CLUSTER_REACH, pero una hoja de arce o de plátano llega a 1,7
  // largos: antes de `fitClusters` salían de la esfera y entraban en una tarjeta cercana sin que
  // `penetration()` lo viera (descarta los racimos cuya esfera no toca nada)
  const cards = () => [tracked({ x: 0, y: 1000, w: 1400, h: 60 }), tracked({ x: 380, y: 560, w: 300, h: 60 }),
    tracked({ x: 560, y: 700, w: 200, h: 80 }), tracked({ x: 100, y: 640, w: 220, h: 50 }), tracked({ x: 200, y: 450, w: 120, h: 40 })];
  const maple = () => tree({ height: 400, width: 480, leaf: "maple", leafSize: 13, autumn: true });
  it("todas sus sondas caben en la esfera, y junto a tarjetas ninguna entra", () => {
    for (const make of [maple, planeTree]) {
      for (const seed of [1, 2, 3]) {
        const ts = cards();
        const all: Solid[] = ts.map((t) => ({ ...t, ref: t, glyph: -1 }));
        const p = new Plant(make(), { on: "x", at: 0.3 }, seed);
        p.anchor = ts[0];
        p.grow(world(all), 0, mocha, true);
        const v = p.view!, C = v.sk.clusters!;
        let out = 0;
        clusterProbes(v, (x, y, z) => {
          for (const s of all) out = Math.max(out, penetration3(x, y, z, s, 0));
        });
        expect(out).toBe(0);
        // y cada sonda, a lo más a su radio del nodo
        const far = new Float32Array(C.count);
        for (let i = 0; i < C.leaves; i++) {
          const c = C.of[i], g = v.leaves.geoms[C.ref[i]];
          const i3 = i * 3, L = C.length[i], f = C.flip[i];
          const t = [C.tip[i3], C.tip[i3 + 1], C.tip[i3 + 2]], n = [C.normal[i3], C.normal[i3 + 1], C.normal[i3 + 2]];
          const w = [f * (n[1] * t[2] - n[2] * t[1]), f * (n[2] * t[0] - n[0] * t[2]), f * (n[0] * t[1] - n[1] * t[0])];
          for (let q = 0; q < g.probes.length; q += 2) {
            const a = g.probes[q] * L, b = g.probes[q + 1] * L;
            const d = Math.hypot(C.off[i3] + a * t[0] + b * w[0], C.off[i3 + 1] + a * t[1] + b * w[1], C.off[i3 + 2] + a * t[2] + b * w[2]);
            far[c] = Math.max(far[c], d);
          }
        }
        for (let c = 0; c < C.count; c++) expect(far[c]).toBeLessThanOrEqual(C.radius[c] + 1e-3);
      }
    }
  });
});

describe("los racimos en la escena 3D", () => {
  it("una instancia por hoja de racimo, con su nodo y su luz de copa", () => {
    const p = new Plant(oak({ height: 260, width: 280 }), { on: "x" }, 4);
    p.anchor = tracked({ x: 0, y: 840, w: 1340, h: 60 });
    p.grow(world([]), 0, mocha, true);
    const v = p.view!;
    const variants = pickVariants(v.sk.leaves);
    const cells = variants.rep.map(() => ({ box: [0, 1, -0.5, 0.5], front: [0, 0, 0.1, 0.1], back: [0.1, 0, 0.1, 0.1], color: "#88aa66" }));
    const I = buildClusterInstances(v, { variants, cells: cells as never, look: leafLook3D(v.look.leaf, true, 10), toSun: [-0.5, -0.62, 0.6], seed: 1 })!;
    expect(I.count).toBe(v.sk.clusters!.leaves);
    for (let j = 0; j < I.count; j++) {
      expect(I.rig[j * 2]).toBeLessThan(v.sk.count);
      expect(I.base[j * 4 + 3]).toBeGreaterThan(0);
      expect(I.misc[j * 4]).toBeGreaterThan(0.1);
      expect(I.misc[j * 4]).toBeLessThanOrEqual(1);
      expect(I.misc[j * 4 + 1]).toBeGreaterThan(0.1);
      for (let q = 0; q < 3; q++) expect(Number.isFinite(I.tint[j * 3 + q])).toBe(true);
    }
  });

  it("el vértice de las hojas lee la pose de su nodo", () => {
    const vs = "attribute vec4 aBase; // a\nattribute vec3 aTip;\nattribute vec3 aNorm;\nvoid main() {\n  vec3 p = aBase.xyz + aTip * aBase.w + aNorm;\n}";
    const out = patchRig(vs);
    expect(out).toContain("attribute vec4 aBase;");
    expect(out).toContain("rig();");
    expect(out).toContain("vec3 p = rBase.xyz + rTip * rBase.w + rNorm;");
    expect(() => patchRig("void main() {}")).toThrow();
  });
});

describe("los verdes de la copa", () => {
  // luminancia (sRGB, sin linealizar): lo que el ojo lee como más claro u oscuro
  const L = (c: string) => { const n = parseInt(c.slice(1), 16); return 0.2126 * (n >> 16) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255); };
  it("en mocha son los de la paleta; en latte la sombra es el más oscuro y el sol no es oliva", () => {
    expect(crownGreens(mocha)).toBe(mocha.leaves);
    const g = crownGreens(latte);
    expect(L(g[3])).toBeLessThan(Math.min(L(g[0]), L(g[1]), L(g[2])));
    expect(L(crownShade(latte))).toBeLessThan(L(latte.leaves[0]));
    expect(L(crownShade(mocha))).toBeLessThan(L(mocha.leaves[0]));
    // el árbol los usa
    expect(tree().look(latte).leaves).toEqual(g);
  });
});
