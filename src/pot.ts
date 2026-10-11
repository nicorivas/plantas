/* Maceteros.
 *
 * Un macetero se apoya sobre el borde de arriba de un elemento, o cuelga de su borde de
 * abajo, y para la planta es un div más: su borde de arriba es la tierra, y la planta
 * crece desde ahí como crecería desde una tarjeta. Para todo lo demás también es un div:
 * las hojas chocan con él, las que caen se apoyan en su borde, y si el elemento se mueve,
 * el macetero se va con él.
 *
 * Se dibuja con la misma gramática que las hojas: color plano, en bandas que siguen la
 * curva del cuerpo (la cara que mira a la luz más clara), y lo que cada material tiene de
 * propio y de gastado: los anillos del torno, la base húmeda y los velos de sal de la
 * terracota; el pie sin esmaltar y las chorreaduras de la cerámica; las motas y los poros
 * de la piedra; el tejido del canasto; las tablas de la jardinera. La boca se ve un poco
 * desde arriba: el espesor del borde, la pared de adentro y la tierra hundida, con grumos
 * y perlita. A veces una etiqueta clavada. Colgado, va en un macramé.
 *
 * Con tanto detalle, cada macetero se pinta una sola vez en una imagen y se estampa.
 */

import { type Box } from "./core/geom";
import { type Rng, gauss, range } from "./core/rng";
import { mix, shift } from "./core/color";
import type { Palette, Side } from "./species/types";

export type PotShape =
  | "terracotta" | "cylinder" | "cone" | "bowl" | "trough" | "basket"
  // — t6: formas nuevas —
  | "hex" | "fluted" | "urn" | "tall" | "bonsai" | "kokedama" | "crate" | "selfwater" | "globe";
export type PotFinish =
  | "clay" | "ceramic" | "dark" | "stone" | "wicker" | "wood"
  // — t6: terminaciones nuevas —
  | "reactive" | "speckled" | "concrete" | "matteblack" | "terrazzo" | "copper" | "painted" | "dipped" | "moss" | "glass";

/** Todas las formas y terminaciones, para catálogos (el vivero, la página de maceteros). */
export const POT_SHAPES: readonly PotShape[] = ["terracotta", "cylinder", "cone", "bowl", "trough", "basket", "hex", "fluted", "urn", "tall", "bonsai", "kokedama", "crate", "selfwater", "globe"];
export const POT_FINISHES: readonly PotFinish[] = ["clay", "ceramic", "dark", "stone", "wicker", "wood", "reactive", "speckled", "concrete", "matteblack", "terrazzo", "copper", "painted", "dipped", "moss", "glass"];

export interface PotOptions {
  shape?: PotShape;
  /** Ancho de la boca, en px. */
  width?: number;
  /** Alto del cuerpo, en px. */
  height?: number;
  finish?: PotFinish;
  /** Un color propio, en vez del de la terminación. */
  color?: string;
  /** Plato debajo (por omisión, solo la terracota). */
  saucer?: boolean;
  /** Patas (por omisión, solo el cono). Alto en px; 0 sin patas. */
  legs?: number;
  /** Si cuelga del borde de abajo: largo de las cuerdas, en px. */
  hang?: number;
  /** Una etiqueta clavada en la tierra. Sin valor, a veces sí y a veces no. */
  tag?: boolean;
}

export interface PotSpec {
  shape: PotShape;
  width: number;
  height: number;
  finish: PotFinish;
  color?: string;
  saucer: boolean;
  legs: number;
  hang: number;
  tag?: boolean;
}

const DEFAULTS: Record<PotShape, Omit<PotSpec, "shape" | "hang">> = {
  terracotta: { width: 62, height: 56, finish: "clay", saucer: true, legs: 0 },
  cylinder: { width: 58, height: 60, finish: "ceramic", saucer: false, legs: 0 },
  cone: { width: 74, height: 56, finish: "dark", saucer: false, legs: 16 },
  bowl: { width: 70, height: 30, finish: "stone", saucer: false, legs: 0 },
  trough: { width: 170, height: 34, finish: "wood", saucer: false, legs: 5 },
  basket: { width: 64, height: 52, finish: "wicker", saucer: false, legs: 0 },
  // — t6 — (a unos 2,5 px por cm, como las de arriba)
  hex: { width: 62, height: 54, finish: "terrazzo", saucer: false, legs: 0 },
  fluted: { width: 60, height: 58, finish: "speckled", saucer: false, legs: 0 },
  urn: { width: 66, height: 76, finish: "reactive", saucer: false, legs: 0 },
  tall: { width: 46, height: 88, finish: "concrete", saucer: false, legs: 0 },
  bonsai: { width: 104, height: 20, finish: "clay", saucer: false, legs: 3 },
  kokedama: { width: 50, height: 38, finish: "moss", saucer: true, legs: 0 },
  crate: { width: 126, height: 44, finish: "wood", saucer: false, legs: 0 },
  selfwater: { width: 58, height: 62, finish: "matteblack", saucer: false, legs: 0 },
  globe: { width: 58, height: 22, finish: "glass", saucer: false, legs: 0 },
};

export function resolvePot(p: PotOptions | PotShape | true): PotSpec {
  const o: PotOptions = p === true ? {} : typeof p === "string" ? { shape: p } : p;
  const shape = o.shape ?? "terracotta";
  const d = DEFAULTS[shape];
  return {
    shape,
    width: o.width ?? d.width,
    height: o.height ?? d.height,
    finish: o.finish ?? d.finish,
    color: o.color,
    saucer: o.saucer ?? d.saucer,
    legs: o.legs ?? d.legs,
    hang: o.hang ?? 70,
    tag: o.tag,
  };
}

/** Lo que sobresale bajo el cuerpo: el plato o las patas. */
export function potBelow(s: PotSpec) {
  return s.legs + (s.saucer ? 5 : 0);
}

/**
 * La caja del cuerpo del macetero, en px de página, a partir de la caja del elemento: es
 * la que choca y la que sostiene a la planta. Apoyado (borde de arriba) queda sobre el
 * elemento; colgado (borde de abajo), a `hang` px por debajo.
 */
export function potBox(A: Box, side: Side, at: number, s: PotSpec): Box {
  const cx = A.x + at * A.w;
  if (side === 2) return { x: cx - s.width / 2, y: A.y + A.h + s.hang, w: s.width, h: s.height };
  return { x: cx - s.width / 2, y: A.y - potBelow(s) - s.height, w: s.width, h: s.height };
}

type Pt = [number, number];

export interface PotGeom {
  spec: PotSpec;
  /** Medio ancho del cuerpo a cada altura, de la boca (0) al fondo (H), en `n` tramos. */
  half: Float32Array;
  /** La banda del borde (terracota, canasto, urna, bandeja con labio): alto y cuánto sobresale. */
  rimH: number;
  rimOut: number;
  /** La boca en perspectiva: alto de la elipse y espesor de la pared. */
  ry: number;
  wall: number;
  /**
   * Cómo se ve la boca desde arriba: una elipse, un hexágono, un rectángulo (cajón, bandeja,
   * jardinera cuadrada), la cúpula de musgo de la kokedama o la esfera de vidrio.
   */
  mouth: "ellipse" | "hex" | "rect" | "dome" | "globe";
  /** Cuánto se dibuja sobre la tierra (y < 0): la boca, la cúpula o la esfera. */
  cap: number;
  /** Variantes de forma: el hexágono con una cara de frente (tres caras) o una arista (dos); la jardinera alta cuadrada; la bandeja con labio. */
  faceOn: boolean;
  square: boolean;
  lip: boolean;
  /** Detalle, decidido una vez con el azar del macetero. */
  rings: number[];
  wet: number;
  salt: Pt[][];
  moss: Pt[][];
  specks: [number, number, number, number][];
  pits: [number, number, number][];
  scratches: [number, number, number, number][];
  glaze: { foot: number; drips: [number, number, number][] } | null;
  band: { y: number; h: number; double: boolean } | null;
  brass: number;
  planks: number[];
  chip: Pt[] | null;
  soil: { clumps: [number, number, number][]; perlite: [number, number, number][]; moss: Pt[] | null };
  tag: { x: number; a: number; h: number } | null;
  /** Lo de las formas y terminaciones nuevas (t6). */
  more: PotMore;
  cache?: unknown;
}

/** El detalle de las formas y terminaciones nuevas. Vacío en las de siempre. */
export interface PotMore {
  /** Chorros que bajan desde la boca (esmalte reactivo, verdín del cobre): fracción del ancho, largo y ancho en px. */
  runs: [number, number, number][];
  /** Manchas: tenorita del cobre, humedad del concreto, matas de musgo. Con su tono (0 oscuro, 1 claro). */
  blots: { pts: Pt[]; tone: number }[];
  /** Fragmentos del terrazo: polígono y cuál color de la lista. */
  chips: { pts: Pt[]; c: number }[];
  /** Rayas pintadas a mano (alto, grosor, fase del pulso) o lunares en tresbolillo (ángulo, y, radio). */
  stripes: [number, number, number][];
  dots: [number, number, number][];
  /** Sumergido: la línea del esmalte (y a la izquierda y a la derecha, fase), gotas, y a veces un segundo baño en la boca. */
  dip: { y0: number; y1: number; ph: number; drops: [number, number, number][]; rim: [number, number] | null } | null;
  /** Motas de hierro del gres, con su halo. */
  iron: [number, number, number][];
  /** Junta del molde del concreto (fracción del ancho), o -1. */
  seam: number;
  /** Hilo de la kokedama: círculos máximos de la bola, inclinación y giro. */
  twine: [number, number][];
  /** Grumos de musgo que asoman por la silueta: ángulo y radio. */
  bumps: [number, number][];
  /** Vidrio: el alto de cada capa (grava, carbón, tierra) y las piedritas del fondo. */
  strata: number[];
  pebbles: [number, number, number][];
  /** Cajón: el borde de arriba de cada tabla. */
  boards: number[];
  /** Autorriego: dónde está el visor del nivel (fracción del ancho) y cuánta agua queda (0 a 1). */
  gauge: [number, number] | null;
  /** Urna: alto de la guirnalda y de las dos bandas en relieve. */
  garland: number;
  /** Hasta dónde llega el brillo del esmalte (el sumergido brilla solo arriba). */
  glossTo: number;
  /** Cobre: los charcos de verdín que suben desde el pie (centro, medio ancho, alto), en px. */
  pools: [number, number, number][];
}

/** Interpola el perfil por puntos (t, fracción del medio ancho), con tangentes suaves. */
function profile(pts: Pt[], t: number): number {
  let k = 0;
  while (k < pts.length - 2 && t > pts[k + 1][0]) k++;
  const [t0, v0] = pts[k], [t1, v1] = pts[k + 1];
  const d = (i: number) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    return (b[1] - a[1]) / (b[0] - a[0] || 1);
  };
  const h = t1 - t0, u = Math.max(0, Math.min(1, (t - t0) / h));
  const m0 = d(k) * h, m1 = d(k + 1) * h;
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * v0 + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * v1 + (u3 - u2) * m1;
}

/* El vaso de Anduze: labio enrollado, cuello, panza en el tercio de arriba, cintura y pie
   corto de 0,45 del ancho (referencias/especies-y-maceteros.md). */
const URN: Pt[] = [[0, 0.92], [0.09, 0.88], [0.14, 0.87], [0.32, 0.95], [0.52, 0.85], [0.7, 0.63], [0.82, 0.43], [0.87, 0.37], [0.895, 0.45], [1, 0.47]];

const GLAZED: PotFinish[] = ["ceramic", "reactive", "speckled", "painted", "dipped"];

export function buildPot(s: PotSpec, r: Rng): PotGeom {
  const W = s.width, H = s.height;
  const n = 24;
  // la silueta, con un poco de azar: dos macetas del mismo molde no son iguales
  const taper = 1 + gauss(r, 0.04);
  // variantes de las formas nuevas (solo ellas gastan azar aquí: las de siempre no cambian)
  const faceOn = s.shape === "hex" && r() < 0.5;
  const square = s.shape === "tall" && r() < 0.5;
  const lip = s.shape === "bonsai" && r() < 0.6;
  const R = W / 2;
  const halfAt = (y: number): number => {
    const t = y / H;
    switch (s.shape) {
      case "terracotta": return (W / 2) * (0.97 - 0.22 * taper * t);
      case "cylinder": return (W / 2) * (t > 0.92 ? 1 - Math.pow((t - 0.92) / 0.08, 2) * 0.09 : 1);
      case "cone": return (W / 2) * (1 - 0.5 * taper * Math.pow(t, 1.15));
      case "bowl": return (W / 2) * Math.max(0.32, Math.sqrt(Math.max(0, 1 - Math.pow(t, 2.4))));
      case "trough": return (W / 2) * (1 - 0.035 * t);
      case "basket": return (W / 2) * (0.98 - 0.15 * taper * t);
      // un prisma de seis caras que se angosta: la base, 0,8 de la boca
      case "hex": return R * (1 - 0.17 * taper * t);
      case "fluted": return R * (t > 0.94 ? 0.86 * taper - Math.pow((t - 0.94) / 0.06, 2) * 0.05 : 1 - 0.14 * taper * t);
      case "urn": return R * profile(URN, t);
      case "tall": return R * (square ? 1 - 0.025 * t : t > 0.95 ? 0.95 - Math.pow((t - 0.95) / 0.05, 2) * 0.05 : 1 - 0.05 * t);
      // bandeja: con labio, el canto de abajo biselado; sin labio, redondeado («femenina»)
      case "bonsai": return R * (lip ? 0.96 - (t > 0.7 ? 0.07 * (t - 0.7) / 0.3 : 0) : 1 - (t > 0.5 ? 0.12 * Math.pow((t - 0.5) / 0.5, 2) : 0));
      // una bola un poco aplastada arriba, donde se apoya la planta; la tierra corta a 0,86 del ancho
      case "kokedama": return R * Math.sqrt(Math.max(0.06, 1 - Math.pow((t - 0.34) / 0.68, 2)));
      case "crate": return R;
      case "selfwater": return R * (t > 0.93 ? 0.94 - Math.pow((t - 0.93) / 0.07, 2) * 0.08 : 1 - 0.065 * t);
      // la mitad de abajo de una esfera cuyo centro queda apenas sobre la tierra, de fondo plano
      case "globe": return Math.sqrt(Math.max(R * R * 0.2, R * R - Math.pow(y + 0.1 * R, 2)));
    }
  };
  const half = new Float32Array(n + 1);
  for (let k = 0; k <= n; k++) half[k] = halfAt((k / n) * H);
  const rimH = s.shape === "terracotta" ? H * 0.19 : s.shape === "basket" ? H * 0.13 : s.shape === "trough" ? 4
    : s.shape === "urn" ? H * 0.08 : s.shape === "bonsai" && lip ? Math.max(3, H * 0.2) : s.shape === "selfwater" ? 4 : 0;
  const rimOut = s.shape === "terracotta" ? W * 0.035 : s.shape === "basket" ? W * 0.02 : s.shape === "trough" ? 2
    : s.shape === "urn" ? W * 0.035 : s.shape === "bonsai" && lip ? W * 0.02 : s.shape === "selfwater" ? 1 : 0;
  const mouth: PotGeom["mouth"] = s.shape === "hex" ? "hex" : s.shape === "crate" || s.shape === "bonsai" || square ? "rect"
    : s.shape === "kokedama" ? "dome" : s.shape === "globe" ? "globe" : "ellipse";
  const ry = Math.max(2.5, Math.min(6, W * 0.07));
  const g: PotGeom = {
    spec: s, half, rimH, rimOut,
    ry, wall: s.finish === "glass" ? 1.3 : Math.max(1.8, W * 0.035),
    mouth, cap: mouth === "globe" ? R * 1.1 : mouth === "dome" ? ry * 1.5 : mouth === "rect" ? ry * 1.15 : ry,
    faceOn, square, lip,
    rings: [], wet: 0, salt: [], moss: [], specks: [], pits: [], scratches: [],
    glaze: null, band: null, brass: 0, planks: [], chip: null,
    soil: { clumps: [], perlite: [], moss: null }, tag: null,
    more: {
      runs: [], blots: [], chips: [], stripes: [], dots: [], dip: null, iron: [], seam: -1, twine: [], bumps: [],
      strata: [], pebbles: [], boards: [], gauge: null, garland: 0, glossTo: H * 0.8, pools: [],
    },
  };
  const area = W * H;
  const inside = (x: number, y: number) => {
    const k = Math.min(n, Math.max(0, Math.round((y / H) * n)));
    return Math.abs(x - W / 2) < half[k];
  };
  switch (s.finish) {
    case "clay": {
      // anillos del torno, la base que chupa agua, sales que suben, a veces musgo
      for (let k = 0; k < 3; k++) g.rings.push(range(r, rimH + 4, H - 6));
      g.wet = H * range(r, 0.7, 0.86);
      for (let k = 0, m = Math.round(range(r, 2, 5)); k < m; k++) {
        const y = r() < 0.5 ? rimH + range(r, 3, 9) : g.wet - range(r, 1, 6);
        g.salt.push(blob(r, W * range(r, 0.2, 0.8), y, W * range(r, 0.1, 0.24), H * range(r, 0.015, 0.035)));
      }
      if (r() < 0.4) for (let k = 0, m = Math.round(range(r, 3, 7)); k < m; k++) {
        const y = r() < 0.6 ? H - range(r, 0.5, 3) : rimH + range(r, 0.5, 2.5);
        g.moss.push(blob(r, W * range(r, 0.15, 0.85), y, range(r, 1.5, 4), range(r, 1, 2.2)));
      }
      for (let k = 0; k < area / 90; k++) g.specks.push([W * r(), H * r(), range(r, 0.3, 0.7), r() < 0.5 ? 1 : 0]);
      break;
    }
    case "ceramic": {
      for (let k = 0; k < 2; k++) g.rings.push(range(r, 6, H - 10));
      const foot = H * range(r, 0.06, 0.1);
      const drips: [number, number, number][] = [];
      for (let k = 0, m = Math.round(range(r, 1, 4)); k < m; k++) drips.push([W * range(r, 0.15, 0.85), range(r, 1.5, foot * 0.9), range(r, 1.2, 2.4)]);
      g.glaze = { foot, drips };
      if (r() < 0.5) for (let k = 0; k < area / 60; k++) g.specks.push([W * r(), H * r(), range(r, 0.3, 0.6), 1]);
      if (r() < 0.45) g.band = { y: H * range(r, 0.14, 0.3), h: range(r, 2, 4.5), double: r() < 0.4 };
      break;
    }
    case "dark": {
      if (r() < 0.6) g.brass = H * range(r, 0.08, 0.16);
      for (let k = 0, m = Math.round(range(r, 1, 4)); k < m; k++) {
        const x = W * range(r, 0.2, 0.8), y = H * range(r, 0.2, 0.85), l = range(r, 3, 7), a = gauss(r, 0.3);
        g.scratches.push([x, y, x + Math.cos(a) * l, y + Math.sin(a) * l]);
      }
      break;
    }
    case "stone": {
      for (let k = 0; k < area / 30; k++) g.specks.push([W * r(), H * r(), range(r, 0.3, 0.8), r() < 0.6 ? 1 : 0]);
      for (let k = 0; k < area / 160; k++) g.pits.push([W * r(), H * r(), range(r, 0.5, 1.2)]);
      break;
    }
    case "wood": {
      const w = range(r, 16, 22);
      if (s.shape !== "crate") for (let x = w * range(r, 0.4, 1); x < W - 4; x += w * range(r, 0.85, 1.15)) g.planks.push(x);
      break;
    }
    default: finishMore(g, r, halfAt);
  }
  shapeMore(g, r);
  // una desportilladura en el borde, a veces
  const brittle = s.finish === "clay" || s.finish === "ceramic" || s.finish === "stone";
  const brittleNew = !brittle && (GLAZED.includes(s.finish) || s.finish === "concrete" || s.finish === "terrazzo") && (mouth === "ellipse" || mouth === "hex");
  if ((brittle || brittleNew) && r() < 0.45) {
    const x = W * range(r, 0.15, 0.85);
    g.chip = blob(r, x, g.ry * 0.9 * (r() < 0.5 ? 1 : -0.3), range(r, 1.6, 3.2), range(r, 1.2, 2.2));
  }
  // la tierra: grumos oscuros y perlita; en una boca rectangular, repartidos en el rectángulo
  const rx = halfAt(0) + rimOut - g.wall;
  const soilAt = (): [number, number] => {
    if (mouth === "rect") return [W / 2 + (r() * 2 - 1) * rx, range(r, -g.cap + g.wall * 0.6, g.ry * 0.5 - g.wall * 0.4)];
    const t = r() * Math.PI * 2, q = Math.sqrt(r());
    const k = mouth === "dome" ? 0.3 : 1;
    return [W / 2 + Math.cos(t) * rx * q * k, Math.sin(t) * g.ry * 0.7 * q * k + g.ry * (mouth === "dome" ? -0.6 : 0.35)];
  };
  const kSoil = mouth === "dome" ? 0.25 : 1;
  for (let k = 0; k < rx * 0.9 * kSoil; k++) { const [x, y] = soilAt(); g.soil.clumps.push([x, y, range(r, 0.5, 1.3)]); }
  for (let k = 0; k < rx * 0.35 * kSoil; k++) { const [x, y] = soilAt(); g.soil.perlite.push([x, y, range(r, 0.4, 0.8)]); }
  if (s.finish === "clay" && r() < 0.35) g.soil.moss = blob(r, W / 2 + rx * range(r, -0.6, 0.6), g.ry * 0.4, rx * range(r, 0.15, 0.3), g.ry * 0.35);
  // una etiqueta clavada, a un costado para no tapar la planta (no en la bandeja, la bola ni la esfera)
  const tagless = s.shape === "trough" || s.shape === "bonsai" || s.shape === "kokedama" || s.shape === "globe";
  const wantTag = s.tag ?? (W >= 48 && !tagless && r() < 0.22);
  if (wantTag) g.tag = { x: W / 2 + (r() < 0.5 ? -1 : 1) * rx * range(r, 0.45, 0.7), a: gauss(r, 0.12), h: range(r, 15, 19) };
  void inside;
  return g;
}

/** Lo de cada terminación nueva, decidido con el azar del macetero. */
function finishMore(g: PotGeom, r: Rng, halfAt: (y: number) => number) {
  const s = g.spec, W = s.width, H = s.height, m = g.more, area = W * H;
  const top = g.rimH + 1;
  switch (s.finish) {
    case "reactive": {
      // chorros que bajan desde la boca y se frenan antes del pie, que queda sin esmaltar
      const foot = H * range(r, 0.06, 0.1);
      g.glaze = { foot, drips: [] };
      for (let k = 0, c = Math.round(range(r, 4, 7) * Math.max(0.7, W / 60)); k < c; k++)
        m.runs.push([range(r, 0.04, 0.96), Math.min(H - foot - top - 3, H * range(r, 0.22, 0.68)), range(r, 1.6, 3.4)]);
      break;
    }
    case "speckled": {
      // manganeso granular: motas de 0,5 a 1 px repartidas parejo, alguna de 1,5; y hierro que florece con halo
      for (let k = 0; k < area / 14; k++) g.specks.push([W * r(), H * r(), r() < 0.92 ? range(r, 0.5, 1) : 1.5, 1]);
      for (let k = 0; k < area / 420; k++) m.iron.push([W * r(), H * range(r, 0.05, 0.9), range(r, 0.9, 1.5)]);
      g.glaze = { foot: H * range(r, 0.05, 0.08), drips: [] };
      break;
    }
    case "concrete": {
      // poros de aire atrapado (hasta 4 px), granos, manchas de humedad abajo y la junta del molde
      for (let k = 0; k < area / 110; k++) g.pits.push([W * r(), H * r(), r() < 0.8 ? range(r, 0.5, 1.2) : range(r, 1.2, 2)]);
      for (let k = 0; k < area / 35; k++) g.specks.push([W * r(), H * r(), range(r, 0.3, 0.7), r() < 0.5 ? 1 : 0]);
      for (let k = 0, c = Math.round(range(r, 3, 6)); k < c; k++)
        m.blots.push({ pts: blob(r, W * r(), H * range(r, 0.15, 0.85), W * range(r, 0.08, 0.2), H * range(r, 0.04, 0.1)), tone: r() < 0.5 ? 0 : 1 });
      g.wet = H * range(r, 0.82, 0.93);
      m.seam = r() < 0.75 ? range(r, 0.58, 0.74) : -1;
      break;
    }
    case "matteblack": {
      for (let k = 0, c = Math.round(range(r, 0, 2)); k < c; k++) {
        const x = W * range(r, 0.2, 0.8), y = H * range(r, 0.2, 0.85), l = range(r, 2, 5), a = gauss(r, 0.3);
        g.scratches.push([x, y, x + Math.cos(a) * l, y + Math.sin(a) * l]);
      }
      break;
    }
    case "terrazzo": {
      // fragmentos de piedra en una matriz clara, un tercio de la superficie: la mayoría de 1 a 2,4 px
      // (tamiz n.º 1–2), algunos venecianos de hasta 4,8. Cerca de la silueta se ven de canto.
      const target = area * 0.32;
      const weights = [0.22, 0.2, 0.2, 0.18, 0.2];
      let covered = 0;
      for (let k = 0; k < 1400 && covered < target; k++) {
        const th = range(r, 0.04, 0.96) * Math.PI, f = (1 - Math.cos(th)) / 2, y = H * r();
        const size = r() < 0.82 ? range(r, 0.9, 2.4) : range(r, 2.4, 4.8);
        const squash = Math.max(0.3, Math.sin(th));
        const x = W / 2 + (2 * f - 1) * halfAt(y);
        const sides = 3 + Math.floor(r() * 4), rot = r() * 6.28;
        const pts: Pt[] = [];
        for (let j = 0; j < sides; j++) {
          const a = rot + (j / sides) * Math.PI * 2 + gauss(r, 0.2), q = (size / 2) * range(r, 0.65, 1.15);
          pts.push([x + Math.cos(a) * q * squash, y + Math.sin(a) * q]);
        }
        let u = r(), c = 0;
        while (c < weights.length - 1 && u > weights[c]) { u -= weights[c]; c++; }
        m.chips.push({ pts, c });
        covered += size * size * 0.55 * squash;
      }
      break;
    }
    case "copper": {
      // la tenorita oscurece a manchas; el verdín chorrea desde el labio y se junta abajo
      for (let k = 0, c = Math.round(range(r, 6, 12)); k < c; k++)
        m.blots.push({ pts: blob(r, W * range(r, 0.1, 0.9), H * range(r, 0.15, 0.85), W * range(r, 0.04, 0.11), H * range(r, 0.025, 0.07)), tone: r() < 0.6 ? 0 : 1 });
      for (let k = 0, c = Math.round(range(r, 3, 7)); k < c; k++)
        m.runs.push([range(r, 0.05, 0.95), H * range(r, 0.12, 0.5), range(r, 1.3, 2.8)]);
      // el verdín se junta abajo a manchones que se tocan, no en una franja pareja: más alto
      // donde llega un chorro, casi nada entre medio
      g.wet = H * range(r, 0.84, 0.93);
      const low = H - g.wet;
      for (let x = range(r, -4, 4); x < W + 4; x += range(r, 5, 10)) m.pools.push([x, range(r, 3, 7), low * range(r, 0.2, 1.1)]);
      for (const [f, len] of m.runs) if (g.rimH + len > g.wet - low) m.pools.push([W * f, range(r, 2.5, 4.5), low * range(r, 1.2, 1.8)]);
      break;
    }
    case "painted": {
      if (r() < 0.5) {
        // rayas a mano: grosor desparejo, un poco onduladas
        const c = Math.round(range(r, 3, 6)), y0 = H * 0.14, y1 = H * 0.84;
        for (let k = 0; k < c; k++) m.stripes.push([y0 + ((y1 - y0) * (k + 0.5)) / c + gauss(r, 0.6), range(r, 2, 4.6), r() * 6]);
      } else {
        // lunares en tresbolillo: cada fila corrida medio paso
        const step = range(r, 7, 9), da = Math.PI / Math.round(range(r, 6, 8)), rad = range(r, 1.5, 2.2);
        let row = 0;
        for (let y = H * 0.12 + step / 2; y < H * 0.86; y += step, row++)
          for (let a = (row % 2 ? da / 2 : 0) + da / 2; a < Math.PI; a += da) m.dots.push([a + gauss(r, 0.02), y + gauss(r, 0.3), rad * range(r, 0.85, 1.1)]);
      }
      g.glaze = { foot: H * range(r, 0.05, 0.08), drips: [] };
      break;
    }
    case "dipped": {
      // el pie en barro crudo; la línea del baño, inclinada y ondulada, con gotas; a veces un segundo baño en la boca
      const y0 = H * range(r, 0.5, 0.68), y1 = y0 + gauss(r, 0.05) * H;
      const drops: [number, number, number][] = [];
      for (let k = 0, c = Math.round(range(r, 1, 4)); k < c; k++) drops.push([W * range(r, 0.1, 0.9), range(r, 2, 6), range(r, 1.2, 2.2)]);
      m.dip = { y0, y1, ph: r() * 6, drops, rim: r() < 0.45 ? [H * range(r, 0.1, 0.2), H * range(r, 0.1, 0.2)] : null };
      m.glossTo = Math.min(y0, y1) - 2;
      break;
    }
    case "moss": {
      // matas de musgo, más claras y más oscuras, y grumos que asoman por la silueta
      for (let k = 0, c = Math.round(area / 30); k < c; k++) {
        // en la kokedama también sobre la cúpula
        const y = range(r, s.shape === "kokedama" ? -g.cap * 0.8 : 0, H), x = W / 2 + (r() * 2 - 1) * halfAt(y);
        m.blots.push({ pts: blob(r, x, y, range(r, 1.2, 3), range(r, 1, 2.2)), tone: r() < 0.55 ? 0 : 1 });
      }
      for (let k = 0, c = Math.round(H / 3.2); k < c; k++) m.bumps.push([range(r, 0.04, 0.97), (r() < 0.5 ? -1 : 1) * range(r, 0.9, 2)]);
      break;
    }
    case "glass": {
      // un terrario: grava abajo, una capa fina de carbón y la tierra
      const gravel = H * range(r, 0.2, 0.32);
      m.strata = [gravel, range(r, 1.2, 2)];
      for (let k = 0; k < W * 0.9; k++) {
        const y = H - range(r, 0.6, gravel - 0.5);
        m.pebbles.push([W / 2 + (r() * 2 - 1) * (halfAt(y) - 2), y, range(r, 0.8, 1.8)]);
      }
      break;
    }
  }
}

/** Lo de cada forma nueva. */
function shapeMore(g: PotGeom, r: Rng) {
  const s = g.spec, H = s.height, m = g.more;
  switch (s.shape) {
    case "kokedama":
      // el hilo: vueltas en direcciones cruzadas, varias por debajo. Una inclinación negativa
      // arquea la vuelta hacia arriba: sin ellas el hilo se juntaba abajo y la cúpula quedaba pelada
      for (let k = 0, c = Math.round(range(r, 6, 9)); k < c; k++) m.twine.push([range(r, -1.4, 1.4), range(r, 0.25, 1.25) * (k % 3 === 1 ? -1 : 1)]);
      break;
    case "crate": {
      // tablas de pallet: 4,5 a 6,6 veces su grosor, con rendijas de 2 a 4 px
      const c = Math.max(2, Math.round(H / range(r, 12, 16)));
      for (let k = 0; k < c; k++) m.boards.push(k / c);
      break;
    }
    case "selfwater": m.gauge = [range(r, 0.6, 0.78), range(r, 0.2, 0.9)]; break;
    case "urn": m.garland = H * range(r, 0.24, 0.29); break;
  }
}

function blob(r: Rng, cx: number, cy: number, rx: number, ry: number): Pt[] {
  const out: Pt[] = [];
  const ph = r() * 6;
  for (let k = 0; k < 10; k++) {
    const t = (k / 10) * Math.PI * 2;
    const q = 1 + 0.25 * Math.sin(t * 3 + ph) + gauss(r, 0.08);
    out.push([cx + Math.cos(t) * rx * q, cy + Math.sin(t) * ry * q]);
  }
  return out;
}

export interface PotColors {
  body: string;
  rimTop: string;
  inner: string;
  soil: string;
  clump: string;
  perlite: string;
  wet: string;
  salt: string;
  moss: string;
  foot: string;
  accent: string;
  wood: string;
  woodLight: string;
  brass: string;
  cord: string;
  tag: string;
  ink: string;
  line: string;
  // — t6 —
  /** El segundo tono de la terminación: el chorro del reactivo, la mota del gres, el poro del concreto, la raya o el lunar pintado, el verdín, el esmalte del sumergido, el hilo de la kokedama. */
  second: string;
  /** El tercero: el quiebre del reactivo, la tenorita, el barro crudo del sumergido, el verdín claro, el reflejo del vidrio. */
  third: string;
  /** Los fragmentos del terrazo. */
  chips: string[];
  /** El agua del visor del autorriego. */
  water: string;
  /** El plato bajo de la kokedama y de la esfera: pizarra, no el material de la bola. */
  dish: string;
}

/* Tonos de las terminaciones nuevas cuando la paleta no los trae (una paleta propia,
   `monochrome`): se derivan de las seis de siempre para que sigan conviviendo. */
const FALLBACK: Record<string, (p: Palette) => string> = {
  reactive: (p) => mix(p.needles[0], p.pots.dark, 0.4),
  reactiveRun: (p) => mix(p.needles[0], p.cream, 0.5),
  reactiveBreak: (p) => p.pots.clay,
  speckled: (p) => p.pots.ceramic,
  speck: (p) => p.pots.dark,
  concrete: (p) => p.pots.stone,
  concretePore: (p) => p.pots.dark,
  matteblack: (p) => p.pots.dark,
  matteEdge: (p) => mix(p.pots.dark, p.pots.stone, 0.3),
  terrazzo: (p) => p.pots.ceramic,
  chipRed: (p) => p.autumn[1] ?? p.pots.clay,
  chipGreen: (p) => p.needles[0],
  chipBlack: (p) => p.soil,
  chipOchre: (p) => p.pollen,
  chipGray: (p) => p.pots.stone,
  copper: (p) => p.pots.clay,
  copperDark: (p) => mix(p.pots.clay, p.soil, 0.5),
  verdigris: (p) => p.needles[0],
  verdigrisLight: (p) => mix(p.needles[0], p.cream, 0.4),
  painted: (p) => p.pots.ceramic,
  paintStripe: (p) => p.flowers[3] ?? p.flowers[0],
  paintDot: (p) => p.pots.clay,
  dipped: (p) => mix(p.leaves[1] ?? p.leaves[0], p.cream, 0.3),
  dippedRim: (p) => p.cream,
  dippedClay: (p) => p.pots.clay,
  moss: (p) => p.leaves[3] ?? p.leaves[0],
  jute: (p) => p.pots.wicker,
  glass: (p) => p.pots.stone,
  glassShine: (p) => p.cream,
  water: (p) => p.needles[0],
};

/** Un tono de maceteros de la paleta, por nombre; si no lo trae, derivado. */
export function potTone(p: Palette, key: string): string {
  return (p.pots as Record<string, string | undefined>)[key] ?? FALLBACK[key]?.(p) ?? p.pots.stone;
}

/** Los colores del macetero, de la paleta y su terminación. */
export function potColors(s: PotSpec, p: Palette): PotColors {
  const t = (k: string) => potTone(p, k);
  // la bandeja de bonsái sin esmaltar es más oscura que la maceta de barro: gres pardo
  const base = s.color ?? (s.shape === "bonsai" && s.finish === "clay" ? mix(p.pots.clay, p.pots.dark, 0.35) : t(s.finish));
  // con un color propio, los tonos segundos salen de él
  const own = (k: string, dh: number, ds: number, dl: number) => (s.color ? shift(s.color, dh, ds, dl) : t(k));
  let second = base, third = base;
  switch (s.finish) {
    case "reactive": second = own("reactiveRun", 0, 0.05, 0.18); third = own("reactiveBreak", 30, -0.2, -0.05); break;
    case "speckled": second = own("speck", 0, -0.1, -0.45); third = p.pots.clay; break;
    case "concrete": second = own("concretePore", 0, 0, -0.14); break;
    case "matteblack": second = own("matteEdge", 0, 0, 0.08); break;
    case "copper": second = own("verdigris", 160, -0.1, 0.1); third = own("copperDark", 0, -0.1, -0.2); break;
    case "painted": second = t("paintStripe"); third = t("paintDot"); break;
    case "dipped": second = own("dippedRim", 0, -0.1, 0.12); third = t("dippedClay"); break;
    case "moss": second = t("jute"); third = shift(base, 0, 0.03, 0.06); break;
    case "glass": second = t("glassShine"); third = base; break;
  }
  if (s.shape === "kokedama" && s.finish !== "moss") second = t("jute");
  return {
    body: base,
    rimTop: s.finish === "matteblack" ? second : s.finish === "reactive" ? mix(base, third, 0.5) : shift(base, 0, -0.02, 0.06),
    inner: shift(base, 0, 0, -0.22),
    soil: p.soil,
    clump: shift(p.soil, 0, 0, -0.06),
    perlite: mix(p.cream, p.soil, 0.25),
    wet: shift(base, 0, 0.06, -0.07),
    salt: shift(base, 8, -0.2, 0.08),
    moss: mix(p.leaves[3] ?? p.leaves[0], p.soil, 0.25),
    foot: s.finish === "dipped" ? third : mix(p.pots.clay, base, 0.45),
    accent: mix(p.flowers[1] ?? p.flowers[0], base, 0.35),
    wood: p.pots.wood,
    woodLight: shift(p.pots.wood, 0, 0, 0.07),
    brass: mix(p.pollen, base, 0.25),
    cord: mix(p.cream, p.pots.wood, 0.3),
    tag: mix(p.cream, "#ffffff", 0.35),
    ink: shift(base, 0, 0, -0.2),
    line: shift(base, 0, 0, -0.13),
    second, third,
    chips: s.finish === "copper" ? [own("verdigrisLight", 160, -0.15, 0.2)] : ["chipRed", "chipGreen", "chipBlack", "chipOchre", "chipGray"].map(t),
    water: t("water"),
    dish: mix(p.pots.dark, p.pots.stone, 0.3),
  };
}

/** Cuánto se extiende el dibujo fuera de la caja del cuerpo, para la imagen. */
export function potExtent(g: PotGeom): { left: number; top: number; right: number; bottom: number } {
  const s = g.spec;
  return { left: 12, right: 12, top: (g.tag ? g.tag.h + 6 : 0) + g.cap + 4, bottom: s.legs + (s.saucer ? 5 : 0) + 24 };
}

type Strip = (f0: number, f1: number, y0?: number, y1?: number) => Path2D;
type Poly = (pts: Pt[]) => Path2D;

/**
 * Pinta el macetero con el contexto ubicado en la esquina de arriba a la izquierda de su
 * cuerpo. `hanging`: colgado en un macramé (la red se pinta aquí; las cuerdas de arriba,
 * que llegan al elemento, las pinta el dibujo en cada cuadro).
 */
export function paintPot(c: CanvasRenderingContext2D, g: PotGeom, col: PotColors, hanging: boolean) {
  const s = g.spec, W = s.width, H = s.height, n = g.half.length - 1;
  const hf = (y: number) => {
    const t = Math.max(0, Math.min(n, (y / H) * n)), k = Math.floor(t), f = t - k;
    return k >= n ? g.half[n] : g.half[k] * (1 - f) + g.half[k + 1] * f;
  };
  const X = (f: number, y: number) => W / 2 + (2 * f - 1) * hf(y);
  /** Una franja vertical que sigue la curva del cuerpo, entre las fracciones f0 y f1 del ancho. */
  const strip: Strip = (f0, f1, y0 = 0, y1 = H) => {
    const p = new Path2D();
    const m = 12;
    for (let k = 0; k <= m; k++) { const y = y0 + ((y1 - y0) * k) / m; (k ? p.lineTo(X(f0, y), y) : p.moveTo(X(f0, y), y)); }
    for (let k = m; k >= 0; k--) { const y = y0 + ((y1 - y0) * k) / m; p.lineTo(X(f1, y), y); }
    p.closePath();
    return p;
  };
  const poly: Poly = (pts) => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };
  // la kokedama es una bola: el cuerpo sigue por encima de la tierra, en una cúpula
  const body = g.mouth === "dome" ? ball(g, hf) : strip(0, 1);
  const bottomHalf = hf(H);
  let widest = 0;
  for (let k = 0; k <= n; k++) widest = Math.max(widest, g.half[k]);
  const round = s.shape === "kokedama" || s.shape === "globe";
  const below = s.legs + (s.saucer ? 5 : 0);
  // colgadas, la bola y la esfera no llevan plato

  // sombra de contacto, corrida a la derecha: la luz viene de arriba a la izquierda
  if (!hanging) {
    c.fillStyle = "rgba(0,0,0,0.22)";
    c.beginPath();
    c.ellipse(W / 2 + 2, H + below, (s.saucer ? Math.max(bottomHalf + 8, round ? widest * 0.85 : 0) : s.legs ? hf(H) * 1.05 : round ? widest * 0.6 : bottomHalf) + 2, 2.6, 0, 0, Math.PI * 2);
    c.fill();
  }
  // patas: de madera con travesaño y punteras de bronce; en la bandeja de bonsái, dos pies de nube
  if (s.legs > 0 && s.shape === "bonsai") {
    for (const x of [W / 2 - bottomHalf * 0.74, W / 2 + bottomHalf * 0.74]) {
      const foot = poly([[x - 4.5, H - 0.5], [x + 4.5, H - 0.5], [x + 3.6, H + s.legs], [x + 1.2, H + s.legs - 1.1], [x - 1.2, H + s.legs - 1.1], [x - 3.6, H + s.legs]]);
      c.fillStyle = shift(col.body, 0, 0, -0.05); c.fill(foot);
      c.fillStyle = "rgba(0,0,0,0.2)"; c.fill(poly([[x + 1, H - 0.5], [x + 4.5, H - 0.5], [x + 3.6, H + s.legs], [x + 1.2, H + s.legs - 1.1]]));
    }
  } else if (s.legs > 0) {
    const legs: [number, number, number, number][] = s.shape === "trough"
      ? [[6, H, 6, H + s.legs], [W - 6, H, W - 6, H + s.legs]]
      : [[W / 2 - bottomHalf * 0.8, H - 1, W / 2 - bottomHalf * 0.8 - s.legs * 0.35, H + s.legs],
         [W / 2 + bottomHalf * 0.15, H - 1, W / 2 + bottomHalf * 0.2, H + s.legs * 0.92],
         [W / 2 + bottomHalf * 0.8, H - 1, W / 2 + bottomHalf * 0.8 + s.legs * 0.35, H + s.legs]];
    c.lineCap = "round";
    for (const [x0, y0, x1, y1] of legs) {
      c.strokeStyle = col.wood; c.lineWidth = s.shape === "trough" ? 6 : 2.6;
      c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
      c.strokeStyle = col.woodLight; c.lineWidth = 0.8;
      c.beginPath(); c.moveTo(x0 - 0.7, y0); c.lineTo(x1 - 0.7, y1); c.stroke();
      if (s.shape !== "trough") { c.fillStyle = col.brass; c.beginPath(); c.arc(x1, y1 - 0.6, 1.4, 0, Math.PI * 2); c.fill(); }
    }
    if (s.shape !== "trough") {
      const t = 0.55, a = legs[0], b = legs[2];
      c.strokeStyle = col.wood; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo(a[0] + (a[2] - a[0]) * t, a[1] + (a[3] - a[1]) * t); c.lineTo(b[0] + (b[2] - b[0]) * t, b[1] + (b[3] - b[1]) * t); c.stroke();
    }
  }
  // el plato: la superficie de atrás ahora, el labio de adelante después del cuerpo
  const sx = round ? Math.max(bottomHalf + 7, widest * 0.85) : bottomHalf + 7;
  // el plato: pizarra bajo la bola y la esfera; bajo un sumergido, del barro del pie
  const dish = round ? col.dish : s.finish === "dipped" ? col.foot : col.body;
  if (s.saucer && !(hanging && round)) {
    c.fillStyle = shift(dish, 0, 0, 0.04);
    c.beginPath(); c.ellipse(W / 2, H + 0.5, sx, 2.2, 0, 0, Math.PI * 2); c.fill();
  }

  // el cuerpo
  if (s.finish === "glass") paintGlass(c, g, col, strip, hf);
  else {
    c.fillStyle = col.body;
    c.fill(body);
    c.save();
    c.clip(body);
    shapeUnder(c, g, col, hf);
    paintMaterial(c, g, col, strip, poly, hf);
    shapeOver(c, g, col, strip, hf);
    // volumen: franjas que siguen la curva, la izquierda iluminada y la derecha en sombra
    shade(c, g, strip);
    if (g.rimH > 0) {
      c.fillStyle = "rgba(0,0,0,0.2)";
      c.fill(strip(0, 1, g.rimH, g.rimH + 2.5));
    }
    if (g.more.twine.length) twine(c, g, col);
    c.restore();
    // grumos de musgo que asoman por la silueta
    if (g.more.bumps.length) {
      for (const [t, q] of g.more.bumps) {
        const y = t * H, side = Math.sign(q), x = W / 2 + side * (hf(y) - 0.6);
        c.fillStyle = side < 0 ? col.third : shift(col.body, 0, 0, -0.1);
        c.beginPath(); c.arc(x, y, Math.abs(q), 0, Math.PI * 2); c.fill();
      }
    }
  }

  // la banda del borde, más ancha que el cuerpo
  if (g.rimH > 0) {
    const top = hf(0) + g.rimOut, bot = hf(g.rimH) + g.rimOut * 0.9;
    const rim = poly([[W / 2 - top, 0], [W / 2 - bot, g.rimH], [W / 2 + bot, g.rimH], [W / 2 + top, 0]]);
    c.fillStyle = s.finish === "wicker" ? shift(col.body, 0, 0, -0.03) : shift(col.body, 0, 0, 0.03);
    c.fill(rim);
    c.save();
    c.clip(rim);
    if (s.finish === "wicker") {
      // borde trenzado: espiga
      c.strokeStyle = col.line; c.lineWidth = 0.8;
      for (let x = W / 2 - top - 4; x < W / 2 + top + 4; x += 3.2) {
        c.beginPath(); c.moveTo(x, 0.5); c.lineTo(x + 2.2, g.rimH / 2); c.lineTo(x, g.rimH - 0.5); c.stroke();
      }
    }
    // el esmalte reactivo se adelgaza en el labio y deja ver el barro: el quiebre
    if (s.finish === "reactive") { c.fillStyle = mix(col.body, col.third, 0.55); c.fillRect(0, 0, W, g.rimH * 0.45); }
    if (s.finish === "copper") { c.fillStyle = shift(col.body, 0, 0.05, 0.08); c.fillRect(0, 0, W, g.rimH * 0.4); }
    const rs = (f0: number, f1: number) => poly([[W / 2 + (2 * f0 - 1) * top, 0], [W / 2 + (2 * f0 - 1) * bot, g.rimH], [W / 2 + (2 * f1 - 1) * bot, g.rimH], [W / 2 + (2 * f1 - 1) * top, 0]]);
    c.fillStyle = "rgba(255,255,255,0.12)"; c.fill(rs(0.14, 0.22));
    c.fillStyle = "rgba(0,0,0,0.12)"; c.fill(rs(0.6, 0.8));
    c.fillStyle = "rgba(0,0,0,0.22)"; c.fill(rs(0.8, 1));
    c.restore();
  }
  if (s.saucer && !(hanging && round)) {
    // el labio del plato, por delante del pie de la maceta
    const lip = poly([[W / 2 - sx, H], [W / 2 + sx, H], [W / 2 + sx - 2, H + 5], [W / 2 - sx + 2, H + 5]]);
    c.fillStyle = dish; c.fill(lip);
    c.fillStyle = "rgba(0,0,0,0.16)"; c.fill(poly([[W / 2 + sx * 0.3, H], [W / 2 + sx, H], [W / 2 + sx - 2, H + 5], [W / 2 + sx * 0.3, H + 5]]));
    c.fillStyle = "rgba(255,255,255,0.1)"; c.fill(poly([[W / 2 - sx, H], [W / 2 - sx * 0.6, H], [W / 2 - sx * 0.6, H + 5], [W / 2 - sx + 2, H + 5]]));
  }

  // la boca, vista un poco desde arriba: borde con espesor, pared de adentro, tierra hundida
  const rx = hf(0) + g.rimOut, ry = g.ry;
  mouth(c, g, col, rx, ry, poly);
  if (g.chip) { c.fillStyle = col.inner; c.fill(poly(g.chip)); }

  // la etiqueta: una estaca blanca con algo escrito
  if (g.tag) {
    const t = g.tag;
    c.save();
    c.translate(t.x, g.mouth === "rect" ? -ry * 0.2 : ry * 0.4);
    c.rotate(t.a);
    c.fillStyle = col.tag;
    c.beginPath();
    c.moveTo(-1, 0); c.lineTo(-1, -t.h + 7); c.lineTo(-3.5, -t.h + 7); c.lineTo(-3.5, -t.h); c.lineTo(3.5, -t.h); c.lineTo(3.5, -t.h + 7); c.lineTo(1, -t.h + 7); c.lineTo(1, 0);
    c.closePath(); c.fill();
    c.strokeStyle = col.ink; c.lineWidth = 0.6;
    c.beginPath(); c.moveTo(-2.2, -t.h + 2.2); c.lineTo(2, -t.h + 2.2); c.moveTo(-2.2, -t.h + 4.2); c.lineTo(1, -t.h + 4.2); c.stroke();
    c.restore();
  }

  // colgado: la red de macramé por delante, el nudo de abajo y la borla (la bola y la esfera
  // cuelgan de sus tres cuerdas, sin red)
  if (hanging && !round) {
    c.strokeStyle = col.cord; c.lineWidth = 1.1; c.lineCap = "round";
    const a = [X(0.06, 0), X(0.5, 0), X(0.94, 0)];
    const mid = H * 0.48, kL = [X(0.28, mid), mid] as const, kR = [X(0.72, mid), mid] as const;
    const gy = H + 5;
    c.beginPath();
    c.moveTo(a[0], 0); c.lineTo(kL[0], kL[1]); c.lineTo(a[1], 0); c.lineTo(kR[0], kR[1]); c.lineTo(a[2], 0);
    c.moveTo(kL[0], kL[1]); c.lineTo(W / 2, gy); c.lineTo(kR[0], kR[1]);
    c.moveTo(X(0.02, mid * 0.9), mid * 0.9); c.lineTo(W / 2 - 1, gy);
    c.moveTo(X(0.98, mid * 0.9), mid * 0.9); c.lineTo(W / 2 + 1, gy);
    c.stroke();
    c.fillStyle = col.cord;
    for (const [x, y] of [kL, kR]) { c.beginPath(); c.ellipse(x, y, 1.8, 1.4, 0, 0, Math.PI * 2); c.fill(); }
    c.fillRect(W / 2 - 2.6, gy - 1, 5.2, 4.2);
    c.lineWidth = 0.8;
    c.beginPath();
    for (let k = -3; k <= 3; k++) { c.moveTo(W / 2 + k * 0.7, gy + 3); c.lineTo(W / 2 + k * 1.3, gy + 15 + Math.abs(k) * -0.8); }
    c.stroke();
  }
}

/**
 * La piel del macetero para el 3D: lo mismo que pinta `paintPot` sobre el cuerpo (el material, el
 * relieve, las tablas, el hilo, la banda del borde, la red de un colgado), sin las franjas de luz
 * y sombra ni la boca: la luz la pone la escena y la boca es geometría. El renderizador 3D la
 * proyecta de frente sobre el cuerpo de revolución. Con el contexto en la esquina de arriba a la
 * izquierda del cuerpo (la boca en y = 0; la cúpula de la kokedama sube hasta −cap). En vidrio
 * pinta lo de adentro (las capas de tierra): el vidrio lo pone el 3D.
 */
export function paintPotSkin(c: CanvasRenderingContext2D, g: PotGeom, col: PotColors, hanging: boolean) {
  const s = g.spec, W = s.width, H = s.height, n = g.half.length - 1;
  const hf = (y: number) => {
    const t = Math.max(0, Math.min(n, (y / H) * n)), k = Math.floor(t), f = t - k;
    return k >= n ? g.half[n] : g.half[k] * (1 - f) + g.half[k + 1] * f;
  };
  const X = (f: number, y: number) => W / 2 + (2 * f - 1) * hf(y);
  const strip: Strip = (f0, f1, y0 = 0, y1 = H) => {
    const p = new Path2D();
    const m = 12;
    for (let k = 0; k <= m; k++) { const y = y0 + ((y1 - y0) * k) / m; (k ? p.lineTo(X(f0, y), y) : p.moveTo(X(f0, y), y)); }
    for (let k = m; k >= 0; k--) { const y = y0 + ((y1 - y0) * k) / m; p.lineTo(X(f1, y), y); }
    p.closePath();
    return p;
  };
  const poly: Poly = (pts) => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); return p; };
  if (s.finish === "glass") {
    // solo lo de adentro: sin el tinte, los reflejos ni el canto (los pone el vidrio 3D)
    c.save();
    c.beginPath(); c.rect(-W, -g.cap - 2, W * 3, H + g.cap + 4); c.clip();
    const a = c.globalAlpha;
    c.fillStyle = mix(col.soil, col.wood, 0.28);
    c.fillRect(-4, -g.cap - 4, W + 8, H + g.cap + 8);
    paintGlassInside(c, g, col, hf);
    c.globalAlpha = a;
    c.restore();
    return;
  }
  // un rectángulo más grande que el cuerpo: el filtrado de la textura en la silueta no toma el fondo
  c.fillStyle = col.body;
  c.fillRect(-4, -g.cap - 4, W + 8, H + g.cap + 8);
  c.save();
  shapeUnder(c, g, col, hf);
  paintMaterial(c, g, col, strip, poly, hf);
  shapeOver(c, g, col, strip, hf);
  if (g.more.twine.length) twine(c, g, col, false);
  c.restore();
  if (g.rimH > 0) {
    const top = hf(0) + g.rimOut, bot = hf(g.rimH) + g.rimOut * 0.9;
    const rim = poly([[W / 2 - top, 0], [W / 2 - bot, g.rimH], [W / 2 + bot, g.rimH], [W / 2 + top, 0]]);
    c.fillStyle = s.finish === "wicker" ? shift(col.body, 0, 0, -0.03) : shift(col.body, 0, 0, 0.03);
    c.fillRect(-4, 0, W + 8, g.rimH);
    c.save();
    c.clip(rim);
    if (s.finish === "wicker") {
      c.strokeStyle = col.line; c.lineWidth = 0.8;
      for (let x = W / 2 - top - 4; x < W / 2 + top + 4; x += 3.2) {
        c.beginPath(); c.moveTo(x, 0.5); c.lineTo(x + 2.2, g.rimH / 2); c.lineTo(x, g.rimH - 0.5); c.stroke();
      }
    }
    if (s.finish === "reactive") { c.fillStyle = mix(col.body, col.third, 0.55); c.fillRect(0, 0, W, g.rimH * 0.45); }
    if (s.finish === "copper") { c.fillStyle = shift(col.body, 0, 0.05, 0.08); c.fillRect(0, 0, W, g.rimH * 0.4); }
    c.restore();
  }
  if (hanging && g.mouth !== "dome" && g.mouth !== "globe") {
    // la red de macramé, pegada al cuerpo
    c.strokeStyle = col.cord; c.lineWidth = 1.1; c.lineCap = "round";
    const a = [X(0.06, 0), X(0.5, 0), X(0.94, 0)];
    const mid = H * 0.48, kL = [X(0.28, mid), mid] as const, kR = [X(0.72, mid), mid] as const;
    c.beginPath();
    c.moveTo(a[0], 0); c.lineTo(kL[0], kL[1]); c.lineTo(a[1], 0); c.lineTo(kR[0], kR[1]); c.lineTo(a[2], 0);
    c.moveTo(kL[0], kL[1]); c.lineTo(W / 2, H); c.lineTo(kR[0], kR[1]);
    c.stroke();
    c.fillStyle = col.cord;
    for (const [x, y] of [kL, kR]) { c.beginPath(); c.ellipse(x, y, 1.8, 1.4, 0, 0, Math.PI * 2); c.fill(); }
  }
}

/**
 * La tierra vista desde arriba, para la boca del 3D: un círculo de radio `r` centrado en (0, 0),
 * con los grumos, la perlita y el musgo del 2D (que están en la elipse de la boca, se estiran a
 * un círculo).
 */
export function paintSoilTop(c: CanvasRenderingContext2D, g: PotGeom, col: PotColors, r: number) {
  const W = g.spec.width, rx = Math.max(1, g.half[0] - g.wall), ry = Math.max(0.5, g.mouth === "rect" ? g.cap : g.ry);
  c.fillStyle = col.soil;
  c.fillRect(-r - 2, -r - 2, 2 * r + 4, 2 * r + 4);
  c.save();
  // de la elipse de la boca (centro W/2, ry·0,4) al círculo
  c.scale(r / rx, r / ry);
  c.translate(-W / 2, -ry * 0.4);
  c.fillStyle = col.clump;
  for (const [x, y, q] of g.soil.clumps) { c.beginPath(); c.ellipse(x, y, q, q * (ry / rx) * 1.6, 0, 0, Math.PI * 2); c.fill(); }
  c.fillStyle = col.perlite;
  for (const [x, y, q] of g.soil.perlite) { c.beginPath(); c.ellipse(x, y, q, q * (ry / rx) * 1.6, 0, 0, Math.PI * 2); c.fill(); }
  if (g.soil.moss) {
    c.fillStyle = col.moss;
    const p = new Path2D();
    g.soil.moss.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
    c.fill(p);
  }
  c.restore();
}

/** La bola de la kokedama: la cúpula sobre la tierra y el cuerpo debajo, en un solo contorno. */
function ball(g: PotGeom, hf: (y: number) => number): Path2D {
  const s = g.spec, W = s.width, H = s.height, p = new Path2D(), m = 16;
  const h0 = hf(0);
  p.moveTo(W / 2 - h0, 0);
  p.ellipse(W / 2, 0, h0, g.cap, 0, Math.PI, Math.PI * 2);
  for (let k = 0; k <= m; k++) { const y = (H * k) / m; p.lineTo(W / 2 + hf(y), y); }
  for (let k = m; k >= 0; k--) { const y = (H * k) / m; p.lineTo(W / 2 - hf(y), y); }
  p.closePath();
  return p;
}

/** La boca según la forma: elipse, hexágono, rectángulo, la cúpula de musgo o la tierra dentro de la esfera. */
function mouth(c: CanvasRenderingContext2D, g: PotGeom, col: PotColors, rx: number, ry: number, poly: Poly) {
  const s = g.spec, W = s.width;
  const soil = (clip: Path2D, cx: number, cy: number, sx: number, sy: number) => {
    c.save();
    c.clip(clip);
    c.fillStyle = col.soil;
    c.beginPath(); c.ellipse(cx, cy, sx, sy, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = col.clump;
    for (const [x, y, r] of g.soil.clumps) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = col.perlite;
    for (const [x, y, r] of g.soil.perlite) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
    if (g.soil.moss) { c.fillStyle = col.moss; c.fill(poly(g.soil.moss)); }
    c.restore();
  };
  switch (g.mouth) {
    case "ellipse": {
      if (s.finish === "glass") {
        // vidrio: solo el canto del borde, y la tierra que se ve por dentro
        const rxi = rx - g.wall, ryi = ry * (rxi / rx), inner = new Path2D();
        inner.ellipse(W / 2, 0, rxi, ryi, 0, 0, Math.PI * 2);
        soil(inner, W / 2, ryi * 0.2, rxi, ryi * 1.2);
        c.strokeStyle = col.body; c.lineWidth = 1.1;
        c.beginPath(); c.ellipse(W / 2, 0, rx - 0.5, ry, 0, 0, Math.PI * 2); c.stroke();
        return;
      }
      c.fillStyle = col.rimTop;
      c.beginPath(); c.ellipse(W / 2, 0, rx, ry, 0, 0, Math.PI * 2); c.fill();
      const rxi = rx - g.wall, ryi = ry * (rxi / rx);
      const inner = new Path2D();
      inner.ellipse(W / 2, 0, rxi, ryi, 0, 0, Math.PI * 2);
      c.fillStyle = col.inner; c.fill(inner);
      soil(inner, W / 2, ryi * 0.45, rxi * 0.98, ryi * 0.95);
      if (s.shape === "fluted") {
        // el labio acanalado: el canto ondula con los canales
        c.strokeStyle = "rgba(0,0,0,0.16)"; c.lineWidth = 0.6;
        c.beginPath();
        for (let k = 0; k <= 96; k++) {
          const a = (k / 96) * Math.PI * 2, q = 1 - 0.035 * (0.5 + 0.5 * Math.cos(a * 22));
          const x = W / 2 + Math.cos(a) * rx * q, y = Math.sin(a) * ry * q;
          k ? c.lineTo(x, y) : c.moveTo(x, y);
        }
        c.stroke();
      }
      if (s.shape === "selfwater") {
        // la maceta de adentro asoma: su propio borde, más abajo, y la boca de llenado al costado
        c.strokeStyle = col.ink; c.lineWidth = 1;
        c.beginPath(); c.ellipse(W / 2, ryi * 0.25, rxi * 0.9, ryi * 0.82, 0, Math.PI * 0.05, Math.PI * 0.95, true); c.stroke();
        c.fillStyle = col.inner;
        c.beginPath(); c.ellipse(W / 2 - rxi * 0.82, ryi * 0.1, 2.6, 1.3, 0, 0, Math.PI * 2); c.fill();
      }
      return;
    }
    case "hex": {
      // un hexágono visto un poco desde arriba; con una cara de frente, la arista queda a los lados
      const hex = (R: number, q: number) => {
        const pts: Pt[] = [];
        for (let k = 0; k < 6; k++) { const a = (g.faceOn ? 0 : Math.PI / 6) + (k * Math.PI) / 3; pts.push([W / 2 + Math.cos(a) * R, Math.sin(a) * q]); }
        return poly(pts);
      };
      const R = rx / (g.faceOn ? 1 : Math.cos(Math.PI / 6)), Ri = R - g.wall * 1.15, ryi = ry * (Ri / R);
      c.fillStyle = col.rimTop; c.fill(hex(R, ry));
      const inner = hex(Ri, ryi);
      c.fillStyle = col.inner; c.fill(inner);
      soil(inner, W / 2, ryi * 0.45, Ri * 0.98, ryi * 0.95);
      return;
    }
    case "rect": {
      // una caja abierta: el canto de adelante, la pared de atrás y la tierra
      const top = -g.cap, bot = ry * 0.45;
      c.fillStyle = col.rimTop; c.fillRect(W / 2 - rx, top, rx * 2, bot - top);
      const ix = rx - g.wall, it = top + g.wall * 0.6, ib = bot - g.wall * 0.55;
      const inner = new Path2D(); inner.rect(W / 2 - ix, it, ix * 2, ib - it);
      c.fillStyle = col.inner; c.fill(inner);
      soil(inner, W / 2, it + (ib - it) * 0.78, ix * 1.4, (ib - it) * 0.58);
      if (s.shape === "crate") {
        // las cabezas de las tablas en el canto
        c.fillStyle = "rgba(0,0,0,0.25)";
        for (const x of [W / 2 - rx + 7, W / 2 + rx - 7]) c.fillRect(x - 0.5, top, 1, g.wall * 0.6);
      }
      return;
    }
    case "dome": {
      // la kokedama: la planta sale de un poco de tierra arriba de la bola
      const cx = W / 2, cy = -g.cap * 0.55, sx = rx * 0.32, sy = g.cap * 0.3;
      const patch = new Path2D(); patch.ellipse(cx, cy, sx, sy, 0, 0, Math.PI * 2);
      soil(patch, cx, cy, sx, sy);
      return;
    }
    case "globe": {
      // la tierra, vista desde arriba por dentro del vidrio
      const rxi = rx - g.wall - 1, inner = new Path2D();
      inner.ellipse(W / 2, 0, rxi, ry, 0, 0, Math.PI * 2);
      soil(inner, W / 2, 0, rxi, ry);
      // la mitad de arriba de la esfera, con su abertura: el vidrio deja ver la planta
      const R = W / 2, cy = -0.1 * R, open = 0.55, oy = cy - R * Math.sqrt(1 - open * open);
      const dome = new Path2D(); dome.arc(W / 2, cy, R - 0.5, Math.PI, Math.PI * 2);
      c.fillStyle = col.body; c.globalAlpha = 0.12; c.fill(dome); c.globalAlpha = 1;
      c.strokeStyle = col.body; c.lineWidth = 1.1;
      c.beginPath(); c.arc(W / 2, cy, R - 0.5, Math.PI, Math.PI * 1.5 - Math.asin(open)); c.stroke();
      c.beginPath(); c.arc(W / 2, cy, R - 0.5, Math.PI * 1.5 + Math.asin(open), Math.PI * 2); c.stroke();
      c.beginPath(); c.ellipse(W / 2, oy, R * open, R * open * 0.22, 0, 0, Math.PI * 2); c.stroke();
      // reflejos: un arco largo arriba a la izquierda y un punto
      c.strokeStyle = col.second; c.globalAlpha = 0.55; c.lineWidth = 1.6; c.lineCap = "round";
      c.beginPath(); c.arc(W / 2, cy, R * 0.8, Math.PI * 1.08, Math.PI * 1.32); c.stroke();
      c.globalAlpha = 1;
      return;
    }
  }
}

/** Lo propio de cada material, dentro del cuerpo. */
function paintMaterial(c: CanvasRenderingContext2D, g: PotGeom, col: PotColors, strip: Strip, poly: Poly, hf: (y: number) => number) {
  const s = g.spec, W = s.width, H = s.height, m = g.more;
  const X = (f: number, y: number) => W / 2 + (2 * f - 1) * hf(y);
  const ring = (y: number) => {
    // un anillo horizontal se ve como un arco en perspectiva
    const h = hf(y);
    c.beginPath(); c.moveTo(W / 2 - h, y); c.quadraticCurveTo(W / 2, y + g.ry * 0.6, W / 2 + h, y); c.stroke();
  };
  if (s.finish === "clay") {
    // la base húmeda, de borde ondulado
    c.fillStyle = col.wet; c.fill(wetBand(g.wet, W, H));
    for (const [x, y, r, d] of g.specks) { c.fillStyle = d ? "rgba(0,0,0,0.18)" : "rgba(255,255,255,0.14)"; c.fillRect(x, y, r, r); }
    c.fillStyle = col.salt; for (const b of g.salt) c.fill(poly(b));
    c.fillStyle = col.moss; for (const b of g.moss) c.fill(poly(b));
    c.strokeStyle = "rgba(0,0,0,0.08)"; c.lineWidth = 0.7; for (const y of g.rings) ring(y);
  } else if (s.finish === "ceramic") {
    if (g.band) {
      c.fillStyle = col.accent;
      c.fill(strip(0, 1, g.band.y, g.band.y + g.band.h));
      if (g.band.double) c.fill(strip(0, 1, g.band.y + g.band.h + 2.5, g.band.y + g.band.h + 3.6));
    }
    for (const [x, y, r] of g.specks) { c.fillStyle = "rgba(0,0,0,0.22)"; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
    c.strokeStyle = "rgba(0,0,0,0.06)"; c.lineWidth = 0.7; for (const y of g.rings) ring(y);
    glazeFoot(c, g, col);
  } else if (s.finish === "dark") {
    if (g.brass) { c.fillStyle = col.brass; c.fill(strip(0, 1, g.brass, g.brass + 1.4)); }
    c.strokeStyle = "rgba(255,255,255,0.18)"; c.lineWidth = 0.6;
    for (const [x0, y0, x1, y1] of g.scratches) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
  } else if (s.finish === "stone") {
    for (const [x, y, r, d] of g.specks) { c.fillStyle = d ? "rgba(0,0,0,0.2)" : "rgba(255,255,255,0.16)"; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
    pits(c, g.pits, "rgba(0,0,0,0.3)");
  } else if (s.finish === "wicker") {
    // tejido: hileras de mimbre que pasan por encima y por debajo de las varillas
    const rowH = 4.6, cellW = 6.4;
    let row = 0;
    for (let y = g.rimH; y < H + rowH; y += rowH, row++) {
      const off = row % 2 ? cellW / 2 : 0;
      for (let x = -cellW + off; x < W + cellW; x += cellW) {
        c.fillStyle = (Math.floor((x - off) / cellW) + row) % 2 ? "rgba(255,255,255,0.13)" : "rgba(0,0,0,0.05)";
        c.beginPath(); c.ellipse(x + cellW / 2, y + rowH / 2, cellW / 2 - 0.4, rowH / 2 - 0.5, 0, 0, Math.PI * 2); c.fill();
      }
      c.strokeStyle = "rgba(0,0,0,0.22)"; c.lineWidth = 0.6;
      c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke();
    }
  } else if (s.finish === "wood") {
    // tablas: juntas, veta y clavos
    for (const x of g.planks) {
      c.strokeStyle = "rgba(0,0,0,0.3)"; c.lineWidth = 1;
      c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke();
      c.fillStyle = "rgba(0,0,0,0.35)";
      for (const y of [4.5, H - 4.5]) { c.beginPath(); c.arc(x - 3, y, 0.8, 0, Math.PI * 2); c.arc(x + 3, y, 0.8, 0, Math.PI * 2); c.fill(); }
    }
    c.strokeStyle = "rgba(255,255,255,0.09)"; c.lineWidth = 0.6;
    for (let y = 6; y < H - 3; y += 4.5) {
      c.beginPath(); c.moveTo(0, y);
      for (let x = 0; x <= W; x += 8) c.lineTo(x, y + Math.sin(x * 0.07 + y) * 0.8);
      c.stroke();
    }
    c.fillStyle = col.woodLight; c.fill(strip(0, 1, 0, 3));
  } else if (s.finish === "reactive") {
    // el esmalte se junta abajo (más intenso), se adelgaza en el labio (el quiebre) y chorrea
    const top = g.rimH + 1;
    c.fillStyle = shift(col.body, 0, 0.05, -0.05); c.fill(strip(0, 1, H * 0.55, H));
    c.fillStyle = mix(col.body, col.third, 0.55); c.fill(strip(0, 1, 0, top + 1.6));
    runs(c, X, m.runs, top, col.second, shift(col.second, 0, -0.05, 0.08));
    glazeFoot(c, g, col);
  } else if (s.finish === "speckled") {
    c.fillStyle = col.second;
    for (const [x, y, r] of g.specks) { c.beginPath(); c.arc(x, y, r / 2, 0, Math.PI * 2); c.fill(); }
    // el hierro florece a través del esmalte, con un halo
    for (const [x, y, r] of m.iron) {
      c.fillStyle = mix(col.body, col.third, 0.3); c.beginPath(); c.arc(x, y, r + 1, 0, Math.PI * 2); c.fill();
      c.fillStyle = mix(col.second, col.third, 0.45); c.beginPath(); c.arc(x, y, r * 0.6, 0, Math.PI * 2); c.fill();
    }
    glazeFoot(c, g, col);
  } else if (s.finish === "concrete") {
    for (const b of m.blots) { c.fillStyle = b.tone ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.07)"; c.fill(poly(b.pts)); }
    c.fillStyle = "rgba(0,0,0,0.07)"; c.fill(wetBand(g.wet, W, H));
    for (const [x, y, r, d] of g.specks) { c.fillStyle = d ? "rgba(0,0,0,0.16)" : "rgba(255,255,255,0.12)"; c.fillRect(x, y, r, r); }
    pits(c, g.pits, col.second);
    if (m.seam >= 0) {
      // la junta del molde: una arista fina, con su luz al lado
      c.fillStyle = "rgba(0,0,0,0.14)"; c.fill(strip(m.seam, m.seam + 0.008));
      c.fillStyle = "rgba(255,255,255,0.08)"; c.fill(strip(m.seam - 0.008, m.seam));
    }
    // el borde de arriba, gastado
    c.fillStyle = "rgba(255,255,255,0.08)"; c.fill(strip(0, 1, 0, 1.6));
  } else if (s.finish === "matteblack") {
    c.strokeStyle = "rgba(255,255,255,0.1)"; c.lineWidth = 0.6;
    for (const [x0, y0, x1, y1] of g.scratches) { c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
    c.fillStyle = col.second; c.fill(strip(0, 1, 0, 1.2));
  } else if (s.finish === "terrazzo") {
    // un trazo por color y no por fragmento: son cientos, y así la imagen se pinta en un tercio del tiempo
    const byColor = col.chips.map(() => new Path2D());
    for (const ch of m.chips) {
      const p = byColor[ch.c] ?? byColor[0];
      ch.pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
      p.closePath();
    }
    byColor.forEach((p, i) => { c.fillStyle = col.chips[i]; c.fill(p); });
  } else if (s.finish === "copper") {
    // tenorita a manchas, el verdín que chorrea desde el labio y se junta en el pie; el borde que se toca, cobrizo
    for (const b of m.blots) { c.fillStyle = b.tone ? mix(col.body, col.third, 0.25) : mix(col.body, col.third, 0.5); c.fill(poly(b.pts)); }
    // los charcos de verdín: lomas que suben desde el pie, una sola figura para que no se sumen
    const mound = (k: number) => {
      const p = new Path2D();
      for (const [x, w, h] of m.pools) {
        const hh = h * k;
        p.moveTo(x - w * 1.6, H + 2); p.quadraticCurveTo(x - w * 0.9, H - hh, x, H - hh); p.quadraticCurveTo(x + w * 0.9, H - hh, x + w * 1.6, H + 2); p.closePath();
      }
      return p;
    };
    c.fillStyle = col.second; c.globalAlpha = 0.85; c.fill(mound(1)); c.globalAlpha = 1;
    c.fillStyle = col.chips[0]; c.globalAlpha = 0.7; c.fill(mound(0.45)); c.globalAlpha = 1;
    runs(c, X, m.runs, g.rimH, col.second, col.chips[0]);
    c.fillStyle = shift(col.body, 0, 0.05, 0.1); c.fill(strip(0, 1, 0, 1.4));
  } else if (s.finish === "painted") {
    // en una cara plana (cajón, bandeja, jardinera cuadrada) las rayas van derechas y los lunares no se escorzan
    const flat = g.mouth === "rect";
    const bow = flat ? 0 : 0.35 * g.ry;
    const across = (a: number, y: number) => (flat ? W / 2 + (2 * a / Math.PI - 1) * hf(y) : W / 2 - Math.cos(a) * hf(y));
    c.fillStyle = col.second;
    for (const [yc, h, ph] of m.stripes) {
      // una raya a mano alrededor del cuerpo: se ve como un arco, de grosor desparejo
      const p = new Path2D(), k = 24;
      for (let j = 0; j <= k; j++) {
        const a = (j / k) * Math.PI, y = yc + bow * Math.sin(a) - (h / 2) * (1 + 0.25 * Math.sin(a * 3 + ph));
        const x = across(a, y);
        j ? p.lineTo(x, y) : p.moveTo(x, y);
      }
      for (let j = k; j >= 0; j--) {
        const a = (j / k) * Math.PI, y = yc + bow * Math.sin(a) + (h / 2) * (1 + 0.25 * Math.sin(a * 2.3 + ph * 1.7));
        p.lineTo(across(a, y), y);
      }
      p.closePath(); c.fill(p);
    }
    // lunares: de canto cerca de la silueta, como se ven en un cuerpo redondo
    c.fillStyle = col.third;
    for (const [a, y, r] of m.dots) {
      const yy = y + bow * Math.sin(a);
      c.beginPath(); c.ellipse(across(a, yy), yy, flat ? r : r * Math.max(0.25, Math.sin(a)), r, 0, 0, Math.PI * 2); c.fill();
    }
    glazeFoot(c, g, col);
  } else if (s.finish === "dipped" && m.dip) {
    const d = m.dip;
    // el pie en barro crudo, bajo una línea inclinada y ondulada; el esmalte gotea sobre él
    const line = (y0: number, y1: number, ph: number, drops: [number, number, number][], down: boolean) => {
      const p = new Path2D();
      p.moveTo(0, down ? H + 2 : -2);
      for (let x = 0; x <= W; x += 1.5) {
        let y = y0 + ((y1 - y0) * x) / W + Math.sin(x * 0.23 + ph) * 0.7;
        for (const [dx, len, w] of drops) if (Math.abs(x - dx) < w) y += len * Math.cos(((x - dx) / w) * Math.PI / 2);
        p.lineTo(x, y);
      }
      p.lineTo(W, down ? H + 2 : -2); p.closePath();
      return p;
    };
    c.fillStyle = col.foot; c.fill(line(d.y0, d.y1, d.ph, d.drops, true));
    c.fillStyle = "rgba(0,0,0,0.08)"; c.fill(strip(0, 1, Math.max(d.y0, d.y1) + 6, H));
    if (d.rim) {
      // un segundo baño en la boca: donde se superpone, otro tono
      c.fillStyle = mix(col.body, col.second, 0.45); c.fill(line(d.rim[0] + 1.4, d.rim[1] + 1.4, d.ph + 2, [], false));
      c.fillStyle = col.second; c.fill(line(d.rim[0], d.rim[1], d.ph + 2, [], false));
    }
  } else if (s.finish === "moss") {
    for (const b of m.blots) { c.fillStyle = b.tone ? col.third : shift(col.body, 0, 0, -0.05); c.fill(poly(b.pts)); }
  }
}

/** El pie sin esmaltar, y el esmalte que chorreó un poco. */
function glazeFoot(c: CanvasRenderingContext2D, g: PotGeom, col: PotColors) {
  if (!g.glaze) return;
  const W = g.spec.width, H = g.spec.height, top = H - g.glaze.foot;
  const p = new Path2D();
  p.moveTo(0, top);
  for (let x = 0; x <= W; x += 2) {
    let y = top + Math.sin(x * 0.5) * 0.5;
    for (const [dx, len, w] of g.glaze.drips) if (Math.abs(x - dx) < w) y += len * Math.cos(((x - dx) / w) * Math.PI / 2);
    p.lineTo(x, y);
  }
  p.lineTo(W, H + 2); p.lineTo(0, H + 2); p.closePath();
  c.fillStyle = col.foot; c.fill(p);
}

/** Una franja abajo de borde ondulado: la base húmeda del barro y el concreto, el verdín del cobre. */
function wetBand(y0: number, W: number, H: number): Path2D {
  const p = new Path2D();
  p.moveTo(0, y0);
  for (let x = 0; x <= W; x += 3) p.lineTo(x, y0 + Math.sin(x * 0.35) * 1.2 + Math.sin(x * 0.11) * 1.5);
  p.lineTo(W, H + 2); p.lineTo(0, H + 2); p.closePath();
  return p;
}

/** Poros: el hueco oscuro y la luz en su labio de abajo. */
function pits(c: CanvasRenderingContext2D, list: [number, number, number][], dark: string) {
  for (const [x, y, r] of list) {
    c.fillStyle = dark; c.beginPath(); c.ellipse(x, y, r, r * 0.7, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = "rgba(255,255,255,0.14)"; c.beginPath(); c.ellipse(x, y + r * 0.6, r * 0.8, r * 0.3, 0, 0, Math.PI); c.fill();
  }
}

/** Chorros que bajan siguiendo la curva del cuerpo: se afinan y terminan en una gota más clara. */
function runs(c: CanvasRenderingContext2D, X: (f: number, y: number) => number, list: [number, number, number][], top: number, color: string, tip: string) {
  for (const [f, len, w] of list) {
    const p = new Path2D(), k = 8;
    for (let j = 0; j <= k; j++) { const y = top + (len * j) / k; p[j ? "lineTo" : "moveTo"](X(f, y) - (w / 2) * (1 - 0.3 * (j / k)), y); }
    for (let j = k; j >= 0; j--) { const y = top + (len * j) / k; p.lineTo(X(f, y) + (w / 2) * (1 - 0.3 * (j / k)), y); }
    p.closePath();
    c.fillStyle = color; c.fill(p);
    const ex = X(f, top + len), ey = top + len;
    c.beginPath(); c.ellipse(ex, ey, w * 0.6, w * 0.75, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = tip; c.beginPath(); c.ellipse(ex - w * 0.12, ey + w * 0.1, w * 0.32, w * 0.42, 0, 0, Math.PI * 2); c.fill();
  }
}

/** Relieves que van bajo el esmalte: la guirnalda y las bandas de la urna, el labio acanalado de la jardinera alta. */
function shapeUnder(c: CanvasRenderingContext2D, g: PotGeom, col: PotColors, hf: (y: number) => number) {
  const s = g.spec, W = s.width, H = s.height;
  const relief = (draw: () => void, w: number) => {
    c.save(); c.translate(0.5, 0.8); c.strokeStyle = "rgba(0,0,0,0.22)"; c.lineWidth = w; draw(); c.restore();
    c.strokeStyle = shift(col.body, 0, 0, 0.06); c.lineWidth = w; draw();
  };
  const ring = (y: number) => () => {
    const h = hf(y);
    c.beginPath(); c.moveTo(W / 2 - h, y); c.quadraticCurveTo(W / 2, y + g.ry * 0.7, W / 2 + h, y); c.stroke();
  };
  if (s.shape === "urn") {
    // vaso de Anduze: guirnalda colgada de rosetas, un medallión al frente y dos bandas
    const y = g.more.garland, sag = H * 0.075;
    const node = (a: number): Pt => [W / 2 - Math.cos(a) * hf(y), y + 0.35 * g.ry * Math.sin(a)];
    const nodes: Pt[] = [];
    for (let k = 0; k <= 5; k++) nodes.push(node((k / 5) * Math.PI));
    c.lineCap = "round";
    relief(() => {
      c.beginPath();
      for (let k = 0; k < 5; k++) {
        const [x0, y0] = nodes[k], [x1, y1] = nodes[k + 1], a = ((k + 0.5) / 5) * Math.PI;
        c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag * 2 * Math.max(0.3, Math.sin(a)), x1, y1);
      }
      c.stroke();
    }, 2.2);
    for (const [x, yy] of nodes.slice(1, 5)) {
      c.fillStyle = "rgba(0,0,0,0.22)"; c.beginPath(); c.arc(x + 0.5, yy + 0.8, 2, 0, Math.PI * 2); c.fill();
      c.fillStyle = shift(col.body, 0, 0, 0.07); c.beginPath(); c.arc(x, yy, 2, 0, Math.PI * 2); c.fill();
    }
    const my = y + sag + H * 0.1;
    c.fillStyle = "rgba(0,0,0,0.22)"; c.beginPath(); c.ellipse(W / 2 + 0.6, my + 0.9, 4.4, 5.4, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = shift(col.body, 0, 0, 0.06); c.beginPath(); c.ellipse(W / 2, my, 4.4, 5.4, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = "rgba(0,0,0,0.18)"; c.lineWidth = 0.7; c.beginPath(); c.ellipse(W / 2, my, 2.8, 3.6, 0, 0, Math.PI * 2); c.stroke();
    relief(ring(g.rimH + 2.6), 1.4);
    relief(ring(H * 0.64), 1.4);
  }
  if (s.shape === "tall" && !g.square) {
    // la boca acanalada del fibrocemento de Guhl: tres anillos en relieve
    for (const y of [2.6, 5.6, 8.6]) relief(ring(y), 1.3);
  }
}

/** Lo que va encima del material: las tablas del cajón, el visor del autorriego, las aristas del hexágono. */
function shapeOver(c: CanvasRenderingContext2D, g: PotGeom, col: PotColors, strip: Strip, hf: (y: number) => number) {
  const s = g.spec, W = s.width, H = s.height, m = g.more;
  if (s.shape === "crate" && m.boards.length) {
    const k = m.boards.length, gap = 2.6, bh = (H - (k - 1) * gap) / k, bw = Math.min(8, W * 0.07);
    for (let j = 0; j < k; j++) {
      const y = j * (bh + gap);
      c.fillStyle = "rgba(255,255,255,0.1)"; c.fillRect(0, y, W, 0.9);
      c.fillStyle = "rgba(0,0,0,0.2)"; c.fillRect(0, y + bh - 1, W, 1);
      // la rendija entre tablas deja ver la tierra
      if (j < k - 1) { c.fillStyle = col.soil; c.fillRect(0, y + bh, W, gap); }
    }
    // un sello quemado en la tabla del medio
    const sy = Math.floor(k / 2) * (bh + gap) + bh * 0.25;
    // (un óvalo con letras, como el EPAL, apenas marcado: un rectángulo con raya se leía como tirador de cajón)
    const sx = W * 0.56, sh = bh * 0.5;
    c.strokeStyle = "rgba(0,0,0,0.2)"; c.lineWidth = 0.7;
    c.beginPath(); c.ellipse(sx + 8, sy + sh / 2, 8, sh / 2, 0, 0, Math.PI * 2); c.stroke();
    c.fillStyle = "rgba(0,0,0,0.2)";
    for (let j = 0; j < 4; j++) c.fillRect(sx + 2.6 + j * 2.9, sy + sh * 0.3, 1.9, sh * 0.4);
    // listones en las esquinas, con un clavo por tabla
    for (const x of [0, W - bw]) {
      c.fillStyle = shift(col.body, 0, 0, -0.04); c.fillRect(x, -0.5, bw, H + 1);
      c.fillStyle = "rgba(0,0,0,0.2)"; c.fillRect(x + bw - 1, 0, 1, H);
      c.fillStyle = "rgba(0,0,0,0.4)";
      for (let j = 0; j < k; j++) { c.beginPath(); c.arc(x + bw / 2, j * (bh + gap) + bh / 2, 0.8, 0, Math.PI * 2); c.fill(); }
    }
  }
  if (s.shape === "selfwater" && m.gauge) {
    // la junta del depósito y el visor del nivel de agua, con su flotador
    c.strokeStyle = "rgba(0,0,0,0.14)"; c.lineWidth = 0.8;
    const yj = H * 0.6, h = hf(yj);
    c.beginPath(); c.moveTo(W / 2 - h, yj); c.quadraticCurveTo(W / 2, yj + g.ry * 0.6, W / 2 + h, yj); c.stroke();
    const [f, level] = m.gauge, x = W / 2 + (2 * f - 1) * hf(H * 0.7), y0 = H * 0.66, y1 = H * 0.9, wl = y1 - (y1 - y0) * level;
    c.fillStyle = col.ink; c.fillRect(x - 1.8, y0, 3.6, y1 - y0);
    c.fillStyle = col.water; c.fillRect(x - 1.2, wl, 2.4, y1 - wl - 0.6);
    c.fillStyle = col.accent; c.fillRect(x - 1.2, wl - 1.4, 2.4, 1.4);
  }
  if (s.shape === "hex") {
    // aristas vivas; en un esmalte reactivo, el quiebre las aclara
    c.fillStyle = s.finish === "reactive" ? mix(col.body, col.third, 0.6) : "rgba(255,255,255,0.12)";
    for (const f of g.faceOn ? [0.25, 0.75] : [0.5]) c.fill(strip(f - 0.006, f + 0.006));
  }
}

/** El volumen: franjas que siguen la curva del cuerpo. Las facetadas (el cono, el hexágono) van en escalones. */
function shade(c: CanvasRenderingContext2D, g: PotGeom, strip: Strip) {
  const s = g.spec;
  if (s.shape === "cone") {
    const edges = [0, 0.16, 0.33, 0.5, 0.67, 0.84, 1];
    const tones = ["rgba(255,255,255,0.1)", "rgba(255,255,255,0.05)", "rgba(0,0,0,0)", "rgba(0,0,0,0.08)", "rgba(0,0,0,0.16)", "rgba(0,0,0,0.26)"];
    for (let k = 0; k < 6; k++) { c.fillStyle = tones[k]; c.fill(strip(edges[k], edges[k + 1])); }
    return;
  }
  const matte = s.finish === "matteblack";
  const k = matte ? 0.55 : 1;
  if (s.shape === "hex") {
    // tres caras (luz, medio, sombra) o dos (luz, sombra): cada una de un color plano
    const edges = g.faceOn ? [0, 0.25, 0.75, 1] : [0, 0.5, 1];
    const tones = g.faceOn ? [`rgba(255,255,255,${0.1 * k})`, `rgba(0,0,0,${0.05 * k})`, `rgba(0,0,0,${0.26 * k})`] : [`rgba(255,255,255,${0.07 * k})`, `rgba(0,0,0,${0.2 * k})`];
    for (let j = 0; j < tones.length; j++) { c.fillStyle = tones[j]; c.fill(strip(edges[j], edges[j + 1])); }
    return;
  }
  if (g.mouth === "rect") {
    // una caja de frente: la cara plana, un filo de luz y el costado en sombra
    c.fillStyle = `rgba(255,255,255,${0.1 * k})`; c.fill(strip(0, 0.03));
    c.fillStyle = `rgba(0,0,0,${0.24 * k})`; c.fill(strip(0.94, 1));
    return;
  }
  const glossy = s.finish === "ceramic" || s.finish === "dark" || s.finish === "reactive" || s.finish === "copper" || s.finish === "painted" || s.finish === "dipped";
  c.fillStyle = `rgba(0,0,0,${0.1 * k})`; c.fill(strip(0, 0.06));
  c.fillStyle = `rgba(255,255,255,${glossy ? 0.2 : matte ? 0.06 : 0.11})`; c.fill(strip(0.14, 0.22));
  if (glossy) { c.fillStyle = "rgba(255,255,255,0.3)"; c.fill(strip(0.165, 0.19, 2, g.more.glossTo)); }
  // el metal: un segundo reflejo del lado de la sombra y más contraste
  // el metal refleja el cuarto en bandas: la luz, una banda oscura al lado, un segundo reflejo del lado de la sombra
  if (s.finish === "copper") {
    c.fillStyle = "rgba(0,0,0,0.13)"; c.fill(strip(0.25, 0.4));
    c.fillStyle = "rgba(255,240,225,0.22)"; c.fill(strip(0.1, 0.25, 2, s.height * 0.9));
    c.fillStyle = "rgba(255,255,255,0.14)"; c.fill(strip(0.66, 0.7, 3, s.height * 0.75)); c.fillStyle = "rgba(0,0,0,0.12)"; c.fill(strip(0.88, 1));
  }
  c.fillStyle = `rgba(0,0,0,${0.12 * k})`; c.fill(strip(0.58, 0.78));
  c.fillStyle = `rgba(0,0,0,${0.24 * k})`; c.fill(strip(0.78, 1));
  if (s.shape === "fluted") {
    // los canales son cóncavos: la luz y la sombra van al revés que en el cuerpo
    const N = 11;
    for (let j = 0; j < N; j++) {
      const f0 = (1 - Math.cos((j / N) * Math.PI)) / 2, f1 = (1 - Math.cos(((j + 1) / N) * Math.PI)) / 2, w = f1 - f0;
      c.fillStyle = "rgba(0,0,0,0.11)"; c.fill(strip(f0, f0 + w * 0.42, 1.5, s.height - 2.5));
      c.fillStyle = "rgba(255,255,255,0.08)"; c.fill(strip(f1 - w * 0.3, f1, 1.5, s.height - 2.5));
      c.fillStyle = "rgba(255,255,255,0.14)"; c.fill(strip(f0, f0 + Math.min(0.006, w * 0.12), 1.5, s.height - 2.5));
    }
  }
}

/** El hilo de la kokedama: círculos máximos de la bola, solo la mitad de adelante. */
function twine(c: CanvasRenderingContext2D, g: PotGeom, col: PotColors, shaded = true) {
  const s = g.spec, W = s.width, H = s.height, cx = W / 2, cy = H * 0.34, Rx = W / 2, Ry = H * 0.68;
  c.lineCap = "round";
  for (const [phi, alpha] of g.more.twine) {
    const cp = Math.cos(phi), sp = Math.sin(phi), p = new Path2D();
    for (let j = 0; j <= 28; j++) {
      const t = (j / 28) * Math.PI, x = Math.cos(t), y = Math.sin(t) * Math.sin(alpha);
      const px = cx + (x * cp - y * sp) * Rx, py = cy + (x * sp + y * cp) * Ry;
      j ? p.lineTo(px, py) : p.moveTo(px, py);
    }
    c.save(); c.translate(0.4, 0.6); c.strokeStyle = "rgba(0,0,0,0.28)"; c.lineWidth = 1.3; c.stroke(p); c.restore();
    c.strokeStyle = col.second; c.lineWidth = 0.9; c.stroke(p);
  }
  // el hilo también queda en sombra del lado derecho (en 3D la sombra la pone la luz)
  if (shaded) { c.fillStyle = "rgba(0,0,0,0.16)"; c.fillRect(W * 0.8, -g.cap, W * 0.2, H + g.cap); }
}

/** Vidrio: apenas teñido, con la tierra por capas a la vista (grava, carbón, tierra), reflejos y el canto. */
function paintGlass(c: CanvasRenderingContext2D, g: PotGeom, col: PotColors, strip: Strip, hf: (y: number) => number) {
  const s = g.spec, W = s.width, H = s.height, m = g.more, w = g.wall;
  const body = strip(0, 1);
  c.fillStyle = col.body; c.globalAlpha = 0.14; c.fill(body); c.globalAlpha = 1;
  paintGlassInside(c, g, col, hf);
  // reflejos y el canto del vidrio
  c.save(); c.clip(body);
  c.fillStyle = col.second; c.globalAlpha = 0.4; c.fill(strip(0.1, 0.17, 1, H * 0.85));
  c.globalAlpha = 0.2; c.fill(strip(0.84, 0.88, 1, H * 0.7));
  c.globalAlpha = 1; c.restore();
  const k = 16, p = new Path2D();
  for (let j = 0; j <= k; j++) { const y = (H * j) / k; p[j ? "lineTo" : "moveTo"](W / 2 - hf(y) + 0.5, y); }
  for (let j = k; j >= 0; j--) { const y = (H * j) / k; p.lineTo(W / 2 + hf(y) - 0.5, y); }
  c.strokeStyle = col.body; c.lineWidth = 1.1; c.stroke(p);
}

/** Lo de adentro de un macetero de vidrio: las capas de tierra, el carbón y la grava, recortadas por la pared. */
function paintGlassInside(c: CanvasRenderingContext2D, g: PotGeom, col: PotColors, hf: (y: number) => number) {
  const s = g.spec, W = s.width, H = s.height, m = g.more, w = g.wall;
  const inner = new Path2D(), k = 16;
  for (let j = 0; j <= k; j++) { const y = ((H - w) * j) / k; inner[j ? "lineTo" : "moveTo"](W / 2 - Math.max(0, hf(y) - w), y); }
  for (let j = k; j >= 0; j--) { const y = ((H - w) * j) / k; inner.lineTo(W / 2 + Math.max(0, hf(y) - w), y); }
  inner.closePath();
  c.save();
  c.clip(inner);
  // la tierra vista de costado a través del vidrio es parda (desde arriba se ve casi negra), y
  // el carbón, más oscuro que ella: así las capas se leen también en mocha
  const side = mix(col.soil, col.wood, 0.28);
  c.fillStyle = side; c.fillRect(0, -1, W, H + 1);
  const [gravel, coal] = m.strata.length ? m.strata : [H * 0.25, 1.5];
  const layer = (y0: number, ph: number) => {
    const p = new Path2D(); p.moveTo(0, y0);
    for (let x = 0; x <= W; x += 3) p.lineTo(x, y0 + Math.sin(x * 0.3 + ph) * 0.8);
    p.lineTo(W, H + 1); p.lineTo(0, H + 1); p.closePath();
    return p;
  };
  c.fillStyle = mix(col.soil, "#000000", 0.35); c.fill(layer(H - gravel - coal, 1));
  c.fillStyle = col.chips[4] ?? col.body; c.fill(layer(H - gravel, 3));
  m.pebbles.forEach(([x, y, r], i) => {
    c.fillStyle = shift(col.chips[4] ?? col.body, 0, 0, i % 3 === 0 ? 0.12 : i % 3 === 1 ? -0.08 : 0.03);
    c.beginPath(); c.ellipse(x, y, r, r * 0.8, 0, 0, Math.PI * 2); c.fill();
  });
  c.restore();
}
