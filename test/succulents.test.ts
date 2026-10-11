/* t5: suculentas. La hoja carnosa (geometría, caras según hacia dónde mira, dibujo propio de
 * cada especie, colores) y las especies (la roseta proyectada se pinta de atrás hacia
 * adelante, el jade lleva las hojas en las puntas, las colas cuelgan del borde) sin que nada
 * entre al macetero ni a la tarjeta, con viento y con una tarjeta que baja encima. */

import { describe, expect, it } from "vitest";
import { toHsl } from "../src/core/color";
import { penetration, penetration3 } from "../src/core/geom";
import { rng } from "../src/core/rng";
import type { DomWorld, Solid } from "../src/dom";
import { FLESH_PX, buildLeaf, inPoly } from "../src/leaves/build";
import { fleshShades, fleshTone } from "../src/leaves/fleshy";
import { LEAVES, type LeafName, type LeafSpec } from "../src/leaves/spec";
import { Wind } from "../src/physics/wind";
import { Plant, potDepth } from "../src/plant";
import { latte, mocha, monochrome } from "../src/render/palette";
import type { Species } from "../src/species/types";
import { agave, aloe, burrosTail, cooperi, echeveria, haworthia, jade, lithops, pearls } from "../src/species/succulent";
import { tracked } from "./helpers";

type Pt = [number, number];
const pts = (a: Float32Array): Pt[] => Array.from({ length: a.length / 2 }, (_, i) => [a[i * 2], a[i * 2 + 1]] as Pt);
const FLESHY: LeafName[] = ["echeveria", "aloe", "haworthia", "cooperi", "agave", "jade", "sedum", "pearl", "lithops"];
const spec = (n: LeafName) => LEAVES[n] as LeafSpec;
const DT = 1 / 60;
const idle = (_x: number, _y: number, out: Float32Array | number[]) => { out[0] = 0; out[1] = 0; };
const world = (solids: Solid[]) => ({ solids, docW: 1400, docH: 1400, layoutVersion: 0 }) as unknown as DomWorld;

const SPECIES: [string, () => Species][] = [
  ["echeveria", () => echeveria()], ["aloe", () => aloe()], ["haworthia", () => haworthia()], ["cooperi", () => cooperi()],
  ["agave", () => agave({ size: 140 })], ["jade", () => jade()], ["burrosTail", () => burrosTail()], ["pearls", () => pearls()],
  ["lithops", () => lithops()],
];

/** Cuánto se meten las hojas (todas sus sondas) y los nodos libres en algún sólido. */
function worst(p: Plant, solids: Solid[], skipInside = false) {
  const v = p.view!, b = v.bend, L = v.leaves;
  let w = 0;
  // en 3D, como el jardín: un macetero tiene fondo y delante de él puede colgar algo
  for (let i = 0; i < b.n; i++) if (!b.pinned[i]) for (const s of solids) w = Math.max(w, penetration3(b.x[i], b.y[i], b.z[i], s, 0));
  const S = L.set;
  for (let i = 0; i < S.count; i++) {
    const k = S.node[i];
    if (skipInside && solids.some((s) => penetration3(b.x[k], b.y[k], b.z[k], s, 0) > 0)) continue;
    // las sondas, en 3D (las mismas que mide el jardín)
    L.probes(i, b, (x, y, z) => { for (const s of solids) w = Math.max(w, penetration3(x, y, z, s, 0)); });
  }
  return w;
}

describe("la hoja carnosa", () => {
  it.each(FLESHY)("%s: no tiene agujeros ni mordidas de una lámina, ni siendo vieja", (n) => {
    for (let seed = 1; seed <= 12; seed++) {
      const g = buildLeaf({ ...spec(n), defects: 1.5 }, rng(seed), { size: 60, age: 1, maturity: 0.5, width: 1 });
      expect(g.holes.length).toBe(0);
    }
  });

  it.each(FLESHY)("%s: tiene caras y canto desde 5 px, adentro de su silueta", (n) => {
    for (let seed = 1; seed <= 6; seed++) for (const size of [8, 30, 80]) {
      const g = buildLeaf(spec(n), rng(seed * 13 + size), { size, age: (seed % 3) / 2, maturity: (seed % 4) / 3, width: 1 });
      expect(g.detailed).toBe(size >= FLESH_PX);
      const F = g.flesh!;
      expect(F).toBeTruthy();
      const o = pts(g.outline);
      // el canto corre por dentro de la hoja (salvo en la base y el ápice, donde la toca)
      for (const rim of F.rim) {
        const r = pts(rim);
        for (const p of r) { expect(Number.isFinite(p[0])).toBe(true); expect(Number.isFinite(p[1])).toBe(true); }
        const inner = r.slice(Math.floor(r.length * 0.2), Math.ceil(r.length * 0.75));
        const inside = inner.filter((p) => inPoly(p, o)).length;
        // con dientes, mordidas o el contorno simplificado de una hoja chica, algún punto
        // puede caer justo afuera: el canto se dibuja recortado a la silueta
        expect(inside / inner.length, `${n} ${size}`).toBeGreaterThan(0.75);
      }
    }
  });

  it("la cara que se ve sale de `maturity`: desde arriba, el canto va junto al borde de abajo", () => {
    const at = (face: number) => {
      const g = buildLeaf(spec("echeveria"), rng(4), { size: 40, age: 0.5, maturity: face, width: 1 });
      // con la cara de arriba a la izquierda (v < 0), el borde de abajo es el de v > 0
      const r = pts(g.flesh!.rim[0]);
      return r.reduce((s, p) => s + p[1], 0) / r.length;
    };
    expect(at(1)).toBeGreaterThan(0.03);
    expect(at(0)).toBeLessThan(-0.03);
    expect(Math.abs(at(0.5))).toBeLessThan(0.02);
  });

  it("cada especie trae su dibujo: dientes, espina, huella, bandas, ventanas, borde, pruina y punta roja", () => {
    const g = (n: LeafName, age = 0.5, seed = 2) => buildLeaf(spec(n), rng(seed), { size: 80, age, maturity: 0.7, width: 1 }).flesh!;
    expect(g("aloe").teeth.length).toBeGreaterThan(6);
    expect(g("agave").teeth.length).toBeGreaterThan(6);
    expect(g("agave").spine).not.toBeNull();
    expect(g("agave").imprint).not.toBeNull();
    expect(g("haworthia").dots.length).toBeGreaterThan(20);
    expect(g("cooperi").window).not.toBeNull();
    expect(g("cooperi").striae.length).toBeGreaterThanOrEqual(3);
    expect(g("pearl").moon).not.toBeNull();
    expect(g("lithops").window).not.toBeNull();
    expect(g("lithops").marks.length + g("lithops").striae.length).toBeGreaterThan(2);
    expect(g("jade").rimW).toBeGreaterThan(0);
    expect(g("echeveria").bloomBase).not.toBeNull();
    // la punta roja: más en las hojas viejas (las de afuera) que en las nuevas
    let old = 0, young = 0;
    for (let s = 0; s < 20; s++) { old += g("echeveria", 1, s).blush.length; young += g("echeveria", 0, s).blush.length; }
    expect(old).toBeGreaterThan(young);
    // las manchas del aloe: más en las jóvenes
    let sOld = 0, sYoung = 0;
    for (let s = 0; s < 20; s++) { sOld += g("aloe", 1, s).dots.length; sYoung += g("aloe", 0, s).dots.length; }
    expect(sYoung).toBeGreaterThan(sOld);
  });

  it("misma semilla, misma hoja carnosa", () => {
    const a = buildLeaf(spec("agave"), rng(9), { size: 70, age: 0.6, maturity: 0.4, width: 1 }).flesh!;
    const b = buildLeaf(spec("agave"), rng(9), { size: 70, age: 0.6, maturity: 0.4, width: 1 }).flesh!;
    expect(Array.from(a.top[0])).toEqual(Array.from(b.top[0]));
    expect(a.teeth.length).toBe(b.teeth.length);
  });

  it.each([mocha, latte])("la cara de arriba es más clara que la quilla, y cada especie tiene su color ($name)", (p) => {
    const bodies = ["echeveria", "aloe", "haworthia", "cooperi", "agave", "jade", "sedum", "pearl", "lithops"] as const;
    expect(new Set(bodies.map((b) => fleshTone(p, b))).size).toBe(bodies.length);
    for (const b of bodies) {
      const s = spec(b === "pearl" ? "pearl" : b === "sedum" ? "sedum" : b);
      const sh = fleshShades(fleshTone(p, b), s.fleshy!, p);
      expect(toHsl(sh.top).l).toBeGreaterThan(toHsl(sh.keel).l);
      expect(toHsl(sh.rim).l).toBeGreaterThan(toHsl(sh.keel).l);
    }
  });

  it("una paleta de un solo color sigue siendo de un color", () => {
    const ink = monochrome("#333333");
    expect(fleshTone(ink, "blush")).toBe("#333333");
    expect(fleshTone(ink, "echeveria")).toBe("#333333");
  });
});

describe("las especies", () => {
  it("la roseta se proyecta: afuera hojas abiertas y viejas, al centro erguidas, de atrás hacia adelante", () => {
    const p = new Plant(echeveria({ flower: false }), { on: "x" }, 3);
    const card = tracked({ x: 100, y: 600, w: 400, h: 100 });
    p.anchor = card;
    p.grow(world([{ ...card, ref: card, glyph: -1 }]), 0, mocha, true);
    const S = p.view!.sk.leaves;
    expect(S.count).toBe(36);
    let outer = 0, inner = 0, nOuter = 0, nInner = 0;
    let backIdx = 0, nBack = 0, frontIdx = 0, nFront = 0;
    for (let i = 0; i < S.count; i++) {
      const a = Math.abs(S.angle[i]);
      if (S.age[i] > 0.8) { outer += a; nOuter++; }
      if (S.age[i] < 0.2) { inner += a; nInner++; }
      // `maturity` es la cara que se ve: la de arriba en las de atrás, la quilla adelante
      if (S.maturity[i] > 0.6) { backIdx += i; nBack++; }
      if (S.maturity[i] < 0.4) { frontIdx += i; nFront++; }
    }
    expect(outer / nOuter).toBeGreaterThan(1.0);
    expect(inner / nInner).toBeLessThan(0.6);
    expect(nBack).toBeGreaterThan(3);
    expect(nFront).toBeGreaterThan(3);
    expect(backIdx / nBack).toBeLessThan(frontIdx / nFront);
  });

  it("el jade tiene un tronco grueso y las hojas solo en las puntas, en pares", () => {
    const p = new Plant(jade({ height: 120 }), { on: "x" }, 5);
    const card = tracked({ x: 100, y: 600, w: 400, h: 100 });
    p.anchor = card;
    p.grow(world([{ ...card, ref: card, glyph: -1 }]), 0, mocha, true);
    const sk = p.view!.sk;
    expect(sk.radius[0]).toBeGreaterThanOrEqual(120 / 16);
    const kids = new Int32Array(sk.count);
    for (let i = 0; i < sk.count; i++) if (sk.parent[i] >= 0) kids[sk.parent[i]]++;
    // distancia de cada nodo a la punta más cercana que cuelga de él (los padres van antes)
    const dist = new Float64Array(sk.count).fill(Infinity);
    for (let i = sk.count - 1; i >= 0; i--) {
      if (kids[i] === 0) dist[i] = 0;
      const p = sk.parent[i];
      if (p >= 0) dist[p] = Math.min(dist[p], dist[i] + 1);
    }
    const tips = Array.from(kids).filter((k, i) => k === 0 && sk.parent[i] >= 0).length;
    // una copa, no cuatro varas: muchas puntas
    expect(tips).toBeGreaterThanOrEqual(12);
    const S = sk.leaves;
    expect(S.count).toBeGreaterThan(40);
    expect(S.count % 2).toBe(0);
    for (let i = 0; i < S.count; i++) expect(dist[S.node[i]]).toBeLessThanOrEqual(3);
  });

  it.each([["aloe", () => aloe()], ["haworthia", () => haworthia()], ["cooperi", () => cooperi()], ["lithops", () => lithops()]] as const)(
    "%s: sus hojas de abajo salen de la tierra, sin un palito que asome bajo ellas", (_n, make) => {
      const card = tracked({ x: 200, y: 700, w: 300, h: 120 });
      const p = new Plant(make(), { on: "x", pot: "bowl" }, 3);
      p.anchor = card;
      const box = p.frame()!;
      p.grow(world([{ ...card, ref: card, glyph: -1 }, { ...box, ref: card, glyph: -2, span: [box.x - card.x, box.w] }]), 0, mocha, true);
      const b = p.view!.bend, S = p.view!.sk.leaves;
      let low = Infinity;
      for (let i = 0; i < S.count; i++) low = Math.min(low, box.y - b.y[S.node[i]]);
      expect(low).toBeGreaterThanOrEqual(0);
      expect(low).toBeLessThanOrEqual(2);
    });

  it.each(SPECIES)("%s en un macetero: nace de la tierra y nada entra al macetero ni a la tarjeta, con viento", (_n, make) => {
    const card = tracked({ x: 200, y: 700, w: 300, h: 120 });
    const p = new Plant(make(), { on: "x", pot: "terracotta" }, 7);
    p.anchor = card;
    const box = p.frame()!;
    const solids: Solid[] = [{ ...card, ref: card, glyph: -1 }, { ...box, ref: card, glyph: -2, span: [box.x - card.x, box.w] }];
    p.grow(world(solids), 0, mocha, true);
    const b = p.view!.bend;
    let roots = 0;
    for (let i = 0; i < b.n; i++) if (b.pinned[i]) {
      roots++;
      // sobre la tierra: una roseta que nace de ella levanta su clavo lo que sus hojas se
      // extienden hacia atrás (plant.ts), un par de px a lo más
      expect(b.y[i]).toBeLessThanOrEqual(box.y + 1e-3);
      expect(b.y[i]).toBeGreaterThan(box.y - 3);
      expect(b.x[i]).toBeGreaterThan(box.x);
      expect(b.x[i]).toBeLessThan(box.x + box.w);
    }
    expect(roots).toBeGreaterThan(0);
    expect(worst(p, solids)).toBe(0);
    const wind = new Wind(4, { strength: 2.5 });
    let w = 0;
    for (let k = 0; k < 240; k++) {
      wind.advance(DT);
      p.step(DT, k * DT, wind, world(solids), [], null, idle);
      if (k % 20 === 19) w = Math.max(w, worst(p, solids));
    }
    expect(w).toBe(0);
  });

  // desde el 11-oct-2026 el macetero tiene fondo (garden.ts, potDepth) y lo que cuelga cae a su
  // alrededor: por los costados y, si el macetero no está contra la pared, por delante y por detrás
  it.each([["burrosTail", () => burrosTail({ length: 150 })], ["pearls", () => pearls({ length: 150 })]] as const)("%s colgado cuelga alrededor del macetero, más abajo que él", (_n, make) => {
    for (const z of [undefined, "free"] as const) {
      // tres semillas: una de cada cinco colas es nueva y corta, y con seis colas una semilla sola puede salir casi pelada
      let below = 0, sides = 0, front = 0, back = 0;
      for (const seed of [4, 5, 6]) {
        const rail = tracked({ x: 200, y: 100, w: 300, h: 8 });
        const p = new Plant(make(), { on: "x", edge: "bottom", pot: { shape: "terracotta", hang: 40 }, z }, seed);
        p.anchor = rail;
        const box = p.frame()!;
        const potSolid = (): Solid => ({ ...box, ...potDepth(p.potView()!, 0), ref: rail, glyph: -2, span: [box.x - rail.x, box.w] });
        const solids: Solid[] = [{ ...rail, ref: rail, glyph: -1 }, potSolid()];
        p.grow(world(solids), 0, mocha, true);
        solids[1] = potSolid();
        const b = p.view!.bend, pz = p.baseZ(), r = box.w / 2;
        for (let i = 0; i < b.n; i++) {
          if (b.y[i] > box.y + box.h) below++;
          if (b.x[i] < box.x || b.x[i] > box.x + box.w) sides++;
          if (b.z[i] > pz + r) front++;
          if (b.z[i] < pz - r) back++;
        }
        expect(worst(p, solids), `${z} ${seed}`).toBe(0);
      }
      expect(below, `${z}`).toBeGreaterThan(20);
      expect(sides, `${z}`).toBeGreaterThan(30);
      if (z === "free") { expect(front, z).toBeGreaterThan(15); expect(back, z).toBeGreaterThan(15); }
    }
  });

  it("una tarjeta que baja sobre una echeveria y un agave: las hojas se apoyan, no entran", () => {
    for (const make of [() => echeveria({ flower: false }), () => agave({ size: 120 })]) {
      const shelf = tracked({ x: 200, y: 700, w: 300, h: 40 });
      const p = new Plant(make(), { on: "x" }, 11);
      p.anchor = shelf;
      const solids: Solid[] = [{ ...shelf, ref: shelf, glyph: -1 }];
      p.grow(world(solids), 0, mocha, true);
      // baja hasta 12 px sobre el eje de la roseta: las hojas tienen que acostarse
      const top = Math.min(...Array.from(p.view!.bend.y));
      const card = tracked({ x: 280, y: top - 130, w: 160, h: 40 });
      const wind = new Wind(2, { strength: 0.8 });
      let w = 0;
      for (let k = 0; k < 300; k++) {
        card.y = top - 130 + Math.min(k, 150) * ((130 - 52) / 150);
        const all: Solid[] = [...solids, { ...card, ref: card, glyph: -1 }];
        wind.advance(DT);
        p.step(DT, k * DT, wind, world(all), [], null, idle);
        if (k % 10 === 9) {
          // una hoja cuyo nodo quedó adentro no cuenta (eso es de las ramas, que se miden aparte)
          w = Math.max(w, worst(p, all, true));
        }
      }
      expect(w).toBe(0);
    }
  });

  it("misma semilla, misma planta", () => {
    for (const [, make] of SPECIES) {
      const grow = () => { const p = new Plant(make(), { on: "x" }, 21); p.anchor = tracked({ x: 0, y: 500, w: 300, h: 50 }); p.grow(world([]), 0, mocha, true); return p.view!.sk; };
      const a = grow(), b = grow();
      expect(Array.from(a.x)).toEqual(Array.from(b.x));
      expect(Array.from(a.leaves.angle)).toEqual(Array.from(b.leaves.angle));
    }
  });
});
