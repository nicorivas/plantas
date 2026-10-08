/* Las ramas como tubos: cilindros generalizados armados una vez, en reposo, que el sombreador
 * lleva a la pose de cada cuadro. Puro (arreglos), así se prueba en node.
 *
 * El esqueleto se parte en cadenas: en cada nodo la hija más gruesa sigue a la madre y las
 * demás empiezan una cadena nueva. Una cadena es un tubo: un anillo por nodo, con la misma
 * cantidad de lados de punta a punta (la de su grosor al nacer) y las vueltas de la corteza
 * fijas, así que la textura no se tuerce al afinarse (EZ-Tree). Los marcos de los anillos no
 * giran: se llevan de uno al siguiente por doble reflexión (Wang y otros 2008). Una lateral
 * arranca con un anillo propio en el centro de su madre, de su propio grosor: queda dentro de
 * la madre y la unión no se ve.
 *
 * Cada vértice guarda su desplazamiento desde el centro del anillo, en reposo, y qué nodos lo
 * mueven: la posición sale de mezclar la del padre y la del nodo (para crecer de a poco) y el
 * giro, del cuaternión del nodo. Ver `BRANCH_VERTEX` en materials.ts.
 */

import type { Skeleton } from "../skeleton";

export interface TubeOptions {
  /** Píxeles de dispositivo por px: más lados en una pantalla densa. */
  dpr?: number;
  /** El radio más chico que se dibuja: una ramita bajo el píxel desaparece con el muestreo. */
  minRadius?: number;
  /** Desde qué radio una rama lleva corteza (y no el color de su tono). */
  barkFrom?: number;
  /** Lados como máximo. */
  maxSides?: number;
  /**
   * El ensanche del pie (el `flare` de la corteza, Weber y Penn): en el suelo el tronco mide
   * 1 + flare veces su grosor, y vuelve al suyo en un diámetro y medio.
   */
  flare?: number;
}

export interface TubeData {
  /** Desplazamiento en reposo desde el centro del anillo (de a 3). */
  offset: Float32Array;
  /** Normal en reposo (de a 3). */
  normal: Float32Array;
  /** Nodo de partida y de llegada del anillo, y nodo cuyo giro lo orienta (de a 3). */
  nodes: Float32Array;
  /** Nacimiento de la partida y de la llegada (para crecer), y cuánta corteza lleva (de a 3). */
  grow: Float32Array;
  /** Vueltas alrededor y largo a lo largo, en unidades de la baldosa de corteza (de a 2). */
  uv: Float32Array;
  /** Tono del tallo (índice en los colores del aspecto). */
  tone: Float32Array;
  index: Uint32Array;
  vertices: number;
  rings: number;
  chains: number;
}

type V3 = [number, number, number];

/** Lados de un anillo de radio r (px) a una densidad dada. */
export function ringSides(r: number, dpr = 1, max = 14) {
  if (r * dpr < 1.2) return 3;
  return Math.max(4, Math.min(max, Math.round((2 * Math.PI * r * dpr) / 5)));
}

/**
 * Las cadenas del esqueleto: listas de nodos. Una raíz empieza la suya en sí misma; una lateral,
 * en su madre (`lateral`), donde lleva un anillo propio.
 */
export function chainsOf(sk: Skeleton): { nodes: number[]; lateral: boolean }[] {
  const n = sk.count;
  // la hija principal de cada nodo: la más gruesa
  const main = new Int32Array(n).fill(-1);
  for (let i = 0; i < n; i++) {
    const p = sk.parent[i];
    if (p < 0) continue;
    if (main[p] < 0 || sk.radius[i] > sk.radius[main[p]]) main[p] = i;
  }
  const out: { nodes: number[]; lateral: boolean }[] = [];
  for (let i = 0; i < n; i++) {
    const p = sk.parent[i];
    // empieza una cadena en cada raíz y en cada hija que no es la principal
    if (p >= 0 && main[p] === i) continue;
    const c = p >= 0 ? [p, i] : [i];
    let k = i;
    while (main[k] >= 0) { k = main[k]; c.push(k); }
    if (c.length >= 2) out.push({ nodes: c, lateral: p >= 0 });
  }
  return out;
}

/** Arma los tubos de un esqueleto. */
export function buildTubes(sk: Skeleton, o: TubeOptions = {}): TubeData {
  const dpr = o.dpr ?? 1, minR = o.minRadius ?? 0.45, barkFrom = o.barkFrom ?? 2.2, maxSides = o.maxSides ?? 14, flare = o.flare ?? 0;
  const chains = chainsOf(sk);
  let nv = 0, ni = 0, nr = 0;
  const sides: number[] = [];
  for (const { nodes: c } of chains) {
    const s = ringSides(Math.max(minR, sk.radius[c[1]]), dpr, maxSides);
    sides.push(s);
    nv += c.length * (s + 1);
    ni += (c.length - 1) * s * 6;
    nr += c.length;
  }
  const offset = new Float32Array(nv * 3), normal = new Float32Array(nv * 3), nodes = new Float32Array(nv * 3);
  const grow = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), tone = new Float32Array(nv);
  const index = new Uint32Array(ni);
  const { x, y, z, radius, birth } = sk;
  const P = (i: number): V3 => [x[i], y[i], z[i]];
  let v = 0, w = 0;
  chains.forEach(({ nodes: c, lateral }, ci) => {
    const S = sides[ci];
    // tangentes de cada anillo: el promedio del tramo que llega y el que sale
    const T: V3[] = c.map((k, j) => {
      const a = j > 0 ? sub(P(k), P(c[j - 1])) : null;
      const b = j < c.length - 1 ? sub(P(c[j + 1]), P(k)) : null;
      // en el arranque de una lateral, la dirección de la lateral (no la de su madre)
      const d = a && b ? add(nrm(a), nrm(b)) : (b ?? a)!;
      return nrm(d);
    });
    // el primer marco: lo más hacia quien mira que deje la tangente (así la corteza mira de frente)
    let r = perp(T[0]);
    const r0 = Math.max(minR, radius[c[1]]);
    const circumference = 2 * Math.PI * r0;
    let along = 0;
    const base = v;
    for (let j = 0; j < c.length; j++) {
      const k = c[j];
      if (j > 0) {
        // doble reflexión: el marco viaja sin girar sobre la tangente
        const x0 = P(c[j - 1]), x1 = P(k);
        r = reflect2(x0, x1, r, T[j - 1], T[j]);
        along += Math.hypot(x1[0] - x0[0], x1[1] - x0[1], x1[2] - x0[2]);
      }
      const t = T[j], s = cross(t, r);
      // el anillo del arranque de una lateral lleva el grosor de la lateral
      let rk = Math.max(minR, j === 0 && lateral ? radius[c[1]] : radius[k]);
      // el pie del tronco se ensancha hacia el suelo
      if (!lateral && flare > 0) {
        const f = Math.max(0, 1 - along / (3 * radius[c[0]]));
        rk *= 1 + flare * 0.5 * f * f;
      }
      // qué lo mueve: un anillo en el nodo k va de su padre a k (para crecer de a poco) y gira
      // con k; el arranque de una cadena, quieto en su nodo, gira con el primer tramo y engorda
      // con él
      const a = j === 0 ? k : c[j - 1];
      const rot = j === 0 ? c[1] : k;
      const bornA = birth[a], bornB = j === 0 ? birth[c[1]] : birth[k];
      const bark = smooth(barkFrom * 0.75, barkFrom * 1.2, rk);
      for (let q = 0; q <= S; q++) {
        const ang = (q / S) * Math.PI * 2, ca = Math.cos(ang), sa = Math.sin(ang);
        const nx = r[0] * ca + s[0] * sa, ny = r[1] * ca + s[1] * sa, nz = r[2] * ca + s[2] * sa;
        offset[v * 3] = nx * rk; offset[v * 3 + 1] = ny * rk; offset[v * 3 + 2] = nz * rk;
        normal[v * 3] = nx; normal[v * 3 + 1] = ny; normal[v * 3 + 2] = nz;
        nodes[v * 3] = a; nodes[v * 3 + 1] = k; nodes[v * 3 + 2] = rot;
        grow[v * 3] = bornA; grow[v * 3 + 1] = bornB; grow[v * 3 + 2] = bark;
        uv[v * 2] = q / S; uv[v * 2 + 1] = along / circumference;
        tone[v] = sk.tone[j === 0 ? c[1] : k];
        v++;
      }
    }
    // los triángulos: cada par de anillos, con el giro hacia afuera
    for (let j = 0; j < c.length - 1; j++) {
      const a0 = base + j * (S + 1), b0 = a0 + S + 1;
      for (let q = 0; q < S; q++) {
        index[w++] = a0 + q; index[w++] = a0 + q + 1; index[w++] = b0 + q;
        index[w++] = a0 + q + 1; index[w++] = b0 + q + 1; index[w++] = b0 + q;
      }
    }
  });
  return { offset, normal, nodes, grow, uv, tone, index, vertices: nv, rings: nr, chains: chains.length };
}

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function nrm(a: V3): V3 {
  const l = Math.hypot(a[0], a[1], a[2]);
  return l > 1e-9 ? [a[0] / l, a[1] / l, a[2] / l] : [0, -1, 0];
}

/** Una perpendicular a t: lo que queda de z (hacia quien mira); si t mira de frente, de x. */
function perp(t: V3): V3 {
  let u: V3 = [-t[2] * t[0], -t[2] * t[1], 1 - t[2] * t[2]];
  if (Math.hypot(u[0], u[1], u[2]) < 1e-3) u = [1 - t[0] * t[0], -t[0] * t[1], -t[0] * t[2]];
  return nrm(u);
}

/** Doble reflexión (Wang y otros 2008, tabla I): el marco r de x0 (tangente t0) llevado a x1 (t1). */
export function reflect2(x0: V3, x1: V3, r0: V3, t0: V3, t1: V3): V3 {
  const v1 = sub(x1, x0), c1 = dot(v1, v1);
  if (c1 < 1e-12) return r0;
  const rL = sub(r0, scale(v1, (2 * dot(v1, r0)) / c1)), tL = sub(t0, scale(v1, (2 * dot(v1, t0)) / c1));
  const v2 = sub(t1, tL), c2 = dot(v2, v2);
  const r1 = c2 < 1e-12 ? rL : sub(rL, scale(v2, (2 * dot(v2, rL)) / c2));
  // contra la deriva numérica: perpendicular a t1 y unitario
  return nrm(sub(r1, scale(t1, dot(r1, t1))));
}

const scale = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];

function smooth(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
