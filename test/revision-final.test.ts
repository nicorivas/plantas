/* Revisión final de la tanda B. El doblado de dos grados (lo que no está en un plano) cede lo
 * mismo que el de un grado (lo que está en el plano de la página): la integración dejaba
 * escrito que cedía ~0,6, por la Schlumbergera de b4. Con la misma cadena, recta, en arco, en
 * zigzag y con ramitas, y un poco de z para que vaya por el camino 3D, la deformación es igual. */

import { describe, expect, it } from "vitest";
import { BendModel } from "../src/physics/bend";
import { SkeletonBuilder } from "../src/skeleton";
import { buildPot, potBox, resolvePot } from "../src/pot";
import { rng } from "../src/core/rng";
import { shadowBelow } from "../src/render3d/renderer3d";

const DT = 1 / 60;

/** Una cadena de 20 tramos (recta, en arco o en zigzag), con ramitas cada 4 si `twigs`; `tilt` es cuánto sube z por tramo. */
function settle(kind: "rod" | "arc" | "zig", tilt: number, twigs: boolean) {
  const b = new SkeletonBuilder(30);
  let p = b.node(0, 0, -1, 0, 3, 0, 30);
  let x = 0, y = 0, z = 30;
  for (let k = 1; k <= 20; k++) {
    const a = kind === "arc" ? (k / 20) * 1.2 : kind === "zig" ? (k % 2 ? 0.6 : -0.6) : 0;
    x += 10 * Math.sin(a); y -= 10 * Math.cos(a); z += tilt;
    const q = b.node(x, y, p, k / 20, 3 * (1 - k / 21) + 0.3, 0, z);
    if (twigs && k % 4 === 0) { let r = q; for (let j = 1; j <= 4; j++) r = b.node(x + 8 * j, y - 4 * j, r, k / 20, 0.6, 0, z + tilt * j); }
    p = q;
  }
  const sk = b.build({ radius: "given" });
  const pinned = new Uint8Array(sk.count); pinned[0] = 1;
  const m = new BendModel(sk, pinned, { bend: 0.4, sway: 6, swayTrunk: 2, damping: 0.6, stiffness: 2 });
  for (let k = 0; k < 900; k++) m.step(DT, (_i, _x, _y, o) => { o[0] = 1; o[1] = 0; o[2] = 0; }, [], []);
  return { planar: m.planar, dev: m.deviation(sk.x, sk.y, sk.z) };
}

describe("el doblado 3D y el plano", () => {
  it.each([["rod", false], ["rod", true], ["arc", false], ["arc", true], ["zig", false], ["zig", true]] as const)(
    "%s (ramitas: %s): con viento en x, la misma deformación por los dos caminos", (kind, twigs) => {
      const flat = settle(kind, 0, twigs), deep = settle(kind, 0.001, twigs), tilted = settle(kind, 1, twigs);
      expect(flat.planar).toBe(true);
      expect(deep.planar).toBe(false);
      expect(flat.dev).toBeGreaterThan(5);
      expect(deep.dev / flat.dev).toBeGreaterThan(0.97);
      expect(deep.dev / flat.dev).toBeLessThan(1.03);
      // con la cadena inclinada hacia quien mira, casi lo mismo (el viento le pega igual de costado)
      expect(tilted.dev / flat.dev).toBeGreaterThan(0.9);
      expect(tilted.dev / flat.dev).toBeLessThan(1.1);
    });
});

/* La sombra de un macetero con patas o con plato bajo su repisa: el pie de la maceta no es el
 * borde de abajo de su cuerpo. En `macetas.html` en latte, la jardinera (patas de 5 px) dejaba una
 * mancha gris en la pared bajo su repisa. */
describe("la sombra bajo la repisa de un macetero con patas", () => {
  const ref = {} as never;
  const shelf = { x: 0, y: 257, w: 263, h: 14, ref, glyph: -1 };
  const toShadow = [-0.3, -0.45, 0.84];
  it.each(["trough", "cone", "terracotta", "bowl"] as const)("%s: la repisa tapa la sombra que caería bajo ella", (shape) => {
    const spec = resolvePot(shape);
    const geom = buildPot(spec, rng(1));
    const box = potBox(shelf, 0, 0.5, spec);
    const z = spec.width / 2 + 1;
    const pf = { view: { bend: { n: 1, x: Float32Array.of(box.x + box.w / 2), y: Float32Array.of(box.y), z: Float32Array.of(z) } }, ghost: null, pot: { geom, box, hangFrom: null, z } } as never;
    expect(shadowBelow([pf], [shelf], toShadow).get(shelf)).toBeGreaterThan(z);
  });
});
