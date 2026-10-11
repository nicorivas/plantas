/* El motor de flores, en node: el genoma del pétalo, la forma de cada pieza, el tiempo de una
 * flor, las inflorescencias y las cuatro especies de prueba contra el DOM de siempre. */

import { describe, expect, it } from "vitest";
import { prismDistance } from "../src/species/twigs";
import { BELLFLOWER, DAISY, FOXGLOVE, POPPY } from "../src/flowers/catalog";
import { type Piece, flowerFrame, headReach, layoutFlower, pieceNow, piecePoint, toPage } from "../src/flowers/geometry";
import { flowerStage } from "../src/flowers/phenology";
import { petalOutline, petalWidth } from "../src/flowers/petal";
import { simpleFlower } from "../src/flowers/spec";
import { bellflower, daisy, foxglove, poppy } from "../src/species/blooms";
import { LEGACY, SkeletonBuilder } from "../src/skeleton";
import { CARDS, GROUND, SCENE, context, growIn } from "./helpers";

const open = { grow: 1, e: 1, w: 0, nod: 0 };
const bud = { grow: 1, e: 0, w: 0, nod: 1 };
const at = (P: Piece, s: typeof open, v: number, u: number) => {
  const l = piecePoint(P, pieceNow(P, s), v, u, [0, 0, 0], s.e);
  return toPage(P, l, [0, 0, 0]);
};

describe("el pétalo", () => {
  it("la silueta sube desde la uña y cierra en la punta", () => {
    const p = { aspect: 1, widest: 0.6, claw: 0.2, tip: 0 };
    expect(petalWidth(p, 0)).toBeCloseTo(0.2);
    expect(petalWidth(p, 0.6)).toBeCloseTo(1, 2);
    expect(petalWidth(p, 1)).toBe(0);
    expect(petalWidth(p, 0.3)).toBeLessThan(1);
  });

  it("la escotadura baja la punta al medio y deja dos lóbulos", () => {
    const o = petalOutline({ aspect: 0.8, widest: 0.6, claw: 0.2, tip: 0, notch: 0.12 });
    const mid = o.filter(([, u]) => Math.abs(u) < 1e-6 && o.indexOf([0, 0]) < 0).map(([v]) => v);
    expect(Math.min(...mid.filter((v) => v > 0.5))).toBeCloseTo(0.88, 2);
    // lo más largo, a los costados
    const lobe = Math.max(...o.filter(([, u]) => Math.abs(u) > 0.2).map(([v]) => v));
    expect(lobe).toBeGreaterThan(0.9);
  });

  it("una pieza soldada ocupa todo el ancho en el tubo", () => {
    const o = petalOutline({ aspect: 0.6, widest: 0.4, claw: 1, tip: 0.5 }, 0.6);
    for (const [v, u] of o) if (v < 0.6) expect(Math.abs(u)).toBeCloseTo(1, 5);
  });
});

describe("la forma de la flor", () => {
  it("pone cada pieza de cada verticilo, en un marco ortonormal", () => {
    const P = layoutFlower(POPPY, 14, [0, -1, 0.3], 3);
    // una pieza que da la vuelta entera (la cápsula, el disco) va en cuatro cuartos
    expect(P.length).toBe(POPPY.whorls.reduce((s, w) => s + (w.count === 1 && (w.fuse ?? 0) >= 1 ? 4 : w.count), 0));
    for (const p of P) {
      expect(Math.hypot(...p.rho)).toBeCloseTo(1, 5);
      expect(Math.abs(p.rho[0] * p.axis[0] + p.rho[1] * p.axis[1] + p.rho[2] * p.axis[2])).toBeLessThan(1e-5);
    }
    const { A, B, C } = flowerFrame([0, 0, 1]);
    expect(A).toEqual([0, 0, 1]);
    expect(Math.abs(B[0] * C[0] + B[1] * C[1] + B[2] * C[2])).toBeLessThan(1e-9);
  });

  it("un pétalo abierto en plano sale perpendicular al eje", () => {
    const f = simpleFlower(5, "#ff0000");
    const P = layoutFlower({ ...f, whorls: [{ ...f.whorls[0], jitter: 0, angle: [0.2, Math.PI / 2], petal: { ...f.whorls[0].petal, curl: 0, cup: 0, reflex: 0 } }] }, 10, [0, 0, 1], 1);
    const tip = at(P[0], open, 1, 0);
    // el eje es z: la punta queda a la altura de la base, a r0 + L del centro
    expect(tip[2]).toBeCloseTo(0, 4);
    expect(Math.hypot(tip[0], tip[1])).toBeCloseTo(P[0].r0 + P[0].L, 3);
  });

  it("en botón la corola está cerrada sobre el eje; abierta, se abre", () => {
    const P = layoutFlower(POPPY, 14, [0, -1, 0], 2).filter((p) => POPPY.whorls[p.whorl].organ === "petal");
    for (const p of P) {
      const b = at(p, bud, 1, 0), o = at(p, open, 1, 0);
      const rb = Math.hypot(b[0], b[2]), ro = Math.hypot(o[0], o[2]);
      expect(rb).toBeLessThan(ro * 0.5);
    }
  });

  it("los lóbulos de una campana cierran el tubo sin huecos", () => {
    const P = layoutFlower(BELLFLOWER, 10, [0, 1, 0], 4).filter((p) => BELLFLOWER.whorls[p.whorl].organ === "petal");
    expect(P.length).toBe(5);
    // el borde derecho de una pieza toca el izquierdo de la siguiente, a lo largo del tubo
    const order = [...P].sort((a, b) => Math.atan2(a.rho[2], a.rho[0]) - Math.atan2(b.rho[2], b.rho[0]));
    let worst = 0;
    for (let k = 0; k < order.length; k++) {
      const a = order[k], b = order[(k + 1) % order.length];
      for (const v of [0.1, 0.3, 0.5]) {
        const ends = [at(a, open, v, 1), at(a, open, v, -1)], starts = [at(b, open, v, -1), at(b, open, v, 1)];
        const gap = Math.min(...ends.flatMap((e) => starts.map((s) => Math.hypot(e[0] - s[0], e[1] - s[1], e[2] - s[2]))));
        worst = Math.max(worst, gap);
      }
    }
    expect(worst).toBeLessThan(0.6);
  });

  it("la cabeza cabe en una esfera de un tamaño razonable", () => {
    for (const spec of [POPPY, BELLFLOWER, DAISY, FOXGLOVE]) {
      const R = headReach(layoutFlower(spec, 10, [0, 0, 1], 1));
      expect(R).toBeGreaterThan(5);
      expect(R).toBeLessThan(25);
    }
  });

  it("toda pieza tiene grosor", () => {
    for (const spec of [POPPY, BELLFLOWER, DAISY, FOXGLOVE]) for (const p of layoutFlower(spec, 10, [0, 0, 1], 1)) expect(p.thick).toBeGreaterThan(0.3);
  });
});

describe("el tiempo de una flor", () => {
  const T = { birth: 0.3, open: 0.6, dur: 0.1, life: 0.4, wilt: 0.1, period: 0 };
  it("botón, apertura, abierta, marchita", () => {
    expect(flowerStage(T, 0.2).grow).toBe(0);
    expect(flowerStage(T, 0.45).grow).toBeGreaterThan(0);
    expect(flowerStage(T, 0.45).e).toBe(0);
    expect(flowerStage(T, 0.65).e).toBeCloseTo(0.5, 5);
    expect(flowerStage(T, 0.9).e).toBe(1);
    expect(flowerStage(T, 0.9).w).toBe(0);
    expect(flowerStage(T, 1.15).w).toBeCloseTo(0.5, 5);
    // el botón se endereza en el tramo antes de abrir
    expect(flowerStage(T, 0.45).nod).toBe(1);
    expect(flowerStage(T, 0.6).nod).toBe(0);
  });

  it("con período vuelve a empezar desde el botón", () => {
    const P = { ...T, period: 1 };
    const s1 = flowerStage(P, 0.65), s2 = flowerStage(P, 1.65);
    expect(s2.e).toBeCloseTo(s1.e, 5);
    // justo antes de reabrir es un botón
    expect(flowerStage(P, 1.55).e).toBe(0);
    expect(flowerStage(P, 1.55).w).toBe(0);
  });
});

describe("las especies de prueba", () => {
  const species = { poppy, bellflower, daisy, foxglove };
  for (const [name, make] of Object.entries(species)) {
    it(`${name}: florece, delante de la pared y fuera de los sólidos`, () => {
      for (const seed of [1, 2, 3]) {
        const anchor = CARDS[1];
        const { grown } = growIn(make(), context(anchor, 0, 0.5, SCENE, seed));
        const sk = grown.skeleton, F = sk.flowers;
        expect(F.count).toBeGreaterThan(0);
        for (let i = 0; i < sk.count; i++) expect(sk.z[i]).toBeGreaterThanOrEqual(0);
        for (let j = 0; j < F.count; j++) {
          expect(F.genome[j]).toBe(0);
          const k = F.node[j];
          // la cabeza no entra en ningún sólido (ni en el que la sostiene)
          for (const s of SCENE) expect(prismDistance(sk.x[k], sk.y[k], sk.z[k], s)).toBeGreaterThan(F.reach[j] * 0.95 - 1);
          // ni detrás de la pared
          expect(sk.z[k] - F.reach[j]).toBeGreaterThan(-1);
        }
      }
    });
  }

  it("la dedalera abre de abajo hacia arriba", () => {
    const { grown } = growIn(foxglove(), context(GROUND, 0, 0.5, SCENE, 5));
    const F = grown.skeleton.flowers, sk = grown.skeleton;
    expect(F.count).toBeGreaterThan(12);
    // la que está más abajo abre antes que la de más arriba
    const pairs = Array.from({ length: F.count }, (_, j) => [sk.y[F.node[j]], F.open[j]]).sort((a, b) => b[0] - a[0]);
    let agree = 0;
    for (let k = 1; k < pairs.length; k++) if (pairs[k][1] >= pairs[k - 1][1] - 0.03) agree++;
    expect(agree / (pairs.length - 1)).toBeGreaterThan(0.8);
  });

  it("las flores de siempre siguen andando, con un genoma simple", () => {
    const b = new SkeletonBuilder(16);
    const r = b.node(0, 0, -1, 0), t = b.node(0, -10, r, 0.2);
    b.flower(t, 5, 6, 2, 0.4);
    const F = b.build({ radius: "given" }).flowers;
    expect(F.genome[0]).toBe(LEGACY);
    expect(F.open[0]).toBeCloseTo(0.48, 5);
    expect(Number.isNaN(F.axis[0])).toBe(true);
    expect(F.reach[0]).toBeGreaterThan(5);
  });
});

describe("el ciclo después de crecer", () => {
  it("con bloomSpeed el reloj sigue y cada flor vuelve a empezar", async () => {
    const { bloomAt } = await import("../src/plant");
    expect(bloomAt(1.12, 10, 4, 0)).toBe(1.12);
    // 4 s de crecer: termina de abrir a los 5,6 s; después, 0,1 por segundo
    expect(bloomAt(1.12, 7.6, 4, 0.1)).toBeCloseTo(1.32, 5);
    const sp = poppy({ bloomSpeed: 0.05 });
    const spec = sp.look({ name: "mocha" } as never).blooms![0];
    expect(spec.period).toBeGreaterThan(0);
    expect(poppy().look({ name: "mocha" } as never).blooms![0].period ?? 0).toBe(0);
  });
});
