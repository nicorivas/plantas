/* Los racimos de hojas en la escena 3D (el modelo, en `species/twigs.ts`). Cada hoja de un racimo
 * es una instancia más de la malla de hojas de su planta: mismo atlas, mismo material, misma
 * sombra, ninguna llamada de dibujo nueva. Lo fijo (celda, tinte, doblez, luz de la copa) se arma
 * con las mismas reglas que las hojas sueltas (`leaves3d.ts` pasa `put` y `shade`); lo de cada
 * cuadro es la pose rígida de su nodo: la unión y la orientación de reposo giradas con el
 * cuaternión del doblado. Puro: se prueba en node.
 */

import { quatRotate } from "../core/quat";
import { rng } from "../core/rng";
import type { PlantView } from "../plant";
import type { ClusterSet, Skeleton } from "../skeleton";
import type { AtlasCell } from "./atlas";
import type { BuildLeafOptions, LeafInstances } from "./leaves3d";

/** Cuántas instancias piden los racimos de una planta. */
export function clusterLeafCount(sk: Skeleton): number {
  return sk.clusters?.leaves ?? 0;
}

/**
 * Lo fijo de las hojas de los racimos, desde la instancia `start`. Cada una toma la variante y el
 * color de su hoja de referencia (una hoja del esqueleto de ese mismo nodo o de uno cercano: las
 * de arriba más claras, las viejas con su daño), con un poco de azar en el tono.
 */
export function buildClusterInstances(
  I: LeafInstances, v: PlantView, o: BuildLeafOptions, start: number,
  put: (i: number, cell: AtlasCell, own: string) => void,
  shade: (i: number, x: number, y: number, z: number, round: number) => void,
) {
  const C = v.sk.clusters;
  if (!C) return;
  const r = rng(0x7a19 + C.leaves);
  const L3 = o.look, sk = v.sk;
  for (let j = 0; j < C.leaves; j++) {
    const i = start + j, ref = C.ref[j];
    const cell = o.cells[o.variants.of[ref]];
    if (!cell) continue;
    put(i, cell, v.leaves.colors[ref] ?? cell.color);
    // el mismo verde con su azar: una ramita no es de un color parejo
    const t = 1 + (r() - 0.5) * 0.16;
    for (let k = 0; k < 3; k++) I.tint[i * 3 + k] *= t;
    const line = !!v.leaves.geoms[ref]?.line;
    I.shape[i * 4] = line ? -1 : L3.fold * (0.6 + 0.8 * r());
    I.shape[i * 4 + 1] = line ? 0 : L3.curl * (0.5 + r());
    I.shape[i * 4 + 2] = C.flip[j];
    I.shape[i * 4 + 3] = L3.translucency;
    const k = C.node[C.of[j]];
    shade(i, sk.x[k] + C.off[j * 3], sk.y[k] + C.off[j * 3 + 1], sk.z[k] + C.off[j * 3 + 2], line ? 0.85 : L3.round);
  }
}

const V = new Float32Array(3);

/** Lo de este cuadro: cada hoja con la pose de su nodo, y el largo con lo que creció la planta. */
export function updateClusterInstances(I: LeafInstances, v: PlantView, start: number) {
  const C = v.sk.clusters;
  if (!C) return;
  const B = v.bend, q = B.q, g = v.progress;
  let last = -1, s = 0, k = 0;
  for (let j = 0; j < C.leaves; j++) {
    const c = C.of[j];
    if (c !== last) {
      last = c; k = C.node[c];
      s = Math.min(1, Math.max(0, (g - C.birth[c]) / 0.12));
    }
    const i = start + j, i4 = i * 4, i3 = i * 3, j3 = j * 3, k4 = k * 4;
    quatRotate(q, k4, C.off[j3], C.off[j3 + 1], C.off[j3 + 2], V);
    // el racimo crece desde su nodo: la ramita y las hojas, juntas
    I.base[i4] = B.x[k] + V[0] * s; I.base[i4 + 1] = B.y[k] + V[1] * s; I.base[i4 + 2] = B.z[k] + V[2] * s;
    I.base[i4 + 3] = C.length[j] * s;
    quatRotate(q, k4, C.tip[j3], C.tip[j3 + 1], C.tip[j3 + 2], V);
    I.tip[i3] = V[0]; I.tip[i3 + 1] = V[1]; I.tip[i3 + 2] = V[2];
    quatRotate(q, k4, C.normal[j3], C.normal[j3 + 1], C.normal[j3 + 2], V);
    I.norm[i3] = V[0]; I.norm[i3 + 1] = V[1]; I.norm[i3 + 2] = V[2];
  }
}

const T = new Float32Array(3), N = new Float32Array(3);

/**
 * Las sondas de las hojas de los racimos en este cuadro, en 3D: las de la forma de su hoja de
 * referencia (punta, medio, lo más ancho de cada lado), al largo y en la pose con que se dibujan.
 * Para medir la penetración.
 */
export function clusterProbes(v: PlantView, fn: (x: number, y: number, z: number) => void) {
  const C: ClusterSet | undefined = v.sk.clusters;
  if (!C) return;
  const B = v.bend, q = B.q, g = v.progress;
  for (let j = 0; j < C.leaves; j++) {
    const c = C.of[j], k = C.node[c], k4 = k * 4, j3 = j * 3;
    const s = Math.min(1, Math.max(0, (g - C.birth[c]) / 0.12));
    if (s <= 0) continue;
    const geom = v.leaves.geoms[C.ref[j]];
    quatRotate(q, k4, C.off[j3], C.off[j3 + 1], C.off[j3 + 2], V);
    const bx = B.x[k] + V[0] * s, by = B.y[k] + V[1] * s, bz = B.z[k] + V[2] * s;
    quatRotate(q, k4, C.tip[j3], C.tip[j3 + 1], C.tip[j3 + 2], T);
    quatRotate(q, k4, C.normal[j3], C.normal[j3 + 1], C.normal[j3 + 2], N);
    const f = C.flip[j], L = C.length[j] * s;
    const wx = f * (N[1] * T[2] - N[2] * T[1]), wy = f * (N[2] * T[0] - N[0] * T[2]), wz = f * (N[0] * T[1] - N[1] * T[0]);
    fn(bx, by, bz);
    const P = geom?.probes;
    if (!P) { fn(bx + T[0] * L, by + T[1] * L, bz + T[2] * L); continue; }
    for (let p = 0; p < P.length; p += 2) {
      const a = P[p] * L, b = P[p + 1] * L;
      fn(bx + a * T[0] + b * wx, by + a * T[1] + b * wy, bz + a * T[2] + b * wz);
    }
  }
}
