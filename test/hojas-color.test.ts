/* t2: ¿cada especie tiene sus colores y sus venas? Los genomas nuevos se ven distintos
 * entre sí, las venas de contraste contrastan en mocha y en latte, la jerarquía de las
 * venas aparece donde se alcanza a ver, el brote sale de su color, la paleta de un solo
 * color sigue siendo de un color, y las hojas nuevas tampoco entran en los divs. */

import { describe, expect, it } from "vitest";
import { toHsl } from "../src/core/color";
import { penetration } from "../src/core/geom";
import { rng } from "../src/core/rng";
import { buildLeaf } from "../src/leaves/build";
import { shades } from "../src/leaves/draw";
import { LEAVES, type LeafName, type LeafSpec } from "../src/leaves/spec";
import { DEFAULT_LEAF, LeafModel } from "../src/physics/leaves";
import { Wind } from "../src/physics/wind";
import { dressLeaves, leafColor, speciesGreens } from "../src/plant";
import { latte, leafTone, mocha, monochrome } from "../src/render/palette";
import { anthurium, begonia, caladium, coleus, fittonia, maranta, peperomia, tradescantia } from "../src/species/rosette";
import { tree } from "../src/species/tree";
import { GROUND, context, growIn, placePins } from "./helpers";

const NEW: LeafName[] = [
  "fittonia", "fittoniaRed", "maranta", "alocasiaFrydek", "anthurium", "gloriosum", "birkin", "caladium", "begoniaRex",
  "coleus", "tradescantia", "peperomia", "calatheaOrnata", "calatheaOrbifolia", "syngonium",
];
const spec = (n: LeafName) => LEAVES[n] as LeafSpec;

/** Contraste de luminancia WCAG entre dos colores. */
function contrast(a: string, b: string) {
  const lum = (c: string) => {
    const n = parseInt(c.slice(1), 16);
    const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  };
  const x = lum(a), y = lum(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
const hueGap = (a: string, b: string) => { const d = Math.abs(toHsl(a).h - toHsl(b).h) % 360; return Math.min(d, 360 - d); };

describe("color por especie", () => {
  it("hay al menos ocho genomas nuevos y todos tienen color propio o dibujo", () => {
    expect(NEW.length).toBeGreaterThanOrEqual(8);
    for (const n of NEW) expect(spec(n).color?.blade ?? spec(n).pattern).toBeTruthy();
  });

  it.each([mocha, latte])("las especies se ven distintas entre sí ($name)", (p) => {
    // la firma de una especie: su lámina y lo que contrasta encima (vena o dibujo)
    const sig = NEW.map((n) => {
      const s = spec(n), sh = shades(leafTone(p, s.color!.blade!), s, p);
      return `${sh.blade}|${s.color?.vein ? sh.vein2 : ""}|${s.color?.halo ? sh.veinHalo : ""}|${s.pattern ? sh.accent : ""}|${s.pattern ?? ""}`;
    });
    expect(new Set(sig).size).toBe(NEW.length);
    // y las láminas mismas no son un solo verde: al menos ocho colores distintos
    expect(new Set(NEW.map((n) => leafTone(p, spec(n).color!.blade!))).size).toBeGreaterThanOrEqual(8);
  });

  it.each([mocha, latte])("la vena de contraste contrasta con su lámina ($name)", (p) => {
    for (const n of NEW) {
      const s = spec(n);
      if (!s.color?.vein) continue;
      const sh = shades(leafTone(p, s.color.blade!), s, p);
      // por luz, o por tono (una vena roja sobre verde contrasta aunque tenga la misma luz)
      const ok = contrast(sh.vein2, sh.blade) >= 1.5 || hueGap(sh.vein2, sh.blade) >= 60;
      expect(ok, `${n}: ${sh.vein2} sobre ${sh.blade}`).toBe(true);
    }
  });

  it("el brote sale de su color y se pone verde al crecer", () => {
    const s = spec("fittoniaRed");
    const g = leafTone(mocha, s.color!.blade!), bud = leafTone(mocha, s.color!.young!);
    const young = leafColor(g, s, mocha, 0, rng(1)), old = leafColor(g, s, mocha, 1, rng(1));
    expect(hueGap(young, bud)).toBeLessThan(hueGap(old, bud));
  });

  it("una paleta de un solo color sigue siendo de un color", () => {
    const ink = monochrome("#333333");
    for (const n of NEW) {
      const sh = shades(ink.leaves[0], spec(n), ink);
      // lo que sale de un tono con nombre; las venas sin color de contraste se corren
      // del color de la hoja, como siempre
      const keys = ["blade", "accent", "accent2", "edge", "zone", "veinHalo", ...(spec(n).color?.vein ? ["vein"] : [])] as const;
      for (const k of keys) expect(sh[k as keyof typeof sh], `${n}.${k}`).toBe("#333333");
    }
  });

  it("los verdes de una especie se reparten cerca de su tono", () => {
    const t = leafTone(mocha, "deep");
    const gs = speciesGreens(t, rng(3));
    expect(new Set(gs).size).toBe(4);
    for (const c of gs) expect(Math.abs(toHsl(c).l - toHsl(t).l)).toBeLessThan(0.12);
  });

  it("si la especie pide sus colores, no se usa el color del genoma", () => {
    const own = ["#ff0000", "#ff0000", "#ff0000", "#ff0000"];
    const sp = fittonia({ colors: { leaves: own } });
    const { grown } = growIn(sp, context(GROUND, 0, 0.5, [GROUND]));
    const m = new LeafModel(grown.skeleton.leaves, { ...DEFAULT_LEAF }, rng(1));
    dressLeaves(m, sp.look(mocha), mocha, 4);
    for (const c of m.colors) expect(toHsl(c).h < 30 || toHsl(c).h > 330).toBe(true);
  });
});

describe("venas", () => {
  it("la fitonia grande tiene reticulado, arcos y vena marginal; la chica, solo el nervio", () => {
    const big = buildLeaf(spec("fittonia"), rng(2), { size: 120, age: 0.5, maturity: 1, width: 1 });
    expect(big.veins3.length).toBeGreaterThan(20);
    expect(big.veins.length).toBeGreaterThanOrEqual(12 + 10 + 2); // secundarias, arcos y marginal
    const small = buildLeaf(spec("fittonia"), rng(2), { size: 16, age: 0.5, maturity: 1, width: 1 });
    expect(small.veins3.length).toBe(0);
    expect(small.veins.length).toBe(0);
    expect(small.midrib.length).toBeGreaterThan(0);
  });

  it("las palmeadas de perfil y las acródromas tienen primarias", () => {
    const a = buildLeaf(spec("anthurium"), rng(4), { size: 90, age: 0.6, maturity: 1, width: 1 });
    expect(a.veins1.length).toBe(6);
    const p = buildLeaf(spec("peperomia"), rng(4), { size: 60, age: 0.6, maturity: 1, width: 1 });
    // 10 acródromas y la que baja del punto peltado a la base
    expect(p.veins1.length).toBe(11);
    for (const v of [...a.veins1, ...p.veins1]) for (const x of v) expect(Number.isFinite(x)).toBe(true);
  });

  it("el dibujo es determinista con la semilla y distinto entre hojas", () => {
    const s = spec("begoniaRex");
    const a = buildLeaf(s, rng(9), { size: 80, age: 0.4, maturity: 1, width: 1 });
    const b = buildLeaf(s, rng(9), { size: 80, age: 0.4, maturity: 1, width: 1 });
    const c = buildLeaf(s, rng(10), { size: 80, age: 0.4, maturity: 1, width: 1 });
    const flat = (g: typeof a) => g.patches.flatMap((p) => Array.from(p.poly));
    expect(flat(a)).toEqual(flat(b));
    expect(flat(a)).not.toEqual(flat(c));
    expect(a.patches.some((p) => p.role === "zone")).toBe(true);
    expect(a.patches.filter((p) => p.role === "accent2").length).toBeGreaterThan(5);
  });

  it("cada dibujo deja su marca: rayas, pares, bandas, llama, zonas y franjas", () => {
    const roles = (n: LeafName) => {
      const out = new Set<string>();
      for (let seed = 0; seed < 4; seed++) {
        const g = buildLeaf(spec(n), rng(seed), { size: 80, age: 0.3, maturity: 1, width: 1 });
        for (const p of g.patches) out.add(p.role);
        for (const s of g.strokes) out.add(s.role);
      }
      return out;
    };
    for (const n of ["birkin", "calatheaOrnata", "calatheaOrbifolia", "maranta", "tradescantia"] as LeafName[]) expect(roles(n).has("accent"), n).toBe(true);
    expect(roles("coleus").has("zone")).toBe(true);
    expect(roles("alocasiaFrydek").has("veinHalo")).toBe(true);
    expect(roles("caladium").has("edge")).toBe(true);
  });
});

describe("especies de hoja de color", () => {
  it.each([["fittonia", fittonia], ["maranta", maranta], ["anthurium", anthurium], ["caladium", caladium], ["begonia", begonia], ["peperomia", peperomia], ["coleus", coleus], ["tradescantia", tradescantia]] as const)(
    "%s crece con hojas y ninguna rama entra en el suelo", (_n, make) => {
      const sp = make();
      const { grown, model } = growIn(sp, context(GROUND, 0, 0.5, [GROUND]));
      placePins(grown, model, GROUND);
      model.rebuild([GROUND], []);
      expect(grown.skeleton.leaves.count).toBeGreaterThan(4);
      let worst = 0;
      for (let i = 0; i < model.n; i++) if (!model.pinned[i]) worst = Math.max(worst, penetration(model.x[i], model.y[i], GROUND, 0));
      expect(worst).toBe(0);
    });

  // las peltadas (peperomia, pilea) quedan fuera: su lámina sigue detrás del nodo, y eso lo
  // resuelve la holgura que pone `Plant.grow` (setClearance), que este arnés no usa
  it.each(["anthurium", "begoniaRex", "maranta", "fittonia", "calatheaOrnata"] as const)("ninguna parte de una hoja (%s) entra en un div que se le pone encima", (leaf) => {
    const sp = tree({ height: 260, leaf, leafSize: 28 });
    const { grown, model } = growIn(sp, context(GROUND, 0, 0.3, [GROUND]));
    placePins(grown, model, GROUND);
    model.rebuild([], []);
    const leaves = new LeafModel(grown.skeleton.leaves, { ...DEFAULT_LEAF }, rng(1));
    dressLeaves(leaves, sp.look(mocha), mocha, 9);
    const wind = new Wind(3, { strength: 0.6 });
    const card = { x: 300, y: 380, w: 220, h: 60 };
    const DT = 1 / 60;
    let worst = 0;
    for (let k = 0; k < 500; k++) {
      card.y = 380 + Math.min(k, 200) * 0.6;
      wind.advance(DT);
      model.step(DT, (_i, x, y, o) => wind.at(x, y, o), [card], []);
      leaves.step(DT, k * DT, model, -Math.PI / 2, wind, null, [card], [], rng(k), null);
      const S = grown.skeleton.leaves;
      for (let i = 0; i < S.count; i++) {
        const n = S.node[i];
        if (penetration(model.x[n], model.y[n], card, 0) > 0) continue;
        const P = leaves.geoms[i].probes, a = leaves.angle[i], L = S.length[i], ws = leaves.ws[i];
        for (let q = 0; q < P.length; q += 2) {
          const px = P[q] * L, py = P[q + 1] * L * ws;
          worst = Math.max(worst, penetration(model.x[n] + px * Math.cos(a) - py * Math.sin(a), model.y[n] + px * Math.sin(a) + py * Math.cos(a), card, 0));
        }
      }
    }
    expect(worst).toBe(0);
  });
});

// revisión: lo que se veía mal en la planta y no en el herbario
describe("revisión", () => {
  it("la fitonia en maceta (hojas de 25 a 35 px) ya tiene su red de color", () => {
    const g = buildLeaf(spec("fittonia"), rng(3), { size: 28, age: 0.6, maturity: 1, width: 1 });
    expect(g.veins3.length).toBeGreaterThan(0);
    // una hoja verde sin venas de color no adelanta el reticulado
    const plain = { ...spec("fittonia"), color: undefined };
    expect(buildLeaf(plain, rng(3), { size: 28, age: 0.6, maturity: 1, width: 1 }).veins3.length).toBe(0);
  });

  it("el envés de una lámina oscura de especie no es gris", () => {
    for (const p of [mocha, latte]) for (const n of ["fittonia", "anthurium", "birkin", "gloriosum", "rubber"] as LeafName[]) {
      const s = spec(n);
      const base = speciesGreens(leafTone(p, s.color!.blade!), rng(1))[0];
      const under = shades(base, s, p).under;
      expect(toHsl(under).s).toBeGreaterThan(0.04);
      expect(toHsl(under).l).toBeGreaterThan(toHsl(base).l);
    }
  });

  it("del brote al verde no se pasa por gris (ficus de bronce, fitonia roja)", () => {
    for (const p of [mocha, latte]) for (const n of ["rubber", "fittoniaRed", "anthurium"] as LeafName[]) {
      const s = spec(n);
      const base = leafTone(p, s.color!.blade!);
      for (const age of [0, 0.1, 0.2, 0.3]) expect(toHsl(leafColor(base, s, p, age, rng(7))).s).toBeGreaterThan(0.1);
    }
  });

  it("el pothos neón es más saturado que los verdes de la paleta", () => {
    for (const p of [mocha, latte]) {
      const lime = toHsl(leafTone(p, "lime")).s;
      for (const g of p.leaves) expect(lime).toBeGreaterThan(toHsl(g).s);
    }
  });
});
