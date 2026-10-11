/* La revisión del motor de flores (f1-motor-revision): el orden de apertura de las inflorescencias
 * que el motor tiene pero ninguna especie de prueba usa (umbela, corimbo, panícula, espiga), y la
 * sombra de la roseta basal bajo el suelo. */

import { describe, expect, it } from "vitest";
import { CHERRY } from "../src/flowers/catalog";
import type { InflorescenceSpec } from "../src/flowers/inflorescence";
import { flowering } from "../src/species/blooms";
import { shadowBelow } from "../src/render3d/renderer3d";
import { GROUND, SCENE, context, growIn } from "./helpers";

/** Las flores de una mata de una vara con la inflorescencia `I`: dónde está cada una y cuándo abre. */
function grown(I: InflorescenceSpec, seed = 3) {
  const sp = flowering({ flower: CHERRY, stems: 1, height: 120, size: 7, lean: 0, sag: 0, inflorescence: I });
  const { grown } = growIn(sp, context(GROUND, 0, 0.5, SCENE, seed));
  return grown.skeleton;
}

/** Qué fracción de los pares (de distinto `key`) abre en el orden de `key` (menor primero). */
function agreement(key: number[], open: ArrayLike<number>): number {
  let ok = 0, all = 0;
  for (let a = 0; a < key.length; a++) for (let b = 0; b < key.length; b++) {
    if (key[a] >= key[b] - 1e-6) continue;
    all++;
    if (open[a] <= open[b] + 0.02) ok++;
  }
  return ok / Math.max(1, all);
}

describe("el orden de apertura de cada inflorescencia", () => {
  it("la umbela abre de afuera hacia adentro", () => {
    const sk = grown({ kind: "umbel", count: 24, length: 30, pedicel: [0, 0], span: 0.4 });
    const F = sk.flowers;
    expect(F.count).toBeGreaterThan(15);
    // el ángulo de cada pedicelo con el eje de la vara: el borde del casquete, más abierto
    const polar: number[] = [];
    for (let j = 0; j < F.count; j++) {
      const k = F.node[j], h = sk.parent[k], s = sk.parent[h];
      const ax = [sk.x[h] - sk.x[s], sk.y[h] - sk.y[s], sk.z[h] - sk.z[s]], d = [sk.x[k] - sk.x[h], sk.y[k] - sk.y[h], sk.z[k] - sk.z[h]];
      const c = (ax[0] * d[0] + ax[1] * d[1] + ax[2] * d[2]) / (Math.hypot(...ax) * Math.hypot(...d));
      polar.push(-Math.acos(Math.max(-1, Math.min(1, c))));
    }
    // más afuera (polar mayor, clave menor) abre antes
    expect(agreement(polar, F.open)).toBeGreaterThan(0.85);
  });

  for (const kind of ["raceme", "spike", "panicle"] as const) {
    it(`${kind}: abre de abajo hacia arriba`, () => {
      const I: InflorescenceSpec = kind === "spike"
        ? { kind, count: 30, length: 80, pedicel: [0, 0], order: "up", span: 0.5 }
        : { kind, count: 24, length: 80, pedicel: [6, 3], order: "up", span: 0.5, branches: 5 };
      const sk = grown(I);
      const F = sk.flowers;
      expect(F.count).toBeGreaterThan(10);
      // y de página crece hacia abajo: más abajo (y mayor) abre antes
      const key = Array.from({ length: F.count }, (_, j) => -sk.y[F.node[j]]);
      expect(agreement(key, F.open)).toBeGreaterThan(0.8);
    });
  }
});

describe("la sombra de la roseta bajo el suelo", () => {
  it("las hojas basales largas y las cabezas de flor piden la franja bajo el sólido", () => {
    const floor = { x: 0, y: 500, w: 800, h: 14, ref: {} as never, glyph: -1 };
    const toShadow = [-0.3, -0.45, 0.84];
    const ky = 0.45 / 0.84;
    // una roseta: la raíz en z 20 y una hoja de 45 px que sale hacia quien mira
    const leaves = { count: 1, node: Int32Array.of(0), length: Float32Array.of(45) };
    const view = { bend: { n: 2, x: Float32Array.of(200, 200), y: Float32Array.of(500, 496), z: Float32Array.of(20, 20) }, sk: { leaves, flowers: { count: 0, node: new Int32Array(0), reach: new Float32Array(0) } } };
    const below = shadowBelow([{ view, ghost: null, pot: null } as never], [floor], toShadow).get(floor) ?? 0;
    // lo más bajo que llega la sombra de la punta de la hoja: 500 + ky·(20 + 45) − 514
    expect(below * ky).toBeGreaterThanOrEqual(500 + ky * 65 - 514 - 1e-3);
  });
});
