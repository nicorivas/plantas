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

describe("lo que vio la revisión", () => {
  /** Distancia de color CIE76 (Lab), para saber si dos variedades se distinguen a la vista. */
  const lab = (hex: string) => {
    const n = parseInt(hex.slice(1), 16);
    const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92; });
    const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    const X = f((r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047), Y = f(r * 0.2126 + g * 0.7152 + b * 0.0722), Z = f((r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883);
    return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)];
  };
  const dE = (a: string, b: string) => { const p = lab(a), q = lab(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };

  it("en mocha y en latte, dos variedades que solo cambian de color se distinguen (ΔE ≥ 10)", () => {
    // en mocha el tulipán rojo era el rosado, el lupino azul el púrpura y el bicolor el rosa
    const bad: string[] = [];
    for (const [name, make] of Object.entries(SPECIES)) {
      const looks = make.varieties.map((v) => make({ variety: v }).look(latte).blooms![0]);
      for (const pal of ["mocha", "latte"] as const) {
        const col = (f: FlowerSpec, w: number) => { const c = corolla(f)[w].color!; return typeof c === "string" ? c : c[pal]; };
        const shape = (f: FlowerSpec) => JSON.stringify(corolla(f).map((w) => [w.count, w.petal.pattern]));
        for (let i = 0; i < looks.length; i++) for (let j = i + 1; j < looks.length; j++) {
          if (shape(looks[i]) !== shape(looks[j])) continue;
          // el verticilo que más cambia (el iris bicolor cambia los standards, no los falls)
          const d = Math.max(...corolla(looks[i]).map((_, w) => dE(col(looks[i], w), col(looks[j], w))));
          if (d < 10) bad.push(`${name} ${pal}: ${make.varieties[i]} ~ ${make.varieties[j]} (ΔE ${d.toFixed(1)})`);
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it("los amarillos de mocha son amarillos, no crema (el girasol salía margarita)", () => {
    // la saturación del amarillo de la corola: el crema de antes (#facb9b) daba b* ≈ 30
    for (const f of [F.SUNFLOWER, F.TULIPS.yellow, F.MUM, F.IRISES.yellow, F.LILIES.yellow]) {
      const c = corolla(f)[0].color as { mocha: string };
      expect(lab(c.mocha)[2]).toBeGreaterThan(40);
    }
  });

  it("un corimbo de 2 o 3 cabezas las abre a los lados: no se tapan de frente (cosmos, crisantemo)", () => {
    for (const [make, want] of [[G.cosmos, 0.8], [G.chrysanthemum, 0.6]] as const) {
      const mins: number[] = [];
      for (let seed = 1; seed <= 9; seed++) {
        const sk = growIn(make({ stems: 1 }), context(GROUND, 0, 0.5, [GROUND], seed)).grown.skeleton, Fl = sk.flowers;
        let m = Infinity;
        for (let i = 0; i < Fl.count; i++) for (let j = i + 1; j < Fl.count; j++) {
          const a = Fl.node[i], b = Fl.node[j];
          m = Math.min(m, Math.hypot(sk.x[a] - sk.x[b], sk.y[a] - sk.y[b]) / (Fl.reach[i] + Fl.reach[j]));
        }
        if (Fl.count > 1) mins.push(m);
      }
      mins.sort((a, b) => a - b);
      // la mediana de la distancia en pantalla entre las dos cabezas más cercanas, en sumas de radios
      expect(mins[mins.length >> 1]).toBeGreaterThan(want);
    }
  });

  it("hortensia: ph acepta el tipo y da azul en suelo ácido, rosado en neutro", () => {
    const blue = G.hydrangea({ ph: 4.5 }).look(latte).blooms![0], pink = G.hydrangea({ ph: 6.5 }).look(latte).blooms![0];
    for (const pal of ["mocha", "latte"] as const) {
      const b = lab((corolla(blue)[0].color as Record<string, string>)[pal]), p = lab((corolla(pink)[0].color as Record<string, string>)[pal]);
      // b* más negativo (más azul) y a* menor (menos rojo)
      expect(b[2]).toBeLessThan(p[2]);
      expect(b[1]).toBeLessThan(p[1]);
    }
  });
});
