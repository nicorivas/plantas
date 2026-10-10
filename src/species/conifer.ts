/* Coníferas y helechos: plantas de forma regular, que se arman por regla y no por
 * colonización. Responden al contenido de otra manera: una rama que choca con un div
 * deja de crecer ahí, como una rama que topa con una pared. */

import { segmentHitsAny, segmentHitsAny3 } from "../core/geom";
import { type Vec3, norm } from "../core/quat";
import { gauss, range } from "../core/rng";
import { type BendParams, DEFAULT_BEND } from "../physics/bend";
import { DEFAULT_LEAF, type LeafParams } from "../physics/leaves";
import { mix } from "../render/palette";
import { SkeletonBuilder } from "../skeleton";
import { LEAVES, type LeafName, type LeafSpec, resolveLeaf } from "../leaves/spec";
import { LEAF_ANGLES, branchDir } from "./phyllotaxis";
import { type ClusterOptions, NEEDLE_CLUSTERS, crownShade, leafArea, sprout } from "./tree";
import type { Crown } from "../skeleton";
import { type ColorOverride, type GrowContext, type Grown, type Palette, type Pin, type Species, edgePoint } from "./types";
import { clearTurn, elastica, varied } from "./elastica";

export interface ConiferOptions {
  height?: number;
  /** Ancho de la base del cono. */
  width?: number;
  /** Cuánto cuelgan las ramas de abajo, de 0 a 1. */
  droop?: number;
  /**
   * Cuánto suben las puntas de las ramas hacia la luz, de 0 a 1: la S de un abeto, que baja
   * por el peso y levanta la punta. Por omisión, 0,5.
   */
  upturn?: number;
  needleLength?: number;
  step?: number;
  /** Pinceles de agujas en las ramillas (solo los dibuja el 3D; `species/tree.ts`); `false`, sin. */
  clusters?: ClusterOptions | false;
  colors?: ColorOverride;
  bend?: Partial<BendParams>;
  /** Cómo se mueven las hojas. */
  leafMotion?: Partial<LeafParams>;
}

export function conifer(o: ConiferOptions = {}): Species {
  const H = o.height ?? 280;
  const W = o.width ?? H * 0.46;
  const step = o.step ?? 7;
  const droop = o.droop ?? 0.5;
  const needle = o.needleLength ?? 8;
  const upturn = o.upturn ?? 0.5;
  // el cono en profundidad: 0,6 de su ancho (la pared lo aplasta), con el tronco apartado lo que
  // mide su medio fondo
  const kz = 0.6, rz = (W / 2) * kz;
  return {
    kind: "conifer",
    reach: Math.max(H, W) + 30,
    depth: rz + 4,
    bend: { ...DEFAULT_BEND, bend: 0.16, sway: 4.5, swayTrunk: 1.4, damping: 0.3, stiffness: 1.6, ...o.bend },
    leaf: { ...DEFAULT_LEAF, flutter: 0.12, frequency: 11, ...o.leafMotion },
    look: (p: Palette) => ({
      // el tronco es corteza; las ramas, del verde de sus agujas
      stems: o.colors?.stems ?? [p.bark, p.needles[p.needles.length - 1]],
      // las agujas de la paleta llevadas hacia el verde de la sombra: un abeto es una masa oscura
      // (el turquesa de `needles`, tal cual, se leía celeste)
      leaves: o.colors?.leaves ?? p.needles.map((c, i) => mix(c, i === 2 ? p.leaves[0] : crownShade(p), 0.45)),
      flowers: o.colors?.flowers ?? p.flowers,
      pollen: o.colors?.pollen ?? p.pollen,
      leaf: LEAVES.needle as LeafSpec,
    }),
    grow(ctx: GrowContext): Grown {
      const r = ctx.rng;
      const b = new SkeletonBuilder(ctx.z);
      const { ux, uy } = ctx;
      const px = -uy, py = ux;
      const up: Vec3 = [ux, uy, 0];
      const wall = (ctx.anchor?.back ?? 0) + 2;
      const r0 = Math.max(1.6, H / 70);
      const z0 = ctx.z;
      const trunk: number[] = [b.node(ctx.x, ctx.y, -1, 0, r0)];
      const segs = Math.round(H / step);
      for (let k = 1; k <= segs; k++) {
        const w = Math.sin(k * 0.3) * 0.25;
        const x = ctx.x + ux * k * step + px * w, y = ctx.y + uy * k * step + py * w;
        const prev = trunk[k - 1];
        if (segmentHitsAny3(b.x(prev), b.y(prev), z0, x, y, z0, ctx.solids, 1.5)) break;
        trunk.push(b.node(x, y, prev, (k / segs) * 0.55, r0 * Math.pow(1 - k / (segs + 1), 0.8) + 0.35));
      }
      const top = trunk.length - 1;
      const bare = Math.round(segs * 0.1);
      // la primera aguja de cada nodo y el área de todas: lo que piden los racimos
      const first: number[] = [];
      let area = 0;
      // agujas alrededor de la ramita, abiertas hacia adelante: una aguja es una línea, su
      // normal no importa (el sombreador la gira hacia quien mira)
      const needles = (node: number, d: Vec3, scale: number, birth: number, n: number) => {
        const phi = r() * Math.PI * 2;
        for (let q = 0; q < n; q++) {
          const pet = branchDir(d, range(r, 0.5, 1.0), phi + (q * Math.PI * 2) / n + gauss(r, 0.25));
          const ang = Math.atan2(pet[1], pet[0]) - Math.atan2(d[1], d[0]);
          const L = needle * scale * range(r, 0.75, 1.2);
          const k = b.leaf(node, ang, L, 1, Math.floor(r() * 3), birth);
          b.leafPose(k, pet, perp(pet));
          if (first[node] === undefined) first[node] = k;
          area += leafArea(LEAVES.needle as LeafSpec, L);
        }
      };
      // un tramo de rama en 3D: se dobla por su peso, la punta vuelve a la luz; topa y se detiene
      const grow = (from: number, d0: Vec3, len: number, birth0: number, rb: number, f: number, twigs: boolean) => {
        let d = d0, node = from, x = b.x(node), y = b.y(node), z = b.z(node);
        const n = Math.max(1, Math.round(len / step));
        for (let s = 1; s <= n; s++) {
          // la rama se va doblando con su propio peso, y en el último tercio la punta vuelve
          // hacia la luz (Jirasek, Prusinkiewicz y Moulia 2000)
          let dx = d[0] - ux * 0.04 * droop, dy = d[1] - uy * 0.04 * droop;
          if (s > n * 0.6) { const k = 0.05 * upturn * (1 - f * 0.5); dx += ux * k; dy += uy * k; }
          d = norm([dx, dy, d[2]]);
          const st = twigs ? step : step * 0.8;
          const nx = x + d[0] * st, ny = y + d[1] * st, nz = z + d[2] * st;
          if (nz < wall || segmentHitsAny3(x, y, z, nx, ny, nz, ctx.solids, 1.5)) break;
          const birth = Math.min(1, birth0 + 0.4 * (s / n));
          node = b.node(nx, ny, node, birth, rb * (1 - (s / (n + 1)) * 0.6), 1, nz);
          x = nx; y = ny; z = nz;
          needles(node, d, twigs ? 1 : 0.8, birth, 4);
          // ramillas a los dos lados, en el plano horizontal de la rama (el «$» de Honda: la
          // espina de pescado del abeto vista desde arriba), alternadas y algo hacia abajo
          if (twigs && s % 2 === 0 && s < n) {
            const side = sideOf(d, up), sg = (s / 2) % 2 === 0 ? 1 : -1;
            const t = norm([d[0] * 0.55 + side[0] * sg * 0.8 - ux * 0.08, d[1] * 0.55 + side[1] * sg * 0.8 - uy * 0.08, d[2] * 0.55 + side[2] * sg * 0.8]);
            grow(node, t, Math.max(step, ((n - s) / n) * 3 * step * 0.8), birth, 0.3, f, false);
          }
        }
      };
      // verticilos de cuatro o cinco ramas alrededor del tronco, cada uno girado medio paso respecto
      // del anterior (referencias/arquitectura-3d.md §5); más cortas hacia la punta
      let lvl = 0;
      for (let k = bare; k <= top; k += 2 + (r() < 0.4 ? 1 : 0), lvl++) {
        const f = (k - bare) / Math.max(1, segs - bare);
        const elev = -0.35 * droop + f * 0.75; // bajo cuelgan, arriba apuntan al cielo
        const birth0 = Math.min(1, (k / segs) * 0.55 + 0.1);
        const rb = Math.max(0.45, 0.35 + r0 * (1 - f) * 0.35);
        const m = f > 0.8 ? 3 : r() < 0.5 ? 4 : 5;
        for (let j = 0; j < m; j++) {
          const az = (j * Math.PI * 2) / m + (lvl * Math.PI) / m + gauss(r, 0.17);
          const ce = Math.cos(elev), ca = Math.cos(az), sa = Math.sin(az);
          // de costado en la página (cos), hacia quien mira o hacia la pared (sen, con el fondo kz)
          const len = ((W / 2) * Math.pow(Math.max(0, 1 - f), 0.9) * range(r, 0.85, 1.12) + needle) * Math.hypot(ca, sa * kz);
          const d = norm([px * ce * ca + ux * Math.sin(elev), py * ce * ca + uy * Math.sin(elev), ce * sa * kz]);
          grow(trunk[k], d, len, birth0, rb, f, true);
        }
      }
      // la punta del árbol
      for (let k = Math.max(1, top - 3); k <= top; k++) needles(trunk[k], up, 0.9, 0.6, 5);
      // la copa: el cono visto como un elipsoide, para la luz de la copa y el interior oscuro
      const hc = (bare * step + top * step) / 2;
      const crown: Crown = { x: ctx.x + ux * hc, y: ctx.y + uy * hc, z: z0, rx: W / 2, ry: Math.max(step, (top - bare) * step) / 2, rz };
      // pinceles de agujas en las ramillas: la masa oscura de un abeto. Un cono llena la mitad de
      // su elipse: se pide la mitad de hoja
      const f0 = Int32Array.from({ length: b.count }, (_, i) => first[i] ?? -1);
      const twigs = o.clusters === false ? null : sprout(b, r, f0, {
        size: needle, c: { ...NEEDLE_CLUSTERS, fullness: 6, lift: 0.1, nearTip: 12, inner: 0, twig: 1.1, size: 1.5, leaves: [16, 24], ...o.clusters }, crown,
        aim: { up, front: 1, outWeight: 0.45, bend: 0.8, angles: LEAF_ANGLES.spherical }, spec: LEAVES.needle as LeafSpec, area,
        height: H, base: [ctx.x, ctx.y], solids: ctx.solids, wall,
      });
      const skeleton = b.build({ radius: "given" });
      skeleton.crown = crown;
      if (twigs && twigs.count) skeleton.clusters = twigs.build();
      return { skeleton, pins: [{ node: 0, side: ctx.side, t: ctx.at, off: 0 }] };
    },
  };
}

/** Un vector unitario perpendicular a `v`. */
function perp(v: Vec3): Vec3 {
  const a: Vec3 = Math.abs(v[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  return norm([v[1] * a[2] - v[2] * a[1], v[2] * a[0] - v[0] * a[2], v[0] * a[1] - v[1] * a[0]]);
}

/** El lado horizontal de una rama: perpendicular a ella y a `up`. */
function sideOf(d: Vec3, up: Vec3): Vec3 {
  const s: Vec3 = [up[1] * d[2] - up[2] * d[1], up[2] * d[0] - up[0] * d[2], up[0] * d[1] - up[1] * d[0]];
  const L = Math.hypot(s[0], s[1], s[2]);
  return L > 1e-4 ? [s[0] / L, s[1] / L, s[2] / L] : perp(d);
}

export interface FernOptions {
  height?: number;
  fronds?: number;
  /** Semiángulo del abanico de frondas, en radianes. */
  spread?: number;
  /** Cuánto se arquean las frondas por su peso: con 2 o más, las de afuera cuelgan bajo la base (helecho de Boston). */
  curl?: number;
  /** Cuánto vuelve la punta de cada fronda hacia arriba, de 0 a 1. */
  lift?: number;
  /**
   * Báculos: cuántas frondas nuevas salen todavía enrolladas. Se desenrollan de la base a
   * la punta, así que el báculo está arriba, con las pinnas chicas. Por omisión, 1.
   */
  croziers?: number;
  /**
   * Las frondas que topan con algo (el borde del macetero) se apoyan y siguen por encima,
   * en vez de cortarse: así cuelga un helecho de Boston.
   */
  drape?: boolean;
  /** Estolones: hilos sin hojas que salen de la base y cuelgan. Por omisión, 0. */
  runners?: number;
  /**
   * Coronas: en maceta un helecho es una mata, no un abanico que sale de un punto; las
   * frondas se reparten en coronas a lo ancho de la tierra, las de afuera en las de afuera.
   * Por omisión, 1.
   */
  shoots?: number;
  /** El genoma de las pinnas. Por omisión, "pinna". */
  leaf?: LeafSpec | LeafName;
  /** Largo de una pinna al medio de la fronda, en fracción del largo de la fronda. Por omisión, 0,2. */
  pinna?: number;
  step?: number;
  colors?: ColorOverride;
  bend?: Partial<BendParams>;
  /** Cómo se mueven las hojas. */
  leafMotion?: Partial<LeafParams>;
}

export function fern(o: FernOptions = {}): Species {
  const H = o.height ?? 120;
  const F = o.fronds ?? 7;
  const spread = o.spread ?? 1.15;
  const curl = o.curl ?? 1;
  const step = o.step ?? 6;
  const spec = resolveLeaf(o.leaf, "pinna");
  const croziers = o.croziers ?? 1;
  const pinna = o.pinna ?? 0.2;
  return {
    kind: "fern",
    reach: H * 1.3 + 30,
    bend: { ...DEFAULT_BEND, bend: 0.4, sway: 5, swayTrunk: 3, stiffness: 1.2, ...o.bend },
    leaf: { ...DEFAULT_LEAF, flutter: 0.3, frequency: 8, ...o.leafMotion },
    look: (p: Palette) => ({
      // el raquis y, para los estolones, un verde pardo
      stems: o.colors?.stems ?? [p.stem, mix(p.stem, p.bark, 0.45)],
      leaves: o.colors?.leaves ?? p.leaves,
      flowers: o.colors?.flowers ?? p.flowers,
      pollen: o.colors?.pollen ?? p.pollen,
      leaf: spec,
    }),
    grow(ctx: GrowContext): Grown {
      const r = ctx.rng;
      const b = new SkeletonBuilder(ctx.z);
      const up = Math.atan2(ctx.uy, ctx.ux);
      // las coronas, repartidas en la tierra (con una sola, no se consume azar: el helecho de
      // siempre queda igual)
      const nC = Math.max(1, Math.min(F, Math.round(o.shoots ?? 1)));
      const A = ctx.anchor;
      const edgeLen = A ? (ctx.side % 2 === 0 ? A.w : A.h) : 0;
      const width = nC === 1 ? 0 : Math.min(edgeLen > 0 ? edgeLen * 0.6 : Infinity, H * 0.3);
      const roots: number[] = [], pins: Pin[] = [];
      for (let k = 0; k < nC; k++) {
        const off = nC === 1 ? 0 : (k / (nC - 1) - 0.5) * width + gauss(r, width * 0.05);
        const t = edgeLen > 0 ? Math.max(0, Math.min(1, ctx.at + off / edgeLen)) : ctx.at;
        const [x, y] = nC === 1 ? [ctx.x, ctx.y] : A ? edgePoint(A, ctx.side, t, 0) : [ctx.x - ctx.uy * off, ctx.y + ctx.ux * off];
        roots.push(b.node(x, y, -1, 0, 1.6));
        pins.push({ node: roots[k], side: ctx.side, t: nC === 1 ? ctx.at : t, off: 0 });
      }
      const rootOf = (a: number) => roots[Math.max(0, Math.min(nC - 1, Math.round((a / spread * 0.5 + 0.5) * (nC - 1))))];
      // las frondas nuevas, de las del centro: las que salen enrolladas
      const young = new Set<number>();
      for (let k = 0; k < Math.min(croziers, F); k++) young.add(Math.round((F - 1) / 2 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 1.5) % F);
      for (let f = 0; f < F; f++) {
        const a0 = (F === 1 ? 0 : -spread + (2 * spread * f) / (F - 1)) + gauss(r, 0.06);
        const outer = Math.min(1, Math.abs(a0) / spread);
        const crozier = young.has(f);
        const L = H * range(r, 0.7, 1.0) * (1 - 0.3 * outer) * (crozier ? 0.6 : 1);
        const n = Math.max(3, Math.round(L / step));
        const sgn = Math.abs(a0) < 0.05 ? (r() < 0.5 ? -1 : 1) : Math.sign(a0);
        // la fronda sube y se arquea por su peso (elastica.ts): las de afuera, más
        // inclinadas, cargan más brazo y caen más; las del centro quedan casi derechas
        const phi = elastica(n, varied({ lean: Math.max(0.1, 0.8 * Math.abs(a0)), settle: Infinity, sag: curl * (0.5 + 1.3 * outer), taper: 0.55, lift: o.lift ?? 0.1, liftFrom: 0.6 }, r, 0.25));
        // el báculo: la punta se enrolla hacia adentro, en espiral, con tramos cada vez más cortos
        const coil = crozier ? Math.round(n * 0.45) : 0;
        let node = rootOf(a0), x = b.x(node), y = b.y(node), roll = 0, rest = 0;
        const start = (f / F) * 0.3 + r() * 0.05 + (crozier ? 0.25 : 0);
        const tone = Math.floor(r() * 4);
        for (let s = 1; s <= n; s++) {
          const u = s / n;
          const c = coil ? Math.max(0, s - (n - coil)) / coil : 0;
          if (c > 0) roll += 4.2 / coil * (0.4 + 1.2 * c);
          let ang = up + sgn * (phi[s - 1] - roll - rest);
          const len = step * (1 - 0.7 * c);
          if (o.drape) {
            // se apoya en el borde y pasa por encima; lo apoyado vuelve a caer de a poco
            const d = clearTurn(x, y, ang, len, sgn, ctx.solids);
            if (!Number.isFinite(d)) break;
            rest = (rest + d) * 0.8; ang -= sgn * d;
          }
          const nx = x + Math.cos(ang) * len, ny = y + Math.sin(ang) * len;
          if (!o.drape && segmentHitsAny(x, y, nx, ny, ctx.solids, 1.5)) break;
          const birth = Math.min(1, start + 0.65 * u);
          node = b.node(nx, ny, node, birth, 1.3 * (1 - u) + 0.35);
          x = nx; y = ny;
          if (u < 0.12) continue;
          // pinnas: largas al medio, cortas en la base y en la punta; en el báculo, apenas
          // asoman, enrolladas contra el raquis
          const p = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.85)), 0.9);
          const len2 = (L * pinna * p + 2.5) * (crozier ? (c > 0 ? 0.25 : 0.6) : 1);
          const tilt = (1.05 - 0.35 * u) * (c > 0 ? 0.5 : 1);
          b.leaf(node, tilt, len2, range(r, 0.85, 1.1), tone, birth);
          b.leaf(node, -tilt, len2, range(r, 0.85, 1.1), tone, birth);
        }
      }
      // estolones: hilos sin hojas, más finos que un raquis, que salen abiertos y cuelgan
      for (let k = 0; k < (o.runners ?? 0); k++) {
        const sgn = k % 2 === 0 ? 1 : -1;
        const L = H * range(r, 0.3, 0.6), n = Math.max(4, Math.round(L / 5));
        const phi = elastica(n, varied({ lean: 1.0, settle: Infinity, sag: 2.5, taper: 0.2 }, r));
        let node = roots[sgn > 0 ? nC - 1 : 0], x = b.x(node), y = b.y(node), rest = 0;
        for (let s = 1; s <= n; s++) {
          let ang = up + sgn * (phi[s - 1] - rest);
          const d = clearTurn(x, y, ang, L / n, sgn, ctx.solids);
          if (!Number.isFinite(d)) break;
          rest = (rest + d) * 0.8; ang -= sgn * d;
          const nx = x + Math.cos(ang) * (L / n), ny = y + Math.sin(ang) * (L / n);
          node = b.node(nx, ny, node, Math.min(1, 0.3 + 0.5 * (s / n)), 0.4, 1);
          x = nx; y = ny;
        }
      }
      return { skeleton: b.build({ radius: "given" }), pins };
    },
  };
}
