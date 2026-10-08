/* La hoja carnosa: la de una suculenta, que tiene grosor.
 *
 * De perfil (referencias/cactus-y-suculentas.md, §4) una hoja de Echeveria tiene la cara de
 * arriba plana o cóncava y más clara, la de abajo convexa, con quilla y más oscura, y entre
 * las dos un canto que agarra la luz. Cuánto se ve de cada cara depende de hacia dónde
 * apunta la hoja en la roseta: las de atrás muestran la cara de arriba, las del frente la
 * quilla, las de los costados el canto. La especie lo calcula y lo pasa como `maturity`,
 * que en una hoja carnosa no decide cortes ni agujeros: es `face`, de 0 (se ve la quilla) a
 * 1 (se ve la cara de arriba).
 *
 * Sobre eso, lo propio de cada especie: la pruina (un velo azulado, más denso abajo y en la
 * base, con la huella de un dedo a veces), la punta roja por estrés, el borde rojo del jade,
 * las ventanas translúcidas (Haworthia cooperi, el collar de perlas, Lithops), los dientes de
 * otro color (aloe, agave) y la espina terminal, las manchas del aloe, las bandas de
 * tubérculos de la Haworthia y la huella de la hoja vecina en el agave. Todo se pinta una vez
 * en la imagen de la hoja (`draw.ts`), con color plano.
 */

import { mix, shift } from "../core/color";
import { type Rng, gauss, range } from "../core/rng";
import type { Palette } from "../species/types";

type Pt = [number, number];

/** Los tonos de las suculentas, por nombre: §5 de la referencia, en mocha y latte. */
export type FleshTone =
  // cuerpos
  | "echeveria" | "aloe" | "haworthia" | "cooperi" | "agave" | "jade" | "sedum" | "pearl" | "lithops"
  // velos, puntas, ventanas, dientes, manchas
  | "bloom" | "blush" | "jadeRim" | "spot" | "window" | "moon" | "tooth" | "aloeTooth" | "marginata" | "lithopsWindow" | "lithopsLine";

/** [mocha, latte]. Las recetas, en la tabla §5 de `referencias/cactus-y-suculentas.md`. */
const TONES: Record<FleshTone, [string, string]> = {
  echeveria: ["#7fa7b6", "#79a5be"],
  aloe: ["#789583", "#629660"],
  haworthia: ["#557165", "#3e7d58"],
  // la cooperi es verde claro azulado: la referencia la da por texto, sin receta; sale de
  // mezclar el de la haworthia con la ventana
  cooperi: ["#6f9a86", "#5a9a76"],
  agave: ["#75999f", "#5c929e"],
  jade: ["#70987a", "#3c9641"],
  sedum: ["#78a88f", "#55ab7b"],
  pearl: ["#7da87f", "#55aa43"],
  lithops: ["#8c797b", "#c59988"],
  bloom: ["#c1caf9", "#d0d7f7"],
  blush: ["#efbbc0", "#e16469"],
  jadeRim: ["#ef96aa", "#dc2a46"],
  spot: ["#c7d8e8", "#dee9e1"],
  window: ["#a9e0c9", "#97c9b3"],
  moon: ["#52695a", "#457c47"],
  tooth: ["#816156", "#9c583f"],
  aloeTooth: ["#d6d2c4", "#e9e4d2"],
  marginata: ["#e8d49c", "#d9a43a"],
  lithopsWindow: ["#5a666c", "#768d83"],
  lithopsLine: ["#c87f86", "#b8485a"],
};

/**
 * Un tono contra la paleta. Una paleta propia que no es mocha ni latte lo saca de sus
 * colores: los cuerpos de sus verdes, los acentos de sus flores, su crema y su seco.
 */
export function fleshTone(p: Palette, name: FleshTone): string {
  if (p.name === "mocha") return TONES[name][0];
  if (p.name === "latte") return TONES[name][1];
  const g = p.leaves[0];
  if (p.leaves.every((c) => c === p.ink)) return p.ink;
  switch (name) {
    case "bloom": case "spot": case "aloeTooth": return mix(p.cream, g, 0.25);
    case "blush": case "jadeRim": case "lithopsLine": return p.flowers[0];
    case "window": return shift(g, 10, -0.1, 0.18);
    case "moon": case "lithopsWindow": return shift(g, 0, -0.1, -0.15);
    case "tooth": return p.dry;
    case "marginata": return p.halo;
    case "lithops": return mix(p.dry, g, 0.3);
    default: return g;
  }
}

/** Los verdes de una suculenta: el de su especie y tres vecinos, como `speciesGreens`. */
export function fleshGreens(p: Palette, name: FleshTone, r?: () => number): string[] {
  const b = r ? shift(fleshTone(p, name), gauss(r, 3), gauss(r, 0.02), gauss(r, 0.015)) : fleshTone(p, name);
  return [b, shift(b, 4, 0.02, 0.035), shift(b, -4, -0.02, -0.035), shift(b, 0, -0.04, -0.06)];
}

/** Lo que el genoma dice de una hoja carnosa. */
export interface Fleshy {
  /** Grosor sobre ancho: cuánto canto se ve. La Echeveria tiene 0,45 (0,7 cm sobre 1,6). */
  thick: number;
  /** Pruina, de 0 a 1: un velo claro y azulado. */
  bloom?: number;
  /** Punta roja por estrés, de 0 a 1: más en las hojas viejas y de afuera. */
  blush?: number;
  /** Banda de color en el borde, en fracción del largo (el rojo del jade). */
  rim?: number;
  /** Ventana translúcida: en la punta, con estrías (cooperi); en media luna (perla); arriba, con puntos y líneas (Lithops). */
  window?: "tip" | "moon" | "top";
  /** Los dientes del margen (`margin` del genoma), de otro color. */
  teeth?: boolean;
  /** Espina terminal, en fracción del largo. */
  spine?: number;
  /** Manchas claras, por hoja (aloe; más en las jóvenes). */
  spots?: number;
  /** Bandas de tubérculos blancos a lo ancho, cada esta fracción del largo (Haworthia). */
  bands?: number;
  /** La huella de la hoja vecina, impresa en el limbo (agave). */
  imprint?: boolean;
  /** Los tonos con nombre de los acentos. */
  tones?: { bloom?: FleshTone; blush?: FleshTone; rim?: FleshTone; window?: FleshTone; tooth?: FleshTone; spot?: FleshTone };
}

/** Las formas de una hoja carnosa, en coordenadas de la hoja: se construyen una vez. */
export interface FleshGeom {
  face: number;
  /** La cara de arriba y el canto, con el lado de arriba a la izquierda (v < 0) o a la derecha. */
  top: [Float32Array, Float32Array];
  rim: [Float32Array, Float32Array];
  /** La sombra de la quilla, junto al borde de abajo. */
  keel: [Float32Array, Float32Array];
  /** La media luna de la perla, del lado de arriba. */
  moon: [Float32Array, Float32Array] | null;
  bloomBase: Float32Array | null;
  rub: Float32Array | null;
  blush: Float32Array[];
  window: Float32Array | null;
  striae: Float32Array[];
  dots: Float32Array[];
  /** Puntos y líneas rojas de la ventana de un Lithops. */
  marks: Float32Array[];
  /** Qué ventana tiene: decide el color de las estrías. */
  windowKind: Fleshy["window"] | null;
  teeth: Float32Array[];
  spine: Float32Array | null;
  /** Ancho de la banda del borde, en unidades de la hoja. */
  rimW: number;
  imprint: Float32Array | null;
  /** El lado iluminado que se eligió en el último cuadro: no salta con cada vaivén. */
  up?: boolean;
  cache?: unknown;
}

/**
 * La geometría propia de una hoja carnosa. `right` y `left` son las mitades con su margen
 * (dientes); `rightClean` y `leftClean`, sin él. Todo va de la base (u = 0) al ápice (u = 1).
 */
export function buildFlesh(F: Fleshy, r: Rng, size: number, age: number, face: number, right: Pt[], left: Pt[], rightClean: Pt[], leftClean: Pt[]): FleshGeom {
  face = Math.max(0, Math.min(1, face));
  const n = rightClean.length;
  // p: dónde corre el canto, de -1 (junto al borde de arriba) a 1 (junto al de abajo). Una
  // hoja más gruesa muestra más canto aunque se la vea desde arriba
  const p = (2 * face - 1) * (0.92 - 0.45 * F.thick);
  const sides = (upLeft: boolean) => {
    const up = upLeft ? leftClean : rightClean, down = upLeft ? rightClean : leftClean;
    const rim: Pt[] = [], far: Pt[] = [], keelIn: Pt[] = [], keelOut: Pt[] = [];
    for (let i = 0; i < n; i++) {
      const [uu, vu] = up[i], [ud, vd] = down[i];
      rim.push(p >= 0 ? [ud, vd * p] : [uu, vu * -p]);
      far.push([uu, vu * 1.4 + Math.sign(vu || (upLeft ? -1 : 1)) * 0.03]);
      // la sombra de la quilla: el último tercio del lado de abajo
      const k = Math.max(p, 0) + (1 - Math.max(p, 0)) * 0.62;
      keelIn.push([ud, vd * k]);
      keelOut.push([ud, vd * 1.4 + Math.sign(vd || (upLeft ? 1 : -1)) * 0.03]);
    }
    const top = flat([...far, ...rim.slice().reverse()]);
    const keel = flat([...keelIn, ...keelOut.reverse()]);
    return { top, rim: flat(rim), keel };
  };
  const L = sides(true), R = sides(false);
  const g: FleshGeom = {
    face, top: [L.top, R.top], rim: [L.rim, R.rim], keel: [L.keel, R.keel], moon: null,
    bloomBase: null, rub: null, blush: [], window: null, striae: [], dots: [], marks: [], windowKind: F.window ?? null, teeth: [], spine: null,
    rimW: 0, imprint: null,
  };
  const half = (side: Pt[], u: number) => {
    // medio ancho de un lado en u (interpolado; los lados van de la base al ápice)
    for (let i = 1; i < side.length; i++) if (side[i][0] >= u) {
      const a = side[i - 1], b = side[i], f = (u - a[0]) / ((b[0] - a[0]) || 1);
      return Math.abs(a[1] + (b[1] - a[1]) * f);
    }
    return 0;
  };
  const wAt = (u: number) => Math.max(half(rightClean, u), half(leftClean, u));
  const vmax = Math.max(...rightClean.map((q) => q[1]), ...leftClean.map((q) => -q[1]), 0.01);

  // pruina: más densa en la base; a veces la huella de un dedo, donde quedó el verde
  if (F.bloom) {
    const ub = range(r, 0.16, 0.28);
    g.bloomBase = flat(band(-0.2, ub, vmax, r, 0.03));
    if (size >= 14 && r() < 0.18 * F.bloom) g.rub = flat(ellipse(r, range(r, 0.35, 0.7), gauss(r, 0.2) * vmax, r() * 3, range(r, 0.08, 0.14), range(r, 0.05, 0.09) * Math.max(0.6, vmax / 0.2), 10, 0.15));
  }
  // la punta roja: dos o tres pasos en el último 15 a 30 % de la hoja, más en las de
  // afuera, y que baja por los bordes (el margen teñido de la Echeveria adulta)
  if (F.blush) {
    const k = F.blush * (0.15 + 0.85 * age * age) * range(r, 0.75, 1.2);
    const steps = k > 0.6 ? 3 : k > 0.3 ? 2 : k > 0.1 ? 1 : 0;
    const ext = Math.min(0.32, 0.07 + 0.2 * k);
    for (let s = 0; s < steps; s++) {
      const u0 = 1 - ext * (1 - s / (steps + 0.4));
      const pts: Pt[] = [];
      for (let j = 0; j <= 16; j++) {
        const v = -vmax * 1.3 + (2.6 * vmax * j) / 16;
        const m = Math.min(1, Math.abs(v) / vmax);
        pts.push([u0 - ext * 0.6 * Math.pow(m, 2.2) + gauss(r, 0.008), v]);
      }
      g.blush.push(flat([...pts, [1.3, vmax * 1.3], [1.3, -vmax * 1.3]]));
    }
  }
  if (F.rim) g.rimW = 2 * F.rim * range(r, 0.8, 1.2) * (0.6 + 0.4 * age);
  // ventanas
  if (F.window === "tip" || F.window === "top") {
    const u0 = F.window === "tip" ? range(r, 0.62, 0.74) : range(r, 0.8, 0.86);
    const pts: Pt[] = [];
    for (let j = 0; j <= 12; j++) {
      const v = -vmax * 1.3 + (2.6 * vmax * j) / 12;
      pts.push([u0 + 0.06 * Math.pow(Math.abs(v) / vmax, 2) + gauss(r, 0.01), v]);
    }
    g.window = flat([...pts, [1.3, vmax * 1.3], [1.3, -vmax * 1.3]]);
    if (F.window === "tip") {
      // estrías a lo largo, de la base de la ventana a la punta
      const k = 3 + Math.floor(r() * 3);
      for (let s = 0; s < k; s++) {
        const f = (s + 0.5) / k * 2 - 1;
        const ua = u0 + 0.04, ub = 0.97;
        const line: Pt[] = [];
        for (let j = 0; j <= 4; j++) { const u = ua + (ub - ua) * (j / 4); line.push([u, f * wAt(u) * 0.75]); }
        g.striae.push(flat(line));
      }
    } else {
      // Lithops: puntos y líneas rojas en la ventana de arriba
      const k = Math.round(range(r, 3, 8));
      for (let s = 0; s < k; s++) {
        const u = range(r, u0 + 0.02, 0.98), v = range(r, -0.8, 0.8) * wAt(u);
        if (r() < 0.6) g.marks.push(flat(ellipse(r, u, v, 0, 0.022, 0.022, 6, 0.1)));
        else g.striae.push(flat([[u, v], [u + range(r, 0.03, 0.08), v + gauss(r, 0.04)]]));
      }
    }
  }
  if (F.window === "moon") {
    // la media luna de la perla: del lado de arriba, una franja translúcida que se afina en los cuernos
    const moon = (upLeft: boolean): Float32Array => {
      const up = upLeft ? leftClean : rightClean;
      const outer: Pt[] = [], inner: Pt[] = [];
      for (const [u, v] of up) {
        if (u < 0.18 || u > 0.9) continue;
        const t = (u - 0.18) / 0.72, w = Math.sin(Math.PI * t);
        outer.push([u, v * (0.86 - 0.05 * w)]);
        inner.push([u, v * (0.86 - 0.42 * w)]);
      }
      return flat([...outer, ...inner.reverse()]);
    };
    g.moon = [moon(true), moon(false)];
  }
  // dientes de otro color: donde el margen se aparta del limpio, un trazo desde la punta
  // del diente hacia adentro
  // cada diente es lo que el margen sobresale del limpio, de valle a valle: se rellena eso,
  // corrido un poco hacia adentro para que la base del diente también tome el color
  if (F.teeth) {
    for (const [side, clean] of [[right, rightClean], [left, leftClean]] as const) {
      const off = side.map((q, i) => Math.hypot(q[0] - clean[i][0], q[1] - clean[i][1]));
      const peak = Math.max(...off, 0);
      if (peak < 1e-4) continue;
      let start = 0;
      for (let i = 1; i < side.length; i++) {
        const valley = i === side.length - 1 || (off[i] <= off[i - 1] && off[i] <= off[i + 1]);
        if (!valley) continue;
        if (i - start >= 2 && Math.max(...off.slice(start, i + 1)) > 0.4 * peak) {
          const tooth = side.slice(start, i + 1);
          const base = clean.slice(start, i + 1).map(([u, v]) => [u, v * 0.97] as Pt).reverse();
          g.teeth.push(flat([...tooth, ...base]));
        }
        start = i;
      }
    }
  }
  if (F.spine) {
    const s = F.spine * range(r, 0.8, 1.2);
    g.spine = flat(band(1 - s, 1.3, vmax, r, 0.004));
  }
  // manchas claras del aloe: más en las hojas jóvenes, alargadas a lo ancho
  if (F.spots && size >= 10) {
    const k = Math.round(F.spots * (0.35 + 0.65 * (1 - age)) * range(r, 0.6, 1.3));
    for (let s = 0; s < k; s++) {
      const u = range(r, 0.12, 0.85), w = wAt(u);
      const v = range(r, -0.75, 0.75) * w;
      g.dots.push(flat(ellipse(r, u, v, Math.PI / 2 + gauss(r, 0.3), Math.max(0.012, w * range(r, 0.12, 0.28)), range(r, 0.008, 0.014), 8, 0.2)));
    }
  }
  // bandas de tubérculos de la Haworthia: filas de 3 a 6 puntos a lo ancho
  if (F.bands && size >= 14) {
    const tilt = gauss(r, 0.04);
    for (let u = 0.07 + r() * F.bands; u < 0.93; u += F.bands * range(r, 0.8, 1.25)) {
      const w = wAt(u);
      if (w < 0.012) continue;
      // los tubérculos casi se tocan: la banda se lee como una raya blanca punteada
      const rad = Math.min(0.022, Math.max(0.01, 0.8 / size));
      const k = Math.max(2, Math.round((1.7 * w) / (rad * 3.2)));
      const shift0 = r();
      for (let j = 0; j < k; j++) {
        if (r() < 0.1) continue;
        const v = (((j + shift0 * 0.5 + 0.25) / k) * 2 - 1) * w * 0.85;
        g.dots.push(flat(ellipse(r, u + tilt * v + gauss(r, 0.005), v, Math.PI / 2, rad * 1.5, rad * 0.9, 6, 0.15)));
      }
    }
  }
  // la huella de la hoja vecina: la silueta de otra hoja, apretada contra esta en el brote
  if (F.imprint && size >= 24) {
    const s = range(r, 0.62, 0.78), du = range(r, 0.18, 0.3);
    const pts: Pt[] = [];
    for (const [u, v] of rightClean) pts.push([du + u * s * (1 - du), v * 0.7]);
    for (let i = leftClean.length - 2; i >= 1; i--) pts.push([du + leftClean[i][0] * s * (1 - du), leftClean[i][1] * 0.7]);
    g.imprint = flat(pts);
  }
  return g;
}

/** Pasa la geometría por la misma transformación que el resto de la hoja (curvatura y pecíolo). */
export function mapFlesh(g: FleshGeom, T: (p: Pt) => Pt) {
  const m = (a: Float32Array) => {
    const out = new Float32Array(a.length);
    for (let i = 0; i < a.length; i += 2) { const q = T([a[i], a[i + 1]]); out[i] = q[0]; out[i + 1] = q[1]; }
    return out;
  };
  const m2 = (a: [Float32Array, Float32Array]): [Float32Array, Float32Array] => [m(a[0]), m(a[1])];
  g.top = m2(g.top); g.rim = m2(g.rim); g.keel = m2(g.keel);
  if (g.moon) g.moon = m2(g.moon);
  if (g.bloomBase) g.bloomBase = m(g.bloomBase);
  if (g.rub) g.rub = m(g.rub);
  if (g.window) g.window = m(g.window);
  if (g.spine) g.spine = m(g.spine);
  if (g.imprint) g.imprint = m(g.imprint);
  g.blush = g.blush.map(m); g.striae = g.striae.map(m); g.dots = g.dots.map(m); g.marks = g.marks.map(m); g.teeth = g.teeth.map(m);
}

/* ─── color y dibujo ────────────────────────────────────────────────────────── */

export interface FleshShades {
  top: string;
  keel: string;
  keelDark: string;
  rim: string;
  bloomBase: string;
  rub: string;
  blush: string[];
  edge: string;
  window: string;
  stria: string;
  /** Los puntos y líneas rojas del Lithops. */
  line: string;
  moon: string;
  moonLight: string;
  tooth: string;
  spot: string;
  imprint: string;
}

/** Los colores de una hoja carnosa, de su verde y los tonos de su especie. */
export function fleshShades(base: string, F: Fleshy, p: Palette): FleshShades {
  const T = F.tones ?? {};
  const tone = (n: FleshTone | undefined, fb: FleshTone) => fleshTone(p, n ?? fb);
  const b = F.bloom ?? 0;
  const veil = tone(T.bloom, "bloom");
  // la cara de arriba recibe la luz; la quilla, convexa y hacia abajo, queda en sombra. La
  // pruina corre las dos hacia el velo, más la de abajo
  const top = mix(shift(base, 0, -0.02, 0.06), veil, 0.22 * b);
  const keel = mix(shift(base, 0, 0, -0.06), veil, 0.3 * b);
  const blush = tone(T.blush, "blush");
  return {
    top,
    keel,
    keelDark: shift(keel, 0, 0, -0.05),
    rim: mix(shift(base, 0, -0.06, 0.17), veil, 0.3 * b),
    bloomBase: mix(keel, veil, 0.32 * b + 0.05),
    rub: shift(base, 4, 0.04, -0.03),
    blush: [mix(top, blush, 0.35), mix(top, blush, 0.6), mix(top, blush, 0.85)],
    edge: tone(T.rim, "jadeRim"),
    window: mix(tone(T.window, "window"), base, 0.15),
    stria: shift(base, 0, 0, -0.12),
    line: fleshTone(p, "lithopsLine"),
    moon: mix(tone(T.window, "moon"), base, 0.2),
    moonLight: mix(shift(base, 0, -0.05, 0.18), veil, 0.2),
    tooth: tone(T.tooth, "tooth"),
    spot: mix(tone(T.spot, "spot"), base, 0.12),
    imprint: mix(top, shift(base, 0, -0.06, 0.17), 0.55),
  };
}

interface FleshPaths {
  top: [Path2D, Path2D];
  rim: [Path2D, Path2D];
  keel: [Path2D, Path2D];
  moon: [Path2D, Path2D] | null;
  bloomBase: Path2D | null;
  rub: Path2D | null;
  blush: Path2D[];
  window: Path2D | null;
  striae: Path2D | null;
  dots: Path2D | null;
  marks: Path2D | null;
  teeth: Path2D | null;
  spine: Path2D | null;
  imprint: Path2D | null;
}

function poly(a: Float32Array, closed: boolean, into = new Path2D()) {
  for (let i = 0; i < a.length; i += 2) (i ? into.lineTo(a[i], a[i + 1]) : into.moveTo(a[i], a[i + 1]));
  if (closed) into.closePath();
  return into;
}

function many(as: Float32Array[], closed: boolean): Path2D | null {
  if (!as.length) return null;
  const p = new Path2D();
  for (const a of as) poly(a, closed, p);
  return p;
}

function fleshPaths(g: FleshGeom): FleshPaths {
  if (g.cache) return g.cache as FleshPaths;
  const two = (a: [Float32Array, Float32Array], closed: boolean): [Path2D, Path2D] => [poly(a[0], closed), poly(a[1], closed)];
  const out: FleshPaths = {
    top: two(g.top, true), rim: two(g.rim, false), keel: two(g.keel, true), moon: g.moon ? two(g.moon, true) : null,
    bloomBase: g.bloomBase ? poly(g.bloomBase, true) : null, rub: g.rub ? poly(g.rub, true) : null,
    blush: g.blush.map((b) => poly(b, true)), window: g.window ? poly(g.window, true) : null,
    striae: many(g.striae, false), dots: many(g.dots, true), marks: many(g.marks, true), teeth: many(g.teeth, true),
    spine: g.spine ? poly(g.spine, true) : null, imprint: g.imprint ? poly(g.imprint, true) : null,
  };
  g.cache = out;
  return out;
}

/**
 * Pinta la hoja carnosa, con el contexto ya escalado al largo de la hoja y recortado a su
 * silueta. `outline` es el contorno, para la banda del borde.
 */
export function paintFlesh(ctx: CanvasRenderingContext2D, g: FleshGeom, S: FleshShades, outline: Path2D, L: number, upLeft: boolean) {
  const P = fleshPaths(g), k = upLeft ? 0 : 1;
  // la quilla es el fondo; encima la sombra junto al borde de abajo y la cara de arriba
  ctx.fillStyle = S.keel;
  ctx.fill(outline);
  ctx.fillStyle = S.keelDark;
  ctx.fill(P.keel[k]);
  if (P.bloomBase) { ctx.fillStyle = S.bloomBase; ctx.fill(P.bloomBase); }
  ctx.fillStyle = S.top;
  ctx.fill(P.top[k]);
  if (P.rub) { ctx.fillStyle = S.rub; ctx.fill(P.rub); }
  if (P.imprint) { ctx.strokeStyle = S.imprint; ctx.lineWidth = Math.max(0.6 / L, 0.012); ctx.stroke(P.imprint); }
  if (P.dots) { ctx.fillStyle = S.spot; ctx.fill(P.dots); }
  if (P.window) { ctx.fillStyle = S.window; ctx.fill(P.window); }
  if (P.moon) {
    ctx.fillStyle = S.moon; ctx.fill(P.moon[k]);
  }
  if (P.striae) {
    ctx.strokeStyle = g.windowKind === "top" ? S.line : S.stria;
    ctx.lineWidth = Math.max(0.5 / L, 0.014);
    ctx.stroke(P.striae);
  }
  if (P.marks) { ctx.fillStyle = S.line; ctx.fill(P.marks); }
  P.blush.forEach((b, i) => { ctx.fillStyle = S.blush[Math.min(2, i + (P.blush.length === 1 ? 1 : 0))]; ctx.fill(b); });
  // el canto: una línea de luz entre la cara de arriba y la quilla
  ctx.strokeStyle = S.rim;
  ctx.lineWidth = Math.max(0.7 / L, 0.03);
  ctx.stroke(P.rim[k]);
  if (P.moon) { ctx.strokeStyle = S.moonLight; ctx.lineWidth = Math.max(0.5 / L, 0.03); ctx.stroke(P.moon[k]); }
  if (g.rimW > 0) { ctx.strokeStyle = S.edge; ctx.lineWidth = Math.max(0.7 / L, g.rimW); ctx.stroke(outline); }
  if (P.teeth) { ctx.fillStyle = S.tooth; ctx.fill(P.teeth); }
  if (P.spine) { ctx.fillStyle = S.tooth; ctx.fill(P.spine); }
}

/**
 * De qué lado está la cara de arriba en este cuadro. Una hoja casi vertical que se mece
 * cruzaría la vertical a cada rato, y la cara y la quilla saltarían de lado: se cambia
 * solo cuando la hoja se inclina claramente al otro lado.
 */
export function fleshUp(g: FleshGeom, a: number, ws: number): boolean {
  const v = Math.cos(a) * Math.sign(ws || 1);
  if (g.up === undefined || (v > 0.22 && !g.up) || (v < -0.22 && g.up)) g.up = v > 0;
  return g.up;
}

/* ─── auxiliares ────────────────────────────────────────────────────────────── */

/** Una franja a lo ancho, de u0 a u1, con el borde de adelante algo irregular. */
function band(u0: number, u1: number, vmax: number, r: Rng, wob: number): Pt[] {
  const pts: Pt[] = [[u0, -vmax * 1.4], [u0, vmax * 1.4]];
  for (let j = 0; j <= 10; j++) pts.push([u1 + gauss(r, wob), vmax * 1.4 - (2.8 * vmax * j) / 10]);
  return pts;
}

function ellipse(r: Rng, cx: number, cy: number, rot: number, a: number, b: number, n: number, noise: number): Pt[] {
  const out: Pt[] = [];
  const c = Math.cos(rot), s = Math.sin(rot);
  for (let k = 0; k < n; k++) {
    const t = (k / n) * Math.PI * 2;
    const q = 1 + noise * gauss(r, 0.4);
    const x = Math.cos(t) * a * q, y = Math.sin(t) * b * q;
    out.push([cx + x * c - y * s, cy + x * s + y * c]);
  }
  return out;
}

function flat(pts: Pt[]): Float32Array {
  const a = new Float32Array(pts.length * 2);
  pts.forEach(([x, y], i) => { a[i * 2] = x; a[i * 2 + 1] = y; });
  return a;
}
