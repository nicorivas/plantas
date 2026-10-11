/* Lo que arregló la integración de la tanda B: las hojas tardías que no se abrían nunca (la
 * conífera de la demo, las puntas de los árboles) y la hoja acorralada junto a una letra, que
 * ningún giro sacaba (el pothos de la barra de la landing, 3 a 5 px dentro del título). */

import { describe, expect, it } from "vitest";
import { type Box, penetration3 } from "../src/core/geom";
import { rng } from "../src/core/rng";
import { DEFAULT_LEAF, LeafModel } from "../src/physics/leaves";
import { Wind } from "../src/physics/wind";
import { OPEN_END, type PlantView, dressLeaves, openingAt } from "../src/plant";
import { mocha } from "../src/render/palette";
import { type AtlasCell, pickVariants } from "../src/render3d/atlas";
import { buildLeafInstances, leafLook3D, updateLeafInstances } from "../src/render3d/leaves3d";
import { sceneLight } from "../src/render3d/light";
import { SkeletonBuilder } from "../src/skeleton";
import { conifer } from "../src/species/conifer";
import { birch } from "../src/species/trees";
import type { Species } from "../src/species/types";
import { vine } from "../src/species/vine";
import { GROUND, context, growIn } from "./helpers";

const DT = 1 / 60;

function view(sp: Species, opening: number): PlantView {
  const { grown, model } = growIn(sp, context(GROUND, 0, 0.5));
  const sk = grown.skeleton;
  const look = sp.look(mocha);
  const leaves = new LeafModel(sk.leaves, { ...DEFAULT_LEAF }, rng(1), look.leaf.roll);
  dressLeaves(leaves, look, mocha, 3);
  leaves.pose(model, -Math.PI / 2, [], []);
  return { sk, bend: model, leaves, look, palette: mocha, progress: 1, opening, alpha: 1, upAngle: -Math.PI / 2, zRange: [0, 0] };
}

describe("todas las hojas se abren al terminar de crecer (los dos dibujos)", () => {
  it("el reloj de las hojas sigue después de crecer hasta abrir una nacida en 1", () => {
    expect(openingAt(0.5, 0.78, 2)).toBe(0.78);
    expect(openingAt(1, 1, 2)).toBe(1);
    expect(openingAt(3, 1, 2)).toBeCloseTo(OPEN_END, 6);
    expect(openingAt(0, 1, 0)).toBe(OPEN_END);
    expect(OPEN_END - 1).toBeGreaterThanOrEqual(0.12);
  });

  it("en el abedul y la conífera (cientos nacidas en 1), con el reloj al final ninguna queda a medio abrir", () => {
    for (const sp of [birch({ height: 400 }), conifer({ height: 300 })]) {
      const v = view(sp, 1), S = v.sk.leaves;
      let late = 0;
      for (let i = 0; i < S.count; i++) if (S.birth[i] > 0.88) late++;
      expect(late).toBeGreaterThan(0); // las hay: es lo que se arregla
      const V = pickVariants(S);
      const cells: AtlasCell[] = V.rep.map((i) => ({ box: [0, 1, -0.3, 0.3], front: [0, 0, 0.1, 0.1], back: [0.1, 0, 0.1, 0.1], color: v.leaves.colors[i] }));
      const I = buildLeafInstances(v, { variants: V, cells, look: leafLook3D(v.look.leaf, true, 10), toSun: sceneLight(mocha).toSun, seed: 1 });
      updateLeafInstances(I, v, 10);
      let half = 0;
      for (let i = 0; i < S.count; i++) if (I.base[i * 4 + 3] < S.length[i] - 1e-4) half++;
      expect(half).toBeGreaterThan(0); // con el reloj de antes (progress), a medio abrir
      updateLeafInstances(I, { ...v, opening: OPEN_END }, 10);
      for (let i = 0; i < S.count; i++) expect(I.base[i * 4 + 3]).toBeCloseTo(S.length[i], 4);
    }
  });
});

describe("una hoja acorralada se encoge en vez de entrar", () => {
  // un nodo en una muesca de 3 px entre dos letras, con otra encima: a ningún giro cabe una hoja de
  // 16 px (de punta hacia abajo, su ancho toca las dos), y voltearla en z no sirve (llegan a la pared)
  const letters: Box[] = [
    { x: 386, y: 470, w: 12.5, h: 80 },
    { x: 401.5, y: 470, w: 12.5, h: 80 },
    { x: 386, y: 455, w: 28, h: 12 },
  ];
  const species = (): Species => ({
    ...vine({ leaf: "pothos" }),
    grow() {
      const b = new SkeletonBuilder(8);
      const root = b.node(400, 620, -1, 0, 1, 0, 8);
      const n1 = b.node(400, 570, root, 0, 1, 0, 8);
      const n2 = b.node(400, 520, n1, 0, 1, 0, 8);
      b.leaf(n2, 0.4, 16, 1, 0, 1);
      return { skeleton: b.build({ radius: "given" }), pins: [{ node: root, side: 0, t: 0.5, off: 0 }] };
    },
  });
  const deepest = (leaves: LeafModel, model: never | Parameters<LeafModel["probes"]>[1], solids: Box[]) => {
    let d = 0;
    leaves.probes(0, model, (x, y, z) => { for (const b of solids) d = Math.max(d, penetration3(x, y, z, b, 0)); });
    return d;
  };

  it("lo justo para no entrar, quieta y con viento; y vuelve a abrirse cuando hay lugar", () => {
    const sp = species();
    const { grown, model } = growIn(sp, context(GROUND, 0, 0.3, [GROUND], 1));
    model.rebuild([], []);
    const leaves = new LeafModel(grown.skeleton.leaves, { ...sp.leaf }, rng(1));
    dressLeaves(leaves, sp.look(mocha), mocha, 9);
    leaves.pose(model, -Math.PI / 2, letters, []);
    expect(leaves.shown[0]).toBeLessThan(0.9);
    expect(leaves.shown[0]).toBeGreaterThan(0.05);
    expect(deepest(leaves, model, letters)).toBeLessThan(0.6);
    const wind = new Wind(3, { strength: 1 });
    let worst = 0;
    for (let k = 0; k < 240; k++) {
      wind.advance(DT);
      leaves.step(DT, k * DT, model, -Math.PI / 2, wind, null, letters, [], rng(k), null, null);
      worst = Math.max(worst, deepest(leaves, model, letters));
    }
    expect(worst).toBeLessThan(0.6);
    // sin las letras, se abre de nuevo en menos de un segundo
    for (let k = 0; k < 60; k++) leaves.step(DT, 5 + k * DT, model, -Math.PI / 2, wind, null, [], [], rng(k), null, null);
    expect(leaves.shown[0]).toBe(1);
  });
});
