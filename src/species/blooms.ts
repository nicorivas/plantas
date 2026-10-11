/* Plantas con flor: cómo se declara una especie de flor con el motor (flowers/).
 *
 * `flowering()` arma una mata que florece: brotes repartidos en la tierra (no todo de un punto),
 * una roseta de hojas basales, varas que suben con la forma de `elastica` (se inclinan, ceden a
 * su peso y la punta vuelve hacia la luz), hojas en la vara, y en la punta de cada vara su
 * inflorescencia (`flowers/inflorescence.ts`) con flores del genoma de la especie
 * (`flowers/spec.ts`). Una especie de flor nueva es, casi siempre, un genoma y un llamado a esto:
 *
 *   export const poppy = (o = {}) => flowering({ flower: POPPY, inflorescence: { kind: "solitary" }, … , ...o });
 *
 * Las cuatro de prueba del motor: amapola (pétalos libres), campanula (campana), margarita
 * (compuesta) y dedalera (racimo).
 */

import { type Vec3, cross, norm } from "../core/quat";
import { gauss, range } from "../core/rng";
import { type BloomTarget, type InflorescenceContext, type InflorescenceSpec, growInflorescence, scape } from "../flowers/inflorescence";
import { BELLFLOWER, DAISY, FOXGLOVE, POPPY } from "../flowers/catalog";
import { FLOWER_DEFAULTS, type FlowerSpec } from "../flowers/spec";
import { type LeafName, type LeafSpec, resolveLeaf } from "../leaves/spec";
import { type BendParams, DEFAULT_BEND } from "../physics/bend";
import { DEFAULT_LEAF, type LeafParams } from "../physics/leaves";
import { SkeletonBuilder } from "../skeleton";
import { elastica, varied } from "./elastica";
import { LEAF_ANGLES, aimLeaf, branchDir } from "./phyllotaxis";
import { type ColorOverride, type GrowContext, type Grown, type Palette, type Pin, type Species, edgePoint } from "./types";

export interface FloweringOptions {
  /** El genoma de la flor. */
  flower?: FlowerSpec;
  /** Cómo se reparten las flores en la punta de cada vara. Por omisión, una sola. */
  inflorescence?: InflorescenceSpec;
  /** Varas por planta (o un rango). Por omisión, de 1 a 3. */
  stems?: number | [number, number];
  /** Largo de la vara hasta la inflorescencia, en px. */
  height?: number;
  /** Tamaño de la flor (el largo de su pieza mayor), en px. */
  size?: number;
  /** Inclinación de las varas, en radianes. Por omisión, 0,15. */
  lean?: number;
  /** Cuánto ceden a su peso (`elastica.sag`) y cuánto pesa la cabeza, en pesos de la vara. */
  sag?: number;
  load?: number;
  /** Cuánto vuelve la punta hacia arriba (0 a 1). */
  lift?: number;
  /** Ancho en que se reparten los brotes, en px. */
  clump?: number;
  /** Cuándo empieza a abrir la primera flor y cuándo nace su botón (reloj de flores). */
  open?: number;
  birth?: number;
  /** El genoma de las hojas. */
  leaf?: LeafSpec | LeafName;
  /** Hojas de la roseta basal y su largo en px. */
  basal?: number;
  leafSize?: number;
  /** Cuánto se tienden las hojas basales desde la vertical, en radianes (de–a). Por omisión, 0,95–1,35; erguidas (iris, tulipán), 0,2–0,6. */
  basalLean?: [number, number];
  /** Hojas a lo largo de cada vara (en la mitad de abajo), y su largo en veces el de las basales. */
  stemLeaves?: number;
  stemLeafSize?: number;
  /** Grosor de la vara en la base, en px. */
  thickness?: number;
  /** Profundidad a la que nace sin macetero, en px desde la pared. */
  depth?: number;
  /**
   * Si la planta sigue floreciendo después de crecer: reloj de flores por segundo (0, no). Con esto
   * cada flor vuelve a empezar (su `period`, si el genoma no lo trae: 1,6 veces lo que dura), y en
   * una mata unas se van mientras otras abren. 0,02 es una flor de amapola cada ~40 s.
   */
  bloomSpeed?: number;
  /**
   * Otras cabezas en la misma mata: cada vara lleva, con probabilidad `share`, este genoma en vez
   * del de la especie, con su vara `height` veces más alta y abriendo `open` más tarde (el diente de
   * león: entre las flores, los relojes, en escapos que se alargan al madurar).
   */
  alternates?: { flower: FlowerSpec; share: number; height?: number; open?: number }[];
  colors?: ColorOverride;
  bend?: Partial<BendParams>;
  leafMotion?: Partial<LeafParams>;
}

/**
 * El genoma de una flor que vuelve a empezar (botón, flor, marchita, y otra vez), para las especies
 * que siguen floreciendo después de crecer (`bloomSpeed`): su `period`, si no lo trae, es 1,6 veces
 * lo que dura.
 */
export function cycling(spec: FlowerSpec): FlowerSpec {
  if (spec.period) return spec;
  return { ...spec, period: 1.6 * ((spec.open ?? FLOWER_DEFAULTS.open) + (spec.last ?? FLOWER_DEFAULTS.last) + (spec.wilt ?? FLOWER_DEFAULTS.wilt)) };
}

/** Una mata con flores, desde su genoma y su inflorescencia. */
export function flowering(o: FloweringOptions = {}): Species {
  const base = o.flower ?? POPPY;
  // si sigue floreciendo después de crecer, cada flor vuelve a empezar: botón, flor, marchita
  const spec: FlowerSpec = o.bloomSpeed ? cycling(base) : base;
  const I: InflorescenceSpec = o.inflorescence ?? { kind: "solitary" };
  const H = o.height ?? 90, size = o.size ?? 10;
  const lspec = resolveLeaf(o.leaf, "lanceolate");
  const flowerLen = (I.length ?? 0) + (I.pedicel?.[0] ?? 0);
  const alts = o.alternates ?? [];
  const altSpecs = alts.map((a) => (o.bloomSpeed ? cycling(a.flower) : a.flower));
  const tallest = Math.max(1, ...alts.map((a) => a.height ?? 1));
  return {
    kind: "flowering",
    reach: H * tallest * 1.25 + flowerLen + size * 2 + 30,
    depth: o.depth ?? Math.round(Math.max(18, Math.min(60, H * 0.22))),
    bend: { ...DEFAULT_BEND, bend: 0.4, sway: 4.5, swayTrunk: 3, damping: 0.28, stiffness: 1.1, ...o.bend },
    leaf: { ...DEFAULT_LEAF, flutter: 0.3, ...o.leafMotion },
    bloomSpeed: o.bloomSpeed,
    look: (p: Palette) => ({
      stems: o.colors?.stems ?? [p.stem, p.stem],
      leaves: o.colors?.leaves ?? p.leaves,
      flowers: o.colors?.flowers ?? p.flowers,
      pollen: o.colors?.pollen ?? p.pollen,
      leaf: lspec,
      blooms: [spec, ...altSpecs],
    }),
    grow(ctx: GrowContext): Grown {
      const r = ctx.rng;
      const b = new SkeletonBuilder(ctx.z);
      const pins: Pin[] = [];
      const A = ctx.anchor;
      const edgeLen = A ? (ctx.side % 2 === 0 ? A.w : A.h) : 0;
      const up: Vec3 = [ctx.ux, ctx.uy, 0];
      const lat: Vec3 = [-ctx.uy, ctx.ux, 0];
      const zMin = (A?.back ?? 0) + 3;
      const cx: InflorescenceContext = { solids: ctx.solids, zMin, up };
      const nRaw = o.stems ?? [1, 3];
      const ns = Math.max(1, Math.round(Array.isArray(nRaw) ? range(r, nRaw[0], nRaw[1] + 0.999) - 0.499 : nRaw));
      const clump = o.clump ?? Math.min(edgeLen > 0 ? edgeLen * 0.6 : Infinity, 10 + 6 * ns);
      // los brotes, en un disco (Vogel: parejos sin cuadrícula), sin pasar de la pared
      const zr = Math.max(0, Math.min(clump / 2, ctx.z - zMin));
      const a0 = r() * Math.PI * 2;
      const open0 = o.open ?? 0.62, birth0 = o.birth ?? 0.35;
      const leafL = o.leafSize ?? H * 0.3;
      const aim = { up, front: 0.6, angles: LEAF_ANGLES.planophile, bend: 0.65 };
      // el peso de la cabeza: crece con el área de la flor (o del racimo) sobre la vara
      const head = o.load ?? Math.min(1.6, 0.25 + 0.012 * size * size * (I.kind === "solitary" ? 1 : 0.6));
      for (let k = 0; k < ns; k++) {
        // el brote: repartido en la tierra a lo ancho y a lo hondo
        const rho = ns === 1 ? 0 : (clump / 2) * Math.sqrt((k + 0.5) / ns) * range(r, 0.85, 1.1), ak = a0 + k * 2.39996;
        const off = rho * Math.cos(ak), dz = Math.max(-zr, Math.min(zr, rho * Math.sin(ak)));
        const t = edgeLen > 0 ? Math.max(0, Math.min(1, ctx.at + off / edgeLen)) : ctx.at;
        const [bx, by] = A ? edgePoint(A, ctx.side, t, 0) : [ctx.x + lat[0] * off, ctx.y + lat[1] * off];
        const bz = Math.max(zMin, ctx.z + dz);
        const root = b.node(bx, by, -1, 0, (o.thickness ?? 1.4) * 1.1, 0, bz);
        pins.push({ node: root, side: ctx.side, t, off: 0 });
        // la roseta basal: hojas que salen hacia afuera y algo hacia arriba, repartidas en azimut
        const nb = Math.round((o.basal ?? 5) / ns + (k < (o.basal ?? 5) % ns ? 1 : 0));
        const az0 = r() * Math.PI * 2;
        for (let q = 0; q < nb; q++) {
          const az = az0 + q * 2.39996;
          const pDir = basalDir(up, lat, az, range(r, o.basalLean?.[0] ?? 0.95, o.basalLean?.[1] ?? 1.35), bz - zMin);
          const [tp, nm] = aimLeaf(r, up, pDir, aim);
          const L = leafL * range(r, 0.75, 1.1);
          const leaf = b.leaf(root, signedAngle(up, tp), L, range(r, 0.9, 1.15), Math.floor(r() * 4), 0.05 + 0.25 * (q / Math.max(1, nb)), 0.8 - 0.5 * (q / Math.max(1, nb)));
          b.leafPose(leaf, tp, nm);
        }
        // la vara: se inclina hacia afuera de la mata, en el azimut de su brote (a todos lados, no
        // solo a la izquierda y la derecha); una sola, hacia cualquier lado. Un corimbo solo, más
        // bien de costado: inclinado hacia quien mira, sus dos o tres cabezas se tapan (jardin.test)
        const psi = (ns === 1 ? (I.kind === "corymb" ? (r() < 0.5 ? 0 : Math.PI) + range(r, -0.9, 0.9) : r() * Math.PI * 2) : Math.atan2(dz, off)) + gauss(r, 0.45);
        let side: Vec3 = norm([lat[0] * Math.cos(psi), lat[1] * Math.cos(psi), Math.sin(psi)]);
        if (side[2] < 0 && bz - zMin < 20) side = norm([side[0], side[1], side[2] * 0.3]);
        // la cabeza de esta vara: la de la especie u otra de `alternates`
        let pick = -1;
        if (alts.length) for (let u = r(), acc = 0, i = 0; i < alts.length; i++) { acc += alts[i].share; if (u < acc) { pick = i; break; } }
        const h = (pick >= 0 ? alts[pick].height ?? 1 : 1) * H * range(r, 0.82, 1.08) * (ns > 1 ? 1 - 0.12 * Math.abs(off) / Math.max(1, clump) : 1);
        const segs = Math.max(4, Math.min(12, Math.round(h / 9)));
        const phi = elastica(segs, varied({ lean: Math.abs(o.lean ?? 0.15) + 0.04 * Math.abs(off) / Math.max(1, clump), settle: 0.6, sag: o.sag ?? 0.5, load: head, taper: 0.5, lift: o.lift ?? 0.6, liftFrom: 0.5 }, r));
        const w0 = o.thickness ?? 1.4;
        const nodes = scape(b, cx, root, phi, h, side, (u) => w0 * (1 - 0.45 * u) + 0.15, 0, [birth0 * 0.3, birth0]);
        if (nodes.length < 2) continue;
        // hojas de la vara, alternas, en la mitad de abajo
        const nsl = o.stemLeaves ?? 2;
        for (let q = 0; q < nsl; q++) {
          const at = nodes[Math.min(nodes.length - 2, Math.floor(((q + 0.6) / (nsl + 0.5)) * nodes.length * 0.6))];
          const h3 = dirAt(b, at);
          const pDir = branchDir(h3, range(r, 0.7, 1.0), q * 2.39996 + r());
          const [tp, nm] = aimLeaf(r, h3, pDir, aim);
          const L = leafL * (o.stemLeafSize ?? 0.55) * (1 - 0.3 * q / Math.max(1, nsl)) * range(r, 0.85, 1.1);
          // nace poco después de su nudo: la hoja se despliega detrás del ápice mientras la vara
          // sube (con un reloj fijo por orden, las de arriba de un girasol nacían con la vara ya
          // alta y la vara subía pelada)
          const leaf = b.leaf(at, signedAngle(h3, tp), L, range(r, 0.8, 1.05), Math.floor(r() * 4), Math.min(birth0, b.birthOf(at) + 0.03));
          b.leafPose(leaf, tp, nm);
        }
        const top = nodes[nodes.length - 1];
        const target: BloomTarget = {
          genome: 0, spec, size: size * range(r, 0.9, 1.1),
          // las varas abren de a una, pero en una mata de muchas (la lavanda) todas alcanzan a abrir
          open: open0 + Math.min(0.08, 0.36 / ns) * k + gauss(r, 0.02), birth: birth0 + Math.min(0.05, 0.22 / ns) * k, seed: ctx.rng() * 1e9,
        };
        if (pick >= 0) { target.genome = pick + 1; target.spec = altSpecs[pick]; target.open += alts[pick].open ?? 0; target.birth = Math.min(target.birth + (alts[pick].open ?? 0) * 0.5, target.open - 0.1); }
        growInflorescence(b, cx, top, dirAt(b, top), I, target, r, w0 * 0.55, 1);
      }
      return { skeleton: b.build({ radius: "given" }), pins };
    },
  };
}

/** La dirección del tramo que llega al nodo `k` (unitaria). */
function dirAt(b: SkeletonBuilder, k: number): Vec3 {
  const p = b.parentOf(k);
  if (p < 0) return [0, -1, 0];
  return norm([b.x(k) - b.x(p), b.y(k) - b.y(p), b.z(k) - b.z(p)]);
}

/** Hacia dónde sale una hoja basal: inclinada `lean` desde arriba, en el azimut `az`; hacia la pared, menos. */
function basalDir(up: Vec3, lat: Vec3, az: number, lean: number, room: number): Vec3 {
  let z = Math.sin(az);
  if (z < 0) z *= Math.min(1, room / 30);
  const s = norm([lat[0] * Math.cos(az), lat[1] * Math.cos(az), z]);
  return norm([up[0] * Math.cos(lean) + s[0] * Math.sin(lean), up[1] * Math.cos(lean) + s[1] * Math.sin(lean), up[2] * Math.cos(lean) + s[2] * Math.sin(lean)]);
}

/** El ángulo en la página de `t` respecto de `h` (para el dibujo 2D de las hojas). */
function signedAngle(h: Vec3, t: Vec3): number {
  const c = cross(h, t)[2];
  return Math.atan2(c, h[0] * t[0] + h[1] * t[1]);
}

/* ─── las cuatro de prueba ──────────────────────────────────────────────────── */

/** Amapola: una o pocas varas finas y largas con una flor de papel cada una; hojas basales lobuladas. */
export const poppy = (o: FloweringOptions = {}) =>
  flowering({ flower: POPPY, stems: [2, 4], height: 95, size: 14, lean: 0.18, sag: 0.35, lift: 0.75, thickness: 1.1, leaf: "pinna", basal: 6, leafSize: 26, stemLeaves: 1, ...o });

/** Campanula: varas finísimas con un racimo laxo de campanas colgantes; hojas del tallo angostas. */
export const bellflower = (o: FloweringOptions = {}) =>
  flowering({
    flower: BELLFLOWER, stems: [2, 4], height: 80, size: 9, lean: 0.2, sag: 0.6, lift: 0.4, thickness: 0.9, leaf: "lanceolate", basal: 4, leafSize: 16, stemLeaves: 3, stemLeafSize: 0.9,
    inflorescence: { kind: "raceme", count: [3, 5], length: 26, pedicel: [11, 7], angle: [0.75, 0.5], size: [1, 0.85], order: "up", span: 0.3, rise: 0.2 },
    ...o,
  });

/** Margarita: varas con un capítulo cada una, que miran hacia la luz; hojas basales espatuladas y dentadas. */
export const daisy = (o: FloweringOptions = {}) =>
  flowering({ flower: DAISY, stems: [3, 5], height: 75, size: 10, lean: 0.16, sag: 0.4, lift: 0.7, thickness: 1.1, leaf: "serrate", basal: 7, leafSize: 18, stemLeaves: 2, stemLeafSize: 0.6, ...o });

/** Dedalera: una vara alta con un racimo de tubos colgantes hacia un lado, que abre de abajo arriba; roseta de hojas grandes. */
export const foxglove = (o: FloweringOptions = {}) =>
  flowering({
    flower: FOXGLOVE, stems: 1, height: 70, size: 11, lean: 0.06, sag: 0.25, lift: 0.8, thickness: 2.2, leaf: "elliptic", basal: 8, leafSize: 38, stemLeaves: 4, stemLeafSize: 0.5,
    inflorescence: { kind: "raceme", count: [20, 26], length: 120, pedicel: [6, 3], angle: [1.05, 0.7], size: [1, 0.72], secund: 0.75, order: "up", span: 0.6, rise: 0.5 },
    open: 0.55,
    ...o,
  });

