/* El esqueleto: lo que produce una especie al crecer y lo que la física y el dibujo
 * consumen. Es un árbol de nodos en estructura de arreglos.
 *
 * Es 3D: x a la derecha, y de página hacia abajo, z hacia quien mira, la pared en z = 0
 * (las coordenadas de página más z; el renderizador 3D da vuelta la y). Las especies que
 * todavía no piensan en 3D crecen en un plano, el z de su base (`new SkeletonBuilder(ctx.z)`).
 *
 * El invariante del que depende todo lo demás: el padre de un nodo tiene índice menor
 * que él. Así la física recorre de raíz a puntas con un for hacia adelante y acumula
 * de puntas a raíz con uno hacia atrás, sin ordenar nada.
 */

import type { BodyData } from "./render/body";

export interface LeafSet {
  count: number;
  /** Nodo del que cuelga la hoja. */
  node: Int32Array;
  /** Ángulo de reposo respecto de la dirección del segmento que llega al nodo. */
  angle: Float32Array;
  length: Float32Array;
  /** Escala del ancho: 1 es el que dice el genoma. */
  width: Float32Array;
  /** Índice en la paleta de hojas. */
  tone: Uint8Array;
  /** Momento del crecimiento en que aparece, en [0, 1]. */
  birth: Float32Array;
  /** 0 recién brotada, 1 vieja: las viejas son más oscuras y tienen más daño. */
  age: Float32Array;
  /** 0 juvenil, 1 adulta: en la Monstera decide los cortes y los agujeros. */
  maturity: Float32Array;
  /** Curvatura pedida del nervio (radianes, con signo), o NaN para una al azar. */
  curl: Float32Array;
  /**
   * Orientación de reposo en 3D, de a tres por hoja: hacia dónde apunta la punta (`tip`) y la
   * normal de la cara de arriba, el haz (`normal`); unitarios y perpendiculares. NaN en la
   * primera componente: la especie no la dio, y la hoja queda en el plano de su planta, girada
   * `angle` respecto de su rama (lo de 2D).
   */
  tip: Float32Array;
  normal: Float32Array;
}

/** La copa en reposo: un elipsoide (centro y semiejes), para el renderizador y la luz. */
export interface Crown {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
}

export interface FlowerSet {
  count: number;
  node: Int32Array;
  /** El largo de la pieza más grande, en px (lo que antes se llamaba el radio de la flor). */
  size: Float32Array;
  /** Pétalos de la flor de siempre (`flower()`); en una con genoma, los de su corola. */
  petals: Uint8Array;
  /** El color de la flor de siempre, en `look.flowers`. */
  tone: Uint8Array;
  /** Cuándo aparece el botón (reloj de flores). */
  birth: Float32Array;
  /**
   * El genoma de la flor: su índice en `look.blooms` (flowers/spec.ts), o `LEGACY` para la flor de
   * siempre (`petals` pétalos del color `tone`), que el motor traduce a un genoma simple.
   */
  genome: Uint8Array;
  /** Cuándo empieza a abrir. En la flor de siempre, 0,08 después de nacer (a más tardar en 1). */
  open: Float32Array;
  /** Hacia dónde mira la flor abierta, de a tres, en reposo; NaN: la deduce el dibujo de su pedicelo. */
  axis: Float32Array;
  /** Hasta dónde llega la cabeza desde su nodo, en px: la esfera que la física deja libre. */
  reach: Float32Array;
}

/** El genoma de una flor de las de siempre (`SkeletonBuilder.flower`). */
export const LEGACY = 255;

export interface Skeleton {
  count: number;
  /** -1 para las raíces. */
  parent: Int32Array;
  /** Posición de reposo, en píxeles de página. */
  x: Float32Array;
  y: Float32Array;
  /** Profundidad de reposo: px desde la pared hacia quien mira. */
  z: Float32Array;
  /** Medio ancho de la rama en el nodo. */
  radius: Float32Array;
  /** Momento del crecimiento en que el nodo existe, en [0, 1]. */
  birth: Float32Array;
  /** Índice en los colores de tallo: el pasto usa varios verdes, un árbol un solo tronco. */
  tone: Uint8Array;
  leaves: LeafSet;
  flowers: FlowerSet;
  /** Semilla de lo que se dibuja una vez por planta (la corteza): misma planta, mismo dibujo. */
  seed?: number;
  /** Un cactus: el cuerpo de cada parte, sobre los mismos nodos (render/body.ts). */
  body?: BodyData;
  /** La copa, si la especie la tiene (árbol, arbusto): en reposo, en coordenadas de página. */
  crown?: Crown;
  /** Racimos de hojas que viajan rígidos con su nodo (`species/twigs.ts`); solo los dibuja el 3D. */
  clusters?: ClusterSet;
}

/**
 * Racimos: una ramita con varias hojas que se mueve entera con la pose de su nodo, sin física
 * por hoja (SpeedTree). Cada racimo cabe en una esfera de radio `radius` alrededor de su nodo, y
 * ese radio es la holgura de colisión del nodo en el doblado: ninguna de sus hojas entra en un
 * sólido aunque la rama se mueva. Lo de cada hoja está en reposo, en coordenadas de página.
 */
export interface ClusterSet {
  /** Racimos. */
  count: number;
  node: Int32Array;
  radius: Float32Array;
  birth: Float32Array;
  /** Hojas de todos los racimos. */
  leaves: number;
  /** El racimo de cada hoja. */
  of: Int32Array;
  /** Unión de la hoja desde su nodo (de a tres), en reposo. */
  off: Float32Array;
  /** Punta y normal del haz (de a tres), unitarias y perpendiculares, en reposo. */
  tip: Float32Array;
  normal: Float32Array;
  length: Float32Array;
  /** ±1: el espejo de la hoja (el lado del ancho). */
  flip: Int8Array;
  /** La hoja del esqueleto que le presta su forma (variante del atlas) y su color. */
  ref: Int32Array;
}

export interface BuildOptions {
  /**
   * Cómo se calcula el grosor. "leonardo" usa la regla de da Vinci: el área de la
   * sección se conserva en cada bifurcación, r_padre^n = Σ r_hijo^n. "given" usa el
   * radio que se pasó a `node()`.
   */
  radius: "leonardo" | "given";
  tipRadius?: number;
  /** Exponente de la regla. 2 en da Vinci, cerca de 2,5 en Murray. */
  leonardo?: number;
}

export class SkeletonBuilder {
  private px: number[] = [];
  private py: number[] = [];
  private pz: number[] = [];
  private pp: number[] = [];
  private pr: number[] = [];
  private pb: number[] = [];
  private pt: number[] = [];
  private lf: number[][] = Array.from({ length: 15 }, () => []);
  private fl: number[][] = [[], [], [], [], [], [], [], [], [], [], []];

  /** `z0`: el plano en que nace lo que no dice su z (la base de la planta). */
  constructor(readonly z0 = 0) {}

  get count() {
    return this.px.length;
  }

  get leafCount() {
    return this.lf[0].length;
  }

  x(i: number) { return this.px[i]; }
  y(i: number) { return this.py[i]; }
  z(i: number) { return this.pz[i]; }
  parentOf(i: number) { return this.pp[i]; }
  birthOf(i: number) { return this.pb[i]; }

  node(x: number, y: number, parent: number, birth: number, radius = 0, tone = 0, z = this.z0): number {
    if (parent >= this.px.length) throw new Error("el padre tiene que existir antes que el hijo");
    this.px.push(x); this.py.push(y); this.pz.push(z); this.pp.push(parent); this.pb.push(birth); this.pr.push(radius); this.pt.push(tone);
    return this.px.length - 1;
  }

  move(i: number, x: number, y: number, z = this.pz[i]) {
    this.px[i] = x; this.py[i] = y; this.pz[i] = z;
  }

  setBirth(i: number, b: number) {
    this.pb[i] = b;
  }

  /**
   * Una hoja en el nodo: ángulo respecto de la rama, largo en px, escala del ancho (1 es
   * el de su genoma), tono, momento de nacer, y opcionalmente edad y madurez. Sin edad,
   * se deduce de cuándo nació: las primeras en salir son las más viejas.
   */
  leaf(node: number, angle: number, length: number, width: number, tone: number, birth: number, age = -1, maturity = 1, curl = NaN): number {
    const L = this.lf;
    L[0].push(node); L[1].push(angle); L[2].push(length); L[3].push(width); L[4].push(tone); L[5].push(birth);
    L[6].push(age < 0 ? Math.max(0, Math.min(1, 1 - birth)) : age); L[7].push(maturity); L[8].push(curl);
    for (let k = 9; k < 15; k++) L[k].push(NaN);
    return L[0].length - 1;
  }

  /** La orientación 3D de reposo de la hoja `i`: punta y normal del haz (se normalizan aquí). */
  leafPose(i: number, tip: readonly number[], normal: readonly number[]) {
    const L = this.lf;
    const tl = Math.hypot(tip[0], tip[1], tip[2]) || 1;
    // la normal, sin la parte que va a lo largo de la punta
    const tx = tip[0] / tl, ty = tip[1] / tl, tz = tip[2] / tl;
    const d = normal[0] * tx + normal[1] * ty + normal[2] * tz;
    let nx = normal[0] - d * tx, ny = normal[1] - d * ty, nz = normal[2] - d * tz;
    const nl = Math.hypot(nx, ny, nz);
    if (nl < 1e-6) { nx = 0; ny = 0; nz = 1; } else { nx /= nl; ny /= nl; nz /= nl; }
    L[9][i] = tx; L[10][i] = ty; L[11][i] = tz; L[12][i] = nx; L[13][i] = ny; L[14][i] = nz;
  }

  flower(node: number, size: number, petals: number, tone: number, birth: number) {
    const F = this.fl;
    F[0].push(node); F[1].push(size); F[2].push(petals); F[3].push(tone); F[4].push(birth);
    F[5].push(LEGACY); F[6].push(Math.min(birth + 0.08, 1)); F[7].push(NaN); F[8].push(NaN); F[9].push(NaN); F[10].push(size * 1.15);
  }

  /**
   * Una flor con genoma (flowers/spec.ts): en el nodo, el genoma `genome` (su índice en
   * `look.blooms`), del tamaño `size` (el largo de su pieza mayor, en px), cuyo botón aparece en
   * `birth` y empieza a abrir en `open` (reloj de flores). `axis`, hacia dónde mira abierta
   * (página, unitario); sin él, lo deduce el dibujo de su pedicelo. `reach`, cuánto ocupa la cabeza
   * (`headReach`); `petals`, para el dibujo 2D de tinta. Devuelve su índice.
   */
  bloom(node: number, genome: number, size: number, birth: number, open: number, reach: number, axis?: readonly number[], petals = 5): number {
    const F = this.fl;
    F[0].push(node); F[1].push(size); F[2].push(petals); F[3].push(0); F[4].push(Math.min(birth, open));
    F[5].push(genome); F[6].push(open);
    if (axis) { const l = Math.hypot(axis[0], axis[1], axis[2]) || 1; F[7].push(axis[0] / l); F[8].push(axis[1] / l); F[9].push(axis[2] / l); }
    else { F[7].push(NaN); F[8].push(NaN); F[9].push(NaN); }
    F[10].push(reach);
    return F[0].length - 1;
  }

  build(o: BuildOptions): Skeleton {
    const n = this.px.length;
    const parent = Int32Array.from(this.pp);
    let radius: Float32Array = Float32Array.from(this.pr);
    if (o.radius === "leonardo") radius = leonardoRadii(parent, o.tipRadius ?? 1, o.leonardo ?? 2.2);
    const L = this.lf, F = this.fl;
    const nl = L[0].length;
    const tip = new Float32Array(nl * 3), normal = new Float32Array(nl * 3);
    for (let i = 0; i < nl; i++) for (let k = 0; k < 3; k++) { tip[i * 3 + k] = L[9 + k][i]; normal[i * 3 + k] = L[12 + k][i]; }
    return {
      count: n,
      parent,
      x: Float32Array.from(this.px),
      y: Float32Array.from(this.py),
      z: Float32Array.from(this.pz),
      radius,
      birth: Float32Array.from(this.pb),
      tone: Uint8Array.from(this.pt),
      leaves: {
        count: L[0].length,
        node: Int32Array.from(L[0]), angle: Float32Array.from(L[1]), length: Float32Array.from(L[2]),
        width: Float32Array.from(L[3]), tone: Uint8Array.from(L[4]), birth: Float32Array.from(L[5]),
        age: Float32Array.from(L[6]), maturity: Float32Array.from(L[7]), curl: Float32Array.from(L[8]),
        tip, normal,
      },
      flowers: {
        count: F[0].length,
        node: Int32Array.from(F[0]), size: Float32Array.from(F[1]), petals: Uint8Array.from(F[2]),
        tone: Uint8Array.from(F[3]), birth: Float32Array.from(F[4]),
        genome: Uint8Array.from(F[5]), open: Float32Array.from(F[6]),
        axis: Float32Array.from(F[7].flatMap((x, i) => [x, F[8][i], F[9][i]])), reach: Float32Array.from(F[10]),
      },
    };
  }
}

/**
 * Radios por la regla de Leonardo. Se acumula ÁREA y solo las puntas aportan área
 * propia: un nodo con hijos vale exactamente la suma de los suyos. Como el padre tiene
 * índice menor, recorrer hacia atrás deja cada hijo resuelto antes que su padre.
 */
export function leonardoRadii(parent: Int32Array, tip: number, exponent: number): Float32Array {
  const n = parent.length;
  const kids = new Int32Array(n);
  for (let i = 0; i < n; i++) if (parent[i] >= 0) kids[parent[i]]++;
  const area = new Float64Array(n);
  const r = new Float32Array(n);
  for (let i = n - 1; i >= 0; i--) {
    if (kids[i] === 0) area[i] = Math.pow(tip, exponent);
    r[i] = Math.pow(area[i], 1 / exponent);
    if (parent[i] >= 0) area[parent[i]] += area[i];
  }
  return r;
}

/** Cuántos hijos tiene cada nodo. */
export function childCounts(parent: Int32Array): Int32Array {
  const kids = new Int32Array(parent.length);
  for (let i = 0; i < parent.length; i++) if (parent[i] >= 0) kids[parent[i]]++;
  return kids;
}

/**
 * Dónde está (x, y, z) dentro de la copa `c`: deja en `out` la normal hacia afuera del
 * elipsoide en ese punto (la de las "normales esféricas" del follaje) y devuelve el radio
 * normalizado, 0 en el centro y 1 en la cáscara (más de 1, afuera). Con eso el renderizador
 * mezcla la normal de cada hoja con la de la copa y oscurece el interior. La copa está en
 * reposo: si la planta se movió con su ancla, se resta antes lo que se movió su raíz.
 */
export function crownShell(c: Crown, x: number, y: number, z: number, out?: Float32Array | number[]): number {
  const dx = (x - c.x) / Math.max(1e-6, c.rx), dy = (y - c.y) / Math.max(1e-6, c.ry), dz = (z - c.z) / Math.max(1e-6, c.rz);
  const r = Math.hypot(dx, dy, dz);
  if (out) {
    // el gradiente del elipsoide: (dx/rx, dy/ry, dz/rz), normalizado
    const gx = dx / Math.max(1e-6, c.rx), gy = dy / Math.max(1e-6, c.ry), gz = dz / Math.max(1e-6, c.rz);
    const g = Math.hypot(gx, gy, gz) || 1;
    out[0] = gx / g; out[1] = gy / g; out[2] = gz / g;
  }
  return r;
}
