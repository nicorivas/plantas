/* Pasto y flores: especies que no nacen en un punto sino a lo largo de un borde. Cada
 * tallo es una raíz clavada al borde en proporción, así que si la tarjeta se ensancha
 * el pasto se reparte con ella.
 *
 * En 3D (referencias/arquitectura-3d.md §6): el pasto crece en macollos, abanicos de dos a seis
 * hojas en un plano de azimut al azar (unos de frente, otros de canto, hacia quien mira o hacia
 * la pared), abiertas a un lado y al otro; los macollos se reparten en una franja de fondo
 * sobre la cara de arriba del soporte, que como prisma existe a cualquier z. Las varas de las
 * flores se inclinan también en z, y la flor mira hacia donde apunta su vara, algo hacia arriba
 * y hacia quien mira. En 3D, las hojas de pasto se dibujan como cintas (render3d/grass3d.ts). */

import { segmentHitsAny3 } from "../core/geom";
import { gauss, range } from "../core/rng";
import { type BendParams, DEFAULT_BEND } from "../physics/bend";
import { DEFAULT_LEAF, type LeafParams } from "../physics/leaves";
import { SkeletonBuilder } from "../skeleton";
import { LEAVES, type LeafSpec } from "../leaves/spec";
import { elastica, varied } from "./elastica";
import { meadowFlowers } from "../flowers/catalog";
import { unitReach } from "../flowers/inflorescence";
import { type ColorOverride, type GrowContext, type Grown, type Palette, type Pin, type Species, edgePoint } from "./types";

export interface GrassOptions {
  /** Alto típico de una hoja de pasto. */
  height?: number;
  /** Hojas por px de borde. */
  density?: number;
  /** Cuánto se inclinan, en radianes. */
  lean?: number;
  /**
   * Cuánto se cae la punta de las hojas más largas, en radianes. La base sube derecha y la
   * punta cede cuando la hoja pasa de su largo elastogravitatorio: las más largas, más
   * (∝ largo³): una de 30 px apenas, una de 100 px se arquea entera. Por omisión, 1.
   */
  droop?: number;
  /** Grosor en la base. */
  thickness?: number;
  /** Hojas por macollo, en promedio. Por omisión, 3,5. */
  tuft?: number;
  /**
   * Fondo de la franja en que crece, en veces su alto (más la distancia mínima a la pared). Por
   * omisión, 0,9. 0 lo deja en un plano, como en 2D.
   */
  depth?: number;
  colors?: ColorOverride;
  bend?: Partial<BendParams>;
}

export function grass(o: GrassOptions = {}): Species {
  const H = o.height ?? 26;
  return {
    kind: "grass",
    reach: H * 1.6 + 20,
    bend: { ...DEFAULT_BEND, bend: 0.6, sway: 6.5, swayTrunk: 4, damping: 0.3, stiffness: 1, ...o.bend },
    leaf: { ...DEFAULT_LEAF },
    look: (p: Palette) => ({
      stems: o.colors?.stems ?? p.grass,
      leaves: o.colors?.leaves ?? p.grass,
      flowers: o.colors?.flowers ?? p.flowers,
      pollen: o.colors?.pollen ?? p.pollen,
      leaf: LEAVES.strap as LeafSpec,
      blades: 0,
    }),
    grow(ctx: GrowContext): Grown {
      const r = ctx.rng;
      const b = new SkeletonBuilder(ctx.z);
      const pins: Pin[] = [];
      const tones = 4;
      const band = bandOf(ctx, H, o.depth ?? 0.9);
      const per = Math.max(1, o.tuft ?? 3.5);
      // macollos: la densidad sigue siendo de hojas por px
      eachAlongEdge(ctx, (o.density ?? 0.4) / per, (t, x, y) => {
        const zt = band.at(r());
        const k = Math.max(1, Math.round(per * range(r, 0.5, 1.5)));
        // el macollo es un abanico dístico: sus hojas en un plano de azimut al azar, abiertas a
        // un lado y al otro, las de afuera más (referencias/arquitectura-3d.md §6)
        const psi0 = r() * Math.PI;
        for (let q = 0; q < k; q++) {
          const h = H * range(r, 0.5, 1.15);
          const lean = Math.abs(gauss(r, o.lean ?? 0.22)) * (0.7 + 0.6 * Math.abs(q - (k - 1) / 2) / Math.max(1, k / 2)) + 0.04;
          const [rx, ry] = sideways(ctx, x, y, gauss(r, 1.2));
          const rz = band.flat ? zt : Math.max(band.lo, zt + gauss(r, 1.2));
          const root = b.node(rx, ry, -1, 0, 0, 0, rz);
          pins.push({ node: root, side: ctx.side, t: tOf(ctx, rx, ry, t), off: 0 });
          const segs = Math.max(3, Math.min(7, Math.round(h / 7)));
          const phi = elastica(segs, varied({ lean, settle: 1.5, sag: (o.droop ?? 1) * Math.min(3.5, Math.pow(h / 45, 3)), taper: 0.85 }, r));
          const psi = band.flat ? (r() < 0.5 ? 0 : Math.PI) : psi0 + (q % 2 ? Math.PI : 0) + gauss(r, 0.2);
          stalk(b, ctx, root, rx, ry, rz, h, phi, psi, band.lo, (o.thickness ?? 1.3), Math.floor(r() * tones), r() * 0.5);
        }
      });
      return { skeleton: b.build({ radius: "given" }), pins };
    },
  };
}

export interface FlowersOptions {
  height?: number;
  /** Tallos por px de borde. */
  density?: number;
  /** Radio de la flor. */
  size?: number;
  /**
   * Pétalos por flor: con un valor, todas son la flor simple de siempre, de esos pétalos (0 = solo
   * el centro, como una baya). Sin valor, un prado de formas distintas (`forms`).
   */
  petals?: number;
  /**
   * Las formas de flor del prado (flowers/catalog.ts, `meadowFlowers`): "five" (cinco pétalos con
   * brillo, botón de oro), "star" (estrella de seis tépalos), "cup" (copa escotada, geranio),
   * "composite" (lígulas y disco, manzanilla), "bell" (campanita). Por omisión, todas, en manchas
   * a lo largo del borde (como en un prado de verdad, no una flor de cada una).
   */
  forms?: MeadowForm[];
  /** Agrega pasto entre las flores. */
  grass?: boolean;
  /** Fondo de la franja en que crecen, en veces su alto. Por omisión, 0,5. 0 las deja en un plano. */
  depth?: number;
  /**
   * Fracción de flores que cabecean: el pedúnculo en gancho de la amapola, que cuelga el
   * botón y se endereza al abrir. Por omisión, 0,12.
   */
  nod?: number;
  colors?: ColorOverride;
  bend?: Partial<BendParams>;
  /** Cómo se mueven las hojas. */
  leafMotion?: Partial<LeafParams>;
}

export type MeadowForm = "five" | "star" | "cup" | "composite" | "bell";
const MEADOW_FORMS: MeadowForm[] = ["five", "star", "cup", "composite", "bell"];

let reaches: number[] | null = null;
/** Cuánto ocupa una flor de prado de tamaño 1, por forma (no depende del color). */
function meadowReach(form: number): number {
  reaches ??= meadowFlowers(["#ffffff"], "#ffffff").map(unitReach);
  return reaches[form] ?? 1.2;
}

/**
 * Manchas: un valor en [0, 1) que cambia despacio a lo largo del borde (la suma de dos senos de
 * frecuencias que no se repiten) más un poco de azar: flores de una forma juntas y algunas sueltas
 * entre ellas, como en un prado (van Muijden 2017: umbrales sobre una densidad de baja frecuencia).
 */
function patch(t: number, r: () => number): number {
  const v = 0.5 + 0.3 * Math.sin(t * 2.1) + 0.2 * Math.sin(t * 5.7 + 1.3) + (r() - 0.5) * 0.35;
  return Math.min(0.999, Math.max(0, v));
}

export function flowers(o: FlowersOptions = {}): Species {
  const H = o.height ?? 64;
  const size = o.size ?? 5;
  const legacy = o.petals !== undefined;
  const forms = (o.forms ?? MEADOW_FORMS).map((f) => MEADOW_FORMS.indexOf(f)).filter((k) => k >= 0);
  return {
    kind: "flowers",
    reach: H * 1.5 + 20,
    bend: { ...DEFAULT_BEND, bend: 0.45, sway: 5, swayTrunk: 3.4, damping: 0.26, stiffness: 1, ...o.bend },
    leaf: { ...DEFAULT_LEAF, flutter: 0.35, ...o.leafMotion },
    look: (p: Palette) => ({
      stems: o.colors?.stems ?? [p.stem, ...p.grass],
      leaves: o.colors?.leaves ?? p.grass,
      flowers: o.colors?.flowers ?? p.flowers,
      pollen: o.colors?.pollen ?? p.pollen,
      leaf: LEAVES.strap as LeafSpec,
      // las varas, tubos; el pasto de entre las flores (tonos 1 a 3), cintas
      blades: o.grass ? 1 : undefined,
      blooms: legacy ? undefined : meadowFlowers(o.colors?.flowers ?? p.flowers, o.colors?.pollen ?? p.pollen),
    }),
    grow(ctx: GrowContext): Grown {
      const r = ctx.rng;
      const b = new SkeletonBuilder(ctx.z);
      const pins: Pin[] = [];
      const band = bandOf(ctx, H, o.depth ?? 0.5);
      eachAlongEdge(ctx, o.density ?? 0.05, (t, x, y) => {
        const z = band.at(r());
        const root = b.node(x, y, -1, 0, 0, 0, z);
        pins.push({ node: root, side: ctx.side, t, off: 0 });
        const h = H * range(r, 0.6, 1.15);
        const lean = gauss(r, 0.12);
        const segs = 7;
        const birth0 = r() * 0.35;
        // la vara: sale un poco inclinada, la flor la carga y su punta vuelve a la luz (una
        // S suave); algunas cabecean
        const nods = r() < (o.nod ?? 0.12);
        const sgn = Math.abs(lean) > 0.03 ? Math.sign(lean) : r() < 0.5 ? -1 : 1;
        // hacia qué lado: el de 2D, abierto hacia quien mira o hacia la pared
        const psi = band.flat ? (sgn > 0 ? 0 : Math.PI) : (sgn > 0 ? 0 : Math.PI) + sgn * gauss(r, 0.9);
        const phi = elastica(segs, varied(nods
          ? { lean: Math.abs(lean) + 0.08, settle: 0.6, sag: 1.6, load: 1.2, taper: 0.6, lift: -0.25, liftFrom: 0.7 }
          : { lean: Math.abs(lean) + 0.06, settle: 0.5, sag: 0.45, load: 0.8, taper: 0.5, lift: 0.7, liftFrom: 0.45 }, r));
        const nodes = stalk(b, ctx, root, x, y, z, h, phi, psi, band.lo, 1.1, 0, birth0);
        if (nodes.length < 3) return;
        const tip = nodes[nodes.length - 1];
        const petals = o.petals ?? 5 + Math.floor(r() * 3);
        // la forma de esta vara: manchas a lo largo del borde (un ruido lento de t), con algo de mezcla
        const form = legacy ? -1 : forms[Math.floor(patch(t * 5.3 + 0.37 * ((ctx.at * 97) % 1), r) * forms.length) % forms.length];
        const put = (node: number, sz: number, born: number) => {
          if (legacy) { b.flower(node, sz, petals, Math.floor(r() * 6), born); return; }
          b.bloom(node, form, sz, born - 0.12, born, meadowReach(form) * sz + 0.5, undefined, 5);
        };
        put(tip, size * range(r, 0.8, 1.3), Math.min(1, birth0 + 0.6));
        // una o dos hojas en la mitad de abajo
        const k = Math.min(nodes.length - 2, 1 + Math.floor(r() * 2));
        const L = h * range(r, 0.22, 0.32);
        b.leaf(nodes[k], (r() < 0.5 ? -1 : 1) * range(r, 0.5, 0.8), L, range(r, 1.4, 2), Math.floor(r() * 4), birth0 + 0.2);
        // a veces una segunda flor, más baja
        if (r() < 0.3 && nodes.length > 4) {
          const from = nodes[Math.floor(nodes.length * 0.55)];
          const side = r() < 0.5 ? -1 : 1;
          const sub = stalk(b, ctx, from, b.x(from), b.y(from), b.z(from), h * 0.35, elastica(3, { lean: 0.6, settle: 0.8, sag: 0.3, load: 0.8, lift: 0.5 }), psi + (side > 0 ? 0 : Math.PI) + gauss(r, 0.5), band.lo, 0.6, 0, birth0 + 0.35, lean);
          if (sub.length) put(sub[sub.length - 1], size * 0.8, Math.min(1, birth0 + 0.7));
        }
      });
      if (o.grass) {
        eachAlongEdge(ctx, 0.25, (t, x, y) => {
          const z = band.at(r());
          const root = b.node(x, y, -1, 0, 0, 0, z);
          pins.push({ node: root, side: ctx.side, t, off: 0 });
          const lean = gauss(r, 0.25);
          const phi = elastica(4, varied({ lean: Math.abs(lean), settle: 1.5, sag: 0.3, taper: 0.85 }, r));
          const psi = band.flat ? (lean >= 0 ? 0 : Math.PI) : r() * Math.PI * 2;
          stalk(b, ctx, root, x, y, z, H * range(r, 0.2, 0.42), phi, psi, band.lo, 1.2, 1 + Math.floor(r() * 3), r() * 0.4);
        });
      }
      return { skeleton: b.build({ radius: "given" }), pins };
    },
  };
}

/** Recorre el tramo del borde y llama a `fn` con cada punto de nacimiento. */
export function eachAlongEdge(ctx: GrowContext, density: number, fn: (t: number, x: number, y: number) => void) {
  const A = ctx.anchor;
  if (!A) { fn(ctx.at, ctx.x, ctx.y); return; }
  const len = ctx.side % 2 === 0 ? A.w : A.h;
  const [t0, t1] = ctx.span;
  const n = Math.max(1, Math.round(len * (t1 - t0) * density));
  for (let k = 0; k < n; k++) {
    const t = t0 + ((t1 - t0) * (k + ctx.rng())) / n;
    const [x, y] = edgePoint(A, ctx.side, t, 0);
    fn(t, x, y);
  }
}

/**
 * La franja de fondo en que crece una especie que se reparte: desde `lo` (lo justo delante de la
 * cara de atrás del soporte) hasta `lo + k·alto`, sorteada pareja. Con k = 0, un plano (`flat`),
 * en la z de la ubicación.
 */
export function bandOf(ctx: GrowContext, height: number, k: number) {
  const back = ctx.anchor?.back ?? 0, lo = back + 2;
  if (k <= 0) return { lo: Math.min(lo, ctx.z), hi: ctx.z, flat: true, at: () => ctx.z };
  // en un macetero, en su tierra: alrededor de su eje, por delante y por detrás
  if (ctx.pot) {
    const pl = Math.max(lo, ctx.z - ctx.pot.r * 0.8), ph = Math.max(pl + 4, ctx.z + ctx.pot.r * 0.8);
    return { lo: pl, hi: ph, flat: false, at: (u: number) => pl + (ph - pl) * u };
  }
  const hi = Math.max(lo + 4, lo + k * height);
  return { lo, hi, flat: false, at: (u: number) => lo + (hi - lo) * u };
}

/** El punto (x, y) corrido `d` px a lo largo del borde del ancla. */
function sideways(ctx: GrowContext, x: number, y: number, d: number): [number, number] {
  return ctx.side % 2 === 0 ? [x + d, y] : [x, y + d];
}

/** En qué proporción del borde del ancla está (x, y); sin ancla, `t`. */
function tOf(ctx: GrowContext, x: number, y: number, t: number) {
  const A = ctx.anchor;
  if (!A) return t;
  return ctx.side % 2 === 0 ? (x - A.x) / A.w : (y - A.y) / A.h;
}

/**
 * Un tallo de largo `h` desde (x, y, z), con la forma `phi` (el ángulo de cada tramo respecto de
 * arriba, de elastica.ts), arqueado hacia el azimut `psi` (0, a la derecha del borde en la página;
 * π/2, hacia quien mira; π, a la izquierda), y girado `turn` entero en la página. Si arquearse hacia
 * la pared lo llevaría detrás de `zMin`, se abre menos hacia ella. El grosor se afina hacia la
 * punta. Se corta si topa con un sólido. Devuelve los nodos que creó.
 */
export function stalk(
  b: SkeletonBuilder, ctx: GrowContext, from: number, x: number, y: number, z: number, h: number, phi: Float64Array,
  psi: number, zMin: number, thick: number, tone: number, birth0: number, turn = 0,
): number[] {
  const out: number[] = [];
  const up = Math.atan2(ctx.uy, ctx.ux) + turn;
  const ux = Math.cos(up), uy = Math.sin(up);
  const segs = phi.length;
  const L = h / segs;
  // lo que se aleja hacia la pared, a lo sumo lo que hay hasta zMin
  let cp = Math.cos(psi), sp = Math.sin(psi);
  if (sp < 0) {
    let reach = 0;
    for (let s = 0; s < segs; s++) reach += L * Math.abs(Math.sin(phi[s]));
    const most = Math.max(0, z - zMin);
    if (-sp * reach > most) { sp = -most / Math.max(reach, 1e-6); cp = Math.sign(cp || 1) * Math.sqrt(Math.max(0, 1 - sp * sp)); }
  }
  // el lado en la página, girado 90° de arriba (como en 2D), y z hacia quien mira
  const lx = -uy, ly = ux;
  let node = from;
  for (let s = 1; s <= segs; s++) {
    const c = Math.cos(phi[s - 1]), si = Math.sin(phi[s - 1]);
    const nx = x + (ux * c + lx * cp * si) * L, ny = y + (uy * c + ly * cp * si) * L, nz = Math.max(zMin, z + sp * si * L);
    if (segmentHitsAny3(x, y, z, nx, ny, nz, ctx.solids, 1)) break;
    const u = s / segs;
    node = b.node(nx, ny, node, Math.min(1, birth0 + 0.5 * u), thick * (1 - u * 0.85) + 0.12, tone, nz);
    out.push(node);
    x = nx; y = ny; z = nz;
  }
  return out;
}
