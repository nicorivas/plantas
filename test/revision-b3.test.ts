/* Lo que encontró la revisión de b3-guias: la lámina de una hoja que cae metía la punta en una
 * tarjeta (se medía solo su centro), y las hojas pegadas al muro (la hiedra que trepa, las pinnas
 * de una fronda que se va hacia la pared) pasaban detrás de él. */

import { describe, expect, it } from "vitest";
import { type Box, penetration3 } from "../src/core/geom";
import type { Solid } from "../src/dom";
import { rng } from "../src/core/rng";
import type { LeafGeom } from "../src/leaves/build";
import { DEFAULT_FALL, FallingLeaves, LeafModel } from "../src/physics/leaves";
import { Wind } from "../src/physics/wind";
import { dressLeaves } from "../src/plant";
import { mocha } from "../src/render/palette";
import { SkeletonBuilder } from "../src/skeleton";
import { fern } from "../src/species/fern";
import type { Species } from "../src/species/types";
import { vine } from "../src/species/vine";
import { GROUND, context, growIn, placePins, solid, tracked } from "./helpers";

const DT = 1 / 60;
const still = { x: 0, y: 0, vx: 0, vy: 0, active: false };

describe("la lámina de las hojas que caen", () => {
  it("no asoma por la cara de atrás de una tarjeta que flota (ni por sus bordes) mientras cae por el hueco", () => {
    const t = tracked({ x: 200, y: 300, w: 400, h: 200 });
    t.back = 40; t.front = 44;
    const S = [{ ...solid(t), back: 40 }];
    const F = new FallingLeaves({ ...DEFAULT_FALL, depth: 220 }, rng(5));
    const r = rng(9);
    // muchas hojas sueltas detrás de la tarjeta, cerca de su cara de atrás, y otras delante y a los lados
    for (let k = 0; k < 120; k++) F.spawn(180 + r() * 440, 200 + r() * 150, 0, 0, r() * 6.28, 12 + r() * 6, null, "#888888", 1, 0, 10 + r() * 60);
    const wind = new Wind(2, { strength: 0.8 });
    let blade = 0, centre = 0;
    for (let s = 0; s < 360; s++) {
      wind.advance(DT);
      F.step(DT, wind, S, [], 900, still);
      for (let i = 0; i < F.count; i++) {
        if (F.isDead(i) || F.isResting(i)) continue;
        centre = Math.max(centre, penetration3(F.x[i], F.y[i], F.z[i], S[0], 0));
        F.probes(i, (x, y, z) => { blade = Math.max(blade, penetration3(x, y, z, S[0], 0)); });
      }
    }
    expect(centre).toBe(0);
    expect(blade).toBeLessThan(0.6);
  });

  it("entre letras: la punta que pasa de un largo y la hoja que se suelta por el canto (fusión)", () => {
    // una fila de letras con 6 px entre una y otra, como el título de la demo. Las sondas de un
    // genoma llegan a ~1,1 largos desde el centro (con la poda de 1 largo, la punta entraba), y una
    // lámina más ancha que el hueco entre dos letras pasaba de una a otra sin salir nunca
    const T = tracked({ x: 200, y: 300, w: 324, h: 41 });
    T.letters = true;
    T.glyphs = new Float32Array(40);
    const S: Solid[] = [];
    for (let k = 0; k < 10; k++) {
      T.glyphs.set([k * 33, 0, 27, 41], k * 4);
      S.push({ x: 200 + k * 33, y: 300, w: 27, h: 41, ref: T, glyph: k });
    }
    const geom = { probes: new Float32Array([1.3, 0, 0, 0, 0.55, 0.4, 0.55, -0.4]) } as unknown as LeafGeom;
    const F = new FallingLeaves({ ...DEFAULT_FALL }, rng(5));
    const r = rng(6);
    for (let k = 0; k < 150; k++) F.spawn(190 + r() * 340, 150 + r() * 130, 0, 0, r() * 6.28, 9 + r() * 5, geom, "#888888", 1, 0, 10 + r() * 200);
    const wind = new Wind(3, { strength: 1 });
    let blade = 0;
    for (let s = 0; s < 600; s++) {
      wind.advance(DT);
      F.step(DT, wind, S, [], 900, still);
      for (let i = 0; i < F.count; i++) {
        if (F.isDead(i) || F.isResting(i)) continue;
        F.probes(i, (x, y, z) => { for (const b of S) blade = Math.max(blade, penetration3(x, y, z, b, 0)); });
      }
    }
    expect(blade).toBeLessThan(0.6);
  });

  it("sus sondas son la base, la punta y los dos bordes, a lo largo de su punta", () => {
    const F = new FallingLeaves({ ...DEFAULT_FALL }, rng(1));
    F.spawn(100, 100, 0, 0, 0, 20, null, "#888888", 1, 0, 50, 0, [0, 0, 1], [0, -1, 0]);
    const z: number[] = [];
    F.probes(0, (_x, _y, zz) => z.push(zz));
    expect(z.length).toBe(4);
    // de canto hacia quien mira: la base 10 px detrás del centro, la punta 10 px delante
    expect(Math.min(...z)).toBeCloseTo(40, 4);
    expect(Math.max(...z)).toBeCloseTo(60, 4);
  });
});

describe("las hojas no pasan detrás de la pared", () => {
  // una ramita pegada al muro con una hoja inclinada hacia él
  const species = (): Species => ({
    ...vine(),
    grow() {
      const b = new SkeletonBuilder(2);
      const root = b.node(400, 600, -1, 0, 1, 0, 2);
      const n1 = b.node(400, 560, root, 0, 1, 0, 2);
      const n2 = b.node(400, 520, n1, 0, 1, 0, 2);
      const k = b.leaf(n2, 0, 14, 1, 0, 1);
      b.leafPose(k, [0.6, 0, -0.8], [0.8, 0, 0.6]);
      return { skeleton: b.build({ radius: "given" }), pins: [{ node: root, side: 0, t: 0.5, off: 0 }] };
    },
  });

  it("una hoja que crece hacia el muro se aplasta contra él, quieta y con viento", () => {
    const sp = species();
    const { grown, model } = growIn(sp, context(GROUND, 0, 0.3, [GROUND], 1));
    model.rebuild([], []);
    const leaves = new LeafModel(grown.skeleton.leaves, { ...sp.leaf }, rng(1));
    dressLeaves(leaves, sp.look(mocha), mocha, 9);
    const lowest = () => { let m = Infinity; leaves.probes(0, model, (_x, _y, z) => { m = Math.min(m, z); }); return m; };
    leaves.pose(model, -Math.PI / 2, [GROUND], []);
    expect(lowest()).toBeGreaterThanOrEqual(0);
    // sigue siendo una hoja: punta y normal unitarias y perpendiculares, y en la página va hacia donde iba
    const t = leaves.tip, n = leaves.normal;
    expect(Math.hypot(t[0], t[1], t[2])).toBeCloseTo(1, 4);
    expect(Math.hypot(n[0], n[1], n[2])).toBeCloseTo(1, 4);
    expect(t[0] * n[0] + t[1] * n[1] + t[2] * n[2]).toBeCloseTo(0, 4);
    expect(t[0]).toBeGreaterThan(0.9);
    const wind = new Wind(3, { strength: 1 });
    let low = Infinity;
    for (let k = 0; k < 240; k++) {
      wind.advance(DT);
      model.step(DT, (_i, x, y, o) => wind.at(x, y, o), [GROUND], []);
      leaves.step(DT, k * DT, model, -Math.PI / 2, wind, null, [GROUND], [], rng(k), null, null);
      low = Math.min(low, lowest());
    }
    expect(low).toBeGreaterThan(-0.3);
  });

  it("ni las pinnas del helecho en el suelo, ni las hojas de la hiedra que trepa", () => {
    for (const [sp, z, side] of [[fern({ height: 180, fronds: 9 }), 16, 0], [vine({ climb: 500, leafSize: 13 }), 4, 0]] as const) {
      const { grown, model } = growIn(sp, { ...context(GROUND, side, 0.5, [GROUND], 3), z });
      placePins(grown, model, GROUND);
      model.rebuild([], []);
      const leaves = new LeafModel(grown.skeleton.leaves, { ...sp.leaf }, rng(1));
      dressLeaves(leaves, sp.look(mocha), mocha, 9);
      leaves.pose(model, -Math.PI / 2, [GROUND], []);
      const wind = new Wind(3, { strength: 0.8 });
      let low = Infinity;
      for (let k = 0; k < 120; k++) {
        wind.advance(DT);
        model.step(DT, (_i, x, y, o) => wind.at(x, y, o), [GROUND], []);
        leaves.step(DT, k * DT, model, -Math.PI / 2, wind, null, [GROUND], [], rng(k), null, null);
        if (k % 10) continue;
        for (let i = 0; i < grown.skeleton.leaves.count; i++) if (leaves.attached[i]) leaves.probes(i, model, (_x, _y, zz) => { low = Math.min(low, zz); });
      }
      expect(low).toBeGreaterThan(-0.3);
    }
  });
});

describe("todas las hojas se abren al terminar de crecer", () => {
  // los dos dibujos abren una hoja en los 0,12 de crecimiento que siguen a su nacimiento: una nacida
  // en 1 no se veía nunca (en guias.html, una de cada cinco hojas de la hiedra: las guías peladas)
  it("la hiedra que abraza con guías, el pothos y el helecho con báculos", () => {
    const card: Box = { x: 100, y: 200, w: 340, h: 160, back: 50 };
    const shelf: Box = { x: 600, y: 250, w: 280, h: 10 };
    const cases: [Species, Box, 0 | 2][] = [
      [vine({ leaf: "ivy", leafSize: 13, length: 0.85, strands: 0.4, drape: 0.3, strandLength: 120, weave: 2 }), card, 0],
      [vine({ leaf: "pothos", leafSize: 20, length: 0.6, strands: 0.7, drape: 0.6, strandLength: 190 }), shelf, 2],
      [fern({ height: 180, fronds: 9, croziers: 3 }), GROUND, 0],
    ];
    for (const [sp, anchor, side] of cases) {
      const L = sp.grow(context(anchor, side, 0.4, [GROUND, card, shelf], 1)).skeleton.leaves;
      expect(L.count).toBeGreaterThan(20);
      let late = 0;
      for (let i = 0; i < L.count; i++) if (L.birth[i] > 0.88 + 1e-6) late++;
      expect(late).toBe(0);
    }
  });
});
