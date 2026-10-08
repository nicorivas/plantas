/* ¿Crecen bien? Cada especie crece sin entrar en los divs, respeta el invariante del
 * esqueleto, se repite con la misma semilla y responde al layout. */

import { describe, expect, it } from "vitest";
import { exit, penetration, segmentHitsBox } from "../src/core/geom";
import { conifer, fern } from "../src/species/conifer";
import { flowers, grass } from "../src/species/meadow";
import { bush, tree } from "../src/species/tree";
import type { Species } from "../src/species/types";
import { vine } from "../src/species/vine";
import { calathea } from "../src/species/rosette";
import { CARDS, GROUND, SCENE, context, depthFromPin, growIn, placePins } from "./helpers";

const ALL: [string, () => Species][] = [
  ["tree", () => tree()],
  ["weeping", () => tree({ crown: "weeping" })],
  ["bush", () => bush()],
  ["conifer", () => conifer()],
  ["fern", () => fern()],
  ["grass", () => grass()],
  ["flowers", () => flowers({ grass: true })],
];

describe("crecimiento", () => {
  it.each(ALL)("%s: esqueleto válido y ningún nodo dentro de un div", (_name, make) => {
    const { grown, model } = growIn(make(), context(GROUND, 0, 0.3));
    const sk = grown.skeleton;
    expect(sk.count).toBeGreaterThan(10);
    for (let i = 0; i < sk.count; i++) {
      expect(sk.parent[i]).toBeLessThan(i);
      expect(sk.birth[i]).toBeGreaterThanOrEqual(0);
      expect(sk.birth[i]).toBeLessThanOrEqual(1);
    }
    const depth = depthFromPin(model);
    for (let i = 0; i < sk.count; i++) {
      if (depth[i] === 0) continue;
      for (const b of SCENE) expect(penetration(sk.x[i], sk.y[i], b, 0)).toBe(0);
    }
    // ningún segmento atraviesa una tarjeta (el suelo es su ancla: de él nace)
    for (let i = 0; i < sk.count; i++) {
      const p = sk.parent[i];
      if (p < 0) continue;
      for (const b of CARDS) expect(segmentHitsBox(sk.x[p], sk.y[p], sk.x[i], sk.y[i], b, 0)).toBe(false);
    }
    for (let k = 0; k < sk.leaves.count; k++) expect(sk.leaves.node[k]).toBeLessThan(sk.count);
  });

  it("el grosor cumple la regla de Leonardo en cada bifurcación", () => {
    const sk = growIn(tree(), context(GROUND, 0, 0.3)).grown.skeleton;
    const n = 2.3;
    const kids = new Float64Array(sk.count);
    for (let i = 1; i < sk.count; i++) if (sk.parent[i] >= 0) kids[sk.parent[i]] += Math.pow(sk.radius[i], n);
    let worst = 0;
    for (let i = 0; i < sk.count; i++) {
      if (kids[i] === 0) continue;
      worst = Math.max(worst, Math.abs(Math.pow(sk.radius[i], n) - kids[i]) / kids[i]);
    }
    expect(worst).toBeLessThan(1e-5); // float32
    let thickest = 0;
    for (let i = 0; i < sk.count; i++) thickest = Math.max(thickest, sk.radius[i]);
    expect(sk.radius[0]).toBe(thickest);
  });

  it("misma semilla, misma planta; otra semilla, otra", () => {
    const a = growIn(tree(), context(GROUND, 0, 0.3, SCENE, 11)).grown.skeleton;
    const b = growIn(tree(), context(GROUND, 0, 0.3, SCENE, 11)).grown.skeleton;
    const c = growIn(tree(), context(GROUND, 0, 0.3, SCENE, 12)).grown.skeleton;
    expect(Array.from(a.x)).toEqual(Array.from(b.x));
    expect(Array.from(a.x)).not.toEqual(Array.from(c.x));
  });

  it("una tarjeta encima cambia la forma: nada entra en ella", () => {
    const free = growIn(tree({ height: 400 }), context(GROUND, 0, 0.5, [GROUND])).grown.skeleton;
    const card = { x: 600, y: 520, w: 160, h: 90 };
    const around = growIn(tree({ height: 400 }), context(GROUND, 0, 0.5, [GROUND, card])).grown.skeleton;
    let insideFree = 0;
    for (let i = 0; i < free.count; i++) if (penetration(free.x[i], free.y[i], card, 0) > 0) insideFree++;
    expect(insideFree).toBeGreaterThan(0); // sin la tarjeta, la copa ocupaba ese lugar
    for (let i = 0; i < around.count; i++) expect(penetration(around.x[i], around.y[i], card, 0)).toBe(0);
  });

  /* Lo que hace un árbol bajo un alero: anticipa la sombra y se inclina temprano, en una
     curva amplia, hacia el lado abierto; sale y sigue hacia arriba desde ahí. No topa, no
     bordea la tarjeta pegado y no vuelve a ponerse encima de su base. */
  it.each([0.5, 0.42, 0.6])("bajo una nota ancha (base en %s), el tronco se aparta a tiempo y no vuelve", (at) => {
    const ground = { x: 100, y: 1000, w: 1200, h: 28 };
    const note = { x: 480, y: 700, w: 460, h: 150 };
    for (const crown of ["round", "weeping"] as const) {
      const sk = growIn(tree({ height: 400, crown }), context(ground, 0, at, [ground, note], 7)).grown.skeleton;
      // el tronco: la cadena de nodos que crece primero, cada uno hijo del anterior
      const trunk: number[] = [0];
      for (let i = 1; i < sk.count && sk.parent[i] === i - 1; i++) trunk.push(i);
      expect(trunk.length).toBeGreaterThan(20);
      let minD = Infinity, maxTurn = 0, back = 0;
      for (let k = 0; k < trunk.length; k++) {
        const x = sk.x[trunk[k]], y = sk.y[trunk[k]];
        const dx = Math.max(note.x - x, 0, x - (note.x + note.w)), dy = Math.max(note.y - y, 0, y - (note.y + note.h));
        minD = Math.min(minD, Math.hypot(dx, dy));
        if (y < note.y + note.h && x > note.x && x < note.x + note.w) back++;
        if (k >= 2) {
          const [a, b, c] = [trunk[k - 2], trunk[k - 1], trunk[k]];
          let d = Math.abs(Math.atan2(sk.y[c] - sk.y[b], sk.x[c] - sk.x[b]) - Math.atan2(sk.y[b] - sk.y[a], sk.x[b] - sk.x[a]));
          if (d > Math.PI) d = 2 * Math.PI - d;
          maxTurn = Math.max(maxTurn, d);
        }
      }
      expect(minD, crown).toBeGreaterThan(15);
      expect(maxTurn, crown).toBeLessThan(0.15);
      expect(back, crown).toBe(0);
      // y la copa quedó al sol: la punta del tronco ya salió de debajo de la nota
      const tip = trunk[trunk.length - 1];
      expect(sk.x[tip] < note.x || sk.x[tip] > note.x + note.w || sk.y[tip] < note.y).toBe(true);
    }
  });
});

describe("plantas en mata", () => {
  /* Como una calathea de verdad: muchos tallos casi derechos que nacen de distintos
     puntos de la tierra, no un abanico desde un punto; las hojas viejas, afuera y abajo. */
  it("la calathea nace de brotes repartidos, con tallos casi derechos y forma de cúpula", () => {
    const pot = { x: 600, y: 760, w: 62, h: 60 };
    const { grown, model } = growIn(calathea(), context(pot, 0, 0.5, [GROUND, pot]));
    const sk = grown.skeleton;
    const roots = grown.pins.map((p) => p.node);
    const xs = roots.map((i) => sk.x[i]);
    expect(roots.length).toBeGreaterThan(8);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(pot.w * 0.5);
    // cada tallo, de su raíz a su hoja: cuánto gira en total
    let worst = 0;
    for (const r0 of roots) {
      const chain = [r0];
      for (let i = r0 + 1; i < sk.count && sk.parent[i] === chain[chain.length - 1]; i++) chain.push(i);
      let turn = 0;
      for (let k = 2; k < chain.length; k++) {
        const [a, b, c] = [chain[k - 2], chain[k - 1], chain[k]];
        let d = Math.atan2(sk.y[c] - sk.y[b], sk.x[c] - sk.x[b]) - Math.atan2(sk.y[b] - sk.y[a], sk.x[b] - sk.x[a]);
        d = Math.atan2(Math.sin(d), Math.cos(d));
        turn += d;
      }
      worst = Math.max(worst, Math.abs(turn));
    }
    expect(worst).toBeLessThan(0.3);
    // la hoja más vieja queda más abajo que la más nueva
    const L = sk.leaves;
    let oldest = 0, youngest = 0;
    for (let i = 0; i < L.count; i++) { if (L.age[i] > L.age[oldest]) oldest = i; if (L.age[i] < L.age[youngest]) youngest = i; }
    expect(sk.y[L.node[oldest]]).toBeGreaterThan(sk.y[L.node[youngest]]);
    void model;
  });
});

describe("enredadera", () => {
  const card = CARDS[1];
  it("abraza el borde y lo sigue cuando la tarjeta cambia de tamaño", () => {
    const { grown, model } = growIn(vine({ length: 0.8 }), context(card, 0, 0.2, SCENE));
    const near = (b: typeof card) => {
      for (const p of grown.pins) {
        const x = model.x[p.node], y = model.y[p.node];
        // fuera de la caja, y a lo más a unos px de su borde
        expect(penetration(x, y, b, 0)).toBe(0);
        const dx = Math.max(b.x - x, 0, x - (b.x + b.w)), dy = Math.max(b.y - y, 0, y - (b.y + b.h));
        expect(Math.hypot(dx, dy)).toBeLessThan(12);
      }
    };
    placePins(grown, model, card);
    near(card);
    const wider = { ...card, x: card.x - 40, w: card.w + 120, h: card.h - 60 };
    placePins(grown, model, wider);
    near(wider);
  });

  it("cuelgan guías del borde de abajo", () => {
    const { grown } = growIn(vine({ length: 1, strands: 0.5 }), context(card, 0, 0, SCENE));
    const sk = grown.skeleton;
    const pinned = new Set(grown.pins.map((p) => p.node));
    let below = 0;
    for (let i = 0; i < sk.count; i++) if (!pinned.has(i) && sk.y[i] > card.y + card.h + 15) below++;
    expect(below).toBeGreaterThan(5);
  });
});

describe("colisión", () => {
  it("la salida más corta deja el punto fuera de todas las cajas, también entre letras pegadas", () => {
    // tres letras que se tocan, como en un titular
    const letters = [
      { x: 100, y: 100, w: 30.4, h: 40 }, { x: 130.4, y: 100, w: 28.1, h: 40 }, { x: 158.5, y: 104, w: 31, h: 36 },
    ];
    let worst = 0;
    for (let k = 0; k < 4000; k++) {
      const x = 95 + ((k * 37) % 1000) / 1000 * 100, y = 95 + ((k * 91) % 1000) / 1000 * 50;
      const e = exit(x, y, letters, 2.5);
      const px = e.k >= 0 ? e.x : x, py = e.k >= 0 ? e.y : y;
      for (const b of letters) worst = Math.max(worst, penetration(px, py, b, 2.5));
    }
    expect(worst).toBe(0);
  });
});
