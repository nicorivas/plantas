/* Maceteros: dónde quedan, que la planta nazca de su tierra, que sigan a su elemento y
 * que las hojas se apoyen en ellos. */

import { describe, expect, it } from "vitest";
import { penetration, penetration3 } from "../src/core/geom";
import type { DomWorld, Solid } from "../src/dom";
import { DEFAULT_FALL, FallingLeaves } from "../src/physics/leaves";
import { Wind } from "../src/physics/wind";
import { Plant, potDepth } from "../src/plant";
import { POT_FINISHES, POT_SHAPES, type PotShape, buildPot, paintPot, potBox, potColors, potExtent, resolvePot } from "../src/pot";
import { rng } from "../src/core/rng";
import { latte, mocha, monochrome } from "../src/render/palette";
import { calathea, monstera, pilea } from "../src/species/rosette";
import { vine } from "../src/species/vine";
import { tracked } from "./helpers";

const DT = 1 / 60;
const idle = { x: 0, y: 0, vx: 0, vy: 0, active: false };

/** Un mundo de mentira: la planta solo necesita cajas, no un DOM. */
function world(solids: Solid[]): DomWorld {
  return { solids, docW: 1400, docH: 1200, layoutVersion: 0 } as unknown as DomWorld;
}

describe("maceteros", () => {
  it("se apoya sobre el borde de arriba, o cuelga del de abajo, y sigue a su elemento", () => {
    const A = { x: 100, y: 500, w: 300, h: 80 };
    const t = resolvePot("terracotta");
    const on = potBox(A, 0, 0.5, t);
    expect(on.x + on.w / 2).toBe(250);
    expect(on.y + on.h + 5).toBe(A.y); // el plato queda entre el cuerpo y la tarjeta
    const c = resolvePot({ shape: "cone" });
    expect(potBox(A, 0, 0.5, c).y + c.height + c.legs).toBe(A.y); // las patas también
    const hang = resolvePot({ shape: "basket", hang: 60 });
    expect(potBox(A, 2, 0.5, hang).y).toBe(A.y + A.h + 60);
    const moved = potBox({ ...A, x: A.x + 40, y: A.y - 25 }, 0, 0.5, t);
    expect(moved.x - on.x).toBe(40);
    expect(moved.y - on.y).toBe(-25);
  });

  it("la planta nace de la tierra en varios brotes, nada entra al macetero, y se va con él", () => {
    const card = tracked({ x: 100, y: 600, w: 300, h: 120 });
    const p = new Plant(monstera(), { on: "x", pot: "terracotta" }, 3);
    p.anchor = card;
    const box = p.frame()!;
    const solids: Solid[] = [{ ...card, ref: card, glyph: -1 }, { ...box, ref: card, glyph: -2, span: [box.x - card.x, box.w] }];
    p.grow(world(solids), 0, mocha, true);
    const b = p.view!.bend;
    // los brotes nacen de la tierra: sobre el borde de arriba del macetero, dentro de su boca
    const roots: number[] = [];
    for (let i = 0; i < b.n; i++) if (b.pinned[i]) roots.push(i);
    expect(roots.length).toBeGreaterThan(1);
    const before = roots.map((i) => [b.x[i], b.y[i]]);
    for (const i of roots) {
      expect(b.y[i]).toBeCloseTo(box.y, 3);
      expect(b.x[i]).toBeGreaterThan(box.x);
      expect(b.x[i]).toBeLessThan(box.x + box.w);
    }
    for (let i = 0; i < b.n; i++) if (!b.pinned[i]) for (const s of solids) expect(penetration(b.x[i], b.y[i], s, 0)).toBe(0);
    // la tarjeta se mueve: el macetero y la planta se van con ella
    card.x += 60; card.y -= 40;
    p.updatePins();
    roots.forEach((i, k) => {
      expect(b.x[i]).toBeCloseTo(before[k][0] + 60, 3);
      expect(b.y[i]).toBeCloseTo(before[k][1] - 40, 3);
    });
  });

  // desde el 11-oct-2026: en un macetero (con fondo, garden.ts potDepth) la enredadera no abraza su
  // contorno como el de una tarjeta; sus guías cuelgan por fuera, hacia todos lados
  it("una enredadera en un macetero cuelga por fuera de él, sin entrar en él ni en lo que lo sostiene", () => {
    for (const z of [undefined, "free"] as const) {
      let below = 0, front = 0, back = 0;
      for (const seed of [5, 6, 7]) {
        const card = tracked({ x: 100, y: 600, w: 300, h: 120 });
        const p = new Plant(vine({ leaf: "pothos", length: 1, strands: 0.6, strandLength: 120 }), { on: "x", pot: { shape: "cylinder" }, z }, seed);
        p.anchor = card;
        const box = p.frame()!;
        const potSolid = (): Solid => ({ ...box, ...potDepth(p.potView()!, 0), ref: card, glyph: -2 });
        const solids: Solid[] = [{ ...card, ref: card, glyph: -1 }, potSolid()];
        p.grow(world(solids), 0, mocha, true);
        solids[1] = potSolid();
        const b = p.view!.bend, pz = p.baseZ(), r = box.w / 2;
        for (let i = 0; i < b.n; i++) {
          if (!b.pinned[i]) for (const s of solids) expect(penetration3(b.x[i], b.y[i], b.z[i], s, 0), `${z} ${seed}`).toBe(0);
          if (b.y[i] > box.y + 10) below++;
          if (b.z[i] > pz + r) front++;
          if (b.z[i] < pz - r) back++;
        }
      }
      expect(below, `${z}`).toBeGreaterThan(30);
      if (z === "free") { expect(front, z).toBeGreaterThan(10); expect(back, z).toBeGreaterThan(10); }
    }
  });

  it("una hoja que cae se apoya en el borde del macetero y se va con él", () => {
    const card = tracked({ x: 100, y: 600, w: 300, h: 120 });
    const box = potBox(card, 0, 0.5, resolvePot("cylinder"));
    const pot = (): Solid => ({ ...potBox(card, 0, 0.5, resolvePot("cylinder")), ref: card, glyph: -2, span: [box.x - card.x, box.w] });
    const fall = new FallingLeaves({ ...DEFAULT_FALL, sway: 0 }, () => 0.5);
    const wind = new Wind(1, { strength: 0 });
    fall.spawn(box.x + box.w / 2, box.y - 200, 0, 0, 0, 10, null, "#88aa88");
    for (let k = 0; k < 600 && !fall.isResting(0); k++) fall.step(DT, wind, [pot()], [], null, idle);
    expect(fall.isResting(0)).toBe(true);
    expect(box.y - fall.y[0]).toBeGreaterThan(0);
    expect(box.y - fall.y[0]).toBeLessThan(4);
    card.x += 30; card.y += 15;
    fall.step(DT, wind, [pot()], [], null, idle);
    expect(fall.isResting(0)).toBe(true);
    expect(fall.x[0]).toBeCloseTo(box.x + box.w / 2 + 30, 3);
    // empujada por el viento más allá del borde del macetero, vuelve a caer
    const strong = new Wind(2, { strength: 3, gust: 0 });
    for (let k = 0; k < 600 && fall.isResting(0); k++) { strong.advance(DT); fall.step(DT, strong, [pot()], [], null, idle); }
    expect(fall.isResting(0)).toBe(false);
  });
});

/* — t6: formas y terminaciones nuevas — */

const NEW_SHAPES: PotShape[] = ["hex", "fluted", "urn", "tall", "bonsai", "kokedama", "crate", "selfwater", "globe"];

/**
 * Un lienzo de mentira que anota cada punto que se dibuja, con la transformación vigente. Lo
 * que cae dentro de un recorte se anota recortado: eso es lo que llega a la imagen.
 */
function recorder() {
  const out: [number, number][] = [];
  let m = [1, 0, 0, 1, 0, 0];
  let clipBox: number[] | null = null;
  const stack: [number[], number[] | null][] = [];
  const at = (x: number, y: number): [number, number] => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
  const pts = {
    push(...ps: [number, number][]) {
      for (const [x, y] of ps) out.push(clipBox ? [Math.min(clipBox[2], Math.max(clipBox[0], x)), Math.min(clipBox[3], Math.max(clipBox[1], y))] : [x, y]);
    },
  };
  const ext = (cx: number, cy: number, rx: number, ry: number) => { for (const [dx, dy] of [[-rx, -ry], [rx, -ry], [-rx, ry], [rx, ry]]) pts.push(at(cx + dx, cy + dy)); };
  class FakePath {
    p: [number, number][] = [];
    moveTo(x: number, y: number) { this.p.push([x, y]); }
    lineTo(x: number, y: number) { this.p.push([x, y]); }
    quadraticCurveTo(cx: number, cy: number, x: number, y: number) { this.p.push([cx, cy], [x, y]); }
    rect(x: number, y: number, w: number, h: number) { this.p.push([x, y], [x + w, y + h]); }
    arc(x: number, y: number, r: number) { this.p.push([x - r, y - r], [x + r, y + r]); }
    ellipse(x: number, y: number, rx: number, ry: number) { this.p.push([x - rx, y - ry], [x + rx, y + ry]); }
    closePath() {}
  }
  const cur = new FakePath();
  const flush = (p?: FakePath) => { for (const [x, y] of (p ?? cur).p) pts.push(at(x, y)); };
  const clip = (p: FakePath) => {
    let b = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [x0, y0] of p.p) { const [x, y] = at(x0, y0); b = [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)]; }
    clipBox = clipBox ? [Math.max(clipBox[0], b[0]), Math.max(clipBox[1], b[1]), Math.min(clipBox[2], b[2]), Math.min(clipBox[3], b[3])] : b;
  };
  const ctx = {
    fillStyle: "", strokeStyle: "", lineWidth: 1, lineCap: "butt", globalAlpha: 1,
    save() { stack.push([[...m], clipBox]); }, restore() { const t = stack.pop(); if (t) [m, clipBox] = t; },
    translate(x: number, y: number) { m = [m[0], m[1], m[2], m[3], m[4] + m[0] * x + m[2] * y, m[5] + m[1] * x + m[3] * y]; },
    rotate(a: number) { const c = Math.cos(a), s = Math.sin(a); m = [m[0] * c + m[2] * s, m[1] * c + m[3] * s, m[2] * c - m[0] * s, m[3] * c - m[1] * s, m[4], m[5]]; },
    beginPath() { cur.p = []; }, closePath() {},
    moveTo(x: number, y: number) { pts.push(at(x, y)); },
    lineTo(x: number, y: number) { pts.push(at(x, y)); },
    quadraticCurveTo(cx: number, cy: number, x: number, y: number) { pts.push(at(cx, cy), at(x, y)); },
    arc(x: number, y: number, r: number) { ext(x, y, r, r); },
    ellipse(x: number, y: number, rx: number, ry: number) { ext(x, y, rx, ry); },
    fillRect(x: number, y: number, w: number, h: number) { pts.push(at(x, y), at(x + w, y + h)); },
    strokeRect(x: number, y: number, w: number, h: number) { pts.push(at(x, y), at(x + w, y + h)); },
    fill(p?: FakePath) { if (p) flush(p); }, stroke(p?: FakePath) { if (p) flush(p); }, clip(p?: FakePath) { if (p) clip(p); },
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, pts: out, FakePath };
}

describe("maceteros nuevos", () => {
  it("cada forma nueva se apoya sobre su elemento (con plato o patas) y cuelga a `hang` px", () => {
    const A = { x: 100, y: 500, w: 300, h: 80 };
    for (const shape of NEW_SHAPES) {
      const s = resolvePot(shape);
      const on = potBox(A, 0, 0.5, s);
      expect(on.x + on.w / 2).toBe(250);
      expect(on.w).toBe(s.width);
      expect(on.y + on.h + s.legs + (s.saucer ? 5 : 0)).toBe(A.y);
      const hang = resolvePot({ shape, hang: 60 });
      expect(potBox(A, 2, 0.5, hang).y).toBe(A.y + A.h + 60);
    }
    expect(resolvePot("bonsai").legs).toBeGreaterThan(0); // la bandeja va sobre sus pies
  });

  it("la silueta cabe en la caja, es finita y sale igual con la misma semilla", () => {
    for (const shape of NEW_SHAPES) for (let seed = 1; seed <= 8; seed++) {
      const s = resolvePot(shape);
      const a = buildPot(s, rng(seed)), b = buildPot(s, rng(seed));
      expect(JSON.stringify({ ...b, half: [...b.half] })).toBe(JSON.stringify({ ...a, half: [...a.half] }));
      for (const h of a.half) {
        expect(Number.isFinite(h)).toBe(true);
        expect(h).toBeGreaterThan(0);
        expect(h).toBeLessThanOrEqual(s.width / 2 + 1e-3);
      }
      // la boca (con la banda del borde) no se sale más de un 5 % del ancho
      expect(a.half[0] + a.rimOut).toBeLessThanOrEqual(s.width * 0.525);
    }
  });

  it("todas las formas y terminaciones se pintan dentro de la imagen que reserva potExtent", () => {
    const old = (globalThis as { Path2D?: unknown }).Path2D;
    const rec = recorder();
    (globalThis as { Path2D?: unknown }).Path2D = rec.FakePath;
    try {
      for (const shape of POT_SHAPES) for (const finish of POT_FINISHES) for (const hanging of [false, true]) for (const seed of [2, 9]) {
        const s = resolvePot({ shape, finish, tag: seed === 9 ? true : undefined });
        const g = buildPot(s, rng(seed)), e = potExtent(g);
        rec.pts.length = 0;
        paintPot(rec.ctx, g, potColors(s, mocha), hanging);
        expect(rec.pts.length).toBeGreaterThan(10);
        // cuánto se sale lo dibujado de la imagen, por el lado que más se salga (0 si cabe)
        let worst = 0;
        for (const [x, y] of rec.pts) {
          if (!Number.isFinite(x) || !Number.isFinite(y)) worst = Infinity;
          worst = Math.max(worst, -e.left - x, x - (s.width + e.right), -e.top - y, y - (s.height + e.bottom));
        }
        expect(worst, `${shape}/${finish}${hanging ? "/colgado" : ""}`).toBeLessThanOrEqual(0);
      }
    } finally {
      (globalThis as { Path2D?: unknown }).Path2D = old;
    }
  });

  it("los colores son hex válidos en mocha, latte y tinta, y cada terminación nueva tiene el suyo", () => {
    const hex = /^#[0-9a-f]{6}$/;
    for (const p of [mocha, latte, monochrome("#4c4f69")]) for (const shape of POT_SHAPES) for (const finish of POT_FINISHES) {
      const col = potColors(resolvePot({ shape, finish }), p);
      for (const v of Object.values(col)) for (const c of Array.isArray(v) ? v : [v]) expect(c).toMatch(hex);
    }
    for (const p of [mocha, latte]) {
      const bodies = ["reactive", "speckled", "concrete", "matteblack", "terrazzo", "copper", "painted", "dipped", "moss"].map((finish) => potColors(resolvePot({ shape: "cylinder", finish: finish as never }), p).body);
      expect(new Set(bodies).size).toBe(bodies.length);
    }
    // un color propio arrastra los tonos segundos
    const own = potColors(resolvePot({ shape: "urn", finish: "reactive", color: "#336699" }), mocha);
    expect(own.body).toBe("#336699");
    expect(own.second).not.toBe(potColors(resolvePot({ shape: "urn", finish: "reactive" }), mocha).second);
  });

  it("en cada forma nueva la planta nace de la tierra y nada entra al macetero ni a la tarjeta", () => {
    for (const shape of NEW_SHAPES) {
      const card = tracked({ x: 100, y: 600, w: 300, h: 120 });
      const p = new Plant(shape === "urn" || shape === "tall" ? calathea({ height: 90, size: 44 }) : pilea({ height: 60, size: 24 }), { on: "x", pot: shape }, 3);
      p.anchor = card;
      const box = p.frame()!;
      const solids: Solid[] = [{ ...card, ref: card, glyph: -1 }, { ...box, ref: card, glyph: -2, span: [box.x - card.x, box.w] }];
      p.grow(world(solids), 0, mocha, true);
      const b = p.view!.bend;
      let roots = 0;
      for (let i = 0; i < b.n; i++) {
        if (b.pinned[i]) {
          roots++;
          expect(b.y[i]).toBeCloseTo(box.y, 3);
          expect(b.x[i]).toBeGreaterThan(box.x);
          expect(b.x[i]).toBeLessThan(box.x + box.w);
        } else for (const s of solids) expect(penetration(b.x[i], b.y[i], s, 0)).toBe(0);
      }
      expect(roots).toBeGreaterThan(0);
      // con viento, sigue sin entrar
      const wind = new Wind(4, { strength: 2.5 });
      for (let k = 0; k < 240; k++) { wind.advance(DT); p.step(DT, k * DT, wind, world(solids), [], null, (_x: number, _y: number, out: Float32Array | number[]) => { out[0] = 0; out[1] = 0; }); }
      for (let i = 0; i < b.n; i++) if (!b.pinned[i]) for (const s of solids) expect(penetration(b.x[i], b.y[i], s, 0)).toBe(0);
    }
  });

  it("una hoja que cae se apoya en el borde de arriba de cada forma nueva", () => {
    for (const shape of NEW_SHAPES) {
      const card = tracked({ x: 100, y: 600, w: 300, h: 120 });
      const spec = resolvePot(shape), box = potBox(card, 0, 0.5, spec);
      const pot: Solid = { ...box, ref: card, glyph: -2, span: [box.x - card.x, box.w] };
      const fall = new FallingLeaves({ ...DEFAULT_FALL, sway: 0 }, () => 0.5);
      const wind = new Wind(1, { strength: 0 });
      fall.spawn(box.x + box.w * 0.4, box.y - 150, 0, 0, 0, 9, null, "#88aa88");
      for (let k = 0; k < 600 && !fall.isResting(0); k++) fall.step(DT, wind, [pot], [], null, idle);
      expect(fall.isResting(0)).toBe(true);
      expect(box.y - fall.y[0]).toBeGreaterThan(0);
      expect(box.y - fall.y[0]).toBeLessThan(4);
      expect(penetration(fall.x[0], fall.y[0], pot, 0)).toBe(0);
    }
  });

  it("el hilo de la kokedama cruza también la cúpula, y el verdín del cobre se junta a manchones", () => {
    for (let seed = 1; seed <= 12; seed++) {
      const k = buildPot(resolvePot("kokedama"), rng(seed));
      // vueltas que se arquean hacia abajo y hacia arriba: si no, el hilo se junta abajo
      expect(k.more.twine.some(([, a]) => a < 0)).toBe(true);
      expect(k.more.twine.some(([, a]) => a > 0)).toBe(true);
      const c = buildPot(resolvePot({ shape: "cylinder", finish: "copper" }), rng(seed));
      const hs = c.more.pools.map(([, , h]) => h);
      expect(hs.length).toBeGreaterThan(4);
      expect(Math.max(...hs)).toBeGreaterThan(Math.min(...hs) * 1.5);
    }
  });
});
