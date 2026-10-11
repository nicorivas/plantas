/* Lo que encontró la revisión final de las flores (informes/2026-10-flores/revision-final/). */
import { describe, expect, it } from "vitest";
import { tree } from "../src";
import * as G from "../src/species/garden";
import * as F from "../src/flowers/garden";
import { GROUND, context, growIn } from "./helpers";

describe("revisión final de las flores", () => {
  it("las hojas de la vara se despliegan detrás del ápice, no con la vara ya alta", () => {
    // el girasol: siete hojas a lo largo; antes las de arriba nacían a 0,5–0,8 del reloj, con la
    // vara entera (nace hasta 0,35) y subía pelada
    for (const seed of [1, 2, 3]) {
      const sk = growIn(G.sunflower(), context(GROUND, 0, 0.5, [GROUND], seed)).grown.skeleton;
      const L = sk.leaves;
      expect(L.count).toBeGreaterThan(4);
      for (let k = 0; k < L.count; k++) {
        const lag = L.birth[k] - sk.birth[L.node[k]];
        expect(lag).toBeGreaterThanOrEqual(0);
        expect(lag).toBeLessThanOrEqual(0.06);
      }
    }
  });

  it("el cerezo florece en corimbos de 2 a 5 flores colgadas de su pedicelo", () => {
    const sk = growIn(tree({ height: 290, width: 290, leaf: "ovate", blossoms: 0.55 }), context(GROUND, 0, 0.5, [GROUND], 7)).grown.skeleton;
    const Fl = sk.flowers;
    const per = new Map<number, number>();
    for (let k = 0; k < Fl.count; k++) {
      const pedicel = Fl.node[k], tip = sk.parent[pedicel];
      // cada flor en su propio pedicelo, que sale de la punta de una ramita
      expect(tip).toBeGreaterThanOrEqual(0);
      per.set(tip, (per.get(tip) ?? 0) + 1);
    }
    expect(per.size).toBeGreaterThan(0);
    for (const n of per.values()) { expect(n).toBeGreaterThanOrEqual(2); expect(n).toBeLessThanOrEqual(5); }
    expect(Fl.count / per.size).toBeGreaterThanOrEqual(2.5);
  });

  it("la rosa: el envés de los pétalos de adentro va del color de la flor, en cada variedad", () => {
    // desde afuera se les ve el envés; sacado del pigmento salía pálido (una burbuja de vidrio)
    for (const [name, spec] of Object.entries(F.ROSES)) {
      if (name === "wild") continue;
      const inner = spec.whorls[spec.whorls.length - 1];
      expect(inner.back, name).toBeDefined();
      expect(JSON.stringify(inner.back), name).toBe(JSON.stringify(inner.color));
    }
  });
});
