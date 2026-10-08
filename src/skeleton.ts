/* El esqueleto: lo que produce una especie al crecer y lo que la física y el dibujo
 * consumen. Es un árbol de nodos en estructura de arreglos.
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
}

export interface FlowerSet {
  count: number;
  node: Int32Array;
  size: Float32Array;
  petals: Uint8Array;
  tone: Uint8Array;
  birth: Float32Array;
}

export interface Skeleton {
  count: number;
  /** -1 para las raíces. */
  parent: Int32Array;
  /** Posición de reposo, en píxeles de página. */
  x: Float32Array;
  y: Float32Array;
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
  private pp: number[] = [];
  private pr: number[] = [];
  private pb: number[] = [];
  private pt: number[] = [];
  private lf: number[][] = [[], [], [], [], [], [], [], [], []];
  private fl: number[][] = [[], [], [], [], []];

  get count() {
    return this.px.length;
  }

  x(i: number) { return this.px[i]; }
  y(i: number) { return this.py[i]; }
  parentOf(i: number) { return this.pp[i]; }
  birthOf(i: number) { return this.pb[i]; }

  node(x: number, y: number, parent: number, birth: number, radius = 0, tone = 0): number {
    if (parent >= this.px.length) throw new Error("el padre tiene que existir antes que el hijo");
    this.px.push(x); this.py.push(y); this.pp.push(parent); this.pb.push(birth); this.pr.push(radius); this.pt.push(tone);
    return this.px.length - 1;
  }

  move(i: number, x: number, y: number) {
    this.px[i] = x; this.py[i] = y;
  }

  setBirth(i: number, b: number) {
    this.pb[i] = b;
  }

  /**
   * Una hoja en el nodo: ángulo respecto de la rama, largo en px, escala del ancho (1 es
   * el de su genoma), tono, momento de nacer, y opcionalmente edad y madurez. Sin edad,
   * se deduce de cuándo nació: las primeras en salir son las más viejas.
   */
  leaf(node: number, angle: number, length: number, width: number, tone: number, birth: number, age = -1, maturity = 1, curl = NaN) {
    const L = this.lf;
    L[0].push(node); L[1].push(angle); L[2].push(length); L[3].push(width); L[4].push(tone); L[5].push(birth);
    L[6].push(age < 0 ? Math.max(0, Math.min(1, 1 - birth)) : age); L[7].push(maturity); L[8].push(curl);
  }

  flower(node: number, size: number, petals: number, tone: number, birth: number) {
    const F = this.fl;
    F[0].push(node); F[1].push(size); F[2].push(petals); F[3].push(tone); F[4].push(birth);
  }

  build(o: BuildOptions): Skeleton {
    const n = this.px.length;
    const parent = Int32Array.from(this.pp);
    let radius: Float32Array = Float32Array.from(this.pr);
    if (o.radius === "leonardo") radius = leonardoRadii(parent, o.tipRadius ?? 1, o.leonardo ?? 2.2);
    const L = this.lf, F = this.fl;
    return {
      count: n,
      parent,
      x: Float32Array.from(this.px),
      y: Float32Array.from(this.py),
      radius,
      birth: Float32Array.from(this.pb),
      tone: Uint8Array.from(this.pt),
      leaves: {
        count: L[0].length,
        node: Int32Array.from(L[0]), angle: Float32Array.from(L[1]), length: Float32Array.from(L[2]),
        width: Float32Array.from(L[3]), tone: Uint8Array.from(L[4]), birth: Float32Array.from(L[5]),
        age: Float32Array.from(L[6]), maturity: Float32Array.from(L[7]), curl: Float32Array.from(L[8]),
      },
      flowers: {
        count: F[0].length,
        node: Int32Array.from(F[0]), size: Float32Array.from(F[1]), petals: Uint8Array.from(F[2]),
        tone: Uint8Array.from(F[3]), birth: Float32Array.from(F[4]),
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
