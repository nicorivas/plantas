import type { Box } from "../src/core/geom";
import { rng } from "../src/core/rng";
import type { Solid, Tracked } from "../src/dom";
import { BendModel } from "../src/physics/bend";
import { DEFAULT_Z } from "../src/plant";
import type { GrowContext, Grown, Side, Species } from "../src/species/types";
import { edgePoint, SIDE_NORMAL } from "../src/species/types";

/** Una escena con la geometría fraccionaria que devuelve getBoundingClientRect. */
export const GROUND: Box = { x: 0, y: 840, w: 1340, h: 60 };
export const CARDS: Box[] = [
  { x: 137.4062, y: 402.8281, w: 330.0, h: 118.5625 },
  { x: 505.7188, y: 300.1094, w: 330.0, h: 240.2031 },
  { x: 873.0312, y: 402.8281, w: 330.0, h: 118.5625 },
  { x: 412.5, y: 190.15625, w: 61.703125, h: 96.0 },
  { x: 476.203, y: 190.15625, w: 58.109375, h: 96.0 },
];
export const SCENE: Box[] = [GROUND, ...CARDS];
export const BOUNDS: Box = { x: 0, y: 0, w: 1340, h: 900 };

export function context(anchor: Box, side: Side, at: number, solids: Box[] = SCENE, seed = 7): GrowContext {
  const [x, y] = edgePoint(anchor, side, at, 0);
  const [ux, uy] = SIDE_NORMAL[side];
  return { rng: rng(seed), x, y, z: DEFAULT_Z, ux, uy, side, at, span: [0, 1], anchor, solids, bounds: BOUNDS };
}

export function growIn(sp: Species, ctx: GrowContext): { grown: Grown; model: BendModel; pinned: Uint8Array } {
  // como en el jardín: sin macetero, la especie elige a qué profundidad nace
  const grown = sp.grow(sp.depth !== undefined && ctx.z === DEFAULT_Z ? { ...ctx, z: sp.depth } : ctx);
  const pinned = new Uint8Array(grown.skeleton.count);
  for (const p of grown.pins) pinned[p.node] = 1;
  const model = new BendModel(grown.skeleton, pinned, { ...sp.bend });
  return { grown, model, pinned };
}

/** Pone los nodos clavados donde corresponde para la caja `anchor` de hoy. */
export function placePins(grown: Grown, model: BendModel, anchor: Box) {
  for (const p of grown.pins) {
    const [x, y] = edgePoint(anchor, p.side, p.t, p.off);
    model.x[p.node] = x; model.y[p.node] = y;
  }
}

export function tracked(b: Box): Tracked {
  return { el: null as unknown as Element, ...b, dx: 0, dy: 0, alive: true, visible: true, solid: true, letters: false, glyphs: null, glyphKey: "", anchors: 0 };
}

export function solid(t: Tracked): Solid {
  return { x: t.x, y: t.y, w: t.w, h: t.h, ref: t, glyph: -1 };
}

/** Profundidad desde el ancla: los primeros tramos nacen pegados a su div y no cuentan. */
export function depthFromPin(model: BendModel): Int32Array {
  const d = new Int32Array(model.n);
  for (let i = 0; i < model.n; i++) d[i] = model.pinned[i] || model.parent[i] < 0 ? 0 : d[model.parent[i]] + 1;
  return d;
}
