/* Plantas de interior que no son una roseta de pecíolos: Sansevieria, cinta, palmeras,
 * Zamioculcas, orquídea; y las que son una roseta con algo más: Strelitzia (la flor en
 * pico), gomero (la estípula roja), espatifilo (las espatas). El helecho de Boston es un
 * `fern()` con sus opciones (conifer.ts).
 *
 * Las formas vistas de perfil, las cuentas y los colores salen de
 * `referencias/especies-y-maceteros.md`; las curvas de los tallos, de elastica.ts. Lo que no
 * es hoja (una espata, el pico de la Strelitzia, una estípula, las raíces de la orquídea) se
 * arma con nodos de tallo de otro tono y de grosor variable: se dibuja con las ramas, en
 * lote, y no cuesta nada aparte.
 */

import { segmentHitsAny, segmentHitsAny3 } from "../core/geom";
import { type Vec3, norm } from "../core/quat";
import { gauss, range } from "../core/rng";
import { type LeafName, type LeafSpec, resolveLeaf } from "../leaves/spec";
import { type BendParams, DEFAULT_BEND } from "../physics/bend";
import { DEFAULT_LEAF, type LeafParams } from "../physics/leaves";
import { leafTone, mix } from "../render/palette";
import { SkeletonBuilder } from "../skeleton";
import { type StemPlane, bladePose, clearPose, clearTurn, elastica, fitAzimuth, keepFront, pinnaPose, planeDir, stemPlane, tiltedPlane, varied } from "./elastica";
import { DIVERGENCE } from "./phyllotaxis";
import { type FernOptions, fern } from "./conifer";
import { type RosetteOptions, growRosette, rosetteDepth } from "./rosette";
import { orchidFlower, spatheFlower } from "../flowers/catalog";
import type { FlowerSpec } from "../flowers/spec";
import { unitReach } from "../flowers/inflorescence";

/** Cuánto ocupa una espata de tamaño 1. */
const SPATHE_REACH = unitReach(spatheFlower("#ffffff", "#ffffff"));

/** Cuánto ocupa una flor de orquídea de tamaño 1 (no depende del color). */
const ORCHID_REACH = unitReach(orchidFlower("#ffffff", "#ffffff"));
import { type ColorOverride, type GrowContext, type Grown, type Palette, type Pin, type Species, edgePoint } from "./types";

/** Lo que aceptan todas las especies de este archivo. */
interface Common {
  /** El genoma de las hojas, si se quiere otro. */
  leaf?: LeafSpec | LeafName;
  colors?: ColorOverride;
  bend?: Partial<BendParams>;
  /** Cómo se mueven las hojas. */
  leafMotion?: Partial<LeafParams>;
}

/* ─── piezas comunes ─────────────────────────────────────────────────────────── */

/** Un brote: su nodo, cuánto se corre a lo ancho (`off`) y a lo hondo (`dz`) del centro de la mata. */
interface Crown { node: number; off: number; dz: number }

/**
 * Los brotes de una mata, repartidos en `width` px de la tierra alrededor del punto de
 * nacimiento (como en rosette.ts: una planta en maceta no sale de un punto), y a lo hondo: la
 * boca del macetero es un círculo, así que los del centro pueden quedar adelante o atrás.
 */
function crowns(ctx: GrowContext, b: SkeletonBuilder, pins: Pin[], n: number, width: number, radius: number): Crown[] {
  const r = ctx.rng, A = ctx.anchor;
  const edgeLen = A ? (ctx.side % 2 === 0 ? A.w : A.h) : 0;
  const w = n === 1 ? 0 : Math.min(width, edgeLen > 0 ? edgeLen * 0.7 : width);
  // en un disco del ancho de la mata (Vogel: el brote k a √(k/n) del centro y 137,5° del
  // anterior), sin pasar de la pared: contra ella, la mata se aplasta en z
  const zr = Math.max(0, Math.min(w / 2, ctx.z - 4));
  const a0 = r() * Math.PI * 2;
  const out: Crown[] = [];
  for (let k = 0; k < n; k++) {
    const rho = n === 1 ? 0 : (w / 2) * Math.sqrt((k + 0.5) / n) * range(r, 0.85, 1.1), a = a0 + k * DIVERGENCE.golden;
    const off = rho * Math.cos(a);
    const t = edgeLen > 0 ? Math.max(0, Math.min(1, ctx.at + off / edgeLen)) : ctx.at;
    const [x, y] = A ? edgePoint(A, ctx.side, t, 0) : [ctx.x - ctx.uy * off, ctx.y + ctx.ux * off];
    const dz = Math.max(-zr, Math.min(zr, rho * Math.sin(a)));
    const node = b.node(x, y, -1, 0, radius, 0, ctx.z + dz);
    pins.push({ node, side: ctx.side, t, off: 0 });
    out.push({ node, off, dz });
  }
  return out;
}

/** La dirección 3D del tramo que llega a un nodo (unitaria); `up` si es una raíz. */
function dir3(b: SkeletonBuilder, i: number, up: Vec3): Vec3 {
  const p = b.parentOf(i);
  if (p < 0) return up;
  const d: Vec3 = [b.x(i) - b.x(p), b.y(i) - b.y(p), b.z(i) - b.z(p)];
  return Math.hypot(d[0], d[1], d[2]) < 1e-6 ? up : norm(d);
}

/**
 * El azimut de un órgano que sale de un brote de la mata: lo suyo (`psi`, abierto `own`) más lo
 * que el brote se corre del centro, a lo ancho y a lo hondo. Devuelve [azimut, apertura].
 */
function aim(own: number, psi: number, c: { off: number; dz: number }, half: number, spread: number): [number, number] {
  const hx = own * Math.cos(psi) + (half > 0 ? (c.off / half) * spread : 0);
  const hz = own * Math.sin(psi) + (half > 0 ? (c.dz / half) * spread : 0);
  return [Math.atan2(hz, hx), Math.hypot(hx, hz)];
}

/** Dirección del tramo que llega a un nodo. */
function dirOf(b: SkeletonBuilder, i: number, fallback: number): number {
  const p = b.parentOf(i);
  return p < 0 ? fallback : Math.atan2(b.y(i) - b.y(p), b.x(i) - b.x(p));
}

/** Un ángulo llevado a (−π, π]. */
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Hacia qué lado gira una dirección para ir hacia el suelo (+1 en el sentido del reloj). */
function towardDown(ctx: GrowContext, ang: number, fallback: number): number {
  return Math.sign(-ctx.uy * Math.cos(ang) + ctx.ux * Math.sin(ang)) || fallback;
}

interface StemSpec {
  /** La forma: el ángulo de cada tramo respecto de `up` (elastica.ts), hacia el lado `sgn`. */
  phi: ArrayLike<number>;
  sgn: number;
  len: number;
  /** El radio a lo largo, de 0 a 1. */
  radius: (u: number) => number;
  /** El tono de cada tramo, de 0 a 1. */
  tone: number | ((u: number, k: number) => number);
  birth: [number, number];
  /** Se apoya en lo que topa y pasa por encima (clearTurn), en vez de cortarse. */
  drape?: boolean;
  /** La vertical de este tallo, si no es la de la planta (una vara que sale de otra). */
  up?: number;
  /**
   * En 3D: el plano vertical (o inclinado) en que se arma la curva, con `phi` medido desde su
   * `U` hacia su `H` (`sgn` y `up` no cuentan). Sin plano, el tallo queda en el plano de la página
   * a la profundidad de donde nace.
   */
  plane?: StemPlane;
  /**
   * En 3D, cuánto más lejos se queda de los sólidos (salvo del que lo sostiene): un raquis con
   * folíolos no pasa pegado bajo una tarjeta, donde ningún folíolo tendría lugar.
   */
  clear?: number;
}

/** Un tallo desde `from`; devuelve sus nodos (se corta si topa con un div y no se apoya). */
function stalk(b: SkeletonBuilder, ctx: GrowContext, from: number, s: StemSpec): number[] {
  const out: number[] = [];
  const n = s.phi.length, L = s.len / n;
  const up = s.up ?? Math.atan2(ctx.uy, ctx.ux);
  let x = b.x(from), y = b.y(from), node = from, bias = 0;
  const z0 = b.z(from);
  if (s.plane) {
    let z = z0;
    // lo que lo sostiene (la tierra de su macetero, la tarjeta en que nace) no cuenta para `clear`
    const far = s.clear ? ctx.solids.filter((q) => !(x > q.x - 2 && x < q.x + q.w + 2 && y > q.y - 2 && y < q.y + q.h + 2)) : null;
    for (let k = 0; k < n; k++) {
      const u = (k + 1) / n;
      // nada detrás de la pared: lo que se iría atrás se queda a 4 px de ella
      const to = (phi: number): Vec3 => { const d = planeDir(s.plane!, phi); return [x + d[0] * L, y + d[1] * L, Math.max(4, z + d[2] * L)]; };
      let [nx, ny, nz] = to(s.phi[k] - bias);
      // apoyado (`drape`): lo que topa se levanta en su plano hasta pasar por encima (el borde del
      // macetero) y después vuelve a caer de a poco, como `clearTurn` en 2D
      if (s.drape) {
        for (let q = 0; q < 12 && segmentHitsAny3(x, y, z, nx, ny, nz, ctx.solids, 1.5); q++) { bias += 0.15; [nx, ny, nz] = to(s.phi[k] - bias); }
        bias *= 0.8;
      }
      if (segmentHitsAny3(x, y, z, nx, ny, nz, ctx.solids, 1.5)) break;
      if (far && segmentHitsAny3(x, y, z, nx, ny, nz, far, s.clear!)) break;
      const tone = typeof s.tone === "number" ? s.tone : s.tone(u, k);
      node = b.node(nx, ny, node, s.birth[0] + (s.birth[1] - s.birth[0]) * u, s.radius(u), tone, nz);
      out.push(node);
      x = nx; y = ny; z = nz;
    }
    return out;
  }
  for (let k = 0; k < n; k++) {
    const u = (k + 1) / n;
    let ang = up + s.sgn * (s.phi[k] - bias);
    if (s.drape) {
      const d = clearTurn(x, y, ang, L, s.sgn, ctx.solids);
      if (!Number.isFinite(d)) break;
      bias += d; ang -= s.sgn * d;
      // lo que se apoyó vuelve a caer de a poco: así cuelga por el costado
      bias *= 0.8;
    }
    const nx = x + Math.cos(ang) * L, ny = y + Math.sin(ang) * L;
    if (!s.drape && segmentHitsAny(x, y, nx, ny, ctx.solids, 1.5)) break;
    const tone = typeof s.tone === "number" ? s.tone : s.tone(u, k);
    node = b.node(nx, ny, node, s.birth[0] + (s.birth[1] - s.birth[0]) * u, s.radius(u), tone, z0);
    out.push(node);
    x = nx; y = ny;
  }
  return out;
}

/** El aspecto de siempre, con los tallos que pida la especie. */
function looks(o: Common, spec: LeafSpec, stems: (p: Palette) => string[], flowers?: (p: Palette) => string[], pollen?: (p: Palette) => string) {
  return (p: Palette) => ({
    stems: o.colors?.stems ?? stems(p),
    leaves: o.colors?.leaves ?? p.leaves,
    flowers: o.colors?.flowers ?? (flowers ? flowers(p) : p.flowers),
    pollen: o.colors?.pollen ?? (pollen ? pollen(p) : p.pollen),
    leaf: spec,
  });
}

/** A qué profundidad nace sin macetero: una fracción de su alto, con tope (como `rosetteDepth`). */
const depthOf = (h: number) => Math.round(Math.min(120, h));

/**
 * La pose de una hoja que no entra en un sólido (`clearPose`): `pose(f)` la levanta una fracción
 * `f`; si ninguna queda libre, la más levantada (la física termina de acomodarla girándola).
 */
function freePose(b: SkeletonBuilder, ctx: GrowContext, node: number, L: number, aspect: number, pose: (f: number) => [Vec3, Vec3]): [Vec3, Vec3] {
  // y la punta no pasa detrás de la pared (las láminas también apuntan hacia ella)
  const z = b.z(node), zWall = (ctx.anchor?.back ?? 0) + 2;
  const [t, n] = clearPose(b.x(node), b.y(node), z, L, L * aspect * 0.5, ctx.solids, (f) => keepFront(...pose(f), z, L, zWall));
  return [t, n];
}

/**
 * Hacia dónde se giran las láminas: arriba, a la luz del cuarto, y algo hacia adelante, donde está
 * la ventana (como en rosette.ts). Antes, sobre todo hacia adelante: la planta quedaba de frente.
 */
const towardLight = (ctx: GrowContext): Vec3 => [ctx.ux, ctx.uy, 0.6];

/* ─── Sansevieria ───────────────────────────────────────────────────────────── */

export interface SansevieriaOptions extends Common {
  /** Rosetas de la mata (el rizoma hace varias). Por omisión, 4. */
  rosettes?: number;
  /** Hojas por roseta. Por omisión, 5. */
  leaves?: number;
  /** Largo de las hojas más altas, en px. Por omisión, 170. */
  height?: number;
  /** 'Laurentii' tiene el margen amarillo. */
  variety?: "trifasciata" | "laurentii";
}

/**
 * Lengua de suegra: espadas rígidas que salen casi verticales de rosetas basales, más
 * abiertas afuera (10–25°) que al centro (0–12°); las nuevas, al centro y más altas. Casi
 * no se mueven con el viento.
 */
export function sansevieria(o: SansevieriaOptions = {}): Species {
  const H = o.height ?? 170;
  const base = resolveLeaf(o.leaf, "sansevieria");
  const spec: LeafSpec = o.variety === "laurentii" ? { ...base, edge: 0.05, color: { ...base.color, margin: "yellow" } } : base;
  return {
    kind: "sansevieria",
    reach: H * 1.1 + 40,
    depth: depthOf(H * 0.25),
    bend: { ...DEFAULT_BEND, bend: 0.06, sway: 2.4, swayTrunk: 1, damping: 0.4, stiffness: 2.2, ...o.bend },
    leaf: { ...DEFAULT_LEAF, flutter: 0.035, frequency: 3.5, ...o.leafMotion },
    look: looks(o, spec, (p) => [p.stem]),
    grow(ctx: GrowContext): Grown {
      const r = ctx.rng, b = new SkeletonBuilder(ctx.z), pins: Pin[] = [];
      const up = Math.atan2(ctx.uy, ctx.ux);
      const R = Math.max(1, Math.round(o.rosettes ?? 4));
      const cs = crowns(ctx, b, pins, R, H * 0.45, 2);
      const per = Math.max(1, Math.round(o.leaves ?? 5));
      cs.forEach((c, ci) => {
        // un muñón corto: la roseta asoma de la tierra y las hojas salen de ahí
        const [s0] = stalk(b, ctx, c.node, { phi: [gauss(r, 0.05)], sgn: 1, len: 4, radius: () => 2.2, tone: 0, birth: [0, 0.05] });
        if (s0 === undefined) return;
        // las rosetas de afuera se abren hacia su lado
        const lean = R > 1 ? (ci / (R - 1) - 0.5) * 0.3 : 0;
        // en 3D, las hojas de cada roseta dan la vuelta en espiral; las de afuera, más abiertas
        const psi0 = r() * Math.PI * 2, half = H * 0.45 / 2;
        for (let k = 0; k < per; k++) {
          const age = per === 1 ? 0.5 : 1 - k / (per - 1); // 1 la más vieja, afuera
          const side = k % 2 === 0 ? 1 : -1;
          const own = (0.04 + 0.34 * age) * range(r, 0.7, 1.2);
          const a = lean + side * own + gauss(r, 0.04);
          const L = H * range(r, 0.7, 1.0) * (0.78 + 0.22 * (1 - age)) * (R > 1 ? 1 - 0.18 * Math.abs(lean) / 0.15 : 1);
          const leaf = b.leaf(s0, wrap(up + a - dirOf(b, s0, up)), L, range(r, 0.85, 1.15), Math.floor(r() * 4), 0.1 + 0.6 * (1 - age), age, 1, side * gauss(r, 0.05));
          let [psi, th] = aim(own, psi0 + k * DIVERGENCE.golden + gauss(r, 0.2), c, half, 0.15);
          psi = fitAzimuth(psi, Math.sin(th) * L, b.z(s0), 4);
          // espadas rígidas: casi no se giran hacia la luz, sí sobre su eje
          const pl = stemPlane(ctx.ux, ctx.uy, psi), tw = gauss(r, 0.3);
          const [t, nrm] = freePose(b, ctx, s0, L, spec.aspect, (f) => bladePose(pl, th * (1 - 0.8 * f), towardLight(ctx), 0.2, 0.5, tw));
          b.leafPose(leaf, t, nrm);
        }
      });
      return { skeleton: b.build({ radius: "given" }), pins };
    },
  };
}

/* ─── Cinta ──────────────────────────────────────────────────────────────────── */

export interface SpiderPlantOptions extends Common {
  /** Hojas de la mata. Por omisión, 26. */
  count?: number;
  /** Largo de las hojas más largas, en px. Por omisión, 120. */
  size?: number;
  /** Estolones: varas que se arquean y bajan con plantitas. Por omisión, 3. */
  runners?: number;
  /** Largo de un estolón, en px. Por omisión, 150. */
  runnerLength?: number;
  /** 'Vittatum' (franja crema al centro, varas claras) o 'Variegatum' (márgenes crema, varas verdes). */
  variety?: "vittatum" | "variegatum";
}

/**
 * Cinta (Chlorophytum comosum): una mata de hojas lineales que se arquean como un pasto
 * ancho, las de afuera hasta el borde del macetero; y estolones que suben un poco, se
 * arquean y caen, con plantitas en la punta y en algún nudo, de las que cuelgan raicillas.
 */
export function spiderPlant(o: SpiderPlantOptions = {}): Species {
  const S = o.size ?? 120;
  const RL = o.runnerLength ?? 150;
  const base = resolveLeaf(o.leaf, "chlorophytum");
  const vari = o.variety === "variegatum";
  const spec: LeafSpec = vari ? { ...base, edge: 0.012, color: { blade: "dark", margin: "cream" } } : base;
  return {
    kind: "spiderPlant",
    reach: Math.max(S * 1.2, RL * 0.9) + 40,
    depth: depthOf(S * 0.45),
    bend: { ...DEFAULT_BEND, bend: 0.5, sway: 3.6, swayTrunk: 2, damping: 0.25, stiffness: 1.2, ...o.bend },
    leaf: { ...DEFAULT_LEAF, flutter: 0.18, frequency: 5, ...o.leafMotion },
    // 0 la corona, 1 el estolón (claro en 'Vittatum'), 2 las raicillas
    look: looks(o, spec, (p) => [p.stem, vari ? p.stem : mix(p.cream, p.stem, 0.35), mix(p.cream, p.bark, 0.25)]),
    grow(ctx: GrowContext): Grown {
      const r = ctx.rng, b = new SkeletonBuilder(ctx.z), pins: Pin[] = [];
      const up = Math.atan2(ctx.uy, ctx.ux);
      const n = Math.max(1, Math.round(o.count ?? 26));
      const cs = crowns(ctx, b, pins, n > 18 ? 2 : 1, S * 0.3, 1.6);
      const tops = cs.map((c) => stalk(b, ctx, c.node, { phi: [0], sgn: 1, len: 3, radius: () => 1.8, tone: 0, birth: [0, 0.05] })[0]).filter((x) => x !== undefined);
      if (!tops.length) return { skeleton: b.build({ radius: "given" }), pins };
      // las hojas: un abanico de ±75°, las viejas afuera, más largas y más arqueadas; en 3D una
      // fuente que da la vuelta a la mata (en espiral), no un abanico en la página
      const psi0 = r() * Math.PI * 2;
      for (let k = 0; k < n; k++) {
        const age = n === 1 ? 0.5 : 1 - k / (n - 1);
        const side = k % 2 === 0 ? 1 : -1;
        const top = tops[k % tops.length];
        const own = (0.12 + 1.05 * age) * range(r, 0.75, 1.15);
        const a = side * own + gauss(r, 0.05);
        const L = S * range(r, 0.75, 1.05) * (0.55 + 0.45 * age);
        const ang = up + a;
        // la hoja se arquea hacia el suelo: más cuanto más larga y más abierta (elastica de pasto)
        const curl = towardDown(ctx, ang, side) * (0.35 + 1.75 * age) * Math.min(1.3, L / S) * range(r, 0.8, 1.2);
        const leaf = b.leaf(top, wrap(ang - dirOf(b, top, up)), L, range(r, 0.85, 1.2), Math.floor(r() * 4), 0.1 + 0.7 * (1 - age), age, 1, curl);
        const psi = fitAzimuth(psi0 + k * DIVERGENCE.golden + gauss(r, 0.15), Math.sin(Math.min(own, Math.PI / 2)) * L, b.z(top), 4);
        const pl = stemPlane(ctx.ux, ctx.uy, psi), tw = gauss(r, 0.2);
        const [t, nrm] = freePose(b, ctx, top, L, spec.aspect, (f) => bladePose(pl, own * (1 - 0.7 * f), towardLight(ctx), 0.3, 0.6, tw));
        b.leafPose(leaf, t, nrm);
      }
      // los estolones: suben, se arquean con el peso de la plantita y caen; se apoyan en
      // el borde del macetero en vez de cortarse
      const R = Math.max(0, Math.round(o.runners ?? 3));
      // en 3D, cada estolón en su azimut, a todos lados (si iría contra la pared, al costado)
      const psiR = r() * Math.PI * 2;
      for (let k = 0; k < R; k++) {
        const sgn = k % 2 === 0 ? 1 : -1;
        const len = RL * range(r, 0.7, 1.15);
        const segs = Math.max(8, Math.round(len / 8));
        const birth0 = 0.35 + 0.3 * (k / Math.max(1, R));
        const phi = elastica(segs, varied({ lean: 0.75, settle: Infinity, sag: 3.2, load: 1.1, taper: 0.3, lift: -0.15 }, r, 0.2));
        const from = tops[k % tops.length];
        // en un macetero (que tiene fondo) a todos lados; sobre un div, que no lo tiene, a los costados
        const plane = ctx.pot ? stemPlane(ctx.ux, ctx.uy, fitAzimuth(psiR + k * DIVERGENCE.golden + gauss(r, 0.2), len * 0.6, b.z(from), 4)) : undefined;
        const nodes = stalk(b, ctx, from, {
          phi, sgn, len, radius: (u) => 0.9 - 0.3 * u, tone: 1, birth: [birth0, Math.min(1, birth0 + 0.4)], drape: true, plane,
        });
        if (nodes.length < 4) continue;
        plantlet(nodes[nodes.length - 1], 1, Math.min(1, birth0 + 0.45));
        // a veces otra, más chica, en un nudo del medio
        if (nodes.length > 10 && r() < 0.5) plantlet(nodes[Math.floor(nodes.length * range(r, 0.5, 0.7))], 0.6, Math.min(1, birth0 + 0.35));
      }
      // una plantita: una roseta de hojitas que miran hacia arriba y dos o tres raicillas
      function plantlet(at: number, scale: number, birth: number) {
        const m = Math.round(range(r, 6, 10) * Math.sqrt(scale));
        const p0 = r() * Math.PI * 2;
        for (let q = 0; q < m; q++) {
          const age = 1 - q / Math.max(1, m - 1);
          const sd = q % 2 === 0 ? 1 : -1;
          const own = (0.15 + 1.05 * age) * range(r, 0.8, 1.2);
          const ang = up + sd * own;
          const L = S * 0.26 * scale * range(r, 0.6, 1.1) * (0.6 + 0.4 * age);
          const curl = towardDown(ctx, ang, sd) * (0.2 + 0.6 * age);
          const leaf = b.leaf(at, wrap(ang - dirOf(b, at, up)), L, range(r, 0.9, 1.3), Math.floor(r() * 4), Math.min(1, birth + 0.05 * q), age * 0.6, 1, curl);
          // una rosetita en 3D: las hojitas dan la vuelta y miran hacia arriba
          const psi = fitAzimuth(p0 + q * DIVERGENCE.golden, Math.sin(Math.min(own, Math.PI / 2)) * L, b.z(at), 4);
          const pl = stemPlane(ctx.ux, ctx.uy, psi);
          const [t, nrm] = freePose(b, ctx, at, L, spec.aspect, (f) => bladePose(pl, own * (1 - 0.7 * f), towardLight(ctx), 0.3, 0.6));
          b.leafPose(leaf, t, nrm);
        }
        const roots = 1 + Math.floor(r() * 3 * scale);
        for (let q = 0; q < roots; q++) {
          stalk(b, ctx, at, { phi: [range(r, 0.2, 0.6), range(r, 0.3, 0.8)].map((v) => Math.PI - v), sgn: q % 2 ? 1 : -1, len: range(r, 5, 10) * scale, radius: () => 0.45, tone: 2, birth: [birth, Math.min(1, birth + 0.1)] });
        }
      }
      return { skeleton: b.build({ radius: "given" }), pins };
    },
  };
}

/* ─── Palmeras ───────────────────────────────────────────────────────────────── */

export interface PalmOptions extends Common {
  /** Areca: varios tallos anillados y frondas en V que se arquean afuera y abajo. Kentia: tallo corto, frondas largas casi horizontales y folíolos que cuelgan. */
  kind?: "areca" | "kentia";
  /** Tallos de la mata. Por omisión, 4 (areca) o 3 (kentia, que en maceta viene de a varias). */
  stems?: number;
  /** Frondas por tallo. Por omisión, 3 (areca) o 4 (kentia). */
  fronds?: number;
  /** Alto típico de la planta, del suelo a la punta de la fronda más alta, en px. */
  height?: number;
  /** Folíolos por lado de cada fronda. Por omisión, 16: menos que en la planta real (20–40), porque cada folíolo largo se dibuja con detalle y la palmera era la especie más cara. */
  leaflets?: number;
}

/**
 * Palmera de interior. La fronda es un raquis (un tallo) con folíolos de a pares: los más
 * largos en el tercio medio, más cortos hacia la base y la punta. El raquis sale empinado y
 * se arquea por su peso; las frondas viejas, afuera, caen más; la más nueva sale como una
 * lanza, con los folíolos todavía plegados.
 */
export function palm(o: PalmOptions = {}): Species {
  const kentia = o.kind === "kentia";
  const H = o.height ?? (kentia ? 250 : 230);
  const spec = resolveLeaf(o.leaf, kentia ? "kentia" : "areca");
  const per = Math.max(4, Math.round(o.leaflets ?? 16));
  return {
    kind: kentia ? "kentia" : "areca",
    reach: H * 1.25 + 40,
    depth: depthOf(H * 0.35),
    bend: { ...DEFAULT_BEND, bend: kentia ? 0.22 : 0.3, sway: 3, swayTrunk: 1.6, damping: 0.3, stiffness: 1.4, ...o.bend },
    leaf: { ...DEFAULT_LEAF, flutter: kentia ? 0.14 : 0.22, frequency: 6, ...o.leafMotion },
    // 0 el tallo, 1 sus anillos, 2 el pecíolo y el raquis (amarillo en la areca, de ahí «lutescens»)
    look: looks(o, spec, (p) => {
      const cane = kentia ? mix(p.bark, p.stem, 0.45) : mix(p.stem, leafTone(p, "flame"), 0.3);
      // el raquis de la kentia, del verde de sus folíolos: con el verde vivo del tallo, en latte
      // las frondas se leían como alambres
      return [cane, mix(cane, p.bark, 0.5), kentia ? mix(p.stem, leafTone(p, "dark"), 0.5) : mix(leafTone(p, "flame"), p.stem, 0.45)];
    }),
    grow(ctx: GrowContext): Grown {
      const r = ctx.rng, b = new SkeletonBuilder(ctx.z), pins: Pin[] = [];
      const up = Math.atan2(ctx.uy, ctx.ux);
      const nStems = Math.max(1, Math.round(o.stems ?? (kentia ? 3 : 4)));
      const nFronds = Math.max(1, Math.round(o.fronds ?? (kentia ? 4 : 3)));
      const cs = crowns(ctx, b, pins, nStems, H * 0.3, 2.6);
      const half = H * 0.3 / 2;
      // las frondas de toda la mata dan la vuelta en espiral: así no se cruzan en un enrejado
      let turn = r() * Math.PI * 2;
      cs.forEach((c, ci) => {
        const pos = nStems > 1 ? ci / (nStems - 1) - 0.5 : 0;
        // el tallo se abre hacia afuera de la mata, a lo ancho y a lo hondo
        const [psiC] = aim(0.02, r() * Math.PI * 2, c, half, 1);
        // los tallos del centro, más altos; se abren un poco hacia su lado
        // en maceta, el tallo (o las vainas de los pecíolos) es un cuarto o un tercio del alto: sin
        // eso la palmera sale más ancha que alta, como un helecho
        const caneLen = H * (kentia ? 0.32 : 0.34) * range(r, 0.8, 1.15) * (1 - 0.35 * Math.abs(pos));
        const cn = Math.max(2, Math.round(caneLen / 6));
        const lean = Math.hypot(c.off, c.dz) / Math.max(1, half) * 0.25 + 0.05;
        const cane = stalk(b, ctx, c.node, {
          phi: elastica(cn, { lean, settle: 1, sag: 0.1 }), sgn: Math.sign(pos) || 1, len: caneLen,
          radius: (u) => 2.6 - 0.6 * u, tone: (_u, k) => (k % 3 === 2 ? 1 : 0), birth: [0, 0.2],
          plane: stemPlane(ctx.ux, ctx.uy, psiC),
        });
        const top = cane.length ? cane[cane.length - 1] : c.node;
        const topDir = dirOf(b, top, up);
        const U3 = dir3(b, top, [ctx.ux, ctx.uy, 0]);
        for (let j = 0; j < nFronds; j++) {
          const age = nFronds === 1 ? 0.6 : 1 - j / (nFronds - 1); // 1 la más vieja
          const spear = j === nFronds - 1 && nFronds > 2;
          // las frondas de los tallos de afuera se abren hacia su lado (si no, se cruzan con las
          // del vecino y dibujan un enrejado); las del tallo del centro, alternadas
          const side = Math.abs(pos) > 0.1 && !spear ? (r() < 0.8 ? Math.sign(pos) : -Math.sign(pos)) : (j + ci) % 2 === 0 ? 1 : -1;
          const Lr = (H - caneLen) * range(r, 0.75, 0.95) * (0.75 + 0.25 * age) * (spear ? 0.75 : 1);
          const bare = kentia ? 0.3 : 0.18; // el pecíolo, sin folíolos
          const n = Math.round(per / (1 - bare));
          // el pecíolo sube casi derecho y empinado (una palmera en maceta es más alta que
          // ancha); el raquis sale más abierto que él y se arquea por su peso: en la kentia sale
          // 20–55° sobre la horizontal y termina 10–30° bajo ella; en la areca, afuera y abajo
          const nb = Math.max(1, Math.round(n * bare));
          const pl = spear ? gauss(r, 0.05) : (kentia ? 0.12 : 0.08) + (kentia ? 0.5 : 0.42) * age + gauss(r, 0.05);
          const arc = elastica(n - nb, varied({
            lean: spear ? Math.abs(pl) : pl + (kentia ? 0.35 : 0.25) * (0.4 + 0.6 * age), settle: Infinity,
            sag: spear ? 0.1 : (kentia ? 1.2 : 1.4) * (0.3 + 0.7 * age), taper: 0.5, lift: kentia ? 0 : 0.12, liftFrom: 0.7,
          }, r, 0.25));
          const phi = new Float64Array(n);
          for (let k = 0; k < n; k++) phi[k] = k < nb ? pl + (arc[0] - pl) * (k / nb) ** 2 : arc[k - nb];
          const birth0 = 0.15 + 0.6 * (1 - age);
          // el azimut de la fronda: en espiral alrededor del tallo, sesgado hacia afuera de la
          // mata; si se iría contra la pared, se gira al costado
          turn += DIVERGENCE.golden + gauss(r, 0.2);
          const reachF = Lr * 0.8;
          let psiF = Math.atan2(Math.sin(turn) + 0.6 * Math.sin(psiC), Math.cos(turn) + 0.6 * Math.cos(psiC));
          psiF = fitAzimuth(psiF, reachF, b.z(top), 4);
          const pf = tiltedPlane(U3, psiF, ctx.ux, ctx.uy);
          const rach = stalk(b, ctx, top, {
            // el pecíolo y el raquis con el grosor de su fronda (no un hilo) y la vaina abajo
            phi, sgn: side, len: Lr, radius: (u) => Math.max(spear ? 2.2 : 1.6, Lr / 70) * (1 - 0.72 * u) * (1 + 0.6 * Math.max(0, 1 - u / 0.12) ** 2), tone: 2, birth: [birth0, Math.min(1, birth0 + 0.3)], up: topDir, plane: pf,
            clear: Lr * (kentia ? 0.3 : 0.25) * 0.6,
          });
          const Lmax = Lr * (kentia ? 0.3 : 0.25);
          rach.forEach((node, k) => {
            const u = (k + 1) / n;
            if (u <= bare) return;
            const f = (u - bare) / (1 - bare);
            // largos en el tercio medio, cortos en la base y en la punta
            const L = Lmax * (0.3 + 0.7 * Math.pow(Math.sin(Math.PI * Math.pow(f, 0.8)), 0.8)) * range(r, 0.85, 1.1) * (spear ? 0.6 : 1);
            const d = dirOf(b, node, up);
            const td = towardDown(ctx, d, side);
            const birth = Math.min(1, birth0 + 0.3 * u + 0.05);
            const tone = Math.floor(r() * 4);
            const d3 = dir3(b, node, pf.U);
            for (const s of [1, -1]) {
              let a: number, a3: number, rise: number;
              // la lanza: los folíolos todavía plegados contra el raquis
              if (spear) { a = s * 0.08; a3 = 0.08; rise = 0.6; }
              // kentia: los dos folíolos del par cuelgan hacia el suelo, uno más que el otro
              else if (kentia) { a = td * (s > 0 ? range(r, 0.5, 0.8) : range(r, 0.85, 1.1)); a3 = range(r, 0.9, 1.2); rise = -range(r, 0.7, 1.1); }
              // areca: en V, a 50–70° del raquis, y caen un poco en las frondas viejas
              else { a = s * range(r, 0.85, 1.15) + td * 0.35 * age; a3 = range(r, 0.85, 1.15); rise = range(r, 0.35, 0.6) - 0.5 * age; }
              const leaf = b.leaf(node, a, L, range(r, 0.85, 1.1), tone, birth, age * 0.9, 1, td * range(r, 0.15, 0.45));
              // si cuelga dentro de algo, se cierra contra el raquis y se levanta
              const [t, nrm] = freePose(b, ctx, node, L, spec.aspect, (f) => keepFront(...pinnaPose(d3, pf, s, a3 * (1 - 0.7 * f), rise + f * (1.1 - rise)), b.z(node), L));
              b.leafPose(leaf, t, nrm);
            }
          });
        }
      });
      return { skeleton: b.build({ radius: "given" }), pins };
    },
  };
}

/** Palmera areca (Dypsis lutescens): una mata de tallos anillados y frondas en V, de pecíolo amarillo. */
export const areca = (o: Omit<PalmOptions, "kind"> = {}) => palm({ ...o, kind: "areca" });
/** Palmera kentia (Howea forsteriana): frondas largas, casi horizontales, de folíolos colgantes. */
export const kentia = (o: Omit<PalmOptions, "kind"> = {}) => palm({ ...o, kind: "kentia" });

/* ─── Zamioculcas ────────────────────────────────────────────────────────────── */

export interface ZamioculcasOptions extends Common {
  /** Varas (cada una es una hoja compuesta). Por omisión, 8. */
  count?: number;
  /** Largo de las varas más largas, en px. Por omisión, 130. */
  height?: number;
  /** Pares de folíolos por vara. Por omisión, 7. */
  pairs?: number;
  /** 'Raven', casi negra. */
  variety?: "green" | "raven";
}

/**
 * Zamioculca: varas erguidas que salen del rizoma, cada una una hoja compuesta con el
 * pecíolo hinchado y moteado en la base y 6 a 8 pares de folíolos hasta la punta, como una
 * pluma rígida apenas arqueada hacia afuera. Las nuevas, al centro, con los folíolos aún
 * cerrados contra el eje.
 */
export function zamioculcas(o: ZamioculcasOptions = {}): Species {
  const H = o.height ?? 130;
  const base = resolveLeaf(o.leaf, "zamioculcas");
  const spec: LeafSpec = o.variety === "raven" ? { ...base, tone: { dl: -0.12, ds: -0.1 }, color: { blade: "deep" } } : base;
  return {
    kind: "zamioculcas",
    reach: H * 1.2 + 40,
    depth: depthOf(H * 0.35),
    bend: { ...DEFAULT_BEND, bend: 0.12, sway: 3, swayTrunk: 1.4, damping: 0.35, stiffness: 1.8, ...o.bend },
    leaf: { ...DEFAULT_LEAF, flutter: 0.08, frequency: 6, ...o.leafMotion },
    // 0 el pecíolo verde, 1 sus manchas transversales oscuras
    look: looks(o, spec, (p) => [mix(p.stem, leafTone(p, "dark"), 0.35), mix(leafTone(p, "deep"), p.purple, 0.25)]),
    grow(ctx: GrowContext): Grown {
      const r = ctx.rng, b = new SkeletonBuilder(ctx.z), pins: Pin[] = [];
      const n = Math.max(1, Math.round(o.count ?? 8));
      const pairs = Math.max(2, Math.round(o.pairs ?? 7));
      const cs = crowns(ctx, b, pins, n, H * 0.4, 2.4);
      // las viejas, en los brotes de afuera; las nuevas, al centro
      const order = cs.map((_, k) => k).sort((a, c) => Math.hypot(cs[c].off, cs[c].dz) - Math.hypot(cs[a].off, cs[a].dz));
      const psi0 = r() * Math.PI * 2;
      order.forEach((ci, k) => {
        const c = cs[ci];
        const age = n === 1 ? 0.6 : 1 - k / (n - 1);
        const half = Math.max(1, (H * 0.4) / 2);
        // en 3D: hacia afuera de la mata, a lo ancho y a lo hondo, más lo suyo en espiral
        let [psi, th] = aim(0.14 * age + Math.abs(gauss(r, 0.05)), psi0 + k * DIVERGENCE.golden, c, half, 0.3);
        const theta = th;
        const L = H * range(r, 0.8, 1.05) * (0.6 + 0.4 * age);
        const segs = 14;
        const phi = elastica(segs, varied({ lean: Math.abs(theta), settle: 1.2, sag: 0.35 * age, taper: 0.6, lift: 0.2 }, r));
        const birth0 = 0.1 + 0.6 * (1 - age);
        psi = fitAzimuth(psi, L * Math.sin(Math.min(1.2, theta + 0.3)) + H * 0.22, b.z(c.node), 4);
        const pl = stemPlane(ctx.ux, ctx.uy, psi);
        const rach = stalk(b, ctx, c.node, {
          phi, sgn: Math.sign(theta) || 1, len: L, plane: pl, clear: H * 0.22 * 0.6,
          // hinchado en la base, como una papa que asoma
          radius: (u) => (1.1 + 1.9 * Math.exp(-u / 0.1)) * (1 - 0.45 * u) + 0.3,
          // manchas transversales en la mitad de abajo
          tone: (u, q) => (u < 0.45 && q % 3 === 1 ? 1 : 0), birth: [birth0, Math.min(1, birth0 + 0.3)],
        });
        const young = age < 0.2;
        for (let q = 0; q < pairs; q++) {
          const f = (q + 1) / pairs;
          const idx = Math.min(rach.length - 1, Math.round((0.3 + 0.66 * f) * segs) - 1);
          if (idx < 0 || idx >= rach.length) continue;
          const node = rach[idx];
          const Lf = H * 0.22 * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, f * 0.9 + 0.1))) * (0.7 + 0.3 * age) * range(r, 0.9, 1.1);
          const birth = Math.min(1, birth0 + 0.3 * f + 0.05);
          // subopuestos: los dos del par no salen exactamente a la misma altura ni con el mismo ángulo
          const d3 = dir3(b, node, pl.U);
          for (const s of [1, -1]) {
            const a3 = young ? range(r, 0.15, 0.3) : range(r, 0.7, 1.0);
            const leaf = b.leaf(node, s * a3, Lf, range(r, 0.9, 1.1), Math.floor(r() * 4), birth, age * 0.9, 1, gauss(r, 0.08));
            // una pluma rígida: los folíolos en el plano de la hoja, algo levantados en V
            const rise = young ? 0.5 : range(r, 0.15, 0.4);
            const [t, nrm] = freePose(b, ctx, node, Lf, spec.aspect, (f) => keepFront(...pinnaPose(d3, pl, s, a3 * (1 - 0.7 * f), rise + f * (1.1 - rise)), b.z(node), Lf));
            b.leafPose(leaf, t, nrm);
          }
        }
        // el folíolo de la punta
        if (rach.length === segs) {
          const tipNode = rach[segs - 1];
          const leaf = b.leaf(tipNode, gauss(r, 0.1), H * 0.18 * (0.7 + 0.3 * age), 1, 0, Math.min(1, birth0 + 0.35), age * 0.9);
          const Lt = H * 0.18 * (0.7 + 0.3 * age), a0 = Math.abs(gauss(r, 0.1));
          const [t, nrm] = freePose(b, ctx, tipNode, Lt, spec.aspect, (f) => pinnaPose(dir3(b, tipNode, pl.U), pl, 1, a0 * (1 - f), 0.3 + f));
          b.leafPose(leaf, t, nrm);
        }
      });
      return { skeleton: b.build({ radius: "given" }), pins };
    },
  };
}

/* ─── Rosetas con algo más ───────────────────────────────────────────────────── */

type RosettePreset = Partial<Omit<RosetteOptions, "leaf">> & { leaf?: LeafSpec | LeafName };

/** Una especie que es una roseta (rosette.ts) más lo suyo, que agrega `extra`. */
function rosettePlus(
  kind: string, ro: RosetteOptions, stems: (p: Palette) => string[], extra: (ctx: GrowContext, b: SkeletonBuilder, shoots: ReturnType<typeof growRosette>) => void,
  flowers?: (p: Palette) => string[], pollen?: (p: Palette) => string, reach = 0,
  blooms?: (p: Palette, look: ReturnType<ReturnType<typeof looks>>) => FlowerSpec[],
): Species {
  const spec = resolveLeaf(ro.leaf, "elliptic");
  return {
    kind,
    reach: (ro.stem ?? 0) + (ro.height ?? 120) + (ro.size ?? 70) * 1.3 + 40 + reach,
    depth: rosetteDepth(ro),
    bend: { ...DEFAULT_BEND, bend: 0.3, sway: 3.2, swayTrunk: 1.5, damping: 0.3, stiffness: 1.4, ...ro.bend },
    leaf: { ...DEFAULT_LEAF, flutter: 0.25, frequency: 6, ...ro.leafMotion },
    look: (p: Palette) => { const L = looks(ro, spec, stems, flowers, pollen)(p); return blooms ? { ...L, blooms: blooms(p, L) } : L; },
    grow(ctx: GrowContext): Grown {
      const b = new SkeletonBuilder(ctx.z), pins: Pin[] = [];
      const shoots = growRosette(ro, ctx, b, pins);
      extra(ctx, b, shoots);
      return { skeleton: b.build({ radius: "given" }), pins };
    },
  };
}

/**
 * Ave del paraíso (Strelitzia reginae): hojas como las del banano, gris verdosas, en un
 * abanico de pecíolos largos y erguidos; la flor sale a la altura de las hojas, de una
 * espata en pico perpendicular a la vara, con la cresta de sépalos naranjos y los pétalos
 * azules en flecha.
 */
export function strelitzia(o: RosettePreset & { flowers?: number } = {}): Species {
  const ro: RosetteOptions = {
    leaf: "strelitzia", phyllotaxis: "distichous", count: 9, shoots: 3, height: 150, size: 86, youngSize: 0.5, spread: 0.42, droop: 0.12,
    hang: 0.15, arch: 0.05, settle: 0.7, lift: 0.2, petioleWidth: 2.6, petiole: 1 / 26, ...o,
  };
  const H = ro.height! + ro.size! * 0.55;
  // 0 y 1 los pecíolos, 2 la espata, 3 los sépalos naranjos, 4 los pétalos azules
  const stems = (p: Palette) => [p.stem, p.stem, mix(leafTone(p, "teal"), p.stem, 0.35), p.autumn[0], p.flowers[3]];
  return rosettePlus("strelitzia", ro, stems, (ctx, b, shoots) => {
    const r = ctx.rng, up = Math.atan2(ctx.uy, ctx.ux);
    for (let k = 0; k < (o.flowers ?? 1); k++) {
      const sh = shoots[(k * 2 + 1) % shoots.length];
      const sgn = sh.off !== 0 ? Math.sign(sh.off) : r() < 0.5 ? -1 : 1;
      const birth0 = 0.55 + 0.1 * k;
      const scape = stalk(b, ctx, sh.top, {
        phi: elastica(12, varied({ lean: 0.18, settle: 0.5, sag: 0.1, lift: 0.3 }, r)), sgn, len: H * range(r, 0.85, 1.05),
        radius: (u) => 1.5 - 0.4 * u, tone: 1, birth: [birth0, birth0 + 0.25],
      });
      if (scape.length < 6) continue;
      const T = scape[scape.length - 1], d = dirOf(b, T, up);
      // el pico: perpendicular a la vara, grueso en la base y en punta, que sube un poco al final
      const beak = d + sgn * range(r, 1.45, 1.7);
      const sp = stalk(b, ctx, T, {
        phi: [0, 0, -0.04, -0.08, -0.14, -0.2, -0.26], sgn, len: range(r, 40, 48), up: beak,
        radius: (u) => 0.35 + 4.2 * Math.pow(1 - u, 0.8) * Math.min(1, u * 4 + 0.35), tone: 2, birth: [birth0 + 0.25, birth0 + 0.32],
      });
      if (sp.length < 3) continue;
      // la cresta: tres sépalos naranjos que se abren desde el lomo de la espata, y la flecha azul
      const at = sp[1];
      [-0.2, 0.18, 0.55].forEach((a, q) => {
        stalk(b, ctx, at, {
          phi: [0, 0.06, 0.12, 0.18], sgn, len: range(r, 26, 33) * (q === 2 ? 0.85 : 1), up: up + sgn * (a + gauss(r, 0.06)),
          radius: (u) => 2.5 * Math.pow(1 - u, 0.7) + 0.3, tone: 3, birth: [Math.min(1, birth0 + 0.32 + 0.04 * q), Math.min(1, birth0 + 0.4 + 0.04 * q)],
        });
      });
      stalk(b, ctx, at, {
        phi: [0, 0.05, 0.1], sgn, len: range(r, 16, 21), up: up + sgn * 0.85,
        radius: (u) => 1.7 * (1 - u) + 0.3, tone: 4, birth: [Math.min(1, birth0 + 0.38), Math.min(1, birth0 + 0.44)],
      });
    }
  });
}

/**
 * Gomero (Ficus elastica): un tallo leñoso derecho con hojas grandes, coriáceas y
 * brillantes, casi horizontales (las de abajo más caídas); en la punta, la hoja nueva
 * enrollada en una estípula roja en punta. 'Burgundy', de hoja casi negra.
 */
export function rubberPlant(o: RosettePreset & { variety?: "green" | "burgundy" } = {}): Species {
  const base = resolveLeaf(o.leaf, "rubber");
  const leaf: LeafSpec = o.variety === "burgundy" ? { ...base, color: { blade: "burgundy", young: "redYoung" }, tone: { dl: -0.08 } } : base;
  const ro: RosetteOptions = {
    count: 11, along: true, stem: 200, stemWidth: 5, height: 9, size: 64, youngSize: 0.45, spread: 1.5, droop: 0.25,
    hang: 0.45, petioleWidth: 1.4, ...o, leaf,
  };
  // 0 el tallo, verde que se pone leñoso; 1 los pecíolos; 2 la estípula roja
  const stems = (p: Palette) => [mix(p.bark, p.stem, 0.4), p.stem, leafTone(p, "redYoung")];
  return rosettePlus("rubberPlant", ro, stems, (ctx, b, shoots) => {
    const r = ctx.rng, up = Math.atan2(ctx.uy, ctx.ux);
    for (const sh of shoots) {
      if (sh.trunk.length < 3) continue;
      const d = dirOf(b, sh.top, up);
      stalk(b, ctx, sh.top, {
        phi: [0, gauss(r, 0.05), gauss(r, 0.1)], sgn: 1, len: range(r, 16, 26), up: d,
        radius: (u) => 1.9 * (1 - u * 0.85) + 0.2, tone: 2, birth: [0.85, 1],
      });
    }
  });
}

/**
 * Espatifilo, cuna de Moisés: una mata de hojas elípticas y brillantes en pecíolos que se
 * arquean, y varas más altas que las hojas, cada una con una espata blanca erguida como
 * una vela (que se pone verde con la edad) y el espádice crema delante.
 */
export function peaceLily(o: RosettePreset & { flowers?: number } = {}): Species {
  const ro: RosetteOptions = {
    leaf: "spathiphyllum", count: 13, shoots: 6, height: 95, size: 62, youngSize: 0.55, spread: 0.6, droop: 0.25,
    // las hojas siguen al pecíolo, de la horizontal (las viejas) a 70° (las nuevas): con más
    // `hang` y `settle` colgaban de pecíolos abiertos en V, como alambres
    hang: 0.5, arch: 0.3, lift: 0.2, petioleWidth: 1.5, petiole: 1 / 34, ...o,
  };
  const H = ro.height! + ro.size! * 0.55;
  // 0 y 1 los pecíolos, 2 la espata blanca, 3 la espata vieja, verdosa
  // en la paleta clara la espata blanca se perdía en el fondo: lleva más verde
  const stems = (p: Palette) => [p.stem, p.stem, mix(p.cream, p.stem, p.name === "latte" ? 0.3 : 0.12), mix(p.cream, p.stem, 0.5)];
  return rosettePlus("peaceLily", ro, stems, (ctx, b, shoots) => {
    const r = ctx.rng, up = Math.atan2(ctx.uy, ctx.ux);
    const F = o.flowers ?? 3;
    for (let k = 0; k < F; k++) {
      const sh = shoots[(k * 2 + 1) % shoots.length];
      const sgn = sh.off !== 0 ? Math.sign(sh.off) : r() < 0.5 ? -1 : 1;
      const old = F > 1 && k === 0;
      const birth0 = 0.4 + 0.12 * k;
      const scape = stalk(b, ctx, sh.top, {
        phi: elastica(14, varied({ lean: 0.1 + 0.1 * Math.abs(sh.off) / 20, settle: 0.5, sag: 0.08, load: 0.6, lift: 0.3 }, r)), sgn,
        len: H * range(r, 1.15, 1.4), radius: (u) => 1.1 - 0.3 * u, tone: 1, birth: [birth0, birth0 + 0.3],
      });
      if (scape.length < 8) continue;
      const T = scape[scape.length - 1], d = dirOf(b, T, up);
      // la espata y el espádice, con el motor de flores (flowers/catalog.ts, `spatheFlower`): la
      // espata erguida como una vela, abierta hacia quien mira, y el espádice crema delante. La vieja,
      // verdosa (el genoma 1)
      const tilt = sgn * range(r, 0.15, 0.35);
      const ax: Vec3 = norm([Math.cos(d + tilt), Math.sin(d + tilt), 0.12]);
      const size = range(r, 30, 40);
      b.bloom(T, old ? 1 : 0, size, Math.min(1, birth0 + 0.25), Math.min(1, birth0 + 0.35), SPATHE_REACH * size + 0.5, ax, 1);
    }
  }, (p) => [mix(p.cream, p.pollen, 0.35), mix(p.cream, p.stem, 0.55)], undefined, 0, (p, L) => {
    // la espata blanca (en latte, algo verde: el blanco se perdía en el fondo) y la vieja, verdosa
    const white = mix(p.cream, p.stem, p.name === "latte" ? 0.3 : 0.12), green = mix(p.cream, p.stem, 0.5);
    return [spatheFlower(white, L.flowers[0]), spatheFlower(green, L.flowers[1] ?? L.flowers[0])];
  });
}

/* ─── Orquídea ───────────────────────────────────────────────────────────────── */

export interface OrchidOptions extends Common {
  /** Hojas. Por omisión, 5. */
  leaves?: number;
  /** Largo de las hojas más grandes, en px. Por omisión, 50. */
  size?: number;
  /** Varas florales. Sin valor, una o dos. */
  spikes?: number;
  /** Largo de la vara, en px. Por omisión, 150. */
  height?: number;
  /** Flores abiertas por vara (más dos o tres botones). Por omisión, 6. */
  flowers?: number;
  /** El color de las flores. Sin valor, uno al azar por planta. */
  color?: "white" | "pink" | "magenta";
  /** Raíces aéreas que salen sobre la corteza. Por omisión, 3. */
  roots?: number;
}

/**
 * Orquídea (Phalaenopsis): tallo cortísimo con hojas anchas y carnosas en dos filas, casi
 * horizontales o caídas sobre el borde; una vara que sube derecha hasta un poco más de la
 * mitad y se arquea con las flores en fila, más chicas hacia la punta, donde quedan
 * botones; y raíces aéreas gruesas, gris plata con la punta verde.
 */
export function orchid(o: OrchidOptions = {}): Species {
  const S = o.size ?? 50, H = o.height ?? 150;
  const spec = resolveLeaf(o.leaf, "phalaenopsis");
  const COLORS = ["white", "pink", "magenta"] as const;
  return {
    kind: "orchid",
    reach: H * 1.15 + S + 40,
    depth: depthOf(S * 0.9),
    bend: { ...DEFAULT_BEND, bend: 0.22, sway: 3, swayTrunk: 1.6, damping: 0.3, stiffness: 1.5, ...o.bend },
    leaf: { ...DEFAULT_LEAF, flutter: 0.06, frequency: 4, ...o.leafMotion },
    // 0 la base verde, 1 la vara verde morada, 2 la raíz gris plata, 3 su punta verde
    look: (p: Palette) => {
      const L = looks(o, spec, (q) => [q.stem, mix(q.stem, q.purple, 0.35), mix(q.cream, q.bark, 0.45), leafTone(q, "paleYoung")],
        // blanca con un rubor (en latte, más rubor: el blanco se perdía en el fondo), rosada, magenta
        (q) => [mix(leafTone(q, "white"), q.flowers[0], q.name === "latte" ? 0.4 : 0.12), mix(q.flowers[0], q.cream, 0.3), mix(q.flowers[1], q.flowers[0], 0.35)],
        (q) => mix(q.pollen, q.flowers[5] ?? q.pollen, 0.25))(p);
      // la flor con el motor (flowers/catalog.ts): tres sépalos, dos pétalos y el labelo, de otro color
      const lip = mix(L.flowers[2] ?? L.pollen, L.pollen, 0.35);
      return { ...L, blooms: L.flowers.slice(0, 3).map((c, k) => orchidFlower(c, k === 0 ? mix(lip, L.flowers[0], 0.3) : lip)) };
    },
    grow(ctx: GrowContext): Grown {
      const r = ctx.rng, b = new SkeletonBuilder(ctx.z), pins: Pin[] = [];
      const up = Math.atan2(ctx.uy, ctx.ux);
      const [c] = crowns(ctx, b, pins, 1, 0, 2.6);
      const stem = stalk(b, ctx, c.node, { phi: [gauss(r, 0.05), gauss(r, 0.05)], sgn: 1, len: 8, radius: () => 2.6, tone: 0, birth: [0, 0.1] });
      const nodes = [c.node, ...stem];
      // las hojas, alternadas en dos filas: las viejas abajo, las más caídas
      const NL = Math.max(1, Math.round(o.leaves ?? 5));
      // en 3D, las dos filas en un plano girado respecto de la página: unas hojas vienen hacia
      // quien mira y otras se van (dística, 180°); de frente o de tres cuartos, nunca de canto
      const row = range(r, -1, 1);
      for (let k = 0; k < NL; k++) {
        const age = NL === 1 ? 0.5 : 1 - k / (NL - 1);
        const side = k % 2 === 0 ? 1 : -1;
        const at = nodes[Math.min(nodes.length - 1, Math.floor((1 - age) * nodes.length))];
        const own = (1.15 + 0.55 * age) * range(r, 0.92, 1.08);
        const ang = up + side * own;
        const L = S * range(r, 0.85, 1.08) * (0.7 + 0.3 * age);
        const leaf = b.leaf(at, wrap(ang - dirOf(b, at, up)), L, range(r, 0.95, 1.15), Math.floor(r() * 4), 0.05 + 0.5 * (1 - age), age, 1, towardDown(ctx, ang, side) * (0.12 + 0.3 * age));
        const psi = fitAzimuth((side > 0 ? 0 : Math.PI) + row + gauss(r, 0.12), L, b.z(at), 4);
        const pl = stemPlane(ctx.ux, ctx.uy, psi), tw = gauss(r, 0.12);
        const [t, nrm] = freePose(b, ctx, at, L, spec.aspect, (f) => bladePose(pl, own * (1 - 0.6 * f), towardLight(ctx), 0.3, 0.6, tw));
        b.leafPose(leaf, t, nrm);
      }
      // las varas: salen de la axila de una hoja baja, suben derechas y se arquean al final
      const ns = o.spikes ?? (r() < 0.4 ? 2 : 1);
      const tone = o.color ? COLORS.indexOf(o.color) : Math.floor(r() * 3);
      for (let k = 0; k < ns; k++) {
        const sgn = k % 2 === 0 ? (r() < 0.5 ? -1 : 1) : -1;
        const n = 14, from = 0.45 + gauss(r, 0.03);
        const arc = range(r, 0.9, 1.5);
        const lean = range(r, 0.05, 0.2);
        // raquis algo en zigzag donde salen las flores
        const phi = Array.from({ length: n }, (_, q) => {
          const u = (q + 0.5) / n, t = Math.max(0, Math.min(1, (u - from) / (1 - from)));
          return lean + arc * t * t * (3 - 2 * t) + (u > from ? (q % 2 ? 0.06 : -0.06) : 0);
        });
        const L = H * range(r, 0.85, 1.1) * (k ? 0.8 : 1);
        const birth0 = 0.3 + 0.1 * k;
        // la vara se arquea hacia un lado, más bien hacia quien mira (hacia la luz): las flores se ven de frente
        const plane = stemPlane(ctx.ux, ctx.uy, (sgn > 0 ? 0 : Math.PI) + sgn * range(r, -0.5, 1.1));
        const spike = stalk(b, ctx, nodes[1] ?? c.node, { phi, sgn, len: L, radius: (u) => 1.15 - 0.45 * u, tone: 1, birth: [birth0, birth0 + 0.4], plane });
        const first = Math.round(from * n);
        const open = Math.max(1, Math.round((o.flowers ?? 6) * (k ? 0.7 : 1)));
        for (let q = first; q < spike.length; q++) {
          const f = (q - first) / Math.max(1, spike.length - first - 1);
          // abren de la base a la punta; las últimas quedan en botón (abren después de 1,12, cuando la
          // planta ya terminó de crecer)
          const buds = spike.length - q <= 3 || q - first >= open;
          const size = 9.5 * (1 - 0.3 * f) * range(r, 0.92, 1.05);
          const at = Math.min(1, birth0 + 0.4 + 0.2 * f);
          const opens = buds ? 1.18 + 0.06 * (q - first) : at;
          // de frente a quien mira, algo hacia arriba y hacia afuera de la vara
          const ax: Vec3 = norm([sgn * 0.25 + gauss(r, 0.1), -0.2 + gauss(r, 0.08), 1]);
          b.bloom(spike[q], tone, size, at - 0.15, opens, ORCHID_REACH * size + 0.5, ax, 5);
        }
      }
      // raíces aéreas: salen sobre la corteza, gruesas, y se apoyan en el borde
      const R = Math.max(0, Math.round(o.roots ?? 3));
      const psiRoot = r() * Math.PI * 2;
      for (let k = 0; k < R; k++) {
        const sgn = k % 2 === 0 ? 1 : -1;
        const len = range(r, 18, 42);
        stalk(b, ctx, c.node, {
          phi: elastica(6, varied({ lean: 1.2, settle: Infinity, sag: 1.2, taper: 0.2 }, r)), sgn, len,
          radius: () => 1.25, tone: (u) => (u > 0.8 ? 3 : 2), birth: [0.2, 0.5], drape: true,
          plane: ctx.pot ? stemPlane(ctx.ux, ctx.uy, fitAzimuth(psiRoot + k * DIVERGENCE.golden, len, b.z(c.node), 4)) : undefined,
        });
      }
      return { skeleton: b.build({ radius: "given" }), pins };
    },
  };
}

/* ─── Helecho de Boston ──────────────────────────────────────────────────────── */

/**
 * Helecho de Boston (Nephrolepis exaltata 'Bostoniensis'): muchas frondas angostas que
 * salen erguidas al centro y se arquean afuera hasta colgar bajo el borde del macetero, con
 * pinnas chicas y apretadas; báculos al centro y estolones que cuelgan. Es la planta de
 * canasto colgado.
 */
export const bostonFern = (o: FernOptions = {}) =>
  fern({ leaf: "nephrolepis", fronds: 18, shoots: 4, height: 140, spread: 1.55, curl: 2.5, step: 5, pinna: 0.1, croziers: 2, lift: 0.05, drape: true, runners: 4, ...o });
