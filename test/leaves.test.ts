/* ¿Las hojas chocan? Las colgadas se apoyan en el borde de un div sin entrar; las que
 * caen aterrizan encima, viajan con el div si se mueve, y vuelven a caer si desaparece. */

import { describe, expect, it } from "vitest";
import { penetration, penetration3 } from "../src/core/geom";
import { rng } from "../src/core/rng";
import { DEFAULT_FALL, DEFAULT_LEAF, FallingLeaves, LeafModel } from "../src/physics/leaves";
import { dressLeaves } from "../src/plant";
import { mocha } from "../src/render/palette";
import { Wind } from "../src/physics/wind";
import { tree } from "../src/species/tree";
import { bostonFern } from "../src/species/foliage";
import { GROUND, context, growIn, placePins, solid, tracked } from "./helpers";

const DT = 1 / 60;
const idle = { x: 0, y: 0, vx: 0, vy: 0, active: false };

describe("hojas que caen", () => {
  it("aterrizan encima de un div, viajan con él y caen si desaparece", () => {
    const fall = new FallingLeaves({ ...DEFAULT_FALL, sway: 0 });
    const wind = new Wind(1, { strength: 0 });
    const card = tracked({ x: 100, y: 300, w: 200, h: 80 });
    fall.spawn(200, 100, 0, 0, 0, 10, null, "#88aa88");
    for (let k = 0; k < 600 && !fall.isResting(0); k++) fall.step(DT, wind, [solid(card)], [], null, idle);
    expect(fall.isResting(0)).toBe(true);
    // apoyada justo encima: sin hundirse y sin flotar
    expect(fall.y[0]).toBeLessThan(card.y);
    expect(card.y - fall.y[0]).toBeLessThan(4);

    // el div se mueve: la hoja va con él
    card.x += 37; card.y -= 120;
    fall.step(DT, wind, [solid(card)], [], null, idle);
    expect(fall.isResting(0)).toBe(true);
    expect(fall.x[0]).toBeCloseTo(237, 3);
    expect(card.y - fall.y[0]).toBeLessThan(4);

    // el div desaparece: vuelve a caer
    card.alive = false;
    for (let k = 0; k < 30; k++) fall.step(DT, wind, [], [], null, idle);
    expect(fall.isResting(0)).toBe(false);
    expect(fall.y[0]).toBeGreaterThan(card.y);
  });

  it.each([1, 2, 3, 4, 5, 6, 7, 8])("nunca atraviesan un div, aunque caigan con viento sobre letras pegadas (semilla %i)", (seed) => {
    const fall = new FallingLeaves({ ...DEFAULT_FALL, max: 300 }, rng(seed));
    const wind = new Wind(seed, { strength: 0.8, gust: 1 });
    const letters = [0, 1, 2, 3, 4, 5].map((k) => tracked({ x: 200 + k * 31.3, y: 400 + (k % 2) * 6, w: 31.3, h: 40 - (k % 2) * 6 }));
    const solids = letters.map(solid);
    const r = rng(seed + 100);
    let worst = 0;
    for (let k = 0; k < 1500; k++) {
      if (k % 5 === 0) fall.spawn(150 + r() * 300, 200, 0, 0, r() * 6, 9, null, "#88aa88");
      wind.advance(DT);
      fall.step(DT, wind, solids, [], 600, idle);
      for (let i = 0; i < fall.count; i++) for (const s of solids) worst = Math.max(worst, penetration(fall.x[i], fall.y[i], s, 0));
    }
    expect(worst).toBe(0);
    let resting = 0;
    for (let i = 0; i < fall.count; i++) if (fall.isResting(i)) resting++;
    expect(resting).toBeGreaterThan(10);
  });
});

describe("hojas colgadas", () => {
  it.each(["elliptic", "maple", "monstera"] as const)("ninguna parte de una hoja (%s) entra en un div que se le pone encima", (leaf) => {
    const sp = tree({ height: 260, leaf, leafSize: leaf === "monstera" ? 30 : 10 });
    const { grown, model } = growIn(sp, context(GROUND, 0, 0.3, [GROUND]));
    placePins(grown, model, GROUND);
    model.rebuild([], []);
    const leaves = new LeafModel(grown.skeleton.leaves, { ...DEFAULT_LEAF }, rng(1));
    dressLeaves(leaves, sp.look(mocha), mocha, 9);
    const wind = new Wind(3, { strength: 0.6 });
    // una tarjeta que baja sobre la copa
    const card = { x: 300, y: 380, w: 220, h: 60 };
    let worst = 0;
    for (let k = 0; k < 600; k++) {
      card.y = 380 + Math.min(k, 200) * 0.6;
      wind.advance(DT);
      model.step(DT, (_i, x, y, o) => wind.at(x, y, o), [card], []);
      leaves.step(DT, k * DT, model, -Math.PI / 2, wind, null, [card], [], rng(k), null);
      const S = grown.skeleton.leaves;
      for (let i = 0; i < S.count; i++) {
        const n = S.node[i];
        if (penetration(model.x[n], model.y[n], card, 0) > 0) continue; // la rama misma fue empujada: lo mide otra prueba
        // las sondas, en 3D: punta, medio, lo más ancho de cada lado y el contorno
        leaves.probes(i, model, (x, y, z) => { worst = Math.max(worst, penetration3(x, y, z, card, 0)); });
      }
    }
    expect(worst).toBe(0);
  });
});

describe("hojas que tocan el suelo", () => {
  // el resorte las llevaba de vuelta a su reposo, dentro del suelo; la colisión las sacaba de un
  // salto de hasta 0,12 rad y les daba vuelta la velocidad: tiritaban ~12 veces por segundo
  // (informes/2026-10-11-arboles/). Ahora se apoyan: el choque no rebota y la hoja se asienta
  it.each([0, 0.4])("se apoyan quietas, sin tiritar (viento %s)", (strength) => {
    const sp = bostonFern();
    const { grown, model } = growIn(sp, context(GROUND, 0, 0.5, [GROUND], 5));
    placePins(grown, model, GROUND);
    model.rebuild([], []);
    const leaves = new LeafModel(grown.skeleton.leaves, { ...DEFAULT_LEAF, ...sp.leaf }, rng(1));
    dressLeaves(leaves, sp.look(mocha), mocha, 9);
    const wind = new Wind(3, { strength });
    const n = grown.skeleton.leaves.count;
    const prev = new Float32Array(n), dprev = new Float32Array(n), touch = new Uint8Array(n);
    let flips = 0, sum = 0, m = 0;
    for (let k = 0; k < 360; k++) {
      wind.advance(DT);
      model.step(DT, (_i, x, y, o) => wind.at(x, y, o), [GROUND], []);
      leaves.step(DT, k * DT, model, -Math.PI / 2, wind, null, [GROUND], [], rng(k), null);
      for (let i = 0; i < n; i++) {
        const d = leaves.phi[i] - prev[i];
        if (k > 60) {
          if (leaves.contact[i]) touch[i] = 1;
          if (touch[i]) { sum += Math.abs(d); m++; if (d * dprev[i] < 0 && Math.abs(d) > 0.02) flips++; }
        }
        dprev[i] = d; prev[i] = leaves.phi[i];
      }
    }
    let t = 0; for (let i = 0; i < n; i++) t += touch[i];
    expect(t).toBeGreaterThan(50);
    expect(flips / t / 5).toBeLessThan(0.2);
    expect(sum / m).toBeLessThan(0.005);
  });
});

