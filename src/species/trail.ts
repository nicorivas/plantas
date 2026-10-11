/* Lo que cuelga de un macetero, en 3D: una guía que sale de la tierra en su azimut, sube un poco,
 * pasa sobre el borde y cae por fuera del macetero (por delante, por detrás o por los costados),
 * con una S suave. La usan la enredadera en maceta (pothos, hiedra, copihue) y las suculentas que
 * cuelgan (cola de burro, collar de perlas). Sin macetero, cada una hace lo suyo en el plano.
 *
 * El macetero, como sólido, es una caja de su ancho en x y en z alrededor de su eje
 * (`garden.ts`, `potDepth`): para caer por fuera, la guía se aleja del eje hasta salir de ese
 * cuadrado en su azimut (a 45°, √2 veces el radio).
 */

import { segmentHitsAny3 } from "../core/geom";
import type { Vec3 } from "../core/quat";
import { type Rng, gauss } from "../core/rng";
import type { SkeletonBuilder } from "../skeleton";
import { fitAzimuth } from "./elastica";
import { type GrowContext, type Pin, edgePoint } from "./types";

export interface GuideOptions {
  /** Azimut alrededor del eje del macetero: 0 a la derecha, π/2 hacia quien mira. */
  psi: number;
  /** Dónde nace: a cuánto del eje, en px. */
  rho0: number;
  /** Largo de la guía, px. */
  len: number;
  /** Cuánto sube sobre la tierra antes de pasar el borde, px. */
  lift: number;
  /** Lo que deja libre alrededor (el medio ancho de sus hojas), px. */
  clear: number;
  /** Largo de cada tramo, px. */
  step: number;
  /** Cuánto se mece de costado al colgar (la S de una guía de pothos), px; 0 cae a plomo. */
  sway: number;
  radius: (u: number) => number;
  birth: [number, number];
  tone?: number;
}

/** El cuadrado del macetero en el azimut `psi`: a cuánto del eje se sale de él. */
export const rimAt = (R: number, psi: number) => R / Math.max(Math.abs(Math.cos(psi)), Math.abs(Math.sin(psi)), 1e-3);

/** Una guía desde la tierra de un macetero (`ctx.pot`). Devuelve su raíz (clavada) y sus nodos. */
export function potGuide(b: SkeletonBuilder, ctx: GrowContext, pins: Pin[], r: Rng, o: GuideOptions): { root: number; nodes: number[] } {
  const R = ctx.pot?.r ?? 0, A = ctx.anchor;
  const zMin = (A?.back ?? 0) + 2;
  // un macetero contra la pared: la guía que iría hacia ella se gira al costado (no tiene por dónde caer)
  const psi = fitAzimuth(o.psi, R * Math.SQRT2 + o.clear + 2, ctx.z, zMin);
  const up: Vec3 = [ctx.ux, ctx.uy, 0];
  const H: Vec3 = [-ctx.uy * Math.cos(psi), ctx.ux * Math.cos(psi), Math.sin(psi)];
  // el costado de la guía, para su S: horizontal y perpendicular a H
  const S: Vec3 = [-ctx.uy * -Math.sin(psi), ctx.ux * -Math.sin(psi), Math.cos(psi)];
  // la raíz, en la tierra: su x en el borde (para clavarla), su z alrededor del eje
  const off = o.rho0 * Math.cos(psi);
  const edgeLen = A ? (ctx.side % 2 === 0 ? A.w : A.h) : 0;
  const t = edgeLen > 0 ? Math.max(0, Math.min(1, ctx.at + off / edgeLen)) : ctx.at;
  const [bx, by] = A ? edgePoint(A, ctx.side, t, 0) : [ctx.x + H[0] * o.rho0, ctx.y + H[1] * o.rho0];
  const root = b.node(bx, by, -1, o.birth[0], o.radius(0), o.tone ?? 0, Math.max(zMin, ctx.z + o.rho0 * Math.sin(psi)));
  pins.push({ node: root, side: ctx.side, t, off: 0 });
  // el camino: a (lejos del eje, en el azimut), h (alto sobre la tierra) y w (de costado)
  // cae fuera del cuadrado inflado por lo que deja libre (sus hojas no alcanzan el macetero)
  const rim = rimAt(R + o.clear, psi);
  const cx = ctx.x, cy = ctx.y, cz = ctx.z;
  let a = o.rho0, h = 0, w = 0, th = Math.atan2(rim - a, o.lift), used = 0, wob = 0;
  let node = root, x = b.x(root), y = b.y(root), z = b.z(root);
  const nodes: number[] = [];
  const kick = gauss(r, 1);
  while (used < o.len) {
    // sube, se tiende sobre la tierra hasta pasar el borde y ahí cae; con un tope de giro por paso
    const out = a > rim;
    const want = out ? Math.PI - 0.04 : Math.atan2(rim - a + 2, Math.max(0, o.lift - h) + 1.5);
    th += Math.max(-0.22, Math.min(0.22, want - th)) + gauss(r, 0.02);
    let da = Math.sin(th) * o.step, dh = Math.cos(th) * o.step;
    // colgando, la S: se mece de costado de a poco
    const dw = out ? (wob += gauss(r, 0.04) + kick * 0.01, Math.sin(wob) * o.sway * 0.08) : 0;
    const to = (): [number, number, number] => [
      cx + H[0] * (a + da) + up[0] * (h + dh) + S[0] * (w + dw),
      cy + H[1] * (a + da) + up[1] * (h + dh) + S[1] * (w + dw),
      Math.max(zMin, cz + H[2] * (a + da) + S[2] * (w + dw)),
    ];
    let [nx, ny, nz] = to();
    if (segmentHitsAny3(x, y, z, nx, ny, nz, ctx.solids, o.clear)) {
      // sobre la tierra todavía: se tiende en vez de bajar; colgando, se detiene donde topa
      if (out) break;
      th = Math.PI / 2; da = o.step; dh = 0;
      [nx, ny, nz] = to();
      if (segmentHitsAny3(x, y, z, nx, ny, nz, ctx.solids, o.clear)) break;
    }
    a += da; h += dh; w += dw; used += o.step;
    const u = Math.min(1, used / o.len);
    node = b.node(nx, ny, node, o.birth[0] + (o.birth[1] - o.birth[0]) * u, o.radius(u), o.tone ?? 0, nz);
    nodes.push(node);
    x = nx; y = ny; z = nz;
  }
  return { root, nodes };
}
