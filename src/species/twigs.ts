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
import type { LeafGeom } from "../leaves/build";
import { type Vec3, norm, quatRotate } from "../core/quat";
import type { PlantView } from "../plant";
import { type Rng, range } from "../core/rng";
import type { ClusterSet } from "../skeleton";
import { type LeafAim, aimLeaf, branchDir } from "./phyllotaxis";

/** Hasta dónde llega una hoja desde su unión, en largos: el `reach` de los genomas, con margen. */
export const CLUSTER_REACH = 1.15;

/** Distancia de (x, y, z) a un prisma (su rectángulo, de su cara de atrás hacia quien mira). 0 adentro. */
export function prismDistance(x: number, y: number, z: number, b: Box): number {
  const dx = Math.max(b.x - x, 0, x - (b.x + b.w)), dy = Math.max(b.y - y, 0, y - (b.y + b.h));
  const back = b.back ?? 0;
  const dz = Math.max(back > 0 ? back - z : 0, b.front !== undefined ? z - b.front : 0, 0);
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
  /**
   * Cuánto mira cada hoja hacia quien mira, como mínimo (|n·z|). Una hoja de canto es una raya:
   * en una ramita sobra alguna, pero con miles de racimos las de canto se leían como trazos
   * peludos. Por omisión `FACING`.
   */
  facing?: number;
}

/** El mínimo de |n·z| de las hojas de un racimo por omisión. */
export const FACING = 0.42;

/**
 * Gira la normal `n` de una hoja alrededor de su eje `t` (la punta no cambia) lo mínimo para que
 * |n·z| llegue a `min`, del lado que ya miraba: si mostraba el envés, lo sigue mostrando.
 */
export function faceViewer(t: Vec3, n: Vec3, min: number): Vec3 {
  if (Math.abs(n[2]) >= min) return n;
  const b: Vec3 = [t[1] * n[2] - t[2] * n[1], t[2] * n[0] - t[0] * n[2], t[0] * n[1] - t[1] * n[0]];
  // n(θ) = n cos θ + b sen θ; su z, A cos θ + B sen θ, alcanza a lo más R
  const A = n[2], B = b[2], R = Math.hypot(A, B);
  const want = (n[2] < 0 ? -1 : 1) * Math.min(min, R * 0.999);
  if (R < 1e-6) return n;
  const phi = Math.atan2(B, A), d = Math.acos(Math.max(-1, Math.min(1, want / R)));
  const th = [phi - d, phi + d].reduce((u, v) => (Math.abs(wrap(u)) < Math.abs(wrap(v)) ? u : v));
  const c = Math.cos(th), s = Math.sin(th);
  return norm([n[0] * c + b[0] * s, n[1] * c + b[1] * s, n[2] * c + b[2] * s]);
}

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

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
      at.push(t * T); L.push(len); tips.push(tt); nrms.push(faceViewer(tt, nn, o.facing ?? FACING));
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

const V = new Float32Array(3), T = new Float32Array(3), N = new Float32Array(3);

/**
 * Las sondas de las hojas de los racimos en este cuadro, en 3D, con la misma cuenta que hace el
 * sombreador: la unión, y la punta, el medio y lo más ancho de cada lado de su hoja de referencia,
 * al largo y en la pose con que se dibujan. Para medir la penetración.
 */
export function clusterProbes(v: PlantView, fn: (x: number, y: number, z: number) => void, solids?: readonly Box[]) {
  const C: ClusterSet | undefined = v.sk.clusters;
  if (!C) return;
  const B = v.bend, q = B.q, g = v.opening;
  // un racimo cabe en su esfera: si la esfera no toca ningún prisma, ninguna de sus hojas entra
  // (con 40.000 hojas de racimo en la demo, medirlas todas costaba 100 ms)
  let near: Uint8Array | null = null;
  if (solids) {
    near = new Uint8Array(C.count);
    for (let c = 0; c < C.count; c++) {
      const k = C.node[c], R = C.radius[c] + 0.5;
      for (let m = 0; m < solids.length && !near[c]; m++) if (prismDistance(B.x[k], B.y[k], B.z[k], solids[m]) <= R) near[c] = 1;
    }
  }
  for (let j = 0; j < C.leaves; j++) {
    const c = C.of[j], k = C.node[c], k4 = k * 4, j3 = j * 3;
    if (near && !near[c]) continue;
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

/**
 * Ciñe cada racimo a sus hojas de verdad. Al crecer, su esfera se mide con `CLUSTER_REACH`, pero
 * cuánto llega una hoja lo sabe su genoma recién al vestirla (`LeafGeom.probes`): una hoja de arce
 * o de plátano llega a 1,7 largos de su unión. Sin esto, esas hojas salían de la esfera y entraban
 * hasta 2 px en una tarjeta cercana sin que lo viera nadie: ni la holgura del nodo ni
 * `penetration()`, que descarta los racimos cuya esfera no toca ningún prisma. Si hay lugar
 * (`room`, el radio libre del nodo), la esfera crece hasta sus hojas; si no, el racimo se achica
 * entero hasta caber en ella. `room` es el radio libre de cada racimo, por índice.
 */
export function fitClusters(C: ClusterSet, geoms: readonly (LeafGeom | undefined)[], room: (c: number) => number) {
  const ext = new Float32Array(C.count);
  for (let j = 0; j < C.leaves; j++) {
    const j3 = j * 3, L = C.length[j], f = C.flip[j];
    const ox = C.off[j3], oy = C.off[j3 + 1], oz = C.off[j3 + 2];
    const tx = C.tip[j3], ty = C.tip[j3 + 1], tz = C.tip[j3 + 2];
    const nx = C.normal[j3], ny = C.normal[j3 + 1], nz = C.normal[j3 + 2];
    const wx = f * (ny * tz - nz * ty), wy = f * (nz * tx - nx * tz), wz = f * (nx * ty - ny * tx);
    // la misma cuenta que `clusterProbes`: la unión y cada sonda de su hoja de referencia
    let e = Math.hypot(ox, oy, oz);
    const P = geoms[C.ref[j]]?.probes;
    if (!P) e = Math.max(e, Math.hypot(ox + tx * L, oy + ty * L, oz + tz * L));
    else for (let p = 0; p < P.length; p += 2) {
      const a = P[p] * L, b = P[p + 1] * L;
      e = Math.max(e, Math.hypot(ox + a * tx + b * wx, oy + a * ty + b * wy, oz + a * tz + b * wz));
    }
    const c = C.of[j];
    if (e > ext[c]) ext[c] = e;
  }
  const scale = new Float32Array(C.count).fill(1);
  for (let c = 0; c < C.count; c++) {
    const R = C.radius[c];
    if (ext[c] <= R) continue;
    const fit = Math.min(ext[c], Math.max(R, room(c)));
    scale[c] = fit / ext[c];
    C.radius[c] = fit;
  }
  for (let j = 0; j < C.leaves; j++) {
    const s = scale[C.of[j]];
    if (s === 1) continue;
    const j3 = j * 3;
    C.off[j3] *= s; C.off[j3 + 1] *= s; C.off[j3 + 2] *= s;
    C.length[j] *= s;
  }
}
