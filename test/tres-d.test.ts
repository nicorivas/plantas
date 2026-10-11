/* El modelo 3D: prismas y tarjetas que flotan, cuaterniones, el doblado con dos grados de
 * libertad, el árbol en volumen, las hojas orientadas y las hojas que caen en 3D. */

import { describe, expect, it } from "vitest";
import { type Box, exit3, insideAny3, penetration, penetration3, pushOut3, PUSHED3, segmentHitsAny3 } from "../src/core/geom";
import { perpFrame, quatFromRotVec, quatMul, quatRotate } from "../src/core/quat";
import { rng } from "../src/core/rng";
import { BendModel } from "../src/physics/bend";
import { DEFAULT_FALL, FallingLeaves } from "../src/physics/leaves";
import { Wind } from "../src/physics/wind";
import { SkeletonBuilder, crownShell } from "../src/skeleton";
import { grass } from "../src/species/meadow";
import { LEAF_ANGLES, aimLeaf, branchDir, leafLean } from "../src/species/phyllotaxis";
import { bush, tree } from "../src/species/tree";
import { birch, beech, oak } from "../src/species/trees";
import { BOUNDS, GROUND, context, growIn, placePins, solid, tracked } from "./helpers";

const DT = 1 / 60;
const idle = { x: 0, y: 0, vx: 0, vy: 0, active: false };

describe("prismas hacia quien mira", () => {
  const card: Box = { x: 100, y: 100, w: 200, h: 80 };
  const floating: Box = { ...card, back: 60 };

  it("un sólido pegado a la pared es lo de 2D, a cualquier z", () => {
    for (const z of [0, 5, 80, 400]) expect(penetration3(150, 120, z, card, 0)).toBe(penetration(150, 120, card, 0));
    expect(penetration3(50, 120, 30, card, 0)).toBe(0);
  });

  it("una tarjeta que flota deja libre el hueco de atrás y ocupa todo lo de adelante", () => {
    expect(penetration3(150, 120, 20, floating, 0)).toBe(0);
    expect(penetration3(150, 120, 59, floating, 0)).toBe(0);
    expect(penetration3(150, 120, 65, floating, 0)).toBeCloseTo(5, 5);
    expect(penetration3(150, 120, 500, floating, 0)).toBeCloseTo(20, 5); // sale antes por arriba
    expect(insideAny3(150, 120, 20, [floating], 2)).toBe(false);
    expect(insideAny3(150, 120, 70, [floating], 2)).toBe(true);
  });

  it("la salida más corta puede ser hacia atrás, sin pasar de la pared", () => {
    const e = exit3(150, 140, 64, [floating], 1);
    expect(e.axis).toBe(2);
    expect(e.z).toBeLessThan(59);
    expect(penetration3(e.x, e.y, e.z, floating, 1)).toBe(0);
    // con el hueco más chico que el radio no hay salida hacia atrás
    const thin: Box = { ...card, back: 2 };
    expect(exit3(150, 140, 5, [thin], 3).axis).not.toBe(2);
    // y la pared: lo de atrás de z = 0 vuelve
    expect(pushOut3(400, 400, -5, 1, [], [])).toBe(true);
    expect(PUSHED3.z).toBe(0);
  });

  it("un tramo pasa por detrás de la tarjeta que flota, y no a través de la que está pegada", () => {
    expect(segmentHitsAny3(50, 140, 30, 350, 140, 30, [floating], 2)).toBe(false);
    expect(segmentHitsAny3(50, 140, 90, 350, 140, 90, [floating], 2)).toBe(true);
    expect(segmentHitsAny3(50, 140, 30, 350, 140, 30, [card], 2)).toBe(true);
    // en diagonal: entra en el prisma al acercarse a quien mira
    expect(segmentHitsAny3(150, 140, 10, 160, 140, 120, [floating], 0)).toBe(true);
  });
});

describe("rotaciones", () => {
  it("un vector de rotación gira lo que dice, y componer es aplicar en orden", () => {
    const q = new Float32Array(4), q2 = new Float32Array(4), out = new Float32Array(3);
    quatFromRotVec(0, 0, Math.PI / 2, q);
    quatRotate(q, 0, 1, 0, 0, out);
    expect(out[0]).toBeCloseTo(0, 6); expect(out[1]).toBeCloseTo(1, 6);
    quatFromRotVec(Math.PI / 2, 0, 0, q2);
    const c = new Float32Array(4);
    quatMul(q2, 0, q, 0, c, 0); // primero q, después q2
    quatRotate(c, 0, 1, 0, 0, out);
    expect(out[2]).toBeCloseTo(1, 6);
  });

  it("los ejes del doblado: para un tramo en el plano de la página, el primero es z", () => {
    const [u, v] = perpFrame([0.6, -0.8, 0]);
    expect(u[2]).toBeCloseTo(1, 6);
    expect(Math.hypot(...v)).toBeCloseTo(1, 6);
    const [u2] = perpFrame([0, 0, 1]);
    expect(Math.hypot(...u2)).toBeCloseTo(1, 6);
  });
});

/** Una vara vertical de `n` tramos, en el plano z = z0. */
function rod(n = 20, z0 = 30) {
  const b = new SkeletonBuilder(z0);
  let p = b.node(500, 600, -1, 0, 4);
  for (let k = 1; k <= n; k++) p = b.node(500, 600 - k * 10, p, k / n, 4 - (3 * k) / n);
  const sk = b.build({ radius: "given" });
  const pinned = new Uint8Array(sk.count); pinned[0] = 1;
  return { sk, pinned, tip: sk.count - 1 };
}

/** Lo mismo, con un quiebre fuera del plano para que el modelo trabaje en 3D. */
function rod3(n = 20) {
  const b = new SkeletonBuilder(30);
  let p = b.node(500, 600, -1, 0, 4);
  for (let k = 1; k <= n; k++) p = b.node(500 + (k === 1 ? 0.5 : 0), 600 - k * 10, p, k / n, 4 - (3 * k) / n, 0, 30 + (k === 1 ? 0.5 : 0));
  const sk = b.build({ radius: "given" });
  const pinned = new Uint8Array(sk.count); pinned[0] = 1;
  return { sk, pinned, tip: sk.count - 1 };
}

describe("el doblado en 3D", () => {
  const P = { bend: 0.5, sway: 6, swayTrunk: 2, damping: 0.6, stiffness: 2 };

  it("una planta en un plano se queda en su plano (las especies levantadas)", () => {
    const { sk, pinned } = rod();
    const m = new BendModel(sk, pinned, { ...P });
    expect(m.planar).toBe(true);
    for (let k = 0; k < 300; k++) m.step(DT, (_i, _x, _y, o) => { o[0] = 1; o[1] = 0; o[2] = 1; }, [], []);
    for (let i = 0; i < m.n; i++) expect(m.z[i]).toBe(30);
  });

  it("con viento en z, la punta gira `bend` radianes hacia quien mira, y el largo no cambia", () => {
    const { sk, pinned, tip } = rod3();
    const m = new BendModel(sk, pinned, { ...P });
    expect(m.planar).toBe(false);
    for (let k = 0; k < 900; k++) m.step(DT, (_i, _x, _y, o) => { o[0] = 0; o[1] = 0; o[2] = 1; }, [], []);
    const p = m.parent[tip];
    const ang = Math.atan2(m.z[tip] - m.z[p], -(m.y[tip] - m.y[p]));
    expect(ang).toBeGreaterThan(P.bend * 0.8);
    expect(ang).toBeLessThan(P.bend * 1.05);
    expect(Math.abs(m.x[tip] - 500)).toBeLessThan(2);
    for (let i = 1; i < m.n; i++) {
      const q = m.parent[i];
      const rest = Math.hypot(sk.x[i] - sk.x[q], sk.y[i] - sk.y[q], sk.z[i] - sk.z[q]);
      expect(Math.hypot(m.x[i] - m.x[q], m.y[i] - m.y[q], m.z[i] - m.z[q])).toBeCloseTo(rest, 3);
    }
  });

  it("con viento en x se dobla igual que en 2D, y vuelve al reposo", () => {
    const { sk, pinned, tip } = rod3();
    const m = new BendModel(sk, pinned, { ...P });
    for (let k = 0; k < 900; k++) m.step(DT, (_i, _x, _y, o) => { o[0] = 1; o[1] = 0; }, [], []);
    expect(m.turn[tip]).toBeGreaterThan(P.bend * 0.8);
    for (let k = 0; k < 900; k++) m.step(DT, null, [], []);
    expect(m.deviation(sk.x, sk.y, sk.z)).toBeLessThan(0.05);
  });

  it("un bombardeo en las tres direcciones no deja valores raros ni mete nada detrás de la pared", () => {
    const { grown, model } = growIn(tree({ height: 300 }), context(GROUND, 0, 0.5, [GROUND], 3));
    placePins(grown, model, GROUND);
    const r = rng(9);
    for (let k = 0; k < 1200; k++) model.step(DT, (_i, _x, _y, o) => { o[0] = (r() - 0.5) * 10; o[1] = (r() - 0.5) * 10; o[2] = (r() - 0.5) * 10; }, [GROUND], []);
    for (let i = 0; i < model.n; i++) {
      expect(Number.isFinite(model.x[i] + model.y[i] + model.z[i])).toBe(true);
      expect(model.z[i]).toBeGreaterThanOrEqual(-1e-3);
    }
    for (let i = 0; i < model.q.length; i += 4) expect(Math.hypot(model.q[i], model.q[i + 1], model.q[i + 2], model.q[i + 3])).toBeCloseTo(1, 3);
  });

  it("una tarjeta que flota y baja sobre la copa: ningún nodo queda en su prisma", () => {
    const { grown, model } = growIn(tree({ height: 300 }), context(GROUND, 0, 0.5, [GROUND], 5));
    placePins(grown, model, GROUND);
    const card: Box = { x: 520, y: 300, w: 300, h: 60, back: 50 };
    let worst = 0;
    for (let k = 0; k < 500; k++) {
      card.y = 300 + Math.min(k, 300) * 0.8;
      model.step(DT, (_i, _x, _y, o) => { o[0] = 0.6; o[2] = 0.4; }, [GROUND, card], []);
      for (let i = 3; i < model.n; i++) worst = Math.max(worst, penetration3(model.x[i], model.y[i], model.z[i], card, 0));
    }
    expect(worst).toBe(0);
  });
});

describe("el árbol en volumen", () => {
  it("tiene profundidad, delante de la pared, con el pie bajo la copa y ramas hacia todos lados", () => {
    for (const sp of [tree(), oak(), birch()]) {
      const { grown } = growIn(sp, context(GROUND, 0, 0.5, [GROUND], 7));
      const sk = grown.skeleton;
      let z0 = Infinity, z1 = -Infinity;
      for (let i = 0; i < sk.count; i++) { z0 = Math.min(z0, sk.z[i]); z1 = Math.max(z1, sk.z[i]); }
      expect(z0).toBeGreaterThanOrEqual(0);
      expect(z1 - z0).toBeGreaterThan(1.2 * sk.crown!.rz);
      // el pie bajo el centro de la copa: con el pie junto a la pared y la copa adelante, la copa
      // era un abanico que crecía solo hacia quien mira (informes/2026-10-11-arboles/)
      expect(Math.abs(sk.crown!.z - sk.z[0])).toBeLessThan(0.1 * sk.crown!.rz);
      // las ramas avanzan hacia la pared casi tanto como hacia quien mira, y la copa tiene fondo
      let fwd = 0, back = 0, sx = 0, sz = 0, m = 0;
      let T0 = 1; while (T0 < sk.count && sk.parent[T0] === T0 - 1) T0++;
      for (let i = T0; i < sk.count; i++) {
        const dz = sk.z[i] - sk.z[sk.parent[i]];
        if (dz > 0) fwd += dz; else back -= dz;
        sx += (sk.x[i] - sk.crown!.x) ** 2; sz += (sk.z[i] - sk.crown!.z) ** 2; m++;
      }
      expect(back / fwd).toBeGreaterThan(0.6);
      expect(Math.sqrt(sz / m) / Math.sqrt(sx / m)).toBeGreaterThan(0.75);
      // de frente, las ramas no son todas del mismo largo: unas vienen hacia quien mira. Las
      // ramitas que cuelgan (el abedul) caen a plomo y se ven enteras: no cuentan
      const proj: number[] = [];
      for (let i = 1; i < sk.count; i++) {
        const p = sk.parent[i], L = Math.hypot(sk.x[i] - sk.x[p], sk.y[i] - sk.y[p], sk.z[i] - sk.z[p]);
        if (L > 1 && (sk.y[i] - sk.y[p]) / L < 0.8) proj.push(Math.hypot(sk.x[i] - sk.x[p], sk.y[i] - sk.y[p]) / L);
      }
      proj.sort((a, b) => a - b);
      expect(proj[Math.floor(proj.length * 0.2)]).toBeLessThan(0.85);
    }
  });

  it("las hojas tienen orientación: unitaria, perpendicular, y mirando a la luz de arriba y de adelante", () => {
    const { grown } = growIn(oak(), context(GROUND, 0, 0.5, [GROUND], 7));
    const L = grown.skeleton.leaves;
    let toward = 0;
    for (let i = 0; i < L.count; i++) {
      const t = [L.tip[i * 3], L.tip[i * 3 + 1], L.tip[i * 3 + 2]], n = [L.normal[i * 3], L.normal[i * 3 + 1], L.normal[i * 3 + 2]];
      expect(Math.hypot(t[0], t[1], t[2])).toBeCloseTo(1, 4);
      expect(Math.hypot(n[0], n[1], n[2])).toBeCloseTo(1, 4);
      expect(Math.abs(t[0] * n[0] + t[1] * n[1] + t[2] * n[2])).toBeLessThan(1e-4);
      // hacia (0, −1, 1)/√2: arriba en la página y hacia quien mira
      toward += (-n[1] + n[2]) / Math.SQRT2;
    }
    expect(toward / L.count).toBeGreaterThan(0.45);
  });

  it("la inclinación de las hojas sigue a la especie: el abedul, más empinadas que el haya", () => {
    const lean = (sp: ReturnType<typeof tree>) => {
      const { grown } = growIn(sp, context(GROUND, 0, 0.5, [GROUND], 7));
      const L = grown.skeleton.leaves;
      let s = 0;
      // θL se cuenta desde la luz de la página, (0, −1, 1)/√2: cuánto se aparta la normal de ella
      for (let i = 0; i < L.count; i++) s += Math.acos(Math.min(1, (-L.normal[i * 3 + 1] + L.normal[i * 3 + 2]) / Math.SQRT2));
      return s / L.count;
    };
    expect(lean(birch())).toBeGreaterThan(lean(beech()) + 0.1);
  });

  it("un árbol bajo una tarjeta que flota crece también por el hueco de atrás", () => {
    const card: Box = { x: 580, y: 520, w: 260, h: 90, back: 110 };
    const { grown } = growIn(tree({ height: 400 }), context(GROUND, 0, 0.5, [GROUND, card], 4));
    const sk = grown.skeleton;
    let behind = 0;
    for (let i = 0; i < sk.count; i++) {
      expect(penetration3(sk.x[i], sk.y[i], sk.z[i], card, 0)).toBe(0);
      if (sk.x[i] > card.x && sk.x[i] < card.x + card.w && sk.y[i] > card.y && sk.y[i] < card.y + card.h) behind++;
    }
    expect(behind).toBeGreaterThan(5);
  });

  it("la copa queda expuesta para el renderizador: centro, radios y la normal de la cáscara", () => {
    const { grown } = growIn(oak(), context(GROUND, 0, 0.5, [GROUND], 7));
    const c = grown.skeleton.crown!, n = [0, 0, 0];
    expect(crownShell(c, c.x, c.y, c.z)).toBeCloseTo(0, 6);
    expect(crownShell(c, c.x, c.y, c.z + c.rz, n)).toBeCloseTo(1, 6);
    expect(n[2]).toBeCloseTo(1, 6);
    // la mayoría de las hojas, cerca de la cáscara
    const L = grown.skeleton.leaves, sk = grown.skeleton;
    let outer = 0;
    for (let i = 0; i < L.count; i++) { const k = L.node[i]; if (crownShell(c, sk.x[k], sk.y[k], sk.z[k]) > 0.5) outer++; }
    expect(outer / L.count).toBeGreaterThan(0.6);
  });

  it("el arbusto también es un volumen", () => {
    const { grown } = growIn(bush(), context(GROUND, 0, 0.5, [GROUND], 7));
    const sk = grown.skeleton;
    let z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < sk.count; i++) { z0 = Math.min(z0, sk.z[i]); z1 = Math.max(z1, sk.z[i]); }
    expect(z1 - z0).toBeGreaterThan(30);
  });

  it("lo que no piensa en 3D crece en el plano de su base", () => {
    const ctx = { ...context(GROUND, 0, 0.5, [GROUND], 7), z: 23 };
    // el pasto ya piensa en 3D (b3-guias); con `depth: 0` vuelve a crecer en un plano
    const sk = grass({ depth: 0 }).grow(ctx).skeleton;
    for (let i = 0; i < sk.count; i++) expect(sk.z[i]).toBe(23);
  });
});

describe("filotaxis y hojas", () => {
  it("la beta de De Wit da la media de la especie", () => {
    const r = rng(3);
    for (const ang of [LEAF_ANGLES.beech, LEAF_ANGLES.birch, LEAF_ANGLES.plane]) {
      let s = 0;
      for (let k = 0; k < 4000; k++) s += leafLean(r, ang);
      const mean = (s / 4000) * (180 / Math.PI), want = (90 * ang[1]) / (ang[0] + ang[1]);
      expect(Math.abs(mean - want)).toBeLessThan(2);
    }
  });

  it("una hoja sale del eje con el ángulo pedido y mira hacia la luz", () => {
    const h: [number, number, number] = [0, -1, 0];
    const p = branchDir(h, 0.8, 1.1);
    expect(Math.acos(-p[1])).toBeCloseTo(0.8, 5);
    const [t, n] = aimLeaf(rng(1), h, p, { up: [0, -1, 0], front: 1, angles: [50, 0.01], bend: 1 });
    // con θL ≈ 0 y bend 1, la normal va casi a (0, −1, 1)/√2
    expect((-n[1] + n[2]) / Math.SQRT2).toBeGreaterThan(0.95);
    expect(Math.abs(t[0] * n[0] + t[1] * n[1] + t[2] * n[2])).toBeLessThan(1e-6);
  });
});

describe("hojas que caen en 3D", () => {
  it("pasan por detrás de una tarjeta que flota y se apoyan en una de adelante", () => {
    const card = tracked({ x: 100, y: 300, w: 200, h: 80 });
    card.back = 80;
    const fall = new FallingLeaves({ ...DEFAULT_FALL, sway: 0 }, rng(2));
    const wind = new Wind(1, { strength: 0 });
    const S = [{ ...solid(card), back: 80 }];
    fall.spawn(200, 100, 0, 0, 0, 10, null, "#88aa88", 1, 0, 30); // detrás
    fall.spawn(220, 100, 0, 0, 0, 10, null, "#88aa88", 1, 0, 140); // delante
    let maxPen = 0;
    for (let k = 0; k < 600; k++) {
      fall.step(DT, wind, S, [], null, idle);
      for (let i = 0; i < fall.count; i++) maxPen = Math.max(maxPen, penetration3(fall.x[i], fall.y[i], fall.z[i], S[0], 0));
    }
    expect(maxPen).toBe(0);
    const behind = fall.z[0] < fall.z[1] ? 0 : 1, front = 1 - behind;
    expect(fall.isResting(front)).toBe(true);
    expect(fall.y[behind]).toBeGreaterThan(card.y + card.h);
  });

  it("giran en 3D: la normal cambia de dirección mientras bajan, y sigue unitaria", () => {
    // tumble 2: todas dan tumbos
    const fall = new FallingLeaves({ ...DEFAULT_FALL, tumble: 2 }, rng(5));
    const wind = new Wind(1, { strength: 0.3 });
    fall.spawn(500, 0, 0, 0, 0, 14, null, "#88aa88");
    const seen = new Set<number>();
    for (let k = 0; k < 240; k++) {
      fall.step(DT, wind, [], [], null, idle);
      const n = [fall.normal[0], fall.normal[1], fall.normal[2]];
      expect(Math.hypot(n[0], n[1], n[2])).toBeCloseTo(1, 4);
      seen.add(Math.sign(n[1]));
      expect(fall.z[0]).toBeGreaterThan(0);
    }
    expect(seen.size).toBe(2); // dio vueltas: el haz miró arriba y abajo
    expect(fall.y[0]).toBeGreaterThan(100);
  });

  it("no se van de la página hacia quien mira", () => {
    const fall = new FallingLeaves({ ...DEFAULT_FALL, max: 60 }, rng(8));
    const wind = new Wind(3, { strength: 1.2, gust: 1 });
    const r = rng(4);
    for (let k = 0; k < 60; k++) fall.spawn(r() * BOUNDS.w, r() * 200, 0, 0, 0, 12, null, "#88aa88", 1, 0, 10 + r() * 200);
    for (let k = 0; k < 900; k++) { wind.advance(DT); fall.step(DT, wind, [], [], 880, idle); }
    for (let i = 0; i < fall.count; i++) expect(fall.z[i]).toBeLessThan(400);
  });
});
