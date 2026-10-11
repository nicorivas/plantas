/* Dónde están las piezas de las flores de una planta en este cuadro: para medir la penetración
 * (`Garden.penetration()`, que tiene que dar 0: ninguna parte de una planta delante del contenido).
 * La misma cuenta que el sombreador, con el reloj de flores y la pose de la física. Solo se miden
 * las flores cuya esfera toca un sólido: las demás no pueden entrar en él.
 */

import type { Box } from "../core/geom";
import { quatRotate } from "../core/quat";
import { hashSeed } from "../core/rng";
import type { PlantView } from "../plant";
import { prismDistance } from "../species/twigs";
import { flowerTime, layoutFlower, pieceNow, piecePoint, toPage } from "./geometry";
import { flowerStage } from "./phenology";
import { hookOf, planFlowers } from "../render3d/flowers3d";

const V = new Float32Array(3), L3 = [0, 0, 0], P3 = [0, 0, 0];

/** Llama a `fn` con puntos de cada pieza visible de las flores cercanas a un sólido. */
export function flowerProbes(v: PlantView, fn: (x: number, y: number, z: number) => void, solids: readonly Box[]) {
  const F = v.sk.flowers, B = v.bend;
  if (!F.count) return;
  let plan: ReturnType<typeof planFlowers> | null = null;
  const clock = v.bloom ?? v.opening;
  const st = { grow: 0, e: 0, w: 0, nod: 0 };
  const now = { L: 0, r0: 0, ab: 0, curl: 0, reflex: 0, alpha: 1 };
  for (let j = 0; j < F.count; j++) {
    const k = F.node[j], R = F.reach[j] + 1;
    let near = false;
    for (let m = 0; m < solids.length && !near; m++) if (prismDistance(B.x[k], B.y[k], B.z[k], solids[m]) <= R) near = true;
    if (!near) continue;
    plan ??= planFlowers(v, 1);
    const spec = plan.genomes[plan.of[j]];
    flowerStage(flowerTime(spec, F.birth[j], F.open[j]), clock, st);
    if (st.grow <= 0 && st.e <= 0) continue;
    const ax = plan.axis.subarray(j * 3, j * 3 + 3);
    const pieces = plan.pieces[j] ?? layoutFlower(spec, F.size[j], [ax[0], ax[1], ax[2]], hashSeed(v.sk.count, j * 7 + 3));
    // el cabeceo del botón gira la cabeza alrededor del nodo: se mide la cabeza en la esfera
    const nodding = (spec.budNod ?? 0) * st.nod > 0.05;
    if (nodding) { fn(B.x[k], B.y[k], B.z[k]); continue; }
    // abierta, la cabeza va al final del gancho enderezado
    const S = hookOf(spec, F.size[j]);
    for (const P of pieces) {
      pieceNow(P, st, now);
      if (now.alpha < 0.5) continue;
      for (const v2 of [0.5, 1]) for (const u of [-1, 0, 1]) {
        piecePoint(P, now, v2, u, L3, st.e);
        toPage(P, L3, P3);
        P3[0] += S * ax[0]; P3[1] += S * ax[1]; P3[2] += S * ax[2];
        quatRotate(B.q, k * 4, P3[0], P3[1], P3[2], V);
        fn(B.x[k] + V[0], B.y[k] + V[1], B.z[k] + V[2]);
      }
    }
  }
}
