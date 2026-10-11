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
  /**
   * En 3D una caja es un prisma: su rectángulo en (x, y) y, en z, desde su cara de atrás hasta
   * quien mira. `back` es esa cara, en px desde la pared. Sin valor (o 0), va pegada a la
   * pared y nada pasa por detrás; una tarjeta que flota (`data-depth`) deja ese hueco.
   */
  back?: number;
  /**
   * La cara de adelante, en px desde la pared. Sin valor, el prisma llega hasta quien mira: el
   * contenido de la página no se tapa. Un macetero no es contenido sino un cuerpo con fondo (su
   * diámetro): delante y detrás de él puede colgar una hoja.
   */
  front?: number;
}

export interface Circle {
  x: number;
  y: number;
  r: number;
}

/** Margen para que el redondeo a float32 no devuelva el punto adentro. */
export const EPS = 1e-3;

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

/* ─── en 3D: prismas hacia quien mira ───────────────────────────────────────────
 *
 * z crece hacia quien mira y la pared es z = 0. Un sólido ocupa su rectángulo en (x, y) y,
 * en z, desde su cara de atrás (`back`) hasta el infinito: nada puede quedar delante del
 * contenido. Con `back` 0 el prisma empieza en la pared y, como nada vive detrás de ella,
 * todo se reduce a lo de 2D: estas funciones dan lo mismo que las de arriba. Solo una
 * tarjeta que flota agrega algo: un hueco detrás, y una salida más, hacia atrás.
 */

/** Cuánto se metió (x, y, z) en el prisma inflado por `rad`. Cero = afuera. */
export function penetration3(x: number, y: number, z: number, b: Box, rad: number): number {
  let d = penetration(x, y, b, rad);
  if (d <= 0) return 0;
  const back = b.back ?? 0;
  if (back > 0) {
    const dz = z - (back - rad);
    if (dz <= 0) return 0;
    d = Math.min(d, dz);
  }
  if (b.front !== undefined) {
    const dz = b.front + rad - z;
    if (dz <= 0) return 0;
    d = Math.min(d, dz);
  }
  return d;
}

export function insideAny3(x: number, y: number, z: number, boxes: readonly Box[], margin: number): boolean {
  for (let k = 0; k < boxes.length; k++) {
    const b = boxes[k], back = b.back ?? 0;
    if (back > 0 && z <= back - margin) continue;
    if (b.front !== undefined && z >= b.front + margin) continue;
    if (x > b.x - margin && x < b.x + b.w + margin && y > b.y - margin && y < b.y + b.h + margin) return true;
  }
  return false;
}

/** ¿El segmento cruza el prisma inflado? Liang–Barsky con tres franjas (la de z, abierta hacia quien mira si no tiene cara de adelante). */
export function segmentHitsBox3(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, b: Box, m: number): boolean {
  const back = b.back ?? 0, front = b.front;
  if (back <= 0 && front === undefined) return segmentHitsBox(x0, y0, x1, y1, b, m);
  let t0 = 0, t1 = 1;
  const clip = (p: number, q: number) => {
    if (p === 0) return q >= 0;
    const t = q / p;
    if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
    else { if (t < t0) return false; if (t < t1) t1 = t; }
    return true;
  };
  const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
  return clip(-dx, x0 - (b.x - m)) && clip(dx, b.x + b.w + m - x0) &&
    clip(-dy, y0 - (b.y - m)) && clip(dy, b.y + b.h + m - y0) &&
    (back <= 0 || clip(-dz, z0 - (back - m))) && (front === undefined || clip(dz, front + m - z0));
}

/** Como `segmentHitsAny`, en 3D: lo que arranca pegado a un prisma puede alejarse, no adentrarse. */
export function segmentHitsAny3(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, boxes: readonly Box[], m: number): boolean {
  for (let k = 0; k < boxes.length; k++) {
    const b = boxes[k];
    const p0 = penetration3(x0, y0, z0, b, m);
    if (p0 > 0) { if (penetration3(x1, y1, z1, b, m) > p0) return true; continue; }
    if (segmentHitsBox3(x0, y0, z0, x1, y1, z1, b, m)) return true;
  }
  return false;
}

/** Resultado de `exit3`: como `Exit`, con z y axis 2 = salió por z (sign −1 hacia atrás, al hueco de una tarjeta; +1 por delante de un macetero). */
export interface Exit3 extends Exit {
  z: number;
}

const OUT3: Exit3 = { k: -1, x: 0, y: 0, z: 0, axis: -1, sign: 0 };

/**
 * A dónde debe ir (x, y, z) con radio `rad` para quedar fuera de todos los prismas, por el
 * camino más corto: por un costado, por arriba, por abajo o, en una tarjeta que flota, hacia
 * atrás (sin pasar de la pared, `zMin`). Acorralado, la salida más corta del más profundo.
 */
export function exit3(x: number, y: number, z: number, boxes: readonly Box[], rad: number, zMin = 0): Exit3 {
  OUT3.k = -1; OUT3.axis = -1; OUT3.sign = 0; OUT3.x = x; OUT3.y = y; OUT3.z = z;
  let first = -1, deepest = -1, deepestD = 0;
  for (let k = 0; k < boxes.length; k++) {
    const d = penetration3(x, y, z, boxes[k], rad);
    if (d > 0) {
      if (first < 0) first = k;
      if (d > deepestD) { deepestD = d; deepest = k; }
    }
  }
  if (first < 0) return OUT3;
  let best = Infinity;
  const tryExit = (cx: number, cy: number, cz: number, d: number, axis: number, sign: number, k: number) => {
    if (d >= best) return;
    for (let j = 0; j < boxes.length; j++) if (penetration3(cx, cy, cz, boxes[j], rad) > 0) return;
    best = d; OUT3.x = cx; OUT3.y = cy; OUT3.z = cz; OUT3.axis = axis; OUT3.sign = sign; OUT3.k = k;
  };
  const candidates = (k: number, f: (cx: number, cy: number, cz: number, d: number, axis: number, sign: number, k: number) => void) => {
    const b = boxes[k];
    const L = b.x - rad - EPS, T = b.y - rad - EPS, R = b.x + b.w + rad + EPS, B = b.y + b.h + rad + EPS;
    f(L, y, z, x - L, 0, -1, k);
    f(R, y, z, R - x, 0, 1, k);
    f(x, T, z, y - T, 1, -1, k);
    f(x, B, z, B - y, 1, 1, k);
    const back = b.back ?? 0;
    const Z = back - rad - EPS;
    if (back > 0 && Z >= zMin) f(x, y, Z, z - Z, 2, -1, k);
    if (b.front !== undefined) { const F = b.front + rad + EPS; f(x, y, F, F - z, 2, 1, k); }
  };
  for (let k = first; k < boxes.length; k++) {
    if (penetration3(x, y, z, boxes[k], rad) <= 0) continue;
    candidates(k, tryExit);
  }
  if (OUT3.k >= 0) return OUT3;
  // acorralado: la salida más corta de la caja más profunda, aunque caiga en otra
  let m = Infinity;
  candidates(deepest, (cx, cy, cz, d, _axis, sign, k) => {
    if (d < m) { m = d; OUT3.x = cx; OUT3.y = cy; OUT3.z = cz; OUT3.sign = sign; OUT3.k = k; }
  });
  OUT3.axis = -1;
  return OUT3;
}

/** Como `PUSHED`, con z. */
export const PUSHED3 = { x: 0, y: 0, z: 0, k: -1, axis: -1, sign: 0 };

/**
 * Saca el punto de la pared (z ≥ `zMin`), de los círculos (el puntero, sin z: cilindros) y
 * de los prismas, que tienen la última palabra. Devuelve true si lo movió; la posición nueva
 * queda en `PUSHED3`.
 */
export function pushOut3(x: number, y: number, z: number, rad: number, boxes: readonly Box[], circles: readonly Circle[], zMin = 0): boolean {
  let moved = false;
  PUSHED3.k = -1; PUSHED3.axis = -1; PUSHED3.sign = 0;
  if (z < zMin) { z = zMin; moved = true; }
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
    const e = exit3(x, y, z, boxes, rad, zMin);
    if (e.k >= 0) {
      x = e.x; y = e.y; z = e.z; moved = true;
      PUSHED3.k = e.k; PUSHED3.axis = e.axis; PUSHED3.sign = e.sign;
    }
  }
  PUSHED3.x = x; PUSHED3.y = y; PUSHED3.z = z;
  return moved;
}
