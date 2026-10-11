/* Las flores en el 3D, lo que se prueba sin WebGL: el plan (genoma, eje, malla o tarjeta), las
 * celdas del atlas, las instancias y cómo se empacan (lo que el sombreador desempaca), la
 * penetración de las piezas y el plan de las flores de siempre. */

import { describe, expect, it } from "vitest";
import { rng } from "../src/core/rng";
import { DEFAULT_LEAF, LeafModel } from "../src/physics/leaves";
import { type PlantView, dressLeaves } from "../src/plant";
import { latte, mocha } from "../src/render/palette";
import { FATE_CODE, RING_SECTORS } from "../src/flowers/geometry";
import { flowerProbes } from "../src/flowers/probes";
import { backOf } from "../src/flowers/paint";
import { hue, PARTS } from "../src/flowers/colors";
import { MESH_MIN_PX, type Rect, atlasCells, buildFlowerInstances, hookOf, planFlowers } from "../src/render3d/flowers3d";
import { flowers } from "../src/species/meadow";
import { daisy, foxglove, poppy } from "../src/species/blooms";
import { orchid, peaceLily } from "../src/species/foliage";
import { LEGACY } from "../src/skeleton";
import type { Species } from "../src/species/types";
import { CARDS, GROUND, SCENE, context, growIn } from "./helpers";

function view(sp: Species, anchor = GROUND, palette = mocha): PlantView {
  const { grown, model } = growIn(sp, context(anchor, 0, 0.5, SCENE, 4));
  const sk = grown.skeleton;
  const look = sp.look(palette);
  const leaves = new LeafModel(sk.leaves, { ...DEFAULT_LEAF }, rng(1), look.leaf.roll);
  dressLeaves(leaves, look, palette, 3);
  leaves.pose(model, -Math.PI / 2, [], []);
  return { sk, bend: model, leaves, look, palette, progress: 1, opening: 1.12, bloom: 1.12, alpha: 1, upAngle: -Math.PI / 2, zRange: [0, 0] };
}

/** Un atlas de mentira: todas las celdas en el mismo lugar (basta para armar las instancias). */
function fakeAtlas(plan: ReturnType<typeof planFlowers>, v: PlantView) {
  const { pieceCells, cardCells } = atlasCells(plan, v.sk.flowers.size, 2);
  const r: Rect = [0, 0, 0.1, 0.1];
  return {
    piece: new Map([...pieceCells.keys()].map((k) => [k, [r, r] as [Rect, Rect]])),
    card: new Map([...cardCells].map((k) => [k, [r, r] as [Rect, Rect]])),
    cardReach: new Map<number, number>(),
  };
}

describe("el plan de las flores", () => {
  it("cada flor tiene un genoma, un eje unitario y su nivel de detalle por tamaño", () => {
    const v = view(poppy({ size: 16 }));
    const plan = planFlowers(v, 2);
    const F = v.sk.flowers;
    expect(F.count).toBeGreaterThan(0);
    for (let j = 0; j < F.count; j++) {
      expect(plan.genomes[plan.of[j]].name).toBe("amapola");
      expect(Math.hypot(plan.axis[j * 3], plan.axis[j * 3 + 1], plan.axis[j * 3 + 2])).toBeCloseTo(1, 4);
      // 16 px de pétalo: su cabeza pasa de los 28 px de dispositivo, va en malla
      expect(plan.mesh[j]).toBe(1);
      expect(plan.pieces[j]!.length).toBeGreaterThan(10);
    }
    // a dpr 1 y chica, tarjeta
    const small = planFlowers(view(poppy({ size: 4 })), 1);
    expect(small.mesh.every((m) => m === 0)).toBe(true);
    expect(2 * 4 * 1).toBeLessThan(MESH_MIN_PX);
  });

  it("las flores de siempre reciben un genoma simple, uno por color y pétalos", () => {
    const v = view(flowers({ petals: 5 }));
    const plan = planFlowers(v, 2);
    expect(v.sk.flowers.genome.every((g) => g === LEGACY)).toBe(true);
    const names = new Set(Array.from(plan.of, (g) => plan.genomes[g].name));
    expect([...names].every((n) => n === "simple5")).toBe(true);
    // a lo más un genoma por color de la paleta
    expect(plan.genomes.length).toBeLessThanOrEqual(v.look.flowers.length);
  });

  it("el prado de siempre ahora es de cinco formas, en manchas", () => {
    const v = view(flowers({ density: 0.2 }));
    const F = v.sk.flowers;
    const forms = new Set(Array.from(F.genome));
    expect(v.look.blooms?.length).toBe(5);
    expect(forms.size).toBeGreaterThan(2);
    // manchas: flores vecinas a lo largo del borde comparten forma más que al azar
    const order = Array.from({ length: F.count }, (_, j) => j).sort((a, b) => v.sk.x[F.node[a]] - v.sk.x[F.node[b]]);
    let same = 0;
    for (let k = 1; k < order.length; k++) if (F.genome[order[k]] === F.genome[order[k - 1]]) same++;
    expect(same / (order.length - 1)).toBeGreaterThan(0.3);
  });
});

describe("las instancias", () => {
  it("una por pieza, más el gancho del botón que cuelga, más una por tarjeta", () => {
    const v = view(poppy({ size: 16 }));
    const plan = planFlowers(v, 2);
    const I = buildFlowerInstances(v, plan, fakeAtlas(plan, v));
    let want = 0;
    for (let j = 0; j < v.sk.flowers.count; j++) want += plan.pieces[j] ? plan.pieces[j]!.length + (hookOf(plan.genomes[plan.of[j]], v.sk.flowers.size[j]) > 0 ? 1 : 0) : 1;
    expect(I.count).toBe(want);
    // el gancho: tipo 3, con su largo en aRig.z
    const hooks = Array.from({ length: I.count }, (_, i) => i).filter((i) => I.look[i * 4 + 3] === 3);
    expect(hooks.length).toBe(v.sk.flowers.count);
    for (const i of hooks) expect(I.rig[i * 3 + 2]).toBeGreaterThan(1);
  });

  it("el sombreador desempaca lo mismo que se armó: tubo, soldadura, destino, curva del botón, cuarto del disco", () => {
    for (const sp of [foxglove({ size: 16 }), daisy({ size: 16 }), poppy({ size: 16 })]) {
      const v = view(sp);
      const plan = planFlowers(v, 2);
      const I = buildFlowerInstances(v, plan, fakeAtlas(plan, v));
      let i = 0;
      for (let j = 0; j < v.sk.flowers.count; j++) {
        const P = plan.pieces[j];
        if (!P) { i++; continue; }
        if (hookOf(plan.genomes[plan.of[j]], v.sk.flowers.size[j]) > 0) i++;
        for (const p of P) {
          // como en petalmat.ts: floor y lo que sobra, en float32
          const w = Math.fround(I.body[i * 4 + 3]), sectors = Math.floor(w), fuse = w - sectors;
          expect(sectors).toBe(p.sectors);
          if (p.sectors > 0) expect(p.fuse >= 1 ? fuse > 0.985 : Math.abs(fuse - p.fuse) < 1e-3).toBe(true);
          const t = Math.fround(I.time2[i * 4 + 1]);
          expect(Math.floor(t + 1e-3)).toBe(p.fate);
          expect((t - Math.floor(t + 1e-3)) * 2).toBeCloseTo(Math.min(1.98, p.budCurl), 2);
          if (p.kind === 1) expect(Math.floor(I.body[i * 4 + 2] + 0.5)).toBe(p.k);
          expect(I.look[i * 4 + 3]).toBe(p.kind);
          i++;
        }
      }
      expect(i).toBe(I.count);
    }
    expect(RING_SECTORS).toBe(4);
    expect(FATE_CODE.open).toBe(4);
  });
});

describe("contra el DOM", () => {
  it("ninguna pieza entra en un sólido, abierta o en botón", () => {
    for (const sp of [poppy(), daisy(), foxglove(), orchid(), peaceLily()]) {
      for (const clock of [0.7, 0.9, 1.12]) {
        const v = view(sp, CARDS[1]);
        v.bloom = clock;
        let worst = 0;
        flowerProbes(v, (x, y, z) => { for (const s of SCENE) { const d = Math.min(x - s.x, s.x + s.w - x, y - s.y, s.y + s.h - y); if (d > 0) worst = Math.max(worst, d); } }, SCENE);
        expect(worst, `${sp.kind} a ${clock}`).toBeLessThan(0.5);
      }
    }
  });
});

describe("los colores", () => {
  it("el envés sale del pigmento: igual con s = 0,5, más pálido con s = 0,8", () => {
    expect(backOf("#d8261c", 0.5)).toBe("#d8261c");
    const pale = backOf("#f38ba8", 0.8);
    const lum = (c: string) => { const n = parseInt(c.slice(1), 16); return ((n >> 16) & 255) + ((n >> 8) & 255) + (n & 255); };
    expect(lum(pale)).toBeGreaterThan(lum("#f38ba8"));
  });

  it("un color por paleta; la tinta lo da todo en su color", () => {
    expect(hue(PARTS.white, mocha)).not.toBe(hue(PARTS.white, latte));
    expect(hue(PARTS.white, { ...mocha, name: "ink", ink: "#123456" })).toBe("#123456");
  });
});
