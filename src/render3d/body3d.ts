/* El cuerpo de un cactus en 3D. Puro: arma arreglos (sin three.js), así se prueba en node; el
 * dibujo (bodies.ts) los sube.
 *
 * Cada parte (un tallo, un brazo, una paleta, un eslabón) es rígida, como en 2D (render/body.ts):
 * se arma una vez en su reposo, en el marco de su nodo base, y en cada cuadro solo gira con la
 * cuerda de su eje y crece desde su base (rigid.ts). Lo que se arma:
 *
 * - El cuerpo. Un tallo es una sucesión de secciones en estrella a lo largo del eje suavizado:
 *   r(θ) = R(s)·(1 − d·(1 − |cos(Nθ/2)|^q)), crestas en θ = 2πk/N y valles a medio camino, con
 *   torsión (referencias/arquitectura-3d.md §8, sobre Infinigen). Los valles, más oscuros: ahí
 *   llega menos luz. Una paleta o un eslabón, una sección elíptica girada `facing`.
 * - Por instancias: areolas, tubérculos, lana, frutos y estambres (esferas estiradas), tépalos y
 *   hojitas (pétalos curvos), espinas y pelo (cintas que miran a quien mira).
 *
 * Las mismas cuentas que el 2D (dónde va cada areola, cuántas espinas, hacia dónde abre una
 * flor), con la tercera dimensión de verdad en vez de proyectada. Lo que queda detrás del cuerpo
 * (la cámara mira siempre de frente) no se arma: no se vería.
 */

import { mix, shift } from "../core/color";
import { rng, type Rng } from "../core/rng";
import type { BodyData, BodyLook, BodyPart } from "../render/body";
import type { Skeleton } from "../skeleton";

type V3 = [number, number, number];

/** Una parte rígida: sus nodos base y punta y la ventana de crecimiento. */
export interface Rigid {
  base: number;
  tip: number;
  b0: number;
  b1: number;
}

/** Una malla con su parte por vértice, en el marco de cada parte. */
export interface PartMesh {
  position: Float32Array;
  normal: Float32Array;
  color: Float32Array;
  part: Float32Array;
  index: Uint32Array;
}

/** Instancias: parte, posición, marco (eje y arriba), escala y color. */
export interface PartInstances {
  count: number;
  part: Float32Array;
  off: Float32Array;
  axis: Float32Array;
  up: Float32Array;
  scale: Float32Array;
  color: Float32Array;
}

export interface CactusGeometry {
  parts: Rigid[];
  body: PartMesh;
  /** Esferas estiradas: tubérculos, frutos, estambres, el tubo de la flor (dan sombra). */
  blobs: PartInstances;
  /** Las esferas chicas (lana, areolas, gloquidios): sin sombra y con menos caras. */
  dots: PartInstances;
  /** Pétalos curvos: tépalos y hojitas. */
  petals: PartInstances;
  /** Cintas: espinas y pelo. */
  ribbons: PartInstances;
}

/** Junta instancias de a una. */
export class InstanceList {
  private a: number[][] = [[], [], [], [], [], []];
  push(part: number, off: ArrayLike<number>, axis: ArrayLike<number>, up: ArrayLike<number>, scale: ArrayLike<number>, color: ArrayLike<number>) {
    const [p, o, x, u, s, c] = this.a;
    p.push(part);
    o.push(off[0], off[1], off[2]); x.push(axis[0], axis[1], axis[2]); u.push(up[0], up[1], up[2]);
    s.push(scale[0], scale[1], scale[2]); c.push(color[0], color[1], color[2]);
  }
  get count() {
    return this.a[0].length;
  }
  build(keep: (i: number) => boolean = () => true): PartInstances {
    const [P, O, X, U, S, C] = this.a;
    const k: number[] = [];
    for (let i = 0; i < P.length; i++) if (keep(i)) k.push(i);
    const pick = (v: number[], w: number) => {
      const out = new Float32Array(k.length * w);
      k.forEach((i, j) => { for (let q = 0; q < w; q++) out[j * w + q] = v[i * w + q]; });
      return out;
    };
    return { count: k.length, part: pick(P, 1), off: pick(O, 3), axis: pick(X, 3), up: pick(U, 3), scale: pick(S, 3), color: pick(C, 3) };
  }
  /** El tamaño mayor de la instancia i. */
  size(i: number) {
    const s = this.a[4];
    return Math.max(s[i * 3], s[i * 3 + 1], s[i * 3 + 2]);
  }
}

/** Junta una malla de varias partes. */
export class MeshList {
  private P: number[] = [];
  private N: number[] = [];
  private C: number[] = [];
  private K: number[] = [];
  private I: number[] = [];
  get vertices() {
    return this.K.length;
  }
  vertex(p: ArrayLike<number>, n: ArrayLike<number>, c: ArrayLike<number>, part: number) {
    this.P.push(p[0], p[1], p[2]); this.N.push(n[0], n[1], n[2]); this.C.push(c[0], c[1], c[2]); this.K.push(part);
    return this.K.length - 1;
  }
  tri(a: number, b: number, c: number) {
    // el frente hacia afuera: el giro que deja la normal de la cara del lado de las normales
    const P = this.P, N = this.N;
    const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2];
    const vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
    const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
    const nx = N[a * 3] + N[b * 3] + N[c * 3], ny = N[a * 3 + 1] + N[b * 3 + 1] + N[c * 3 + 1], nz = N[a * 3 + 2] + N[b * 3 + 2] + N[c * 3 + 2];
    if (cx * nx + cy * ny + cz * nz < 0) this.I.push(a, c, b);
    else this.I.push(a, b, c);
  }
  build(): PartMesh {
    return {
      position: Float32Array.from(this.P), normal: Float32Array.from(this.N), color: Float32Array.from(this.C),
      part: Float32Array.from(this.K), index: Uint32Array.from(this.I),
    };
  }
}

const norm = (v: number[] | V3): V3 => {
  const m = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / m, v[1] / m, v[2] / m];
};
const cross = (a: ArrayLike<number>, b: ArrayLike<number>): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const add = (...vs: [number, ArrayLike<number>][]): V3 => {
  const o: V3 = [0, 0, 0];
  for (const [k, v] of vs) { o[0] += k * v[0]; o[1] += k * v[1]; o[2] += k * v[2]; }
  return o;
};
/** Una perpendicular cualquiera a un unitario. */
const perp = (a: V3): V3 => norm(Math.abs(a[2]) < 0.9 ? cross(a, [0, 0, 1]) : cross(a, [1, 0, 0]));

/** El eje de una parte, remuestreado cada `ds` px con una curva suave por los nodos, con marcos. */
export interface Axis3 {
  n: number;
  p: V3[];
  /** Tangente, y el marco que la acompaña: e1 al costado, e2 hacia quien mira (en reposo). */
  t: V3[];
  e1: V3[];
  e2: V3[];
  w: number[];
  s: number[];
  length: number;
}

export function axis3(pts: V3[], pw: number[], ds = 1.5): Axis3 {
  const X: V3[] = [], Wd: number[] = [];
  const m = pts.length;
  if (m === 1) pts = [pts[0], add([1, pts[0]], [1, [0, -0.01, 0]])];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const L = Math.hypot(p2[0] - p1[0], p2[1] - p1[1], p2[2] - p1[2]);
    const steps = Math.max(1, Math.ceil(L / (ds * 0.5)));
    for (let k = 0; k < steps; k++) {
      const t = k / steps, t2 = t * t, t3 = t2 * t;
      const cr = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      X.push([cr(p0[0], p1[0], p2[0], p3[0]), cr(p0[1], p1[1], p2[1], p3[1]), cr(p0[2], p1[2], p2[2], p3[2])]);
      Wd.push(pw[Math.min(i, pw.length - 1)] + ((pw[Math.min(i + 1, pw.length - 1)] - pw[Math.min(i, pw.length - 1)]) * t));
    }
  }
  X.push(pts[pts.length - 1]); Wd.push(pw[pw.length - 1]);
  const cum = [0];
  for (let i = 1; i < X.length; i++) cum.push(cum[i - 1] + Math.hypot(X[i][0] - X[i - 1][0], X[i][1] - X[i - 1][1], X[i][2] - X[i - 1][2]));
  const total = cum[cum.length - 1];
  const n = Math.max(2, Math.ceil(total / ds) + 1);
  const A: Axis3 = { n, p: [], t: [], e1: [], e2: [], w: [], s: [], length: total };
  let k = 0;
  for (let j = 0; j < n; j++) {
    const s = (j / (n - 1)) * total;
    while (k < cum.length - 2 && cum[k + 1] < s) k++;
    const f = cum[k + 1] > cum[k] ? (s - cum[k]) / (cum[k + 1] - cum[k]) : 0;
    A.p.push(add([1 - f, X[k]], [f, X[k + 1]]));
    A.w.push(Wd[k] + (Wd[k + 1] - Wd[k]) * f);
    A.s.push(s);
  }
  for (let j = 0; j < n; j++) {
    const a = A.p[Math.max(0, j - 1)], b = A.p[Math.min(n - 1, j + 1)];
    A.t.push(norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]));
  }
  // marcos por transporte paralelo: e2 empieza hacia quien mira (θ = 0 es el frente, como en 2D)
  let e2: V3 = norm(add([1, [0, 0, 1]], [-A.t[0][2], A.t[0]]));
  if (Math.abs(A.t[0][2]) > 0.98) e2 = perp(A.t[0]);
  for (let j = 0; j < n; j++) {
    const T = A.t[j];
    const d = e2[0] * T[0] + e2[1] * T[1] + e2[2] * T[2];
    e2 = norm([e2[0] - d * T[0], e2[1] - d * T[1], e2[2] - d * T[2]]);
    A.e2.push(e2);
    A.e1.push(cross(e2, T));
  }
  return A;
}

/** Lo que el armado necesita saber del color: de un color con nombre a lineal. */
export type ToRGB = (c: string) => V3;

interface Ctx {
  look: BodyLook;
  rgb: ToRGB;
  M: MeshList;
  blobs: InstanceList;
  petals: InstanceList;
  ribbons: InstanceList;
}

const smooth = (a: number, b: number, v: number) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** ¿Se ve desde adelante? Lo que mira hacia la pared y no asoma por la silueta, no. */
const visible = (n: V3) => n[2] > -0.35 || Math.abs(n[0]) > 0.8;

/** Las normales de una grilla de anillos (j a lo largo, v alrededor, cerrada), por diferencias. */
function gridNormals(P: V3[], rings: number, M: number, fallback: (j: number, v: number) => V3): V3[] {
  const N: V3[] = [];
  for (let j = 0; j < rings; j++) for (let v = 0; v < M; v++) {
    const a = P[j * M + ((v + 1) % M)], b = P[j * M + ((v + M - 1) % M)];
    const c = P[Math.min(rings - 1, j + 1) * M + v], d = P[Math.max(0, j - 1) * M + v];
    const du = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dj = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
    let n = cross(dj, du);
    const f = fallback(j, v);
    const m = Math.hypot(n[0], n[1], n[2]);
    if (m < 1e-6) n = f;
    else {
      n = [n[0] / m, n[1] / m, n[2] / m];
      if (n[0] * f[0] + n[1] * f[1] + n[2] * f[2] < 0) n = [-n[0], -n[1], -n[2]];
    }
    N.push(n);
  }
  return N;
}

/** Una grilla de anillos cerrada, con una tapa en cada punta (centro de la base y de la punta). */
function emitGrid(c: Ctx, part: number, P: V3[], N: V3[], C: V3[], rings: number, M: number, bottom: V3, top: V3, tN: V3, bN: V3) {
  const base = c.M.vertices;
  for (let i = 0; i < P.length; i++) c.M.vertex(P[i], N[i], C[i], part);
  for (let j = 0; j < rings - 1; j++) for (let v = 0; v < M; v++) {
    const a = base + j * M + v, b = base + j * M + ((v + 1) % M), d = a + M, e = b + M;
    c.M.tri(a, b, d); c.M.tri(b, e, d);
  }
  const b0 = c.M.vertex(bottom, bN, C[0], part), t0 = c.M.vertex(top, tN, C[C.length - 1], part);
  for (let v = 0; v < M; v++) {
    c.M.tri(b0, base + ((v + 1) % M), base + v);
    c.M.tri(t0, base + (rings - 1) * M + v, base + (rings - 1) * M + ((v + 1) % M));
  }
}

/**
 * Un tallo con costillas (o liso): el cuerpo, y encima sus areolas, espinas, lana, pelo,
 * hojitas, corona, flores y frutos. `pts` en el marco de la parte (el origen en su base).
 */
function ribbed(c: Ctx, k: number, part: BodyPart, pts: V3[], pw: number[], r: Rng) {
  const S = c.look.style, Col = c.look.colors;
  // los anillos, cada pocos px: un tallo grueso es casi recto entre anillos; los segmentos de la
  // trigona piden al menos seis por segmento
  const wm = Math.max(...pw);
  let ds = Math.max(1.5, Math.min(4, wm / 5));
  if (S.segment > 0) ds = Math.min(ds, S.segment / 6);
  const A = axis3(pts, pw, ds);
  const N = part.ribs, d = N > 0 ? part.depth : 0;
  // crestas anchas y valles en V (saguaro); con costillas hondas y pocas, crestas afiladas (trigona)
  const q = d > 0.3 ? 1.6 : 0.75;
  // alrededor: cuatro a seis vértices por costilla y no más de uno cada ~0,8 px de perímetro
  const M = N > 0 ? Math.min(144, N * 6, Math.max(N * 4, Math.ceil((2 * Math.PI * wm) / 0.8))) : Math.max(12, Math.min(40, Math.ceil((2 * Math.PI * wm) / 1.2)));
  const n = A.n;
  const W = A.w.map((w, j) => {
    if (S.segment <= 0) return w;
    const f = (A.s[j] % S.segment) / S.segment;
    return w * (0.88 + 0.12 * Math.pow(Math.sin(Math.PI * f), 0.6));
  });
  const body = c.rgb(shift(Col.body, 0, 0, -part.shade));
  const P: V3[] = [], C: V3[] = [];
  const rad = (j: number, v: number): V3 => {
    const th = part.phase + part.twist * A.s[j] + (v / M) * Math.PI * 2;
    return add([Math.sin(th), A.e1[j]], [Math.cos(th), A.e2[j]]);
  };
  for (let j = 0; j < n; j++) for (let v = 0; v < M; v++) {
    const cv = N > 0 ? Math.pow(Math.abs(Math.cos((N * (v / M) * Math.PI * 2) / 2)), q) : 1;
    const rr = W[j] * (1 - d * (1 - cv));
    P.push(add([1, A.p[j]], [rr, rad(j, v)]));
    // el valle recibe menos luz; la base, junto a la tierra, también
    const ao = (1 - Math.min(0.45, d * 1.8) * Math.pow(1 - cv, 1.4)) * (0.82 + 0.18 * smooth(0, W[0] * 0.8, A.s[j]));
    C.push([body[0] * ao, body[1] * ao, body[2] * ao]);
  }
  const Nn = gridNormals(P, n, M, (j, v) => rad(j, v));
  emitGrid(c, k, P, Nn, C, n, M, A.p[0], A.p[n - 1], A.t[n - 1], add([-1, A.t[0]]));

  // las areolas: sobre las crestas, desfasadas medio paso; o en espiral áurea (tubérculos, liso)
  const areoles: { j: number; th: number; s: number }[] = [];
  const at = (s: number) => Math.max(0, Math.min(n - 1, Math.round((s / A.length) * (n - 1))));
  const top = A.length;
  if (S.areole > 0) {
    if (S.tubercles || N === 0) {
      let s = top - S.areole * 0.4, i = 0;
      while (s > S.areole * 0.3 && i < 4000) {
        const j = at(s);
        areoles.push({ j, th: part.phase + i * 2.39996, s });
        s -= (S.areole * S.areole) / (2 * Math.PI * Math.max(W[j], S.areole * 0.6));
        i++;
      }
    } else {
      for (let i = 0; i < N; i++) {
        let s = S.areole * (0.5 + 0.5 * (i % 2)) + r() * S.areole * 0.3;
        while (s < top - 0.5) {
          const j = at(s);
          if (W[j] > 0.8) areoles.push({ j, th: part.phase + part.twist * s + (i * Math.PI * 2) / N, s });
          s += S.areole * (part.crown && s > top - W[0] * 1.2 ? 0.65 : 1) * (0.9 + 0.2 * r());
        }
      }
    }
  }
  const wool = c.rgb(Col.wool), wmax = Math.max(...W);
  const rt = S.areole * 0.42;
  const tub = c.rgb(shift(Col.body, 0, 0, -part.shade + 0.02));
  for (const a of areoles) {
    const j = a.j;
    const Er = add([Math.sin(a.th), A.e1[j]], [Math.cos(a.th), A.e2[j]]);
    const Et = add([Math.cos(a.th), A.e1[j]], [-Math.sin(a.th), A.e2[j]]);
    if (!visible(Er)) continue;
    const T = A.t[j];
    let p = add([1, A.p[j]], [W[j], Er]);
    // el tubérculo: un cono corto que asoma; la areola en su punta
    if (S.tubercles) {
      c.blobs.push(k, p, Er, T, [rt * 0.95, rt, rt * 0.85], tub);
      p = add([1, p], [rt * 0.8, Er]);
    }
    const t = a.s / top;
    const fresh = part.crown ? smooth(0.6, 0.95, t) : 0.2;
    const col = c.rgb(mix(Col.spineOld, Col.spineNew, Math.round(Math.min(1, fresh + (r() - 0.5) * 0.3) * 4) / 4));
    // una cinta de menos de ~0,7 px casi no cubre píxeles y se ve más oscura que el trazo del 2D
    const go = (along: number, around: number, out: number, len: number, wd = Math.max(0.7, S.spineWidth * 1.15)) =>
      c.ribbons.push(k, add([1, p], [0.2, Er]), norm(add([along, T], [around, Et], [out, Er])), [0, 0, 0], [len, wd, 0], col);
    for (let i = 0; i < S.radial; i++) {
      const al = (i * Math.PI * 2) / S.radial + r() * 0.5;
      go(Math.cos(al), Math.sin(al), 0.35, S.radialLength * (0.75 + 0.5 * r()));
    }
    for (let i = 0; i < S.central; i++) go(0.35 + (r() - 0.5) * 0.4, (r() - 0.5) * 0.5, 0.9, S.centralLength * (0.8 + 0.4 * r()));
    // el pelo del viejito: largo y blando, cae; la base lo pierde
    if (S.hair > 0 && t > 0.14) {
      for (let i = 0; i < 3; i++) {
        const len = S.hair * wmax * (0.5 + 0.7 * r()) * Math.min(1, (t - 0.1) * 4);
        c.ribbons.push(k, p, norm(add([-0.45, T], [(r() - 0.5) * 1.2, Et], [0.85, Er])), [0, 0, 0], [len, 0.9, len * 0.35], wool);
      }
    }
    // la lana, sobre la base de las espinas; más en la corona
    const kw = part.crown ? 1 + 0.8 * smooth(0.75, 1, t) : 1;
    const ww = S.wool * kw * (0.85 + 0.3 * r());
    if (ww > 0) c.blobs.push(k, p, T, Er, [ww, ww, ww * 0.6], wool);
    // las hojitas en gota de la trigona: en los tramos de arriba
    if (S.leaves > 0) {
      const from = top - (S.segment || 30) * 2.5;
      if (a.s >= from && r() > 0.35) {
        const len = S.leaves * (0.55 + (0.45 * (a.s - from)) / Math.max(1, top - from)) * (0.7 + 0.5 * r());
        const dir = norm(add([0.75, T], [0.65, Er]));
        c.petals.push(k, p, dir, norm(add([1, T], [-(T[0] * dir[0] + T[1] * dir[1] + T[2] * dir[2]), dir])), [len, len * 0.32, len * 0.2], c.rgb(Col.leaf));
      }
    }
  }
  // la corona: un mechón de lana en el ápice
  const jt = n - 1;
  if (part.crown && S.wool > 0) {
    const rr = Math.min(wmax * 0.45, 7);
    for (let i = 0; i < 10; i++) {
      const u = (r() - 0.5) * 2, v = (r() - 0.5) * 2;
      const p = add([1, A.p[jt]], [-rr * (0.15 + 0.35 * r()), A.t[jt]], [u * rr, A.e1[jt]], [v * rr * 0.8 + rr * 0.3, A.e2[jt]]);
      const s = S.wool * (1.3 + 0.8 * r());
      c.blobs.push(k, p, A.t[jt], A.e2[jt], [s, s, s * 0.7], c.rgb(i % 3 === 0 ? mix(Col.wool, Col.spineNew, 0.35) : Col.wool));
    }
  }
  // flores y frutos cerca del ápice: los de los costados primero
  const K = part.flowers + part.fruits;
  if (K > 0) {
    let j0 = jt;
    while (j0 > 0 && W[j0] < wmax * 0.6) j0--;
    for (let i = 0; i < K; i++) {
      const u = K === 1 ? (r() - 0.5) * 0.4 : -1 + (2 * i) / (K - 1);
      // de frente y a los costados: el ángulo alrededor, desde quien mira
      const th = u * 1.2 + (r() - 0.5) * 0.2;
      const j = Math.min(jt, j0 + Math.floor(r() * Math.max(1, (jt - j0) * 0.6)));
      const Er = add([Math.sin(th), A.e1[j]], [Math.cos(th), A.e2[j]]);
      const p = add([1, A.p[j]], [W[j] * 0.92, Er]);
      const ax = norm(add([0.85, A.t[j]], [0.75, Er]));
      const size = Math.max(5, S.flower * wmax) * (0.85 + 0.3 * r());
      if (i < part.flowers) flower(c, k, p, ax, size, Col.flowers[(part.bloom + (i % 2)) % Col.flowers.length], Col.pollen, r);
      else fruit(c, k, p, ax, size * 0.6, Col.fruit);
    }
  }
}

/**
 * Una flor de cactus: un tubo corto y un embudo de tépalos en dos vueltas, los de afuera más
 * abiertos y oscuros, con los estambres al centro. `ax` es hacia dónde abre.
 */
export function flower(c: Ctx, k: number, p: V3, ax: V3, size: number, color: string, pollen: string, r: Rng) {
  const u = perp(ax), v = cross(ax, u);
  const tube = size * 0.38;
  c.blobs.push(k, add([1, p], [tube * 0.5, ax]), ax, u, [tube * 0.6, size * 0.16, size * 0.16], c.rgb(shift(color, 0, -0.05, -0.1)));
  const mouth = add([1, p], [tube, ax]);
  const P = 7 + Math.floor(r() * 4), ph = r() * 6;
  for (const pass of [0, 1]) {
    const open = pass ? 0.62 : 1.0;
    const col = c.rgb(pass ? color : shift(color, 4, -0.03, -0.09));
    for (let i = 0; i < P; i++) {
      const phi = ph + ((i + pass * 0.5) / P) * Math.PI * 2 + (r() - 0.5) * 0.2;
      const rad = add([Math.cos(phi), u], [Math.sin(phi), v]);
      const dir = norm(add([Math.cos(open), ax], [Math.sin(open), rad]));
      // la cara de adentro del embudo mira hacia el eje
      const dd = ax[0] * dir[0] + ax[1] * dir[1] + ax[2] * dir[2];
      const up = norm(add([1, ax], [-dd, dir]));
      const L = size * (pass ? 0.5 : 0.58) * (0.85 + 0.3 * r());
      c.petals.push(k, mouth, dir, up, [L, L * 0.36, L * 0.25], col);
    }
  }
  const pc = c.rgb(pollen);
  c.blobs.push(k, add([1, mouth], [size * 0.06, ax]), ax, u, [size * 0.1, size * 0.1, size * 0.1], pc);
}

/** Un fruto ovoide. */
function fruit(c: Ctx, k: number, p: V3, ax: V3, size: number, color: string) {
  c.blobs.push(k, add([1, p], [size * 0.45, ax]), ax, perp(ax), [size * 0.55, size * 0.38, size * 0.38], c.rgb(color));
}

/**
 * Una paleta de Opuntia o un eslabón de Schlumbergera: sección elíptica, girada `facing`
 * alrededor de su eje. El perfil, los dientes, las areolas en quincunce (en las dos caras) y las
 * flores y frutos del canto, como en 2D.
 */
function flat(c: Ctx, k: number, part: BodyPart, b: V3, e: V3, r: Rng) {
  const S = c.look.style, Col = c.look.colors;
  const link = part.kind === "link";
  const Lp = Math.hypot(e[0] - b[0], e[1] - b[1], e[2] - b[2]) || 1;
  const T = norm([e[0] - b[0], e[1] - b[1], e[2] - b[2]]);
  let e2: V3 = norm(add([1, [0, 0, 1]], [-T[2], T]));
  if (Math.abs(T[2]) > 0.98) e2 = perp(T);
  const e1 = cross(e2, T);
  const psi = part.facing, cp = Math.cos(psi), sp = Math.sin(psi);
  const Wd = add([cp, e1], [-sp, e2]), Td = add([sp, e1], [cp, e2]);
  const half = part.width / 2, thick = link ? 0.16 : 0.13;
  const wob = r() * 6;
  const tl = Math.min(4.5, part.width * 0.34) / Math.max(1, half);
  const teeth = [0.97, ...Array.from({ length: S.teeth }, (_, q) => 0.5 + q * 0.22)];
  const prof = (u: number) => {
    if (!link) return Math.pow(Math.sin(Math.PI * Math.pow(u, 0.78)), 0.62) * (1 + 0.05 * Math.sin(u * 7 + wob));
    let w = Math.min(1, 0.32 + u * 2.7) * (u > 0.8 ? 1 - (u - 0.8) * 0.8 : 1) * (1 + 0.04 * Math.sin(u * 9 + wob));
    // los dientes del eslabón: puntas en el borde
    for (const u0 of teeth) w += tl * 0.8 * Math.max(0, 1 - Math.abs(u - u0) / 0.07);
    return w;
  };
  const rings = 26, V = 24;
  const body = c.rgb(shift(!link && part.age > 0.6 ? mix(Col.body, Col.wood, Math.min(0.55, (part.age - 0.6) * 1.4)) : Col.body, 0, 0, -part.shade));
  const P: V3[] = [], C: V3[] = [], R: V3[] = [];
  const hs: number[] = [], ts: number[] = [];
  for (let j = 0; j < rings; j++) {
    const u = j / (rings - 1);
    const h = Math.max(0.3, half * prof(u)), t = Math.min(h, half * thick) * (link ? 1 : 0.6 + 0.4 * Math.sin(Math.PI * Math.min(1, u * 1.15)));
    hs.push(h); ts.push(Math.max(0.3, t));
    const ax = add([1, b], [u * Lp, T]);
    for (let v = 0; v < V; v++) {
      const f = (v / V) * Math.PI * 2;
      P.push(add([1, ax], [h * Math.sin(f), Wd], [ts[j] * Math.cos(f), Td]));
      R.push(norm(add([Math.sin(f) / h, Wd], [Math.cos(f) / ts[j], Td])));
      // el canto, apenas más oscuro: ahí el cuerpo es más delgado y deja pasar luz de lado
      const edge = Math.pow(Math.abs(Math.sin(f)), 6);
      const ao = 1 - 0.12 * edge;
      C.push([body[0] * ao, body[1] * ao, body[2] * ao]);
    }
  }
  const Nn = gridNormals(P, rings, V, (j, v) => R[j * V + v]);
  emitGrid(c, k, P, Nn, C, rings, V, b, e, T, add([-1, T]));
  if (!link) {
    // areolas en quincunce en las dos caras, con lana parda, gloquidios y espinas
    const wool = c.rgb(Col.wool), glo = c.rgb(Col.glochid);
    const rows = Math.max(2, Math.round((Lp * 0.85) / S.areole));
    for (const face of [1, -1]) {
      const nrm = add([face, Td]);
      if (!visible(norm(add([1, nrm], [0.6, Wd]))) && !visible(norm(add([1, nrm], [-0.6, Wd])))) continue;
      for (let i = 0; i < rows; i++) {
        const u = 0.1 + (0.82 * i) / Math.max(1, rows - 1);
        const j = Math.round(u * (rings - 1)), h = hs[j];
        const cols = Math.max(1, Math.round((2 * h * 0.8) / S.areole));
        for (let q = 0; q < cols + (i % 2); q++) {
          const vv = cols + (i % 2) === 1 ? 0 : (-1 + (2 * (q + (i % 2 ? 0 : 0.5))) / (cols + (i % 2 ? 0 : 1))) * 0.82;
          if (Math.abs(vv) > 0.88) continue;
          const nn = norm(add([vv / h, Wd], [face * Math.sqrt(1 - vv * vv) / ts[j], Td]));
          if (!visible(nn)) continue;
          const p = add([1, b], [u * Lp, T], [h * vv, Wd], [face * ts[j] * Math.sqrt(1 - vv * vv), Td]);
          const ww = S.wool * (0.8 + 0.4 * r());
          c.blobs.push(k, p, T, nn, [ww, ww, ww * 0.6], wool);
          if (S.glochids && part.age < 0.9) for (let g = 0; g < 3; g++) c.blobs.push(k, add([1, p], [1.1 - 0.3 * g, T], [(g - 1) * 0.7, Wd], [0.4, nn]), T, nn, [0.45, 0.45, 0.45], glo);
          if (part.age < 0.85 && r() < 0.2 + 0.3 * (1 - part.age)) {
            const m = 1 + Math.floor(r() * 2.4);
            const sc = c.rgb(mix(Col.spineOld, Col.spineNew, 0.6 * (1 - part.age)));
            for (let g = 0; g < m; g++) {
              const al = (r() - 0.5) * 2.6;
              c.ribbons.push(k, p, norm(add([Math.cos(al) * 0.7, T], [Math.sin(al) * 0.8, Wd], [0.55, nn])), [0, 0, 0], [S.radialLength * (0.6 + 0.6 * r()), Math.max(0.7, S.spineWidth * 1.15), 0], sc);
            }
          }
          // las paletas nuevas traen hojitas cónicas
          if (part.age < 0.2 && r() < 0.7) {
            const dir = norm(add([0.8, T], [vv * 0.6, Wd], [0.3, nn]));
            c.petals.push(k, p, dir, nn, [3.2, 1.6, 1.4], c.rgb(Col.leaf));
          }
        }
      }
    }
  }
  // flores y frutos en el canto de arriba (en el eslabón, en la punta)
  const K = part.flowers + part.fruits;
  for (let i = 0; i < K; i++) {
    const vv = K === 1 ? (r() - 0.5) * 0.6 : (-0.7 + (1.4 * i) / (K - 1)) * (link ? 0 : 1);
    const u = link ? 1 : 0.9 + 0.06 * (1 - vv * vv);
    const j = Math.round(u * (rings - 1));
    const p = add([1, b], [u * Lp, T], [hs[j] * vv, Wd]);
    // la del eslabón cuelga hacia afuera y abre de lado (zigomorfa); la de la paleta, hacia arriba
    const ax = link ? norm(add([0.6, T], [0.3 * Math.sign(sp || 1), Wd], [0.35, Td])) : norm(add([1, T], [vv * 0.5, Wd], [0.25, Td]));
    const size = Math.max(6, part.width * S.flower) * (0.85 + 0.3 * r());
    if (i < part.flowers) flower(c, k, p, ax, size, Col.flowers[(part.bloom + (i % 2)) % Col.flowers.length], Col.pollen, r);
    else fruit(c, k, p, ax, size * 0.75, Col.fruit);
  }
}

/** Bajo este radio (px) una esfera es un punto: sin sombra y con menos caras. */
export const DOT = 2;

/** Las partes rígidas de un cuerpo: base, punta y cuándo crecen (lo mismo que el 2D). */
export function rigidParts(sk: Skeleton, data: BodyData): Rigid[] {
  return data.parts.map((p) => {
    const base = p.nodes[0], tip = p.nodes[p.nodes.length - 1];
    const i1 = p.nodes.length > 1 ? p.nodes[1] : base;
    return { base, tip, b0: sk.birth[i1], b1: Math.max(sk.birth[tip], sk.birth[i1] + 0.08) };
  });
}

/** Arma el cuerpo entero de un cactus, en el marco de cada parte. */
export function buildCactus(sk: Skeleton, look: BodyLook, rgb: ToRGB): CactusGeometry {
  const data = sk.body!;
  const parts = rigidParts(sk, data);
  const c: Ctx = { look, rgb, M: new MeshList(), blobs: new InstanceList(), petals: new InstanceList(), ribbons: new InstanceList() };
  data.parts.forEach((part, k) => {
    const r = rng(part.seed);
    const b = part.nodes[0];
    const loc = (i: number): V3 => [sk.x[i] - sk.x[b], sk.y[i] - sk.y[b], sk.z[i] - sk.z[b]];
    if (part.kind === "ribbed") ribbed(c, k, part, part.nodes.map(loc), part.nodes.map((i) => data.w[i]), r);
    else flat(c, k, part, loc(b), loc(part.nodes[part.nodes.length - 1]), r);
  });
  // una esfera de menos de ~2 px no da una sombra que se vea en la pared; sí cuesta en la pasada de sombras
  const big = (i: number) => c.blobs.size(i) >= DOT;
  return { parts, body: c.M.build(), blobs: c.blobs.build(big), dots: c.blobs.build((i) => !big(i)), petals: c.petals.build(), ribbons: c.ribbons.build() };
}

/**
 * La transformación de cada parte en este cuadro: la base donde está su nodo, el giro que lleva
 * la cuerda de reposo a la de ahora y la escala de crecer (como el 2D: 1 − (1 − k)²).
 */
export function poseParts(sk: Skeleton, parts: Rigid[], x: ArrayLike<number>, y: ArrayLike<number>, z: ArrayLike<number>, progress: number, out: Float32Array) {
  const q = [0, 0, 0, 1];
  for (let i = 0; i < parts.length; i++) {
    const P = parts[i], a = P.base, b = P.tip;
    let k = Math.min(1, Math.max(0, (progress - P.b0) / (P.b1 - P.b0)));
    k = k <= 0 ? 0 : 1 - (1 - k) * (1 - k);
    const rx = sk.x[b] - sk.x[a], ry = sk.y[b] - sk.y[a], rz = sk.z[b] - sk.z[a];
    const nx = x[b] - x[a], ny = y[b] - y[a], nz = z[b] - z[a];
    const lr = Math.hypot(rx, ry, rz), ln = Math.hypot(nx, ny, nz);
    if (lr > 1e-6 && ln > 1e-6) arcInto(rx / lr, ry / lr, rz / lr, nx / ln, ny / ln, nz / ln, q);
    else { q[0] = 0; q[1] = 0; q[2] = 0; q[3] = 1; }
    const o = i * 8;
    out[o] = x[a]; out[o + 1] = y[a]; out[o + 2] = z[a]; out[o + 3] = k;
    out[o + 4] = q[0]; out[o + 5] = q[1]; out[o + 6] = q[2]; out[o + 7] = q[3];
  }
}

function arcInto(ax: number, ay: number, az: number, bx: number, by: number, bz: number, out: number[]) {
  const d = ax * bx + ay * by + az * bz;
  if (d < -0.9999) { out[0] = 0; out[1] = 0; out[2] = 1; out[3] = 0; return; }
  const cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx, w = 1 + d;
  const m = Math.hypot(cx, cy, cz, w);
  out[0] = cx / m; out[1] = cy / m; out[2] = cz / m; out[3] = w / m;
}
