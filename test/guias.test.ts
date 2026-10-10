/* Las guías en 3D (b3-guias): enredaderas que trepan, abrazan y cuelgan, y pasan por detrás de
 * una tarjeta que flota; pasto y flores en matas con fondo; el helecho; lo que cae; las sombras. */

import { describe, expect, it } from "vitest";
import { type Box, penetration3 } from "../src/core/geom";
import { mocha } from "../src/render/palette";
import { buildBlades } from "../src/render3d/grass3d";
import { maskQuads, shadowBelow } from "../src/render3d/renderer3d";
import { chainsOf } from "../src/render3d/tubes";
import { fern } from "../src/species/fern";
import { flowers, grass } from "../src/species/meadow";
import type { Grown, Species } from "../src/species/types";
import { SkeletonBuilder } from "../src/skeleton";
import { vine } from "../src/species/vine";
import { rng } from "../src/core/rng";
import { DEFAULT_FALL, FallingLeaves, LeafModel } from "../src/physics/leaves";
import { dressLeaves } from "../src/plant";
import { Wind } from "../src/physics/wind";
import { GROUND, context, growIn, placePins, solid, tracked } from "./helpers";

const DT = 1 / 60;

/** Nodos dentro del prisma de algún sólido (penetración), y nodos detrás de una tarjeta que flota. */
function census(g: Grown, solids: Box[], radius = 0) {
  const sk = g.skeleton;
  let inside = 0, behind = 0, worst = 0;
  for (let i = 0; i < sk.count; i++) {
    for (const s of solids) {
      const p = penetration3(sk.x[i], sk.y[i], sk.z[i], s, radius);
      if (p > 0.01) { inside++; worst = Math.max(worst, p); }
      if ((s.back ?? 0) > 0 && sk.x[i] > s.x && sk.x[i] < s.x + s.w && sk.y[i] > s.y && sk.y[i] < s.y + s.h && sk.z[i] < s.back!) behind++;
    }
  }
  return { inside, behind, worst };
}

describe("la hiedra que trepa por la pared", () => {
  const floating: Box = { x: 150, y: 520, w: 320, h: 110, back: 40 };
  const fixed: Box = { x: 160, y: 260, w: 300, h: 90 };
  const scene = [GROUND, floating, fixed];
  const grow = (seed = 7) => growIn(vine({ climb: 640, leafSize: 12 }), { ...context(GROUND, 0, 0.22, scene, seed), z: 4 }).grown;

  it("sube pegada a la pared y clavada a ella", () => {
    const g = grow(), sk = g.skeleton;
    expect(sk.count).toBeGreaterThan(80);
    let top = Infinity;
    for (let i = 0; i < sk.count; i++) {
      top = Math.min(top, sk.y[i]);
      expect(sk.z[i]).toBeGreaterThanOrEqual(1.6);
      expect(sk.z[i]).toBeLessThan(6);
    }
    expect(GROUND.y - top).toBeGreaterThan(400);
    // cada nodo de la pared está clavado
    expect(g.pins.length).toBe(sk.count);
    expect(sk.leaves.count).toBeGreaterThan(sk.count * 0.6);
  });

  it("pasa por detrás de la tarjeta que flota y rodea la que está pegada", () => {
    for (const seed of [1, 2, 3, 7]) {
      const g = grow(seed);
      const c = census(g, scene);
      expect(c.inside).toBe(0);
      expect(c.behind).toBeGreaterThan(10);
      // y reaparece arriba de ella
      const sk = g.skeleton;
      let above = 0;
      for (let i = 0; i < sk.count; i++) if (sk.y[i] < floating.y - 20 && sk.x[i] > floating.x && sk.x[i] < floating.x + floating.w) above++;
      expect(above).toBeGreaterThan(5);
    }
  });

  it("detrás de la tarjeta no echa hojas", () => {
    const g = grow(), sk = g.skeleton, L = sk.leaves;
    for (let i = 0; i < L.count; i++) {
      const n = L.node[i];
      const deep = sk.x[n] > floating.x + 4 && sk.x[n] < floating.x + floating.w - 4 && sk.y[n] > floating.y + 4 && sk.y[n] < floating.y + floating.h - 4;
      expect(deep).toBe(false);
    }
  });

  it("con todo pegado a la pared no pasa por detrás de nada", () => {
    const flat = [GROUND, { ...floating, back: 0 }, fixed];
    const g = growIn(vine({ climb: 640, leafSize: 12 }), { ...context(GROUND, 0, 0.22, flat, 7), z: 4 }).grown;
    const c = census(g, flat);
    expect(c.inside).toBe(0);
    expect(c.behind).toBe(0);
  });
});

describe("la enredadera que abraza una tarjeta que flota", () => {
  const card: Box = { x: 300, y: 300, w: 320, h: 120, back: 60 };
  const scene = [GROUND, card];
  const grow = (o = {}, seed = 7) => growIn(vine({ leaf: "ivy", length: 0.9, strands: 0.3, ...o }), { ...context(card, 0, 0.1, scene, seed), z: 64 }).grown;

  it("la teje: pasa por el hueco de atrás y vuelve por el borde de enfrente, sin entrar en ella", () => {
    let total = 0;
    for (const seed of [1, 2, 3, 4]) {
      const c = census(grow({ weave: 2 }, seed), scene);
      expect(c.inside).toBe(0);
      total += c.behind;
    }
    expect(total).toBeGreaterThan(20);
  });

  it("con weave 0 no la teje, y el tallo va pegado al borde, delante de su cara de atrás", () => {
    const g = grow({ weave: 0, strands: 0 }), sk = g.skeleton;
    const c = census(g, scene);
    expect(c.inside).toBe(0);
    expect(c.behind).toBe(0);
    for (let i = 0; i < sk.count; i++) expect(sk.z[i]).toBeGreaterThan(card.back!);
  });

  it("los clavos de lo que cruza por detrás quedan dentro de la tarjeta (off negativo)", () => {
    const g = grow({ weave: 2 }, 2);
    expect(g.pins.some((p) => p.off < -5)).toBe(true);
  });
});

describe("las guías que cuelgan", () => {
  const shelf: Box = { x: 500, y: 100, w: 300, h: 8 };
  const card: Box = { x: 470, y: 200, w: 360, h: 90, back: 64 };
  const scene = [GROUND, shelf, card];

  it("caen por detrás de la tarjeta que flota y salen por abajo", () => {
    const g = growIn(vine({ leaf: "pothos", leafSize: 17, length: 0.7, strands: 0.9, drape: 0.7, strandLength: 300, depth: 0.12 }), { ...context(shelf, 2, 0.5, scene), z: 30 }).grown;
    const c = census(g, scene);
    expect(c.inside).toBe(0);
    expect(c.behind).toBeGreaterThan(20);
    const sk = g.skeleton;
    let below = 0;
    for (let i = 0; i < sk.count; i++) if (sk.y[i] > card.y + card.h + 10) below++;
    expect(below).toBeGreaterThan(20);
  });
});

describe("pasto y flores en matas con fondo", () => {
  const ctx = (seed = 7) => ({ ...context(GROUND, 0, 0.5, [GROUND], seed), span: [0.1, 0.4] as [number, number] });

  it("el pasto crece en una franja con fondo, delante de la pared, y sus hojas se abren en z", () => {
    const sk = grass({ height: 40 }).grow(ctx()).skeleton;
    let z0 = Infinity, z1 = -Infinity, toward = 0, away = 0;
    for (let i = 0; i < sk.count; i++) {
      z0 = Math.min(z0, sk.z[i]); z1 = Math.max(z1, sk.z[i]);
      const p = sk.parent[i];
      if (p >= 0) { const dz = sk.z[i] - sk.z[p]; if (dz > 0.5) toward++; if (dz < -0.5) away++; }
    }
    expect(z0).toBeGreaterThanOrEqual(1.9);
    expect(z1 - z0).toBeGreaterThan(25);
    expect(toward).toBeGreaterThan(20);
    expect(away).toBeGreaterThan(20);
  });

  it("la misma cantidad de hojas por px que en 2D, en macollos", () => {
    const flat = grass({ height: 40, depth: 0 }).grow(ctx()).skeleton;
    const deep = grass({ height: 40 }).grow(ctx()).skeleton;
    const roots = (sk: typeof flat) => { let n = 0; for (let i = 0; i < sk.count; i++) if (sk.parent[i] < 0) n++; return n; };
    expect(roots(deep)).toBeGreaterThan(roots(flat) * 0.7);
    expect(roots(deep)).toBeLessThan(roots(flat) * 1.3);
  });

  it("nada del pasto ni de las flores entra en el suelo, ni en una tarjeta pegada", () => {
    const card: Box = { x: 300, y: 790, w: 120, h: 40 };
    for (const sp of [grass({ height: 60 }), flowers({ height: 90, grass: true })]) {
      const g = sp.grow({ ...context(GROUND, 0, 0.5, [GROUND, card], 3), span: [0.15, 0.4] });
      expect(census(g, [GROUND, card]).inside).toBe(0);
    }
  });

  it("las flores se abren en z y su pasto va como cintas (desde el tono 1)", () => {
    const sp = flowers({ height: 90, grass: true });
    const sk = sp.grow(ctx(5)).skeleton;
    let z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < sk.flowers.count; i++) { const k = sk.flowers.node[i]; z0 = Math.min(z0, sk.z[k]); z1 = Math.max(z1, sk.z[k]); }
    expect(z1 - z0).toBeGreaterThan(20);
    expect(sp.look(mocha).blades).toBe(1);
    expect(grass().look(mocha).blades).toBe(0);
  });
});

describe("las cintas del pasto", () => {
  const sk = grass({ height: 40 }).grow({ ...context(GROUND, 0, 0.5, [GROUND], 7), span: [0.1, 0.2] }).skeleton;
  const B = buildBlades(sk, 0);

  it("tres vértices por nodo de cada cadena, índices en rango, normales unitarias", () => {
    expect(B.vertices).toBe(B.rings * 3);
    for (let i = 0; i < B.index.length; i++) expect(B.index[i]).toBeLessThan(B.vertices);
    for (let v = 0; v < B.vertices; v++) expect(Math.hypot(B.normal[v * 3], B.normal[v * 3 + 1], B.normal[v * 3 + 2])).toBeCloseTo(1, 4);
  });

  it("la hoja tiene ancho y se afina hacia la punta; la base, más oscura que la punta", () => {
    // el primer anillo de la primera cadena: ancho entre los bordes
    const w = (r: number) => Math.hypot(B.offset[r * 9] - B.offset[r * 9 + 6], B.offset[r * 9 + 1] - B.offset[r * 9 + 7], B.offset[r * 9 + 2] - B.offset[r * 9 + 8]);
    const chain0 = chainsOf(sk)[0].nodes.length;
    expect(w(0)).toBeGreaterThan(2);
    expect(w(chain0 - 1)).toBeLessThan(w(0));
    expect(B.ao[0]).toBeLessThan(B.ao[(chain0 - 1) * 3]);
  });

  it("las caras miran a otros lados: unas de frente, otras de canto", () => {
    let front = 0, edge = 0;
    for (let v = 1; v < B.vertices; v += 3) { const nz = Math.abs(B.normal[v * 3 + 2]); if (nz > 0.7) front++; if (nz < 0.3) edge++; }
    expect(front).toBeGreaterThan(B.rings * 0.1);
    expect(edge).toBeGreaterThan(B.rings * 0.1);
  });

  it("la vara de una flor va como medio tubo vuelto hacia quien mira", () => {
    const fl = flowers({ height: 90, grass: true }).grow({ ...context(GROUND, 0, 0.5, [GROUND], 5), span: [0.1, 0.3] }).skeleton;
    const F = buildBlades(fl, 1);
    const ch = chainsOf(fl);
    // el nervio de la primera vara (tono 0) mira hacia +z
    const k = ch.findIndex((c) => fl.tone[c.nodes[1]] === 0);
    let v0 = 0;
    for (let q = 0; q < k; q++) v0 += ch[q].nodes.length * 3;
    expect(F.normal[(v0 + 1) * 3 + 2]).toBeGreaterThan(0.6);
  });
});

describe("la sombra bajo el sólido en que se apoya", () => {
  const ref = {} as never;
  const floor = { x: 0, y: 500, w: 800, h: 14, ref, glyph: -1 };
  const card = { x: 100, y: 100, w: 300, h: 120, ref, glyph: -1 };
  const toShadow = [-0.3, -0.45, 0.84];
  // una mata de pasto sobre el suelo: nodos sobre él, con fondo
  const tuft = (x: number, y: number, zs: number[]) => ({
    view: { bend: { n: zs.length, x: Float32Array.from(zs.map(() => x)), y: Float32Array.from(zs.map((_, i) => y - i * 8)), z: Float32Array.from(zs) } },
    ghost: null, pot: null,
  }) as never;

  it("bajo un suelo delgado con pasto delante, una franja; bajo una tarjeta alta, nada", () => {
    const below = shadowBelow([tuft(200, 500, [2, 40, 90]), tuft(150, 100, [4, 8, 12])], [floor, card], toShadow);
    expect(below.get(floor)).toBeGreaterThan(30);
    expect(below.has(card)).toBe(false);
  });

  it("lo que cuelga bajo el sólido no cuenta: da su sombra donde cae", () => {
    const hanging = { view: { bend: { n: 3, x: Float32Array.of(200, 200, 200), y: Float32Array.of(500, 540, 580), z: Float32Array.of(2, 80, 80) } }, ghost: null, pot: null } as never;
    expect(shadowBelow([hanging], [floor], toShadow).has(floor)).toBe(false);
  });

  it("una hoja caída sobre un suelo delgado, lejos de la pared, también pide la franja", () => {
    const t = tracked({ x: 0, y: 500, w: 800, h: 14 });
    const S = [solid(t)];
    const F = new FallingLeaves({ ...DEFAULT_FALL, depth: 220 }, rng(3));
    F.spawn(300, 440, 0, 0, 0, 12, null, "#888888", 1, 0, 180);
    const wind = new Wind(1, { strength: 0 });
    for (let k = 0; k < 600 && !F.isResting(0); k++) { wind.advance(1 / 60); F.step(1 / 60, wind, S, [], null, { x: 0, y: 0, vx: 0, vy: 0, active: false }); }
    expect(F.isResting(0)).toBe(true);
    expect(F.z[0]).toBeGreaterThan(40);
    expect(shadowBelow([], S, toShadow, F).get(S[0])).toBeGreaterThan(20);
  });

  it("una hoja que se echa sobre una tarjeta que flota no queda delante de su cara (su sombra caería en el texto)", () => {
    const t = tracked({ x: 0, y: 500, w: 800, h: 90 });
    t.back = 40; t.front = 44;
    const S = [{ ...solid(t), back: 40 }];
    const F = new FallingLeaves({ ...DEFAULT_FALL, depth: 220 }, rng(3));
    F.spawn(300, 440, 0, 0, 0, 12, null, "#888888", 1, 0, 180);
    const wind = new Wind(1, { strength: 0 });
    for (let k = 0; k < 600 && !F.isResting(0); k++) { wind.advance(1 / 60); F.step(1 / 60, wind, S, [], null, { x: 0, y: 0, vx: 0, vy: 0, active: false }); }
    expect(F.isResting(0)).toBe(true);
    expect(F.y[0]).toBeLessThan(500);
    expect(F.z[0]).toBeLessThanOrEqual(44);
    expect(F.z[0]).toBeGreaterThan(40);
  });

  it("maskQuads agrega el paralelogramo que barre el borde de abajo hacia donde cae la sombra", () => {
    const out = new Float32Array(12 * 4);
    const below = new Map([[floor, 40]]);
    expect(maskQuads([floor, card], out, below, [0.36, 0.54])).toBe(3);
    // el segundo cuadro: del borde de abajo, corrido 40 px de z
    expect(Array.from(out.slice(12, 24)).map((v) => Math.round(v * 10) / 10)).toEqual([0, 514, 0.5, 800, 514, 0.5, 814.4, 535.6, 0.5, 14.4, 535.6, 0.5]);
  });
});

describe("el helecho en 3D", () => {
  const pot: Box = { x: 600, y: 760, w: 70, h: 60 };
  const ctxPot = (seed = 7) => ({ ...context(pot, 0, 0.5, [GROUND, pot], seed), z: 36 });

  it("sus frondas se reparten en fondo: unas vienen hacia quien mira, otras se van hacia la pared", () => {
    const sk = fern({ height: 140, fronds: 9 }).grow(ctxPot()).skeleton;
    let z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < sk.count; i++) { z0 = Math.min(z0, sk.z[i]); z1 = Math.max(z1, sk.z[i]); expect(sk.z[i]).toBeGreaterThanOrEqual(2); }
    expect(z1 - 36).toBeGreaterThan(25);
    expect(36 - z0).toBeGreaterThan(15);
  });

  it("las pinnas tienen orientación: unitaria, perpendicular, con la cara hacia arriba o hacia quien mira", () => {
    const L = fern({ height: 140, fronds: 9 }).grow(ctxPot()).skeleton.leaves;
    expect(L.count).toBeGreaterThan(100);
    for (let i = 0; i < L.count; i++) {
      const t = [L.tip[i * 3], L.tip[i * 3 + 1], L.tip[i * 3 + 2]], n = [L.normal[i * 3], L.normal[i * 3 + 1], L.normal[i * 3 + 2]];
      expect(Math.hypot(t[0], t[1], t[2])).toBeCloseTo(1, 4);
      expect(Math.abs(t[0] * n[0] + t[1] * n[1] + t[2] * n[2])).toBeLessThan(1e-4);
      // y hacia arriba (−y) o hacia quien mira (+z): nunca de espaldas
      expect(n[2] - n[1]).toBeGreaterThan(0);
    }
  });

  it("nada entra en el macetero ni en el suelo; con depth 0, en un plano como en 2D", () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const g = fern({ height: 140, fronds: 9, drape: true, curl: 2.2, shoots: 3, runners: 2 }).grow(ctxPot(seed));
      expect(census(g, [GROUND, pot]).inside).toBe(0);
    }
    const flat = fern({ height: 140, depth: 0 }).grow(ctxPot()).skeleton;
    for (let i = 0; i < flat.count; i++) expect(flat.z[i]).toBe(36);
    expect(Number.isNaN(flat.leaves.tip[0])).toBe(true);
  });
});

describe("con viento, detrás de la tarjeta que flota", () => {
  const sim = (sp: ReturnType<typeof vine>, anchor: Box, side: 0 | 2, scene: Box[], z: number, steps = 300) => {
    const { grown, model } = growIn(sp, { ...context(anchor, side, 0.5, scene, 4), z });
    placePins(grown, model, anchor);
    model.rebuild([], []);
    const leaves = new LeafModel(grown.skeleton.leaves, { ...sp.leaf }, rng(1));
    dressLeaves(leaves, sp.look(mocha), mocha, 9);
    leaves.pose(model, -Math.PI / 2, scene, []);
    const wind = new Wind(3, { strength: 0.9 });
    let nodes = 0, probes = 0, behind = 0;
    for (let k = 0; k < steps; k++) {
      wind.advance(DT);
      model.step(DT, (_i, x, y, o) => wind.at(x, y, o), scene, []);
      leaves.step(DT, k * DT, model, -Math.PI / 2, wind, null, scene, [], rng(k), null, null);
      if (k % 10) continue;
      for (let i = 0; i < model.n; i++) for (const s of scene) nodes = Math.max(nodes, penetration3(model.x[i], model.y[i], model.z[i], s, 0));
      const S = grown.skeleton.leaves;
      for (let i = 0; i < S.count; i++) {
        if (!leaves.attached[i]) continue;
        leaves.probes(i, model, (x, y, z) => { for (const s of scene) probes = Math.max(probes, penetration3(x, y, z, s, 0)); });
      }
    }
    for (let i = 0; i < model.n; i++) for (const s of scene) if ((s.back ?? 0) > 0 && model.x[i] > s.x && model.x[i] < s.x + s.w && model.y[i] > s.y && model.y[i] < s.y + s.h) behind++;
    return { nodes, probes, behind };
  };

  it("las guías del pothos se mecen en el hueco sin entrar en la tarjeta, ni sus hojas", () => {
    const shelf: Box = { x: 500, y: 100, w: 300, h: 8 };
    const card: Box = { x: 470, y: 200, w: 360, h: 90, back: 64 };
    const r = sim(vine({ leaf: "pothos", leafSize: 17, length: 0.7, strands: 0.9, drape: 0.7, strandLength: 300, depth: 0.12 }), shelf, 2, [GROUND, shelf, card], 30);
    expect(r.behind).toBeGreaterThan(20);
    expect(r.nodes).toBeLessThan(0.5);
    expect(r.probes).toBeLessThan(0.5);
  });

  it("la hiedra que trepa por detrás de una tarjeta no la atraviesa con sus hojas", () => {
    const floating: Box = { x: 150, y: 520, w: 320, h: 110, back: 36 };
    const r = sim(vine({ climb: 600, leafSize: 13 }), GROUND, 0, [GROUND, floating], 4, 200);
    expect(r.behind).toBeGreaterThan(10);
    expect(r.nodes).toBeLessThan(0.5);
    expect(r.probes).toBeLessThan(0.5);
  });
});

describe("una hoja acorralada detrás de una tarjeta que flota", () => {
  // una rama que entra por debajo de la tarjeta, por el hueco, con una hoja inclinada hacia quien
  // mira: girarla en la página no la saca de la cara de atrás; voltearla en z, sí
  const card: Box = { x: 300, y: 300, w: 200, h: 120, back: 30 };
  const species = (): Species => ({
    ...vine(),
    grow() {
      const b = new SkeletonBuilder(26);
      const root = b.node(400, 600, -1, 0, 1, 0, 26);
      const n1 = b.node(400, 500, root, 0, 1, 0, 26);
      const n2 = b.node(400, 400, n1, 0, 1, 0, 26);
      const n3 = b.node(400, 360, n2, 0, 1, 0, 26);
      const k = b.leaf(n3, 0, 14, 1, 0, 1);
      b.leafPose(k, [0, -0.6, 0.8], [0, -0.8, -0.6]);
      return { skeleton: b.build({ radius: "given" }), pins: [{ node: root, side: 0, t: 0.5, off: 0 }] };
    },
  });

  it("se voltea hacia la pared y no entra en la tarjeta, quieta y con viento", () => {
    const sp = species();
    const { grown, model } = growIn(sp, context(GROUND, 0, 0.3, [GROUND, card], 1));
    model.rebuild([], []);
    const leaves = new LeafModel(grown.skeleton.leaves, { ...sp.leaf }, rng(1));
    dressLeaves(leaves, sp.look(mocha), mocha, 9);
    const worst = () => { let p = 0; leaves.probes(0, model, (x, y, z) => { p = Math.max(p, penetration3(x, y, z, card, 0)); }); return p; };
    leaves.pose(model, -Math.PI / 2, [card], []);
    expect(leaves.tuck[0]).toBe(-1);
    expect(worst()).toBe(0);
    // sigue siendo una hoja: punta y normal unitarias y perpendiculares, la punta hacia la pared
    const t = leaves.tip, n = leaves.normal;
    expect(Math.hypot(t[0], t[1], t[2])).toBeCloseTo(1, 4);
    expect(Math.hypot(n[0], n[1], n[2])).toBeCloseTo(1, 4);
    expect(t[0] * n[0] + t[1] * n[1] + t[2] * n[2]).toBeCloseTo(0, 4);
    expect(t[2]).toBeLessThan(0);
    const wind = new Wind(3, { strength: 1 });
    let most = 0;
    for (let k = 0; k < 240; k++) {
      wind.advance(DT);
      model.step(DT, (_i, x, y, o) => wind.at(x, y, o), [card], []);
      leaves.step(DT, k * DT, model, -Math.PI / 2, wind, null, [card], [], rng(k), null, null);
      most = Math.max(most, worst());
    }
    expect(most).toBeLessThan(0.5);
  });
});
