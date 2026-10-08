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
 */

import { insideAny, segmentHitsAny, wrapAngle } from "../core/geom";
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
}

export interface Frame {
  /** El tronco son los nodos 0..trunk-1, cada uno hijo del anterior. */
  trunk: number;
  H: number;
  /** Radio de la copa. */
  ra: number;
  step: number;
  /** Desplazamiento lateral de la copa respecto de la base: donde llegó el tronco. */
  lateral: number;
  /** Medio grosor de las ramas madre al salir, para separarlas de los divs. */
  scaffoldR: number;
}

/** Alto de un punto sobre la base, a lo largo de `up`. */
const heightOf = (ctx: GrowContext, x: number, y: number) => (x - ctx.x) * ctx.ux + (y - ctx.y) * ctx.uy;
/** Desplazamiento lateral de un punto respecto de la base. */
const sideOf = (ctx: GrowContext, x: number, y: number) => (x - ctx.x) * -ctx.uy + (y - ctx.y) * ctx.ux;

/**
 * Las ramas madre, a lo largo del tronco desde el fuste limpio. Cada una tiene un ángulo
 * con el tronco y un azimut alrededor de él; se ve de perfil, así que la que apunta hacia
 * quien mira se ve corta y empinada, y la que va de lado se ve entera. Devuelve el mayor
 * `birth` que dejó.
 */
export function growScaffolds(b: SkeletonBuilder, r: Rng, ctx: GrowContext, a: Architecture, f: Frame): number {
  const { ux, uy, solids, bounds: B } = ctx;
  const px = -uy, py = ux;
  const up = Math.atan2(uy, ux);
  const { H, ra, step } = f;
  const top = H;
  const hs = new Float32Array(f.trunk);
  for (let i = 0; i < f.trunk; i++) hs[i] = heightOf(ctx, b.x(i), b.y(i));
  const trunkTop = hs[f.trunk - 1];
  const h0 = a.bole * H;
  const h1 = a.excurrent ? Math.min(trunkTop, H * 0.9) : trunkTop - step;
  let maxBirth = b.birthOf(f.trunk - 1);
  const margin = (s: number) => Math.max(2, Math.min(f.scaffoldR * (1 - s * 0.08), 12));

  const grow = (from: number, ang: number, length: number) => {
    let i = from, x = b.x(i), y = b.y(i), dir = ang;
    const n = Math.max(2, Math.round(length / step));
    let birth = b.birthOf(i);
    for (let s = 0; s < n; s++) {
      // las ramas suben hacia la luz mientras crecen; las más horizontales, más
      dir += Math.max(-0.12, Math.min(0.12, a.rise * step * Math.sin(wrapAngle(up - dir)))) + gauss(r, 0.03);
      let nx = x + Math.cos(dir) * step, ny = y + Math.sin(dir) * step;
      const m = margin(s);
      const bad = (X: number, Y: number) =>
        X < B.x || X > B.x + B.w || Y < B.y || Y > B.y + B.h || heightOf(ctx, X, Y) < 6 || segmentHitsAny(x, y, X, Y, solids, m);
      if (bad(nx, ny)) {
        // topa: se desvía un poco, o se detiene (no bordea la pared)
        let ok = false;
        for (const d of [0.3, -0.3, 0.55, -0.55]) {
          const t = dir + d, tx = x + Math.cos(t) * step, ty = y + Math.sin(t) * step;
          if (!bad(tx, ty)) { dir = t; nx = tx; ny = ty; ok = true; break; }
        }
        if (!ok) break;
      }
      i = b.node(nx, ny, i, ++birth);
      x = nx; y = ny;
    }
    if (birth > maxBirth) maxBirth = birth;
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
      const az = phi + (w * Math.PI * 2) / a.whorl + gauss(r, 0.1);
      const alpha = a.angleLow + (a.angleHigh - a.angleLow) * tt + gauss(r, 0.07);
      let cphi = Math.cos(az);
      // una rama que apunta justo hacia quien mira quedaría escondida en el tronco
      if (Math.abs(cphi) < 0.3) cphi = cphi < 0 ? -0.3 : 0.3;
      const hx = Math.sin(alpha) * cphi, vz = Math.cos(alpha);
      const pl = Math.hypot(hx, vz);
      // el largo: lo que la copa mide a esa altura, y no más arriba que la copa
      let L3 = (ra * a.reach * Math.max(0.15, crownWidth(a.shape, hf)) * range(r, 0.8, 1.15)) / Math.max(0.35, Math.sin(alpha));
      if (vz > 0.15) L3 = Math.min(L3, ((top - hs[k]) / vz) * 1.02);
      const dx = px * hx + ux * vz, dy = py * hx + uy * vz;
      grow(k, Math.atan2(dy, dx), L3 * pl);
    }
  }

  // decurrente: la punta del tronco se abre en dos o tres ramas casi iguales
  if (!a.excurrent && a.forks > 0) {
    const tip = f.trunk - 1;
    const rest = Math.max(step * 3, top - trunkTop);
    for (let k = 0; k < a.forks; k++) {
      const s = a.forks === 1 ? 0 : (k / (a.forks - 1)) * 2 - 1;
      const ang = up + s * range(r, 0.3, 0.55) + gauss(r, 0.08);
      grow(tip, ang, rest * range(r, 0.7, 0.95) / Math.max(0.5, Math.cos(ang - up)));
    }
  }
  return maxBirth;
}

/**
 * Atractores en la copa: más densos en la cáscara que adentro (Runions 2007: así salen
 * ramas madre claras y follaje afuera), fuera de los divs y de la sombra.
 */
export function sowCrown(r: Rng, ctx: GrowContext, a: Architecture, f: Frame, count: number, reach: number): [number[], number[]] {
  const { ux, uy, solids, bounds: B } = ctx;
  const px = -uy, py = ux;
  const hb = a.crownBase * f.H, ht = f.H;
  const ax: number[] = [], ay: number[] = [];
  let tries = 0;
  while (ax.length < count && tries < count * 30) {
    tries++;
    const h = hb + r() * (ht - hb);
    const hf = (h - hb) / Math.max(1, ht - hb);
    const w = f.ra * crownWidth(a.shape, hf);
    const s = (r() * 2 - 1) * f.ra;
    if (Math.abs(s) > w) continue;
    // adentro de la copa hay menos luz y menos ramitas
    const rho = Math.hypot(s / Math.max(1, w), (hf - 0.5) * 1.4);
    if (rho < 0.5 && r() > 0.55) continue;
    const x = ctx.x + px * (s + f.lateral) + ux * h, y = ctx.y + py * (s + f.lateral) + uy * h;
    if (x < B.x || x > B.x + B.w || y < B.y || y > B.y + B.h) continue;
    if (insideAny(x, y, solids, f.step * 2)) continue;
    if (lightAt(x, y, ux, uy, solids, reach) < 0.3) continue;
    ax.push(x); ay.push(y);
  }
  return [ax, ay];
}

/**
 * Peso y luz, después de crecer: cada segmento gira hacia el suelo según cuán horizontal
 * está y cuánto cuelga de él, y las puntas giran hacia arriba. Las dos cosas juntas dan la
 * S de las ramas de un roble. Las bajas, más viejas, caen más (la rama memoriza la forma
 * cargada). Las ramitas, además, en zigzag: la yema de la punta muere y sigue una lateral.
 *
 * Lo que el peso metería en un div, o bajo el suelo, no se dobla: se deshace el giro del
 * camino hasta el tronco y se vuelve a probar, así que en el peor caso queda la forma
 * con que creció, que ya estaba libre.
 */
export function sag(b: SkeletonBuilder, r: Rng, ctx: GrowContext, a: Architecture, f: Frame) {
  const n = b.count;
  if (n <= f.trunk) return;
  const up = Math.atan2(ctx.uy, ctx.ux);
  const parent = new Int32Array(n), kids = new Int32Array(n), sub = new Int32Array(n).fill(1);
  for (let i = 0; i < n; i++) parent[i] = b.parentOf(i);
  for (let i = n - 1; i > 0; i--) { const p = parent[i]; if (p >= 0) { kids[p]++; sub[p] += sub[i]; } }
  const rx = new Float32Array(n), ry = new Float32Array(n), ox = new Float32Array(n), oy = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    ox[i] = b.x(i); oy[i] = b.y(i);
    const p = parent[i];
    if (p >= 0) { rx[i] = ox[i] - ox[p]; ry[i] = oy[i] - oy[p]; }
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

  const delta = new Float32Array(n), turn = new Float32Array(n);
  const k = 1 / Math.max(20, f.ra);
  for (let i = f.trunk; i < n; i++) {
    const p = parent[i];
    if (p < 0) continue;
    const len = Math.hypot(rx[i], ry[i]);
    const hn = Math.max(0, Math.min(1, heightOf(ctx, ox[i], oy[i]) / f.H));
    const light = Math.sqrt(Math.min(1, sub[i] / 6));
    const tip = 1 - Math.min(1, sub[i] / 14);
    const down = a.droop * k * len * (1.35 - 0.7 * hn) * light * own[i];
    const lift = a.upturn * k * len * tip * 1.6 * (2 - own[i]);
    // el giro se mide contra el rumbo con que creció: la rama no sabe adónde la llevó su madre
    const heading = Math.atan2(ry[i], rx[i]);
    let d = (lift - down) * Math.sin(wrapAngle(up - heading));
    if (a.zigzag > 0 && sub[i] < 10 && chain[i] > 0 && chain[i] % 2 === 0) d += a.zigzag * ((chain[i] / 2) % 2 ? 1 : -1) * (chain[i] === 2 ? 1 : 2);
    delta[i] = d;
  }

  const x = new Float32Array(n), y = new Float32Array(n);
  const place = () => {
    x[0] = ox[0]; y[0] = oy[0];
    for (let i = 1; i < n; i++) {
      const p = parent[i];
      if (p < 0) { x[i] = ox[i]; y[i] = oy[i]; turn[i] = 0; continue; }
      const t = (turn[i] = turn[p] + delta[i]);
      const c = Math.cos(t), s = Math.sin(t);
      x[i] = x[p] + rx[i] * c - ry[i] * s;
      y[i] = y[p] + rx[i] * s + ry[i] * c;
    }
  };
  const B = ctx.bounds;
  for (let pass = 0; pass < 6; pass++) {
    place();
    let bad = 0;
    for (let i = f.trunk; i < n; i++) {
      const p = parent[i];
      if (p < 0 || turn[i] === 0) continue;
      const out = x[i] < B.x || x[i] > B.x + B.w || y[i] < B.y || y[i] > B.y + B.h || heightOf(ctx, x[i], y[i]) < 6 ||
        insideAny(x[i], y[i], ctx.solids, 2) || segmentHitsAny(x[p], y[p], x[i], y[i], ctx.solids, 1.5);
      if (!out) continue;
      bad++;
      // se deshace el giro del camino hasta el tronco: ese nodo vuelve a donde creció
      for (let j = i; j >= f.trunk && parent[j] >= 0; j = parent[j]) delta[j] = 0;
    }
    if (!bad) break;
    if (pass === 5) delta.fill(0);
  }
  place();
  for (let i = f.trunk; i < n; i++) b.move(i, x[i], y[i]);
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

