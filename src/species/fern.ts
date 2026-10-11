/* El helecho: frondas que salen de una o varias coronas y se arquean por su peso, con pinnas a
 * los dos lados del raquis y báculos que se desenrollan. Antes vivía en conifer.ts.
 *
 * En 3D: cada fronda es la curva de siempre (elastica.ts) en un plano vertical que se gira
 * alrededor de la corona hacia quien mira o hacia la pared (unas vienen, otras se van, y las que
 * vienen se ven más cortas, en escorzo), con las coronas repartidas también en fondo. Las pinnas
 * se abren a los dos lados del raquis en la lámina de la fronda, que mira hacia arriba y se tuerce
 * hacia la luz y hacia quien mira: de frente una fronda que viene muestra su cara, una de costado
 * se ve como una pluma de canto.
 */

import { penetration, penetration3, segmentHitsAny3, segmentHitsBox, segmentHitsBox3 } from "../core/geom";
import { gauss, range } from "../core/rng";
import { type BendParams, DEFAULT_BEND } from "../physics/bend";
import { DEFAULT_LEAF, type LeafParams } from "../physics/leaves";
import { mix } from "../render/palette";
import { SkeletonBuilder } from "../skeleton";
import { type LeafName, type LeafSpec, resolveLeaf } from "../leaves/spec";
import { type ColorOverride, type GrowContext, type Grown, type Palette, type Pin, type Species, edgePoint } from "./types";
import { clearTurn, elastica, varied } from "./elastica";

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
  /** 0 deja las frondas en el plano de la página, como en 2D. */
  depth?: number;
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
      const ux = ctx.ux, uy = ctx.uy, lx = -uy, ly = ux;
      // nada detrás de la cara de atrás del soporte (la pared o el fondo de la tarjeta)
      const zMin = (ctx.anchor?.back ?? 0) + 2;
      const flat = o.depth === 0;
      // las coronas, repartidas en la tierra (con una sola, no se consume azar)
      const nC = Math.max(1, Math.min(F, Math.round(o.shoots ?? 1)));
      const A = ctx.anchor;
      const edgeLen = A ? (ctx.side % 2 === 0 ? A.w : A.h) : 0;
      const width = nC === 1 ? 0 : Math.min(edgeLen > 0 ? edgeLen * 0.6 : Infinity, H * 0.3);
      const roots: number[] = [], pins: Pin[] = [], dirs: [number, number][] = [];
      // en 3D, en un disco (Vogel); en el plano, en fila
      const ca = nC > 1 && !flat ? r() * Math.PI * 2 : 0;
      for (let k = 0; k < nC; k++) {
        let off = 0, dz = 0;
        if (nC > 1 && flat) off = (k / (nC - 1) - 0.5) * width + gauss(r, width * 0.05);
        else if (nC > 1) {
          const rho = (width / 2) * Math.sqrt((k + 0.5) / nC), a = ca + k * 2.39996;
          off = rho * Math.cos(a); dz = rho * Math.sin(a);
        }
        const t = edgeLen > 0 ? Math.max(0, Math.min(1, ctx.at + off / edgeLen)) : ctx.at;
        const [x, y] = nC === 1 ? [ctx.x, ctx.y] : A ? edgePoint(A, ctx.side, t, 0) : [ctx.x - ctx.uy * off, ctx.y + ctx.ux * off];
        const z = Math.max(zMin, ctx.z + dz);
        roots.push(b.node(x, y, -1, 0, 1.6, 0, z));
        pins.push({ node: roots[k], side: ctx.side, t: nC === 1 ? ctx.at : t, off: 0 });
        dirs.push([off, z - ctx.z]);
      }
      // en el plano: la corona del lado de la fronda; en 3D: la que está hacia su azimut
      const rootOf = (a: number, psi: number) => {
        if (flat || nC === 1) return roots[Math.max(0, Math.min(nC - 1, Math.round((a / spread * 0.5 + 0.5) * (nC - 1))))];
        let best = 0, most = -Infinity;
        for (let k = 0; k < nC; k++) { const d = dirs[k][0] * Math.cos(psi) + dirs[k][1] * Math.sin(psi); if (d > most) { most = d; best = k; } }
        return roots[best];
      };
      // el azimut de cada fronda, en espiral alrededor de la mata (137,5° entre una y la siguiente)
      const psi0 = r() * Math.PI * 2;
      // las frondas nuevas, de las del centro: las que salen enrolladas
      const young = new Set<number>();
      for (let k = 0; k < Math.min(croziers, F); k++) young.add(Math.round((F - 1) / 2 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 1.5) % F);
      for (let f = 0; f < F; f++) {
        const a0 = (F === 1 ? 0 : -spread + (2 * spread * f) / (F - 1)) + gauss(r, 0.06);
        const outer = Math.min(1, Math.abs(a0) / spread);
        const crozier = young.has(f);
        const L = H * range(r, 0.7, 1.0) * (1 - 0.3 * outer) * (crozier ? 0.6 : 1);
        const n = Math.max(3, Math.round(L / step));
        // en 3D, el azimut: hacia qué lado de la página se curva (sgn) y cuánto se gira hacia quien
        // mira o hacia la pared (th, abajo); en el plano, el lado de su ángulo
        const psi = psi0 + f * 2.39996 + gauss(r, 0.15);
        const sgn = flat ? (Math.abs(a0) < 0.05 ? (r() < 0.5 ? -1 : 1) : Math.sign(a0)) : Math.cos(psi) >= 0 ? 1 : -1;
        // la fronda sube y se arquea por su peso (elastica.ts): las de afuera, más
        // inclinadas, cargan más brazo y caen más; las del centro quedan casi derechas
        const phi = elastica(n, varied({ lean: Math.max(0.1, 0.8 * Math.abs(a0)), settle: Infinity, sag: curl * (0.5 + 1.3 * outer), taper: 0.55, lift: o.lift ?? 0.1, liftFrom: 0.6 }, r, 0.25));
        // el báculo: la punta se enrolla hacia adentro, en espiral, con tramos cada vez más cortos
        const coil = crozier ? Math.round(n * 0.45) : 0;
        let node = rootOf(a0, psi), roll = 0, rest = 0;
        const X0 = b.x(node), Y0 = b.y(node), Z0 = b.z(node);
        // el plano de la fronda, girado alrededor de la corona hacia su azimut: a todos lados (antes,
        // hasta ~40° de la página: un abanico); hacia la pared, lo que deja el fondo
        let th = flat ? 0 : Math.atan2(Math.sin(psi), Math.abs(Math.cos(psi)));
        if (th < 0) th = Math.max(th, -Math.asin(Math.min(1, (Z0 - zMin) / Math.max(1, L * 0.85))));
        const ct = Math.cos(th), st = Math.sin(th);
        // de la página (x, y) a 3D: lo que se aparta de la vertical se reparte entre x y z
        const to3 = (x: number, y: number): [number, number, number] => {
          const dv = (x - X0) * ux + (y - Y0) * uy, dl = (x - X0) * lx + (y - Y0) * ly;
          return [X0 + ux * dv + lx * dl * ct, Y0 + uy * dv + ly * dl * ct, Math.max(zMin, Z0 + Math.abs(dl) * st)];
        };
        // ¿choca el tramo, ya en 3D? Además, sin margen, que no cruce ninguna caja (lo que
        // `clearTurn` hacía en 2D): uno que roza el borde del macetero podía cortar su esquina
        const hits = (x: number, y: number, nx: number, ny: number) => {
          const P = to3(x, y), Q = to3(nx, ny);
          if (segmentHitsAny3(P[0], P[1], P[2], Q[0], Q[1], Q[2], ctx.solids, 1.5)) return true;
          for (const bx of ctx.solids) {
            if (penetration3(P[0], P[1], P[2], bx, 0.02) === 0) { if (segmentHitsBox3(P[0], P[1], P[2], Q[0], Q[1], Q[2], bx, 0)) return true; continue; }
            for (let t = 0.125; t <= 1; t += 0.125) if (penetration3(P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t, P[2] + (Q[2] - P[2]) * t, bx, 0) > 0) return true;
          }
          return false;
        };
        // la cara de la lámina: hacia arriba en el plano de la fronda, torcida hacia la luz y hacia
        // quien mira (los helechos orientan sus frondas a la luz)
        const hx = lx * sgn * ct, hy = ly * sgn * ct, hz = st;
        const Bx = uy * hz, By = -ux * hz, Bz = ux * hy - uy * hx;
        let x = X0, y = Y0;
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
            let d = NaN;
            for (let q = 0; q <= 10; q++) {
              const a = ang - sgn * q * 0.14;
              if (!hits(x, y, x + Math.cos(a) * len, y + Math.sin(a) * len)) { d = q * 0.14; break; }
            }
            if (!Number.isFinite(d)) break;
            rest = (rest + d) * 0.8; ang -= sgn * d;
          }
          const nx = x + Math.cos(ang) * len, ny = y + Math.sin(ang) * len;
          if (!o.drape && hits(x, y, nx, ny)) break;
          const birth = Math.min(1, start + 0.65 * u);
          const prev = node;
          const [X, Y, Z] = to3(nx, ny);
          node = b.node(X, Y, node, birth, 1.3 * (1 - u) + 0.35, 0, Z);
          x = nx; y = ny;
          if (u < 0.12) continue;
          // pinnas: largas al medio, cortas en la base y en la punta; en el báculo, apenas
          // asoman, enrolladas contra el raquis
          const p = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.85)), 0.9);
          const len2 = (L * pinna * p + 2.5) * (crozier ? (c > 0 ? 0.25 : 0.6) : 1);
          const tilt = (1.05 - 0.35 * u) * (c > 0 ? 0.5 : 1);
          // una pinna se abre en 0,12 de crecimiento: nacida en 1, la punta de un báculo no se abría nunca
          const lb = Math.min(0.88, birth);
          const k1 = b.leaf(node, tilt, len2, range(r, 0.85, 1.1), tone, lb);
          const k2 = b.leaf(node, -tilt, len2, range(r, 0.85, 1.1), tone, lb);
          if (flat) continue;
          // la orientación de las dos pinnas: en la lámina, a `tilt` del raquis
          let tx = X - b.x(prev), ty = Y - b.y(prev), tz = Z - b.z(prev);
          const tl = Math.hypot(tx, ty, tz) || 1;
          tx /= tl; ty /= tl; tz /= tl;
          // normal de la lámina: T × B, la que mira hacia arriba (u), mezclada con +z
          let nx3 = ty * Bz - tz * By, ny3 = tz * Bx - tx * Bz, nz3 = tx * By - ty * Bx;
          if (nx3 * ux + ny3 * uy < 0) { nx3 = -nx3; ny3 = -ny3; nz3 = -nz3; }
          nz3 += 1.4;
          const dn = nx3 * tx + ny3 * ty + nz3 * tz;
          nx3 -= dn * tx; ny3 -= dn * ty; nz3 -= dn * tz;
          const nl = Math.hypot(nx3, ny3, nz3) || 1;
          nx3 /= nl; ny3 /= nl; nz3 /= nl;
          // a lo ancho de la lámina: N × T
          const wx = ny3 * tz - nz3 * ty, wy = nz3 * tx - nx3 * tz, wz = nx3 * ty - ny3 * tx;
          const ca = Math.cos(tilt), sa = Math.sin(tilt);
          // la de `+tilt` va hacia el lado del giro de la página (sgn·tilt hacia afuera de la curva)
          const side = (wx * lx + wy * ly) * sgn >= 0 ? 1 : -1;
          b.leafPose(k1, [tx * ca + side * wx * sa, ty * ca + side * wy * sa, tz * ca + side * wz * sa], [nx3, ny3, nz3]);
          b.leafPose(k2, [tx * ca - side * wx * sa, ty * ca - side * wy * sa, tz * ca - side * wz * sa], [nx3, ny3, nz3]);
        }
      }
      const grazes = (x: number, y: number, a: number, len: number) => {
        const x1 = x + Math.cos(a) * len, y1 = y + Math.sin(a) * len;
        for (const bx of ctx.solids) if (penetration(x, y, bx, 0) === 0 && segmentHitsBox(x, y, x1, y1, bx, 0)) return true;
        return false;
      };
      // estolones: hilos sin hojas, más finos que un raquis, que salen abiertos y cuelgan
      for (let k = 0; k < (o.runners ?? 0); k++) {
        const sgn = k % 2 === 0 ? 1 : -1;
        const L = H * range(r, 0.3, 0.6), n = Math.max(4, Math.round(L / 5));
        const phi = elastica(n, varied({ lean: 1.0, settle: Infinity, sag: 2.5, taper: 0.2 }, r));
        let node = roots[sgn > 0 ? nC - 1 : 0], x = b.x(node), y = b.y(node), rest = 0;
        const z = b.z(node);
        for (let s = 1; s <= n; s++) {
          let ang = up + sgn * (phi[s - 1] - rest);
          let d = clearTurn(x, y, ang, L / n, sgn, ctx.solids);
          // `clearTurn` deja pasar un tramo que arranca a centésimas del borde y corta la esquina
          // del macetero por menos de un px: fuera de la raíz, que no cruce ninguna caja
          while (s > 1 && Number.isFinite(d) && d <= 1.4 && grazes(x, y, ang - sgn * d, L / n)) d += 0.14;
          if (!Number.isFinite(d) || d > 1.4) break;
          rest = (rest + d) * 0.8; ang -= sgn * d;
          const nx = x + Math.cos(ang) * (L / n), ny = y + Math.sin(ang) * (L / n);
          node = b.node(nx, ny, node, Math.min(1, 0.3 + 0.5 * (s / n)), 0.4, 1, z);
          x = nx; y = ny;
        }
      }
      return { skeleton: b.build({ radius: "given" }), pins };
    },
  };
}
