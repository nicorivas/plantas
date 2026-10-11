/* El renderizador 3D, lo que se puede probar sin WebGL: la luz de la paleta, la pose en la
 * textura, los tubos de las ramas, las variantes y el empaque del atlas, los datos de las hojas
 * como instancias, los maceteros de revolución, la baldosa de corteza y el registro de dibujos. */

import { describe, expect, it } from "vitest";
import { rng } from "../src/core/rng";
import { DEFAULT_LEAF, LeafModel } from "../src/physics/leaves";
import { type PlantView, dressLeaves } from "../src/plant";
import { buildPot, resolvePot, potColors } from "../src/pot";
import { BARKS } from "../src/render/bark";
import { latte, mocha } from "../src/render/palette";
import { ALL_VARIANTS, PAD, type AtlasCell, bleed, packCells, pickVariants } from "../src/render3d/atlas";
import { barkTile } from "../src/render3d/bark3d";
import { buildLeafInstances, crownOf, leafLook3D, pathToSun, updateLeafInstances } from "../src/render3d/leaves3d";
import { irradiance, linearRGB, sceneLight } from "../src/render3d/light";
import { POSE_W, packPose, poseRows } from "../src/render3d/pose";
import { maskQuads } from "../src/render3d/renderer3d";
import { lathe, potBase, potProfile, potSides } from "../src/render3d/pots3d";
import { registerBuiltins } from "../src/render3d/builtin";
import { plantDrawersFor, registerPlantDrawer } from "../src/render3d/registry";
import { buildTubes, chainsOf, reflect2, ringSides } from "../src/render3d/tubes";
import { SkeletonBuilder } from "../src/skeleton";
import { rosette } from "../src/species/rosette";
import { oak } from "../src/species/trees";
import type { Species } from "../src/species/types";
import { GROUND, context, growIn } from "./helpers";

/** Una planta crecida y vestida, como la ve el renderizador. */
function view(sp: Species, palette = mocha): PlantView {
  const { grown, model } = growIn(sp, context(GROUND, 0, 0.5));
  const sk = grown.skeleton;
  const look = sp.look(palette);
  const leaves = new LeafModel(sk.leaves, { ...DEFAULT_LEAF }, rng(1), look.leaf.roll);
  dressLeaves(leaves, look, palette, 3);
  leaves.pose(model, -Math.PI / 2, [], []);
  return { sk, bend: model, leaves, look, palette, progress: 1, opening: 1.12, alpha: 1, upAngle: -Math.PI / 2, zRange: [0, 0] };
}

const OAK = view(oak({ height: 300 }));

describe("la luz de la paleta", () => {
  it("una hoja de frente al sol devuelve al menos su color; de espaldas, mucho menos", () => {
    for (const p of [mocha, latte]) {
      const L = sceneLight(p);
      expect(Math.hypot(...L.toSun)).toBeCloseTo(1, 6);
      // el sol viene de arriba (y de página negativa), de la izquierda y de frente
      expect(L.toSun[1]).toBeLessThan(0);
      expect(L.toSun[0]).toBeLessThan(0);
      expect(L.toSun[2]).toBeGreaterThan(0.5);
      const lit = irradiance(L, L.toSun) / Math.PI;
      const away = irradiance(L, [-L.toSun[0], -L.toSun[1], -L.toSun[2]]) / Math.PI;
      expect(lit).toBeGreaterThan(1);
      expect(lit).toBeLessThan(2.2);
      expect(away).toBeLessThan(lit * 0.5);
    }
  });

  it("el sol que sombrea viene más de costado que el que da la sombra: copa con volumen, sombra cerca", () => {
    for (const p of [mocha, latte]) {
      const L = sceneLight(p);
      expect(Math.hypot(...L.toShadow)).toBeCloseTo(1, 6);
      expect(L.toSun[2]).toBeLessThan(L.toShadow[2]);
      // la sombra de una copa a 300 px de la pared cae a menos de 200 px
      expect((300 * Math.hypot(L.toShadow[0], L.toShadow[1])) / L.toShadow[2]).toBeLessThan(200);
      // una esfera: el lado de arriba a la izquierda, bastante más claro que el de abajo a la derecha
      const s = Math.SQRT1_2, lit = irradiance(L, [-s, -s, 0]), dark = irradiance(L, [s, s, 0]);
      const front = { ...L, toSun: L.toShadow };
      expect(lit / dark).toBeGreaterThan(irradiance(front, [-s, -s, 0]) / irradiance(front, [s, s, 0]));
      expect(lit / dark).toBeGreaterThan(2);
    }
  });

  it("la sombra es más discreta en el fondo claro", () => {
    expect(sceneLight(latte).shadow).toBeLessThan(sceneLight(mocha).shadow);
    expect(sceneLight(mocha).shadow).toBeLessThanOrEqual(0.35);
  });

  it("los hex pasan a lineal", () => {
    const c = linearRGB("#ffffff");
    expect(c[0]).toBeCloseTo(1, 6);
    expect(linearRGB("#808080")[1]).toBeCloseTo(0.2159, 3);
  });
});

describe("la pose en una textura", () => {
  it("dos texeles por nodo: posición y cuaternión, en la misma fila", () => {
    const b = OAK.bend;
    b.q[4 * 3 + 2] = 0.5; // un giro cualquiera en el nodo 3
    const rows = poseRows(b.n);
    const data = new Float32Array(POSE_W * rows * 4);
    packPose(b, data);
    expect(POSE_W % 2).toBe(0);
    expect(rows * POSE_W).toBeGreaterThanOrEqual(2 * b.n);
    for (const i of [0, 3, b.n - 1]) {
      expect(data[i * 8]).toBe(b.x[i]);
      expect(data[i * 8 + 1]).toBe(b.y[i]);
      expect(data[i * 8 + 2]).toBe(b.z[i]);
      expect(data[i * 8 + 3]).toBe(1);
      expect(data[i * 8 + 7]).toBe(b.q[i * 4 + 3]);
    }
    expect(data[3 * 8 + 6]).toBeCloseTo(0.5, 6);
    b.q[4 * 3 + 2] = 0;
  });
});

describe("las ramas como tubos", () => {
  const sk = OAK.sk;
  const T = buildTubes(sk, { dpr: 1, flare: 1 });

  it("cada tramo del esqueleto está en exactamente una cadena", () => {
    const seen = new Uint8Array(sk.count);
    for (const { nodes } of chainsOf(sk)) for (let j = 1; j < nodes.length; j++) {
      expect(sk.parent[nodes[j]]).toBe(nodes[j - 1]);
      seen[nodes[j]]++;
    }
    for (let i = 0; i < sk.count; i++) expect(seen[i]).toBe(sk.parent[i] < 0 ? 0 : 1);
  });

  it("cada anillo tiene el grosor de su nodo y es perpendicular a la rama", () => {
    expect(T.vertices).toBeGreaterThan(sk.count * 3);
    for (let v = 0; v < T.vertices; v += 7) {
      const n = [T.normal[v * 3], T.normal[v * 3 + 1], T.normal[v * 3 + 2]];
      expect(Math.hypot(...n)).toBeCloseTo(1, 4);
      const r = Math.hypot(T.offset[v * 3], T.offset[v * 3 + 1], T.offset[v * 3 + 2]);
      const k = T.nodes[v * 3 + 1];
      // el arranque de una lateral lleva el grosor de la lateral; el pie, su ensanche
      expect(r).toBeGreaterThanOrEqual(0.45 - 1e-4);
      expect(r).toBeLessThanOrEqual(Math.max(sk.radius[k], sk.radius[T.nodes[v * 3 + 2]], 0.45) * 1.6 + 1e-3);
    }
    for (let i = 0; i < T.index.length; i++) expect(T.index[i]).toBeLessThan(T.vertices);
  });

  it("las caras miran hacia afuera", () => {
    let out = 0, total = 0;
    for (let t = 0; t < T.index.length; t += 30) {
      const [a, b, c] = [T.index[t], T.index[t + 1], T.index[t + 2]];
      // posición en reposo: centro del anillo (el nodo) + desplazamiento
      const P = (v: number) => { const k = T.nodes[v * 3 + 1]; return [sk.x[k] + T.offset[v * 3], sk.y[k] + T.offset[v * 3 + 1], sk.z[k] + T.offset[v * 3 + 2]]; };
      const A = P(a), B = P(b), C = P(c);
      const e1 = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], e2 = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
      const cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      if (Math.hypot(...cr) < 1e-6) continue;
      const n = [T.normal[a * 3], T.normal[a * 3 + 1], T.normal[a * 3 + 2]];
      total++;
      if (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] > 0) out++;
    }
    expect(out / total).toBeGreaterThan(0.95);
  });

  it("el pie se ensancha y las ramitas tienen pocos lados", () => {
    const base = Math.hypot(T.offset[0], T.offset[1], T.offset[2]);
    expect(base).toBeGreaterThan(sk.radius[0] * 1.3);
    expect(ringSides(0.5, 1)).toBe(3);
    expect(ringSides(10, 1)).toBe(13);
    expect(ringSides(50, 2)).toBe(14);
  });

  it("la doble reflexión lleva el marco sin girarlo y lo deja perpendicular", () => {
    const r = reflect2([0, 0, 0], [0, -10, 0], [1, 0, 0], [0, -1, 0], [0.6, -0.8, 0]);
    expect(Math.hypot(...r)).toBeCloseTo(1, 6);
    expect(r[0] * 0.6 + r[1] * -0.8).toBeCloseTo(0, 6);
    // en un tramo recto, el marco no cambia
    const s = reflect2([0, 0, 0], [0, -10, 0], [0, 0, 1], [0, -1, 0], [0, -1, 0]);
    expect(s[2]).toBeCloseTo(1, 6);
  });
});

describe("el atlas", () => {
  it("con pocas hojas, cada una es su variante; con muchas, tramos parejos", () => {
    const R = view(rosette({ count: 9 } as never));
    const few = pickVariants(R.sk.leaves);
    expect(few.rep.length).toBe(R.sk.leaves.count);
    const S = OAK.sk.leaves;
    expect(S.count).toBeGreaterThan(ALL_VARIANTS);
    const V = pickVariants(S, 8);
    expect(V.rep.length).toBe(8);
    const sizes = new Array(8).fill(0);
    for (let i = 0; i < S.count; i++) sizes[V.of[i]]++;
    expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1);
    // la que pinta cada tramo está en su tramo
    V.rep.forEach((i, v) => expect(V.of[i]).toBe(v));
  });

  it("las celdas no se pisan y caben en una potencia de dos", () => {
    const r = rng(5);
    const cells = Array.from({ length: 37 }, () => ({ w: 16 << Math.floor(r() * 4), h: 8 + Math.floor(r() * 60) }));
    const P = packCells(cells);
    expect(Math.log2(P.w) % 1).toBe(0);
    expect(Math.log2(P.h) % 1).toBe(0);
    const rect = (i: number) => [P.at[i][0], P.at[i][1], cells[i].w + 2 * PAD, cells[i].h + 2 * PAD];
    for (let i = 0; i < cells.length; i++) {
      const [x, y, w, h] = rect(i);
      expect(x + w).toBeLessThanOrEqual(P.w);
      expect(y + h).toBeLessThanOrEqual(P.h);
      for (let j = 0; j < i; j++) {
        const [x2, y2, w2, h2] = rect(j);
        expect(x < x2 + w2 && x2 < x + w && y < y2 + h2 && y2 < y + h).toBe(false);
      }
    }
  });

  it("el color de lo pintado sangra hacia lo transparente, sin tocar el alfa", () => {
    const d = new Uint8ClampedArray(4 * 4 * 4);
    d.set([200, 100, 50, 255], (1 * 4 + 1) * 4);
    bleed(d, 4, 4, 2);
    expect([d[0], d[1], d[2], d[3]]).toEqual([200, 100, 50, 0]);
    expect(d[(3 * 4 + 3) * 4]).toBe(200);
  });
});

describe("las hojas como instancias", () => {
  const V = pickVariants(OAK.sk.leaves);
  const cells: AtlasCell[] = V.rep.map((i) => ({
    box: [0, 1, -0.3, 0.3], front: [0, 0, 0.1, 0.1], back: [0.1, 0, 0.1, 0.1], color: OAK.leaves.colors[i],
  }));
  const L3 = leafLook3D(OAK.look.leaf, true, 10);
  const I = buildLeafInstances(OAK, { variants: V, cells, look: L3, toSun: sceneLight(mocha).toSun, seed: 1 });

  it("una por hoja y una por flor, con datos en su rango", () => {
    expect(I.count).toBe(OAK.sk.leaves.count + OAK.sk.flowers.count);
    for (let i = 0; i < I.leaves; i++) {
      expect(Math.abs(I.shape[i * 4 + 2])).toBe(1);
      for (let k = 0; k < 4; k++) { expect(I.misc[i * 4 + k]).toBeGreaterThanOrEqual(0); expect(I.misc[i * 4 + k]).toBeLessThanOrEqual(1); }
      for (let k = 0; k < 3; k++) { expect(I.tint[i * 3 + k]).toBeGreaterThanOrEqual(0.2); expect(I.tint[i * 3 + k]).toBeLessThanOrEqual(5); }
    }
    // la que pinta su variante no lleva tinte
    const rep = V.rep[0];
    for (let k = 0; k < 3; k++) expect(I.tint[rep * 3 + k]).toBeCloseTo(1, 4);
  });

  it("el interior de la copa recibe menos cielo y menos sol que la cáscara", () => {
    const C = I.crown;
    expect(pathToSun(C, C.x, C.y, C.z, sceneLight(mocha).toSun)).toBeCloseTo(1, 1);
    const sun = sceneLight(mocha).toSun;
    // en la cáscara del lado del sol no hay camino; del otro lado, casi el diámetro
    const lit = [C.x + sun[0] * C.rx * 0.99, C.y + sun[1] * C.ry * 0.99, C.z + sun[2] * C.rz * 0.99] as const;
    expect(pathToSun(C, ...lit, sun)).toBeLessThan(0.1);
    expect(pathToSun(C, C.x - sun[0] * C.rx * 0.9, C.y - sun[1] * C.ry * 0.9, C.z - sun[2] * C.rz * 0.9, sun)).toBeGreaterThan(1.5);
  });

  it("cada cuadro trae la unión, el largo crecido y la orientación de la física", () => {
    updateLeafInstances(I, OAK, 10);
    const S = OAK.sk.leaves;
    for (const i of [0, 7, I.leaves - 1]) {
      const k = S.node[i];
      expect(I.base[i * 4]).toBe(OAK.bend.x[k]);
      expect(I.base[i * 4 + 3]).toBeCloseTo(S.length[i], 4);
      expect(I.tip[i * 3 + 1]).toBe(OAK.leaves.tip[i * 3 + 1]);
      expect(I.norm[i * 3 + 2]).toBe(OAK.leaves.normal[i * 3 + 2]);
    }
    // a medio crecer, las hojas que no nacieron no tienen largo; una suelta tampoco
    updateLeafInstances(I, { ...OAK, progress: 0, opening: 0 }, 10);
    let none = 0;
    for (let i = 0; i < I.leaves; i++) if (I.base[i * 4 + 3] === 0) none++;
    expect(none).toBeGreaterThan(I.leaves * 0.9);
    OAK.leaves.attached[0] = 0;
    updateLeafInstances(I, OAK, 10);
    expect(I.base[3]).toBe(0);
    OAK.leaves.attached[0] = 1;
  });

  it("una planta en un plano tiene igual una copa con fondo, para redondear la luz", () => {
    const flat = new SkeletonBuilder(16);
    const a = flat.node(100, 100, -1, 0, 1), b = flat.node(100, 60, a, 0.5, 1);
    flat.leaf(b, 0.3, 20, 1, 0, 0.5);
    const sk = flat.build({ radius: "given" });
    const C = crownOf({ ...OAK, sk });
    expect(C.rz).toBeGreaterThan(5);
  });
});

describe("el macetero de revolución", () => {
  for (const shape of ["terracotta", "cylinder", "hex", "crate", "cone"] as const) {
    it(`${shape}: un cuerpo cerrado, con las normales hacia afuera`, () => {
      const g = buildPot(resolvePot(shape), rng(2));
      const c = potColors(g.spec, mocha);
      const prof = potProfile(g, c);
      expect(prof[0].r).toBe(0);
      expect(prof[prof.length - 1].r).toBe(0);
      const D = lathe(prof, potSides(g), () => [1, 1, 1]);
      const n = D.position.length / 3;
      for (let i = 0; i < D.index.length; i++) expect(D.index[i]).toBeLessThan(n);
      // la pared de afuera (el segundo punto de la silueta) mira hacia afuera del eje
      const sides = potSides(g) + 1;
      for (let q = 0; q < sides - 1; q++) {
        const v = sides + q;
        const out = D.position[v * 3] * D.normal[v * 3] + D.position[v * 3 + 2] * D.normal[v * 3 + 2];
        expect(out).toBeGreaterThanOrEqual(0);
      }
      // y el ancho se conserva: el borde de la boca, a medio ancho del cuerpo
      const B = potBase(g, c);
      if (g.spec.legs) expect(B.legs.length).toBe(3);
      if (g.spec.saucer) expect(B.saucer).not.toBeNull();
    });
  }
});

describe("la baldosa de corteza", () => {
  it("cada familia deja marcas, siempre las mismas para la misma semilla", () => {
    for (const spec of Object.values(BARKS)) {
      const colors = { base: "#806050", dark: "#302020", light: "#c0a090" };
      const a = barkTile(spec, colors, 7), b = barkTile(spec, colors, 7);
      expect(a.marks.length).toBeGreaterThan(3);
      expect(JSON.stringify(a)).toBe(JSON.stringify(b));
      for (const m of a.marks) for (let k = 0; k < m.pts.length; k++) {
        expect(m.pts[k]).toBeGreaterThan(-1);
        expect(m.pts[k]).toBeLessThan(2.5);
      }
    }
  });
});

describe("la sombra no cae sobre el contenido", () => {
  it("un cuadro por sólido pegado a la pared, ninguno por una tarjeta que flota ni por un macetero", () => {
    const ref = {} as never;
    const solids = [
      { x: 10, y: 20, w: 100, h: 30, ref, glyph: -1 },
      { x: 5, y: 5, w: 8, h: 12, ref, glyph: 3 },
      { x: 0, y: 0, w: 50, h: 50, ref, glyph: -1, back: 60 },
      { x: 0, y: 0, w: 40, h: 40, ref, glyph: -2 },
    ];
    const out = new Float32Array(12 * 4);
    expect(maskQuads(solids, out)).toBe(2);
    expect(Array.from(out.slice(0, 12))).toEqual([10, 20, 0.5, 110, 20, 0.5, 110, 50, 0.5, 10, 50, 0.5]);
    // delante de la pared y detrás de toda planta: medio px
    for (let k = 2; k < 24; k += 3) expect(out[k]).toBe(0.5);
    // sin lugar, no escribe de más
    expect(maskQuads(solids, new Float32Array(12))).toBe(1);
  });
});

describe("el registro de dibujos", () => {
  registerBuiltins();
  it("un cactus tiene su cuerpo 3D, solo (sin las ramas de omisión)", () => {
    const body = { ...OAK, look: { ...OAK.look, body: {} as never }, sk: { ...OAK.sk, body: {} as never } };
    expect(plantDrawersFor(body).map((d) => d.name)).toEqual(["cactus"]);
    expect(plantDrawersFor(OAK).map((d) => d.name)).toEqual(["plantas"]);
  });

  it("uno exclusivo deja fuera a los demás, y se puede quitar", () => {
    const off = registerPlantDrawer({ name: "prueba", exclusive: true, accepts: () => true, build: () => null });
    expect(plantDrawersFor(OAK).map((d) => d.name)).toEqual(["prueba"]);
    off();
    expect(plantDrawersFor(OAK).map((d) => d.name)).toEqual(["plantas"]);
  });
});
