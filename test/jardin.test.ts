/* Las flores de jardín (f2-jardin): cada especie y cada variedad florece delante de la pared y
 * fuera de los sólidos, y lo que la hace esa especie (cuentas, forma, orden de apertura) está. */

import { describe, expect, it } from "vitest";
import { prismDistance } from "../src/species/twigs";
import { layoutFlower } from "../src/flowers/geometry";
import type { FlowerSpec } from "../src/flowers/spec";
import * as G from "../src/species/garden";
import * as F from "../src/flowers/garden";
import { latte } from "../src/render/palette";
import { CARDS, GROUND, SCENE, context, growIn } from "./helpers";

const SPECIES: Record<string, G.GardenFlower> = { tulip: G.tulip, rose: G.rose, sunflower: G.sunflower, dahlia: G.dahlia, peony: G.peony, cosmos: G.cosmos, chrysanthemum: G.chrysanthemum, carnation: G.carnation, calla: G.calla, iris: G.iris, lily: G.lily, agapanthus: G.agapanthus,
  hydrangea: G.hydrangea, lavender: G.lavender, foxglove: G.foxglove, lupine: G.lupine, snapdragon: G.snapdragon,
};

/** Lo vistoso de un genoma (pétalos, tépalos, lígulas, espata). */
const corolla = (f: FlowerSpec) => f.whorls.filter((w) => w.organ === "petal" || w.organ === "tepal" || w.organ === "ligule" || w.organ === "spathe");

describe("cada especie y cada variedad", () => {
  for (const [name, make] of Object.entries(SPECIES)) {
    it(`${name}: todas sus variedades florecen delante de la pared y fuera de los sólidos`, () => {
      expect(make.varieties.length).toBeGreaterThanOrEqual(3);
      make.varieties.forEach((v, i) => {
        for (const anchor of [CARDS[1], GROUND]) {
          const { grown } = growIn(make({ variety: v }), context(anchor, 0, 0.5, SCENE, 3 + i));
          const sk = grown.skeleton, Fl = sk.flowers;
          expect(Fl.count).toBeGreaterThan(0);
          for (let k = 0; k < sk.count; k++) expect(sk.z[k]).toBeGreaterThanOrEqual(0);
          for (let j = 0; j < Fl.count; j++) {
            const k = Fl.node[j];
            for (const s of SCENE) expect(prismDistance(sk.x[k], sk.y[k], sk.z[k], s)).toBeGreaterThan(Fl.reach[j] * 0.95 - 1);
            expect(sk.z[k] - Fl.reach[j]).toBeGreaterThan(-1);
          }
        }
      });
    });

    it(`${name}: cada variedad tiene otro color o forma`, () => {
      const look = make.varieties.map((v) => make({ variety: v }).look(latte).blooms![0]);
      const colors = new Set(look.map((f) => JSON.stringify(corolla(f).map((w) => [w.count, w.color, w.petal.pattern]))));
      expect(colors.size).toBe(look.length);
    });

    it(`${name}: scale agranda la flor y la vara`, () => {
      const a = growIn(make(), context(GROUND, 0, 0.5, [GROUND], 2)).grown.skeleton;
      const b = growIn(make({ scale: 2 }), context(GROUND, 0, 0.5, [GROUND], 2)).grown.skeleton;
      const top = (sk: typeof a) => Math.min(...Array.from(sk.y));
      expect(GROUND.y - top(b)).toBeGreaterThan(1.6 * (GROUND.y - top(a)));
      expect(Math.max(...b.flowers.size)).toBeGreaterThan(1.6 * Math.max(...a.flowers.size));
    });
  }
});

describe("lo que hace a cada especie", () => {
  it("tulipán: seis tépalos en dos verticilos de tres, alternos, en copa", () => {
    const P = layoutFlower(F.TULIP, 20, [0, -1, 0], 1).filter((p) => p.whorl < 2);
    expect(P.length).toBe(6);
    // en copa: abiertos, a menos de 35° del eje
    for (const p of P) expect(p.aOpen).toBeLessThan(0.62);
    // el de adentro girado media pieza respecto del de afuera
    const az = (p: (typeof P)[number]) => Math.atan2(p.rho[2], p.rho[0]);
    const d = Math.abs(((az(P[3]) - az(P[0]) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI);
    expect(Math.abs(d - Math.PI / 3)).toBeLessThan(0.05);
  });
});
