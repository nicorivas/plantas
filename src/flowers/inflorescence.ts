/* Las inflorescencias: cómo se reparten las flores en la punta de una vara y en qué orden abren
 * (referencias/flores-morfologia.md §2). Cada tipo tiene sus parámetros con un valor abajo y otro
 * arriba, interpolados a lo largo (Ijiri, Owada, Okabe e Igarashi 2005): el largo del pedicelo, su
 * ángulo con el eje, el tamaño de la flor. El orden de apertura sale de la posición: de abajo hacia
 * arriba en un racimo, una espiga o una panícula (la «belleza de fase» de un racimo, ABOP p. 73:
 * abajo flor abierta o marchita, arriba botones), de afuera hacia adentro en una umbela o un
 * corimbo, al azar en una bola o en la seudoumbela del agapanto.
 *
 * Cada flor queda en su propio nodo, al final de su pedicelo, así que se mueve con la física.
 */

import { type Box, segmentHitsAny3 } from "../core/geom";
import { type Vec3, dot, norm, perpFrame } from "../core/quat";
import { type Rng, gauss, hashSeed, range, rng } from "../core/rng";
import type { SkeletonBuilder } from "../skeleton";
import { freeRadius } from "../species/twigs";
import { facingAxis, headReach, layoutFlower } from "./geometry";
import type { FlowerSpec } from "./spec";

export type InflorescenceKind = "solitary" | "raceme" | "spike" | "umbel" | "corymb" | "panicle" | "ball";

export interface InflorescenceSpec {
  kind: InflorescenceKind;
  /** Cuántas flores (o un rango). */
  count?: number | [number, number];
  /** Largo de la parte florida, en px (racimo, espiga, panícula, corimbo); en una umbela, de los pedicelos; en una bola, su radio. */
  length?: number;
  /** Largo del pedicelo abajo y arriba, en px (una espiga: 0). */
  pedicel?: [number, number];
  /** Ángulo del pedicelo con el eje, abajo y arriba (radianes). El bolsero: de 18° a 63° con la edad. */
  angle?: [number, number];
  /** Tamaño de la flor abajo y arriba, en veces el de la especie. */
  size?: [number, number];
  /** Divergencia entre flores seguidas alrededor del eje. Por omisión, 137,5°. */
  divergence?: number;
  /** Cuánto se van todas a un lado (la dedalera silvestre): 0 alrededor, 1 todas de un lado. Ese lado mira a quien mira. */
  secund?: number;
  /** Orden de apertura: "up" (de abajo arriba), "down", "out" (de afuera adentro), "random". */
  order?: "up" | "down" | "out" | "random";
  /** Cuánto reloj de flores pasa entre la primera que abre y la última. */
  span?: number;
  /** La punta sin flores (el chagual, la percha de los pájaros), en fracción del largo. */
  sterileTip?: number;
  /** Ramas de una panícula. */
  branches?: number;
  /** En una panícula, la punta de cada rama sin flores, en fracción del largo de la rama (el chagual: 0,4–0,5). */
  branchTip?: number;
  /** Medio ángulo del casquete de una umbela, en radianes (por omisión 1,1: una media bola abierta). */
  cap?: number;
  /** El eje florido se endereza hacia arriba: 0 sigue derecho, 1 termina vertical (la espiga que se levanta). */
  rise?: number;
  /**
   * El ápice apretado (racimo, espiga): las flores se juntan hacia la punta, donde los entrenudos
   * todavía no se alargan (la dedalera, el lupino). 1 parejo; 1,5–2 los botones de arriba juntos.
   */
  crowd?: number;
}

export interface BloomTarget {
  /** El genoma (índice en `look.blooms`) y su especie. */
  genome: number;
  spec: FlowerSpec;
  /** Tamaño de la flor, en px. */
  size: number;
  /** Cuándo empieza a abrir la primera y cuándo nace su botón. */
  open: number;
  birth: number;
  seed: number;
}

export interface InflorescenceContext {
  solids: readonly Box[];
  /** Nada más atrás que esto (la pared o la cara de atrás de la tarjeta, con margen). */
  zMin: number;
  /** Hacia dónde es arriba para la planta (unitario, página). */
  up: Vec3;
}

const reachCache = new WeakMap<FlowerSpec, number>();

/** Cuánto ocupa una flor de esta especie de tamaño 1 (escala con el tamaño). */
export function unitReach(spec: FlowerSpec): number {
  let m = reachCache.get(spec);
  // con el gancho del botón que cuelga (render3d/flowers3d.ts, `hookOf`), la cabeza se aleja del nodo
  if (m === undefined) { m = headReach(layoutFlower(spec, 100, [0, 0, 1], 1)) / 100 + ((spec.budNod ?? 0) > 0 ? 0.35 : 0); reachCache.set(spec, m); }
  return m;
}

/** Lo de abajo y lo de arriba, a la fracción t. */
const lerp2 = (p: [number, number] | undefined, t: number, d: number) => (p ? p[0] + (p[1] - p[0]) * t : d);

/**
 * Pone una flor en el nodo `node` (ya creado), mirando según su especie desde la dirección de su
 * pedicelo `dir`. Si su cabeza no cabe entre los sólidos, se achica; si casi no cabe, no se pone.
 * Devuelve el índice de la flor o −1.
 */
export function placeBloom(b: SkeletonBuilder, cx: InflorescenceContext, node: number, dir: Vec3, t: BloomTarget, open: number, sizeK = 1, axis?: Vec3): number {
  let size = t.size * sizeK;
  const reach = unitReach(t.spec);
  const free = Math.min(
    freeRadius(b.x(node), b.y(node), b.z(node), cx.solids, cx.zMin - 1),
    // de la pared: lo que tiene delante el nodo hacia atrás
    b.z(node) - cx.zMin + 1,
  );
  if (free < reach * size * 0.45) {
    if (free < 2) return -1;
    size = Math.max(1.5, free / reach);
  } else size = Math.min(size, free / reach);
  // cada flor algo distinta de la regla: ninguna mira exacto a donde miran las demás
  const r = rng(t.seed ^ 0xa715);
  const f = axis ?? facingAxis(t.spec.face, dir, t.spec.droop);
  const a: Vec3 = norm([f[0] + gauss(r, 0.12), f[1] + gauss(r, 0.08), f[2] + gauss(r, 0.12)]);
  // el botón aparece, a más tardar, poco después de su tramo del eje: el ápice arma los botones
  // mientras el eje se alarga (la dedalera no es una vara pelada que después se llena)
  let appear = 0;
  for (let k = node, q = 0; k >= 0 && q < 4; k = b.parentOf(k), q++) appear = Math.max(appear, b.birthOf(k));
  const birth = Math.min(t.birth + (open - t.open) * 0.5, appear + 0.04);
  const petals = t.spec.whorls.find((w) => w.organ === "petal" || w.organ === "tepal" || w.organ === "ligule")?.count ?? 5;
  return b.bloom(node, t.genome, size, birth, open, reach * size + 0.5, a, petals);
}

/**
 * Una vara: desde el nodo `from` en (x, y, z), `n` tramos de largo `len` con los ángulos `phi`
 * (desde `up`, hacia el lado `side`, de `species/elastica.ts`). Se corta si choca. Devuelve los nodos.
 */
export function scape(
  b: SkeletonBuilder, cx: InflorescenceContext, from: number, phi: ArrayLike<number>, len: number, side: Vec3,
  radius: (u: number) => number, tone: number, birth: [number, number],
): number[] {
  const out: number[] = [];
  const U = cx.up, S = norm(side);
  let x = b.x(from), y = b.y(from), z = b.z(from), node = from;
  const n = phi.length, L = len / n;
  for (let s = 0; s < n; s++) {
    const c = Math.cos(phi[s]), si = Math.sin(phi[s]);
    const nx = x + (U[0] * c + S[0] * si) * L, ny = y + (U[1] * c + S[1] * si) * L;
    const nz = Math.max(cx.zMin, z + (U[2] * c + S[2] * si) * L);
    if (segmentHitsAny3(x, y, z, nx, ny, nz, cx.solids, 1)) break;
    const u = (s + 1) / n;
    node = b.node(nx, ny, node, birth[0] + (birth[1] - birth[0]) * u, radius(u), tone, nz);
    out.push(node);
    x = nx; y = ny; z = nz;
  }
  return out;
}

/** Un tramo recto desde `from` en la dirección `d`, de largo `len`; −1 si choca. */
function segment(b: SkeletonBuilder, cx: InflorescenceContext, from: number, d: Vec3, len: number, radius: number, tone: number, birth: number): number {
  const x = b.x(from), y = b.y(from), z = b.z(from);
  const nx = x + d[0] * len, ny = y + d[1] * len, nz = Math.max(cx.zMin, z + d[2] * len);
  if (segmentHitsAny3(x, y, z, nx, ny, nz, cx.solids, 0.5)) return -1;
  return b.node(nx, ny, from, birth, radius, tone, nz);
}

/** El azimut alrededor del eje `h` que mira hacia quien mira (y algo hacia arriba). */
function frontAzimuth(h: Vec3, up: Vec3): number {
  const [u, v] = perpFrame(h);
  const want: Vec3 = norm([up[0] * 0.3, up[1] * 0.3, 1]);
  return Math.atan2(dot(want, v), dot(want, u));
}

/** El orden de apertura de la flor k de n, en [0, 1], según la posición `t` (0 abajo o afuera). */
function orderOf(order: InflorescenceSpec["order"], t: number, r: Rng): number {
  switch (order) {
    case "down": return 1 - t;
    case "random": return r();
    default: return t;
  }
}

/**
 * La inflorescencia en la punta de una vara: `top` es el último nodo de la vara y `dir` su
 * dirección. Agrega el eje florido, los pedicelos y las flores. Devuelve los índices de las flores.
 */
export function growInflorescence(
  b: SkeletonBuilder, cx: InflorescenceContext, top: number, dir: Vec3, I: InflorescenceSpec, t: BloomTarget, r: Rng,
  stemRadius = 0.8, tone = 0,
): number[] {
  const out: number[] = [];
  const nRaw = I.count ?? 1;
  const n = Math.max(1, Math.round(Array.isArray(nRaw) ? range(r, nRaw[0], nRaw[1] + 0.999) - 0.499 : nRaw));
  const span = I.span ?? (I.kind === "solitary" ? 0 : 0.45);
  const D = norm(dir);
  const put = (node: number, d: Vec3, u: number, k: number, axis?: Vec3) => {
    if (node < 0) return;
    const open = t.open + span * u + (I.kind === "solitary" ? 0 : gauss(r, 0.015));
    const sizeK = lerp2(I.size, I.kind === "umbel" || I.kind === "ball" ? 0.5 : u, 1) * (1 + gauss(r, 0.04));
    const f = placeBloom(b, cx, node, d, { ...t, seed: hashSeed(t.seed, k) }, open, sizeK, axis);
    if (f >= 0) out.push(f);
  };
  switch (I.kind) {
    case "solitary": {
      put(top, D, 0, 0);
      break;
    }
    case "umbel":
    case "ball": {
      // pedicelos que salen de un punto, repartidos en un casquete (umbela) o en casi toda la
      // esfera (bola), por la espiral de Fibonacci; abren de afuera adentro o al azar
      const ball = I.kind === "ball";
      const Lp = I.length ?? 20;
      const cap = ball ? 2.4 : I.cap ?? 1.1;
      let hub = top;
      if (ball) hub = segment(b, cx, top, D, Lp * 0.6, stemRadius * 0.8, tone, t.birth);
      if (hub < 0) hub = top;
      const [pu, pv] = perpFrame(D);
      for (let k = 0; k < n; k++) {
        const f = (k + 0.5) / n, polar = Math.acos(1 - f * (1 - Math.cos(cap))), az = k * 2.39996;
        const sp = Math.sin(polar), cp = Math.cos(polar);
        let d: Vec3 = norm([cp * D[0] + sp * (Math.cos(az) * pu[0] + Math.sin(az) * pv[0]), cp * D[1] + sp * (Math.cos(az) * pu[1] + Math.sin(az) * pv[1]), cp * D[2] + sp * (Math.cos(az) * pu[2] + Math.sin(az) * pv[2])]);
        // nada hacia la pared más de lo que hay
        if (d[2] < 0 && b.z(hub) + d[2] * Lp < cx.zMin + 2) d = norm([d[0], d[1], Math.max(d[2], -0.2)]);
        const len = (ball ? Lp * 0.5 : Lp) * (1 + gauss(r, 0.06));
        const node = segment(b, cx, hub, d, len, Math.max(0.25, stemRadius * 0.35), tone, t.birth);
        // la posición va de 0 afuera (el borde del casquete) a 1 al centro: «out» abre el borde primero
        put(node, d, orderOf(I.order ?? (ball ? "random" : "out"), 1 - polar / cap, r), k, ball ? d : undefined);
      }
      break;
    }
    default: {
      // racimo, espiga, corimbo, panícula: un eje florido que sigue a la vara y se endereza
      const Lr = I.length ?? 60;
      const tipFree = I.sterileTip ?? 0;
      const rise = I.rise ?? 0.3;
      const segs = Math.max(2, Math.min(n, 24));
      const U = cx.up;
      const rachis: number[] = [];
      const dirs: Vec3[] = [];
      let node = top, d = D;
      for (let s = 0; s < segs; s++) {
        const u = (s + 1) / segs;
        // la dirección del eje se va hacia arriba (gravitropismo de la punta)
        const want = norm([d[0] + (U[0] - d[0]) * rise * u * 0.6, d[1] + (U[1] - d[1]) * rise * u * 0.6, d[2] + (U[2] - d[2]) * rise * u * 0.6]);
        const nn = segment(b, cx, node, want, Lr / segs, Math.max(0.3, stemRadius * (1 - 0.6 * u)), tone, t.birth + 0.3 * (t.open - t.birth) * u);
        if (nn < 0) break;
        rachis.push(nn); dirs.push(want); node = nn; d = want;
      }
      if (!rachis.length) { put(top, D, 0, 0); break; }
      const div = I.divergence ?? (137.5 * Math.PI) / 180;
      const sec = I.secund ?? 0;
      const panicle = I.kind === "panicle";
      const corymb = I.kind === "corymb";
      const nb = panicle ? Math.max(2, I.branches ?? 5) : n;
      for (let k = 0; k < nb; k++) {
        const u = nb === 1 ? 0 : k / (nb - 1);
        // con `crowd` la posición en el eje se aprieta hacia la punta (la derivada se anula arriba)
        const pu = I.crowd && I.crowd !== 1 ? 1 - Math.pow(1 - u, I.crowd) : u;
        const at = Math.min(rachis.length - 1, Math.floor(pu * (1 - tipFree) * (rachis.length - 0.001)));
        const h = dirs[at];
        let az = k * div;
        // corimbo: las dos primeras a uno y otro lado de quien mira, no una hacia la cámara y otra
        // detrás (con 2 o 3 cabezas y la cámara de frente se tapaban: un cosmos salía como un ramo
        // apretado), y ninguna de las de abajo hacia la pared, donde la cabeza no cabe
        if (corymb) az += frontAzimuth(h, U) - div / 2;
        if (sec > 0) {
          // todas hacia el lado que mira a quien mira: el desvío de cada una se achica
          const f = frontAzimuth(h, U), dd = ((((az - f) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI;
          az = f + dd * (1 - sec);
        }
        const beta = lerp2(I.angle, u, 0.7);
        const pd = branchDirOf(h, beta, az);
        let pl = lerp2(I.pedicel, u, 6) * (1 + gauss(r, 0.08));
        // corimbo: los pedicelos de abajo más largos, hasta un techo casi plano
        if (corymb) pl += (1 - u) * Lr * 0.9;
        if (panicle) {
          // una rama: un racimo chico que abre en su orden, más corta hacia arriba
          const Lb = pl + Lr * 0.35 * (1 - 0.7 * u);
          const per = Math.max(1, Math.round(n / nb));
          let bn = rachis[at], bd = pd;
          for (let q = 0; q < per; q++) {
            const v = per === 1 ? 1 : (q + 1) / per;
            const nn = segment(b, cx, bn, bd, Lb / per, Math.max(0.25, stemRadius * 0.4 * (1 - 0.5 * v)), tone, t.birth);
            if (nn < 0) break;
            bn = nn;
            const fd = branchDirOf(bd, 0.9, q * div + az);
            const fn = segment(b, cx, nn, fd, Math.max(1.5, lerp2(I.pedicel, u, 3) * 0.5), 0.25, tone, t.birth);
            put(fn, fd, orderOf(I.order, (u + v / nb) / (1 + 1 / nb), r), k * 31 + q);
            bd = norm([bd[0] + (U[0] - bd[0]) * 0.15, bd[1] + (U[1] - bd[1]) * 0.15, bd[2] + (U[2] - bd[2]) * 0.15]);
          }
          // la punta de la rama sin flores (el chagual: la percha de los pájaros)
          for (let q = 0, tipLen = I.branchTip ? (Lb * I.branchTip) / (1 - I.branchTip) : 0; tipLen > 1 && q < 3 && bn >= 0; q++) {
            const nn = segment(b, cx, bn, bd, tipLen / 3, Math.max(0.2, stemRadius * 0.2), tone, t.birth);
            if (nn < 0) break;
            bn = nn;
          }
          continue;
        }
        if (pl < 1) {
          // espiga: sin pedicelo, la flor sale casi pegada al eje
          const fn = segment(b, cx, rachis[at], pd, Math.max(0.6, stemRadius * 0.6), 0.25, tone, t.birth);
          put(fn, pd, orderOf(I.order, u, r), k);
          continue;
        }
        // el pedicelo: dos tramos; el segundo cede hacia abajo si la flor cuelga
        const hang = t.spec.face === "down";
        const p1 = segment(b, cx, rachis[at], pd, pl * 0.55, 0.3, tone, t.birth);
        if (p1 < 0) continue;
        const down: Vec3 = [-U[0], -U[1], -U[2]];
        const d2 = hang ? norm([pd[0] * 0.6 + down[0], pd[1] * 0.6 + down[1], pd[2] * 0.6 + down[2] + 0.2]) : pd;
        const p2 = segment(b, cx, p1, d2, pl * 0.45, 0.25, tone, t.birth);
        // una flor que cuelga mira según su pedicelo (hacia afuera) y su `droop`
        put(p2, hang ? pd : d2, orderOf(I.order, u, r), k);
      }
    }
  }
  return out;
}

/** `branchDir` sin depender del orden de los vectores del marco: el pedicelo a `beta` del eje `h`, en el azimut `az`. */
function branchDirOf(h: Vec3, beta: number, az: number): Vec3 {
  const [u, v] = perpFrame(h);
  const cb = Math.cos(beta), sb = Math.sin(beta);
  return norm([cb * h[0] + sb * (Math.cos(az) * u[0] + Math.sin(az) * v[0]), cb * h[1] + sb * (Math.cos(az) * u[1] + Math.sin(az) * v[1]), cb * h[2] + sb * (Math.cos(az) * u[2] + Math.sin(az) * v[2])]);
}
