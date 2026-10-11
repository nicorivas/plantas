/* Cactus: que el cuerpo (no solo el eje) quede fuera de los divs, que los brazos no nazcan
 * donde no caben, que nazcan de la tierra del macetero y que sean casi rígidos. */

import { describe, expect, it } from "vitest";
import { penetration, segmentHitsBox } from "../src/core/geom";
import type { DomWorld, Solid } from "../src/dom";
import { Plant } from "../src/plant";
import { POT_SHAPES } from "../src/pot";
import { latte, mocha } from "../src/render/palette";
import { barrel, cactus, copiapoa, mammillaria, oldMan, opuntia, quisco, saguaro, schlumbergera, trigona } from "../src/species/cactus";
import { tree } from "../src/species/tree";
import type { Species } from "../src/species/types";
import { BOUNDS, CARDS, GROUND, SCENE, context, depthFromPin, growIn, placePins, tracked } from "./helpers";

const DT = 1 / 60;

const ALL: [string, () => Species][] = [
  ["saguaro", () => saguaro()],
  ["quisco", () => quisco()],
  ["oldMan", () => oldMan()],
  ["barrel", () => barrel({ flowers: 5 })],
  ["mammillaria", () => mammillaria()],
  ["copiapoa", () => copiapoa({ heads: 4 })],
  ["opuntia", () => opuntia({ segments: 12, fruits: 4, flowers: 2 })],
  ["trigona", () => trigona()],
  ["schlumbergera", () => schlumbergera()],
  ["globo liso", () => cactus({ form: "globe", ribs: 0 })],
];

/** Un mundo de mentira: la planta solo necesita cajas, no un DOM. */
function world(solids: Solid[]): DomWorld {
  return { solids, docW: 1400, docH: 1200, layoutVersion: 0 } as unknown as DomWorld;
}

describe("cactus", () => {
  it.each(ALL)("%s: esqueleto válido, un cuerpo en cada nodo, y misma semilla misma planta", (_n, make) => {
    const sk = growIn(make(), context(GROUND, 0, 0.3, SCENE, 11)).grown.skeleton;
    const body = sk.body!;
    expect(body).toBeTruthy();
    expect(body.parts.length).toBeGreaterThan(0);
    expect(body.w.length).toBe(sk.count);
    for (let i = 0; i < sk.count; i++) {
      expect(sk.parent[i]).toBeLessThan(i);
      expect(sk.birth[i]).toBeGreaterThanOrEqual(0);
      expect(sk.birth[i]).toBeLessThanOrEqual(1);
      expect(Number.isFinite(body.w[i]) && body.w[i] >= 0).toBe(true);
    }
    // cada parte es una cadena: cada nodo es hijo del anterior
    for (const p of body.parts) {
      expect(p.nodes.length).toBeGreaterThan(1);
      for (let k = 1; k < p.nodes.length; k++) expect(sk.parent[p.nodes[k]]).toBe(p.nodes[k - 1]);
    }
    const again = growIn(make(), context(GROUND, 0, 0.3, SCENE, 11)).grown.skeleton;
    const other = growIn(make(), context(GROUND, 0, 0.3, SCENE, 12)).grown.skeleton;
    expect(Array.from(again.x)).toEqual(Array.from(sk.x));
    expect(Array.from(other.x)).not.toEqual(Array.from(sk.x));
  });

  it.each(ALL)("%s: ni el eje ni el cuerpo entran en una tarjeta", (_n, make) => {
    for (const at of [0.12, 0.3, 0.45, 0.6, 0.75, 0.9]) {
      const sk = growIn(make(), context(GROUND, 0, at, SCENE, 5)).grown.skeleton;
      const { w, clear, parts } = sk.body!;
      for (let i = 0; i < sk.count; i++) {
        if (sk.parent[i] < 0) continue;
        for (const c of CARDS) expect(penetration(sk.x[i], sk.y[i], c, clear[i] * 0.9)).toBe(0);
      }
      for (const p of parts)
        for (let k = 1; k < p.nodes.length; k++) {
          const a = p.nodes[k - 1], b = p.nodes[k];
          // los cuerpos redondos, por su medio ancho; las paletas, por su eje
          const pad = p.kind === "ribbed" ? Math.min(w[a], w[b]) * 0.9 : 0;
          for (const c of CARDS) expect(segmentHitsBox(sk.x[a], sk.y[a], sk.x[b], sk.y[b], c, pad)).toBe(false);
        }
    }
  });

  it("una nota al lado del saguaro: el brazo de ese lado no entra (y sin ella, crece ahí)", () => {
    const ground = { x: 0, y: 1000, w: 1200, h: 30 };
    const note = { x: 640, y: 780, w: 300, h: 60 };
    const make = () => saguaro({ height: 320, width: 44, arms: 4 });
    const inNote = (sk: ReturnType<typeof growIn>["grown"]["skeleton"]) => {
      let n = 0;
      for (let i = 0; i < sk.count; i++) if (penetration(sk.x[i], sk.y[i], note, sk.body!.clear[i]) > 0) n++;
      return n;
    };
    let freeHits = 0;
    for (const seed of [3, 4, 5, 6, 7, 8]) {
      const free = growIn(make(), context(ground, 0, 0.5, [ground], seed)).grown.skeleton;
      freeHits += inNote(free);
      const blocked = growIn(make(), context(ground, 0, 0.5, [ground, note], seed)).grown.skeleton;
      expect(inNote(blocked)).toBe(0);
      // el tallo sigue entero: la nota está al costado, no encima
      const top = Math.min(...Array.from(blocked.y));
      expect(top).toBeLessThan(ground.y - 300);
    }
    expect(freeHits).toBeGreaterThan(0); // sin la nota, algún brazo ocupaba ese lugar
  });

  it("los brazos del saguaro salen de lado, hacen el codo y suben (o cuelgan, si los dañó la helada)", () => {
    const ground = { x: 0, y: 1000, w: 1200, h: 30 };
    let frost = 0, up = 0;
    for (const seed of [9, 10, 11, 12, 13, 14, 15, 16]) {
      const sk = growIn(saguaro({ height: 320, width: 44, arms: 3 }), context(ground, 0, 0.5, [ground], seed)).grown.skeleton;
      const arms = sk.body!.parts.slice(1);
      expect(arms.length).toBeGreaterThan(0);
      for (const a of arms) {
        const n = a.nodes, base = n[0], tip = n[n.length - 1];
        // la punta queda lejos del tallo: el codo la dejó paralela. En 3D el brazo sale en
        // azimut: la distancia se reparte entre el costado y la profundidad
        expect(Math.hypot(sk.x[tip] - sk.x[base], sk.z[tip] - sk.z[base])).toBeGreaterThan(22 + 0.74 * 22);
        // sube (en Y, no en T); el caído por la helada no tiene corona y cuelga
        if (a.crown) { expect(sk.y[tip]).toBeLessThan(sk.y[base] - 20); up++; }
        else { expect(sk.y[tip]).toBeGreaterThan(sk.y[base] + 10); frost++; }
        // el último tramo va casi vertical
        const p = n[n.length - 4], q = n[n.length - 2];
        expect(Math.abs(sk.x[q] - sk.x[p])).toBeLessThan(Math.abs(sk.y[q] - sk.y[p]) * 0.35);
      }
    }
    // el brazo caído es un defecto: pasa, pero poco
    expect(up).toBeGreaterThan(frost * 4);
  });

  it("en un macetero: nace de la tierra, nada entra al macetero ni a la tarjeta, y se va con ella", () => {
    for (const [name, make] of ALL) {
      const card = tracked({ x: 300, y: 700, w: 300, h: 120 });
      const p = new Plant(make(), { on: "x", pot: "terracotta" }, 4);
      p.anchor = card;
      const box = p.frame()!;
      const solids: Solid[] = [{ ...card, ref: card, glyph: -1 }, { ...box, ref: card, glyph: -2, span: [box.x - card.x, box.w] }];
      p.grow(world(solids), 0, mocha, true);
      const b = p.view!.bend, sk = p.view!.sk;
      for (let i = 0; i < b.n; i++) {
        if (b.pinned[i]) {
          expect(b.y[i], name).toBeCloseTo(box.y, 3);
          expect(b.x[i] > box.x && b.x[i] < box.x + box.w, name).toBe(true);
          continue;
        }
        for (const s of solids) expect(penetration(b.x[i], b.y[i], s, 0), name).toBe(0);
        // lo que cuelga junto al macetero no lo toca con su cuerpo
        if (b.y[i] > box.y + 2) expect(penetration(b.x[i], b.y[i], box, sk.body!.clear[i] * 0.8), name).toBe(0);
      }
      const x0 = b.x[0];
      card.x += 50;
      p.updatePins();
      expect(b.x[0] - x0, name).toBeCloseTo(50, 3);
    }
  });

  it("casi rígidos: con viento sostenido un saguaro se mueve una fracción de lo que se mueve un árbol", () => {
    const sway = (sp: Species, A = GROUND) => {
      const { grown, model } = growIn(sp, context(A, 0, A === GROUND ? 0.25 : 0.5, [A], 7));
      placePins(grown, model, A);
      model.rebuild([], []);
      const rx = Float32Array.from(model.x), ry = Float32Array.from(model.y);
      for (let k = 0; k < 300; k++) model.step(DT, (_i, _x, _y, o) => { o[0] = 1; o[1] = 0; }, [], []);
      return model.deviation(rx, ry);
    };
    const c = sway(saguaro({ height: 240 })), t = sway(tree({ height: 240 }));
    expect(c).toBeLessThan(240 * 0.06);
    expect(c).toBeLessThan(t / 3);
    // la Schlumbergera, colgando de un macetero, cede en las uniones: se mece más que una columna
    expect(sway(schlumbergera(), { x: 500, y: 500, w: 56, h: 50 })).toBeGreaterThan(c * 2);
  });

  it("no entra en un div ni con viento fuerte ni con una caja que se le cruza", () => {
    for (const [name, make] of ALL) {
      const { grown, model } = growIn(make(), context(GROUND, 0, 0.25));
      placePins(grown, model, GROUND);
      const depth = depthFromPin(model);
      const boxes = CARDS.map((c) => ({ ...c }));
      const mover = { x: 0, y: 700, w: 140, h: 40 };
      boxes.push(mover);
      let worst = 0;
      for (let k = 0; k < 1800; k++) {
        mover.x = 300 + Math.sin(k * 0.01) * 300;
        const gust = Math.sin(k * 0.03) * 2.5 + Math.sin(k * 0.11);
        model.step(DT, (_i, _x, _y, o) => { o[0] = gust; o[1] = 0; }, boxes, []);
        for (let i = 0; i < model.n; i++) {
          if (depth[i] <= 2 || !model.x[i]) continue;
          for (const b of boxes) worst = Math.max(worst, penetration(model.x[i], model.y[i], b, 0));
        }
      }
      expect(worst, name).toBe(0);
    }
  });

  // revisión: un barril en una bandeja de bonsái no crecía (su base quedaba justo a un radio de
  // la tarjeta y el cruce cerrado lo daba por choque); ahora se prueba cada macetero
  it("crece en todos los maceteros, sin entrar al macetero ni a la tarjeta", () => {
    for (const shape of POT_SHAPES) {
      for (const [name, make] of ALL) {
        const card = tracked({ x: 300, y: 700, w: 300, h: 120 });
        const p = new Plant(make(), { on: "x", pot: shape }, 4);
        p.anchor = card;
        const box = p.frame()!;
        const solids: Solid[] = [{ ...card, ref: card, glyph: -1 }, { ...box, ref: card, glyph: -2, span: [box.x - card.x, box.w] }];
        p.grow(world(solids), 0, mocha, true);
        const sk = p.view!.sk, b = p.view!.bend;
        expect(sk.body!.parts.length, `${name} en ${shape}`).toBeGreaterThan(0);
        expect(sk.count, `${name} en ${shape}`).toBeGreaterThan(3);
        for (let i = 0; i < b.n; i++) if (!b.pinned[i]) for (const s of solids) expect(penetration(b.x[i], b.y[i], s, 0), `${name} en ${shape}`).toBe(0);
      }
    }
  });

  it("las paletas de una tuna son parejas: no se achican generación tras generación", () => {
    for (const seed of [3, 7, 11, 19]) {
      const sk = growIn(opuntia({ segments: 14 }), context(GROUND, 0, 0.4, [GROUND], seed)).grown.skeleton;
      const w = sk.body!.parts.filter((p) => p.kind === "pad").map((p) => p.width);
      expect(w.length).toBeGreaterThan(8);
      // antes se encadenaba 0,68–0,88 por generación y la de la punta quedaba en ~0,2 de la base
      expect(Math.min(...w) / Math.max(...w), `semilla ${seed}`).toBeGreaterThan(0.55);
    }
  });

  it("no se sale de la página: la guía que cuelga junto al borde se queda adentro con su flor", () => {
    const pot = { x: BOUNDS.w - 70, y: 300, w: 56, h: 50 };
    for (const seed of [1, 5, 9]) {
      const sk = growIn(schlumbergera(), context(pot, 2, 0.5, [pot], seed)).grown.skeleton;
      for (let i = 0; i < sk.count; i++) expect(sk.x[i] + 12, `semilla ${seed}`).toBeLessThan(BOUNDS.w);
    }
    // y un tallo que nace pegado al borde igual crece (no se queda en la raíz)
    const sk = growIn(saguaro({ height: 200 }), context(GROUND, 0, 0.004, [GROUND], 3)).grown.skeleton;
    expect(sk.count).toBeGreaterThan(10);
  });

  it("los colores salen de la especie y son hex válidos en mocha, latte y una paleta propia", () => {
    const hex = /^#[0-9a-f]{6}$/;
    const bodies = new Set<string>();
    for (const [name, make] of ALL) {
      for (const p of [mocha, latte, { ...mocha, name: "propia" }]) {
        const L = make().look(p).body!;
        for (const [k, v] of Object.entries(L.colors)) for (const c of Array.isArray(v) ? v : [v]) expect(c, `${name} ${p.name} ${k}`).toMatch(hex);
        if (p === mocha) bodies.add(L.colors.body);
      }
    }
    // el saguaro, el barril, la Copiapoa tiza, la trigona oscura… no son el mismo verde
    expect(bodies.size).toBeGreaterThanOrEqual(7);
  });
});
