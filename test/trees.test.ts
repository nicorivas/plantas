/* Troncos, ramas y gigantes: el grosor sale de la alometría, la arquitectura deja un fuste
 * limpio, los gigantes no multiplican sus nodos y la corteza se repite con la semilla. */

import { describe, expect, it } from "vitest";
import { penetration, segmentHitsBox } from "../src/core/geom";
import { rng } from "../src/core/rng";
import { buildBark, barkLook, BARKS } from "../src/render/bark";
import { latte, mocha } from "../src/render/palette";
import { tree } from "../src/species/tree";
import { araucaria, beech, birch, cypress, mountainAsh, oak, olive, peumo, planeTree, quillay, sequoia, stonePine } from "../src/species/trees";
import type { GrowContext, Species } from "../src/species/types";
import { CARDS, SCENE, GROUND, context, depthFromPin, growIn } from "./helpers";

/** Una página alta: el suelo abajo, a 2.700 px, y notas a un lado del tronco. */
function tall(seed = 5, notes = true): GrowContext {
  const ground = { x: 0, y: 2700, w: 1400, h: 60 };
  const solids = [ground, ...(notes ? [{ x: 60, y: 600, w: 560, h: 300 }, { x: 60, y: 1300, w: 560, h: 400 }, { x: 1150, y: 900, w: 230, h: 120 }] : [])];
  const c = context(ground, 0, 0.72, solids, seed);
  return { ...c, bounds: { x: 0, y: 0, w: 1400, h: 2800 } };
}

const PRESETS: [string, () => Species][] = [
  ["oak", () => oak()], ["birch", () => birch()], ["olive", () => olive()], ["stonePine", () => stonePine()],
  ["cypress", () => cypress()], ["araucaria", () => araucaria()], ["quillay", () => quillay()], ["peumo", () => peumo()],
  ["planeTree", () => planeTree()], ["beech", () => beech()],
];

describe("alometría", () => {
  it.each([[320, 30], [600, 24], [900, 38], [2400, 24]])("alto %i y esbeltez %i: la base mide H/esbeltez (±10 %%)", (H, S) => {
    const ctx = H > 800 ? tall(3, false) : context(GROUND, 0, 0.5, [GROUND], 3);
    const sk = growIn(tree({ height: H, slender: S }), ctx).grown.skeleton;
    const D = 2 * sk.radius[0];
    expect(Math.abs(D - H / S) / (H / S)).toBeLessThan(0.1);
  });

  it("el escalado conserva la regla de Leonardo con el exponente pedido", () => {
    const sk = growIn(tree({ height: 500, leonardo: 2.0, slender: 20 }), context(GROUND, 0, 0.4, [GROUND], 9)).grown.skeleton;
    const kids = new Float64Array(sk.count);
    for (let i = 1; i < sk.count; i++) kids[sk.parent[i]] += sk.radius[i] ** 2;
    for (let i = 0; i < sk.count; i++) if (kids[i] > 0) expect(Math.abs(sk.radius[i] ** 2 - kids[i]) / kids[i]).toBeLessThan(1e-4);
  });

  it("las ramitas son finas: la punta más gruesa de un árbol de jardín no pasa de 1,5 px de radio", () => {
    const sk = growIn(tree(), context(GROUND, 0, 0.5, [GROUND], 4)).grown.skeleton;
    const kids = new Int32Array(sk.count);
    for (let i = 1; i < sk.count; i++) kids[sk.parent[i]]++;
    let tip = 0;
    for (let i = 0; i < sk.count; i++) if (kids[i] === 0) tip = Math.max(tip, sk.radius[i]);
    expect(tip).toBeLessThan(1.5);
  });
});

describe("arquitectura", () => {
  it("fuste limpio: ninguna rama sale del tronco bajo la primera rama", () => {
    for (const [bole, seed] of [[0.3, 1], [0.55, 2]] as const) {
      const sk = growIn(tree({ height: 400, bole }), context(GROUND, 0, 0.5, [GROUND], seed)).grown.skeleton;
      const trunk = [0];
      for (let i = 1; i < sk.count && sk.parent[i] === i - 1; i++) trunk.push(i);
      const kids = new Int32Array(sk.count);
      for (let i = 1; i < sk.count; i++) kids[sk.parent[i]]++;
      for (const i of trunk) if (GROUND.y - sk.y[i] < bole * 400 - 8) expect(kids[i]).toBeLessThanOrEqual(1);
    }
  });

  it("el tronco excurrente llega casi a la punta; el decurrente se abre antes", () => {
    const height = (sp: Species) => {
      const sk = growIn(sp, context(GROUND, 0, 0.5, [GROUND], 6)).grown.skeleton;
      let i = 0;
      while (i + 1 < sk.count && sk.parent[i + 1] === i) i++;
      return GROUND.y - sk.y[i];
    };
    expect(height(tree({ height: 400, crown: "conical" }))).toBeGreaterThan(400 * 0.85);
    expect(height(tree({ height: 400, crown: "round" }))).toBeLessThan(400 * 0.7);
  });

  it.each(PRESETS)("%s: esqueleto válido, nada dentro de un div ni atravesándolo", (_n, make) => {
    const { grown, model } = growIn(make(), context(GROUND, 0, 0.3, SCENE, 8));
    const sk = grown.skeleton;
    expect(sk.count).toBeGreaterThan(30);
    const depth = depthFromPin(model);
    for (let i = 0; i < sk.count; i++) {
      expect(sk.parent[i]).toBeLessThan(i);
      if (depth[i] === 0) continue;
      for (const b of SCENE) expect(penetration(sk.x[i], sk.y[i], b, 0)).toBe(0);
      const p = sk.parent[i];
      if (p >= 0) for (const b of CARDS) expect(segmentHitsBox(sk.x[p], sk.y[p], sk.x[i], sk.y[i], b, 0)).toBe(false);
    }
  });
});

describe("gigantes", () => {
  it.each([["sequoia", () => sequoia({ height: 2400 })], ["mountainAsh", () => mountainAsh({ height: 2400 })]] as const)(
    "%s de 2.400 px: nodos acotados, nada en las notas",
    (_n, make) => {
      const sk = growIn(make(), tall(5)).grown.skeleton;
      expect(sk.count).toBeGreaterThan(300);
      expect(sk.count).toBeLessThan(6000);
      expect(sk.leaves.count).toBeLessThan(12000);
      const notes = tall(5).solids.slice(1);
      for (let i = 1; i < sk.count; i++) for (const b of notes) expect(penetration(sk.x[i], sk.y[i], b, 0)).toBe(0);
    },
  );

  it("un árbol ocho veces más alto no tiene ocho veces más nodos por cada lado (el paso crece con el alto)", () => {
    const small = growIn(tree({ height: 300 }), context(GROUND, 0, 0.5, [GROUND], 2)).grown.skeleton.count;
    const big = growIn(tree({ height: 2400, crown: "conical" }), tall(2, false)).grown.skeleton.count;
    expect(big / small).toBeLessThan(12);
  });
});

describe("corteza", () => {
  const grown = () => growIn(oak(), context(GROUND, 0, 0.5, [GROUND], 12)).grown.skeleton;
  const bark = (seed: number, spec = BARKS.oak, pal = mocha) => {
    const sk = grown();
    const L = barkLook(pal, spec);
    return buildBark({ sk, spec, colors: L.colors, stems: ["#000000"], ux: 0, uy: -1, seed, shade: L.shade, shine: L.shine });
  };

  it("misma semilla, misma corteza; otra semilla, otra", () => {
    const a = JSON.stringify(bark(7)), b = JSON.stringify(bark(7)), c = JSON.stringify(bark(8));
    expect(a).toBe(b);
    expect(a).not.toBe(c);
  });

  it("cada familia deja marcas, y solo en los segmentos gruesos", () => {
    const sk = grown();
    for (const spec of Object.values(BARKS)) {
      const d = bark(3, spec, latte);
      const marks = d.layers.filter((l) => l.color === barkLook(latte, spec).colors.dark);
      expect(marks.length, spec.name).toBeGreaterThan(0);
      for (const l of d.layers) for (const s of l.segs) expect(sk.radius[s], spec.name).toBeGreaterThanOrEqual(1.6);
    }
  });

  it("todos los polígonos giran en el mismo sentido: el pie con contrafuertes no queda hueco", () => {
    // una capa se rellena con la regla no nula: dos polígonos solapados que giran al revés
    // se anulan. Pasaba con la aleta izquierda del pie de la secuoya
    for (const spec of [BARKS.sequoia, BARKS.ficus, BARKS.oak]) {
      const d = bark(4, spec);
      for (const l of d.layers) for (const flat of l.polys) {
        for (let k = 0; k < flat.length;) {
          const n = flat[k++];
          let area = 0;
          for (let j = 0; j < n; j++) {
            const a = k + 2 * j, b = k + 2 * ((j + 1) % n);
            area += flat[a] * flat[b + 1] - flat[b] * flat[a + 1];
          }
          expect(area, spec.name).toBeGreaterThanOrEqual(-1e-6);
          k += 2 * n;
        }
      }
    }
  });

  it("los polígonos son finitos", () => {
    const r = rng(1);
    const d = bark(Math.floor(r() * 1e9), BARKS.sequoia);
    for (const l of d.layers) for (const p of l.polys) for (const v of p) expect(Number.isFinite(v)).toBe(true);
  });
});
