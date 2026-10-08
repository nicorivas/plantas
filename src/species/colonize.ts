/* Colonización del espacio (Runions, Lane y Prusinkiewicz, 2007, "Modeling Trees with
 * a Space Colonization Algorithm").
 *
 * Se siembran atractores donde puede haber follaje y las ramas crecen hacia ellos,
 * consumiéndolos. Se eligió en vez de un L-system por la razón que es el punto de la
 * librería: un L-system dibuja el mismo árbol esté donde esté, y reaccionar al contenido
 * habría que programarlo aparte. Acá no: un div es un lugar donde no se siembra nada, y
 * la copa lo rodea porque ahí no hay luz. Cambia el layout y cambia la forma, sin tocar
 * un parámetro.
 */

import { Grid } from "../core/grid";
import { type Box, insideAny, segmentHitsAny } from "../core/geom";
import type { Rng } from "../core/rng";
import type { SkeletonBuilder } from "../skeleton";

export interface ColonizeOptions {
  step: number;
  /** Hasta dónde ve una rama un atractor. */
  influence: number;
  /** A qué distancia una rama consume un atractor. */
  kill: number;
  /** Sesgo hacia `up`: sin él la copa crece como maleza radial. */
  tropism: number;
  ux: number;
  uy: number;
  jitter: number;
  maxIter: number;
  maxNodes: number;
  solids: readonly Box[];
  /** Aire que una rama deja a un div al pasar. */
  margin: number;
  bounds: Box;
  rng: Rng;
  /** Momento de nacimiento de la primera iteración (el tronco ya creció antes). */
  birth0: number;
  /** Nodos que ya existen y no ramifican: el fuste limpio de un árbol. */
  skip?: (i: number) => boolean;
  /**
   * Ramas laterales espaciadas: un nodo no echa una lateral si uno de sus dos vecinos de
   * cada lado en la misma rama ya echó una. Sin esto, una rama madre larga echa una ramita en cada nodo, todas
   * paralelas, y la copa parece un peine.
   */
  spaced?: boolean;
}

/**
 * Hace crecer el esqueleto que ya está en `b` hacia los atractores. Todo nodo existente
 * puede ramificar. Devuelve cuántas iteraciones corrió: el `birth` de los nodos nuevos
 * es birth0 + iteración, y quien llama lo normaliza.
 */
/** Desvíos que prueba una rama bloqueada, en radianes: pocos y chicos. */
const DEFLECT = [0.35, -0.35, 0.7, -0.7];

export function colonize(b: SkeletonBuilder, ax: number[], ay: number[], o: ColonizeOptions): number {
  const A = ax.length;
  const alive = new Uint8Array(A).fill(1);
  const strikes = new Uint8Array(A);
  const best = new Int32Array(A).fill(-1);
  const nodes = new Grid(o.influence);
  const attr = new Grid(Math.max(8, o.kill));
  for (let i = 0; i < b.count; i++) if (!o.skip?.(i)) nodes.add(i, b.x(i), b.y(i));
  for (let a = 0; a < A; a++) attr.add(a, ax[a], ay[a]);
  let live = A;

  const killNear = (x: number, y: number) => {
    attr.near(x, y, o.kill, (a) => {
      if (alive[a] && (ax[a] - x) ** 2 + (ay[a] - y) ** 2 < o.kill * o.kill) {
        alive[a] = 0; live--; attr.remove(a, ax[a], ay[a]);
      }
    });
  };
  for (let i = 0; i < b.count; i++) killNear(b.x(i), b.y(i));

  const inf2 = o.influence * o.influence;
  const B = o.bounds;
  const free = (x0: number, y0: number, x1: number, y1: number) => {
    if (x1 < B.x || x1 > B.x + B.w || y1 < B.y || y1 > B.y + B.h) return false;
    if (segmentHitsAny(x0, y0, x1, y1, o.solids, o.margin)) return false;
    // no duplicar una rama que ya existe en el mismo lugar
    let dup = false;
    const r = o.step * 0.4;
    nodes.near(x1, y1, r, (id) => { if ((b.x(id) - x1) ** 2 + (b.y(id) - y1) ** 2 < r * r) dup = true; });
    return !dup;
  };
  const dirX = new Float32Array(o.maxNodes), dirY = new Float32Array(o.maxNodes);
  const votes = new Int32Array(o.maxNodes);
  const blocked = new Uint8Array(o.maxNodes);
  // nodos que ya probaron todos los desvíos sin salida: el respaldo no los vuelve a elegir
  const stuck = new Uint8Array(o.maxNodes);
  let iter = 0, stale = 0;
  // hijos, primer hijo y si ya echó una lateral, para espaciar las laterales
  const kidsN = new Int32Array(o.maxNodes), first = new Int32Array(o.maxNodes).fill(-1), lat = new Uint8Array(o.maxNodes);
  for (let i = 0; i < b.count; i++) {
    const p = b.parentOf(i);
    if (p < 0) continue;
    if (++kidsN[p] === 1) first[p] = i; else lat[p] = 1;
  }

  for (; iter < o.maxIter && live > 0 && b.count < o.maxNodes; iter++) {
    const n0 = b.count;
    dirX.fill(0, 0, n0); dirY.fill(0, 0, n0); votes.fill(0, 0, n0); blocked.fill(0, 0, n0);
    let anyVote = false;

    for (let a = 0; a < A; a++) {
      best[a] = -1;
      if (!alive[a]) continue;
      let bi = -1, bd = inf2;
      const x = ax[a], y = ay[a];
      nodes.near(x, y, o.influence, (id) => {
        const d = (b.x(id) - x) ** 2 + (b.y(id) - y) ** 2;
        if (d < bd) { bd = d; bi = id; }
      });
      if (bi < 0) continue;
      const d = Math.sqrt(bd) || 1;
      dirX[bi] += (x - b.x(bi)) / d; dirY[bi] += (y - b.y(bi)) / d; votes[bi]++;
      best[a] = bi; anyVote = true;
    }

    // Nadie ve un atractor: la punta más reciente estira hacia el más cercano. Sin
    // esto una copa que quedó lejos del tronco (o al otro lado de una tarjeta) no se
    // alcanza nunca.
    if (!anyVote) {
      // sigue la punta que venía creciendo; solo si se trabó, busca otra
      let bn = -1, ba = -1, bd = Infinity;
      const lead = n0 - 1;
      for (let i = stuck[lead] ? Math.max(0, n0 - 40) : lead; i < n0; i++)
        for (let a = 0; a < A; a++) {
          if (stuck[i]) break;
          if (!alive[a]) continue;
          const d = (ax[a] - b.x(i)) ** 2 + (ay[a] - b.y(i)) ** 2;
          if (d < bd) { bd = d; bn = i; ba = a; }
        }
      if (bn < 0) break;
      const d = Math.sqrt(bd) || 1;
      dirX[bn] = (ax[ba] - b.x(bn)) / d; dirY[bn] = (ay[ba] - b.y(bn)) / d; votes[bn] = 1;
      best[ba] = bn;
    }

    for (let i = 0; i < n0 && b.count < o.maxNodes; i++) {
      if (votes[i] === 0) continue;
      if (o.spaced && kidsN[i] > 0) {
        // dos nodos de aire hacia cada lado: entrenudos, como los de una rama de verdad
        const p = b.parentOf(i), c = first[i];
        const gp = p >= 0 ? b.parentOf(p) : -1, gc = c >= 0 ? first[c] : -1;
        if (lat[i] || (p >= 0 && lat[p]) || (c >= 0 && lat[c]) || (gp >= 0 && lat[gp]) || (gc >= 0 && lat[gc])) continue;
      }
      const m = Math.hypot(dirX[i], dirY[i]);
      // atractores parejos a ambos lados se anulan: la rama no sabe adónde ir
      if (m < 0.15 * votes[i] && votes[i] > 1) { blocked[i] = 1; continue; }
      let dx = dirX[i] / (m || 1) + o.tropism * o.ux + (o.rng() - 0.5) * o.jitter;
      let dy = dirY[i] / (m || 1) + o.tropism * o.uy + (o.rng() - 0.5) * o.jitter;
      const L = Math.hypot(dx, dy) || 1;
      dx /= L; dy /= L;
      const x0 = b.x(i), y0 = b.y(i);
      let x1 = x0 + dx * o.step, y1 = y0 + dy * o.step;
      if (!free(x0, y0, x1, y1)) {
        // El camino directo topa con un div: la rama se desvía un poco, a un lado o al
        // otro, o se detiene. Antes seguía la pared, y el árbol terminaba abrazando las
        // tarjetas en ángulo recto; un árbol no hace eso, se aleja de la sombra antes.
        const side = o.rng() < 0.5 ? 1 : -1;
        x1 = NaN;
        for (const a of DEFLECT) {
          const c = Math.cos(a * side), sn = Math.sin(a * side);
          const ex = dx * c - dy * sn, ey = dx * sn + dy * c;
          const tx = x0 + ex * o.step, ty = y0 + ey * o.step;
          if (free(x0, y0, tx, ty)) { x1 = tx; y1 = ty; break; }
        }
        if (Number.isNaN(x1)) { blocked[i] = 1; stuck[i] = 1; continue; }
      }
      const k = b.node(x1, y1, i, o.birth0 + iter);
      if (++kidsN[i] === 1) first[i] = k; else lat[i] = 1;
      nodes.add(k, x1, y1);
    }

    // un atractor cuya rama más cercana no puede avanzar hacia él se descarta a la
    // tercera vez: es luz detrás de una tarjeta, y nunca se va a alcanzar
    for (let a = 0; a < A; a++) {
      const bi = best[a];
      if (bi >= 0 && alive[a] && blocked[bi] && ++strikes[a] > 2) { alive[a] = 0; live--; attr.remove(a, ax[a], ay[a]); }
    }
    for (let k = n0; k < b.count; k++) killNear(b.x(k), b.y(k));
    if (b.count === n0) { if (++stale > 12) break; } else stale = 0;
  }
  return iter;
}

/**
 * Suaviza el zigzag que deja la colonización: cada nodo de paso (un solo hijo) se acerca
 * al promedio de sus vecinos. No toca ramificaciones ni puntas, y deshace el movimiento
 * si lo mete en un div.
 */
export function smooth(b: SkeletonBuilder, from: number, passes: number, solids: readonly Box[], margin: number) {
  const n = b.count;
  const kids = new Int32Array(n), only = new Int32Array(n).fill(-1);
  for (let i = 1; i < n; i++) {
    const p = b.parentOf(i);
    if (p < 0) continue;
    kids[p]++;
    only[p] = i;
  }
  for (let pass = 0; pass < passes; pass++)
    for (let i = from; i < n; i++) {
      const p = b.parentOf(i);
      if (p < 0 || kids[i] !== 1) continue;
      const c = only[i];
      const x = 0.5 * b.x(i) + 0.25 * (b.x(p) + b.x(c));
      const y = 0.5 * b.y(i) + 0.25 * (b.y(p) + b.y(c));
      if (!insideAny(x, y, solids, margin)) b.move(i, x, y);
    }
}

/** Siembra atractores uniformes dentro de una elipse orientada, fuera de los divs. */
export function sowEllipse(
  r: Rng, cx: number, cy: number, ux: number, uy: number, ra: number, rb: number, count: number,
  solids: readonly Box[], margin: number, bounds: Box,
  keep?: (x: number, y: number) => boolean, keepUV?: (u: number, v: number) => boolean,
): [number[], number[]] {
  const ax: number[] = [], ay: number[] = [];
  const px = -uy, py = ux; // perpendicular
  let tries = 0;
  while (ax.length < count && tries < count * 40) {
    tries++;
    const u = (r() * 2 - 1), v = (r() * 2 - 1);
    if (u * u + v * v > 1) continue;
    if (keepUV && !keepUV(u, v)) continue;
    const x = cx + ux * u * rb + px * v * ra;
    const y = cy + uy * u * rb + py * v * ra;
    if (x < bounds.x || x > bounds.x + bounds.w || y < bounds.y || y > bounds.y + bounds.h) continue;
    if (insideAny(x, y, solids, margin)) continue;
    if (keep && !keep(x, y)) continue;
    ax.push(x); ay.push(y);
  }
  return [ax, ay];
}
