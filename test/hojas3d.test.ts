/* Rosetas, follaje de interior y el aspecto de cada hoja en 3D (pista b2-hojas): las matas
 * tienen fondo, nada detrás de la pared ni dentro de un prisma, cada hoja con su orientación, y
 * el aspecto por genoma. */

import { describe, expect, it } from "vitest";
import { type Box, insideAny3, penetration3, segmentHitsAny3 } from "../src/core/geom";
import { type Vec3, dot, len } from "../src/core/quat";
import { LEAVES } from "../src/leaves/spec";
import { leafLook3D } from "../src/render3d/leaves3d";
import { pinnaPose, stemPlane, tiltedPlane } from "../src/species/elastica";
import { areca, kentia, orchid, peaceLily, rubberPlant, sansevieria, spiderPlant, strelitzia, zamioculcas } from "../src/species/foliage";
import {
  alocasia, anthurium, banana, begonia, birkin, caladium, calathea, coleus, fiddleLeaf, fittonia, maranta, monstera, peperomia, pilea, syngonium, tradescantia,
} from "../src/species/rosette";
import type { Species } from "../src/species/types";
import { GROUND, context, growIn } from "./helpers";

const ALL: [string, () => Species][] = [
  ["monstera", () => monstera()], ["alocasia", () => alocasia()], ["calathea", () => calathea()], ["banana", () => banana()],
  ["pilea", () => pilea()], ["fiddleLeaf", () => fiddleLeaf()], ["fittonia", () => fittonia()], ["maranta", () => maranta()],
  ["anthurium", () => anthurium()], ["caladium", () => caladium()], ["begonia", () => begonia()], ["birkin", () => birkin()],
  ["peperomia", () => peperomia()], ["coleus", () => coleus()], ["syngonium", () => syngonium()], ["tradescantia", () => tradescantia()],
  ["sansevieria", () => sansevieria()], ["spiderPlant", () => spiderPlant()], ["areca", () => areca()], ["kentia", () => kentia()],
  ["zamioculcas", () => zamioculcas()], ["strelitzia", () => strelitzia()], ["rubberPlant", () => rubberPlant()],
  ["peaceLily", () => peaceLily()], ["orchid", () => orchid()],
];

// la tierra de un macetero, con un estante arriba y una tarjeta que flota a un costado
const POT: Box = { x: 600, y: 760, w: 62, h: 80 };
const SHELF: Box = { x: 380, y: 560, w: 180, h: 30 };
const CARD: Box = { x: 690, y: 600, w: 160, h: 90, back: 50 };
const SOLIDS = [GROUND, POT, SHELF, CARD];

describe("rosetas y follaje en 3D", () => {
  for (const [name, make] of ALL) {
    it(`${name}: una mata con fondo, delante de la pared, fuera de los prismas, con cada hoja orientada`, () => {
      const sk = growIn(make(), context(POT, 0, 0.5, SOLIDS, 3)).grown.skeleton;
      let z0 = Infinity, z1 = -Infinity;
      for (let i = 0; i < sk.count; i++) {
        expect(sk.z[i], name).toBeGreaterThanOrEqual(0);
        z0 = Math.min(z0, sk.z[i]); z1 = Math.max(z1, sk.z[i]);
        for (const s of SOLIDS) expect(penetration3(sk.x[i], sk.y[i], sk.z[i], s, 0), name).toBe(0);
        const p = sk.parent[i];
        // el primer tramo nace sobre el borde de la tierra: tocarlo no es cruzarlo
        if (p >= 0 && sk.parent[p] >= 0) {
          expect(segmentHitsAny3(sk.x[p], sk.y[p], sk.z[p], sk.x[i], sk.y[i], sk.z[i], SOLIDS, 0), name).toBe(false);
        }
      }
      const L = sk.leaves;
      // las puntas de las hojas también cuentan: una cinta o un banano se abren desde un punto
      for (let i = 0; i < L.count; i++) {
        const z = sk.z[L.node[i]] + L.tip[i * 3 + 2] * L.length[i];
        if (Number.isFinite(z)) { z0 = Math.min(z0, z); z1 = Math.max(z1, z); expect(z, name).toBeGreaterThan(-1); }
      }
      // fondo: lo que se abre hacia quien mira y hacia la pared
      expect(z1 - z0, name).toBeGreaterThan(20);
      let posed = 0, toward = 0;
      for (let i = 0; i < L.count; i++) {
        const t: Vec3 = [L.tip[i * 3], L.tip[i * 3 + 1], L.tip[i * 3 + 2]];
        if (Number.isNaN(t[0])) continue;
        posed++;
        const n: Vec3 = [L.normal[i * 3], L.normal[i * 3 + 1], L.normal[i * 3 + 2]];
        expect(len(t), name).toBeCloseTo(1, 3);
        expect(len(n), name).toBeCloseTo(1, 3);
        expect(Math.abs(dot(t, n)), name).toBeLessThan(1e-3);
        if (t[2] > 0.15) toward++;
      }
      // todas las hojas en 3D, y algunas que vienen hacia quien mira (escorzo)
      expect(posed, name).toBe(L.count);
      expect(toward, name).toBeGreaterThan(0);
      // la misma semilla, la misma planta
      const again = growIn(make(), context(POT, 0, 0.5, SOLIDS, 3)).grown.skeleton;
      expect(Array.from(again.z), name).toEqual(Array.from(sk.z));
    });
  }
});

describe("las láminas no se apoyan dentro del macetero", () => {
  // una lámina que cuelga hacia quien mira sobre el borde del macetero queda dentro de su prisma,
  // y la física (que la gira alrededor de z) no la saca: se vio en una peperomia
  for (const [name, make] of ALL) {
    it(name, () => {
      for (const seed of [2, 5, 8, 11]) {
        const sk = growIn(make(), context(POT, 0, 0.5, SOLIDS, seed)).grown.skeleton, L = sk.leaves;
        for (let i = 0; i < L.count; i++) {
          const k = L.node[i];
          for (const a of [0.55, 1]) {
            const x = sk.x[k] + L.tip[i * 3] * a * L.length[i], y = sk.y[k] + L.tip[i * 3 + 1] * a * L.length[i];
            const z = Math.max(0, sk.z[k] + L.tip[i * 3 + 2] * a * L.length[i]);
            expect(insideAny3(x, y, z, SOLIDS, -0.5), `${name} ${seed} hoja ${i}`).toBe(false);
          }
        }
      }
    });
  }
});

describe("planos y folíolos", () => {
  it("un plano inclinado es ortonormal y su costado apunta al azimut pedido", () => {
    const U: Vec3 = [0.2, -0.96, 0.2];
    const k = len(U);
    const u: Vec3 = [U[0] / k, U[1] / k, U[2] / k];
    for (const psi of [0, 1, 2.5, -1.2]) {
      const p = tiltedPlane(u, psi, 0, -1);
      expect(len(p.H)).toBeCloseTo(1, 6);
      expect(Math.abs(dot(p.H, p.U))).toBeLessThan(1e-6);
      expect(Math.sign(p.H[2])).toBe(Math.sign(Math.sin(psi)) || Math.sign(p.H[2]));
    }
  });

  it("un folíolo sale a su lado, con el haz hacia arriba del raquis; en V sube y colgando baja", () => {
    const p = stemPlane(0, -1, 0); // un raquis en el plano de la página, hacia la derecha
    const d: Vec3 = [1, 0, 0]; // horizontal
    for (const side of [1, -1]) {
      const [t, n] = pinnaPose(d, p, side, 1, 0);
      expect(Math.abs(dot(t, n))).toBeLessThan(1e-6);
      expect(Math.sign(t[2])).toBe(side); // el costado de un plano de página es z (U × H)
      expect(n[1]).toBeLessThan(-0.9); // el haz al cielo (y de página hacia abajo)
    }
    expect(pinnaPose(d, p, 1, 1, 0.5)[0][1]).toBeLessThan(0); // en V: sube
    expect(pinnaPose(d, p, 1, 1, -0.9)[0][1]).toBeGreaterThan(0); // la kentia: cuelga
  });
});

describe("el aspecto de cada genoma en 3D", () => {
  it("el gomero y la zamioculca brillan, el anthurium es de terciopelo, la Strelitzia tiene cera, el caladio deja pasar la luz", () => {
    const look = (k: keyof typeof LEAVES) => leafLook3D(LEAVES[k], false, 60);
    expect(look("rubber").gloss).toBeGreaterThan(0.7);
    expect(look("zamioculcas").gloss).toBeGreaterThan(0.7);
    expect(look("anthurium").sheen).toBeGreaterThan(0.5);
    expect(look("anthurium").gloss).toBe(0);
    expect(look("strelitzia").wax).toBeGreaterThan(0.3);
    expect(look("caladium").translucency).toBeGreaterThan(look("rubber").translucency * 3);
    // la redondez depende de si la planta es una copa, no del genoma
    expect(leafLook3D(LEAVES.monstera, true, 60).round).toBeGreaterThan(leafLook3D(LEAVES.monstera, false, 60).round);
  });

  it("lo que el genoma dice de sí manda sobre la tabla", () => {
    const own = leafLook3D({ ...LEAVES.rubber, look3D: { gloss: 0.1, fold: 0.4 } }, false, 60);
    expect(own.gloss).toBe(0.1);
    expect(own.fold).toBe(0.4);
    // un genoma sin tabla sigue con lo deducido
    expect(leafLook3D(LEAVES.oak, true, 10).gloss).toBeGreaterThanOrEqual(0);
  });
});

describe("una lámina sin pose libre", () => {
  it("una peltada junto al borde de su macetero no queda metida en él: sale más chica o no sale (peperomia, semilla 89)", () => {
    // en el lab (peperomia, semilla 105) una hoja vieja quedaba con lo de detrás de la unión
    // 9,5 px dentro de su macetero, y la física no la sacaba: solo la gira alrededor de z
    const pot: Box = { x: 600, y: 760, w: 62, h: 56 };
    const S = [GROUND, pot];
    const sk = growIn(peperomia(), { ...context(pot, 0, 0.5, S, 89), z: 31 }).grown.skeleton;
    const L = sk.leaves, behind = LEAVES.peperomia.peltate ?? 0;
    let posed = 0;
    for (let i = 0; i < L.count; i++) {
      const t = [L.tip[i * 3], L.tip[i * 3 + 1], L.tip[i * 3 + 2]];
      if (Number.isNaN(t[0])) continue;
      posed++;
      const k = L.node[i], len = L.length[i];
      for (const a of [1, 0.55, -behind]) {
        const z = Math.max(0, sk.z[k] + t[2] * a * len);
        expect(insideAny3(sk.x[k] + t[0] * a * len, sk.y[k] + t[1] * a * len, z, S, 1), `hoja ${i}, ${a}`).toBe(false);
      }
    }
    expect(posed).toBeGreaterThan(6);
  });
});
