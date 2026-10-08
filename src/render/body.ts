/* Cuerpos de cactus. Un cactus no es una rama con hojas: es un volumen con costillas,
 * areolas y espinas. Se ve de perfil, así que el cuerpo es una silueta más bandas.
 *
 * Cada parte (un tallo, un brazo, una paleta, un segmento de Schlumbergera) se pinta UNA
 * vez en una imagen, en su forma de reposo, con todo su detalle: costillas en tonos planos
 * por la normal contra una luz de arriba a la izquierda, surcos, areolas desfasadas medio
 * paso entre costillas vecinas, espinas (largas en el borde, de punta al frente), lana,
 * pelo, flores y frutos. En cada cuadro esa imagen solo se estampa girada con la cuerda de
 * la parte: un cactus casi no se dobla, y lo poco que se dobla lo hace en las uniones.
 *
 * La geometría sale de referencias/cactus-y-suculentas.md (§1: costilla k en θ_k = 2πk/N + φ0,
 * cresta en R·sin θ, valle a R·(1 − d); §6: perfiles de Infinigen).
 */

import { mix, shift, toHsl } from "../core/color";
import { rng, type Rng } from "../core/rng";
import type { PlantView } from "../plant";
import type { Skeleton } from "../skeleton";

/** Qué es una parte: un cuerpo con costillas (o liso), una paleta plana, o un eslabón. */
export type PartKind = "ribbed" | "pad" | "link";

export interface BodyPart {
  kind: PartKind;
  /** Nodos del eje, de la base a la punta. El primero puede ser de la parte madre. */
  nodes: number[];
  /** Costillas alrededor (0: cuerpo liso, como una Mammillaria). */
  ribs: number;
  /** Hondura de la costilla, relativa al radio (0,1 en un Cereus, 0,5 en la E. trigona alada). */
  depth: number;
  /** Ángulo de la primera costilla. */
  phase: number;
  /** Giro de las costillas por px de alto: la torsión de Infinigen. */
  twist: number;
  /** Orden de dibujo: lo de atrás primero. */
  z: number;
  /** Paleta o eslabón: cuánto gira hacia el costado (0 de frente, ±π/2 de canto). */
  facing: number;
  /** Ancho máximo de una paleta o eslabón, en px (el largo es la cuerda de sus nodos). */
  width: number;
  /** Cuánto más oscura: un brazo que va por detrás. */
  shade: number;
  /** Edad de 0 a 1: una paleta vieja se pone leñosa, una joven trae hojitas. */
  age: number;
  /** La punta es una corona: areolas juntas, lana y espinas nuevas. */
  crown: boolean;
  flowers: number;
  fruits: number;
  /** Índice de color de la flor, para que cada planta tenga la suya. */
  bloom: number;
  seed: number;
}

/** Lo que una especie de cuerpo le agrega a su esqueleto. */
export interface BodyData {
  /** Medio ancho visible del cuerpo en cada nodo, en px. */
  w: Float32Array;
  /** Radio de choque de cada nodo: el cuerpo, no el eje. */
  clear: Float32Array;
  parts: BodyPart[];
}

/** Cómo se ven las areolas, las espinas y lo propio de cada especie. */
export interface BodyStyle {
  /** Separación entre areolas a lo largo de una costilla, en px. */
  areole: number;
  /** Radio de la lana de la areola, en px. */
  wool: number;
  /** Espinas radiales por areola y su largo en px. */
  radial: number;
  radialLength: number;
  /** Espinas centrales y su largo. */
  central: number;
  centralLength: number;
  /** Grosor del trazo de las espinas. */
  spineWidth: number;
  /** Pelo largo y blando (el viejito), en fracción del radio; 0 sin pelo. */
  hair: number;
  /** Areolas en espiral de ángulo áureo sobre tubérculos (Mammillaria), en vez de en costillas. */
  tubercles: boolean;
  /** Gloquidios: el mechón amarillo de la Opuntia. */
  glochids: boolean;
  /** Dibujos claros en V a lo largo (E. trigona). */
  chevrons: boolean;
  /** Largo de los tramos estrangulados (E. trigona), en px; 0 sin tramos. */
  segment: number;
  /** Hojitas en gota en los tramos de arriba (E. trigona), en px. */
  leaves: number;
  /** Dientes del borde de un eslabón (Schlumbergera). */
  teeth: number;
  /** El surco entre costillas, más oscuro. */
  grooves: boolean;
  /** Tamaño de la flor, en fracción del medio ancho de la parte. */
  flower: number;
}

export interface BodyColors {
  body: string;
  /** Espina nueva (arriba, en la corona) y vieja (abajo). */
  spineNew: string;
  spineOld: string;
  wool: string;
  flowers: string[];
  /** Centro de la flor: estambres. */
  pollen: string;
  fruit: string;
  /** Dibujo claro (la V de la trigona) o la cera de la Copiapoa. */
  mark: string;
  glochid: string;
  leaf: string;
  /** Una paleta vieja se vuelve leñosa: hacia este color. */
  wood: string;
}

export interface BodyLook {
  style: BodyStyle;
  colors: BodyColors;
}

export const DEFAULT_BODY_STYLE: BodyStyle = {
  areole: 7, wool: 1, radial: 6, radialLength: 4, central: 1, centralLength: 6, spineWidth: 0.6,
  hair: 0, tubercles: false, glochids: false, chevrons: false, segment: 0, leaves: 0, teeth: 0, grooves: true, flower: 0.6,
};

/** La luz: de arriba a la izquierda y un poco de frente (x a la derecha, y hacia abajo, z hacia quien mira). */
const LIGHT = (() => {
  const v = [-0.55, -0.5, 0.67];
  const m = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / m, v[1] / m, v[2] / m];
})();

/** Cinco tonos planos de un color: de la sombra honda a la luz. El lado de la luz, más cálido. */
export function bodyTones(c: string, extra = 0): string[] {
  const dark = toHsl(c).l < 0.5;
  const k = dark ? 1 : 0.85;
  return [
    shift(c, 6, -0.04, -0.15 * k - extra),
    shift(c, 3, -0.02, -0.075 * k - extra),
    shift(c, 0, 0, -extra),
    shift(c, -4, 0.02, 0.065 * k - extra),
    shift(c, -8, 0.03, 0.125 * k - extra),
  ];
}

/** Los cortes entre los cinco tonos, en luz recibida (el producto con LIGHT). */
const CUTS = [0.12, 0.42, 0.66, 0.84];

/** En qué tono cae una cara con esta normal (unitaria, en pantalla). */
function level(nx: number, ny: number, nz: number): number {
  const b = nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2];
  return b < CUTS[0] ? 0 : b < CUTS[1] ? 1 : b < CUTS[2] ? 2 : b < CUTS[3] ? 3 : 4;
}

/**
 * Lo mismo a lo largo de una cara, con histéresis: el tono cambia solo si la luz pasa el corte
 * por un margen. El vaivén del eje (un par de grados) no alcanza, y una costilla derecha queda
 * de un tono en vez de partirse en bloques; una cúpula o un codo sí cambian.
 */
function levelAlong(nx: number, ny: number, nz: number, prev: number): number {
  const q = level(nx, ny, nz);
  if (prev < 0 || q === prev) return q;
  const b = nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2], h = 0.035;
  const lo = prev > 0 ? CUTS[prev - 1] - h : -Infinity, hi = prev < 4 ? CUTS[prev] + h : Infinity;
  return b >= lo && b < hi ? prev : q;
}

/** El eje de una parte, remuestreado cada ~1 px con una curva suave por los nodos. */
interface Axis {
  n: number;
  x: Float32Array; y: Float32Array;
  /** Tangente unitaria (de la base a la punta). */
  tx: Float32Array; ty: Float32Array;
  w: Float32Array;
  /** Pendiente del ancho: dw/ds. Una cúpula tiene el techo iluminado. */
  dw: Float32Array;
  s: Float32Array;
  length: number;
}

function axisOf(px: number[], py: number[], pw: number[], ds = 1): Axis {
  // Catmull-Rom por los nodos: el codo de un brazo es una curva y no un quiebre
  const X: number[] = [], Y: number[] = [], Wd: number[] = [];
  const m = px.length;
  for (let i = 0; i < m - 1; i++) {
    const i0 = Math.max(0, i - 1), i3 = Math.min(m - 1, i + 2);
    const L = Math.hypot(px[i + 1] - px[i], py[i + 1] - py[i]);
    const steps = Math.max(1, Math.ceil(L / (ds * 0.5)));
    for (let k = 0; k < steps; k++) {
      const t = k / steps, t2 = t * t, t3 = t2 * t;
      const cr = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      X.push(cr(px[i0], px[i], px[i + 1], px[i3]));
      Y.push(cr(py[i0], py[i], py[i + 1], py[i3]));
      Wd.push(pw[i] + (pw[i + 1] - pw[i]) * t);
    }
  }
  X.push(px[m - 1]); Y.push(py[m - 1]); Wd.push(pw[m - 1]);
  // remuestreo a paso fijo por largo de arco
  const cum = [0];
  for (let i = 1; i < X.length; i++) cum.push(cum[i - 1] + Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]));
  const total = cum[cum.length - 1];
  const n = Math.max(2, Math.ceil(total / ds) + 1);
  const A: Axis = {
    n, x: new Float32Array(n), y: new Float32Array(n), tx: new Float32Array(n), ty: new Float32Array(n),
    w: new Float32Array(n), dw: new Float32Array(n), s: new Float32Array(n), length: total,
  };
  let k = 0;
  for (let j = 0; j < n; j++) {
    const s = (j / (n - 1)) * total;
    while (k < cum.length - 2 && cum[k + 1] < s) k++;
    const f = cum[k + 1] > cum[k] ? (s - cum[k]) / (cum[k + 1] - cum[k]) : 0;
    A.x[j] = X[k] + (X[k + 1] - X[k]) * f;
    A.y[j] = Y[k] + (Y[k + 1] - Y[k]) * f;
    A.w[j] = Wd[k] + (Wd[k + 1] - Wd[k]) * f;
    A.s[j] = s;
  }
  for (let j = 0; j < n; j++) {
    const a = Math.max(0, j - 1), b = Math.min(n - 1, j + 1);
    const dx = A.x[b] - A.x[a], dy = A.y[b] - A.y[a], d = Math.hypot(dx, dy) || 1;
    A.tx[j] = dx / d; A.ty[j] = dy / d;
    A.dw[j] = (A.w[b] - A.w[a]) / Math.max(1e-3, A.s[b] - A.s[a]);
  }
  return A;
}

function poly(c: CanvasRenderingContext2D, pts: number[], color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(pts[0], pts[1]);
  for (let k = 2; k < pts.length; k += 2) c.lineTo(pts[k], pts[k + 1]);
  c.closePath();
  c.fill();
}

function dot(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}

function ellipse(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, a: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), a, 0, Math.PI * 2);
  c.fill();
}

/** Un pétalo: un óvalo de largo L y ancho W desde (bx, by) hacia (dx, dy). */
function petal(c: CanvasRenderingContext2D, bx: number, by: number, dx: number, dy: number, L: number, W: number, color: string) {
  const nx = -dy, ny = dx;
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(bx, by);
  c.quadraticCurveTo(bx + dx * L * 0.5 + nx * W, by + dy * L * 0.5 + ny * W, bx + dx * L, by + dy * L);
  c.quadraticCurveTo(bx + dx * L * 0.5 - nx * W, by + dy * L * 0.5 - ny * W, bx, by);
  c.fill();
}

/**
 * Una flor de cactus de perfil: un tubo corto y un embudo de tépalos en abanico, los de
 * atrás más oscuros, y los estambres al centro. (ax, ay) es hacia dónde abre.
 */
export function cactusFlower(c: CanvasRenderingContext2D, x: number, y: number, ax: number, ay: number, size: number, color: string, pollen: string, r: Rng) {
  const nx = -ay, ny = ax;
  const tube = size * 0.38, tw = size * 0.13;
  const ex = x + ax * tube, ey = y + ay * tube;
  poly(c, [x + nx * tw * 0.7, y + ny * tw * 0.7, ex + nx * tw * 1.6, ey + ny * tw * 1.6, ex - nx * tw * 1.6, ey - ny * tw * 1.6, x - nx * tw * 0.7, y - ny * tw * 0.7], shift(color, 0, -0.05, -0.1));
  const P = 7 + Math.floor(r() * 4);
  for (const pass of [0, 1]) {
    const fan = pass ? 0.75 : 1.05;
    const col = pass ? color : shift(color, 4, -0.03, -0.09);
    for (let q = 0; q < P; q++) {
      const a = -fan + (2 * fan * q) / (P - 1) + (r() - 0.5) * 0.18;
      const ca = Math.cos(a), sa = Math.sin(a);
      const dx = ax * ca - ay * sa, dy = ax * sa + ay * ca;
      const L = size * (pass ? 0.55 : 0.62) * (0.85 + 0.3 * r());
      petal(c, ex, ey, dx, dy, L, L * 0.3, col);
    }
  }
  for (let q = 0; q < 5; q++) dot(c, ex + ax * size * 0.16 + nx * (q - 2) * size * 0.05, ey + ay * size * 0.16 + ny * (q - 2) * size * 0.05, Math.max(0.5, size * 0.05), pollen);
}

/** Un fruto ovoide con su brillo. */
function fruit(c: CanvasRenderingContext2D, x: number, y: number, ax: number, ay: number, size: number, color: string) {
  const a = Math.atan2(ay, ax);
  ellipse(c, x + ax * size * 0.45, y + ay * size * 0.45, size * 0.55, size * 0.38, a, color);
  ellipse(c, x + ax * size * 0.55 - 0.25 * size, y + ay * size * 0.55 - 0.15 * size, size * 0.14, size * 0.09, a, shift(color, -6, 0, 0.12));
  dot(c, x + ax * size, y + ay * size, Math.max(0.5, size * 0.08), shift(color, 10, -0.1, -0.2));
}

const smooth = (a: number, b: number, v: number) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Espinas agrupadas por color: se trazan al final, de un golpe por color. */
class Strokes {
  private m = new Map<string, number[]>();
  add(color: string, x0: number, y0: number, x1: number, y1: number) {
    let a = this.m.get(color);
    if (!a) this.m.set(color, (a = []));
    a.push(x0, y0, x1, y1);
  }
  flush(c: CanvasRenderingContext2D, width: number) {
    c.lineWidth = width;
    c.lineCap = "round";
    for (const [col, a] of this.m) {
      c.strokeStyle = col;
      c.beginPath();
      for (let k = 0; k < a.length; k += 4) { c.moveTo(a[k], a[k + 1]); c.lineTo(a[k + 2], a[k + 3]); }
      c.stroke();
    }
    this.m.clear();
  }
}

/** Puntos y óvalos agrupados por color: miles de areolas son unas pocas pinceladas. */
class Blobs {
  private m = new Map<string, number[]>();
  add(color: string, x: number, y: number, rx: number, ry = rx, a = 0) {
    let v = this.m.get(color);
    if (!v) this.m.set(color, (v = []));
    v.push(x, y, Math.max(0.1, rx), Math.max(0.1, ry), a);
  }
  flush(c: CanvasRenderingContext2D) {
    for (const [col, v] of this.m) {
      c.fillStyle = col;
      c.beginPath();
      for (let k = 0; k < v.length; k += 5) { c.moveTo(v[k] + v[k + 2] * Math.cos(v[k + 4]), v[k + 1] + v[k + 2] * Math.sin(v[k + 4])); c.ellipse(v[k], v[k + 1], v[k + 2], v[k + 3], v[k + 4], 0, Math.PI * 2); }
      c.fill();
    }
    this.m.clear();
  }
}

/** Una areola sobre el cuerpo: dónde está, en qué ángulo de la costilla y a qué alto. */
interface Areole { x: number; y: number; th: number; j: number; z: number; s: number }

/**
 * Un cuerpo con costillas (o liso), en coordenadas de reposo. Las caras entre cresta y
 * valle se pintan de atrás hacia adelante en cinco tonos planos; la silueta sale sola de
 * las crestas que pasan por el borde, festoneada.
 */
function paintRibbed(c: CanvasRenderingContext2D, A: Axis, part: BodyPart, L: BodyLook, r: Rng): number[] {
  const S = L.style, C = L.colors;
  const tones = bodyTones(C.body, part.shade);
  const N = part.ribs;
  const V = N > 0 ? 2 * N : 28;
  const d = N > 0 ? part.depth : 0;
  const n = A.n;
  // los tramos estrangulados de la E. trigona: el tallo se angosta un poco en cada unión
  const W = new Float32Array(n);
  for (let j = 0; j < n; j++) {
    let w = A.w[j];
    if (S.segment > 0) { const f = (A.s[j] % S.segment) / S.segment; w *= 0.88 + 0.12 * Math.pow(Math.sin(Math.PI * f), 0.6); }
    W[j] = w;
  }
  const lat = new Float32Array(n * V), zz = new Float32Array(n * V);
  for (let j = 0; j < n; j++) {
    for (let v = 0; v < V; v++) {
      const th = part.phase + part.twist * A.s[j] + (v * Math.PI * 2) / V;
      const rr = N > 0 && v % 2 === 1 ? W[j] * (1 - d) : W[j];
      lat[j * V + v] = rr * Math.sin(th);
      zz[j * V + v] = rr * Math.cos(th);
    }
  }
  const NX = (j: number) => -A.ty[j], NY = (j: number) => A.tx[j];
  const sil = solid(c, A, V, lat, zz, tones);

  // el surco entre costillas: una línea fina más oscura, solo donde se ve
  if (N > 0 && S.grooves) {
    c.strokeStyle = tones[0];
    c.lineWidth = Math.min(1.2, 0.5 + d * 2.5);
    c.beginPath();
    for (let v = 1; v < V; v += 2) {
      let on = false;
      for (let j = 0; j < n; j++) {
        const z = zz[j * V + v], w = W[j];
        if (z > w * 0.25 && w > 1.5) {
          const x = A.x[j] + NX(j) * lat[j * V + v], y = A.y[j] + NY(j) * lat[j * V + v];
          if (on) c.lineTo(x, y); else c.moveTo(x, y);
          on = true;
        } else on = false;
      }
    }
    c.stroke();
  }

  // la V clara de la trigona, una por cara y por tramo
  if (S.chevrons && S.segment > 0 && N > 0) {
    // manchas en V, no letras: suaves, desparejas y no en cada tramo
    c.strokeStyle = mix(C.body, C.mark, 0.5);
    c.lineWidth = 0.75;
    c.beginPath();
    for (let s0 = S.segment * 0.5; s0 < A.length - S.segment * 0.3; s0 += S.segment) {
      const j = Math.min(n - 1, Math.round((s0 / A.length) * (n - 1)));
      const jl = Math.max(0, Math.min(n - 1, Math.round(((s0 - S.segment * 0.3) / A.length) * (n - 1))));
      for (let v = 0; v < V; v++) {
        const b = (v + 1) % V;
        const za = zz[j * V + v] + zz[j * V + b];
        if (za < W[j] * 0.4) continue;
        const la = lat[jl * V + v], lb = lat[jl * V + b], lm = (lat[j * V + v] + lat[j * V + b]) / 2;
        if (Math.abs(lb - la) < 2.5 || r() < 0.35) continue;
        const inset = 0.2 + r() * 0.15;
        c.moveTo(A.x[jl] + NX(jl) * (la + (lb - la) * inset), A.y[jl] + NY(jl) * (la + (lb - la) * inset));
        c.lineTo(A.x[j] + NX(j) * lm, A.y[j] + NY(j) * lm);
        c.lineTo(A.x[jl] + NX(jl) * (lb - (lb - la) * inset), A.y[jl] + NY(jl) * (lb - (lb - la) * inset));
      }
    }
    c.stroke();
  }

  // las areolas: sobre las crestas, desfasadas medio paso; o en espiral áurea sobre tubérculos
  const areoles: Areole[] = [];
  const sampleAt = (s: number) => Math.max(0, Math.min(n - 1, Math.round((s / A.length) * (n - 1))));
  const top = A.length;
  if (S.tubercles || N === 0) {
    let s = top - S.areole * 0.4, k = 0;
    while (s > S.areole * 0.3 && k < 4000) {
      const j = sampleAt(s), w = W[j];
      const th = part.phase + k * 2.39996;
      areoles.push({ x: A.x[j] + NX(j) * w * Math.sin(th), y: A.y[j] + NY(j) * w * Math.sin(th), th, j, z: w * Math.cos(th), s });
      s -= (S.areole * S.areole) / (2 * Math.PI * Math.max(w, S.areole * 0.6));
      k++;
    }
  } else {
    for (let k = 0; k < N; k++) {
      let s = S.areole * (0.5 + 0.5 * (k % 2)) + r() * S.areole * 0.3;
      while (s < top - 0.5) {
        const j = sampleAt(s), w = W[j];
        const th = part.phase + part.twist * s + (k * Math.PI * 2) / N;
        if (w > 0.8) areoles.push({ x: A.x[j] + NX(j) * w * Math.sin(th), y: A.y[j] + NY(j) * w * Math.sin(th), th, j, z: w * Math.cos(th), s });
        // en la corona las areolas se juntan
        s += S.areole * (part.crown && s > top - W[0] * 1.2 ? 0.65 : 1) * (0.9 + 0.2 * r());
      }
    }
  }
  areoles.sort((a, b) => a.z - b.z);
  paintAreoles(c, A, W, areoles, part, L, r, tones);
  return sil;
}


/**
 * Un sólido de perfil a partir de su corte en cada muestra del eje (lat: hacia el costado,
 * z: hacia quien mira): la silueta en el tono de la sombra y encima las caras, por tramos
 * de igual tono, de atrás hacia adelante. Devuelve la silueta (para el estilo a tinta).
 */
function solid(c: CanvasRenderingContext2D, A: Axis, V: number, lat: Float32Array, zz: Float32Array, tones: string[]): number[] {
  const n = A.n;
  const NX = (j: number) => -A.ty[j], NY = (j: number) => A.tx[j];
  const at = (j: number, l: number, out: number[]) => out.push(A.x[j] + NX(j) * l, A.y[j] + NY(j) * l);

  // la silueta, en el tono de la sombra: lo que las caras no cubran queda oscuro
  const sil: number[] = [], back: number[] = [];
  for (let j = 0; j < n; j++) {
    let lo = Infinity, hi = -Infinity;
    for (let v = 0; v < V; v++) { const l = lat[j * V + v]; if (l < lo) lo = l; if (l > hi) hi = l; }
    at(j, lo, sil);
    at(j, hi, back);
  }
  for (let k = back.length - 2; k >= 0; k -= 2) sil.push(back[k], back[k + 1]);
  poly(c, sil, tones[1]);

  // las caras, por tramos de igual tono, de atrás hacia adelante
  const faces: { z: number; tone: number; pts: number[] }[] = [];
  for (let v = 0; v < V; v++) {
    const b = (v + 1) % V;
    let start = -1, q = -1, zs = 0;
    const close = (j1: number) => {
      if (q < 0 || start < 0) return;
      const pts: number[] = [];
      for (let j = start; j <= j1; j++) at(j, lat[j * V + v], pts);
      for (let j = j1; j >= start; j--) at(j, lat[j * V + b], pts);
      faces.push({ z: zs / Math.max(1, j1 - start + 1), tone: q, pts });
    };
    for (let j = 0; j < n; j++) {
      const el = lat[j * V + b] - lat[j * V + v], ez = zz[j * V + b] - zz[j * V + v];
      const m = Math.hypot(el, ez) || 1;
      const nl = -ez / m, nz = el / m;
      // la pendiente del ancho inclina la normal: el techo de una cúpula mira al cielo
      const sl = -A.dw[j], k = 1 / Math.sqrt(1 + sl * sl);
      const nxs = k * nl * NX(j) + k * sl * A.tx[j], nys = k * nl * NY(j) + k * sl * A.ty[j], nzs = k * nz;
      const qq = nz > 0 ? levelAlong(nxs, nys, nzs, q) : -1;
      if (qq !== q) { close(j); start = j; q = qq; zs = 0; }
      zs += (zz[j * V + v] + zz[j * V + b]) / 2;
    }
    close(n - 1);
  }
  // de atrás hacia adelante, en seis capas de profundidad; dentro de cada capa, un relleno
  // por tono (uno por cara eran miles de rellenos por cactus)
  let zmax = 1e-6;
  for (const f of faces) zmax = Math.max(zmax, Math.abs(f.z));
  const layers = new Map<number, number[][]>();
  for (const f of faces) {
    const key = Math.min(5, Math.floor(((f.z / zmax + 1) / 2) * 6)) * 8 + f.tone;
    let l = layers.get(key);
    if (!l) layers.set(key, (l = []));
    l.push(f.pts);
  }
  for (const key of [...layers.keys()].sort((a, b) => a - b)) {
    c.fillStyle = tones[key % 8];
    c.beginPath();
    for (const pts of layers.get(key)!) {
      // todas en el mismo sentido: dos que giran al revés y se solapan se anulan y dejan un hueco
      let area = 0;
      for (let k = 0; k < pts.length; k += 2) { const j = (k + 2) % pts.length; area += pts[k] * pts[j + 1] - pts[j] * pts[k + 1]; }
      const n = pts.length / 2;
      for (let q = 0; q < n; q++) {
        const k = 2 * (area >= 0 ? q : n - 1 - q);
        if (q) c.lineTo(pts[k], pts[k + 1]); else c.moveTo(pts[k], pts[k + 1]);
      }
      c.closePath();
    }
    c.fill();
  }
  return sil;
}

/** Areolas, espinas, lana, pelo, hojitas, la corona, flores y frutos de un cuerpo. */
function paintAreoles(c: CanvasRenderingContext2D, A: Axis, W: Float32Array, list: Areole[], part: BodyPart, L: BodyLook, r: Rng, tones: string[]) {
  const S = L.style, C = L.colors;
  const n = A.n, top = A.length;
  const NX = (j: number) => -A.ty[j], NY = (j: number) => A.tx[j];
  let wmax = 0;
  for (let j = 0; j < n; j++) wmax = Math.max(wmax, W[j]);
  const spines = new Strokes(), hair = new Strokes(), blobs = new Blobs();

  // los tubérculos de una Mammillaria: un cono corto, con su luz y su sombra
  if (S.tubercles) {
    const rt = S.areole * 0.42;
    for (const a of list) {
      if (a.z < -0.05 * W[a.j]) continue;
      const sn = Math.sin(a.th), cs = Math.abs(Math.cos(a.th));
      const ang = Math.atan2(A.ty[a.j], A.tx[a.j]);
      const cx = a.x + NX(a.j) * rt * 0.4 * sn, cy = a.y + NY(a.j) * rt * 0.4 * sn;
      blobs.add(tones[0], cx + 0.3 * rt, cy + 0.3 * rt, rt, rt * (0.35 + 0.65 * cs), ang);
      blobs.add(tones[2], cx, cy, rt * 0.9, rt * (0.3 + 0.6 * cs), ang);
      blobs.add(tones[4], cx - 0.28 * rt, cy - 0.28 * rt, rt * 0.5, rt * (0.2 + 0.35 * cs), ang);
    }
    blobs.flush(c);
  }

  for (const a of list) {
    const j = a.j, w = W[j];
    const sn = Math.sin(a.th), cs = Math.cos(a.th);
    // lo de atrás no se ve, salvo lo que asoma por la silueta
    if (a.z < -0.15 * w && Math.abs(sn) < 0.85) continue;
    const t = a.s / top;
    const fresh = part.crown ? smooth(0.6, 0.95, t) : 0.2;
    const col = mix(C.spineOld, C.spineNew, Math.round(Math.min(1, fresh + (r() - 0.5) * 0.3) * 4) / 4);
    const Tx = A.tx[j], Ty = A.ty[j], Nx = NX(j), Ny = NY(j);
    // una dirección en 3D (a lo largo, alrededor, hacia afuera) proyectada a la pantalla
    const go = (along: number, around: number, out: number, len: number) => {
      const l = around * cs + out * sn;
      spines.add(col, a.x, a.y, a.x + (along * Tx + l * Nx) * len, a.y + (along * Ty + l * Ny) * len);
    };
    for (let q = 0; q < S.radial; q++) {
      const al = (q * Math.PI * 2) / S.radial + r() * 0.5;
      go(Math.cos(al), Math.sin(al), 0.35, S.radialLength * (0.75 + 0.5 * r()));
    }
    for (let q = 0; q < S.central; q++) go(0.35 + (r() - 0.5) * 0.4, (r() - 0.5) * 0.5, 0.9, S.centralLength * (0.8 + 0.4 * r()));
    // el pelo del viejito: largo y blando, cae hacia abajo y hacia los lados; la base lo pierde
    if (S.hair > 0 && t > 0.14) {
      for (let q = 0; q < 3; q++) {
        const lx = 0.6 * sn + (r() - 0.5) * 0.7;
        let dx = -0.75 * Tx + lx * Nx, dy = -0.75 * Ty + lx * Ny;
        const m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m;
        const len = S.hair * wmax * (0.5 + 0.7 * r()) * Math.min(1, (t - 0.1) * 4);
        const mx = a.x + dx * len * 0.5, my = a.y + dy * len * 0.5;
        hair.add(C.wool, a.x, a.y, mx, my);
        hair.add(C.wool, mx, my, mx + (dx * 0.4) * len * 0.5, my + (dy * 0.4 + 0.6) * len * 0.5);
      }
    }
  }
  spines.flush(c, S.spineWidth);
  hair.flush(c, 0.6);
  // la lana encima de la base de las espinas; más en la corona
  for (const a of list) {
    const w = W[a.j];
    if (a.z < -0.1 * w) continue;
    const t = a.s / top;
    const k = part.crown ? 1 + 0.8 * smooth(0.75, 1, t) : 1;
    blobs.add(C.wool, a.x, a.y, S.wool * k * (0.85 + 0.3 * r()));
  }
  blobs.flush(c);

  // las hojitas en gota de la trigona: en el borde, solo en los tramos de arriba
  if (S.leaves > 0) {
    const from = top - (S.segment || 30) * 2.5;
    for (const a of list) {
      const sn = Math.sin(a.th);
      if (a.s < from || Math.abs(sn) < 0.55 || r() < 0.35) continue;
      const j = a.j, side = Math.sign(sn);
      let dx = 0.65 * side * NX(j) + 0.75 * A.tx[j], dy = 0.65 * side * NY(j) + 0.75 * A.ty[j];
      const m = Math.hypot(dx, dy) || 1; dx /= m; dy /= m;
      const len = S.leaves * (0.55 + 0.45 * (a.s - from) / (top - from)) * (0.7 + 0.5 * r());
      petal(c, a.x, a.y, dx, dy, len, len * 0.32, C.leaf);
      petal(c, a.x, a.y, dx, dy, len * 0.9, len * 0.12, shift(C.leaf, -4, 0, 0.08));
    }
  }

  // la corona: un mechón de lana en el ápice
  const jt = n - 1;
  if (part.crown) {
    const rad = Math.min(wmax * 0.45, 7);
    for (let q = 0; q < 10; q++) {
      const u = (r() - 0.5) * 2;
      const x = A.x[jt] - A.tx[jt] * rad * (0.15 + 0.35 * r()) + NX(jt) * u * rad;
      const y = A.y[jt] - A.ty[jt] * rad * (0.15 + 0.35 * r()) + NY(jt) * u * rad;
      blobs.add(q % 3 === 0 ? mix(C.wool, C.spineNew, 0.35) : C.wool, x, y, S.wool * (1.3 + 0.8 * r()));
    }
    blobs.flush(c);
  }
  // flores y frutos, cerca del ápice: los de los costados primero
  const K = part.flowers + part.fruits;
  if (K > 0) {
    let j0 = jt;
    while (j0 > 0 && W[j0] < wmax * 0.6) j0--;
    const order = Array.from({ length: K }, (_, q) => q).sort((a, b) => Math.abs(b - (K - 1) / 2) - Math.abs(a - (K - 1) / 2));
    for (const q of order) {
      const u = K === 1 ? (r() - 0.5) * 0.4 : -1 + (2 * q) / (K - 1);
      const th = u * 1.2 + (r() - 0.5) * 0.2;
      const j = Math.min(jt, j0 + Math.floor(r() * Math.max(1, (jt - j0) * 0.6)));
      const sn = Math.sin(th);
      const x = A.x[j] + NX(j) * W[j] * sn * 0.92, y = A.y[j] + NY(j) * W[j] * sn * 0.92;
      let ax = 0.85 * A.tx[j] + 0.75 * sn * NX(j), ay = 0.85 * A.ty[j] + 0.75 * sn * NY(j);
      const m = Math.hypot(ax, ay) || 1; ax /= m; ay /= m;
      const size = Math.max(5, S.flower * wmax) * (0.85 + 0.3 * r());
      if (q < part.flowers) cactusFlower(c, x, y, ax, ay, size, C.flowers[(part.bloom + (q % 2)) % C.flowers.length], C.pollen, r);
      else fruit(c, x, y, ax, ay, size * 0.6, C.fruit);
    }
  }
}

/**
 * Una paleta de Opuntia o un eslabón de Schlumbergera: un cuerpo plano, de corte elíptico,
 * girado `facing` hacia el costado. De frente se ve ancho; de canto, un huso (el ancho
 * aparente va con |cos ψ|, nunca menos que el grosor). Las areolas van en quincunce.
 */
function paintFlat(c: CanvasRenderingContext2D, bx: number, by: number, ex: number, ey: number, part: BodyPart, L: BodyLook, r: Rng): number[] {
  const S = L.style, C = L.colors;
  const link = part.kind === "link";
  const Lp = Math.hypot(ex - bx, ey - by) || 1;
  const half = part.width / 2;
  const wob = r() * 6;
  // obovada (paleta: lo más ancho a 0,6 del largo) u oblonga de punta truncada (eslabón)
  const prof = (u: number) => link
    ? Math.min(1, 0.32 + u * 2.7) * (u > 0.8 ? 1 - (u - 0.8) * 0.8 : 1) * (1 + 0.04 * Math.sin(u * 9 + wob))
    : Math.pow(Math.sin(Math.PI * Math.pow(u, 0.78)), 0.62) * (1 + 0.05 * Math.sin(u * 7 + wob));
  const M = 16;
  const px: number[] = [], py: number[] = [], pw: number[] = [];
  for (let k = 0; k <= M; k++) {
    const u = k / M;
    px.push(bx + (ex - bx) * u); py.push(by + (ey - by) * u); pw.push(Math.max(0.3, half * prof(u)));
  }
  const A = axisOf(px, py, pw, 1);
  const psi = part.facing, thick = link ? 0.16 : 0.13;
  const cp = Math.cos(psi), sp = Math.sin(psi);
  const V = 24;
  const lat = new Float32Array(A.n * V), zz = new Float32Array(A.n * V);
  for (let j = 0; j < A.n; j++) {
    const h = A.w[j], t = Math.min(h, half * thick);
    for (let v = 0; v < V; v++) {
      const f = (v / V) * Math.PI * 2;
      // el ancho va por (cos ψ, −sin ψ), el grosor por la normal de la cara (sin ψ, cos ψ)
      const a = h * Math.sin(f), b = t * Math.cos(f);
      lat[j * V + v] = a * cp + b * sp;
      zz[j * V + v] = -a * sp + b * cp;
    }
  }
  // una paleta vieja se vuelve leñosa y gris
  const body = !link && part.age > 0.6 ? mix(C.body, C.wood, Math.min(0.55, (part.age - 0.6) * 1.4)) : C.body;
  const tones = bodyTones(body, part.shade);
  const sil = solid(c, A, V, lat, zz, tones);
  const NX = -(ey - by) / Lp, NY = (ex - bx) / Lp, TX = (ex - bx) / Lp, TY = (ey - by) / Lp;
  const face = cp >= 0 ? 1 : -1;

  if (link) {
    // el nervio del eslabón y sus dientes: dos en la punta truncada, uno o dos en cada borde
    c.strokeStyle = tones[1];
    c.lineWidth = 0.7;
    c.beginPath();
    c.moveTo(bx + TX * Lp * 0.12, by + TY * Lp * 0.12);
    c.lineTo(bx + TX * Lp * 0.9, by + TY * Lp * 0.9);
    c.stroke();
    const tooth = (u: number, side: number, len: number) => {
      const j = Math.round(u * (A.n - 1)), h = A.w[j] * Math.max(Math.abs(cp), thick) * side;
      const x = A.x[j] + NX * h, y = A.y[j] + NY * h;
      const dx = TX * 0.75 + NX * side * 0.65, dy = TY * 0.75 + NY * side * 0.65;
      poly(c, [x - TX * len * 0.5, y - TY * len * 0.5, x + dx * len, y + dy * len, x + TX * len * 0.2 - NX * side * len * 0.2, y + TY * len * 0.2 - NY * side * len * 0.2], tones[2]);
    };
    const tl = Math.min(4.5, part.width * 0.34);
    for (const side of [-1, 1]) {
      tooth(0.97, side * 0.7, tl);
      for (let q = 0; q < S.teeth; q++) tooth(0.5 + q * 0.22, side, tl * 0.8);
    }
  } else {
    // areolas en quincunce sobre la cara que se ve, con lana parda y su mechón de gloquidios
    const spines = new Strokes(), blobs = new Blobs();
    const rows = Math.max(2, Math.round((Lp * 0.85) / S.areole));
    for (let i = 0; i < rows; i++) {
      const u = 0.1 + (0.82 * i) / Math.max(1, rows - 1);
      const j = Math.round(u * (A.n - 1)), h = A.w[j];
      const cols = Math.max(1, Math.round((2 * h * 0.8) / S.areole));
      for (let k = 0; k < cols + (i % 2); k++) {
        const v = cols + (i % 2) === 1 ? 0 : (-1 + (2 * (k + (i % 2 ? 0 : 0.5))) / (cols + (i % 2 ? 0 : 1))) * 0.82;
        if (Math.abs(v) > 0.88) continue;
        const a = h * v, b = Math.min(h, half * thick) * Math.sqrt(1 - v * v) * face;
        const l = a * cp + b * sp;
        const x = A.x[j] + NX * l, y = A.y[j] + NY * l;
        if (part.age < 0.85 && r() < 0.2 + 0.3 * (1 - part.age)) {
          const n = 1 + Math.floor(r() * 2.4);
          for (let q = 0; q < n; q++) {
            const al = (r() - 0.5) * 2.6, out = 0.55;
            // fuera de la cara (la normal) y algo hacia arriba y al costado
            const ll = Math.sin(al) * cp * 0.8 + out * sp * face;
            const len = S.radialLength * (0.6 + 0.6 * r());
            spines.add(mix(C.spineOld, C.spineNew, 0.6 * (1 - part.age)), x, y, x + (Math.cos(al) * 0.7 * TX + ll * NX) * len, y + (Math.cos(al) * 0.7 * TY + ll * NY) * len);
          }
        }
        blobs.add(C.wool, x, y, S.wool * (0.8 + 0.4 * r()));
        if (S.glochids && part.age < 0.9) for (let q = 0; q < 3; q++) blobs.add(C.glochid, x + (q - 1) * 0.7 + TX * 1.1, y + TY * 1.1 - 0.3 * q, 0.45);
        // las paletas nuevas traen hojitas cónicas
        if (part.age < 0.2 && r() < 0.7) petal(c, x, y, TX * 0.8 + NX * v * 0.6, TY * 0.8 + NY * v * 0.6, 3.2, 0.9, C.leaf);
      }
    }
    spines.flush(c, S.spineWidth);
    blobs.flush(c);
  }
  // flores y frutos en el canto de arriba
  const K = part.flowers + part.fruits;
  for (let q = 0; q < K; q++) {
    const v = K === 1 ? (r() - 0.5) * 0.6 : (-0.7 + (1.4 * q) / (K - 1)) * (link ? 0 : 1);
    const u = link ? 1 : 0.9 + 0.06 * (1 - v * v);
    const j = Math.round(u * (A.n - 1)), h = A.w[j] * v * cp;
    const x = A.x[j] + NX * h, y = A.y[j] + NY * h;
    let ax = TX + NX * v * 0.5, ay = TY + NY * v * 0.5;
    if (link) { ax = TX * 0.6 + NX * Math.sign(sp || 1) * 0.3; ay = TY * 0.6 + NY * Math.sign(sp || 1) * 0.3 + 0.35; }
    const m = Math.hypot(ax, ay) || 1; ax /= m; ay /= m;
    const size = Math.max(6, part.width * S.flower) * (0.85 + 0.3 * r());
    if (q < part.flowers) cactusFlower(c, x, y, ax, ay, size, C.flowers[(part.bloom + (q % 2)) % C.flowers.length], C.pollen, r);
    else fruit(c, x, y, ax, ay, size * 0.75, C.fruit);
  }
  return sil;
}

/** Una parte pintada: su imagen y lo que hace falta para estamparla. */
interface Sprite {
  canvas: HTMLCanvasElement | null;
  /** Caja de la imagen en coordenadas de reposo. */
  x0: number; y0: number; w: number; h: number;
  /** Nodo base y punta, y la dirección de la cuerda en reposo. */
  base: number; tip: number; rest: number;
  bx: number; by: number;
  /** Radio que cubre la imagen alrededor de la base: para no estampar lo que no se ve. */
  reach: number;
  b0: number; b1: number;
  z: number;
  outline: Path2D;
}

/** Cuánto le sobra a una parte alrededor de su cuerpo: espinas, pelo, flores, hojitas. */
function margin(part: BodyPart, L: BodyLook, wmax: number) {
  const S = L.style;
  return Math.max(S.radialLength, S.centralLength) * 1.2 + S.hair * wmax * 1.3 + S.leaves * 1.1 +
    (part.flowers + part.fruits > 0 ? Math.max(6, S.flower * Math.max(wmax, part.width)) * 1.3 : 0) + (part.kind === "pad" ? 4 : 0) + 3;
}

function buildSprite(sk: Skeleton, data: BodyData, part: BodyPart, L: BodyLook, dpr: number): Sprite {
  const base = part.nodes[0], tip = part.nodes[part.nodes.length - 1];
  const bx = sk.x[base], by = sk.y[base];
  const px = part.nodes.map((i) => sk.x[i]), py = part.nodes.map((i) => sk.y[i]);
  let wmax = 0;
  for (const i of part.nodes) wmax = Math.max(wmax, data.w[i]);
  const m = margin(part, L, wmax) + (part.kind === "ribbed" ? wmax : part.width / 2);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let k = 0; k < px.length; k++) {
    x0 = Math.min(x0, px[k] - m); x1 = Math.max(x1, px[k] + m);
    y0 = Math.min(y0, py[k] - m); y1 = Math.max(y1, py[k] + m);
  }
  const w = x1 - x0, h = y1 - y0;
  const r = rng(part.seed);
  let outline: number[] = [];
  let canvas: HTMLCanvasElement | null = null;
  // una imagen enorme no vale la pena: se baja la resolución antes que la memoria se dispare
  const k = Math.min(dpr, 4096 / Math.max(w, h));
  const paint = (c: CanvasRenderingContext2D) => {
    c.lineJoin = "round";
    if (part.kind === "ribbed") {
      const A = axisOf(px, py, part.nodes.map((i) => data.w[i]), 1);
      outline = paintRibbed(c, A, part, L, r);
    } else outline = paintFlat(c, px[0], py[0], px[px.length - 1], py[py.length - 1], part, L, r);
  };
  if (typeof document !== "undefined") {
    canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.ceil(w * k));
    canvas.height = Math.max(1, Math.ceil(h * k));
    const c = canvas.getContext("2d")!;
    c.setTransform(k, 0, 0, k, -x0 * k, -y0 * k);
    paint(c);
  }
  const O = new Path2D();
  for (let q = 0; q < outline.length; q += 2) (q ? O.lineTo(outline[q] - bx, outline[q + 1] - by) : O.moveTo(outline[q] - bx, outline[q + 1] - by));
  O.closePath();
  const reach = Math.max(Math.hypot(x0 - bx, y0 - by), Math.hypot(x1 - bx, y0 - by), Math.hypot(x0 - bx, y1 - by), Math.hypot(x1 - bx, y1 - by));
  const i1 = part.nodes.length > 1 ? part.nodes[1] : base;
  return {
    canvas, x0, y0, w, h, base, tip, rest: Math.atan2(sk.y[tip] - by, sk.x[tip] - bx), bx, by, reach,
    b0: sk.birth[i1], b1: Math.max(sk.birth[tip], sk.birth[i1] + 0.08), z: part.z, outline: O,
  };
}

const sprites = new WeakMap<Skeleton, { key: string; parts: BodyPart[]; list: (Sprite | null)[] }>();

/**
 * Pintar una parte cuesta de 1 a 5 ms (miles de espinas). Para que una página con muchos
 * cactus no se trabe al cargar o al volver a crecer, cada cuadro pinta partes hasta gastar
 * este presupuesto; las que faltan se pintan en los cuadros siguientes, mientras crecen.
 */
const BUILD_MS = 3;
let buildFrame: unknown = null, buildSpent = 0;
/** Lo que viene costando pintar una parte (media móvil): para no empezar una que no cabe. */
let buildCost = 2;

/**
 * Estampa los cuerpos de una planta: cada parte, de atrás hacia adelante, girada con la
 * cuerda de su eje y escalada desde su base mientras crece.
 */
export function drawBodies(c: CanvasRenderingContext2D, v: PlantView, view: DOMMatrix, dpr: number, port: readonly number[], ink: boolean) {
  const { sk, bend, look } = v;
  const data = sk.body, L = look.body;
  if (!data || !L) return;
  const key = `${v.palette.name}|${dpr}`;
  let cached = sprites.get(sk);
  if (!cached || cached.key !== key) {
    const parts = [...data.parts].sort((a, b) => a.z - b.z);
    cached = { key, parts, list: parts.map(() => null) };
    sprites.set(sk, cached);
  }
  if (buildFrame !== view) { buildFrame = view; buildSpent = 0; }
  const g = v.progress;
  const { x, y } = bend;
  const [vx0, vy0, vx1, vy1] = port;
  for (let q = 0; q < cached.list.length; q++) {
    let s = cached.list[q];
    if (!s) {
      // al menos una por cuadro; las demás, solo si lo que suelen costar cabe en el presupuesto
      if (buildSpent > 0 && buildSpent + buildCost > BUILD_MS) continue;
      const t0 = performance.now();
      s = cached.list[q] = buildSprite(sk, data, cached.parts[q], L, dpr);
      const dt = performance.now() - t0;
      buildSpent += dt + 1e-3;
      buildCost = buildCost * 0.8 + dt * 0.2;
    }
    let k = Math.min(1, Math.max(0, (g - s.b0) / (s.b1 - s.b0)));
    if (k <= 0) continue;
    k = 1 - (1 - k) * (1 - k);
    const X = x[s.base], Y = y[s.base];
    if (X + s.reach < vx0 || X - s.reach > vx1 || Y + s.reach < vy0 || Y - s.reach > vy1) continue;
    const a = Math.atan2(y[s.tip] - Y, x[s.tip] - X) - s.rest;
    c.setTransform(view);
    c.translate(X, Y);
    c.rotate(a);
    c.scale(k, k);
    if (ink) {
      // a tinta, lo de adelante tapa lo de atrás: se borra su silueta antes del contorno
      c.globalCompositeOperation = "destination-out";
      c.fill(s.outline);
      c.globalCompositeOperation = "source-over";
      c.strokeStyle = L.colors.body;
      c.lineWidth = 1 / k;
      c.stroke(s.outline);
    } else if (s.canvas) c.drawImage(s.canvas, s.x0 - s.bx, s.y0 - s.by, s.w, s.h);
  }
  c.setTransform(view);
}
