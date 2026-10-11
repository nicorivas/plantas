/* La tabla de árboles (src/species/tree-table.ts): que sea coherente, que cada valor diga de dónde
 * sale, y que los árboles nuevos de la tabla salgan como los plantaba el vivero. */
import { describe, expect, it } from "vitest";
import { conifer } from "../src/species/conifer";
import { tree } from "../src/species/tree";
import { TREES, type TreeRecord } from "../src/species/tree-table";
import { cherry, japaneseMaple, silverFir } from "../src/species/trees";
import { GROUND, context, growIn } from "./helpers";

const RECORDS = Object.values(TREES) as TreeRecord[];

describe("la tabla de árboles", () => {
  it("cada valor de la arquitectura y de la forma dice de dónde sale", () => {
    for (const r of RECORDS) {
      const keys = [...Object.keys(r.architecture), ...Object.keys(r.form)] as (keyof TreeRecord["sources"])[];
      for (const k of keys) {
        const s = r.sources[k];
        expect(s, `${r.id}.${k}`).toBeDefined();
        // lo que viene de la literatura trae la cita
        if (s!.confidence === "source" || s!.confidence === "genus" || s!.confidence === "measured") expect(s!.ref, `${r.id}.${k}`).toBeTruthy();
      }
    }
  });

  it("la arquitectura es coherente con su modelo de Hallé y Oldeman", () => {
    for (const r of RECORDS) {
      const a = r.architecture;
      // Rauh: tronco monopódico y ramas ortótropas, iguales al tronco
      if (a.model === "Rauh") { expect(a.trunk, r.id).toBe("monopodial"); expect(a.axes, r.id).toBe("orthotropic"); }
      // Massart: tronco monopódico con pisos de ramas plagiótropas
      if (a.model === "Massart") { expect(a.trunk, r.id).toBe("monopodial"); expect(a.axes, r.id).toBe("plagiotropic"); }
      // Troll: todo simpódico y plagiótropo
      if (a.model === "Troll") { expect(a.trunk, r.id).toBe("sympodial"); expect(a.axes, r.id).toBe("plagiotropic"); }
      expect(a.tier, r.id).toBeGreaterThanOrEqual(1);
    }
  });

  it("la forma está en rangos de árbol: ángulos que se cierran hacia arriba, esbeltez de árbol que crece solo", () => {
    for (const r of RECORDS) {
      const f = r.form;
      expect(f.angles[0], r.id).toBeGreaterThanOrEqual(f.angles[1]);
      expect(f.bole, r.id).toBeGreaterThanOrEqual(0);
      expect(f.bole, r.id).toBeLessThan(1);
      // menos de 45 en árboles que crecen solos (referencias/arboles-y-tallos.md §1); el olivo viejo, 9
      if (f.slender !== undefined) { expect(f.slender, r.id).toBeGreaterThanOrEqual(8); expect(f.slender, r.id).toBeLessThanOrEqual(45); }
      if (f.leonardo !== undefined) { expect(f.leonardo, r.id).toBeGreaterThanOrEqual(1.8); expect(f.leonardo, r.id).toBeLessThanOrEqual(3); }
    }
  });

  it("el arce, el cerezo y el abeto de la tabla son los que plantaba el vivero", () => {
    const same = (a: ReturnType<typeof tree>, b: ReturnType<typeof tree>) => {
      const A = growIn(a, context(GROUND, 0, 0.5, [GROUND], 5)).grown.skeleton, B = growIn(b, context(GROUND, 0, 0.5, [GROUND], 5)).grown.skeleton;
      expect(A.count).toBe(B.count);
      expect(Array.from(A.x)).toEqual(Array.from(B.x));
      expect(A.leaves.count).toBe(B.leaves.count);
    };
    same(japaneseMaple({ height: 210, width: 280, leafSize: 9 }), tree({ height: 210, width: 280, crown: "spreading", leaf: "maple", leafSize: 9, autumn: true, bark: "beech" }));
    same(cherry({ height: 290, width: 290 }), tree({ height: 290, width: 290, leaf: "ovate", blossoms: 0.55 }));
    same(silverFir({ height: 270 }), conifer({ height: 270 }));
  });
});
