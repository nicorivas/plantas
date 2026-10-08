/* Racimos de hojas: lo que hace que una copa pese.
 *
 * Una copa real no es una hoja por nodo: es una ramita de cinco a quince hojas al final de cada
 * rama fina, y desde lejos esos racimos son la masa que la luz modela. Simular cada hoja
 * cuesta (0,29 µs por hoja y paso); un racimo no se simula: viaja rígido con la pose de su nodo
 * (el doblado ya mueve ese nodo con el viento), como los racimos de SpeedTree. Solo los dibuja
 * el 3D (`render3d/clusters.ts`).
 *
 * Lo que garantiza que no entren en el contenido: todas las hojas de un racimo caben en una
 * esfera de radio R alrededor de su nodo (la unión más el largo de la hoja, por su `reach`), y
 * ese R es la holgura de colisión del nodo en el doblado (`BendModel.setClearance`): la física
 * mantiene el nodo a R de todo prisma. Al crecer, R se achica hasta el espacio libre que hay
 * alrededor del nodo; si no cabe un racimo que valga la pena, no se pone.
 */

import type { Box } from "../core/geom";
import { type Vec3, norm } from "../core/quat";
import { type Rng, range } from "../core/rng";
import type { ClusterSet } from "../skeleton";
import { type LeafAim, aimLeaf, branchDir } from "./phyllotaxis";

/** Hasta dónde llega una hoja desde su unión, en largos: el `reach` de los genomas, con margen. */
export const CLUSTER_REACH = 1.15;

/** Distancia de (x, y, z) a un prisma (su rectángulo, de su cara de atrás hacia quien mira). 0 adentro. */
export function prismDistance(x: number, y: number, z: number, b: Box): number {
  const dx = Math.max(b.x - x, 0, x - (b.x + b.w)), dy = Math.max(b.y - y, 0, y - (b.y + b.h));
  const back = b.back ?? 0;
  const dz = back > 0 ? Math.max(back - z, 0) : 0;
  return Math.hypot(dx, dy, dz);
}

/** El radio libre alrededor de un punto: hasta el prisma más cercano y hasta la pared. */
export function freeRadius(x: number, y: number, z: number, solids: readonly Box[], wall: number): number {
  let r = z - wall;
  for (let k = 0; k < solids.length; k++) r = Math.min(r, prismDistance(x, y, z, solids[k]));
  return r;
}

export interface TwigOptions {
  /** Hojas del racimo. */
  leaves: number;
  /** Largo de la hoja más grande, en px. */
  size: number;
  /** Largo de la ramita, en largos de hoja. */
  twig: number;
  /** Divergencia entre hojas seguidas, radianes. */
  divergence: number;
  /** Ángulo del pecíolo con la ramita, de a a b, radianes. */
  petiole: [number, number];
  /** Hacia dónde mira cada hoja. */
  aim: LeafAim;
  /**
   * Si está, las hojas salen en dos filas en el plano perpendicular a esto (una ramita plana:
   * `plane` es su arriba), alternando de lado, en vez de en espiral alrededor de la ramita.
   */
  plane?: Vec3;
}

/** Junta los racimos de una planta mientras crece, y arma el `ClusterSet`. */
export class TwigBuilder {
  private node: number[] = [];
  private radius: number[] = [];
  private birth: number[] = [];
  private of: number[] = [];
  private off: number[] = [];
  private tip: number[] = [];
  private nrm: number[] = [];
  private len: number[] = [];
  private flip: number[] = [];
  private ref: number[] = [];

  get count() {
    return this.node.length;
  }

  get leafCount() {
    return this.of.length;
  }

  /**
   * Un racimo en el nodo `k` (en `p`), con la ramita hacia `h` (unitario). Las hojas salen a lo
   * largo de la ramita en espiral (la divergencia), cada una con su pecíolo y mirando a la luz
   * (`aimLeaf`); la de la punta sigue a la ramita. Las de la base, las más viejas, son las más
   * grandes. Si el racimo no cabe en `room` (el radio libre), se achica entero; si quedaría de
   * menos de la mitad, no se pone. Devuelve el radio, o 0.
   */
  add(r: Rng, k: number, p: Vec3, h: Vec3, o: TwigOptions, birth: number, ref: number, room: number): number {
    const m = Math.max(1, Math.round(o.leaves));
    const T = o.twig * o.size;
    const at: number[] = [], L: number[] = [], tips: Vec3[] = [], nrms: Vec3[] = [];
    let R = 0;
    const phi0 = r() * Math.PI * 2;
    for (let j = 0; j < m; j++) {
      const last = j === m - 1;
      // de la base a la punta de la ramita; la última, en la punta
      const t = last ? 1 : (j + 0.5) / m;
      const len = o.size * range(r, 0.8, 1.05) * (1 - 0.32 * t);
      const beta = last ? range(r, 0.05, 0.3) : range(r, o.petiole[0], o.petiole[1]);
      const pet = o.plane ? sideways(h, o.plane, beta, j % 2 ? 1 : -1) : branchDir(h, beta, phi0 + j * o.divergence);
      const [tt, nn] = aimLeaf(r, h, pet, o.aim);
      at.push(t * T); L.push(len); tips.push(tt); nrms.push(nn);
      R = Math.max(R, t * T + len * CLUSTER_REACH);
    }
    const s = Math.min(1, room / Math.max(1e-6, R));
    if (s < 0.5) return 0;
    const c = this.node.length;
    this.node.push(k); this.radius.push(R * s); this.birth.push(birth);
    for (let j = 0; j < m; j++) {
      this.of.push(c);
      this.off.push(h[0] * at[j] * s, h[1] * at[j] * s, h[2] * at[j] * s);
      this.tip.push(...tips[j]); this.nrm.push(...nrms[j]);
      this.len.push(L[j] * s);
      this.flip.push(r() < 0.5 ? -1 : 1);
      this.ref.push(ref);
    }
    return R * s;
  }

  build(): ClusterSet {
    return {
      count: this.node.length,
      node: Int32Array.from(this.node), radius: Float32Array.from(this.radius), birth: Float32Array.from(this.birth),
      leaves: this.of.length,
      of: Int32Array.from(this.of), off: Float32Array.from(this.off),
      tip: Float32Array.from(this.tip), normal: Float32Array.from(this.nrm),
      length: Float32Array.from(this.len), flip: Int8Array.from(this.flip), ref: Int32Array.from(this.ref),
    };
  }
}

/** Una dirección a `beta` de `h`, hacia un lado (±1), en el plano perpendicular a `up`. */
function sideways(h: Vec3, up: Vec3, beta: number, side: number): Vec3 {
  const s = norm([up[1] * h[2] - up[2] * h[1], up[2] * h[0] - up[0] * h[2], up[0] * h[1] - up[1] * h[0]]);
  if (!Number.isFinite(s[0])) return h;
  const cb = Math.cos(beta), sb = Math.sin(beta) * side;
  return norm([cb * h[0] + sb * s[0], cb * h[1] + sb * s[1], cb * h[2] + sb * s[2]]);
}

/** La dirección de una ramita: la de su rama, levantada hacia la luz y hacia afuera de la copa. */
export function twigDir(h: Vec3, up: Vec3, out: Vec3, lift: number, spread: number): Vec3 {
  const d = norm([h[0] + lift * up[0] + spread * out[0], h[1] + lift * up[1] + spread * out[1], h[2] + lift * up[2] + spread * out[2]]);
  // nunca hacia la pared más que lo que ya iba la rama
  if (d[2] < Math.min(0, h[2])) return norm([d[0], d[1], Math.min(0, h[2])]);
  return d;
}
