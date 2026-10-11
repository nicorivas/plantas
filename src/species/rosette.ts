/* Plantas de hoja grande: las hojas salen de la base (o a lo largo de un tallo) sobre
 * pecíolos largos que se arquean. Monstera, alocasia, calathea, banano, pilea, ficus.
 *
 * Lo que las hace parecer reales es la edad. Las hojas viejas están afuera y abajo: más
 * grandes, más maduras (en la Monstera, más cortadas), más oscuras y con más daño. Las
 * jóvenes están al centro, erguidas, chicas y claras; y la más nueva puede estar todavía
 * enrollada.
 */

import { segmentHitsAny3 } from "../core/geom";
import type { Vec3 } from "../core/quat";
import { gauss, range } from "../core/rng";
import { type LeafName, type LeafSpec, resolveLeaf } from "../leaves/spec";
import { type BendParams, DEFAULT_BEND } from "../physics/bend";
import { DEFAULT_LEAF, type LeafParams } from "../physics/leaves";
import { SkeletonBuilder } from "../skeleton";
import { type PlacedBlade, type StemPlane, bladeCrossings, bladePose, clearPose, elastica, faceViewer, fitAzimuth, keepFront, limitTip, planeDir, stemPlane, varied } from "./elastica";
import { DIVERGENCE } from "./phyllotaxis";
import { type ColorOverride, type GrowContext, type Grown, type Palette, type Pin, type Species, edgePoint } from "./types";

export interface RosetteOptions {
  leaf: LeafSpec | LeafName;
  /** Cuántas hojas. */
  count?: number;
  /** Largo típico de un pecíolo, en px. */
  height?: number;
  /** Largo de la lámina más grande, en px. */
  size?: number;
  /** Semiángulo del abanico de pecíolos, en radianes. */
  spread?: number;
  /** Cuánto se arquean los pecíolos hacia afuera y abajo, en radianes. */
  droop?: number;
  /**
   * En qué fracción del largo se endereza el pecíolo (elastica.ts): 0,3 sale abierto y sube
   * derecho, con un codo abajo; sin valor, no se endereza y sube inclinado.
   */
  settle?: number;
  /** El peso de la lámina en la punta, en pesos del pecíolo. Por omisión, 0,6. */
  load?: number;
  /** Cuánto vuelve la punta del pecíolo hacia arriba, de 0 a 1. Por omisión, 0,15. */
  lift?: number;
  /** Diferencia de curva entre los brotes, de 0 a 1. Por omisión, 0,3 (±30 %). */
  vary?: number;
  /** Cuánto cuelga la lámina respecto del pecíolo, en radianes. */
  hang?: number;
  /** Cuánto se arquea la lámina hacia el suelo a lo largo de su nervio, en radianes. */
  arch?: number;
  /** Qué tan grande sale la hoja más nueva, en fracción de la más vieja. Por omisión, 0,42. */
  youngSize?: number;
  /** Madurez media de 0 a 1: en la Monstera, cuántos cortes y agujeros. */
  maturity?: number;
  /** Alto de un tallo antes de las hojas (el pseudotallo del banano), en px. */
  stem?: number;
  /** Grosor del tallo, en px. */
  stemWidth?: number;
  /** El tallo verde, no de corteza (banano). */
  greenStem?: boolean;
  /** Hojas a lo largo del tallo en vez de en roseta (ficus lira). */
  along?: boolean;
  /**
   * Cuántos brotes: puntos de la tierra de los que nacen las hojas. Por omisión, uno por
   * hoja (una mata); uno solo si hay tallo.
   */
  shoots?: number;
  /** Ancho, en px, en que se reparten los brotes. Por omisión, el 70 % de la tierra del macetero. */
  clump?: number;
  /** Grosor mínimo del pecíolo, en px. */
  petioleWidth?: number;
  /**
   * Grosor del pecíolo en fracción del largo de su lámina: en una Monstera, ~1/25 (un pecíolo de
   * 1,5 cm para una hoja de 40). Por omisión, 1/32. El de la hoja más grande también da el pie.
   */
  petiole?: number;
  /** Cuánto se ensancha la vaina en la base del pecíolo, en veces su grosor. Por omisión, 0,7. */
  sheath?: number;
  /** La hoja más nueva, todavía enrollada. */
  unfurl?: boolean;
  /**
   * Dónde sale cada hoja alrededor de la mata, en 3D: en espiral de 137,5° (por omisión),
   * dística (un abanico en un plano casi de frente: calathea, Strelitzia) o decusada (pares
   * cruzados: coleus).
   */
  phyllotaxis?: "spiral" | "distichous" | "decussate";
  /** Cuánto gira cada lámina sobre su nervio hacia la luz y quien mira, de 0 a 1. Por omisión, 0,65. */
  face?: number;
  /**
   * Cuánto gira cada lámina sobre su nervio para no quedar de canto a quien mira, de 0 a 1
   * (`faceViewer`). Por omisión, 0,6.
   */
  viewer?: number;
  /** Todo en el plano de la página, como en 2D. */
  flat?: boolean;
  /** A qué profundidad nace sin macetero, en px desde la pared. Por omisión, la mitad de su ancho. */
  depth?: number;
  colors?: ColorOverride;
  bend?: Partial<BendParams>;
  /** Cómo se mueven las hojas. */
  leafMotion?: Partial<LeafParams>;
}

export function rosette(o: RosetteOptions): Species {
  const spec = resolveLeaf(o.leaf, "elliptic");
  return {
    kind: "rosette",
    reach: (o.stem ?? 0) + (o.height ?? 120) + (o.size ?? 70) * 1.3 + 40,
    depth: rosetteDepth(o),
    bend: { ...DEFAULT_BEND, bend: 0.32, sway: 3.2, swayTrunk: 1.5, damping: 0.3, stiffness: 1.4, ...o.bend },
    leaf: { ...DEFAULT_LEAF, flutter: 0.3, frequency: 7, ...o.leafMotion },
    look: (p: Palette) => ({
      stems: o.colors?.stems ?? [o.greenStem ? p.stem : p.bark, p.stem],
      leaves: o.colors?.leaves ?? p.leaves,
      flowers: o.colors?.flowers ?? p.flowers,
      pollen: o.colors?.pollen ?? p.pollen,
      leaf: spec,
    }),
    grow(ctx: GrowContext): Grown {
      const b = new SkeletonBuilder(ctx.z);
      const pins: Pin[] = [];
      growRosette(o, ctx, b, pins);
      return { skeleton: b.build({ radius: "given" }), pins };
    },
  };
}

/** A qué profundidad nace sin macetero: lo que se abre hacia atrás, con tope, para que la mata tenga fondo. */
export function rosetteDepth(o: RosetteOptions): number {
  return o.depth ?? (o.flat ? 16 : Math.round(Math.min(120, 0.3 * ((o.height ?? 120) + (o.size ?? 70)))));
}

/** Un brote de una mata: su raíz en la tierra, su tallo (si tiene) y la punta del tallo. */
export interface RosetteShoot { off: number; dz: number; root: number; top: number; trunk: number[] }

/**
 * Hace crecer una roseta dentro de un esqueleto ajeno: así las especies que son una roseta
 * con algo más (las espatas del espatifilo, la flor de la Strelitzia, la estípula del gomero)
 * le agregan lo suyo. Devuelve los brotes.
 */
export function growRosette(o: RosetteOptions, ctx: GrowContext, b: SkeletonBuilder, pins: Pin[]): RosetteShoot[] {
  const n = Math.max(1, o.count ?? 8);
  const H = o.height ?? 120;
  const size = o.size ?? 70;
  const spread = o.spread ?? 1.1;
  const droop = o.droop ?? 0.7;
  const hang = o.hang ?? 0.5;
  const stem = o.stem ?? 0;
  const settle = o.settle ?? Infinity;
  const load = o.load ?? 0.6;
  const lift = o.lift ?? 0.15;
  const vary = o.vary ?? 0.3;
  const face = o.face ?? 0.65;
  const viewer = o.viewer ?? 0.6;
  const lspec = resolveLeaf(o.leaf, "elliptic");
  const aspect = lspec.aspect, behind = lspec.peltate ?? 0;
  const r = ctx.rng;
  const { ux, uy } = ctx;
  const px = -uy, py = ux;
  const A = ctx.anchor;
  const edgeLen = A ? (ctx.side % 2 === 0 ? A.w : A.h) : 0;
  const flat = o.flat ?? false;

  // Los brotes: una planta en maceta es una mata, no un abanico que sale de un
  // punto. Los brotes se reparten en la tierra, a lo ancho y a lo hondo (la boca del macetero
  // es un círculo); de cada uno salen una o más hojas. Las especies de un solo tallo (pilea,
  // banano, ficus) tienen un brote.
  const nShoots = Math.max(1, Math.min(n, o.shoots ?? (stem > 0 ? 1 : n)));
  const clump = nShoots === 1 ? 0 : o.clump ?? Math.min(edgeLen > 0 ? edgeLen * 0.7 : Infinity, H * 0.35);
  // en un disco del ancho de la mata (Vogel: el brote k a √(k/n) del centro y 137,5° del anterior,
  // parejos sin cuadrícula), sin pasar de la pared: contra ella, la mata se aplasta en z
  const zr = flat ? 0 : Math.max(0, Math.min(clump / 2, ctx.z - 4));
  const a0 = r() * Math.PI * 2;
  const shoots: RosetteShoot[] = [];
  for (let k = 0; k < nShoots; k++) {
    let off = 0, dz = 0;
    if (nShoots > 1 && flat) off = (k / (nShoots - 1) - 0.5) * clump + gauss(r, clump * 0.06);
    else if (nShoots > 1) {
      const rho = (clump / 2) * Math.sqrt((k + 0.5) / nShoots) * range(r, 0.85, 1.1), a = a0 + k * DIVERGENCE.golden;
      off = rho * Math.cos(a);
      dz = Math.max(-zr, Math.min(zr, rho * Math.sin(a)));
    }
    const t = edgeLen > 0 ? Math.max(0, Math.min(1, ctx.at + off / edgeLen)) : ctx.at;
    const [bx, by] = A ? edgePoint(A, ctx.side, t, 0) : [ctx.x + px * off, ctx.y + py * off];
    const bz = ctx.z + dz;
    // sin tallo, el pie de la mata abraza las vainas de los pecíolos más gruesos
    const root = b.node(bx, by, -1, 0, stem ? (o.stemWidth ?? 6) / 2 : Math.max(1.2, petioleRadius(o, size * 1.05) * (1 + (o.sheath ?? 0.7))), 0, bz);
    pins.push({ node: root, side: ctx.side, t, off: 0 });
    // el tallo, si hay: recto, con un leve vaivén, afinándose
    const trunk = [root];
    if (stem > 0) {
      const segs = Math.max(2, Math.round(stem / 8));
      const w0 = (o.stemWidth ?? 6) / 2;
      const lean = gauss(r, 0.04) + (clump ? (off / clump) * 0.25 : 0);
      const leanZ = flat ? 0 : gauss(r, 0.04) + (clump ? (dz / clump) * 0.25 : 0);
      for (let q = 1; q <= segs; q++) {
        const prev = trunk[q - 1];
        const f = q / segs;
        const x = bx + ux * stem * f + px * (lean * stem * f + Math.sin(f * 3) * 1.5);
        const y = by + uy * stem * f + py * (lean * stem * f + Math.sin(f * 3) * 1.5);
        const z = Math.max(4, bz + leanZ * stem * f);
        if (segmentHitsAny3(b.x(prev), b.y(prev), b.z(prev), x, y, z, ctx.solids, 1.5)) break;
        trunk.push(b.node(x, y, prev, f * 0.3, w0 * (1 - 0.35 * f), 0, z));
      }
    }
    shoots.push({ off, dz, root, top: trunk[trunk.length - 1], trunk });
  }
  // las hojas viejas, en los brotes de afuera; las nuevas, en los del centro
  const order = shoots.map((_, k) => k).sort((a, c) => Math.hypot(shoots[c].off, shoots[c].dz) - Math.hypot(shoots[a].off, shoots[a].dz));

  // hacia dónde mira cada hoja: arriba, a la luz del cuarto, y algo hacia adelante, donde está la
  // ventana (el sol de la escena viene de adelante). Antes, sobre todo hacia adelante (z 1 contra
  // 0,5 arriba): cada lámina se ponía de frente y la planta entera quedaba en el plano de la página
  const toward: Vec3 = flat ? [ux * 0.5, uy * 0.5, 1] : [ux, uy, 0.6];
  // el azimut: en espiral (137,5° entre hojas), decusado o en abanico dístico. El abanico es de
  // cada brote: una calathea es una mata de abanicos que miran a todos lados; con un solo brote,
  // el abanico se ve de frente o de tres cuartos, nunca de canto
  const fan = o.phyllotaxis === "distichous";
  const psi0 = fan && nShoots === 1 ? range(r, -1, 1) : r() * Math.PI * 2;
  const step = o.phyllotaxis === "decussate" ? Math.PI / 2 : DIVERGENCE.golden;

  const placed: PlacedBlade[] = [];
  for (let k = 0; k < n; k++) {
    // k = 0 la más vieja; la última, la más nueva
    const age = n === 1 ? 1 : 1 - k / (n - 1);
    const si = order[Math.min(nShoots - 1, Math.floor((k * nShoots) / n))], sh = shoots[si];
    const side = sh.off !== 0 ? Math.sign(sh.off) : k % 2 === 0 ? 1 : -1;
    const unfurling = o.unfurl && k === n - 1;
    const trunk = sh.trunk;
    const from = o.along && trunk.length > 2
      ? trunk[Math.min(trunk.length - 1, Math.round((0.35 + 0.65 * (1 - age)) * (trunk.length - 1)))]
      : sh.top;
    // casi derechos: se inclinan según dónde nacen y cuán viejos son, no más. En 2D eso es un
    // ángulo en la página; en 3D, un vector en el plano horizontal (x, z): lo que se abre el
    // brote hacia afuera de la mata más lo que se abre la hoja en su azimut
    const own = spread * (0.12 + 0.6 * age) * range(r, 0.7, 1.15) + Math.abs(gauss(r, 0.04));
    let psi: number;
    if (flat) psi = side > 0 ? 0 : Math.PI;
    else if (fan) psi = psi0 + si * DIVERGENCE.golden + (k % 2 === 0 ? 0 : Math.PI) + gauss(r, 0.12);
    else if (o.phyllotaxis === "decussate") psi = psi0 + Math.floor(k / 2) * step + (k % 2) * Math.PI + gauss(r, 0.1);
    else psi = psi0 + k * step + gauss(r, 0.15);
    const half = clump > 0 ? clump / 2 : 1;
    const hx = own * Math.cos(psi) + (clump ? (sh.off / half) * spread * 0.3 : 0);
    const hz = own * Math.sin(psi) + (clump ? (sh.dz / half) * spread * 0.3 : 0);
    const theta = Math.hypot(hx, hz);
    psi = Math.atan2(hz, hx);
    // una cúpula: las nuevas, al centro, en tallos largos; las viejas, afuera, en
    // tallos cortos y abiertos, casi sobre el borde del macetero
    const P = (o.along ? H : H * range(r, 0.78, 1.05) * (1 - 0.48 * age)) * (unfurling ? 0.9 : 1);
    const segs = Math.max(3, Math.round(P / 9));
    // la curva del pecíolo (elastica.ts): sale inclinado, se endereza en `settle` y cede
    // al peso de la lámina; las viejas, más abiertas, ceden más. Si se endereza, la base
    // sale más abierta, para que la hoja llegue igual de lejos
    const Lc = settle * (0.7 + 0.6 * age);
    const reachOf = Number.isFinite(Lc) ? Lc * (1 - Math.exp(-1 / Lc)) : 1;
    const curve = elastica(segs, varied({
      lean: Math.min(1.35, theta / reachOf), settle: Lc,
      // `sag` es lo que caería un tallo horizontal; un pecíolo de 20–40° carga la mitad de
      // brazo o menos: con ×3 el arco de las viejas queda como el de antes de la curva elástica
      sag: droop * (0.15 + 0.85 * age) * 3, load, taper: 0.4, lift, liftFrom: 0.5,
    }, r, vary));
    const ys = o.youngSize ?? 0.42;
    const L = size * (ys + (1 - ys) * age) * range(r, 0.85, 1.1) * (unfurling ? 0.55 : 1);
    // la lámina cuelga del extremo del pecíolo hacia el suelo, en el plano del pecíolo
    const drop = unfurling ? gauss(r, 0.1) : hang * (0.5 + 0.5 * age) * range(r, 0.7, 1.2);
    // lo que se aleja en horizontal (pecíolo y lámina): si eso pasa de la pared, el azimut se
    // gira hacia el costado
    let reach = L;
    for (let q = 0; q < segs; q++) reach += Math.max(0, Math.sin(curve[q])) * (P / segs);
    psi = fitAzimuth(psi, reach, b.z(from), 4);
    // la lámina en 3D: la punta en el plano del pecíolo, `drop` más abajo; el haz al cielo, girado
    // sobre el nervio hacia la luz y quien mira (más las nuevas, que todavía se orientan). Si así
    // entra en un sólido (cuelga hacia quien mira sobre el macetero), se levanta (`f`)
    const fc = face * (0.7 + 0.5 * (1 - age)), tw = gauss(r, 0.18);
    const ang = (phiEnd: number, f: number) => Math.max(0.1, Math.min(Math.PI * 0.97, (phiEnd + drop) * (1 - 0.85 * f)));
    // la pose de la lámina, girada sobre su nervio para no quedar de canto a quien mira (una
    // mata de hojas de canto se lee como recortes de papel)
    const zWall = (A?.back ?? 0) + 2;
    const blade = (pl: StemPlane, phi: number, dt = 0, z = Infinity, Ls = L): [Vec3, Vec3] => {
      // la punta no pasa detrás de la pared: ahora que las láminas también apuntan hacia ella
      const [t, n] = keepFront(...limitTip(...bladePose(pl, phi, toward, fc, 1.1, tw + dt), flat ? 0.45 : TIP_Z), z, Ls, zWall);
      return [t, faceViewer(t, n, viewer)];
    };
    const hw = L * aspect * 0.5;
    // lo que un pecíolo grueso deja libre al pasar junto a un sólido
    const pc = Math.max(1.5, petioleRadius(o, L) + 0.5);
    // cuánto vale el azimut `ps`: los tramos del pecíolo que caben antes de topar con algo y, si
    // caben todos, que la lámina tenga una pose libre
    const score = (ps: number) => {
      const p = stemPlane(ux, uy, ps);
      let x = b.x(from), y = b.y(from), z = b.z(from), q = 1;
      for (; q <= segs; q++) {
        const d = planeDir(p, curve[q - 1]);
        const nx = x + d[0] * (P / segs), ny = y + d[1] * (P / segs), nz = Math.max(4, z + d[2] * (P / segs));
        if (segmentHitsAny3(x, y, z, nx, ny, nz, ctx.solids, pc)) break;
        x = nx; y = ny; z = nz;
      }
      const made = q - 1;
      if (made < 1) return 0;
      const free = clearPose(x, y, z, L, hw, ctx.solids, (f) => blade(p, ang(curve[made - 1], f), 0, z), behind)[2];
      return made + (free ? segs : 0);
    };
    // un pecíolo que topa con el borde del macetero, o que deja la lámina sobre el borde (donde
    // no hay pose que no entre en él), se va a otro azimut cercano que pase
    if (!flat) {
      let best = psi, most = score(psi);
      for (let q = 1; q <= 6 && most < 2 * segs; q++) {
        for (const sg of [1, -1]) {
          const ps = fitAzimuth(psi + sg * q * 0.35, reach, b.z(from), 4), m = score(ps);
          if (m > most) { most = m; best = ps; }
        }
      }
      psi = best;
    }
    const pl = stemPlane(ux, uy, psi);
    let node = from, x = b.x(from), y = b.y(from), z = b.z(from);
    const birth0 = 0.1 + 0.7 * (1 - age) * range(r, 0.9, 1.05);
    // el pecíolo con el grosor de su lámina (no un hilo), la vaina ancha abajo y algo más fino
    // arriba; en un tallo (ficus, gomero) no hay vaina que abrace el pie
    const w0 = petioleRadius(o, L) * (0.85 + 0.15 * age);
    const sheath = o.along ? 0.25 : o.sheath ?? 0.7;
    let made = 0;
    for (let q = 1; q <= segs; q++) {
      const t = q / segs;
      const d = planeDir(pl, curve[q - 1]);
      const nx = x + d[0] * (P / segs), ny = y + d[1] * (P / segs), nz = Math.max(4, z + d[2] * (P / segs));
      if (segmentHitsAny3(x, y, z, nx, ny, nz, ctx.solids, pc)) break;
      const sh = Math.max(0, 1 - t / 0.3);
      node = b.node(nx, ny, node, Math.min(1, birth0 + 0.12 * t), w0 * (1 - 0.18 * t) * (1 + sheath * sh * sh), 1, nz);
      x = nx; y = ny; z = nz; made++;
    }
    if (!made) continue;
    const phiEnd = curve[made - 1];
    // en 2D: la lámina se abre girando hacia el suelo desde el extremo del pecíolo
    const tipDir = Math.atan2(y - b.y(b.parentOf(node)), x - b.x(b.parentOf(node)));
    const towardDown = Math.sign(-uy * Math.cos(tipDir) + ux * Math.sin(tipDir)) || side;
    const maturity = unfurling ? 0 : Math.max(0, Math.min(1, (o.maturity ?? 0.8) * (0.2 + 1.0 * age) + gauss(r, 0.08)));
    const arch = unfurling ? 0 : towardDown * (o.arch ?? 0.3) * (0.4 + 0.6 * age) * range(r, 0.8, 1.2);
    // el ancho y el tono, en el mismo orden de siempre (la semilla da la misma planta)
    const wid = unfurling ? 0.2 : range(r, 0.9, 1.1), tone = Math.floor(r() * 4);
    const birthL = Math.min(1, birth0 + 0.15);
    if (flat) { b.leaf(node, towardDown * drop, L, wid, tone, birthL, age, maturity, arch); continue; }
    // la pose libre de sólidos que no atraviesa las láminas ya puestas: si la pedida cruza alguna,
    // se prueba girada sobre el nervio o más o menos caída
    const poseOf = (Ls: number): [Vec3, Vec3, boolean] => {
      const hs = Ls * aspect * 0.5;
      let [tip, nrm, free] = clearPose(x, y, z, Ls, hs, ctx.solids, (f) => blade(pl, ang(phiEnd, f), 0, z, Ls), behind);
      if (free && placed.length) {
        let most = bladeCrossings({ x, y, z, t: tip, n: nrm, L: Ls, hw: hs }, placed);
        for (let c = 0; c < TRIES.length && most > 0; c++) {
          const [dt, dd] = TRIES[c];
          const [t2, n2, ok] = clearPose(x, y, z, Ls, hs, ctx.solids, (f) => blade(pl, ang(phiEnd + dd, f), dt, z, Ls), behind);
          if (!ok) continue;
          const m = bladeCrossings({ x, y, z, t: t2, n: n2, L: Ls, hw: hs }, placed);
          if (m < most) { most = m; tip = t2; nrm = n2; }
        }
      }
      // una hoja acorralada contra el borde: de frente en la página, como en 2D
      if (!free) {
        const flatPl = stemPlane(ux, uy, side > 0 ? 0 : Math.PI);
        [tip, nrm, free] = clearPose(x, y, z, Ls, hs, ctx.solids, (f) => [planeDir(flatPl, ang(phiEnd, f)), [0, 0, 1]], behind);
      }
      return [tip, nrm, free];
    };
    // si ni así queda libre, más chica (una hoja nueva en un pecíolo corto, junto al borde del
    // macetero); y si tampoco, no sale: la física solo la gira alrededor de z y una peltada metida
    // en su macetero no salía (peperomia, semilla 105 del lab: 9,5 px)
    let Lf = L, [tip, nrm, free] = poseOf(L);
    for (const k of [0.75, 0.55]) {
      if (free) break;
      Lf = L * k;
      [tip, nrm, free] = poseOf(Lf);
    }
    if (!free) continue;
    const leaf = b.leaf(node, towardDown * drop, Lf, wid, tone, birthL, age, maturity, arch);
    b.leafPose(leaf, tip, nrm);
    placed.push({ x, y, z, t: tip, n: nrm, L: Lf, hw: Lf * aspect * 0.5 });
  }
  return shoots;
}

/**
 * Cuánto puede apuntar una lámina hacia quien mira o hacia la pared (la z de su punta): 0,75, unos
 * 49°, que de frente se ve acortada a dos tercios. Con 0,45 (27°) todas las puntas quedaban casi en
 * el plano de la página y la mata se veía prensada, como en un herbario.
 */
const TIP_Z = 0.75;

/** El radio de un pecíolo para una lámina de largo `L`, en px. */
export function petioleRadius(o: Pick<RosetteOptions, "petiole" | "petioleWidth">, L: number): number {
  return Math.max((o.petioleWidth ?? 1.2) / 2, (L * (o.petiole ?? 1 / 32)) / 2);
}

/** Las otras poses que prueba una lámina que cruza a otra: giro sobre el nervio y caída, en radianes. */
const TRIES: readonly [number, number][] = [[0.35, 0], [-0.35, 0], [0, 0.25], [0, -0.25], [0.6, 0.2], [-0.6, 0.2], [0.6, -0.2], [-0.6, -0.2], [0, 0.5]];

type Preset = Partial<Omit<RosetteOptions, "leaf">> & { leaf?: LeafSpec | LeafName };

/**
 * Costilla de Adán: hojas cortadas y agujereadas, más cuanto más adulta; pecíolos que ceden a
 * la lámina y levantan la punta. Sin `settle`: con él la base salía más abierta y los pecíolos
 * quedaban como rayos rectos en V (se vio en la landing).
 */
export const monstera = (o: Preset = {}) =>
  rosette({ leaf: "monstera", petiole: 1 / 25, count: 12, shoots: 5, height: 200, size: 118, spread: 0.65, droop: 0.3, hang: 0.8, maturity: 0.9, petioleWidth: 2.4, unfurl: true, lift: 0.25, ...o });

/** Alocasia: pecíolos que salen abiertos y se enderezan (un codo abajo), láminas en flecha que cuelgan con la punta hacia abajo. */
export const alocasia = (o: Preset = {}) =>
  rosette({ leaf: "alocasia", petiole: 1 / 22, count: 6, shoots: 3, height: 190, size: 95, spread: 0.45, droop: 0.15, hang: 2.1, arch: 0.2, petioleWidth: 3, settle: 0.4, lift: 0.3, ...o });

/** Calathea: hojas dibujadas, de envés morado, que se abren desde el centro. */
export const calathea = (o: Preset = {}) =>
  rosette({ leaf: "calathea", petiole: 1 / 40, phyllotaxis: "distichous", count: 16, height: 125, size: 70, youngSize: 0.7, spread: 0.6, droop: 0.12, hang: 0.75, arch: 0.35, petioleWidth: 1.4, ...o });

/**
 * Banano: un pseudotallo y hojas enormes que se arquean y se rasgan. En 3D las láminas se giran
 * de lleno hacia quien mira (`face` 1) y se arquean menos: con el arco de 2D y el giro de omisión
 * colgaban junto al tallo como banderas, y las que quedaban horizontales se veían de canto.
 */
export const banana = (o: Preset = {}) =>
  rosette({ leaf: "banana", petiole: 1 / 36, count: 7, stem: 230, stemWidth: 14, greenStem: true, height: 60, size: 180, spread: 0.85, droop: 0.9, hang: 0.1, arch: 0.7, face: 1, petioleWidth: 3, ...o });

/** Pilea: monedas sobre pecíolos finos que salen en todas direcciones. */
export const pilea = (o: Preset = {}) =>
  rosette({ leaf: "pilea", petiole: 1 / 30, count: 14, height: 80, size: 32, spread: 1.3, droop: 0.25, hang: 1.2, petioleWidth: 0.8, stem: 18, stemWidth: 3, ...o });

/** Ficus lira: un tallo con hojas grandes y onduladas a lo largo. */
export const fiddleLeaf = (o: Preset = {}) =>
  rosette({ leaf: "fiddle", petiole: 1 / 30, count: 10, along: true, stem: 170, stemWidth: 4, height: 12, size: 62, spread: 1.25, droop: 0.2, hang: 0.55, petioleWidth: 1.6, ...o });

// — t2: plantas de hoja de color —
// Las proporciones vistas de perfil salen de `referencias/hojas-y-nervaduras.md` (NCSU, RHS,
// patentes): una fitonia es una mata baja y tupida, una maranta abre sus hojas casi
// horizontales, un anthurium y una alocasia cuelgan las láminas de pecíolos erguidos.

/** Fitonia: mata baja y tupida de hojas chicas, de venas blancas (o rojas, con `leaf: "fittoniaRed"`). */
export const fittonia = (o: Preset = {}) =>
  rosette({ leaf: "fittonia", petiole: 1 / 30, count: 22, shoots: 7, height: 42, size: 34, youngSize: 0.6, spread: 1.15, droop: 0.45, hang: 0.9, arch: 0.15, petioleWidth: 0.9, ...o });

/** Maranta: hojas que se abren casi horizontales, con la llama clara y las venas rojas. */
export const maranta = (o: Preset = {}) =>
  rosette({ leaf: "maranta", petiole: 1 / 40, phyllotaxis: "distichous", count: 11, shoots: 5, height: 70, size: 58, youngSize: 0.65, spread: 1.0, droop: 0.5, hang: 1.05, arch: 0.15, petioleWidth: 1.1, ...o });

/** Anthurium clarinervium: pocas hojas de terciopelo que cuelgan casi verticales de pecíolos erguidos. */
export const anthurium = (o: Preset = {}) =>
  rosette({ leaf: "anthurium", petiole: 1 / 28, count: 5, shoots: 2, height: 135, size: 80, youngSize: 0.5, spread: 0.5, droop: 0.15, hang: 2.0, arch: 0.08, petioleWidth: 2, settle: 0.5, ...o });

/** Caladio: flechas rosadas de borde verde sobre pecíolos largos. */
export const caladium = (o: Preset = {}) =>
  rosette({ leaf: "caladium", petiole: 1 / 34, count: 8, shoots: 4, height: 135, size: 66, youngSize: 0.6, spread: 0.6, droop: 0.2, hang: 1.7, arch: 0.15, petioleWidth: 1.6, settle: 0.5, ...o });

/** Begonia rex: hojas grandes y oblicuas, bajas, que se abren hacia los lados. */
export const begonia = (o: Preset = {}) =>
  rosette({ leaf: "begoniaRex", petiole: 1 / 22, count: 7, shoots: 3, height: 70, size: 78, youngSize: 0.5, spread: 0.9, droop: 0.35, hang: 1.2, arch: 0.1, petioleWidth: 2, ...o });

/** Philodendron 'Birkin': un tallo corto con las hojas rayadas apiñadas a lo largo. */
export const birkin = (o: Preset = {}) =>
  rosette({ leaf: "birkin", petiole: 1 / 26, count: 9, along: true, stem: 60, stemWidth: 4, greenStem: true, height: 26, size: 60, spread: 0.9, droop: 0.2, hang: 0.6, petioleWidth: 1.6, ...o });

/** Peperomia sandía: hojas peltadas plateadas sobre pecíolos que se abren en cúpula. */
export const peperomia = (o: Preset = {}) =>
  rosette({ leaf: "peperomia", petiole: 1 / 30, count: 11, shoots: 5, height: 80, size: 44, youngSize: 0.6, spread: 0.85, droop: 0.3, hang: 1.0, arch: 0.05, petioleWidth: 1.3, ...o });

/** Coleus: un tallo con hojas opuestas a lo largo, chartreuse y magenta. */
export const coleus = (o: Preset = {}) =>
  rosette({ leaf: "coleus", petiole: 1 / 28, phyllotaxis: "decussate", count: 12, along: true, stem: 110, stemWidth: 3.5, greenStem: true, height: 14, size: 46, spread: 1.3, droop: 0.25, hang: 0.5, petioleWidth: 1.2, ...o });

/** Syngonium: flechas verdes con crema en las venas, en una mata. */
export const syngonium = (o: Preset = {}) =>
  rosette({ leaf: "syngonium", petiole: 1 / 32, count: 10, shoots: 5, height: 105, size: 56, youngSize: 0.55, spread: 0.75, droop: 0.25, hang: 1.1, arch: 0.15, petioleWidth: 1.3, ...o });

/** Tradescantia zebrina: tallos que se arquean sobre el borde del macetero, con hojas rayadas de plata. */
export const tradescantia = (o: Preset = {}) =>
  rosette({ leaf: "tradescantia", petiole: 1 / 14, count: 16, shoots: 6, height: 62, size: 30, youngSize: 0.7, spread: 1.2, droop: 0.9, hang: 0.5, arch: 0.1, petioleWidth: 1.1, greenStem: true, ...o });
