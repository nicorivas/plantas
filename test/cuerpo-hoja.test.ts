/* Hojas con cuerpo (pista b2-hojas, pedido de Nico del 10-oct: «las hojas se ven muy delgadas,
 * dales más grosor»): la lámina tiene grosor y capas para el canto, de canto es una medialuna, los
 * pecíolos tienen el grosor de su lámina y las matas no se leen como recortes de papel de canto. */

import { describe, expect, it } from "vitest";
import type { Box } from "../src/core/geom";
import { type Vec3, cross, dot, len } from "../src/core/quat";
import { LEAVES, type LeafSpec } from "../src/leaves/spec";
import { LEAF_THICK_MAX, leafLayers, leafLook3D, leafThickness } from "../src/render3d/leaves3d";
import { leafMaterials, leafUniforms } from "../src/render3d/materials";
import { leafGrid } from "../src/render3d/plant3d";
import { ShaderLib, Texture } from "three";
import { type PlacedBlade, bladeCrossings, faceViewer, limitTip } from "../src/species/elastica";
import { alocasia, anthurium, banana, calathea, monstera, peperomia, pilea, syngonium } from "../src/species/rosette";
import type { Species } from "../src/species/types";
import { GROUND, context, growIn } from "./helpers";

const POT: Box = { x: 600, y: 760, w: 62, h: 80 };

describe("el grosor de la lámina", () => {
  it("una hoja grande de cuero tiene grosor y capas; una copa de hojas chicas sigue siendo papel", () => {
    const m = leafLook3D(LEAVES.monstera, false, 100);
    expect(leafThickness(m, 110)).toBeGreaterThan(2);
    expect(leafThickness(m, 1000)).toBe(LEAF_THICK_MAX);
    expect(leafLayers(m, 110, 2)).toBeGreaterThan(2);
    expect(leafLayers(m, 110, 2)).toBeLessThanOrEqual(4);
    // la de cuero, más gruesa que la de papel
    const cal = leafLook3D(LEAVES.caladium, false, 60), rub = leafLook3D(LEAVES.rubber, false, 60);
    expect(leafThickness(rub, 60)).toBeGreaterThan(leafThickness(cal, 60));
    // un árbol con copa: sin grosor ni capas (miles de hojas chicas)
    const oak = leafLook3D(LEAVES.oak, true, 14);
    expect(leafThickness(oak, 14)).toBe(0);
    expect(leafLayers(oak, 14, 2)).toBe(1);
    // las carnosas tienen su propio dibujo
    const fl = (Object.values(LEAVES) as LeafSpec[]).find((s) => s.fleshy);
    if (fl) expect(leafLook3D(fl, false, 30).thickness).toBe(0);
  });

  it("la malla de una hoja con capas: del haz (z = 1) al envés (z = −1); con una, solo el haz", () => {
    const one = leafGrid(4, 2, 1), four = leafGrid(4, 2, 4);
    const z1 = one.getAttribute("position"), z4 = four.getAttribute("position");
    expect(z1.count).toBe(15);
    for (let i = 0; i < z1.count; i++) expect(z1.getZ(i)).toBe(1);
    expect(z4.count).toBe(60);
    expect(four.index!.count).toBe(4 * one.index!.count);
    const zs = new Set<number>();
    for (let i = 0; i < z4.count; i++) zs.add(Math.round(z4.getZ(i) * 100) / 100);
    expect([...zs].sort((a, b) => a - b)).toEqual([-1, -0.33, 0.33, 1]);
  });
});

describe("las láminas no quedan de canto a quien mira", () => {
  it("faceViewer gira sobre el nervio: la punta no cambia y la hoja de canto queda más de frente", () => {
    const t: Vec3 = [1, 0, 0], n: Vec3 = [0, -1, 0.05];
    const m = faceViewer(t, n);
    expect(Math.abs(m[2])).toBeGreaterThan(0.35);
    expect(Math.abs(dot(m, t))).toBeLessThan(1e-6);
    // una ya de frente casi no se toca
    const f = faceViewer(t, [0, -0.2, 0.98]);
    expect(f[2]).toBeGreaterThan(0.95);
  });

  it("limitTip: una lámina que apunta a quien mira se inclina hacia la página, con la normal perpendicular", () => {
    const t0: Vec3 = [0.2, 0.1, 0.97], t: Vec3 = t0.map((v) => v / len(t0)) as Vec3, n0: Vec3 = cross(t, [1, 0, 0]);
    const n: Vec3 = n0.map((v) => v / len(n0)) as Vec3;
    const [t2, n2] = limitTip(t, n, 0.6);
    expect(t2[2]).toBeCloseTo(0.6, 5);
    expect(Math.abs(dot(t2, n2))).toBeLessThan(1e-6);
    const b: Vec3 = [0.3, 0, -0.95], bl = len(b);
    const [t3] = limitTip([b[0] / bl, 0, b[2] / bl], [0, 1, 0], 0.6);
    expect(t3[2]).toBeCloseTo(-0.6, 5);
  });

  const MATS: [string, () => Species][] = [
    ["monstera", () => monstera()], ["banana", () => banana()], ["alocasia", () => alocasia()], ["calathea", () => calathea()],
    ["pilea", () => pilea()], ["anthurium", () => anthurium()], ["peperomia", () => peperomia()], ["syngonium", () => syngonium()],
  ];
  for (const [name, make] of MATS) {
    it(`${name}: casi ninguna hoja de canto y ninguna vista desde la punta`, () => {
      let area = 0, edge = 0, nz = 0, count = 0;
      for (const seed of [3, 4, 5]) {
        const L = growIn(make(), context(POT, 0, 0.5, [GROUND, POT], seed)).grown.skeleton.leaves;
        for (let i = 0; i < L.count; i++) {
          const z = Math.abs(L.normal[i * 3 + 2]);
          if (Number.isNaN(z)) continue;
          const w = L.length[i] ** 2;
          area += w; count++; nz += z;
          if (z < 0.3) edge += w;
          // hasta 0,75 de z en la punta (rosette.ts, TIP_Z): desde el 11-oct-2026 las láminas apuntan
          // también hacia quien mira y hacia la pared (con 0,45 la mata quedaba prensada en la página)
          expect(Math.abs(L.tip[i * 3 + 2]), name).toBeLessThanOrEqual(0.75 + 1e-4);
        }
      }
      expect(edge / area, name).toBeLessThan(0.05);
      // y no todas de frente: el 3D se lee por la variedad de ángulos
      expect(nz / count, name).toBeLessThan(0.9);
    });
  }
});

describe("las láminas no se atraviesan", () => {
  it("en la Monstera y la calathea casi ninguna hoja cruza a otra (de ahí salían cintas en zigzag)", () => {
    for (const [make, aspect] of [[monstera, LEAVES.monstera.aspect], [calathea, LEAVES.calathea.aspect]] as const) {
      let tot = 0;
      for (const seed of [3, 4, 5, 6, 7, 8]) {
        const sk = growIn(make(), context(POT, 0, 0.5, [GROUND, POT], seed)).grown.skeleton;
        const L = sk.leaves, placed: PlacedBlade[] = [];
        for (let i = 0; i < L.count; i++) {
          if (Number.isNaN(L.tip[i * 3])) continue;
          const k = L.node[i];
          const q: PlacedBlade = {
            x: sk.x[k], y: sk.y[k], z: sk.z[k], L: L.length[i], hw: L.length[i] * aspect * 0.5,
            t: [L.tip[i * 3], L.tip[i * 3 + 1], L.tip[i * 3 + 2]], n: [L.normal[i * 3], L.normal[i * 3 + 1], L.normal[i * 3 + 2]],
          };
          tot += bladeCrossings(q, placed);
          placed.push(q);
        }
      }
      expect(tot).toBeLessThanOrEqual(2);
    }
  });
});

describe("pecíolos con el grosor de su lámina", () => {
  it("en la Monstera el pecíolo mide del orden de 1/25 del largo de su hoja, con la vaina más ancha abajo", () => {
    const sk = growIn(monstera(), context(POT, 0, 0.5, [GROUND, POT], 3)).grown.skeleton;
    const L = sk.leaves;
    for (let i = 0; i < L.count; i++) {
      // el pecíolo: de la hoja hacia la raíz
      const chain: number[] = [];
      for (let k = L.node[i]; k >= 0 && sk.parent[k] >= 0; k = sk.parent[k]) chain.push(k);
      const top = sk.radius[chain[0]], base = sk.radius[chain[chain.length - 1]];
      expect(2 * top, `hoja ${i}`).toBeGreaterThan(L.length[i] / 40);
      expect(base, `hoja ${i}`).toBeGreaterThan(top * 1.2);
    }
  });
});

describe("el canto en el sombreador", () => {
  it("una hoja sin grosor (una sola capa) no pinta su envés como canto", () => {
    // con una capa (z = 1) el envés cumplía «capa > −0,98» y salía pintado como canto: sin la
    // normal de la copa, sin contraluz y con el color del haz, en todas las hojas de los árboles
    const { material } = leafMaterials(leafUniforms(), new Texture());
    const sh = { uniforms: {}, vertexShader: ShaderLib.lambert.vertexShader, fragmentShader: ShaderLib.lambert.fragmentShader };
    material.onBeforeCompile(sh as never, undefined as never);
    expect(sh.fragmentShader).toMatch(/gRim = uThick > 0\.0 &&/);
    expect(sh.fragmentShader).toMatch(/uniform float uThick;/);
  });
});
