/* Tallos: la curva elástica (elastica.ts) y las especies nuevas de foliage.ts. */

import { describe, expect, it } from "vitest";
import { penetration, segmentHitsAny } from "../src/core/geom";
import { rng } from "../src/core/rng";
import type { DomWorld, Solid } from "../src/dom";
import { Wind } from "../src/physics/wind";
import { Plant } from "../src/plant";
import { mocha } from "../src/render/palette";
import { clearTurn, elastica, varied } from "../src/species/elastica";
import { areca, bostonFern, kentia, orchid, peaceLily, rubberPlant, sansevieria, spiderPlant, strelitzia, zamioculcas } from "../src/species/foliage";
import { grass } from "../src/species/meadow";
import type { Species } from "../src/species/types";
import { GROUND, context, growIn, tracked } from "./helpers";

const DT = 1 / 60;
const world = (solids: Solid[]) => ({ solids, docW: 1400, docH: 1200, layoutVersion: 0 }) as unknown as DomWorld;

describe("la curva elástica", () => {
  it("se endereza: la inclinación de la base se pierde como e^(−s/Lc), y sin enderezarse no cambia", () => {
    const phi = elastica(40, { lean: 0.8, settle: 0.2, sag: 0 });
    for (const k of [5, 15, 30]) expect(phi[k]).toBeCloseTo(0.8 * Math.exp(-((k + 0.5) / 40) / 0.2), 6);
    expect(phi[39]).toBeLessThan(0.01);
    const straight = elastica(10, { lean: 0.3, settle: Infinity, sag: 0 });
    for (const a of straight) expect(a).toBeCloseTo(0.3, 9);
  });

  it("un tallo vertical no cede a su peso; uno inclinado sí, más cuanto más peso", () => {
    for (const a of elastica(20, { lean: 0, settle: Infinity, sag: 3, load: 1 })) expect(Math.abs(a)).toBeLessThan(1e-9);
    let prev = 0.5;
    for (const sag of [0.3, 1, 2]) {
      const tip = elastica(20, { lean: 0.5, settle: Infinity, sag })[19];
      expect(tip).toBeGreaterThan(prev);
      prev = tip;
    }
  });

  it("`sag` es lo que baja la punta de un tallo horizontal, con poco peso", () => {
    const phi = elastica(60, { lean: Math.PI / 2, settle: Infinity, sag: 0.05, taper: 0.6 });
    expect(phi[59] - Math.PI / 2).toBeGreaterThan(0.04);
    expect(phi[59] - Math.PI / 2).toBeLessThan(0.06);
  });

  it("la punta vuelve hacia la luz: la S", () => {
    const e = { lean: 0.6, settle: Infinity, sag: 1.2, load: 0.8 };
    const plain = elastica(30, e), s = elastica(30, { ...e, lift: 0.8, liftFrom: 0.5 });
    expect(s[29]).toBeLessThan(plain[29] * 0.4);
    // la base no cambia: la S es baja por el peso y arriba por la luz
    expect(s[3]).toBeCloseTo(plain[3], 9);
    // y la curvatura cambia de signo
    let up = false, down = false;
    for (let k = 1; k < 30; k++) { if (s[k] > s[k - 1] + 1e-6) up = true; if (s[k] < s[k - 1] - 1e-6) down = true; }
    expect(up && down).toBe(true);
  });

  it("cada brote con su azar, y la misma semilla da la misma curva", () => {
    const e = { lean: 0.5, settle: 0.6, sag: 1 };
    const a = varied(e, rng(3)), b = varied(e, rng(3)), c = varied(e, rng(4));
    expect(a).toEqual(b);
    expect(a.lean).not.toBe(c.lean);
    for (const k of ["lean", "settle", "sag"] as const) {
      expect(a[k] / e[k]).toBeGreaterThanOrEqual(0.7);
      expect(a[k] / e[k]).toBeLessThanOrEqual(1.3);
    }
  });

  it("un tallo que cae sobre un borde se apoya: gira lo mínimo para no cruzarlo", () => {
    const box = { x: 0, y: 10, w: 100, h: 50 };
    expect(clearTurn(50, 0, -Math.PI / 2, 8, 1, [box])).toBe(0);
    const d = clearTurn(50, 5, Math.PI / 2, 8, -1, [box]);
    expect(d).toBeGreaterThan(0);
    const a = Math.PI / 2 + d;
    expect(segmentHitsAny(50, 5, 50 + Math.cos(a) * 8, 5 + Math.sin(a) * 8, [box], 1.5)).toBe(false);
  });

  it("el pasto: la base sube derecha y las hojas largas se arquean más que las cortas", () => {
    const tipTurn = (h: number) => {
      const { grown } = growIn(grass({ height: h, lean: 0.15 }), context(GROUND, 0, 0.5, [GROUND], 11));
      const sk = grown.skeleton;
      let sum = 0, n = 0;
      for (let i = 1; i < sk.count; i++) {
        const p = sk.parent[i];
        if (p < 0 || sk.parent[p] < 0) continue;
        if (i + 1 < sk.count && sk.parent[i + 1] === i) continue; // solo puntas
        const g = sk.parent[p];
        const a = Math.atan2(sk.y[i] - sk.y[p], sk.x[i] - sk.x[p]), b = Math.atan2(sk.y[p] - sk.y[g], sk.x[p] - sk.x[g]);
        sum += Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))); n++;
      }
      return sum / n;
    };
    expect(tipTurn(110)).toBeGreaterThan(tipTurn(26) * 2);
  });
});

const NEW: [string, () => Species][] = [
  ["sansevieria", () => sansevieria()], ["spiderPlant", () => spiderPlant()], ["areca", () => areca()], ["kentia", () => kentia()],
  ["zamioculcas", () => zamioculcas()], ["strelitzia", () => strelitzia()], ["rubberPlant", () => rubberPlant()],
  ["peaceLily", () => peaceLily()], ["orchid", () => orchid()], ["bostonFern", () => bostonFern()],
];

describe("especies nuevas", () => {
  it("crecen de la tierra de su macetero, con hojas, sin nodos ni tramos dentro de un div", () => {
    const pot = { x: 600, y: 760, w: 62, h: 80 };
    const solids = [GROUND, pot];
    for (const [name, make] of NEW) {
      const { grown } = growIn(make(), context(pot, 0, 0.5, solids, 5));
      const sk = grown.skeleton;
      expect(sk.leaves.count, name).toBeGreaterThan(4);
      for (const p of grown.pins) {
        expect(sk.y[p.node], name).toBeCloseTo(pot.y, 3);
        expect(sk.x[p.node], name).toBeGreaterThanOrEqual(pot.x);
        expect(sk.x[p.node], name).toBeLessThanOrEqual(pot.x + pot.w);
      }
      const roots = new Set(grown.pins.map((q) => q.node));
      for (let i = 0; i < sk.count; i++) {
        for (const s of solids) expect(penetration(sk.x[i], sk.y[i], s, 0), name).toBe(0);
        if (roots.has(sk.parent[i])) continue;
        const p = sk.parent[i];
        // el primer tramo nace sobre el borde, y tocarlo no es cruzarlo
        if (p >= 0) expect(segmentHitsAny(sk.x[p], sk.y[p], sk.x[i], sk.y[i], solids, 0), name).toBe(false);
      }
      // la misma semilla, la misma planta
      const again = growIn(make(), context(pot, 0, 0.5, solids, 5)).grown.skeleton;
      expect(Array.from(again.x), name).toEqual(Array.from(sk.x));
    }
  });

  it("las que tienen flor la tienen: espatas, la cresta de la Strelitzia, la vara de la orquídea", () => {
    const pot = { x: 600, y: 760, w: 62, h: 80 };
    const tones = (sp: Species) => new Set(growIn(sp, context(pot, 0, 0.5, [GROUND, pot], 5)).grown.skeleton.tone);
    expect(tones(strelitzia()).has(3)).toBe(true); // sépalos naranjos
    // la espata y el espádice, desde el motor de flores: una flor con genoma por vara
    const pl = growIn(peaceLily(), context(pot, 0, 0.5, [GROUND, pot], 5)).grown.skeleton.flowers;
    expect(pl.count).toBeGreaterThan(0);
    expect(pl.genome[0]).toBeLessThan(2);
    expect(tones(rubberPlant()).has(2)).toBe(true); // estípula
    const o = growIn(orchid({ spikes: 1 }), context(pot, 0, 0.5, [GROUND, pot], 5)).grown.skeleton;
    expect(o.flowers.count).toBeGreaterThan(5);
    // la vara sube derecha y se arquea: la última flor queda a un lado de la base
    const last = o.flowers.node[o.flowers.count - 1];
    expect(Math.abs(o.x[last] - (pot.x + pot.w / 2))).toBeGreaterThan(25);
  });

  it("la Sansevieria queda erguida y la cinta y el helecho de Boston cuelgan bajo el borde", () => {
    const pot = { x: 600, y: 700, w: 62, h: 80 };
    const ctx = () => context(pot, 0, 0.5, [GROUND, pot], 9);
    const s = growIn(sansevieria(), ctx()).grown.skeleton;
    for (let i = 0; i < s.leaves.count; i++) expect(Math.abs(s.leaves.angle[i])).toBeLessThan(0.75);
    for (const sp of [spiderPlant(), bostonFern()]) {
      const sk = growIn(sp, ctx()).grown.skeleton;
      let below = 0;
      for (let i = 0; i < sk.count; i++) if (sk.y[i] > pot.y + 15) below++;
      expect(below, sp.kind).toBeGreaterThan(5);
    }
  });

  it("en maceta, con viento fuerte, ninguna entra al macetero ni a la tarjeta", () => {
    for (const [name, make] of NEW) {
      const card = tracked({ x: 100, y: 600, w: 300, h: 120 });
      const p = new Plant(make(), { on: "x", pot: "terracotta" }, 3);
      p.anchor = card;
      const box = p.frame()!;
      const solids: Solid[] = [{ ...card, ref: card, glyph: -1 }, { ...box, ref: card, glyph: -2, span: [box.x - card.x, box.w] }];
      p.grow(world(solids), 0, mocha, true);
      const b = p.view!.bend;
      const wind = new Wind(4, { strength: 2.5 });
      for (let k = 0; k < 240; k++) { wind.advance(DT); p.step(DT, k * DT, wind, world(solids), [], null, (_x: number, _y: number, out: Float32Array | number[]) => { out[0] = 0; out[1] = 0; }); }
      for (let i = 0; i < b.n; i++) if (!b.pinned[i]) for (const s of solids) expect(penetration(b.x[i], b.y[i], s, 0), name).toBe(0);
    }
  });
});

/* Revisión: lo que se vio mal en el navegador y se corrigió. */
describe("revisión de t3", () => {
  const pot = { x: 600, y: 700, w: 62, h: 80 };
  const ctx = (seed = 5) => context(pot, 0, 0.5, [GROUND, pot], seed);
  /** Alto (desde la tierra) y ancho de una planta, contando las puntas de las hojas. */
  const box = (sp: Species, seed = 5) => {
    const sk = growIn(sp, ctx(seed)).grown.skeleton, L = sk.leaves;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity;
    const see = (x: number, y: number) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); };
    for (let i = 0; i < sk.count; i++) see(sk.x[i], sk.y[i]);
    for (let k = 0; k < L.count; k++) {
      const n = L.node[k], p = sk.parent[n];
      const a = (p < 0 ? -Math.PI / 2 : Math.atan2(sk.y[n] - sk.y[p], sk.x[n] - sk.x[p])) + L.angle[k];
      see(sk.x[n] + Math.cos(a) * L.length[k], sk.y[n] + Math.sin(a) * L.length[k]);
    }
    return { w: x1 - x0, h: pot.y - y0 };
  };

  it("las palmeras son matas altas, no helechos: alto de al menos 0,4 veces el ancho y 0,65 del alto pedido", () => {
    // antes: kentia de 486 × 125 px con height 250, areca de 349 × 149 con 230
    for (const [sp, H] of [[kentia(), 250], [areca(), 230]] as const) for (const seed of [5, 9]) {
      const { w, h } = box(sp, seed);
      expect(h / w, sp.kind).toBeGreaterThan(0.4);
      expect(h, sp.kind).toBeGreaterThan(0.65 * H);
    }
  });

  it("lo que se apoya en el borde no corta la esquina del macetero (40 semillas, dos macetas)", () => {
    // antes: frondas y estolones que rozaban la tierra cruzaban la esquina del macetero
    for (const make of [bostonFern, spiderPlant, orchid]) for (const p of [{ x: 600, y: 760, w: 62, h: 80 }, { x: 600, y: 760, w: 40, h: 30 }]) for (let seed = 1; seed <= 40; seed++) {
      const solids = [GROUND, p];
      const { skeleton: sk, pins } = make().grow(context(p, 0, 0.5, solids, seed));
      const roots = new Set(pins.map((q) => q.node));
      for (let i = 0; i < sk.count; i++) {
        const q = sk.parent[i];
        if (q < 0 || roots.has(q)) continue;
        expect(segmentHitsAny(sk.x[q], sk.y[q], sk.x[i], sk.y[i], solids, 0), `${make.name} ${seed}`).toBe(false);
      }
    }
  });

  it("el helecho de Boston es una mata: sus frondas nacen de varias coronas repartidas en la tierra", () => {
    const { grown } = growIn(bostonFern(), ctx());
    const xs = grown.pins.map((p) => grown.skeleton.x[p.node]);
    expect(xs.length).toBeGreaterThan(2);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThan(pot.w * 0.3);
  });

  it("los pecíolos de las rosetas siguen arqueándose (no son rayos rectos) sin doblarse en exceso", async () => {
    const R = await import("../src/species/rosette");
    // giro medio de cada pecíolo, del primer tramo al último, en 3D (desde el 11-oct-2026 los
    // pecíolos salen hacia todos lados: proyectado en la página, uno que viene hacia quien mira y
    // cae parece girar el doble de lo que gira)
    const turn = (sp: Species) => {
      const sk = growIn(sp, ctx()).grown.skeleton, L = sk.leaves;
      const dir = (a: number, b: number) => { const d = [sk.x[a] - sk.x[b], sk.y[a] - sk.y[b], sk.z[a] - sk.z[b]], l = Math.hypot(d[0], d[1], d[2]) || 1; return d.map((v) => v / l); };
      let sum = 0;
      for (let k = 0; k < L.count; k++) {
        let n = L.node[k];
        const d1 = dir(n, sk.parent[n]);
        while (sk.parent[sk.parent[n]] >= 0 && sk.tone[sk.parent[n]] === 1) n = sk.parent[n];
        const d0 = dir(n, sk.parent[n]);
        sum += Math.acos(Math.max(-1, Math.min(1, d0[0] * d1[0] + d0[1] * d1[1] + d0[2] * d1[2])));
      }
      return sum / L.count;
    };
    for (const make of [R.maranta, R.tradescantia, R.begonia, R.pilea, R.peperomia]) {
      const t = turn(make());
      expect(t, make.name).toBeGreaterThan(0.12);
      expect(t, make.name).toBeLessThan(0.6);
    }
  });
});
