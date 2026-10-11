/* La arquitectura de un árbol: lo que la colonización sola no da.
 *
 * Un árbol crecido solo por colonización del espacio parece una nube: todas las ramas
 * salen del mismo punto y se reparten parejas hacia la luz. Un árbol de verdad tiene
 * jerarquía (Weber y Penn 1995; Hallé y Oldeman): un fuste limpio hasta la primera rama,
 * ramas madre que salen del tronco con un ángulo que se cierra con la altura, un líder que
 * llega a la punta (excurrente, las coníferas) o se pierde en horquetas (decurrente, las
 * frondosas), y ramas largas que bajan por su peso con la punta vuelta hacia la luz
 * (Jirasek, Prusinkiewicz y Moulia 2000). Aquí se arma ese esqueleto primero, y la
 * colonización solo llena la copa a partir de él.
 *
 * Todo pasa por la misma regla que el resto de la librería: una rama que topa con un div
 * se desvía poco o se detiene, y el peso no mete a nadie en una caja.
 *
 * En 3D (referencias/arquitectura-3d.md §2 y §4): las ramas madre salen con su azimut real
 * alrededor del tronco, la copa es un volumen aplastado contra la pared (`kz`, de 0,5 a 0,7
 * del ancho, como las hayas que apartan su copa de los vecinos) y la pared es un límite más.
 */

import { insideAny3, segmentHitsAny3 } from "../core/geom";
import { type Vec3, cross, dot, norm, perpFrame, quatFromRotVec, quatMul, quatRotate, rotateAxis } from "../core/quat";
import { type Rng, gauss, range } from "../core/rng";
import type { SkeletonBuilder } from "../skeleton";
import { lightAt } from "./light";
import type { GrowContext } from "./types";

export type CrownShape = "round" | "columnar" | "spreading" | "weeping" | "conical" | "umbrella" | "flame";

/**
 * Medio ancho de la copa a la altura `hf` (0 en la base de la copa, 1 en la punta), en
 * fracción del máximo. Es el `ShapeRatio` de Weber y Penn: dice también cuánto miden las
 * ramas madre a cada altura.
 */
export function crownWidth(shape: CrownShape, hf: number): number {
  const t = Math.max(0, Math.min(1, hf));
  switch (shape) {
    case "conical": return 0.06 + 0.94 * Math.pow(1 - t, 0.9);
    case "flame": return Math.max(0.12, t < 0.7 ? 0.25 + (0.75 * t) / 0.7 : (1 - t) / 0.3);
    case "columnar": return Math.pow(Math.max(0, Math.sin(Math.PI * (0.06 + 0.9 * t))), 0.4);
    // la sombrilla: ancha y aplastada, con el máximo arriba de la mitad
    case "umbrella": return Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.6) / 0.62, 2)));
    default: return Math.sqrt(Math.max(0, 1 - Math.pow(2 * t - 1, 2)));
  }
}

export interface Architecture {
  shape: CrownShape;
  /** Fuste limpio: fracción del alto bajo la primera rama (`BaseSize`). */
  bole: number;
  /** Dónde empieza la copa (las hojas), en fracción del alto. */
  crownBase: number;
  /** El líder llega a la punta (coníferas) o se abre en horquetas (frondosas). */
  excurrent: boolean;
  /** Ángulo de las ramas madre con el tronco, abajo y arriba, en radianes. */
  angleLow: number;
  angleHigh: number;
  /** Niveles de ramas madre. */
  scaffolds: number;
  /** Ramas por nivel: 1 alternas en espiral; 5 en la araucaria. */
  whorl: number;
  /** Giro entre niveles, alrededor del tronco (137,5° filotaxis; ~140° en Weber y Penn). */
  divergence: number;
  /** Largo de las ramas madre, en fracción del radio de la copa. */
  reach: number;
  /** Cuánto suben las ramas madre al crecer, por px (`AttractionUp`). */
  rise: number;
  /** Caída por peso: cuántos radianes baja una rama del largo del radio de la copa. */
  droop: number;
  /** Las puntas vuelven hacia la luz (negativo: cuelgan, como en el sauce). */
  upturn: number;
  /** Zigzag simpodial de las ramitas, en radianes. */
  zigzag: number;
  /** Decurrente: en cuántas ramas se abre la punta del tronco. */
  forks: number;
  /** Ángulo de esas ramas con la vertical, de–a, en radianes. */
  forkLow: number;
  forkHigh: number;
  /**
   * Reiteración (Hallé y Oldeman): qué parte de la copa se siembra en cúpulas propias alrededor de
   * la punta de cada rama gruesa, de 0 a 1. Un roble viejo es una copa de copas: cada rama madre
   * repite el árbol y carga su cúpula, y el contorno queda abollado, con huecos. 0, una sola copa lisa.
   */
  reiteration: number;
}

/** La cúpula de una rama gruesa que reitera: su centro y sus radios (de costado y de alto). */
export interface Dome { x: number; y: number; z: number; r: number; ry: number }

export interface Frame {
  /** El tronco son los nodos 0..trunk-1, cada uno hijo del anterior. */
  trunk: number;
  H: number;
  /** Radio de la copa (de costado). */
  ra: number;
  step: number;
  /** Desplazamiento lateral de la copa respecto de la base: donde llegó el tronco. */
  lateral: number;
  /** Medio grosor de las ramas madre al salir, para separarlas de los divs. */
  scaffoldR: number;
  /** La copa en profundidad: su centro en z y cuánto mide en z respecto de `ra` (kz). */
  cz: number;
  kz: number;
  /** Lo más cerca de la pared que llega una rama (la pared, o la cara de atrás de lo que flota). */
  wall: number;
}

/** Alto de un punto sobre la base, a lo largo de `up`. */
const heightOf = (ctx: GrowContext, x: number, y: number) => (x - ctx.x) * ctx.ux + (y - ctx.y) * ctx.uy;

/**
 * Las ramas madre, a lo largo del tronco desde el fuste limpio. Cada una sale con un ángulo
 * con el tronco y un azimut alrededor de él, en 3D: unas vienen hacia quien mira (y en la
 * página se ven cortas y empinadas), otras van hacia la pared, otras de costado. La copa es
 * más angosta en profundidad (`kz`): una rama que va hacia quien mira o hacia la pared llega
 * menos lejos. Devuelve el mayor `birth` que dejó.
 */
export function growScaffolds(b: SkeletonBuilder, r: Rng, ctx: GrowContext, a: Architecture, f: Frame): { birth: number; domes: Dome[] } {
  const { ux, uy, solids, bounds: B } = ctx;
  const px = -uy, py = ux;
  const up: Vec3 = [ux, uy, 0];
  const { H, ra, step } = f;
  const top = H;
  // lo que sube una rama por largo crecido, en fracción del árbol: medido en px, un roble de 6 m
  // curvaba sus ramas gruesas el doble que uno de 3 y las paraba en V. Hasta 600 px queda como era
  // (es el tamaño al que se afinó, y el mismo de `step`)
  const rise = a.rise * Math.min(1, 600 / H);
  const hs = new Float32Array(f.trunk);
  for (let i = 0; i < f.trunk; i++) hs[i] = heightOf(ctx, b.x(i), b.y(i));
  const trunkTop = hs[f.trunk - 1];
  const h0 = a.bole * H;
  const h1 = a.excurrent ? Math.min(trunkTop, H * 0.9) : trunkTop - step;
  let maxBirth = b.birthOf(f.trunk - 1);
  const margin = (s: number) => Math.max(2, Math.min(f.scaffoldR * (1 - s * 0.08), 12));
  // las cúpulas de las ramas gruesas que reiteran: alrededor de su punta, un poco afuera y arriba
  const domes: Dome[] = [];
  const dome = (i: number, from: number, R: number) => {
    const dx = b.x(i) - b.x(from), dy = b.y(i) - b.y(from), dz = b.z(i) - b.z(from);
    const hu = dx * ux + dy * uy, hx = dx - hu * ux, hy = dy - hu * uy, hl = Math.hypot(hx, hy, dz) || 1;
    // que no pase del alto del árbol: la de una rama que sube derecho queda más chica
    const room = (top - heightOf(ctx, b.x(i), b.y(i))) / 1.1;
    R = Math.max(ra * 0.25, Math.min(R, room));
    domes.push({ x: b.x(i) + (hx / hl) * R * 0.25 + ux * R * 0.3, y: b.y(i) + (hy / hl) * R * 0.25 + uy * R * 0.3, z: b.z(i) + (dz / hl) * R * 0.25, r: R, ry: R * 0.8 });
  };

  const grow = (from: number, dir0: Vec3, length: number) => {
    let i = from, x = b.x(i), y = b.y(i), z = b.z(i), d = norm(dir0);
    const n = Math.max(2, Math.round(length / step));
    let birth = b.birthOf(i);
    for (let s = 0; s < n; s++) {
      // las ramas suben hacia la luz mientras crecen; las más horizontales, más
      const c = dot(d, up), sn = Math.sqrt(Math.max(0, 1 - c * c));
      if (sn > 1e-4) d = rotateAxis(d, norm(cross(d, up)), Math.min(0.12, rise * step * sn));
      d = norm([d[0] + gauss(r, 0.03), d[1] + gauss(r, 0.03), d[2] + gauss(r, 0.03)]);
      const m = margin(s);
      const bad = (X: number, Y: number, Z: number) =>
        X < B.x || X > B.x + B.w || Y < B.y || Y > B.y + B.h || heightOf(ctx, X, Y) < 6 || Z < f.wall + m ||
        segmentHitsAny3(x, y, z, X, Y, Z, solids, m);
      let nx = x + d[0] * step, ny = y + d[1] * step, nz = z + d[2] * step;
      if (bad(nx, ny, nz)) {
        // topa: se desvía un poco (en la página, o alejándose de la pared), o se detiene
        // (no bordea la pared)
        let ok = false;
        for (const t of [0.3, -0.3, 0.55, -0.55]) {
          const e = rotateAxis(d, [0, 0, 1], t);
          if (!bad(x + e[0] * step, y + e[1] * step, z + e[2] * step)) { d = e; ok = true; break; }
          const h = Math.hypot(d[0], d[1]) || 1;
          const g = norm([d[0] * Math.cos(t), d[1] * Math.cos(t), d[2] * Math.cos(t) + h * Math.abs(Math.sin(t))]);
          if (!bad(x + g[0] * step, y + g[1] * step, z + g[2] * step)) { d = g; ok = true; break; }
        }
        if (!ok) break;
        nx = x + d[0] * step; ny = y + d[1] * step; nz = z + d[2] * step;
      }
      i = b.node(nx, ny, i, ++birth, 0, 0, nz);
      x = nx; y = ny; z = nz;
    }
    if (birth > maxBirth) maxBirth = birth;
    return i;
  };

  // niveles repartidos entre el fuste y la punta del tronco
  const L = Math.max(0, a.scaffolds);
  let phi = r() * Math.PI * 2;
  for (let q = 0; q < L && h1 > h0; q++) {
    const t = (q + 0.5 + gauss(r, 0.12)) / L;
    const hq = h0 + Math.max(0, Math.min(1, t)) * (h1 - h0);
    let k = 1;
    while (k < f.trunk - 1 && hs[k] < hq) k++;
    const tt = (hs[k] - h0) / Math.max(1, h1 - h0);
    const hf = (hs[k] - a.crownBase * H) / Math.max(1, top - a.crownBase * H);
    phi += a.divergence + gauss(r, 0.15);
    for (let w = 0; w < a.whorl; w++) {
      // un verticilo: las ramas del nudo repartidas parejo, con su azar (ninguno es perfecto)
      const az = phi + (w * Math.PI * 2) / a.whorl + gauss(r, 0.1);
      const alpha = a.angleLow + (a.angleHigh - a.angleLow) * tt + gauss(r, 0.07);
      const ca = Math.cos(az), sa = Math.sin(az), sA = Math.sin(alpha), vz = Math.cos(alpha);
      // la copa en ese azimut: un elipsoide, más corto hacia la pared y hacia quien mira
      const e = 1 / Math.sqrt(ca * ca + (sa / f.kz) ** 2);
      // el largo: lo que la copa mide a esa altura, y no más arriba que la copa
      let L3 = (ra * a.reach * Math.max(0.15, crownWidth(a.shape, hf)) * range(r, 0.8, 1.15)) / Math.max(0.35, sA);
      if (vz > 0.15) L3 = Math.min(L3, ((top - hs[k]) / vz) * 1.02);
      const hx = sA * e * ca, hz = sA * e * sa;
      const dir: Vec3 = [px * hx + ux * vz, py * hx + uy * vz, hz];
      const len = L3 * Math.hypot(sA * e, vz);
      const end = grow(k, dir, len);
      // una rama madre larga también reitera: su cúpula, más chica que la de las horquetas
      if (a.reiteration > 0 && len > ra * 0.45 && end !== k) dome(end, k, ra * 0.42);
    }
  }

  // decurrente: la punta del tronco se abre en ramas casi iguales, alrededor
  if (!a.excurrent && a.forks > 0) {
    const tip = f.trunk - 1;
    const rest = Math.max(step * 3, top - trunkTop);
    const az0 = r() * Math.PI * 2;
    // la copa como elipse de costado: su centro a media copa, su medio alto y su radio
    const hb = a.crownBase * H, rh = Math.max(step, (top - hb) / 2), v0 = trunkTop - (hb + rh);
    for (let k = 0; k < a.forks; k++) {
      // de las que reiteran, la primera sube más derecho: sin ella, el centro de la copa quedaba hueco
      // y de costado se veía un corazón
      const beta = range(r, a.forkLow, a.reiteration > 0 && k === 0 ? (a.forkLow + a.forkHigh) / 2 : a.forkHigh) + gauss(r, 0.08);
      // las que reiteran, más desparejas alrededor: parejas, vistas desde arriba, eran un trébol
      const az = az0 + (k * Math.PI * 2) / a.forks + gauss(r, a.reiteration > 0 ? 0.5 : 0.3);
      const e = 1 / Math.sqrt(Math.cos(az) ** 2 + (Math.sin(az) / f.kz) ** 2);
      if (a.reiteration > 0) {
        // las que reiteran van hacia el borde de la copa y se quedan a dos tercios, y ahí arman su
        // cúpula: la que sube derecho llega más alto y las abiertas, más afuera y más abajo, así que
        // las cúpulas juntas dibujan una copa redonda de bultos (con el mismo alto daban una caja)
        const sb = Math.sin(beta), cb = Math.cos(beta), A = ra * e;
        const qa = (sb / A) ** 2 + (cb / rh) ** 2, qb = (2 * v0 * cb) / (rh * rh), qc = (v0 / rh) ** 2 - 1;
        const t = (-qb + Math.sqrt(Math.max(0, qb * qb - 4 * qa * qc))) / (2 * qa);
        const frac = range(r, 0.58, 0.7);
        const end = grow(tip, [px * sb * Math.cos(az) + ux * cb, py * sb * Math.cos(az) + uy * cb, sb * Math.sin(az)], t * frac);
        if (end !== tip) dome(end, tip, Math.min(ra * 0.6, t * (1 - frac) * 1.15));
        continue;
      }
      const hx = Math.sin(beta) * Math.cos(az) * e, hz = Math.sin(beta) * Math.sin(az) * e;
      const len = (rest * range(r, 0.7, 0.95)) / Math.max(0.5, Math.cos(beta));
      grow(tip, [px * hx + ux * Math.cos(beta), py * hx + uy * Math.cos(beta), hz], len);
    }
  }
  return { birth: maxBirth, domes };
}

/**
 * Atractores en la copa, en volumen: un sólido de revolución (`crownWidth`) aplastado en z por
 * `kz` y centrado en `cz`, recortado por la pared. Más densos en la cáscara que adentro
 * (Runions 2007: así salen ramas madre claras y follaje afuera), fuera de los sólidos y de la
 * sombra.
 */
export function sowCrown(r: Rng, ctx: GrowContext, a: Architecture, f: Frame, count: number, reach: number, domes: readonly Dome[] = []): [number[], number[], number[]] {
  const { ux, uy, solids, bounds: B } = ctx;
  const px = -uy, py = ux;
  const hb = a.crownBase * f.H, ht = f.H;
  const ax: number[] = [], ay: number[] = [], az: number[] = [];
  const keep = (x: number, y: number, z: number) => {
    if (z < f.wall + f.step) return false;
    if (x < B.x || x > B.x + B.w || y < B.y || y > B.y + B.h) return false;
    if (insideAny3(x, y, z, solids, f.step * 2)) return false;
    return lightAt(x, y, ux, uy, solids, reach, z) >= 0.3;
  };
  // la reiteración: esa parte de la luz va a las cúpulas de las ramas gruesas, más densa en su
  // cáscara de arriba; el resto, a la copa entera, que llena los huecos de adentro
  const W = domes.reduce((s, d) => s + d.r * d.r, 0);
  let tries = 0;
  while (ax.length < count && tries < count * 30) {
    tries++;
    if (W > 0 && r() < a.reiteration) {
      let pick = r() * W, d = domes[0];
      for (const q of domes) { pick -= q.r * q.r; if (pick <= 0) { d = q; break; } }
      const s = r() * 2 - 1, v = r() * 2 - 1, u = r() * 2 - 1;
      const rho2 = s * s + v * v + u * u;
      if (rho2 > 1 || (rho2 < 0.35 && r() > 0.4)) continue;
      // una cúpula: la mitad de abajo, aplastada (las ramitas cuelgan menos de lo que suben)
      const vv = v > 0 ? v * 0.55 : v;
      const x = d.x + px * s * d.r - ux * vv * d.ry, y = d.y + py * s * d.r - uy * vv * d.ry, z = d.z + u * d.r * f.kz;
      const h = (x - ctx.x) * ux + (y - ctx.y) * uy;
      if (h < hb || h > ht * 1.04) continue;
      if (keep(x, y, z)) { ax.push(x); ay.push(y); az.push(z); }
      continue;
    }
    const h = hb + r() * (ht - hb);
    const hf = (h - hb) / Math.max(1, ht - hb);
    const w = f.ra * crownWidth(a.shape, hf);
    const s = (r() * 2 - 1) * f.ra, u = (r() * 2 - 1) * f.ra * f.kz;
    const sw = s / Math.max(1, w), uw = u / Math.max(1, w * f.kz);
    if (sw * sw + uw * uw > 1) continue;
    // adentro de la copa hay menos luz y menos ramitas
    const rho = Math.hypot(sw, uw, (hf - 0.5) * 1.4);
    if (rho < 0.5 && r() > 0.55) continue;
    const x = ctx.x + px * (s + f.lateral) + ux * h, y = ctx.y + py * (s + f.lateral) + uy * h, z = f.cz + u;
    if (!keep(x, y, z)) continue;
    ax.push(x); ay.push(y); az.push(z);
  }
  return [ax, ay, az];
}

/**
 * Peso y luz, después de crecer: cada segmento gira hacia el suelo según cuán horizontal
 * está y cuánto cuelga de él, y las puntas giran hacia arriba. Las dos cosas juntas dan la
 * S de las ramas de un roble. Las bajas, más viejas, caen más (la rama memoriza la forma
 * cargada). Las ramitas, además, en zigzag: la yema de la punta muere y sigue una lateral.
 *
 * En 3D cada segmento gira alrededor del eje horizontal perpendicular a él (h × arriba), así
 * que una rama que viene hacia quien mira también se dobla hacia abajo. Los giros se acumulan
 * de raíz a puntas con cuaterniones, como en el doblado.
 *
 * Lo que el peso metería en un sólido, bajo el suelo o detrás de la pared, no se dobla: se
 * deshace el giro del camino hasta el tronco y se vuelve a probar, así que en el peor caso
 * queda la forma con que creció, que ya estaba libre.
 */
export function sag(b: SkeletonBuilder, r: Rng, ctx: GrowContext, a: Architecture, f: Frame) {
  const n = b.count;
  if (n <= f.trunk) return;
  const up: Vec3 = [ctx.ux, ctx.uy, 0];
  const parent = new Int32Array(n), kids = new Int32Array(n), sub = new Int32Array(n).fill(1);
  for (let i = 0; i < n; i++) parent[i] = b.parentOf(i);
  for (let i = n - 1; i > 0; i--) { const p = parent[i]; if (p >= 0) { kids[p]++; sub[p] += sub[i]; } }
  const rv = new Float64Array(n * 3), ox = new Float32Array(n), oy = new Float32Array(n), oz = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    ox[i] = b.x(i); oy[i] = b.y(i); oz[i] = b.z(i);
    const p = parent[i];
    if (p >= 0) { rv[i * 3] = ox[i] - ox[p]; rv[i * 3 + 1] = oy[i] - oy[p]; rv[i * 3 + 2] = oz[i] - oz[p]; }
  }
  // profundidad dentro de cada tramo sin ramificar, para el zigzag; y el azar de cada rama:
  // unas caen más y otras menos (±50 %), y dejan de ser paralelas
  const chain = new Int32Array(n), own = new Float32Array(n).fill(1);
  for (let i = 1; i < n; i++) {
    const p = parent[i];
    if (p < 0) continue;
    chain[i] = kids[p] > 1 ? 0 : chain[p] + 1;
    own[i] = kids[p] > 1 || p < f.trunk ? range(r, 0.5, 1.5) : own[p];
  }

  const delta = new Float64Array(n * 3);
  // el giro acumulado desde el tronco: una rama que sube la punta no pasa de la vertical (con una
  // araucaria, upturn 1,1 en ramas largas, daba vueltas de carnero), ni una que cae, de colgar
  const cum = new Float64Array(n);
  const k = 1 / Math.max(20, f.ra);
  for (let i = f.trunk; i < n; i++) {
    const p = parent[i];
    if (p < 0) continue;
    const i3 = i * 3;
    const len = Math.hypot(rv[i3], rv[i3 + 1], rv[i3 + 2]);
    if (len < 1e-6) continue;
    const hn = Math.max(0, Math.min(1, heightOf(ctx, ox[i], oy[i]) / f.H));
    const light = Math.sqrt(Math.min(1, sub[i] / 6));
    const tip = 1 - Math.min(1, sub[i] / 14);
    const down = a.droop * k * len * (1.35 - 0.7 * hn) * light * own[i];
    const lift = a.upturn * k * len * tip * 1.6 * (2 - own[i]);
    // el giro se mide contra el rumbo con que creció: la rama no sabe adónde la llevó su madre
    const h: Vec3 = [rv[i3] / len, rv[i3 + 1] / len, rv[i3 + 2] / len];
    const ax = cross(h, up);
    const c = h[0] * up[0] + h[1] * up[1];
    const toUp = Math.acos(Math.max(-1, Math.min(1, c))), toDown = Math.PI - toUp;
    const before = p >= f.trunk ? cum[p] : 0;
    const total = Math.max(-0.92 * toDown, Math.min(0.92 * toUp, before + lift - down));
    const d = total - before;
    cum[i] = total;
    delta[i3] = d * ax[0]; delta[i3 + 1] = d * ax[1]; delta[i3 + 2] = d * ax[2];
    if (a.zigzag > 0 && sub[i] < 10 && chain[i] > 0 && chain[i] % 2 === 0) {
      const zz = a.zigzag * ((chain[i] / 2) % 2 ? 1 : -1) * (chain[i] === 2 ? 1 : 2);
      const [u] = perpFrame(h);
      delta[i3] += zz * u[0]; delta[i3 + 1] += zz * u[1]; delta[i3 + 2] += zz * u[2];
    }
  }

  const x = new Float32Array(n), y = new Float32Array(n), z = new Float32Array(n);
  const Q = new Float64Array(n * 4), R = [0, 0, 0, 1], v = [0, 0, 0];
  const moved = new Uint8Array(n);
  const place = () => {
    for (let i = 0; i < n; i++) {
      const p = parent[i], i3 = i * 3, i4 = i * 4;
      if (p < 0) { x[i] = ox[i]; y[i] = oy[i]; z[i] = oz[i]; Q[i4] = 0; Q[i4 + 1] = 0; Q[i4 + 2] = 0; Q[i4 + 3] = 1; moved[i] = 0; continue; }
      quatFromRotVec(delta[i3], delta[i3 + 1], delta[i3 + 2], R);
      quatMul(Q, p * 4, R, 0, Q, i4);
      quatRotate(Q, i4, rv[i3], rv[i3 + 1], rv[i3 + 2], v);
      x[i] = x[p] + v[0]; y[i] = y[p] + v[1]; z[i] = z[p] + v[2];
      moved[i] = moved[p] || delta[i3] !== 0 || delta[i3 + 1] !== 0 || delta[i3 + 2] !== 0 ? 1 : 0;
    }
  };
  const B = ctx.bounds;
  for (let pass = 0; pass < 6; pass++) {
    place();
    let bad = 0;
    for (let i = f.trunk; i < n; i++) {
      const p = parent[i];
      if (p < 0 || !moved[i]) continue;
      const out = x[i] < B.x || x[i] > B.x + B.w || y[i] < B.y || y[i] > B.y + B.h || heightOf(ctx, x[i], y[i]) < 6 ||
        z[i] < f.wall + 1 || insideAny3(x[i], y[i], z[i], ctx.solids, 2) ||
        segmentHitsAny3(x[p], y[p], z[p], x[i], y[i], z[i], ctx.solids, 1.5);
      if (!out) continue;
      bad++;
      // se deshace el giro del camino hasta el tronco: ese nodo vuelve a donde creció
      for (let j = i; j >= f.trunk && parent[j] >= 0; j = parent[j]) { delta[j * 3] = 0; delta[j * 3 + 1] = 0; delta[j * 3 + 2] = 0; }
    }
    if (!bad) break;
    if (pass === 5) delta.fill(0);
  }
  place();
  for (let i = f.trunk; i < n; i++) b.move(i, x[i], y[i], z[i]);
}

/** El tronco: sus nodos son los primeros, cada uno hijo del anterior. */
export function trunkLength(b: SkeletonBuilder) {
  let i = 1;
  while (i < b.count && b.parentOf(i) === i - 1) i++;
  return i;
}

/**
 * Tonos de tallo por grosor y altura: 0 el pie, 1 el tronco, 2 las ramas medianas, 3 el
 * tronco hacia la copa, 4 las ramitas y 5 los brotes del año. Así el color va de la base
 * oscura a las ramitas claras y a los brotes verdes, sin un degradado.
 */
export function stemTones(
  parent: Int32Array, radius: Float32Array, birth: Float32Array, tone: Uint8Array, hn: Float32Array,
  trunk: number, foot: number, top: number,
) {
  const n = parent.length;
  const kids = new Int32Array(n);
  for (let i = 0; i < n; i++) if (parent[i] >= 0) kids[parent[i]]++;
  const R = Math.max(1e-3, radius[0]);
  for (let i = 0; i < n; i++) {
    const f = radius[i] / R;
    let t = f > 0.32 ? 1 : f > 0.12 ? 2 : 4;
    if (t === 1 && top > 0 && hn[i] > top) t = 3;
    if (i < trunk && foot > 0 && hn[i] < foot) t = 0;
    if (t === 4 && kids[i] === 0 && birth[i] > 0.82) t = 5;
    tone[i] = t;
  }
}

