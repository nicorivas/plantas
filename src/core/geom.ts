/* Geometría y colisión contra rectángulos del DOM.
 *
 * Todo ocurre en píxeles CSS de página, las mismas unidades que getBoundingClientRect
 * más el scroll. No se rasteriza nada, así que el calce con un div es exacto por
 * construcción y no por ajuste.
 *
 * La resolución de colisión viene de nico/proyectos/shaders/prototipos/colision.js,
 * donde se midió penetración cero en 79.331 choques. Su lección se conserva acá: resolver
 * caja por caja no converge cuando dos cajas se tocan (dos letras contiguas, dos
 * tarjetas pegadas), porque al inflarlas por el radio se solapan y el punto oscila entre
 * las dos. Hay que elegir la salida más corta que lo deje fuera de TODAS a la vez.
 */

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Circle {
  x: number;
  y: number;
  r: number;
}

/** Margen para que el redondeo a float32 no devuelva el punto adentro. */
const EPS = 1e-3;

/** Cuánto se metió un punto dentro de la caja inflada por `rad`. Cero = afuera. */
export function penetration(x: number, y: number, b: Box, rad: number): number {
  const L = b.x - rad, T = b.y - rad, R = b.x + b.w + rad, B = b.y + b.h + rad;
  if (x <= L || x >= R || y <= T || y >= B) return 0;
  return Math.min(x - L, R - x, y - T, B - y);
}

export function insideAny(x: number, y: number, boxes: readonly Box[], margin: number): boolean {
  for (let k = 0; k < boxes.length; k++) {
    const b = boxes[k];
    if (x > b.x - margin && x < b.x + b.w + margin && y > b.y - margin && y < b.y + b.h + margin) return true;
  }
  return false;
}

/** ¿El segmento cruza la caja inflada? Liang–Barsky. */
export function segmentHitsBox(x0: number, y0: number, x1: number, y1: number, b: Box, m: number): boolean {
  const dx = x1 - x0, dy = y1 - y0;
  let t0 = 0, t1 = 1;
  const p = [-dx, dx, -dy, dy];
  const q = [x0 - (b.x - m), b.x + b.w + m - x0, y0 - (b.y - m), b.y + b.h + m - y0];
  for (let i = 0; i < 4; i++) {
    if (p[i] === 0) {
      if (q[i] < 0) return false;
    } else {
      const t = q[i] / p[i];
      if (p[i] < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
      else { if (t < t0) return false; if (t < t1) t1 = t; }
    }
  }
  return true;
}

/**
 * ¿El segmento entra en alguna caja? Un segmento que ARRANCA pegado a una caja (la raíz
 * de una planta nace sobre el borde de su div) puede alejarse de ella, pero no
 * adentrarse: se le pregunta si termina más hundido de lo que empezó.
 */
export function segmentHitsAny(x0: number, y0: number, x1: number, y1: number, boxes: readonly Box[], m: number): boolean {
  for (let k = 0; k < boxes.length; k++) {
    const b = boxes[k];
    const p0 = penetration(x0, y0, b, m);
    if (p0 > 0) { if (penetration(x1, y1, b, m) > p0) return true; continue; }
    if (segmentHitsBox(x0, y0, x1, y1, b, m)) return true;
  }
  return false;
}

export function boxesOverlap(a: Box, b: Box, m = 0): boolean {
  return a.x - m < b.x + b.w && a.x + a.w + m > b.x && a.y - m < b.y + b.h && a.y + a.h + m > b.y;
}

/** Resultado de `exit`. Se reutiliza un solo objeto: se llama miles de veces por cuadro. */
export interface Exit {
  /** Índice de la caja que se violó, o -1 si el punto ya estaba afuera. */
  k: number;
  x: number;
  y: number;
  /** 0 = salió por un costado, 1 = por arriba o por abajo, -1 = acorralado. */
  axis: number;
  /** -1 = hacia la izquierda o hacia arriba, 1 = hacia la derecha o hacia abajo. */
  sign: number;
}

const OUT: Exit = { k: -1, x: 0, y: 0, axis: -1, sign: 0 };

/**
 * A dónde debe ir el punto (x, y) con radio `rad` para quedar fuera de todas las cajas
 * por el camino más corto. No modifica nada. Si está acorralado (ninguna de las salidas
 * candidatas queda libre) devuelve la salida más corta de la caja más profunda, con
 * axis = -1, para que quien llama decida.
 */
export function exit(x: number, y: number, boxes: readonly Box[], rad: number): Exit {
  OUT.k = -1; OUT.axis = -1; OUT.sign = 0; OUT.x = x; OUT.y = y;
  let first = -1, deepest = -1, deepestD = 0;
  for (let k = 0; k < boxes.length; k++) {
    const d = penetration(x, y, boxes[k], rad);
    if (d > 0) {
      if (first < 0) first = k;
      if (d > deepestD) { deepestD = d; deepest = k; }
    }
  }
  if (first < 0) return OUT;

  let best = Infinity;
  for (let k = first; k < boxes.length; k++) {
    const b = boxes[k];
    if (penetration(x, y, b, rad) <= 0) continue;
    const L = b.x - rad - EPS, T = b.y - rad - EPS;
    const R = b.x + b.w + rad + EPS, B = b.y + b.h + rad + EPS;
    tryExit(L, y, x - L, 0, -1, k);
    tryExit(R, y, R - x, 0, 1, k);
    tryExit(x, T, y - T, 1, -1, k);
    tryExit(x, B, B - y, 1, 1, k);
  }
  if (OUT.k >= 0) return OUT;

  // acorralado: la salida más corta de la caja más profunda, aunque caiga en otra
  const b = boxes[deepest];
  const L = b.x - rad - EPS, T = b.y - rad - EPS, R = b.x + b.w + rad + EPS, B = b.y + b.h + rad + EPS;
  const c = [[L, y, x - L, 0, -1], [R, y, R - x, 0, 1], [x, T, y - T, 1, -1], [x, B, B - y, 1, 1]];
  let m = c[0];
  for (const q of c) if (q[2] < m[2]) m = q;
  OUT.k = deepest; OUT.x = m[0]; OUT.y = m[1]; OUT.axis = -1; OUT.sign = m[4];
  return OUT;

  function tryExit(cx: number, cy: number, d: number, axis: number, sign: number, k: number) {
    if (d >= best) return;
    for (let j = 0; j < boxes.length; j++) if (penetration(cx, cy, boxes[j], rad) > 0) return;
    best = d; OUT.x = cx; OUT.y = cy; OUT.axis = axis; OUT.sign = sign; OUT.k = k;
  }
}

/**
 * Saca el punto de las cajas y de los círculos (el puntero). Las cajas tienen la última
 * palabra: si el círculo lo empuja dentro de un div, se resuelve el div otra vez.
 * Devuelve true si movió el punto; la posición nueva queda en `PUSHED`.
 */
export const PUSHED = { x: 0, y: 0, k: -1, axis: -1, sign: 0 };

export function pushOut(x: number, y: number, rad: number, boxes: readonly Box[], circles: readonly Circle[]): boolean {
  let moved = false;
  PUSHED.k = -1; PUSHED.axis = -1; PUSHED.sign = 0;
  for (let c = 0; c < circles.length; c++) {
    const C = circles[c];
    const dx = x - C.x, dy = y - C.y, rr = C.r + rad;
    const d2 = dx * dx + dy * dy;
    if (d2 < rr * rr) {
      const d = Math.sqrt(d2) || 1e-6;
      x = C.x + (dx / d) * (rr + EPS);
      y = C.y + (dy / d) * (rr + EPS);
      moved = true;
    }
  }
  if (boxes.length) {
    const e = exit(x, y, boxes, rad);
    if (e.k >= 0) {
      x = e.x; y = e.y; moved = true;
      PUSHED.k = e.k; PUSHED.axis = e.axis; PUSHED.sign = e.sign;
    }
  }
  PUSHED.x = x; PUSHED.y = y;
  return moved;
}

/** Ángulo en (-π, π]. */
export function wrapAngle(a: number): number {
  a = (a + Math.PI) % (2 * Math.PI);
  if (a < 0) a += 2 * Math.PI;
  return a - Math.PI;
}

export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
