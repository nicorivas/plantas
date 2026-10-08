/* El atlas de hojas de una planta: unas pocas hojas suyas pintadas sin luz (su albedo), de haz
 * y de envés, que todas sus hojas comparten. La luz la pone la escena.
 *
 * Cada hoja de la planta es única (su genoma, su edad, su daño), pero pintar miles no se puede.
 * Se eligen variantes: si la planta tiene pocas hojas (una Monstera, una alocasia), todas; si
 * tiene muchas (un árbol), unas cuantas repartidas por madurez y edad, y cada hoja usa la de su
 * tramo. El color de cada hoja va aparte, como tinte: el de la hoja sobre el de su variante.
 *
 * Construir (elegir, empacar) es puro; pintar necesita un lienzo 2D.
 */

import { DETAIL_PX, type LeafGeom } from "../leaves/build";
import { paintAlbedo, shades } from "../leaves/draw";
import type { LeafSpec } from "../leaves/spec";
import type { LeafSet } from "../skeleton";
import type { Palette } from "../species/types";

/** Con estas hojas o menos, cada una es su propia variante. */
export const ALL_VARIANTS = 24;
/** Variantes de una planta de muchas hojas. */
export const VARIANTS = 8;
/** Margen de cada celda, en texeles: el filtrado no mezcla una celda con otra. */
export const PAD = 4;

export interface Variants {
  /** La variante de cada hoja. */
  of: Int32Array;
  /** La hoja que pinta cada variante. */
  rep: number[];
}

/**
 * Las variantes de las hojas de una planta: todas, si son pocas; si no, `k` tramos por madurez
 * y edad (lo que cambia la forma: los cortes de la Monstera, el daño de las viejas), y en cada
 * tramo la hoja del medio.
 */
export function pickVariants(set: LeafSet, k = VARIANTS, all = ALL_VARIANTS): Variants {
  const n = set.count;
  const of = new Int32Array(n);
  if (n <= all) {
    for (let i = 0; i < n; i++) of[i] = i;
    return { of, rep: Array.from({ length: n }, (_, i) => i) };
  }
  const key = (i: number) => set.maturity[i] * 2 + set.age[i];
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => key(a) - key(b) || a - b);
  const m = Math.min(k, n), rep: number[] = [];
  for (let v = 0; v < m; v++) {
    const lo = Math.floor((v * n) / m), hi = Math.floor(((v + 1) * n) / m);
    for (let j = lo; j < hi; j++) of[order[j]] = v;
    rep.push(order[(lo + hi) >> 1]);
  }
  return { of, rep };
}

/** La caja de una hoja en sus unidades (x a lo largo, y a lo ancho), con el pecíolo. */
export function leafBounds(g: LeafGeom, L = 10): [number, number, number, number] {
  let x0 = 0, x1 = 0, y0 = 0, y1 = 0;
  const o = g.outline;
  for (let i = 0; i < o.length; i += 2) {
    x0 = Math.min(x0, o[i]); x1 = Math.max(x1, o[i]); y0 = Math.min(y0, o[i + 1]); y1 = Math.max(y1, o[i + 1]);
  }
  // una aguja es un trazo de ~1,6 px: su celda tiene que tenerlo entero
  if (g.line) { const h = Math.max(0.06, 1.1 / L); y0 = Math.min(y0, -h); y1 = Math.max(y1, h); }
  return [x0, x1, y0, y1];
}

export interface Cell {
  /** Tamaño en texeles, sin el margen. */
  w: number;
  h: number;
}

export interface Packed {
  w: number;
  h: number;
  /** Esquina de cada celda (con margen), en texeles: x, y. */
  at: [number, number][];
}

/** Estantes: las celdas de la más alta a la más baja, en filas, en un ancho potencia de dos. */
export function packCells(cells: readonly Cell[]): Packed {
  const area = cells.reduce((s, c) => s + (c.w + 2 * PAD) * (c.h + 2 * PAD), 0);
  const widest = cells.reduce((s, c) => Math.max(s, c.w + 2 * PAD), 1);
  let W = 64;
  while (W < widest || W * W < area * 1.15) W *= 2;
  const order = cells.map((_, i) => i).sort((a, b) => cells[b].h - cells[a].h || a - b);
  const at: [number, number][] = new Array(cells.length);
  let x = 0, y = 0, row = 0;
  for (const i of order) {
    const w = cells[i].w + 2 * PAD, h = cells[i].h + 2 * PAD;
    if (x + w > W) { x = 0; y += row; row = 0; }
    at[i] = [x, y];
    x += w;
    row = Math.max(row, h);
  }
  let H = 1;
  while (H < y + row) H *= 2;
  return { w: W, h: H, at };
}

/** Texeles a lo largo de una hoja de L px: uno por píxel de dispositivo, con tope. */
export function cellLength(L: number, dpr: number, detailed: boolean) {
  const t = Math.max(16, Math.min(detailed ? 256 : 128, L * dpr));
  return Math.pow(2, Math.ceil(Math.log2(t)));
}

/** Lo que el dibujo necesita de cada variante: su caja (con margen) y sus celdas en el atlas. */
export interface AtlasCell {
  /** Caja en unidades de la hoja, con el margen: x0, x1, y0, y1. */
  box: [number, number, number, number];
  /** Haz y envés: u0, v0, du, dv en [0, 1]. */
  front: [number, number, number, number];
  back: [number, number, number, number];
  /** El color con que se pintó: el de cada hoja se aplica como tinte sobre este. */
  color: string;
}

export interface LeafAtlas {
  width: number;
  height: number;
  /** RGBA sin premultiplicar; los texeles transparentes llevan el color del borde más cercano. */
  data: Uint8ClampedArray;
  cells: AtlasCell[];
}

export interface AtlasInput {
  geoms: readonly LeafGeom[];
  colors: readonly string[];
  /** Largo en px de cada variante (la más larga de su tramo). */
  lengths: readonly number[];
  spec: LeafSpec;
  palette: Palette;
  stem: string;
  dpr: number;
  /** Flores: una celda por color, con su polen. */
  flowers?: { colors: readonly string[]; pollen: string; petals: number };
}

/** Pinta las variantes en un atlas. Necesita un lienzo 2D (OffscreenCanvas o el del documento). */
export function paintAtlas(o: AtlasInput): LeafAtlas {
  const nv = o.geoms.length;
  const boxes = o.geoms.map((g, v) => leafBounds(g, o.lengths[v]));
  const cells: Cell[] = [];
  const scale: number[] = [];
  for (let v = 0; v < nv; v++) {
    const [x0, x1, y0, y1] = boxes[v], L = o.lengths[v];
    const tl = cellLength(L * (x1 - x0), o.dpr, o.geoms[v].detailed || L >= DETAIL_PX);
    const tpp = tl / ((x1 - x0) * L);
    const h = Math.max(8, Math.ceil(((y1 - y0) * L * tpp) / 4) * 4);
    scale.push(tpp);
    cells.push({ w: tl, h }, { w: tl, h });
  }
  const F = o.flowers;
  const flowerCell = 64;
  if (F) for (let k = 0; k < F.colors.length; k++) cells.push({ w: flowerCell, h: flowerCell });
  const pk = packCells(cells);
  const cv = canvas(pk.w, pk.h);
  const c = cv.getContext("2d") as CanvasRenderingContext2D;
  const out: AtlasCell[] = [];
  const uvRect = (i: number): [number, number, number, number] =>
    [pk.at[i][0] / pk.w, pk.at[i][1] / pk.h, (cells[i].w + 2 * PAD) / pk.w, (cells[i].h + 2 * PAD) / pk.h];
  for (let v = 0; v < nv; v++) {
    const g = o.geoms[v], L = o.lengths[v], tpp = scale[v], [x0, x1, y0, y1] = boxes[v];
    const sh = shades(o.colors[v], o.spec, o.palette);
    for (let side = 0; side < 2; side++) {
      const i = 2 * v + side, [ax, ay] = pk.at[i];
      // el alto de la celda está redondeado: la escala de y lo absorbe
      const sy = cells[i].h / ((y1 - y0) * L);
      c.setTransform(tpp, 0, 0, sy, ax + PAD - x0 * L * tpp, ay + PAD - y0 * L * sy);
      paintAlbedo(c, g, sh, o.stem, L, side === 1);
    }
    // la caja con el margen, en unidades de la hoja
    const sy = cells[2 * v].h / ((y1 - y0) * L);
    const px = PAD / (tpp * L), py = PAD / (sy * L);
    out.push({ box: [x0 - px, x1 + px, y0 - py, y1 + py], front: uvRect(2 * v), back: uvRect(2 * v + 1), color: o.colors[v] });
  }
  if (F) {
    for (let k = 0; k < F.colors.length; k++) {
      const i = 2 * nv + k, [ax, ay] = pk.at[i], half = flowerCell / 2;
      // la flor en unidades de su tamaño: pétalos hasta 1,12, centrada
      const s = half / 1.15;
      c.setTransform(s, 0, 0, s, ax + PAD + half, ay + PAD + half);
      paintFlower(c, F.petals, F.colors[k], F.pollen);
      const pad = PAD / s;
      out.push({ box: [-1.15 - pad, 1.15 + pad, -1.15 - pad, 1.15 + pad], front: uvRect(i), back: uvRect(i), color: F.colors[k] });
    }
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
  const img = c.getImageData(0, 0, pk.w, pk.h);
  bleed(img.data, pk.w, pk.h, 3);
  return { width: pk.w, height: pk.h, data: img.data, cells: out };
}

/** Una flor de `n` pétalos (0: un botón) en unidades de su tamaño, centrada en el origen. */
function paintFlower(c: CanvasRenderingContext2D, n: number, color: string, pollen: string) {
  c.fillStyle = color;
  c.beginPath();
  if (n === 0) c.arc(0, 0, 0.6, 0, Math.PI * 2);
  for (let q = 0; q < n; q++) {
    const a = -Math.PI / 2 + (q * Math.PI * 2) / n, dx = Math.cos(a), dy = Math.sin(a);
    const bx = dx * 0.12, by = dy * 0.12, W = 0.62;
    const X = (u: number, v: number) => bx + dx * u - dy * v * W, Y = (u: number, v: number) => by + dy * u + dx * v * W;
    c.moveTo(bx, by);
    c.quadraticCurveTo(X(0.5, 1), Y(0.5, 1), X(1, 0), Y(1, 0));
    c.quadraticCurveTo(X(0.5, -1), Y(0.5, -1), bx, by);
  }
  c.fill();
  if (n > 0) {
    c.fillStyle = pollen;
    c.beginPath();
    c.arc(0, 0, 0.3, 0, Math.PI * 2);
    c.fill();
  }
}

function canvas(w: number, h: number): HTMLCanvasElement | OffscreenCanvas {
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(w, h);
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return c;
}

/**
 * Lleva el color de lo pintado a los texeles transparentes vecinos (con alfa 0): sin esto el
 * filtrado arrastra el negro de afuera y cada hoja queda con un borde oscuro (Castaño 2010).
 */
export function bleed(d: Uint8ClampedArray, w: number, h: number, passes: number) {
  const src = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) src[i] = d[i * 4 + 3] > 0 ? 1 : 0;
  const next = new Uint8Array(src);
  for (let p = 0; p < passes; p++) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (src[i]) continue;
      let r = 0, g = 0, b = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          if (xx < 0 || xx >= w || !src[yy * w + xx]) continue;
          const j = (yy * w + xx) * 4;
          r += d[j]; g += d[j + 1]; b += d[j + 2]; n++;
        }
      }
      if (!n) continue;
      d[i * 4] = r / n; d[i * 4 + 1] = g / n; d[i * 4 + 2] = b / n;
      next[i] = 1;
    }
    src.set(next);
  }
}
