/* Las suculentas en 3D: cada hoja con su pose de verdad (azimut áureo y elevación, pares
 * decusados, trenzas alrededor del tallo), nada detrás de la pared, y la hoja carnosa como un
 * cuerpo con grosor (render3d/succulent3d.ts), armado en node. */

import { describe, expect, it } from "vitest";
import { LEAVES } from "../src/leaves/spec";
import { Plant } from "../src/plant";
import { mocha } from "../src/render/palette";
import { registerBuiltins } from "../src/render3d/builtin";
import { plantDrawersFor } from "../src/render3d/registry";
import { buildFleshyInstances, fitFleshy, fleshyLeafMesh, fleshySection, isFleshy, profileAt, type FleshyInstances, type FleshySection } from "../src/render3d/succulent3d";
import { penetration3 } from "../src/core/geom";
import type { Species } from "../src/species/types";
import { agave, aloe, burrosTail, cooperi, echeveria, haworthia, jade, lithops, pearls } from "../src/species/succulent";
import type { DomWorld, Solid } from "../src/dom";
import { tracked } from "./helpers";

const world = (solids: Solid[]) => ({ solids, docW: 1400, docH: 1400, layoutVersion: 0 }) as unknown as DomWorld;
const ALL: [string, () => Species][] = [
  ["echeveria", () => echeveria()], ["aloe", () => aloe()], ["haworthia", () => haworthia()], ["cooperi", () => cooperi()],
  ["agave", () => agave()], ["jade", () => jade()], ["burrosTail", () => burrosTail()], ["pearls", () => pearls()], ["lithops", () => lithops()],
];

function grown(make: () => Species, seed = 5, pot = false) {
  const shelf = tracked({ x: 300, y: 700, w: 400, h: 40 });
  const p = new Plant(make(), { on: "x", ...(pot ? { pot: "terracotta" as const } : {}) }, seed);
  p.anchor = shelf;
  p.grow(world([{ ...shelf, ref: shelf, glyph: -1 }]), 0, mocha, true);
  return p.view!;
}

describe("las suculentas en 3D", () => {
  it("toda hoja trae su pose: punta y normal unitarias y perpendiculares", () => {
    for (const [name, make] of ALL) {
      const S = grown(make).sk.leaves;
      expect(S.count, name).toBeGreaterThan(0);
      for (let i = 0; i < S.count; i++) {
        const t = [S.tip[i * 3], S.tip[i * 3 + 1], S.tip[i * 3 + 2]], n = [S.normal[i * 3], S.normal[i * 3 + 1], S.normal[i * 3 + 2]];
        expect(Number.isNaN(t[0]), name).toBe(false);
        expect(Math.hypot(...t)).toBeCloseTo(1, 4);
        expect(Math.hypot(...n)).toBeCloseTo(1, 4);
        expect(Math.abs(t[0] * n[0] + t[1] * n[1] + t[2] * n[2])).toBeLessThan(1e-4);
      }
    }
  });

  it("nada detrás de la pared, en el suelo y en un macetero", () => {
    for (const [name, make] of ALL) for (const pot of [false, true]) {
      const v = grown(make, 7, pot), S = v.sk.leaves;
      for (let i = 0; i < v.sk.count; i++) expect(v.sk.z[i], name).toBeGreaterThanOrEqual(0);
      for (let i = 0; i < S.count; i++) {
        const k = S.node[i];
        expect(v.sk.z[k] + S.tip[i * 3 + 2] * S.length[i], `${name} hoja ${i}`).toBeGreaterThan(1);
      }
    }
  });

  it("una roseta es un volumen: hojas hacia quien mira y hacia atrás, en ángulo áureo", () => {
    for (const make of [() => echeveria(), () => agave(), () => aloe()]) {
      const S = grown(make).sk.leaves;
      let front = 0, back = 0;
      for (let i = 0; i < S.count; i++) { if (S.tip[i * 3 + 2] > 0.3) front++; if (S.tip[i * 3 + 2] < -0.3) back++; }
      expect(front).toBeGreaterThan(1);
      expect(back).toBeGreaterThan(0);
    }
  });

  it("el jade lleva pares decusados: uno de costado, el siguiente hacia quien mira", () => {
    const S = grown(() => jade()).sk.leaves;
    let deep = 0;
    for (let i = 0; i < S.count; i++) if (Math.abs(S.tip[i * 3 + 2]) > 0.4) deep++;
    expect(deep / S.count).toBeGreaterThan(0.2);
    expect(deep / S.count).toBeLessThan(0.8);
  });

  it("la hoja carnosa: cerrada, con grosor `thick` veces el ancho y las normales hacia afuera", () => {
    for (const name of ["echeveria", "aloe", "jade", "pearl", "lithops", "sedum"] as const) {
      const spec = LEAVES[name], M = fleshyLeafMesh(spec);
      const P = M.position, N = M.normal;
      let ymax = 0, zmin = 0, zmax = 0;
      for (let v = 0; v < P.length / 3; v++) { ymax = Math.max(ymax, Math.abs(P[v * 3 + 1])); zmin = Math.min(zmin, P[v * 3 + 2]); zmax = Math.max(zmax, P[v * 3 + 2]); }
      expect(ymax * 2, name).toBeCloseTo(spec.aspect, 1);
      expect((zmax - zmin) / (ymax * 2), name).toBeGreaterThan(spec.fleshy!.thick * 0.6);
      expect((zmax - zmin) / (ymax * 2), name).toBeLessThan(spec.fleshy!.thick * 1.05);
      // afuera: la normal apunta lejos del nervio (el eje x) en la mitad del largo
      let out = 0, cnt = 0;
      for (let v = 0; v < P.length / 3; v++) {
        if (P[v * 3] < 0.3 || P[v * 3] > 0.7) continue;
        cnt++;
        if (P[v * 3 + 1] * N[v * 3 + 1] + P[v * 3 + 2] * N[v * 3 + 2] > 0) out++;
      }
      expect(out / cnt, name).toBeGreaterThan(0.9);
    }
    expect(profileAt(LEAVES.echeveria, 0)).toBe(0);
    expect(profileAt(LEAVES.echeveria, 0.64)).toBeCloseTo(1, 3);
  });

  it("instancias: una por hoja, con el color de su hoja; el dibujo de las suculentas, solo", () => {
    const v = grown(() => echeveria());
    const I = buildFleshyInstances(v.sk, v.leaves.colors as string[], () => [0.2, 0.4, 0.6]);
    expect(I.count).toBe(v.sk.leaves.count);
    expect(I.tint[0]).toBeCloseTo(0.2);
    registerBuiltins();
    expect(isFleshy(v)).toBe(true);
    expect(plantDrawersFor(v).map((d) => d.name)).toEqual(["suculentas"]);
  });

  it("el grosor y la curva que dibuja el 3D no entran en un sólido (fitFleshy)", () => {
    // una hoja de agave casi horizontal, 1 px sobre una repisa, con la punta que cae (curva 0,4)
    const M = fleshyLeafMesh(LEAVES.agave), sec = fleshySection(M);
    const leaf = (): FleshyInstances => ({
      count: 1, base: Float32Array.from([500, 699, 20, 60]), tip: Float32Array.from([1, 0, 0]), norm: Float32Array.from([0, -1, 0]),
      tint: new Float32Array(4), shape: Float32Array.from([0.4, 1, 0.5, 1]),
    });
    // lo más hondo que entra lo que dibuja el sombreador (fleshyPose), con el k que quedó
    const deepest = (I: FleshyInstances, S: FleshySection, box: { x: number; y: number; w: number; h: number }) => {
      const L = I.base[3], c = I.shape[0], k = I.shape[3];
      let d = 0;
      for (let j = 0; j < S.u.length; j++) {
        const u = S.u[j], down = -(S.keel[j] - c * u * u * 0.5) * k * L;
        d = Math.max(d, penetration3(500 + u * L, 699 + down, 20, box, 0));
      }
      return d;
    };
    const shelf = { x: 300, y: 700, w: 400, h: 40 };
    const free = leaf();
    fitFleshy(free, sec, []);
    expect(free.shape[3]).toBe(1);
    expect(deepest(free, sec, shelf)).toBeGreaterThan(5);
    const I = leaf();
    fitFleshy(I, sec, [shelf]);
    expect(I.shape[3]).toBeLessThan(1);
    expect(deepest(I, sec, shelf)).toBeLessThan(0.2);
    // un macetero (glyph −2) no cuenta: lo dibuja el mismo lienzo
    const P = leaf();
    fitFleshy(P, sec, [{ ...shelf, glyph: -2 }]);
    expect(P.shape[3]).toBe(1);
  });
});
