/* Filotaxis y orientación de las hojas en 3D (referencias/arquitectura-3d.md §1–§3).
 *
 * Dónde sale cada órgano alrededor de su eje: el n-ésimo, en el azimut φ0 + n·δ, con δ la
 * divergencia de la especie (137,5° la espiral áurea, 180° dística). Hacia dónde mira cada
 * hoja: su cara de arriba nace mirando al eje y se gira hacia la luz, que en una página es el
 * cuarto de esfera de arriba y adelante (la pared tapa la mitad de atrás del cielo), con la
 * inclinación de la lámina que se mide por especie: la distribución beta de De Wit, con los
 * (μ, ν) de Chianucci y otros 2018.
 *
 * Coordenadas del modelo: x a la derecha, y de página hacia abajo, z hacia quien mira.
 */

import { type Vec3, cross, dot, norm, perpFrame, rotateAxis } from "../core/quat";
import { type Rng, gauss } from "../core/rng";

/** Divergencias de la tabla clásica, en radianes. */
export const DIVERGENCE = {
  golden: (137.5 * Math.PI) / 180,
  distichous: Math.PI,
  third: (2 * Math.PI) / 3,
  twoFifths: (4 * Math.PI) / 5,
  decussate: Math.PI / 2,
} as const;

/**
 * La inclinación de la lámina por especie: (μ, ν) de la beta de De Wit, de la que sale θL / 90°
 * (θL, el ángulo de la lámina con la horizontal; media 90°·ν/(μ + ν)). De la tabla de §3.
 */
export const LEAF_ANGLES = {
  /** Planófila de De Wit: 26,8° de media. */
  planophile: [2.77, 1.172],
  /** La media de las 138 especies leñosas: ~34°. */
  woody: [2.6, 1.55],
  beech: [3.76, 0.95],
  maple: [3.56, 1.51],
  oak: [3.31, 1.45],
  willow: [2.55, 1.36],
  laurel: [2.77, 1.7],
  plane: [3.42, 3.3],
  olive: [0.96, 1.43],
  birch: [1.45, 2.34],
  /** Esférica: agujas, ramitas en todas direcciones (57°). */
  spherical: [1.101, 1.93],
  /** El eucalipto adulto: hojas que cuelgan casi verticales. */
  hanging: [0.5, 4],
} as const satisfies Record<string, readonly [number, number]>;

/** Gamma(k, 1) con el azar dado (Marsaglia y Tsang; con k < 1, el refuerzo de U^(1/k)). */
function gamma(r: Rng, k: number): number {
  if (k < 1) return gamma(r, k + 1) * Math.pow(Math.max(1e-12, r()), 1 / k);
  const d = k - 1 / 3, c = 1 / Math.sqrt(9 * d);
  for (let tries = 0; tries < 64; tries++) {
    const x = gauss(r, 1);
    let v = 1 + c * x;
    if (v <= 0) continue;
    v = v * v * v;
    const u = r();
    if (u < 1 - 0.0331 * x * x * x * x || Math.log(Math.max(1e-12, u)) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
  }
  return k;
}

/** Una muestra de θL, en radianes, de la beta (ν, μ) de la especie. */
export function leafLean(r: Rng, [mu, nu]: readonly [number, number]): number {
  const a = gamma(r, nu), b = gamma(r, mu);
  return (Math.PI / 2) * (a / Math.max(1e-9, a + b));
}

/** La dirección que sale de un eje `h` (unitario) con ángulo `beta` y azimut `phi` alrededor de él. */
export function branchDir(h: Vec3, beta: number, phi: number): Vec3 {
  const [u, v] = perpFrame(h);
  const cb = Math.cos(beta), sb = Math.sin(beta), cp = Math.cos(phi), sp = Math.sin(phi);
  return norm([cb * h[0] + sb * (cp * u[0] + sp * v[0]), cb * h[1] + sb * (cp * u[1] + sp * v[1]), cb * h[2] + sb * (cp * u[2] + sp * v[2])]);
}

export interface LeafAim {
  /** Hacia dónde está la luz: arriba de la planta (unitario, en el plano de la página). */
  up: Vec3;
  /** Cuánto pesa la luz de adelante, la del lado de quien mira (κ, de 0,5 a 1). */
  front: number;
  /** Hacia afuera de la copa, si hay copa (unitario o cero), y cuánto pesa. */
  out?: Vec3;
  outWeight?: number;
  /** (μ, ν) de la inclinación de la lámina. */
  angles: readonly [number, number];
  /** Qué fracción del camino hacia la luz recorre la hoja (0,5 a 0,9). */
  bend: number;
  /** Corrimiento de θL: las hojas de arriba, al sol, más empinadas (radianes). */
  lean?: number;
}

/**
 * La orientación de una hoja (§3, la receta): la normal nace mirando al eje `h` desde el
 * pecíolo `p`, se gira hacia la luz `U'` apartada θL (de la beta de la especie) en el azimut
 * que ya traía, y recorre `bend` de ese camino, con tope de 90°. La punta es el pecíolo sin la
 * parte de la normal. Devuelve [punta, normal], unitarios.
 */
export function aimLeaf(r: Rng, h: Vec3, p: Vec3, o: LeafAim): [Vec3, Vec3] {
  // (2) la cara de arriba natural, la que mira al eje
  let n0 = norm([h[0] - dot(h, p) * p[0], h[1] - dot(h, p) * p[1], h[2] - dot(h, p) * p[2]]);
  if (!Number.isFinite(n0[0]) || Math.abs(dot(h, p)) > 0.999) n0 = perpFrame(p)[0];
  // (3) la luz: arriba y adelante, algo hacia afuera de la copa
  const w = o.outWeight ?? 0, out = o.out ?? [0, 0, 0];
  const U = norm([o.up[0] + w * out[0], o.up[1] + w * out[1], o.up[2] + o.front + w * out[2]]);
  const thL = Math.max(0, Math.min(Math.PI / 2, leafLean(r, o.angles) + (o.lean ?? 0)));
  let side: Vec3 = [n0[0] - dot(n0, U) * U[0], n0[1] - dot(n0, U) * U[1], n0[2] - dot(n0, U) * U[2]];
  if (Math.hypot(side[0], side[1], side[2]) < 1e-4) side = perpFrame(U)[0];
  side = norm(side);
  const target = norm([Math.cos(thL) * U[0] + Math.sin(thL) * side[0], Math.cos(thL) * U[1] + Math.sin(thL) * side[1], Math.cos(thL) * U[2] + Math.sin(thL) * side[2]]);
  // (4) de n0 hacia el objetivo, una fracción del ángulo y con tope
  const axis = cross(n0, target), s = Math.hypot(axis[0], axis[1], axis[2]);
  let n = n0;
  if (s > 1e-6) {
    const ang = Math.min(Math.PI / 2, Math.atan2(s, dot(n0, target)) * o.bend);
    n = rotateAxis(n0, [axis[0] / s, axis[1] / s, axis[2] / s], ang);
  } else if (dot(n0, target) < 0) n = target;
  // (5) la punta: el pecíolo sin la parte de la normal
  let t: Vec3 = [p[0] - dot(p, n) * n[0], p[1] - dot(p, n) * n[1], p[2] - dot(p, n) * n[2]];
  if (Math.hypot(t[0], t[1], t[2]) < 1e-4) t = perpFrame(n)[0];
  t = norm(t);
  // un poco de desorden: ninguna hoja está exacta
  const jit = gauss(r, 0.08);
  n = norm(rotateAxis(n, t, jit));
  return [t, n];
}
