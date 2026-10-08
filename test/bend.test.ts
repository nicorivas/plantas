/* ¿Se mueve como una planta? Golpe, viento sostenido, bombardeo y una caja que la
 * atraviesa. El prototipo de shaders fallaba las dos primeras: un golpe la desplazaba
 * 2.287 px y no volvía. */

import { describe, expect, it } from "vitest";
import { penetration } from "../src/core/geom";
import { rng } from "../src/core/rng";
import { BendModel } from "../src/physics/bend";
import { SkeletonBuilder } from "../src/skeleton";
import { conifer, fern } from "../src/species/conifer";
import { grass } from "../src/species/meadow";
import { bush, tree } from "../src/species/tree";
import type { Species } from "../src/species/types";
import { CARDS, GROUND, context, depthFromPin, growIn, placePins, SCENE } from "./helpers";

const DT = 1 / 60;

function impulseResponse(sp: Species, seed = 7) {
  const { grown, model } = growIn(sp, context(GROUND, 0, 0.25, SCENE, seed));
  placePins(grown, model, GROUND);
  model.rebuild([], []);
  const rx = Float32Array.from(model.x), ry = Float32Array.from(model.y);
  // un soplido fuerte de 0,2 s
  for (let k = 0; k < 12; k++) model.step(DT, (_i, _x, _y, o) => { o[0] = 3; o[1] = 0; }, [], []);
  let peak = 0, settle = -1;
  const tips: number[] = [];
  for (let i = 0; i < model.n; i++) if (!grown.skeleton.parent.includes(i)) tips.push(i);
  let top = tips[0];
  for (const t of tips) if (model.y[t] < model.y[top]) top = t;
  let sign = Math.sign(model.x[top] - rx[top]), crossings = 0;
  for (let k = 0; k < 600; k++) {
    model.step(DT, null, [], []);
    const d = model.deviation(rx, ry);
    if (!Number.isFinite(d)) return { peak: Infinity, settle: Infinity, residual: Infinity, crossings };
    peak = Math.max(peak, d);
    const s = Math.sign(model.x[top] - rx[top]);
    if (s !== 0 && s !== sign) { crossings++; sign = s; }
    if (settle < 0 && d < peak * 0.05) settle = (k + 1) * DT;
  }
  return { peak, settle: settle < 0 ? 10 : settle, residual: model.deviation(rx, ry), crossings };
}

describe("doblado", () => {
  it("un golpe se nota y la planta vuelve a su forma en un tiempo humano", () => {
    const rows: Record<string, unknown>[] = [];
    for (const sp of [tree(), tree({ crown: "weeping" }), conifer(), bush(), fern()]) {
      const r = impulseResponse(sp);
      rows.push({ especie: sp.kind, pico_px: +r.peak.toFixed(1), reposo_s: +r.settle.toFixed(2), cruces: r.crossings, residuo_px: +r.residual.toFixed(3) });
      expect(r.peak, sp.kind).toBeGreaterThan(3);
      expect(r.peak, sp.kind).toBeLessThan(200);
      expect(r.settle, sp.kind).toBeGreaterThan(0.3);
      expect(r.settle, sp.kind).toBeLessThan(4);
      expect(r.residual, sp.kind).toBeLessThan(0.5);
    }
    console.table(rows);
  });

  it("con viento unitario sostenido la punta gira cerca de `bend` radianes", () => {
    // una vara recta de 20 tramos, del grosor que se afina hacia la punta
    const b = new SkeletonBuilder();
    let p = b.node(0, 0, -1, 0, 3);
    for (let k = 1; k <= 20; k++) p = b.node(0, -k * 10, p, k / 20, 3 * (1 - k / 21) + 0.3);
    const sk = b.build({ radius: "given" });
    const pinned = new Uint8Array(sk.count); pinned[0] = 1;
    const bend = 0.4;
    const m = new BendModel(sk, pinned, { bend, sway: 6, swayTrunk: 2, damping: 0.6, stiffness: 2 });
    for (let k = 0; k < 900; k++) m.step(DT, (_i, _x, _y, o) => { o[0] = 1; o[1] = 0; }, [], []);
    const tip = sk.count - 1;
    // la vara se inclina a favor del viento, y como al doblarse el viento le pega de
    // costado cada vez menos, gira algo menos que `bend`
    expect(m.turn[tip]).toBeGreaterThan(bend * 0.85);
    expect(m.turn[tip]).toBeLessThanOrEqual(bend * 1.0001);
    expect(m.x[tip]).toBeGreaterThan(0);
  });

  it("un bombardeo al azar no la despega ni produce valores no finitos", () => {
    const sp = tree();
    const { grown, model } = growIn(sp, context(GROUND, 0, 0.25));
    placePins(grown, model, GROUND);
    model.rebuild([], []);
    const rx = Float32Array.from(model.x), ry = Float32Array.from(model.y);
    const r = rng(3);
    let worst = 0;
    for (let k = 0; k < 2400; k++) {
      model.step(DT, (_i, _x, _y, o) => { o[0] = (r() - 0.5) * 12; o[1] = (r() - 0.5) * 12; }, [], []);
      worst = Math.max(worst, model.deviation(rx, ry));
    }
    expect(Number.isFinite(worst)).toBe(true);
    expect(worst).toBeLessThan(260);
    expect(model.x[0]).toBe(rx[0]);
    expect(model.y[0]).toBe(ry[0]);
  });

  it("no entra en un div ni con viento fuerte ni con una caja que se le cruza", () => {
    for (const sp of [tree(), grass({ height: 60 }), conifer()]) {
      const { grown, model } = growIn(sp, context(GROUND, 0, 0.25));
      placePins(grown, model, GROUND);
      const depth = depthFromPin(model);
      const boxes = CARDS.map((c) => ({ ...c }));
      // una caja que barre de lado a lado justo por encima del suelo
      const mover = { x: 0, y: 700, w: 140, h: 40 };
      boxes.push(mover);
      let worst = 0;
      for (let k = 0; k < 1800; k++) {
        mover.x = 300 + Math.sin(k * 0.01) * 300;
        const gust = Math.sin(k * 0.03) * 2.5 + Math.sin(k * 0.11);
        model.step(DT, (_i, _x, _y, o) => { o[0] = gust; o[1] = 0; }, boxes, []);
        for (let i = 0; i < model.n; i++) {
          if (depth[i] <= 2) continue;
          for (const b of boxes) worst = Math.max(worst, penetration(model.x[i], model.y[i], b, 0));
        }
      }
      expect(worst, sp.kind).toBe(0);
    }
  });
});
