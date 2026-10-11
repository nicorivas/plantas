/* La luz: qué tanto cielo ve un punto, y cuánto espacio libre tiene por delante.
 *
 * Un árbol no sabe dónde va a quedar su copa: crece hacia la luz. Debajo de una tarjeta
 * hay sombra antes de tocarla, y por eso un tronco que va hacia ella se inclina temprano,
 * en una curva amplia, hacia el lado abierto, en vez de topar y bordearla pegado.
 */

import type { Box } from "../core/geom";

/**
 * Rayos hacia el cielo, en radianes respecto de "arriba"; los verticales pesan más. Los
 * más oblicuos (±77°) importan: bajo el centro de una tarjeta ancha son los únicos que
 * escapan, y escapan más cuanto más cerca del borde. Son la gradiente que el tronco sigue.
 */
const RAYS = [0, -0.35, 0.35, -0.7, 0.7, -1.05, 1.05, -1.35, 1.35];
const WEIGHTS = RAYS.map((a) => Math.cos(a));
const TOTAL = WEIGHTS.reduce((a, b) => a + b, 0);

/**
 * Fracción del cielo que ve (x, y), de 0 a 1: un abanico de rayos hacia arriba, ±77°,
 * y cuántos llegan sin chocar con un sólido. Con `z`, en 3D: los rayos van a esa
 * profundidad, así que una tarjeta que flota no le tapa el cielo a lo que está detrás de
 * ella (el hueco entre la tarjeta y la pared recibe la luz de arriba). Los sólidos pegados
 * a la pared tapan igual a cualquier z.
 */
export function lightAt(x: number, y: number, ux: number, uy: number, solids: readonly Box[], reach = 900, z = Infinity): number {
  if (!solids.length) return 1;
  let sum = 0;
  for (let k = 0; k < RAYS.length; k++) {
    const c = Math.cos(RAYS[k]), s = Math.sin(RAYS[k]);
    const dx = ux * c - uy * s, dy = ux * s + uy * c;
    if (freeDistance(x, y, dx, dy, solids, 0, reach, z) >= reach) sum += WEIGHTS[k];
  }
  return sum / TOTAL;
}

/**
 * Cuánto se puede avanzar desde (x, y) en la dirección (dx, dy) antes de entrar en un
 * sólido inflado por `margin`, hasta `max`, a la profundidad `z` (por omisión, delante de todo). Las cajas que ya contienen al punto no
 * cuentan: de ellas se puede salir (la raíz nace sobre su div).
 */
export function freeDistance(x: number, y: number, dx: number, dy: number, solids: readonly Box[], margin: number, max: number, z = Infinity): number {
  let best = max;
  for (let k = 0; k < solids.length; k++) {
    const b = solids[k];
    // detrás de una tarjeta que flota: el rayo pasa por el hueco
    if (b.back && z < b.back - margin) continue;
    // delante de un macetero: el rayo pasa
    if (b.front !== undefined && z > b.front + margin) continue;
    const L = b.x - margin, T = b.y - margin, R = b.x + b.w + margin, B = b.y + b.h + margin;
    if (x > L && x < R && y > T && y < B) continue;
    // rayo contra caja: el intervalo de t en que está adentro en cada eje
    let t0 = 0, t1 = best;
    if (dx === 0) { if (x <= L || x >= R) continue; }
    else {
      let a = (L - x) / dx, c = (R - x) / dx;
      if (a > c) { const s = a; a = c; c = s; }
      t0 = Math.max(t0, a); t1 = Math.min(t1, c);
    }
    if (dy === 0) { if (y <= T || y >= B) continue; }
    else {
      let a = (T - y) / dy, c = (B - y) / dy;
      if (a > c) { const s = a; a = c; c = s; }
      t0 = Math.max(t0, a); t1 = Math.min(t1, c);
    }
    if (t0 <= t1 && t0 < best) best = Math.max(0, t0);
  }
  return best;
}
