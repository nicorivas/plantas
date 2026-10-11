/* Las flores con genoma en el dibujo 2D (el respaldo): cada una es su tarjeta (`paint.ts`,
 * `paintCard`), la flor pintada desde la inclinación más cercana a la suya, abierta o en botón,
 * estampada girada hacia donde apunta su eje en la página. Es la misma tarjeta que el 3D usa de
 * lejos, y el mismo tiempo (`phenology.ts`): en 2D también abren, se marchitan y caen.
 */

import type { PlantView } from "../plant";
import { LEGACY } from "../skeleton";
import { hookOf } from "../render3d/flowers3d";
import { CARD_VIEWS, cardView, paintCard } from "./paint";
import { facingAxis, flowerTime } from "./geometry";
import { flowerStage } from "./phenology";
import type { FlowerSpec } from "./spec";

const CELL = 64;
type Img = { canvas: HTMLCanvasElement | OffscreenCanvas; reach: number };
const cache = new WeakMap<FlowerSpec, Map<string, Img>>();

/** La tarjeta de un genoma en una paleta, una vista y abierta o en botón (cacheada). */
function card(spec: FlowerSpec, v: PlantView, view: number, open: boolean, wilted = false): Img {
  let m = cache.get(spec);
  if (!m) { m = new Map(); cache.set(spec, m); }
  const key = `${v.palette.name}|${view}|${open ? 1 : 0}|${wilted ? 1 : 0}`;
  let img = m.get(key);
  if (!img) {
    const cv = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(CELL, CELL) : Object.assign(document.createElement("canvas"), { width: CELL, height: CELL });
    const c = cv.getContext("2d") as CanvasRenderingContext2D;
    const reach = paintCard(c, spec, v.palette, CELL / 2, CELL / 2, CELL / 2, CARD_VIEWS[view], open ? 1 : 0, wilted ? 1 : 0);
    img = { canvas: cv, reach };
    m.set(key, img);
  }
  return img;
}

/**
 * Dibuja las flores con genoma de una planta (las de siempre las dibuja `canvas.ts` como antes).
 * `here(k)`: si el nodo k está en la capa que se dibuja.
 */
export function drawBlooms2D(c: CanvasRenderingContext2D, v: PlantView, here: (k: number) => boolean) {
  const F = v.sk.flowers, B = v.bend, sk = v.sk, blooms = v.look.blooms;
  if (!blooms?.length) return;
  const clock = v.bloom ?? v.opening;
  const st = { grow: 0, e: 0, w: 0, nod: 0 };
  for (let j = 0; j < F.count; j++) {
    const g = F.genome[j];
    if (g === LEGACY || g >= blooms.length) continue;
    const k = F.node[j];
    if (!here(k)) continue;
    const spec = blooms[g];
    flowerStage(flowerTime(spec, F.birth[j], F.open[j]), clock, st);
    if (st.grow <= 0 && st.e <= 0) continue;
    let ax = [F.axis[j * 3], F.axis[j * 3 + 1], F.axis[j * 3 + 2]];
    if (Number.isNaN(ax[0])) {
      const p = sk.parent[k];
      ax = facingAxis(spec.face, p >= 0 ? [sk.x[k] - sk.x[p], sk.y[k] - sk.y[p], sk.z[k] - sk.z[p]] : [0, -1, 0], spec.droop);
    }
    // la flor gira con su vara: el giro en la página del nodo (la física) sobre el eje en reposo
    const q = B.q, k4 = k * 4, turn = 2 * Math.atan2(q[k4 + 2], q[k4 + 3]);
    // el botón que cuelga: el eje cae hacia su lado en la página
    const nod = (spec.budNod ?? 0) * st.nod * (ax[0] >= 0 ? 1 : -1);
    const la = Math.hypot(ax[0], ax[1]);
    let up = la > 0.08 ? Math.atan2(ax[1], ax[0]) : -Math.PI / 2;
    up += turn + nod;
    // marchita, su propia tarjeta (pardo y caída): sin ella, en 2D una flor seca seguía fresca
    const img = card(spec, v, cardView(ax), st.e > 0.5, st.w > 0.5);
    const scale = (0.35 + 0.65 * st.grow) * (0.7 + 0.3 * st.e) * (1 - 0.25 * st.w);
    const half = ((img.reach * F.size[j]) / 0.92) * scale;
    const fade = spec.fate === "drop" ? 1 - Math.min(1, Math.max(0, (st.w - 0.55) / 0.45)) : 1;
    if (half < 0.3 || fade <= 0) continue;
    // abierta, la cabeza va al final del gancho enderezado
    const S = hookOf(spec, F.size[j]) * (1 - st.nod);
    const x = B.x[k] + Math.cos(up) * S, y = B.y[k] + Math.sin(up) * S;
    c.save();
    c.globalAlpha *= fade;
    // lo de arriba del dibujo (−y de la celda) hacia `up`
    c.translate(x, y);
    c.rotate(up + Math.PI / 2);
    c.drawImage(img.canvas as CanvasImageSource, -half, -half, 2 * half, 2 * half);
    c.restore();
  }
}
