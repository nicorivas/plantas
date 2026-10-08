/* La corteza: lo que hace que un tronco se lea como roble, abedul o plátano.
 *
 * Se construye una vez por planta, cuando crece, en coordenadas locales de cada segmento
 * grueso (u a lo largo, v de través), y en cada cuadro solo se estampa con la
 * transformación del segmento: el tronco se mece y la corteza va con él, sin rehacer
 * nada. La regla, de Lefebvre y Neyret (2002): el árbol engorda y la corteza vieja se
 * estira y se raja, así que las marcas son anchas y largas abajo, finas arriba, y no hay
 * en las ramitas.
 *
 * El tronco se ve de perfil, como un cilindro: las marcas se reparten por el ángulo
 * alrededor del eje y se proyectan, así que cerca del borde se juntan y se angostan.
 * Esa compresión es lo que le da volumen sin un solo degradado.
 */

import { mix } from "../core/color";
import { rng, gauss, range, type Rng } from "../core/rng";
import type { Skeleton } from "../skeleton";
import type { BarkLook, Palette } from "../species/types";

/** Familias de corteza (referencias/arboles-y-tallos.md, §3). */
export type BarkPattern = "fissured" | "plates" | "patches" | "lenticels" | "smooth" | "twisted" | "fibrous" | "strips";

export interface BarkSpec {
  name: string;
  pattern: BarkPattern;
  /** Tamaño de las marcas, en diámetros del tronco (D). */
  scale: number;
  /** Marcas por unidad de superficie: 1 es lo normal de la familia. */
  density: number;
  /** Ensanche de la base (`Flare` de Weber y Penn): en el suelo, 1 + flare veces el tronco. */
  flare: number;
  /** Contrafuertes: 0 ninguno; 1, los de una ceiba o una secuoya. */
  buttress: number;
  /** Fracción del alto, desde el suelo, con el color del pie (el negro del abedul). */
  foot?: number;
  /** El tronco cambia de color hacia la copa (pino silvestre: pardo abajo, rojizo arriba). */
  top?: number;
  /** Bajo esta fracción del alto la corteza es áspera y fisurada; arriba, la de la familia (eucalipto). */
  stocking?: number;
}

/** Colores de una corteza, ya resueltos contra la paleta. */
export interface BarkColors {
  base: string;
  /** Fisuras, lenticelas, grietas entre placas. */
  dark: string;
  /** Crestas, placas, parches recién expuestos. */
  light: string;
  /** Un segundo color de parches (crema del plátano, canela del eucalipto). */
  alt?: string;
  /** El pie del tronco, si es de otro color. */
  foot?: string;
  /** Hacia la copa. */
  top?: string;
}

const bark = (name: string, pattern: BarkPattern, o: Partial<BarkSpec> = {}): BarkSpec =>
  ({ name, pattern, scale: 1, density: 1, flare: 0.7, buttress: 0, ...o });

/** Las cortezas incluidas. La escala y la densidad salen de la tabla de la referencia (§3). */
export const BARKS = {
  /** Roble: surcos verticales profundos entre crestas largas. */
  oak: bark("oak", "fissured", { scale: 1.6, density: 1.1, flare: 1.0 }),
  /** Abedul: blanco con lenticelas horizontales, rombos oscuros y la base negra. */
  birch: bark("birch", "lenticels", { scale: 0.6, density: 1.1, flare: 0.5, foot: 0.12 }),
  /** Pino silvestre: placas que se rajan, pardo abajo y rojizo hacia la copa. */
  pine: bark("pine", "plates", { scale: 0.45, density: 1, flare: 0.6, top: 0.45 }),
  /** Pino piñonero: placas grandes pardo rojizas, negro entre ellas. */
  stonePine: bark("stonePine", "plates", { scale: 0.6, density: 1, flare: 0.7 }),
  /** Plátano oriental: se descascara en parches oliva, crema y gris. */
  plane: bark("plane", "patches", { scale: 0.65, density: 1, flare: 0.8 }),
  /** Eucalipto: liso, con tiras que cuelgan y manchas canela; una «media» áspera abajo. */
  eucalyptus: bark("eucalyptus", "strips", { scale: 3, density: 1, flare: 0.8, stocking: 0.12 }),
  /** Olivo: surcos que giran en hélice con el tronco, nudos y huecos. */
  olive: bark("olive", "twisted", { scale: 1.2, density: 1.1, flare: 1.1 }),
  /** Haya: lisa y gris, con rayitas horizontales raras. */
  beech: bark("beech", "smooth", { scale: 0.3, density: 0.6, flare: 0.8 }),
  /** Ficus: liso y pálido, lenticelas en filas, contrafuertes. */
  ficus: bark("ficus", "lenticels", { scale: 0.35, density: 0.7, flare: 1.0, buttress: 0.6 }),
  /** Araucaria: placas casi hexagonales gris oscuro. */
  araucaria: bark("araucaria", "plates", { scale: 0.32, density: 1, flare: 0.6 }),
  /** Secuoya: fibrosa, crestas y surcos verticales anchos, base muy ensanchada. */
  sequoia: bark("sequoia", "fibrous", { scale: 2.4, density: 1.2, flare: 1.4, buttress: 0.9 }),
  /** Alerce (Fitzroya): rojiza, surcada, se suelta en tiras. */
  alerce: bark("alerce", "fibrous", { scale: 2.6, density: 1, flare: 1.0, buttress: 0.3 }),
  /** Quillay: gris oscuro, gruesa, rasgada a lo largo. */
  quillay: bark("quillay", "fissured", { scale: 2, density: 0.9, flare: 0.9 }),
  /** Ciprés: delgada, gris parda, fibrosa en tiras finas. */
  cypress: bark("cypress", "fibrous", { scale: 1.8, density: 0.8, flare: 0.5 }),
  /** Peumo: delgada, verdosa a parda, grietas cortas. */
  peumo: bark("peumo", "smooth", { scale: 0.5, density: 1.4, flare: 0.8 }),
} satisfies Record<string, BarkSpec>;

export type BarkName = keyof typeof BARKS;

export function resolveBark(b: BarkSpec | BarkName | undefined, fallback: BarkName): BarkSpec {
  if (!b) return BARKS[fallback];
  return typeof b === "string" ? BARKS[b] : b;
}

/* ─── la geometría ─────────────────────────────────────────────────────────── */

/** Bajo este radio (px) no hay corteza: en una ramita no se vería. */
export const BARK_MIN_R = 2.2;

/**
 * Una capa de corteza: un color y, por cada segmento que la lleva, sus polígonos en
 * coordenadas del segmento. Cada polígono es [n, u0, v0, u1, v1, …].
 */
export interface BarkLayer {
  color: string;
  /**
   * Nodo de cada tramo: el primer segmento de una cadena de hasta CHUNK segmentos de la
   * misma rama, en cuyo marco van los polígonos de toda la cadena. Un tramo grueso casi
   * no se dobla, así que estamparlo entero con la transformación de su primer segmento
   * se ve igual y cuesta una fracción.
   */
  segs: number[];
  /** El último segmento de cada tramo: el tramo aparece cuando ese ya creció. */
  ends: number[];
  polys: number[][];
}

/** Segmentos por tramo. */
const CHUNK = 6;

export interface BarkData {
  layers: BarkLayer[];
}

export interface BarkInput {
  sk: Skeleton;
  spec: BarkSpec;
  colors: BarkColors;
  /** El color de cada tono de tallo, para los collares. */
  stems: string[];
  /** Hacia dónde crece la planta (unitario). */
  ux: number;
  uy: number;
  seed: number;
  /** Sombra y luz de los lados: dependen del fondo. */
  shade: string;
  shine: string;
}

/**
 * Construye la corteza de una planta. Determinista: la misma planta y la misma semilla
 * dan las mismas marcas.
 */
export function buildBark(o: BarkInput): BarkData {
  const { sk, spec, colors } = o;
  const r = rng(o.seed);
  const { parent, x, y, radius } = sk;
  const n = sk.count;
  // capas por orden de pintado: volumen, pie y collares, sombra del pie, marcas claras, oscuras
  const layers = new Map<string, Map<number, number[]>>();
  const add = (color: string, seg: number, poly: number[], z = -1) => {
    if (z < 0) z = color === o.shade || color === o.shine ? 0 : color === colors.dark || color === colors.foot ? 4 : 3;
    const key = z + "|" + color;
    let L = layers.get(key);
    if (!L) layers.set(key, (L = new Map()));
    let a = L.get(seg);
    if (!a) L.set(seg, (a = []));
    // todos con el mismo sentido de giro: una capa se rellena con la regla no nula, y dos
    // polígonos que se solapan girando al revés se anulan y dejan un hueco (el pie con una
    // aleta del lado izquierdo quedaba hueco)
    let area = 0;
    for (let k = 0, m = poly.length; k < m; k += 2) {
      const j = (k + 2) % m;
      area += poly[k] * poly[j + 1] - poly[j] * poly[k + 1];
    }
    if (area < 0) {
      const rev: number[] = [];
      for (let k = poly.length - 2; k >= 0; k -= 2) rev.push(poly[k], poly[k + 1]);
      poly = rev;
    }
    a.push(poly.length / 2, ...poly);
  };
  // alto de cada nodo, para el pie y la copa
  let H = 1;
  const h = new Float32Array(n);
  for (let i = 0; i < n; i++) { h[i] = (x[i] - x[0]) * o.ux + (y[i] - y[0]) * o.uy; if (h[i] > H) H = h[i]; }
  const kidMax = new Float32Array(n);
  const kids = new Int32Array(n);
  for (let i = 1; i < n; i++) { const p = parent[i]; if (p >= 0) { kids[p]++; if (radius[i] > kidMax[p]) kidMax[p] = radius[i]; } }
  const D0 = 2 * radius[0];

  for (let i = 1; i < n; i++) {
    const p = parent[i];
    if (p < 0 || radius[i] < BARK_MIN_R) continue;
    const dx = x[i] - x[p], dy = y[i] - y[p];
    const len = Math.hypot(dx, dy);
    if (len < 1e-3) continue;
    // ancho visible: la primera mitad se dibuja con el radio del nodo, la segunda con el
    // del hijo más grueso (las curvas van de mitad a mitad de segmento)
    const r0 = radius[i] * 0.94, r1 = (kids[i] ? kidMax[i] : radius[i] * 0.8) * 0.94;
    const rAt = (u: number) => r0 + (r1 - r0) * Math.max(0, Math.min(1, u / len));
    // el lado en sombra: el que mira abajo a la derecha (la luz viene de arriba a la izquierda)
    const nx = -dy / len, ny = dx / len;
    const side = nx * 0.6 + ny * 0.8 >= 0 ? 1 : -1;
    const hf = h[i] / H;
    const ctx: SegCtx = { r, len, rAt, side, hf, D: Math.max(2 * radius[i], D0 * 0.25), age: radius[i] / Math.max(1e-3, radius[0]), seg: i };

    // volumen: una franja en sombra y un filo de luz, de color plano
    band(add, o.shade, ctx, 0.28, 1, side);
    band(add, o.shine, ctx, 0.55, 0.9, -side);
    const pat = spec.stocking !== undefined && hf < spec.stocking ? "fissured" : spec.pattern;
    marks(add, pat, spec, colors, ctx);
    if (spec.foot && hf < spec.foot * 1.4) footMarks(add, colors, ctx, spec.foot);
    // nudos: un ojo de vez en cuando en lo grueso
    if (radius[i] > 4 && r() < (len / ctx.D) * 0.06) knot(add, colors, ctx);
  }

  // collares: donde sale una rama gruesa, la madera se abulta y una cresta oscura baja
  for (let i = 1; i < n; i++) {
    const p = parent[i];
    if (p < 0 || kids[p] < 2 || radius[i] < 1.6 || radius[i] > radius[p] * 0.85) continue;
    const len = Math.hypot(x[i] - x[p], y[i] - y[p]);
    if (len < 1e-3) continue;
    const rc = radius[i], L = Math.min(len * 0.9, rc * 2.4);
    const col = o.stems[sk.tone[i] % o.stems.length];
    const poly: number[] = [];
    for (let k = 0; k <= 6; k++) { const t = k / 6; poly.push(L * t, rc * (1.38 - 0.4 * Math.sqrt(t))); }
    for (let k = 6; k >= 0; k--) { const t = k / 6; poly.push(L * t, -rc * (1.38 - 0.4 * Math.sqrt(t))); }
    add(col, i, poly, 1);
    if (rc > 2.2) add(colors.dark, i, lens(-rc * 0.2, rc * 1.1 * (r() < 0.5 ? 1 : -1), rc * 1.4, Math.max(0.5, rc * 0.12), 0.5));
  }

  // el pie: ensanche de raíces y contrafuertes, en el marco del primer segmento
  const first = firstTrunkChild(sk);
  if (first > 0 && radius[0] >= BARK_MIN_R) {
    const col = o.stems[sk.tone[0] % o.stems.length];
    for (const poly of foot(r, spec, radius[0], H, sk, first)) add(col, first, poly, 1);
    // la sombra del pie, del mismo lado que la del tronco
    const len = Math.hypot(x[first] - x[0], y[first] - y[0]);
    const dx = (x[first] - x[0]) / len, dy = (y[first] - y[0]) / len;
    const side = -dy * 0.6 + dx * 0.8 >= 0 ? 1 : -1;
    const fl = footWidth(spec, radius[0], H);
    const poly: number[] = [];
    const top = Math.min(H / 8, radius[0] * 8);
    const ax = trunkAxis(sk, first);
    for (let k = 0; k <= 8; k++) { const u = (k / 8) * top; poly.push(u, ax(u) + side * fl(u) * 0.97); }
    for (let k = 8; k >= 0; k--) { const u = (k / 8) * top; poly.push(u, ax(u) + side * fl(u) * 0.3); }
    add(o.shade, first, poly, 2);
  }

  // tramos: cada segmento se une al de su madre si es su continuación (la hija más gruesa)
  const used = new Uint8Array(n);
  for (const L of layers.values()) for (const s of L.keys()) used[s] = 1;
  const root = new Int32Array(n).fill(-1), size = new Int32Array(n), end = new Int32Array(n);
  for (let i = 1; i < n; i++) {
    if (!used[i]) continue;
    const p = parent[i];
    const cont = p > 0 && used[p] && root[p] >= 0 && radius[i] >= kidMax[p] && size[root[p]] < CHUNK;
    root[i] = cont ? root[p] : i;
    size[root[i]]++;
    end[root[i]] = i;
  }
  // un punto (u, v) del marco del segmento i, en el marco del segmento j
  const frame = (i: number) => {
    const p = parent[i], dx = x[i] - x[p], dy = y[i] - y[p], d = Math.hypot(dx, dy) || 1;
    return [x[p], y[p], dx / d, dy / d];
  };
  const out: BarkData = { layers: [] };
  const keys = [...layers.keys()].sort((a, b) => parseInt(a) - parseInt(b) || (a < b ? -1 : 1));
  for (const key of keys) {
    const L = layers.get(key)!;
    const byRoot = new Map<number, number[]>();
    for (const s of [...L.keys()].sort((a, b) => a - b)) {
      const R = root[s] >= 0 ? root[s] : s;
      const src = L.get(s)!;
      let dst = byRoot.get(R);
      if (!dst) byRoot.set(R, (dst = []));
      if (R === s) { for (const v of src) dst.push(v); continue; }
      const [ox, oy, ca, sa] = frame(s), [rx, ry, ra, rs] = frame(R);
      for (let k = 0; k < src.length;) {
        const m = src[k++];
        dst.push(m);
        for (let j = 0; j < m; j++, k += 2) {
          const wx = ox + src[k] * ca - src[k + 1] * sa - rx, wy = oy + src[k] * sa + src[k + 1] * ca - ry;
          dst.push(wx * ra + wy * rs, -wx * rs + wy * ra);
        }
      }
    }
    const segs = [...byRoot.keys()].sort((a, b) => a - b);
    out.layers.push({ color: key.slice(key.indexOf("|") + 1), segs, ends: segs.map((s) => (root[s] === s ? end[s] : s)), polys: segs.map((s) => byRoot.get(s)!) });
  }
  return out;
}

type Add = (color: string, seg: number, poly: number[], z?: number) => void;

interface SegCtx {
  r: Rng;
  len: number;
  rAt: (u: number) => number;
  /** +1 si la sombra cae del lado +v. */
  side: number;
  /** Alto del segmento en fracción del árbol. */
  hf: number;
  /** Diámetro de referencia para la escala de las marcas. */
  D: number;
  /** Radio relativo al de la base: las marcas se abren con la edad. */
  age: number;
  seg: number;
}

/** El primer segmento del tronco: el hijo de la raíz. */
function firstTrunkChild(sk: Skeleton): number {
  for (let i = 1; i < sk.count; i++) if (sk.parent[i] === 0) return i;
  return -1;
}

/** Una franja a lo largo del segmento, entre dos fracciones del radio, del lado `s`. */
function band(add: Add, color: string, c: SegCtx, a: number, b: number, s: number) {
  const poly: number[] = [];
  const N = 3;
  for (let k = 0; k <= N; k++) { const u = (k / N) * c.len; poly.push(u, s * c.rAt(u) * a); }
  for (let k = N; k >= 0; k--) { const u = (k / N) * c.len; poly.push(u, s * c.rAt(u) * b); }
  add(color, c.seg, poly);
}

/**
 * Una lente (una fisura, una placa angosta): centro (u, v), largo L a lo largo, medio
 * ancho w de través, con `wob` de irregularidad. Opcionalmente inclinada `tilt` rad.
 */
function lens(u: number, v: number, L: number, w: number, wob: number, tilt = 0, r?: Rng): number[] {
  const N = 5, out: number[] = [];
  const ct = Math.cos(tilt), st = Math.sin(tilt);
  const push = (a: number, b: number) => out.push(u + a * ct - b * st, v + a * st + b * ct);
  for (let k = 0; k <= N; k++) {
    const t = k / N, a = (t - 0.5) * L;
    const ww = w * Math.sin(Math.PI * t) * (1 + (r ? (r() - 0.5) * wob : 0));
    push(a, ww);
  }
  for (let k = N - 1; k >= 1; k--) {
    const t = k / N, a = (t - 0.5) * L;
    const ww = w * Math.sin(Math.PI * t) * (1 + (r ? (r() - 0.5) * wob : 0));
    push(a, -ww);
  }
  return out;
}

/** Una mancha redondeada irregular: centro (u, v), semiejes a (a lo largo) y b (de través). */
function blob(r: Rng, u: number, v: number, a: number, b: number): number[] {
  const N = 9, out: number[] = [];
  const ph = r() * 6.28;
  for (let k = 0; k < N; k++) {
    const t = (k / N) * Math.PI * 2;
    const q = 1 + 0.22 * Math.sin(3 * t + ph) + (r() - 0.5) * 0.25;
    out.push(u + Math.cos(t) * a * q, v + Math.sin(t) * b * q);
  }
  return out;
}

/** Un punto al azar sobre el cilindro: v proyectado y cuánto se comprime de través ahí. */
function onCylinder(r: Rng, R: number, lim = 0.92): [number, number] {
  const th = (r() * 2 - 1) * Math.asin(lim);
  return [R * Math.sin(th), Math.cos(th)];
}

function marks(add: Add, pat: BarkPattern, spec: BarkSpec, col: BarkColors, c: SegCtx) {
  const { r, len, D } = c;
  const S = spec.scale * D;
  // cuántas marcas: superficie del segmento sobre la superficie de una marca
  const area = (len * D) / Math.max(4, S * D * 0.35);
  const count = (k: number) => {
    const m = area * spec.density * k;
    return Math.floor(m) + (r() < m - Math.floor(m) ? 1 : 0);
  };
  switch (pat) {
    case "fissured": {
      // surcos oscuros largos; entre ellos, crestas claras. Se abren con la edad.
      const open = 0.4 + 0.6 * Math.min(1, c.age * 1.4);
      for (let k = count(1.6); k > 0; k--) {
        const u = r() * len, R = c.rAt(u);
        const [v, sq] = onCylinder(r, R);
        const L = S * range(r, 0.5, 1.2);
        add(col.dark, c.seg, lens(u, v, L, Math.max(0.35, R * 0.07 * open * sq * range(r, 0.6, 1.4)), 0.5, gauss(r, 0.05), r));
      }
      for (let k = count(0.8); k > 0; k--) {
        const u = r() * len, R = c.rAt(u);
        const [v, sq] = onCylinder(r, R, 0.8);
        add(col.light, c.seg, lens(u, v, S * range(r, 0.4, 0.9), Math.max(0.3, R * 0.05 * sq), 0.4, gauss(r, 0.04), r));
      }
      break;
    }
    case "fibrous": {
      // fibras largas y paralelas: muchas rayas finas, oscuras y claras
      for (let k = count(2.4); k > 0; k--) {
        const u = r() * len, R = c.rAt(u);
        const [v, sq] = onCylinder(r, R);
        const dark = r() < 0.6;
        add(dark ? col.dark : col.light, c.seg, lens(u, v, S * range(r, 0.5, 1.3), Math.max(0.35, R * (dark ? 0.06 : 0.045) * sq), 0.3, gauss(r, 0.02), r));
      }
      break;
    }
    case "plates": {
      // placas más altas que anchas, en filas desfasadas; la grieta entre ellas, oscura
      const ph = S * 1.1;
      const rows = Math.max(1, Math.round(len / ph));
      for (let q = 0; q < rows; q++) {
        const u0 = (q + 0.5) * (len / rows) + gauss(r, ph * 0.1);
        const R = c.rAt(u0);
        const cols = Math.max(2, Math.round((Math.PI * R) / Math.max(1.5, S * 0.75)));
        const off = r();
        for (let k = 0; k < cols; k++) {
          const th = (((k + off) / cols) * 2 - 1) * (Math.PI / 2) * 0.92;
          const v = R * Math.sin(th), sq = Math.cos(th);
          const w = ((Math.PI * R) / cols / 2) * sq;
          if (w < 0.6) continue;
          // la grieta vertical a un lado de la placa, y una horizontal arriba
          add(col.dark, c.seg, lens(u0 + gauss(r, ph * 0.08), v + w, ph * range(r, 0.8, 1.15), Math.max(0.35, w * 0.16), 0.4, 0, r));
          if (r() < 0.75) add(col.dark, c.seg, lens(u0 + ph * 0.5, v, Math.max(0.8, w * 1.4), Math.max(0.3, ph * 0.05), 0.3, Math.PI / 2, r));
          if (r() < 0.45) add(col.light, c.seg, blob(r, u0, v - w * 0.2, ph * 0.32, w * 0.42));
        }
      }
      break;
    }
    case "patches": {
      // el plátano: parches redondeados de colores distintos, sin dirección
      const alt = col.alt ?? col.light;
      for (let k = count(0.9); k > 0; k--) {
        const u = r() * len, R = c.rAt(u);
        const [v, sq] = onCylinder(r, R, 0.85);
        const a = S * range(r, 0.25, 0.6), b = Math.min(R * 0.5, a * range(r, 0.6, 1.1)) * sq;
        const which = r();
        add(which < 0.45 ? alt : which < 0.85 ? col.light : col.dark, c.seg, blob(r, u, v, a, b));
      }
      break;
    }
    case "lenticels": {
      // rayitas horizontales: de través, cortas; y de vez en cuando una marca en rombo
      for (let k = count(2.2); k > 0; k--) {
        const u = r() * len, R = c.rAt(u);
        const [v, sq] = onCylinder(r, R, 0.85);
        const L = Math.min(R * 0.9, S * range(r, 0.3, 0.8)) * sq;
        add(col.dark, c.seg, lens(u, v, Math.max(0.8, L), Math.max(0.3, S * 0.04 + 0.2), 0.3, Math.PI / 2 + gauss(r, 0.06), r));
      }
      if (spec.foot) for (let k = count(0.18); k > 0; k--) {
        const u = r() * len, R = c.rAt(u);
        const [v, sq] = onCylinder(r, R, 0.7);
        const s = Math.min(R * 0.5, S * range(r, 0.5, 1.1));
        add(col.dark, c.seg, lens(u, v, s * 1.3, s * 0.45 * sq, 0.6, 0, r));
      }
      break;
    }
    case "smooth": {
      // lisa: rayitas horizontales raras y alguna grieta corta (peumo)
      for (let k = count(0.5); k > 0; k--) {
        const u = r() * len, R = c.rAt(u);
        const [v, sq] = onCylinder(r, R, 0.8);
        const short = r() < 0.5;
        if (short) add(col.dark, c.seg, lens(u, v, S * range(r, 0.4, 0.9), Math.max(0.3, R * 0.04 * sq), 0.4, gauss(r, 0.1), r));
        else add(col.light, c.seg, lens(u, v, Math.min(R * 0.8, S * 1.2) * sq, 0.35, 0.3, Math.PI / 2, r));
      }
      break;
    }
    case "twisted": {
      // el olivo: surcos inclinados, como si el tronco girara sobre sí mismo
      const tilt = 0.45;
      for (let k = count(1.6); k > 0; k--) {
        const u = r() * len, R = c.rAt(u);
        const [v, sq] = onCylinder(r, R);
        add(col.dark, c.seg, lens(u, v, S * range(r, 0.5, 1.1), Math.max(0.35, R * 0.08 * sq), 0.6, tilt + gauss(r, 0.12), r));
      }
      for (let k = count(0.6); k > 0; k--) {
        const u = r() * len, R = c.rAt(u);
        const [v, sq] = onCylinder(r, R, 0.75);
        add(col.light, c.seg, lens(u, v, S * range(r, 0.4, 0.9), Math.max(0.3, R * 0.06 * sq), 0.5, tilt + gauss(r, 0.1), r));
      }
      if (c.age > 0.55 && r() < (len / c.D) * 0.12) {
        // un hueco viejo, oscuro, con labio claro
        const u = r() * len, R = c.rAt(u);
        const v = gauss(r, R * 0.2);
        add(col.light, c.seg, blob(r, u, v, R * 0.42, R * 0.3));
        add(col.dark, c.seg, blob(r, u, v, R * 0.3, R * 0.2));
      }
      break;
    }
    case "strips": {
      // eucalipto: liso, con manchas canela y tiras claras que cuelgan a lo largo
      const alt = col.alt ?? col.light;
      for (let k = count(0.5); k > 0; k--) {
        const u = r() * len, R = c.rAt(u);
        const [v, sq] = onCylinder(r, R, 0.8);
        add(alt, c.seg, blob(r, u, v, S * range(r, 0.08, 0.2), Math.min(R * 0.4, D * 0.25) * sq));
      }
      for (let k = count(0.4); k > 0; k--) {
        const u = r() * len, R = c.rAt(u);
        const [v, sq] = onCylinder(r, R, 0.85);
        add(col.light, c.seg, lens(u, v, S * range(r, 0.2, 0.5), Math.max(0.4, R * 0.08 * sq), 0.5, gauss(r, 0.03), r));
      }
      break;
    }
  }
}

/** El pie del abedul: grietas negras anchas que suben desde el suelo y se ralean. */
function footMarks(add: Add, col: BarkColors, c: SegCtx, foot: number) {
  const { r, len } = c;
  const dark = col.foot ?? col.dark;
  const k0 = Math.max(0, 1 - c.hf / (foot * 1.4));
  for (let k = Math.round(6 * k0 * (len / c.D + 0.5)); k > 0; k--) {
    const u = r() * len, R = c.rAt(u);
    const [v, sq] = onCylinder(r, R);
    add(dark, c.seg, lens(u, v, c.D * range(r, 0.4, 1.2), R * range(r, 0.12, 0.3) * sq, 0.7, gauss(r, 0.1), r));
  }
}

/** Un nudo: un ojo oscuro con un anillo claro, más ancho que alto. */
function knot(add: Add, col: BarkColors, c: SegCtx) {
  const { r, len } = c;
  const u = range(r, 0.2, 0.8) * len, R = c.rAt(u);
  const [v, sq] = onCylinder(r, R, 0.6);
  const s = R * range(r, 0.18, 0.32);
  add(col.light, c.seg, blob(r, u, v, s * 1.5, s * 1.1 * sq));
  add(col.dark, c.seg, blob(r, u, v, s * 0.9, s * 0.6 * sq));
}

/**
 * El eje del tronco en el marco de su primer segmento: el punto a una distancia u de la
 * base, a lo largo de la cadena del tronco. El pie sigue al tronco aunque este se incline.
 */
function trunkAxis(sk: Skeleton, first: number) {
  const { x, y, parent } = sk;
  const L = Math.hypot(x[first] - x[0], y[first] - y[0]) || 1;
  const ca = (x[first] - x[0]) / L, sa = (y[first] - y[0]) / L;
  const us: number[] = [0], vs: number[] = [0];
  let acc = 0;
  for (let i = first, p = 0; i < sk.count && parent[i] === p; p = i, i = i === first ? first + 1 : i + 1) {
    acc += Math.hypot(x[i] - x[p], y[i] - y[p]);
    const dx = x[i] - x[0], dy = y[i] - y[0];
    us.push(acc); vs.push(-dx * sa + dy * ca);
    if (acc > 4000) break;
  }
  return (u: number) => {
    if (u <= 0) return 0;
    let k = 1;
    while (k < us.length - 1 && us[k] < u) k++;
    const t = Math.min(1, (u - us[k - 1]) / Math.max(1e-6, us[k] - us[k - 1]));
    return vs[k - 1] + (vs[k] - vs[k - 1]) * t;
  };
}

/**
 * El ancho del pie a una distancia u del suelo (Weber y Penn, §4.4): el octavo de abajo
 * se abre hasta 1 + flare veces en el suelo, la mitad del ensanche a 2 % del alto.
 */
function footWidth(spec: BarkSpec, r0: number, H: number) {
  return (u: number) => {
    const Z = u / H, yy = Math.max(0, 1 - 8 * Z);
    return r0 * (1 + (spec.flare * (Math.pow(100, yy) - 1)) / 100);
  };
}

/**
 * El pie: el ensanche y, si la especie los tiene, contrafuertes: aletas de borde cóncavo,
 * 2 o 3 por lado, más altas del lado contrario a la inclinación del tronco.
 */
function foot(r: Rng, spec: BarkSpec, r0: number, H: number, sk: Skeleton, first: number): number[][] {
  const fw = footWidth(spec, r0, H);
  const top = Math.min(H / 8, r0 * 8);
  const out: number[][] = [];
  const ax = trunkAxis(sk, first);
  // los dos bordes ondulan desfasados (lóbulos de la base), más abajo que arriba, y arriba
  // el pie se funde con el tronco: nunca más ancho que él
  const ph = r() * 6.28, lobes = 3 + 2 * Math.floor(r() * 3);
  const wob = (u: number, s: number) => 1 + 0.07 * Math.sin((u / (r0 * 2.5)) * Math.PI + ph + s) * Math.pow(1 - u / top, 2);
  const edge = (u: number, s: number) => Math.max(r0 * 0.9, fw(u) * wob(u, s)) * (u > top * 0.9 ? 0.97 : 1);
  const poly: number[] = [];
  const N = 16;
  // el pie entra un poco bajo el suelo: tapa la junta con el elemento
  poly.push(-1, ax(-1) + edge(0, 0));
  for (let k = 0; k <= N; k++) { const u = (k / N) * top; poly.push(u, ax(u) + edge(u, 0)); }
  for (let k = N; k >= 0; k--) { const u = (k / N) * top; poly.push(u, ax(u) + -edge(u, lobes)); }
  poly.push(-1, ax(-1) + -edge(0, lobes));
  out.push(poly);
  if (spec.buttress > 0) {
    // de qué lado se inclina el tronco: el contrafuerte grande va del otro
    const dx = sk.x[Math.min(sk.count - 1, first + 6)] - sk.x[0];
    const lean = Math.sign(dx) || 1;
    for (const s of [1, -1]) {
      const fins = 2 + (r() < 0.5 ? 1 : 0);
      for (let f = 0; f < fins; f++) {
        const big = s === -lean ? 1.3 : 0.8;
        const hgt = Math.min(top * 0.95, r0 * range(r, 1.4, 3) * spec.buttress * big * (f === 0 ? 1 : 0.6));
        const reach = r0 * range(r, 0.4, 0.9) * spec.buttress * big * (f === 0 ? 1 : 0.6);
        // una aleta más adentro se ve de frente: más angosta y más corta
        const inset = f === 0 ? 0.96 : range(r, 0.3, 0.7);
        const fin: number[] = [-1, s * fw(0) * inset * 0.5];
        // borde cóncavo: de la punta en el suelo hasta fundirse con el tronco
        for (let k = 0; k <= 10; k++) {
          const t = k / 10, u = hgt * t;
          fin.push(u, ax(u) + s * (fw(u) * inset * 0.97 + reach * Math.pow(1 - t, 2.6)));
        }
        fin.push(hgt, ax(hgt) + s * fw(hgt) * inset * 0.5);
        out.push(fin);
      }
    }
  }
  return out;
}

/* ─── colores ─────────────────────────────────────────────────────────────── */

/**
 * La corteza de una especie en una paleta. Una paleta propia sin cortezas las deduce de
 * su `bark`: más oscuro para las fisuras, más claro para las crestas.
 */
export function barkLook(p: Palette, spec: BarkSpec): BarkLook {
  const own = p.barks?.[spec.name];
  const colors: BarkColors = own ?? { base: p.bark, dark: mix(p.bark, "#000000", 0.35), light: mix(p.bark, p.ink, 0.25) };
  return { spec, colors, shade: p.barkShade ?? "rgba(0,0,0,0.22)", shine: p.barkShine ?? "rgba(255,255,255,0.1)" };
}
