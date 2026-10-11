/* Los maceteros en 3D (render3d/pots3d.ts), en node: la piel proyectada de frente cae dentro de
 * su lugar de la textura, la boca se ve (lo de adelante baja, el fondo no se mueve), los canales
 * del acanalado, la cúpula de la kokedama, el vidrio con su cáscara y la tierra por dentro. */

import { describe, expect, it } from "vitest";
import { rng } from "../src/core/rng";
import { POT_FINISHES, POT_SHAPES, buildPot, potColors, resolvePot } from "../src/pot";
import { mocha } from "../src/render/palette";
import { FLUTES, glassShell, lathe, mouthTilt, potProfile, potSides, shearPot, skinLayout, soilDepth } from "../src/render3d/pots3d";

const white = () => [1, 1, 1] as [number, number, number];
const pot = (shape: (typeof POT_SHAPES)[number], finish?: (typeof POT_FINISHES)[number]) => {
  const g = buildPot(resolvePot({ shape, ...(finish ? { finish } : {}) }), rng(3));
  return { g, c: potColors(g.spec, mocha) };
};

describe("el macetero 3D", () => {
  it("toda forma y terminación: uv dentro de la textura y la piel dentro de su recuadro", () => {
    for (const shape of POT_SHAPES) for (const finish of POT_FINISHES) {
      const { g, c } = pot(shape, finish);
      const L = skinLayout(g, 2);
      const prof = potProfile(g, c);
      const D = lathe(prof, potSides(g), white, { W: g.spec.width, L });
      for (let i = 0; i < D.uv.length; i++) {
        expect(D.uv[i], `${shape}·${finish}`).toBeGreaterThanOrEqual(0);
        expect(D.uv[i], `${shape}·${finish}`).toBeLessThanOrEqual(1);
      }
      // la piel no se mete en la tierra de la derecha
      const skinRight = (g.spec.width + 2 * g.rimOut + 8) * 2;
      const cols = potSides(g) + 1;
      prof.forEach((p, j) => {
        if (p.paint !== "skin") return;
        for (let q = 0; q < cols; q++) expect(D.uv[(j * cols + q) * 2] * L.width).toBeLessThanOrEqual(skinRight + 1e-3);
      });
    }
  });

  it("la boca a la vista: lo de adelante baja, lo de atrás sube, el fondo queda en su lugar", () => {
    const { g, c } = pot("terracotta");
    const k = mouthTilt(g), H = g.spec.height;
    expect(k).toBeGreaterThan(0.05);
    const D = shearPot(lathe(potProfile(g, c), potSides(g), white), k, H, soilDepth(g));
    const P = D.position;
    let front = -Infinity, back = Infinity, bottom = 0;
    for (let v = 0; v < P.length / 3; v++) {
      const y = P[v * 3 + 1], z = P[v * 3 + 2];
      if (Math.abs(z) > g.half[0] * 0.9 && y < g.ry * 2) { if (z > 0) front = Math.max(front, y); else back = Math.min(back, y); }
      if (y > H - 1e-3) bottom = Math.max(bottom, y);
    }
    // la elipse de la boca: alto parecido al del 2D
    expect(front).toBeGreaterThan(g.ry * 0.7);
    expect(back).toBeLessThan(-g.ry * 0.7);
    expect(bottom).toBeCloseTo(H, 3);
    // las normales siguen unitarias y la pared de adelante sigue mirando hacia quien mira
    for (let v = 0; v < D.normal.length / 3; v++) expect(Math.hypot(D.normal[v * 3], D.normal[v * 3 + 1], D.normal[v * 3 + 2])).toBeCloseTo(1, 4);
  });

  it("la kokedama y la esfera no se deforman; la kokedama cierra arriba en una cúpula", () => {
    expect(mouthTilt(pot("kokedama").g)).toBe(0);
    expect(mouthTilt(pot("globe").g)).toBe(0);
    const { g, c } = pot("kokedama");
    const prof = potProfile(g, c);
    const top = prof[prof.length - 1];
    expect(top.r).toBe(0);
    expect(top.y).toBeCloseTo(-g.cap);
  });

  it("el acanalado tiene canales de verdad: el radio sube y baja FLUTES veces", () => {
    const { g, c } = pot("fluted");
    const sides = potSides(g);
    const prof = potProfile(g, c);
    const j = prof.findIndex((p) => (p.flute ?? 0) > 0);
    expect(j).toBeGreaterThan(0);
    const D = lathe(prof, sides, white);
    const r: number[] = [];
    for (let q = 0; q < sides; q++) { const o = (j * (sides + 1) + q) * 3; r.push(Math.hypot(D.position[o], D.position[o + 2])); }
    let peaks = 0;
    for (let q = 0; q < sides; q++) if (r[q] > r[(q + sides - 1) % sides] && r[q] >= r[(q + 1) % sides]) peaks++;
    expect(peaks).toBe(FLUTES);
  });

  it("vidrio: una cáscara aparte y adentro la tierra por capas, hasta la superficie", () => {
    for (const shape of ["globe", "cylinder"] as const) {
      const { g, c } = pot(shape, "glass");
      const shell = glassShell(g, c), inner = potProfile(g, c);
      // la cáscara no se cierra arriba (por la boca entra la planta)
      expect(shell[shell.length - 1].r).toBeGreaterThan(0);
      // lo de adentro, más angosto que la cáscara a toda altura
      for (const p of inner) {
        const k = Math.round((Math.max(0, p.y) / g.spec.height) * (g.half.length - 1));
        expect(p.r).toBeLessThan(g.half[k] + 1e-6);
      }
      expect(inner.some((p) => p.paint === "soil")).toBe(true);
    }
  });
});
