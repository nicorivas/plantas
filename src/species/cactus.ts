/* Cactus: volúmenes con costillas, no ramas con hojas.
 *
 * El esqueleto es el eje de cada parte (un tallo, un brazo, una paleta, un eslabón) y lleva
 * aparte el medio ancho del cuerpo en cada nodo (`sk.body`): con eso el dibujo pinta el
 * volumen (render/body.ts) y la física choca con el cuerpo y no con el eje. Son casi
 * rígidos: un columnar gira centésimas de radián con el viento; en la Opuntia y la
 * Schlumbergera lo que cede es la unión entre segmentos, no el segmento.
 *
 * Los brazos esquivan los divs como las ramas de las otras especies, pero a su manera:
 * un cactus no se tuerce para buscar la luz. Un brazo que no cabe no nace, y un tallo
 * que topa con algo se queda más bajo, con su cúpula.
 *
 * Proporciones, cuentas y colores: referencias/cactus-y-suculentas.md.
 */

import { type Box, penetration, segmentHitsBox } from "../core/geom";
import { gauss, range, type Rng } from "../core/rng";
import { LEAVES, type LeafSpec } from "../leaves/spec";
import { type BendParams, DEFAULT_BEND } from "../physics/bend";
import { DEFAULT_LEAF } from "../physics/leaves";
import { type BodyColors, type BodyPart, type BodyStyle, DEFAULT_BODY_STYLE } from "../render/body";
import { mix } from "../core/color";
import { SkeletonBuilder } from "../skeleton";
import { type GrowContext, type Grown, type Palette, type Pin, type Species, edgePoint } from "./types";

type V3 = [number, number, number];

/** Cómo crece: columna con brazos, globo (o mata de globos), paletas, candelabro o colgante. */
export type CactusForm = "column" | "globe" | "pads" | "candelabra" | "hanging";

/** El color del cuerpo, por especie (referencias, §5). */
export type CactusTone =
  | "saguaro" | "quisco" | "cereus" | "barrel" | "opuntia" | "mammillaria" | "copiapoa" | "trigona" | "rubra"
  | "schlumbergera" | "oldMan";

export interface CactusOptions {
  form?: CactusForm;
  /** Alto del tallo principal, en px (en un globo, sale del ancho y de `tall`). */
  height?: number;
  /** Diámetro del tallo, en px. */
  width?: number;
  /** Alto sobre diámetro de un globo: 0,9 un barril joven, 1,4 una Copiapoa. */
  tall?: number;
  /** Costillas (0: cuerpo liso, con tubérculos si el estilo los pide). */
  ribs?: number;
  /** Hondura de las costillas, relativa al radio. */
  depth?: number;
  /** Giro de las costillas a lo largo del tallo, en vueltas. */
  twist?: number;
  /** Brazos (columna, candelabro). Por omisión, según el alto. */
  arms?: number;
  /** Entre qué alturas nacen los brazos, en fracción del alto. */
  armsAt?: [number, number];
  /** Grosor del brazo respecto del tallo. */
  armWidth?: number;
  /** Radio del codo del brazo, en diámetros del brazo (1 a 1,5 en el saguaro). */
  elbow?: number;
  /** Cuánto sale el brazo de lado antes del codo, más allá de la piel del tallo, en radios del brazo. */
  armRun?: [number, number];
  /** Cabezas o tallos desde la tierra: una mata. */
  heads?: number;
  /** Paletas o eslabones en total (paletas, colgante). */
  segments?: number;
  /** Largo de una paleta o eslabón, en px. */
  segment?: number;
  /** Flores en la corona de cada tallo, o en las paletas y eslabones de la punta. */
  flowers?: number;
  /** Frutos, igual. */
  fruits?: number;
  /** El color, por especie. */
  tone?: CactusTone;
  /** Colores propios, encima de los de la especie. */
  colors?: Partial<BodyColors>;
  /** Areolas, espinas y lo propio de la especie. */
  style?: Partial<BodyStyle>;
  bend?: Partial<BendParams>;
}

/* — Colores: la tabla de la §5 de la referencia (mocha · latte). Lo que no está en la
   tabla sale de mezclar sus tokens de la misma manera y lo digo al lado. — */
type Tones = Record<CactusTone, string> & {
  spineNew: string; spineOld: string; wool: string; woolBrown: string; black: string; glochid: string; mark: string;
  white: string; red: string; yellow: string; pink: string; magenta: string; leaf: string; wood: string; pollen: string;
};

const TONES: Record<string, Tones> = {
  mocha: {
    saguaro: "#6f8c78", quisco: "#7f9878", cereus: "#7196a2", barrel: "#7aa47c", opuntia: "#6d947d",
    // Mammillaria: el verde del barril algo más azul (mix(barril, teal, .15)); viejito: el del quisco, más gris
    mammillaria: "#78a585", copiapoa: "#9a97a5", trigona: "#5b7762", rubra: "#8f6673", schlumbergera: "#709473", oldMan: "#7b8f80",
    spineNew: "#f9dba9", spineOld: "#91929f", wool: "#d9d9ed",
    // la lana parda de la Opuntia: mix(peach, overlay0, .6)
    woolBrown: "#a38c87", black: "#353747", glochid: "#c8baa1", mark: "#9fbc8d",
    white: "#e1dbe8", red: "#f191a9", yellow: "#f9ddab", pink: "#f4a9cb",
    // la flor púrpura rojiza de M. hahniana: mix(mauve, red, .5); la madera: mix(overlay0, peach, .35), algo más amarilla
    magenta: "#df98cf", leaf: "#86b486", wood: "#9b8a7f", pollen: "#f9e2af",
  },
  latte: {
    saguaro: "#5f945c", quisco: "#63913f", cereus: "#588da9", barrel: "#52a83f", opuntia: "#3f9357",
    mammillaria: "#47a05f", copiapoa: "#bbb1b9", trigona: "#448441", rubra: "#b8485a", schlumbergera: "#49a435", oldMan: "#6b9a62",
    spineNew: "#e58619", spineOld: "#7d7475", wool: "#b3aab4",
    woolBrown: "#9c7a62", black: "#313344", glochid: "#b78341", mark: "#9cb96f",
    // en latte el blanco se pierde en el fondo: la flor blanca va crema
    white: "#f6efe6", red: "#d81f41", yellow: "#e18c1c", pink: "#e04d91",
    magenta: "#ad2494", leaf: "#5aa850", wood: "#8f7462", pollen: "#df8e1d",
  },
};

/** Los tonos para una paleta propia: se deducen de sus colores. */
function derived(p: Palette): Tones {
  const body = p.stem;
  const t = {} as Record<CactusTone, string>;
  for (const k of ["saguaro", "quisco", "cereus", "barrel", "opuntia", "mammillaria", "copiapoa", "trigona", "rubra", "schlumbergera", "oldMan"] as CactusTone[]) t[k] = body;
  return {
    ...t, spineNew: p.pollen, spineOld: mix(p.ink, body, 0.5), wool: p.cream, woolBrown: p.dry, black: p.ink,
    glochid: p.pollen, mark: p.leaves[2] ?? body, white: p.flowers[2] ?? p.cream, red: p.flowers[0], yellow: p.pollen,
    pink: p.flowers[0], magenta: p.flowers[1] ?? p.flowers[0], leaf: p.leaves[0], wood: p.bark, pollen: p.pollen,
  };
}

function colorsFor(p: Palette, tone: CactusTone, own: Partial<BodyColors> = {}): BodyColors {
  const T = TONES[p.name] ?? derived(p);
  const base: BodyColors = {
    body: T[tone], spineNew: T.spineNew, spineOld: T.spineOld, wool: T.wool,
    flowers: [T.white, T.white], pollen: T.pollen, fruit: T.red, mark: T.mark, glochid: T.glochid, leaf: T.leaf, wood: T.wood,
  };
  // lo propio de cada especie (referencias §2 y §3)
  switch (tone) {
    case "barrel": base.flowers = [T.yellow, T.yellow]; base.wool = mix(T.wool, T.spineNew, 0.45); break;
    case "copiapoa": base.spineNew = T.black; base.spineOld = T.black; base.flowers = [T.yellow, T.yellow]; break;
    case "mammillaria": base.spineNew = T.wool; base.spineOld = T.wool; base.flowers = [T.magenta, T.magenta]; break;
    case "opuntia": base.wool = T.woolBrown; base.spineNew = T.white; base.spineOld = T.spineOld; base.flowers = [T.yellow, T.yellow]; break;
    case "trigona": case "rubra": base.spineNew = mix(T.red, T.wood, 0.5); base.spineOld = T.wood; base.wool = mix(T[tone], T.wood, 0.5); if (tone === "rubra") base.leaf = T.rubra; break;
    case "schlumbergera": base.flowers = [T.pink, mix(T.pink, T.red, 0.5)]; base.fruit = T.pink; break;
    case "oldMan": base.spineNew = T.yellow; base.flowers = [T.pink, T.pink]; break;
    // el fieltro de la areola del saguaro es pardo grisáceo, no blanco
    case "saguaro": base.spineOld = mix(T.spineOld, T.black, 0.45); base.spineNew = mix(T.wood, T.red, 0.3); base.wool = mix(T.wool, T.wood, 0.55); break;
    case "quisco": base.flowers = [T.white, T.white]; base.fruit = T.leaf; base.wool = mix(T.wool, T.quisco, 0.35); break;
  }
  return { ...base, ...own };
}

/* — Geometría — */

/** Un camino denso (cada ~2 px): el eje deseado de un tallo o de un brazo. */
interface Path { x: number[]; y: number[]; s: number[]; /** Profundidad de cada punto (3D); sin ella, la de la base. */ z?: number[] }

function pathFrom(pts: [number, number][]): Path {
  const P: Path = { x: [], y: [], s: [] };
  let s = 0;
  pts.forEach(([x, y], k) => {
    if (k) s += Math.hypot(x - pts[k - 1][0], y - pts[k - 1][1]);
    P.x.push(x); P.y.push(y); P.s.push(s);
  });
  return P;
}

/** La profundidad del camino en s (la de la base si el camino no la trae). */
function zAt(P: Path, s: number, z0: number): number {
  const Z = P.z;
  if (!Z) return z0;
  const n = P.s.length;
  if (s <= 0) return Z[0];
  if (s >= P.s[n - 1]) return Z[n - 1];
  let lo = 0, hi = n - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (P.s[m] <= s) lo = m; else hi = m; }
  const f = (s - P.s[lo]) / Math.max(1e-6, P.s[hi] - P.s[lo]);
  return Z[lo] + (Z[hi] - Z[lo]) * f;
}

/**
 * Un brazo girado `phi` alrededor del eje vertical del tallo (en `x0, y0`, a profundidad `z0`):
 * su desvío al costado se reparte entre el costado (cos φ) y la profundidad (sin φ). Positivo
 * viene hacia quien mira (referencias/arquitectura-3d.md §8: brazos a 60° o más en azimut).
 */
function swing(P: Path, x0: number, y0: number, z0: number, px: number, py: number, phi: number): Path {
  const c = Math.cos(phi), sn = Math.sin(phi);
  const Q: Path = { x: [], y: [], s: [], z: [] };
  let s = 0;
  for (let k = 0; k < P.s.length; k++) {
    const lat = (P.x[k] - x0) * px + (P.y[k] - y0) * py;
    const x = P.x[k] - px * lat * (1 - c), y = P.y[k] - py * lat * (1 - c);
    if (k) s += Math.hypot(x - Q.x[k - 1], y - Q.y[k - 1]);
    Q.x.push(x); Q.y.push(y); Q.s.push(s); Q.z!.push(z0 + Math.abs(lat) * sn);
  }
  return Q;
}

function at(P: Path, s: number): [number, number] {
  const n = P.s.length;
  if (s <= 0) return [P.x[0], P.y[0]];
  if (s >= P.s[n - 1]) return [P.x[n - 1], P.y[n - 1]];
  let lo = 0, hi = n - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (P.s[m] <= s) lo = m; else hi = m; }
  const f = (s - P.s[lo]) / Math.max(1e-6, P.s[hi] - P.s[lo]);
  return [P.x[lo] + (P.x[hi] - P.x[lo]) * f, P.y[lo] + (P.y[hi] - P.y[lo]) * f];
}

/** Un tallo derecho con un leve vaivén: crece hacia (ux, uy) desde (x, y). */
function straight(x: number, y: number, ux: number, uy: number, len: number, lean: number, r: Rng): Path {
  const px = -uy, py = ux;
  const pts: [number, number][] = [];
  const ph = r() * 6, amp = Math.min(1.2, len * 0.006);
  for (let s = 0; s <= len + 1e-6; s += 2) {
    const off = lean * s + Math.sin(ph + s * 0.03) * amp;
    pts.push([x + ux * s + px * off, y + uy * s + py * off]);
  }
  return pathFrom(pts);
}

/**
 * Un brazo de saguaro: sale casi horizontal (`out`, radianes sobre la horizontal), hace un
 * codo de radio `rho` y sube paralelo al tallo. `side` es ±1.
 */
function armPath(x: number, y: number, ux: number, uy: number, side: number, run: number, rho: number, out: number, rise: number, down = false): Path {
  const px = -uy * side, py = ux * side;
  const pts: [number, number][] = [];
  // en el marco (a: hacia el costado, b: hacia arriba)
  const put = (a: number, b: number) => pts.push([x + px * a + ux * b, y + py * a + uy * b]);
  const ca = Math.cos(out), sa = Math.sin(out);
  let a = 0, b = 0;
  for (let s = 0; s < run; s += 2) put(s * ca, s * sa);
  a = run * ca; b = run * sa;
  if (down) {
    // el brazo que dañó la helada: el codo gira hacia abajo y el brazo cuelga junto al tallo
    const turn = Math.PI / 2 + out;
    const steps = Math.max(3, Math.ceil((rho * turn) / 2));
    const cx = a + sa * rho, cy = b - ca * rho;
    for (let k = 0; k <= steps; k++) {
      const t = out - (turn * k) / steps;
      put(cx - Math.sin(t) * rho, cy + Math.cos(t) * rho);
    }
    a = cx + rho; b = cy;
    for (let s = 2; s <= rise; s += 2) put(a, b - s);
    return pathFrom(pts);
  }
  // el codo: el ángulo va de `out` a 90°
  const turn = Math.PI / 2 - out;
  const steps = Math.max(3, Math.ceil((rho * turn) / 2));
  // centro del círculo: a la izquierda de la dirección (hacia arriba)
  const cx = a - sa * rho, cy = b + ca * rho;
  for (let k = 0; k <= steps; k++) {
    const t = out + (turn * k) / steps;
    put(cx + Math.sin(t) * rho, cy - Math.cos(t) * rho);
  }
  a = cx + rho; b = cy;
  for (let s = 2; s <= rise; s += 2) put(a, b + s);
  return pathFrom(pts);
}

/** Lo que se va armando al crecer: el esqueleto, el cuerpo de cada nodo y las partes. */
class BodyBuilder {
  readonly b: SkeletonBuilder;
  readonly w: number[] = [];
  readonly clear: number[] = [];
  readonly parts: BodyPart[] = [];
  readonly pins: Pin[] = [];
  /** Lo que hay que esquivar, sin el borde donde nace (la tierra del macetero o el div). */
  private others: Box[];
  constructor(readonly ctx: GrowContext, readonly r: Rng) {
    // en el plano de su base: los brazos todavía no vienen hacia quien mira (tanda B)
    this.b = new SkeletonBuilder(ctx.z);
    const A = ctx.anchor;
    const same = (s: Box) => !!A && Math.abs(s.x - A.x) < 0.5 && Math.abs(s.y - A.y) < 0.5 && Math.abs(s.w - A.w) < 0.5 && Math.abs(s.h - A.h) < 0.5;
    this.others = ctx.solids.filter((s) => !same(s));
  }

  node(x: number, y: number, parent: number, birth: number, structural: number, w: number, clear = w, z = this.b.z0) {
    const i = this.b.node(x, y, parent, Math.max(0, Math.min(1, birth)), structural, 0, z);
    this.w[i] = w; this.clear[i] = clear;
    return i;
  }

  /** Una raíz clavada al borde, desplazada `off` px a lo largo de él. */
  root(off: number, w: number) {
    const { ctx } = this;
    const A = ctx.anchor;
    const edge = A ? (ctx.side % 2 === 0 ? A.w : A.h) : 0;
    const t = edge > 0 ? Math.max(0, Math.min(1, ctx.at + off / edge)) : ctx.at;
    const [x, y] = A ? edgePoint(A, ctx.side, t, 0) : [ctx.x - ctx.uy * off, ctx.y + ctx.ux * off];
    const i = this.node(x, y, -1, 0, Math.max(1, w), w, 0);
    this.pins.push({ node: i, side: ctx.side, t, off: 0 });
    return i;
  }

  /** Cuánto hay de ancho en el borde donde nace (la tierra de un macetero). */
  soil() {
    const A = this.ctx.anchor;
    return A ? (this.ctx.side % 2 === 0 ? A.w : A.h) : 200;
  }

  /** Alto sobre el borde del ancla: negativo es al costado o debajo de él. */
  private lift(x: number, y: number) {
    const A = this.ctx.anchor;
    if (!A) return 1e9;
    switch (this.ctx.side) {
      case 0: return A.y - y;
      case 1: return x - (A.x + A.w);
      case 2: return y - (A.y + A.h);
      default: return A.x - x;
    }
  }

  /**
   * ¿Cabe un cuerpo de medio ancho `pad` a lo largo de este tramo? Fuera de los divs, y del
   * ancla también, salvo por arriba: sobre la tierra se apoya.
   */
  free(x0: number, y0: number, x1: number, y1: number, pad: number) {
    // un tramo que arranca rozando una caja (justo a `pad` de ella, como la base de un barril
    // en una bandeja baja) y se aleja no choca: el cruce cerrado lo daría por choque
    for (const b of this.others) {
      const p0 = penetration(x0, y0, b, pad + 0.5);
      if (p0 > 0 ? penetration(x1, y1, b, pad + 0.5) > p0 : segmentHitsBox(x0, y0, x1, y1, b, pad)) return false;
    }
    const A = this.ctx.anchor, B = this.ctx.bounds;
    // el cuerpo entero dentro de la página, no solo el eje (si no, se corta en el borde). Solo
    // frena lo que va hacia el borde: un tallo que nace pegado a él igual sube (su vaivén
    // mueve décimas de px por paso; un brazo que sale de lado, más de uno)
    const e = 0.25;
    if ((x1 - pad < B.x && x1 < x0 - e) || (x1 + pad > B.x + B.w && x1 > x0 + e) || (y1 - pad < B.y && y1 < y0 - e)) return false;
    if (x1 < B.x || x1 > B.x + B.w || y1 < B.y) return false;
    if (A && this.lift(x1, y1) < 1 && penetration(x1, y1, A, pad) > 0) return false;
    return true;
  }

  /** Hasta dónde se puede seguir un camino con un cuerpo de medio ancho `pad`, desde `from`. */
  reach(P: Path, pad: number, from = 0) {
    for (let k = 1; k < P.s.length; k++) {
      if (P.s[k] <= from) continue;
      if (!this.free(P.x[k - 1], P.y[k - 1], P.x[k], P.y[k], pad)) return P.s[k - 1];
    }
    return P.s[P.s.length - 1];
  }

  part(kind: BodyPart["kind"], nodes: number[], o: Partial<BodyPart> = {}): BodyPart {
    const p: BodyPart = {
      kind, nodes, ribs: 0, depth: 0, phase: this.r() * Math.PI * 2, twist: 0, z: 0, facing: 0, width: 0, shade: 0, age: 0.5,
      crown: false, flowers: 0, fruits: 0, bloom: 0, seed: Math.floor(this.r() * 2 ** 31), ...o,
    };
    this.parts.push(p);
    return p;
  }

  /**
   * Un tallo con su cúpula, a lo largo de un camino, hasta donde quepa. `parent` es el nodo
   * del que sale (el tronco, para un brazo) o −1 para una raíz nueva en (P.x[0], P.y[0]).
   * `profile(s, L)` da el medio ancho; si no, una columna de radio R con la cúpula arriba.
   */
  stem(P: Path, R: number, parent: number, o: {
    from?: number; min?: number; b0: number; b1: number; part: Partial<BodyPart>; profile?: (s: number, L: number) => number; step?: number; structural?: number;
  }): BodyPart | null {
    let L = Math.min(P.s[P.s.length - 1], this.reach(P, R + 1, o.from ?? 0));
    if (L < (o.min ?? R * 2)) return null;
    const Rd = Math.min(R * 0.9, L * 0.45);
    const prof = o.profile ?? ((s: number, Lt: number) => {
      const d = s - (Lt - Rd);
      // la base se angosta un poco donde entra en la tierra; arriba, la cúpula
      // (en curva suave: con un quiebre en la pendiente, el tono de todas las caras saltaba a la
      // misma altura y quedaba una franja horizontal)
      const u = Math.min(1, s / Math.max(1, R * 1.6));
      const base = 0.9 + 0.1 * u * u * (3 - 2 * u);
      return d > 0 ? R * Math.sqrt(Math.max(0, 1 - (d / Rd) ** 2)) : R * base;
    });
    const step = o.step ?? Math.max(3, Math.min(12, R * 0.7));
    const ss: number[] = [];
    for (let s = step; s < L - Rd * 0.6; s += step) ss.push(s);
    for (const f of [0.6, 0.85, 1]) ss.push(L - Rd + Rd * f);
    const nodes: number[] = [];
    let prev = parent;
    if (prev < 0) {
      prev = this.node(P.x[0], P.y[0], -1, o.b0, o.structural ?? R, prof(0, L), 0, zAt(P, 0, this.b.z0));
      this.pins.push(this.pinAt(prev));
    }
    nodes.push(prev);
    for (const s of ss) {
      const [x, y] = at(P, s);
      const w = Math.max(R * 0.12, prof(s, L));
      prev = this.node(x, y, prev, o.b0 + (o.b1 - o.b0) * (s / L), o.structural ?? R, w, w, zAt(P, s, this.b.z0));
      nodes.push(prev);
    }
    return this.part("ribbed", nodes, o.part);
  }

  /** El clavo de una raíz que ya existe: en qué punto del borde está. */
  private pinAt(i: number): Pin {
    const { ctx } = this;
    const A = ctx.anchor;
    let t = ctx.at;
    if (A) t = ctx.side % 2 === 0 ? (this.b.x(i) - A.x) / A.w : (this.b.y(i) - A.y) / A.h;
    return { node: i, side: ctx.side, t: Math.max(0, Math.min(1, t)), off: 0 };
  }

  build(): Grown {
    const sk = this.b.build({ radius: "given" });
    sk.body = { w: Float32Array.from(this.w), clear: Float32Array.from(this.clear), parts: this.parts };
    return { skeleton: sk, pins: this.pins };
  }
}

/** Una parte de la base de la tierra: dónde nace en el borde. */
function basePoint(B: BodyBuilder, off: number): [number, number] {
  const { ctx } = B;
  const A = ctx.anchor;
  const edge = B.soil();
  const t = A && edge > 0 ? Math.max(0, Math.min(1, ctx.at + off / edge)) : ctx.at;
  return A ? edgePoint(A, ctx.side, t, 0) : [ctx.x - ctx.uy * off, ctx.y + ctx.ux * off];
}

/** Las opciones con sus valores por omisión, según la forma. */
interface Resolved {
  form: CactusForm; H: number; D: number; tall: number; ribs: number; depth: number; twist: number;
  arms: number | undefined; armsAt: [number, number]; armWidth: number; elbow: number; armRun: [number, number]; heads: number;
  segments: number; segment: number; flowers: number; fruits: number;
}

const FORM_DEFAULTS: Record<CactusForm, Omit<Resolved, "form" | "arms">> = {
  column: { H: 220, D: 34, tall: 1, ribs: 14, depth: 0.14, twist: 0, armsAt: [0.35, 0.65], armWidth: 0.75, elbow: 1.2, armRun: [0.3, 1.3], heads: 1, segments: 0, segment: 0, flowers: 0, fruits: 0 },
  candelabra: { H: 190, D: 18, tall: 1, ribs: 3, depth: 0.45, twist: 0.04, armsAt: [0.05, 0.4], armWidth: 0.92, elbow: 0.6, armRun: [0, 0.5], heads: 1, segments: 0, segment: 0, flowers: 0, fruits: 0 },
  globe: { H: 0, D: 56, tall: 0.9, ribs: 21, depth: 0.16, twist: 0.1, armsAt: [0, 0], armWidth: 0, elbow: 0, armRun: [0, 0], heads: 1, segments: 0, segment: 0, flowers: 0, fruits: 0 },
  pads: { H: 0, D: 0, tall: 1, ribs: 0, depth: 0, twist: 0, armsAt: [0, 0], armWidth: 0, elbow: 0, armRun: [0, 0], heads: 1, segments: 7, segment: 46, flowers: 0, fruits: 0 },
  hanging: { H: 0, D: 0, tall: 1, ribs: 0, depth: 0, twist: 0, armsAt: [0, 0], armWidth: 0, elbow: 0, armRun: [0, 0], heads: 7, segments: 44, segment: 14, flowers: 0, fruits: 0 },
};

/** Distancia de un punto a un tramo. */
function segDist(px: number, py: number, pz: number, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) {
  const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, L2 = dx * dx + dy * dy + dz * dz || 1e-9;
  const t = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy + (pz - z0) * dz) / L2));
  return Math.hypot(px - x0 - dx * t, py - y0 - dy * t, pz - z0 - dz * t);
}

/** Los tramos de un cuerpo ya puesto (en 3D), con su medio ancho: lo que un brazo nuevo no puede pisar. */
type Capsule = [number, number, number, number, number, number, number];

function capsules(B: BodyBuilder, p: BodyPart): Capsule[] {
  const out: Capsule[] = [];
  for (let k = 1; k < p.nodes.length; k++) {
    const a = p.nodes[k - 1], b = p.nodes[k];
    out.push([B.b.x(a), B.b.y(a), B.b.z(a), B.b.x(b), B.b.y(b), B.b.z(b), Math.max(B.w[a], B.w[b])]);
  }
  return out;
}

function clearOf(P: Path, pad: number, caps: Capsule[], from = 0, z0 = 0) {
  for (let k = 0; k < P.s.length; k += 2) {
    if (P.s[k] < from) continue;
    const z = P.z ? P.z[k] : z0;
    for (const c of caps) if (segDist(P.x[k], P.y[k], z, c[0], c[1], c[2], c[3], c[4], c[5]) < c[6] + pad + 1.5) return false;
  }
  return true;
}

/**
 * Columna (saguaro, quisco, viejito) o candelabro (E. trigona): uno o más tallos desde la
 * tierra, y brazos que salen de lado, hacen el codo y suben paralelos al tallo.
 */
function growColumn(B: BodyBuilder, o: Resolved) {
  const { ctx, r } = B;
  const { ux, uy } = ctx;
  const R = o.D / 2;
  const caps: Capsule[] = [];
  const soil = B.soil();
  // el azimut de la primera hija se sortea recién con ella: un cactus de un solo tallo sale igual que antes
  let ha = NaN;
  for (let h = 0; h < o.heads; h++) {
    // un tallo madre y, en una mata, otros más bajos y delgados alrededor (a 137,5° uno del otro:
    // delante, detrás y a los lados, no solo a izquierda y derecha)
    const main = h === 0;
    if (!main && Number.isNaN(ha)) ha = r() * Math.PI * 2;
    const a = main ? 0 : ha + h * 2.39996;
    const Rh = main ? R : R * range(r, 0.62, 0.85);
    const d = main ? 0 : Math.min(soil * 0.42 - Rh * 0.3, (R + Rh) * range(r, 0.8, 0.95) * Math.ceil(h / 2));
    const off = d * Math.cos(a), side = off >= 0 ? 1 : -1;
    const Hh = main ? o.H : o.H * range(r, 0.45, 0.8);
    const [bx, by] = basePoint(B, off);
    const P = straight(bx, by, ux, uy, Hh, (main ? 0 : side * 0.03 * Math.abs(Math.cos(a))) + gauss(r, 0.012), r);
    // las hijas de una mata, unas delante y otras detrás de la madre, sin pasar de la pared
    if (!main) { const z = Math.max((ctx.anchor?.back ?? 0) + 1 + Rh, B.b.z0 + d * Math.sin(a)); P.z = P.x.map(() => z); }
    if (!main && !clearOf(P, Rh * 0.6, caps, Rh)) continue;
    const trunk = B.stem(P, Rh, -1, {
      b0: h * 0.06, b1: 0.65 + h * 0.05,
      part: { ribs: o.ribs, depth: o.depth, twist: (o.twist * Math.PI * 2) / Math.max(1, Hh), z: main ? 0 : -0.5 - h * 0.01, shade: main ? 0 : 0.03, crown: true, flowers: main ? o.flowers : Math.floor(o.flowers / 2), fruits: main ? o.fruits : 0, bloom: h },
    });
    if (!trunk) continue;
    const mine = capsules(B, trunk);
    caps.push(...mine);
    if (!main) continue;

    // los brazos: aparecen con la altura (el saguaro echa el primero hacia los 3 m)
    const L = B.b.y(trunk.nodes[0]) - B.b.y(trunk.nodes[trunk.nodes.length - 1]);
    const want = o.arms ?? (o.form === "candelabra" ? 2 + Math.floor(r() * 3) : o.H < 150 ? 0 : Math.min(4, 1 + Math.floor(r() * 2 + o.H / 320)));
    let sideNext = r() < 0.5 ? -1 : 1;
    const armCaps: Capsule[] = [];
    let tries = 0, made = 0;
    while (made < want && tries < want * 6) {
      tries++;
      const f = range(r, o.armsAt[0], o.armsAt[1]);
      const sA = f * Math.abs(L);
      // el nodo del tallo más cercano a esa altura
      let k = 1;
      while (k < trunk.nodes.length - 1 && Math.hypot(B.b.x(trunk.nodes[k]) - bx, B.b.y(trunk.nodes[k]) - by) < sA) k++;
      const tn = trunk.nodes[k];
      const ra = Math.max(3, R * o.armWidth * range(r, 0.88, 1.08));
      const rho = Math.max(ra * 0.8, o.elbow * 2 * ra * range(r, 0.85, 1.15));
      // el brazo sube a una distancia del tallo: el codo lo deja paralelo, sin tocarlo
      const run = R + ra * range(r, o.armRun[0], o.armRun[1]);
      const out = o.form === "candelabra" ? range(r, 0.05, 0.35) : range(r, 0, 0.45);
      const left = Math.abs(L) - sA;
      // los brazos del saguaro quedan casi siempre más bajos que el tallo; los del candelabro, parejos
      const rise = left * (o.form === "candelabra" ? range(r, 0.55, 1.0) : range(r, 0.25, 0.7)) + ra;
      // de vez en cuando, en un saguaro grande, un brazo caído por la helada (referencias §2)
      const frost = o.form === "column" && want >= 2 && made === want - 1 && f > 0.5 && r() < 0.22;
      const P2 = frost
        ? armPath(B.b.x(tn), B.b.y(tn), ux, uy, sideNext, run, rho * 0.8, range(r, 0.1, 0.3), sA * range(r, 0.3, 0.55), true)
        : armPath(B.b.x(tn), B.b.y(tn), ux, uy, sideNext, run, rho, out, rise);
      // en 3D el brazo sale en azimut, a cualquier lado: hacia quien mira (se ve corto), de
      // costado o hacia atrás, sin pasar detrás de la pared
      const tz = B.b.z(tn), zmin = (ctx.anchor?.back ?? 0) + 1;
      let latMax = 1;
      for (let k = 0; k < P2.s.length; k++) latMax = Math.max(latMax, Math.abs((P2.x[k] - B.b.x(tn)) * -uy + (P2.y[k] - B.b.y(tn)) * ux));
      let phi = range(r, -1.35, 1.35);
      if (phi < 0) phi = -Math.min(-phi, Math.asin(Math.max(0, Math.min(1, (tz - zmin - ra) / latMax))));
      const P3 = swing(P2, B.b.x(tn), B.b.y(tn), tz, -uy, ux, phi);
      // un brazo no pisa a otro (el de abajo sube por donde pasa el de arriba)
      if (!clearOf(P3, ra, armCaps, R, tz)) { sideNext = -sideNext; continue; }
      const arm = B.stem(P3, ra, tn, {
        from: R, min: run + rho + ra * 2.5, b0: B.b.birthOf(tn) + 0.05, b1: Math.min(1, B.b.birthOf(tn) + 0.45),
        part: {
          ribs: o.ribs <= 4 ? o.ribs : Math.max(8, Math.round(o.ribs * 0.85)), depth: o.depth,
          twist: (o.twist * Math.PI * 2) / Math.max(1, rise), z: -1 - made * 0.01, shade: frost ? 0.06 : 0.03, crown: !frost,
          flowers: frost ? 0 : Math.floor(o.flowers * 0.6), fruits: frost ? 0 : Math.floor(o.fruits * 0.6), bloom: made + 1,
        },
      });
      sideNext = -sideNext;
      if (!arm) continue;
      armCaps.push(...capsules(B, arm).slice(1));
      made++;
    }
  }
}

/** Un globo: un elipsoide achatado arriba (superelipse), con la base hundida en la tierra. */
function globeProfile(R: number, p: number) {
  const b0 = 0.55;
  const cr = Math.pow(1 - Math.pow(b0, p), 1 / p);
  return (s: number, L: number) => {
    const a = L / (1 + cr), c = cr * a;
    const q = Math.min(1, Math.abs((s - c) / a));
    return R * Math.pow(1 - Math.pow(q, p), 1 / p);
  };
}

/** Globos (barril, Copiapoa, Mammillaria): una cabeza o una mata de cabezas de tamaños distintos. */
function growGlobe(B: BodyBuilder, o: Resolved) {
  const { ctx, r } = B;
  const R = o.D / 2;
  const soil = B.soil();
  // las hijas, alrededor de la madre (a 137,5° una de la siguiente), cada una pegada a las que
  // ya están y sin encimarse; en un macetero, dentro de la tierra (o asomando apenas por el borde)
  const z0 = B.b.z0, zmin = (ctx.anchor?.back ?? 0) + 1;
  const heads: { off: number; dz: number; R: number }[] = [{ off: 0, dz: 0, R }];
  const ha = o.heads > 1 ? r() * Math.PI * 2 : 0;
  for (let h = 1; h < o.heads; h++) {
    const Rh = R * range(r, 0.36, 0.75), a = ha + h * 2.39996, ca = Math.cos(a), sa = Math.sin(a);
    let d = R + Rh * range(r, 0.55, 0.85);
    for (let q = 0; q < 12 && heads.some((o2) => Math.hypot(d * ca - o2.off, d * sa - o2.dz) < (o2.R + Rh) * 0.82); q++) d += Rh * 0.3;
    if (d > soil / 2 - Rh * 0.15) continue;
    heads.push({ off: d * ca, dz: Math.max(zmin + Rh - z0, d * sa), R: Rh });
  }
  heads.forEach((hd, k) => {
    const main = k === 0;
    const H = o.tall * 2 * hd.R * (main ? 1 : range(r, 0.85, 1.1));
    const [bx, by] = basePoint(B, hd.off);
    const out = Math.hypot(hd.off, hd.dz) || 1;
    const P = straight(bx, by, ctx.ux, ctx.uy, H, main ? gauss(r, 0.02) : (hd.off / out) * range(r, 0.04, 0.12), r);
    if (!main) { const z = z0 + hd.dz; P.z = P.x.map(() => z); }
    B.stem(P, hd.R, -1, {
      profile: globeProfile(hd.R, o.tall > 1.15 ? 3 : 2.4), step: Math.max(2.5, H / 12), min: hd.R * 0.8,
      b0: k * 0.07, b1: 0.6 + k * 0.04,
      part: {
        ribs: main ? o.ribs : Math.max(o.ribs ? 8 : 0, Math.round(o.ribs * 0.8)), depth: o.depth, twist: (o.twist * Math.PI * 2) / Math.max(1, H),
        z: main ? 0 : (r() < 0.5 ? -1 : 1) * (1 - hd.R / R), shade: 0, crown: true,
        flowers: main ? o.flowers : Math.round(o.flowers * hd.R / R), fruits: main ? o.fruits : 0, bloom: k,
      },
    });
  });
}

/**
 * Paletas (Opuntia) o eslabones (Schlumbergera): segmentos planos encadenados. Cada uno
 * nace del canto de arriba del anterior, con su giro; la unión es delgada y cede, el
 * segmento no. En las paletas las hijas suben en abanico; en los eslabones, la cadena se
 * arquea hacia afuera y cuelga del macetero.
 */
function growFlat(B: BodyBuilder, o: Resolved, hanging: boolean) {
  const { ctx, r } = B;
  const { ux, uy } = ctx;
  const aspect = hanging ? 0.72 : 0.62;
  const soil = B.soil();
  const up: V3 = [ux, uy, 0], lat: V3 = [-uy, ux, 0];
  const zMin = (ctx.anchor?.back ?? 0) + 1, z0 = B.b.z0;
  // en 3D: cada segmento crece en un plano vertical, inclinado `ang` desde arriba hacia su costado
  // `W` (horizontal). Las paletas hijas nacen del canto de la madre y se abren en el plano de ella
  // (su ancho, girado `facing` como lo dibuja body3d); las cadenas de eslabones, cada una en su
  // azimut alrededor del macetero. Antes, todo en el plano de la página
  const dir = (a: number, W: V3): V3 => [up[0] * Math.cos(a) + W[0] * Math.sin(a), up[1] * Math.cos(a) + W[1] * Math.sin(a), W[2] * Math.sin(a)];
  /** El ancho de una paleta de eje `T` girada `f` (el marco de body3d: e1 cos − e2 sen). */
  const widthOf = (T: V3, f: number): V3 => {
    let e2: V3 = [-T[2] * T[0], -T[2] * T[1], 1 - T[2] * T[2]];
    const l = Math.hypot(e2[0], e2[1], e2[2]);
    e2 = l > 1e-3 ? [e2[0] / l, e2[1] / l, e2[2] / l] : [0, 0, 1];
    const e1: V3 = [e2[1] * T[2] - e2[2] * T[1], e2[2] * T[0] - e2[0] * T[2], e2[0] * T[1] - e2[1] * T[0]];
    return [Math.cos(f) * e1[0] - Math.sin(f) * e2[0], Math.cos(f) * e1[1] - Math.sin(f) * e2[1], Math.cos(f) * e1[2] - Math.sin(f) * e2[2]];
  };
  /** Lo horizontal de una dirección, unitario (o el costado de la página si no tiene). */
  const flatOf = (v: V3): V3 => {
    const k = v[0] * up[0] + v[1] * up[1];
    const h: V3 = [v[0] - k * up[0], v[1] - k * up[1], v[2]], l = Math.hypot(h[0], h[1], h[2]);
    return l > 1e-3 ? [h[0] / l, h[1] / l, h[2] / l] : lat;
  };
  interface Seg { parent: number; from: number; x: number; y: number; z: number; ang: number; W: V3; L: number; gen: number; dz: number; facing: number }
  interface Placed { mx: number; my: number; mz: number; x: number; y: number; z: number; tx: number; ty: number; tz: number; L: number; ang: number; W: V3; T3: V3; facing: number; T: number; part: BodyPart; kids: number; gen: number; dz: number }
  const placed: Placed[] = [];
  const queue: Seg[] = [];
  const roots = o.heads;
  const a0 = r() * Math.PI * 2, spread = Math.min(soil * (hanging ? 0.7 : 0.5), hanging ? 64 : 40);
  for (let k = 0; k < roots; k++) {
    // en la tierra, en un disco (Vogel); cada raíz se inclina hacia afuera de la mata
    const rho = roots === 1 ? Math.abs(gauss(r, 2)) : (spread / 2) * Math.sqrt((k + 0.5) / roots), a = roots === 1 ? r() * Math.PI * 2 : a0 + k * 2.39996;
    const off = rho * Math.cos(a);
    const [x, y] = basePoint(B, off);
    const W: V3 = [lat[0] * Math.cos(a), lat[1] * Math.cos(a), Math.sin(a)];
    const ang = hanging ? range(r, 0.2, 0.6) : gauss(r, 0.12) + (roots > 1 ? 0.2 : 0);
    const facing = hanging ? gauss(r, 0.5) : range(r, -1.1, 1.1);
    queue.push({ parent: -1, from: -1, x, y, z: z0 + rho * Math.sin(a), ang, W, L: o.segment * (hanging ? range(r, 0.85, 1.1) : 1), gen: 0, dz: gauss(r, 0.3), facing });
  }
  const maxGen = hanging ? 9 : 5;
  /** Una hija: del canto de arriba (paleta) o de la punta (eslabón). `fork` es su lado en una horqueta. */
  const spawn = (p: Placed, k: number, fork: number) => {
    const sd = fork || (r() < 0.5 ? -1 : 1);
    let cAng: number, bx: number, by: number, bz: number, W: V3;
    if (hanging) {
      // la cadena se arquea hacia afuera y abajo por su peso, en su plano (que se tuerce apenas);
      // en una horqueta, las dos se abren
      cAng = Math.min(2.95, p.ang + range(r, 0.3, 0.58) + fork * 0.28);
      const tw = gauss(r, 0.2) + fork * 0.3, c = Math.cos(tw), sn = Math.sin(tw);
      // girar W alrededor de arriba: hacia el costado de la página o hacia quien mira
      const wl = p.W[0] * lat[0] + p.W[1] * lat[1], wz = p.W[2];
      W = [lat[0] * (wl * c - wz * sn), lat[1] * (wl * c - wz * sn), wl * sn + wz * c];
      bx = p.tx; by = p.ty; bz = p.tz;
    } else {
      const u = range(r, 0.8, 0.94);
      // el punto del canto de la madre, en su ancho (que en 3D va hacia donde la gira `facing`)
      const Wd = widthOf(p.T3, p.facing);
      const a = sd * ((p.L * aspect) / 2) * 0.85 * range(r, 0.25, 0.65);
      bx = p.x + p.T3[0] * p.L * u + Wd[0] * a; by = p.y + p.T3[1] * p.L * u + Wd[1] * a; bz = p.z + p.T3[2] * p.L * u + Wd[2] * a;
      // en abanico, en el plano de la madre; de vez en cuando una que sigue casi derecha
      W = flatOf(Wd);
      const lean = Math.atan2(p.T3[0] * W[0] + p.T3[1] * W[1] + p.T3[2] * W[2], p.T3[0] * up[0] + p.T3[1] * up[1]);
      cAng = r() < 0.15 ? lean * 0.5 + gauss(r, 0.1) : lean * 0.4 + sd * range(r, 0.2, 0.85);
    }
    queue.push({
      parent: p.T, from: k, x: bx, y: by, z: bz, ang: cAng, W,
      // una paleta hija madura casi del tamaño de la madre: las de una tuna son parejas, apenas
      // menores arriba. Encadenar 0,7–0,9 por generación la volvía una culebra que se afina
      L: hanging ? p.L * range(r, 0.9, 1.08) : o.segment * range(r, 0.8, 1) * Math.max(0.74, 1 - 0.055 * (p.gen + 1)), gen: p.gen + 1,
      dz: p.dz + (r() < 0.5 ? 1 : -1) * range(r, 0.3, 0.7), facing: hanging ? gauss(r, 0.55) : p.facing * 0.3 + gauss(r, 0.7),
    });
  };
  let made = 0, refills = 0;
  while (made < o.segments) {
    if (!queue.length) {
      // si todas las hijas toparon, otra paleta echa una más (hasta un límite)
      const open = placed.filter((p) => p.gen < maxGen && p.kids < 3);
      if (!open.length || refills++ > o.segments * 3) break;
      const p = open[Math.floor(r() * open.length)];
      spawn(p, placed.indexOf(p), 0);
      continue;
    }
    // primero las de menos generación: la planta crece pareja
    queue.sort((a, b) => a.gen - b.gen);
    const q = queue.shift()!;
    const facing = Math.max(-1.3, Math.min(1.3, q.facing));
    const hw = (q.L * aspect) / 2;
    const vis = hw * Math.max(Math.abs(Math.cos(facing)), 0.15);
    // si no cabe, el eslabón prueba arquearse menos; la paleta, inclinarse menos
    let ok = false, ang = q.ang, d: V3 = up;
    const tries = hanging ? [q.ang, q.ang - 0.35, q.ang - 0.7] : [q.ang, q.ang * 0.5, q.ang + gauss(r, 0.5)];
    let tx = 0, ty = 0, tz = 0, mx = 0, my = 0, mz = 0;
    for (const a of tries) {
      d = dir(a, q.W);
      tx = q.x + d[0] * q.L; ty = q.y + d[1] * q.L; tz = q.z + d[2] * q.L;
      mx = q.x + d[0] * q.L * 0.5; my = q.y + d[1] * q.L * 0.5; mz = q.z + d[2] * q.L * 0.5;
      // nada detrás de la pared, contando el ancho que el giro pone en z
      if (Math.min(q.z, tz) < zMin + hw * Math.abs(Math.sin(facing)) + hw * 0.16) continue;
      const sx = q.x + d[0] * q.L * 0.3, sy = q.y + d[1] * q.L * 0.3;
      if (!B.free(sx, sy, tx, ty, vis * 0.85)) continue;
      // la flor de la punta tampoco se sale de la página (en un eslabón es casi el doble de ancha que él)
      const fm = q.L * aspect * (hanging ? 1.9 : 0.8), page = ctx.bounds;
      if (tx - fm < page.x || tx + fm > page.x + page.w) continue;
      // que no se encime demasiado con lo ya puesto (la madre no cuenta: su hija nace de su canto)
      if (placed.some((p, k) => k !== q.from && Math.hypot(p.mx - mx, p.my - my, p.mz - mz) < (p.L + q.L) * (hanging ? 0.2 : 0.34))) continue;
      ok = true; ang = a;
      break;
    }
    if (!ok) continue;
    const birth = Math.min(0.92, q.gen * (hanging ? 0.1 : 0.18));
    // la unión: un tramo corto en la dirección de la hija. Con largo cero no tendría
    // dirección, y el viento no sabría hacia dónde girarla
    const J = q.parent < 0
      ? B.node(q.x, q.y, -1, 0, 1, 1.5, 0, q.z)
      : B.node(q.x + d[0] * 1.5, q.y + d[1] * 1.5, q.parent, birth, 0.7, 1.5, 1, q.z + d[2] * 1.5);
    if (q.parent < 0) B.pins.push({ node: J, side: ctx.side, t: ctx.anchor ? (ctx.side % 2 === 0 ? (q.x - ctx.anchor.x) / ctx.anchor.w : (q.y - ctx.anchor.y) / ctx.anchor.h) : ctx.at, off: 0 });
    const M = B.node(mx, my, J, birth + 0.04, 4, vis, vis * 0.9, mz);
    const T = B.node(tx, ty, M, birth + 0.08, 4, vis * 0.5, vis * 0.45, tz);
    const part = B.part(hanging ? "link" : "pad", [J, M, T], {
      width: q.L * aspect, facing, z: q.dz, age: 0, shade: q.dz < 0 ? 0.025 : 0,
    });
    if (q.from >= 0) placed[q.from].kids++;
    const self: Placed = { mx, my, mz, x: q.x, y: q.y, z: q.z, tx, ty, tz, L: q.L, ang, W: q.W, T3: d, facing, T, part, kids: 0, gen: q.gen, dz: q.dz };
    placed.push(self);
    made++;
    if (q.gen >= maxGen) continue;
    const n = hanging ? (r() < 0.3 ? 2 : 1) : r() < 0.55 ? 2 : 1;
    for (let c = 0; c < n; c++) spawn(self, placed.length - 1, n === 2 ? (c === 0 ? -1 : 1) : 0);
  }
  // edad: las primeras, viejas (leñosas en una Opuntia grande); las de la punta, nuevas
  const top = placed.reduce((m, p) => Math.max(m, p.gen), 0);
  for (const p of placed) p.part.age = top ? 1 - p.gen / top : 0.5;
  if (!hanging && placed.length < 9) for (const p of placed) p.part.age = Math.min(p.part.age, 0.55);
  // flores y frutos en las de la punta (las paletas de 1 o 2 años son las que florecen)
  const tips = placed.filter((p) => p.kids === 0 || p.gen === top).sort(() => r() - 0.5);
  let fl = o.flowers, fr = o.fruits;
  for (const p of tips) {
    if (fl <= 0 && fr <= 0) break;
    if (hanging) { if (fl > 0) { p.part.flowers = 1; fl--; } continue; }
    const k = 1 + Math.floor(r() * 2);
    if (fl > 0) { p.part.flowers = Math.min(k, fl); fl -= p.part.flowers; } else { p.part.fruits = Math.min(k + 1, fr); fr -= p.part.fruits; }
    p.part.bloom = Math.floor(r() * 2);
  }
}

/** Un cactus de cualquier forma. Los de nombre (saguaro, opuntia…) son este con sus números. */
export function cactus(o: CactusOptions = {}): Species {
  const form = o.form ?? "column";
  const d = FORM_DEFAULTS[form];
  const R: Resolved = {
    form, H: o.height ?? d.H, D: o.width ?? d.D, tall: o.tall ?? d.tall, ribs: o.ribs ?? d.ribs, depth: o.depth ?? d.depth,
    twist: o.twist ?? d.twist, arms: o.arms, armsAt: o.armsAt ?? d.armsAt, armWidth: o.armWidth ?? d.armWidth, elbow: o.elbow ?? d.elbow, armRun: o.armRun ?? d.armRun,
    heads: o.heads ?? d.heads, segments: o.segments ?? d.segments, segment: o.segment ?? d.segment, flowers: o.flowers ?? d.flowers, fruits: o.fruits ?? d.fruits,
  };
  const tone: CactusTone = o.tone ?? (form === "globe" ? "barrel" : form === "pads" ? "opuntia" : form === "hanging" ? "schlumbergera" : form === "candelabra" ? "trigona" : "saguaro");
  const style: BodyStyle = { ...DEFAULT_BODY_STYLE, ...o.style };
  const reach = form === "pads" ? R.segment * 6 : form === "hanging" ? R.segment * 10 : form === "globe" ? R.D * (1 + R.heads * 0.6) : R.H + R.D * 3 + 30;
  const flat = form === "pads" || form === "hanging";
  // la base, a una profundidad que deja el cuerpo delante de la pared (y algo de lugar a los
  // brazos que van hacia atrás)
  const depth = form === "globe" ? R.D / 2 + 2 : flat ? R.segment * 0.4 + 2 : R.D * 0.8 + 4;
  return {
    kind: "cactus",
    reach,
    depth,
    // casi rígidos: un columnar gira unas centésimas de radián con viento sostenido; en las
    // paletas y los eslabones cede la unión (su grosor estructural es el más delgado)
    bend: { ...DEFAULT_BEND, bend: form === "hanging" ? 0.35 : form === "pads" ? 0.08 : 0.025, sway: flat ? 4.5 : 7, swayTrunk: flat ? 3 : 4, damping: 0.45, stiffness: flat ? 2 : 1, ...o.bend },
    leaf: { ...DEFAULT_LEAF },
    look: (p: Palette) => ({
      stems: [p.stem], leaves: p.leaves, flowers: p.flowers, pollen: p.pollen,
      leaf: LEAVES.elliptic as LeafSpec,
      body: { style, colors: colorsFor(p, tone, o.colors) },
    }),
    grow(ctx: GrowContext): Grown {
      const B = new BodyBuilder(ctx, ctx.rng);
      if (form === "globe") growGlobe(B, R);
      else if (flat) growFlat(B, R, form === "hanging");
      else growColumn(B, R);
      // si nada cupo, al menos la raíz: un esqueleto vacío no tiene ancla
      if (B.b.count === 0) { const [x, y] = basePoint(B, 0); B.node(x, y, -1, 0, 1, 0, 0); B.pins.push({ node: 0, side: ctx.side, t: ctx.at, off: 0 }); }
      return B.build();
    },
  };
}

/* — Los cactus con nombre. Cada número sale de la referencia (§2 y §3), pasado a px: lo que
   importa son las proporciones (alto/diámetro, espina/diámetro, costillas). — */

const preset = (base: CactusOptions) => (o: CactusOptions = {}) =>
  cactus({ ...base, ...o, style: { ...base.style, ...o.style }, colors: { ...base.colors, ...o.colors } });

/** Saguaro (Carnegiea gigantea): columna de 12 a 30 costillas; los brazos salen casi horizontales, hacen el codo y suben en Y. */
export const saguaro = preset({
  form: "column", tone: "saguaro", height: 260, width: 40, ribs: 16, depth: 0.12, armsAt: [0.38, 0.66], armWidth: 0.74, elbow: 1.2,
  style: { areole: 6, radial: 5, radialLength: 2.6, central: 1, centralLength: 3.8, spineWidth: 0.5, wool: 0.75, flower: 0.55 },
});

/** Quisco (Leucostele chiloensis): columnas más delgadas que suben casi pegadas desde abajo; la espina central llega a la mitad del diámetro. */
export const quisco = (o: CactusOptions = {}) => {
  const D = o.width ?? 28, H = o.height ?? 200;
  return preset({
    form: "column", tone: "quisco", height: H, width: D, ribs: 13, depth: 0.16, armsAt: [0.04, 0.3], armWidth: 0.86, elbow: 0.8, armRun: [0.4, 1.1],
    arms: H >= 140 ? 3 : H >= 90 ? 1 : 0,
    style: { areole: 7, radial: 7, radialLength: 4, central: 1, centralLength: D * 0.45, spineWidth: 0.6, flower: 0.9 },
  })(o);
};

/** Viejito (Cephalocereus senilis): columnas de muchas costillas bajas, tapadas por pelo blanco que la base pierde. */
export const oldMan = preset({
  form: "column", tone: "oldMan", height: 150, width: 30, ribs: 24, depth: 0.05, arms: 0, heads: 2,
  style: { areole: 5, radial: 2, radialLength: 3, central: 2, centralLength: 4, spineWidth: 0.5, wool: 0.9, hair: 0.95, grooves: false },
});

/** Barril dorado (Echinocactus grusonii): globo de 21 a 35 costillas marcadas, espinas doradas y corona de lana amarilla. */
export const barrel = preset({
  form: "globe", tone: "barrel", width: 64, tall: 0.85, ribs: 23, depth: 0.2,
  style: { areole: 6.5, radial: 8, radialLength: 6, central: 3, centralLength: 8, spineWidth: 0.7, wool: 1.2, flower: 0.32 },
});

/** Mammillaria (hahniana, bocasana): mata de cabezas sin costillas, tubérculos en espiral, pelo blanco y una corona de flores. */
export const mammillaria = preset({
  form: "globe", tone: "mammillaria", width: 34, tall: 0.82, ribs: 0, depth: 0, heads: 5, flowers: 9,
  style: { tubercles: true, areole: 4.2, radial: 14, radialLength: 2.8, central: 1, centralLength: 3, spineWidth: 0.45, wool: 0.8, flower: 0.38, grooves: false },
});

/** Copiapoa cinerea: el cuerpo gris tiza (cera) con espinas negras, el contraste más fuerte de la familia. */
export const copiapoa = preset({
  form: "globe", tone: "copiapoa", width: 44, tall: 1.3, ribs: 16, depth: 0.13, heads: 2, flowers: 2,
  style: { areole: 6, radial: 3, radialLength: 3, central: 2, centralLength: 6, spineWidth: 0.9, wool: 1.2, flower: 0.4 },
});

/** Opuntia (tuna): paletas obovadas encadenadas, areolas en quincunce con gloquidios y tunas en el canto. */
export const opuntia = preset({
  form: "pads", tone: "opuntia", segment: 44, segments: 8, fruits: 4,
  style: { areole: 7, radial: 0, radialLength: 6, central: 0, wool: 0.9, glochids: true, spineWidth: 0.7, flower: 0.42 },
});

/** Euphorbia trigona (no es cactus): tallos de tres costillas aladas, erguidos y apretados, con la V clara y hojitas arriba. */
export const trigona = preset({
  form: "candelabra", tone: "trigona", height: 180, width: 18, ribs: 3, depth: 0.45, twist: 0.03,
  style: { segment: 24, chevrons: true, leaves: 9, areole: 4, radial: 2, radialLength: 2, central: 0, wool: 0.45, spineWidth: 0.6 },
});

/** Schlumbergera (cactus de Navidad): cadenas de eslabones planos que se arquean y cuelgan del macetero, con flores en las puntas. */
export const schlumbergera = preset({
  form: "hanging", tone: "schlumbergera", segment: 14, segments: 40, heads: 5, flowers: 6,
  style: { teeth: 1, flower: 1.8, areole: 0, wool: 0, radial: 0, central: 0 },
});
