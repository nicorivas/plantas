/* Las flores silvestres, chilenas y los prados (f3-silvestres): cada especie y cada variedad florece
 * delante de la pared y fuera de los sólidos, las variedades se distinguen, y lo que hace a cada
 * especie (cuentas, forma, tiempo) está. */

import { describe, expect, it } from "vitest";
import { prismDistance } from "../src/species/twigs";
import { layoutFlower, pieceNow, piecePoint } from "../src/flowers/geometry";
import { paintPiece } from "../src/flowers/paint";
import { flowerStage } from "../src/flowers/phenology";
import type { FlowerSpec } from "../src/flowers/spec";
import { hue } from "../src/flowers/colors";
import * as Wd from "../src/species/wild";
import * as F from "../src/flowers/wild";
import { latte, mocha } from "../src/render/palette";
import type { Species } from "../src/species/types";
import { CARDS, GROUND, SCENE, context, growIn } from "./helpers";

const SPECIES: Record<string, Wd.WildFlower> = {
  poppy: Wd.poppy, daisy: Wd.daisy, dandelion: Wd.dandelion, bellflower: Wd.bellflower, cornflower: Wd.cornflower, clover: Wd.clover,
  alstroemeria: Wd.alstroemeria, ananuca: Wd.ananuca, calceolaria: Wd.calceolaria, chagual: Wd.chagual, pasithea: Wd.pasithea,
};

const corolla = (f: FlowerSpec) => f.whorls.filter((w) => w.organ === "petal" || w.organ === "tepal" || w.organ === "ligule" || w.organ === "stamen");

/** Toda flor delante de la pared y su cabeza fuera de los sólidos. */
function clear(sp: Species, anchor = GROUND, side: 0 | 1 | 2 | 3 = 0, seed = 3) {
  const { grown } = growIn(sp, context(anchor, side, 0.5, SCENE, seed));
  const sk = grown.skeleton, Fl = sk.flowers;
  for (let k = 0; k < sk.count; k++) expect(sk.z[k]).toBeGreaterThanOrEqual(0);
  for (let j = 0; j < Fl.count; j++) {
    const k = Fl.node[j];
    for (const s of SCENE) expect(prismDistance(sk.x[k], sk.y[k], sk.z[k], s)).toBeGreaterThan(Fl.reach[j] * 0.95 - 1);
    expect(sk.z[k] - Fl.reach[j]).toBeGreaterThan(-1);
  }
  return sk;
}

describe("cada especie y cada variedad", () => {
  for (const [name, make] of Object.entries(SPECIES)) {
    it(`${name}: todas sus variedades florecen delante de la pared y fuera de los sólidos`, () => {
      make.varieties.forEach((v, i) => {
        for (const anchor of [CARDS[1], GROUND]) expect(clear(make({ variety: v }), anchor, 0, 3 + i).flowers.count).toBeGreaterThan(0);
      });
    });

    it(`${name}: cada variedad tiene otro color o forma`, () => {
      const look = make.varieties.map((v) => make({ variety: v }).look(latte).blooms![0]);
      const keys = new Set(look.map((f) => JSON.stringify(corolla(f).map((w) => [w.count, w.color, w.petal]))));
      expect(keys.size).toBe(look.length);
    });

    it(`${name}: scale agranda la flor y la vara`, () => {
      const a = growIn(make(), context(GROUND, 0, 0.5, [GROUND], 2)).grown.skeleton;
      const b = growIn(make({ scale: 2 }), context(GROUND, 0, 0.5, [GROUND], 2)).grown.skeleton;
      const top = (sk: typeof a) => Math.min(...Array.from(sk.y));
      expect(GROUND.y - top(b)).toBeGreaterThan(1.6 * (GROUND.y - top(a)));
      expect(Math.max(...b.flowers.size)).toBeGreaterThan(1.6 * Math.max(...a.flowers.size));
    });
  }

  it("copihue: cada variedad florece colgando de la repisa, fuera de los sólidos", () => {
    for (const v of Wd.copihue.varieties) {
      const sk = clear(Wd.copihue({ variety: v }), CARDS[1], 0, 5);
      expect(sk.flowers.count).toBeGreaterThan(2);
      // cuelgan: el eje de cada flor mira hacia abajo de la página
      for (let j = 0; j < sk.flowers.count; j++) {
        const ax = sk.flowers.axis[j * 3 + 1];
        if (!Number.isNaN(ax)) expect(ax).toBeGreaterThan(0.4);
      }
    }
  });

  it("revisión: la flor del copihue choca con la repisa (está a tres tramos o más de un nodo fijo)", () => {
    // la física no choca los nodos a menos de tres tramos de uno fijo: con un pedicelo de un tramo
    // la campana se mecía con el viento hasta 32 px dentro de la repisa
    for (const v of Wd.copihue.varieties) {
      const { grown, pinned } = growIn(Wd.copihue({ variety: v, scale: 1.5 }), context(CARDS[1], 0, 0.5, SCENE, 5));
      const sk = grown.skeleton;
      for (let j = 0; j < sk.flowers.count; j++) {
        let d = 0;
        for (let k = sk.flowers.node[j]; k >= 0 && !pinned[k]; k = sk.parent[k]) d++;
        expect(d).toBeGreaterThanOrEqual(3);
      }
    }
  });
});

describe("lo que hace a cada especie", () => {
  /** Distancia de color CIE76 (Lab). */
  const lab = (hex: string) => {
    const n = parseInt(hex.slice(1), 16);
    const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v > 0.04045 ? ((v + 0.055) / 1.055) ** 2.4 : v / 12.92; });
    const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
    const X = f((r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047), Y = f(r * 0.2126 + g * 0.7152 + b * 0.0722), Z = f((r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883);
    return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)];
  };

  it("amapola: en mocha es roja, no salmón (a* alto y b* positivo, más rojo que la receta del motor)", () => {
    const [L, a, b] = lab(hue(F.POPPY_SCARLET, mocha));
    expect(L).toBeGreaterThan(45);
    expect(a).toBeGreaterThan(40);
    expect(b).toBeGreaterThan(20);
    // la del motor (`#f7a196`) tenía a* ≈ 31
    expect(a).toBeGreaterThan(lab("#f7a196")[1] + 15);
  });

  it("diente de león: sin disco, más de 80 lígulas en espiral; se cierra al marchitarse", () => {
    const L = F.DANDELION.whorls.filter((w) => w.organ === "ligule");
    expect(F.DANDELION.whorls.some((w) => w.organ === "disc")).toBe(false);
    expect(L[0].count).toBeGreaterThan(80);
    expect(L[0].spiral).toBe(true);
    const P = layoutFlower(F.DANDELION, 10, [0, -1, 0], 1).filter((p) => p.whorl === F.DANDELION.whorls.indexOf(L[0]));
    const open = pieceNow(P[0], { grow: 1, e: 1, w: 0, nod: 0 }).ab, shut = pieceNow(P[0], { grow: 1, e: 1, w: 1, nod: 0 }).ab;
    expect(shut).toBeLessThan(open - 0.6);
  });

  it("diente de león: en la misma mata hay flores y relojes, los relojes más altos", () => {
    const sp = Wd.dandelion({ stems: 12 });
    expect(sp.look(latte).blooms!.map((f) => f.name)).toEqual(["diente de león", "reloj de diente de león"]);
    const sk = growIn(sp, context(GROUND, 0, 0.5, [GROUND], 4)).grown.skeleton;
    const by = [0, 1].map((g) => Array.from(sk.flowers.genome).map((x, j) => (x === g ? sk.y[sk.flowers.node[j]] : NaN)).filter((y) => !Number.isNaN(y)));
    expect(by[0].length).toBeGreaterThan(0);
    expect(by[1].length).toBeGreaterThan(0);
    const mean = (a: number[]) => a.reduce((s, v) => s + v, 0) / a.length;
    expect(mean(by[1])).toBeLessThan(mean(by[0]));
  });

  it("reloj: una esfera de aquenios que se van al final (drop)", () => {
    const P = layoutFlower(F.DANDELION_CLOCK, 10, [0, -1, 0], 1).filter((p) => F.DANDELION_CLOCK.whorls[p.whorl].organ === "stamen");
    expect(P.length).toBeGreaterThan(100);
    const angles = P.map((p) => p.aOpen);
    expect(Math.min(...angles)).toBeLessThan(0.3);
    expect(Math.max(...angles)).toBeGreaterThan(2.6);
    expect(P.every((p) => p.fate === 1)).toBe(true);
  });

  it("trébol: al marchitarse solo las florecitas de abajo se doblan (y se ponen pardas)", () => {
    for (const f of Object.values(F.CLOVERS)) {
      const fates = f.whorls.map((w) => w.fate);
      expect(fates[1]).toBe("wither");
      expect(fates.filter((x) => x !== "never").length).toBe(1);
    }
  });

  it("copihue: seis tépalos gruesos y cerosos en campana colgante", () => {
    const f = F.COPIHUES.red;
    const T = f.whorls.filter((w) => w.organ === "tepal");
    expect(T.reduce((a, w) => a + w.count, 0)).toBe(6);
    for (const w of T) {
      expect(w.petal.finish).toBe("wax");
      expect(w.petal.thickness!).toBeGreaterThan(0.025);
      expect(w.angle[1]).toBeLessThan(0.4);
    }
    expect(f.face).toBe("down");
  });

  it("capachito: dos labios, el de abajo una bolsa inflada", () => {
    const C = F.CALCEOLARIAS.yellow.whorls.filter((w) => w.organ === "petal");
    expect(C.length).toBe(2);
    // la bolsa: una pieza soldada que da la vuelta y se cierra (una bola), más grande que la capucha
    const pouch = C.find((w) => w.fuse === 1)!;
    expect(pouch.petal.curl!).toBeLessThan(-3);
    expect(pouch.length).toBeGreaterThan(1.5 * C.find((w) => w !== pouch)!.length);
  });

  it("revisión: la capucha del capachito asoma sobre la bolsa, y la bolsa se ve de su color y con sus puntos", () => {
    const f = F.CALCEOLARIAS.spotted;
    const P = layoutFlower(f, 10, [0, 0, 1], 1);
    const reach = (wi: number) => Math.max(...P.filter((p) => p.whorl === wi).flatMap((p) => {
      const n = pieceNow(p, { grow: 1, e: 1, w: 0, nod: 0 });
      return [0.25, 0.5, 0.75, 1].map((v) => piecePoint(p, n, v, 0, [])[0]);
    }));
    const hood = f.whorls.findIndex((w) => w.organ === "petal" && !w.fuse), bag = f.whorls.findIndex((w) => w.fuse === 1);
    // más cerrada, la capucha quedaba adentro de la bola: el capachito se leía como una baya
    expect(reach(hood)).toBeGreaterThan(reach(bag) + 1.5);
    // lo que se ve de la bolsa es su envés: del color de la flor, no del envés pálido
    expect(f.whorls[bag].back).toBe(f.whorls[bag].color);
    // y los puntos se pintan también en esa cara
    let dots = 0;
    const g = { addColorStop() {} };
    const ctx = new Proxy({} as Record<string, unknown>, {
      get: (_t, k) => (k === "ellipse" ? () => { dots++; } : k === "createLinearGradient" || k === "createRadialGradient" ? () => g : () => {}),
      set: () => true,
    }) as unknown as CanvasRenderingContext2D;
    paintPiece(ctx, f.whorls[bag], mocha, 64, 64, false, 1);
    expect(dots).toBeGreaterThan(20);
    dots = 0;
    paintPiece(ctx, F.COPIHUES.red.whorls[0], mocha, 64, 64, false, 1);
    expect(dots).toBe(0);
  });

  it("revisión: el copihue rojo de mocha es carmesí y no se confunde con el rosado", () => {
    const red = lab(hue(F.COPIHUES.red.whorls[0].color, mocha)), pink = lab(hue(F.COPIHUES.pink.whorls[0].color, mocha));
    expect(red[1]).toBeGreaterThan(55);
    expect(Math.hypot(red[0] - pink[0], red[1] - pink[1], red[2] - pink[2])).toBeGreaterThan(25);
  });

  it("chagual: cada rama de la panícula termina en una punta sin flores", () => {
    const sk = growIn(Wd.chagual(), context(GROUND, 0, 0.5, [GROUND], 3)).grown.skeleton;
    const hasFlower = new Uint8Array(sk.count);
    for (let j = 0; j < sk.flowers.count; j++) hasFlower[sk.flowers.node[j]] = 1;
    // las puntas: nodos sin hijos; muchas no tienen flor ni la tienen sus hijos (son las perchas)
    const kids = new Int32Array(sk.count);
    for (let k = 0; k < sk.count; k++) if (sk.parent[k] >= 0) kids[sk.parent[k]]++;
    let bare = 0;
    for (let k = 0; k < sk.count; k++) if (kids[k] === 0 && !hasFlower[k] && sk.y[k] < GROUND.y - 150) bare++;
    expect(bare).toBeGreaterThanOrEqual(8);
    expect(sk.flowers.count).toBeGreaterThan(50);
  });

  it("alstroemeria y añañuca: umbelas; la añañuca se echa atrás (tépalos más allá de 1 rad al abrir con su curva)", () => {
    expect(Wd.alstroemeria().look(latte).blooms![0].whorls.filter((w) => w.organ === "tepal").length).toBe(2);
    const P = layoutFlower(F.ANANUCAS.fuchsia, 10, [0, -1, 0], 1).filter((p) => F.ANANUCAS.fuchsia.whorls[p.whorl].organ === "tepal");
    const tip = (p: (typeof P)[number]) => { const n = pieceNow(p, { grow: 1, e: 1, w: 0, nod: 0 }); return n.ab + n.curl + n.reflex; };
    for (const p of P) expect(tip(p)).toBeGreaterThan(1.4);
  });

  it("las chilenas y el diente de león: las variedades de un mismo genoma se distinguen en mocha y en latte (ΔE ≥ 10)", () => {
    const sets = [F.COPIHUES, F.ALSTROEMERIAS, F.ANANUCAS, F.CORNFLOWERS, F.POPPIES, F.CALCEOLARIAS, F.BELLFLOWERS];
    for (const set of sets) for (const pal of [mocha, latte]) {
      const cols = Object.values(set).map((f) => hue(corolla(f)[0].color, pal));
      for (let i = 0; i < cols.length; i++) for (let j = i + 1; j < cols.length; j++) {
        const p = lab(cols[i]), q = lab(cols[j]);
        const same = Object.values(set)[i].whorls.length === Object.values(set)[j].whorls.length && JSON.stringify(corolla(Object.values(set)[i]).map((w) => w.petal.pattern)) === JSON.stringify(corolla(Object.values(set)[j]).map((w) => w.petal.pattern));
        if (same) expect(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2])).toBeGreaterThan(10);
      }
    }
  });
});

describe("los prados", () => {
  for (const mix of ["wild", "chilean"] as const) {
    it(`${mix}: muchas especies en manchas, delante de la pared y fuera de los sólidos`, () => {
      const sp = Wd.wildMeadow({ mix });
      const { grown } = growIn(sp, { ...context(GROUND, 0, 0.5, SCENE, 9), span: [0, 1] });
      const sk = grown.skeleton, Fl = sk.flowers;
      expect(Fl.count).toBeGreaterThan(40);
      const used = new Set(Array.from(Fl.genome));
      expect(used.size).toBeGreaterThanOrEqual(Math.min(5, Wd.MEADOWS[mix].length));
      for (let k = 0; k < sk.count; k++) expect(sk.z[k]).toBeGreaterThanOrEqual(0);
      for (let j = 0; j < Fl.count; j++) {
        const k = Fl.node[j];
        for (const s of SCENE) expect(prismDistance(sk.x[k], sk.y[k], sk.z[k], s)).toBeGreaterThan(Fl.reach[j] * 0.95 - 1);
      }
      // en manchas: dos flores vecinas a lo largo del borde son de la misma especie más seguido que al azar
      const order = Array.from({ length: Fl.count }, (_, j) => j).sort((a, b) => sk.x[Fl.node[a]] - sk.x[Fl.node[b]]);
      let same = 0;
      for (let i = 1; i < order.length; i++) if (Fl.genome[order[i]] === Fl.genome[order[i - 1]]) same++;
      const freq = new Map<number, number>();
      for (const g of Fl.genome) freq.set(g, (freq.get(g) ?? 0) + 1);
      const chance = [...freq.values()].reduce((a, n) => a + (n / Fl.count) ** 2, 0);
      expect(same / (order.length - 1)).toBeGreaterThan(chance * 1.3);
    });
  }

  it("wild: amapolas y acianos arriba, trébol y diente de león abajo", () => {
    const sk = growIn(Wd.wildMeadow({ mix: "wild" }), { ...context(GROUND, 0, 0.5, [GROUND], 9), span: [0, 1] }).grown.skeleton;
    const names = Wd.MEADOWS.wild.map((e) => e.flower.name);
    const h = (name: string) => {
      const g = names.indexOf(name);
      const ys = Array.from(sk.flowers.genome).map((x, j) => (x === g ? GROUND.y - sk.y[sk.flowers.node[j]] : NaN)).filter((y) => !Number.isNaN(y));
      return ys.reduce((a, v) => a + v, 0) / Math.max(1, ys.length);
    };
    expect(h("amapola")).toBeGreaterThan(h("trébol blanco") + 30);
    expect(h("aciano")).toBeGreaterThan(h("diente de león") + 25);
  });
});

describe("el tiempo", () => {
  it("la amapola: botón colgante, abierta, y al final suelta los pétalos", () => {
    const T = { birth: 0.2, open: 0.5, dur: 0.1, life: 0.45, wilt: 0.12, period: 0 };
    expect(flowerStage(T, 0.4).nod).toBeGreaterThan(0.5);
    expect(flowerStage(T, 0.7).e).toBe(1);
    expect(flowerStage(T, 1.3).w).toBe(1);
  });
});
