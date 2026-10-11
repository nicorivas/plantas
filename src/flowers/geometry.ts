/* La forma de una flor en el espacio: dónde va cada pieza y qué superficie tiene. Es la misma cuenta
 * que hace el sombreador (`render3d/petalmat.ts`), escrita en TS para probarla en node, para saber
 * cuánto ocupa una cabeza (su esfera de choque), para medir la penetración y para pintar la flor
 * entera en una tarjeta de lejos.
 *
 * Una pieza vive en el marco de su flor: ρ̂ (hacia afuera, su azimut), τ̂ = â × ρ̂ (a lo ancho) y â
 * (el eje de la flor). Su nervio es un meridiano que sale del receptáculo a radio `r0` y altura
 * `h0`, con el ángulo con el eje α(s) = α_base + curva·s + reflejo·smoothstep(0,35; 1; s). A lo
 * ancho, una pieza libre se abre en línea recta (con taza y ondas); una soldada, en un arco
 * alrededor del eje: sus `sectors` piezas cierran la vuelta. Entre las dos, se mezclan en el largo
 * en que termina el tubo (`fuse`). Así salen la corola libre, la campana, el embudo, el tubo, la
 * lígula, el disco (una pieza soldada de una vuelta entera, abierta en plano) y el espádice.
 */

import { type Vec3, cross, dot, norm } from "../core/quat";
import { rng } from "../core/rng";
import { type FlowerStage } from "./phenology";
import { type Fate, type FlowerSpec, FATES, FLOWER_DEFAULTS, budCurl, budLength, whorlFate } from "./spec";

/** Una pieza de una flor ya puesta: lo que va a cada instancia. Largos en px, ángulos en radianes. */
export interface Piece {
  /** El verticilo y su índice en él. */
  whorl: number;
  k: number;
  /** Hacia afuera (su azimut) y el eje de la flor, unitarios, en reposo (página). */
  rho: Vec3;
  axis: Vec3;
  r0: number;
  h0: number;
  L: number;
  /** El medio ancho de su caja a lo ancho, en px (la silueta va en el atlas). */
  halfW: number;
  aBud: number;
  aOpen: number;
  aWilt: number;
  curl: number;
  reflex: number;
  cup: number;
  wave: number;
  waves: number;
  /** Cuántas piezas cierran el tubo (0: libre) y hasta qué fracción del largo llega. */
  sectors: number;
  fuse: number;
  budLen: number;
  budCurl: number;
  /** Grosor en px. */
  thick: number;
  fate: number;
  /** 0 una pieza, 1 un disco (su dibujo cambia con la apertura, de afuera hacia adentro). */
  kind: number;
}

export const FATE_CODE: Record<Fate, number> = { never: 0, drop: 1, wither: 2, curl: 3, open: 4 };
export { FATES };

/** Pasos del meridiano (igual en el sombreador). */
export const MERIDIAN_STEPS = 8;

const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** Lo que la etapa le hace a una pieza: largo, radio, ángulo de la base y curva de este momento. */
export interface PieceNow { L: number; r0: number; ab: number; curl: number; reflex: number; cup?: number; alpha: number }

export function pieceNow(P: Piece, s: FlowerStage, out: PieceNow = { L: 0, r0: 0, ab: 0, curl: 0, reflex: 0, alpha: 1 }): PieceNow {
  const e = s.e, w = s.w;
  // el botón crece desde un cuarto de su tamaño
  const g = 0.25 + 0.75 * s.grow;
  let L = P.L * g * (P.budLen + (1 - P.budLen) * e);
  let ab = P.aBud + (P.aOpen - P.aBud) * e + w * P.aWilt;
  let curl = P.curl - (1 - e) * P.budCurl;
  let alpha = s.grow > 0 || e > 0 ? 1 : 0;
  switch (P.fate) {
    case 1: alpha *= 1 - sstep(0.55, 1, w); break; // se suelta: se abre más y se va
    case 2: L *= 1 - 0.3 * w; curl -= 0.9 * w; break; // se marchita pegada
    case 3: L *= 1 - 0.2 * w; curl -= 1.6 * w; break; // se enrolla
    case 4: alpha *= 1 - sstep(0.3, 0.9, e); ab += 0.8 * e; break; // cae al abrir
  }
  // el reflejo de la punta llega al abrir: en el botón la punta va cerrada
  // en el botón los pétalos se envuelven unos a otros: más taza cuanto más cerrados
  out.L = L; out.r0 = P.r0 * (0.6 + 0.4 * e) * g; out.ab = ab; out.curl = curl; out.reflex = P.reflex * e; out.alpha = alpha;
  out.cup = P.cup + (1 - e) * P.budCurl * 1.2;
  return out;
}

/**
 * El punto (v, u) de la pieza en el marco de su flor: v de 0 (la base) a 1 (la punta), u de −1 a
 * 1 (de un borde al otro). Deja (ρ, τ, a) en `out`.
 */
export function piecePoint(P: Piece, n: PieceNow, v: number, u: number, out: number[], e = 1): number[] {
  // el meridiano, por pasos (el punto medio de cada uno)
  let mr = 0, ma = 0;
  const N = MERIDIAN_STEPS, ds = v / N;
  for (let i = 0; i < N; i++) {
    const s = (i + 0.5) * ds, a = n.ab + n.curl * s + n.reflex * sstep(0.35, 1, s);
    mr += Math.sin(a) * ds * n.L; ma += Math.cos(a) * ds * n.L;
  }
  const av = n.ab + n.curl * v + n.reflex * sstep(0.35, 1, v);
  const R = n.r0 + mr, H = P.h0 + ma;
  // libre: en línea a lo ancho, con taza y ondas por la normal del meridiano
  // en el botón las piezas que crecen van arrugadas, más angostas
  const hw = P.halfW * (n.L / Math.max(1e-6, P.L)) * (P.budLen < 0.999 ? 0.45 + 0.55 * e : 1);
  const bump = hw * u * u * (0.5 * (n.cup ?? P.cup) + P.wave * e * Math.sin(2 * Math.PI * P.waves * v + 1.7 * (P.k % 7)));
  const nr = -Math.cos(av), na = Math.sin(av);
  let fr = R + bump * nr, ft = u * hw, fa = H + bump * na;
  if (P.sectors > 0 && P.fuse > 0) {
    // soldada: un arco alrededor del eje (cada pieza cubre su sector, con un poco de traslape)
    const phi = u * (Math.PI / P.sectors) * 1.04;
    const sr = R * Math.cos(phi), st = R * Math.sin(phi);
    const f = P.fuse >= 1 ? 1 : 1 - sstep(P.fuse - 0.07, P.fuse + 0.07, v);
    fr += (sr - fr) * f; ft += (st - ft) * f; fa += (H - fa) * f;
  }
  out[0] = fr; out[1] = ft; out[2] = fa;
  return out;
}

/** Lleva (ρ, τ, a) a la página: el desplazamiento desde el nodo de la flor, en reposo. */
export function toPage(P: Piece, l: readonly number[], out: number[]): number[] {
  const A = P.axis, Rh = P.rho;
  // τ̂ = â × ρ̂
  const tx = A[1] * Rh[2] - A[2] * Rh[1], ty = A[2] * Rh[0] - A[0] * Rh[2], tz = A[0] * Rh[1] - A[1] * Rh[0];
  out[0] = l[0] * Rh[0] + l[1] * tx + l[2] * A[0];
  out[1] = l[0] * Rh[1] + l[1] * ty + l[2] * A[1];
  out[2] = l[0] * Rh[2] + l[1] * tz + l[2] * A[2];
  return out;
}

/**
 * El marco de una flor: su eje y la referencia dorsal (lo de arriba de la flor, perpendicular al
 * eje: hacia donde apunta el labio de arriba de una zigomorfa). Arriba en la página es −y. Una flor
 * que mira de costado (una orquídea) tiene lo dorsal arriba; una que mira arriba o abajo, hacia la
 * pared: es su lado de atrás (la espata detrás del espádice, el labio de abajo de una dedalera
 * hacia quien mira). Entre las dos, se mezclan.
 */
export function flowerFrame(axis: Vec3): { A: Vec3; B: Vec3; C: Vec3 } {
  const A = norm(axis);
  const vert = Math.abs(A[1]);
  const ref: Vec3 = [0, -(1 - vert), -vert];
  const d = dot(ref, A);
  let B: Vec3 = [ref[0] - d * A[0], ref[1] - d * A[1], ref[2] - d * A[2]];
  if (Math.hypot(B[0], B[1], B[2]) < 1e-4) B = [1, 0, 0];
  B = norm(B);
  return { A, B, C: cross(A, B) };
}

const GOLDEN = Math.PI * (3 - Math.sqrt(5));

/** En cuántos cuartos va una pieza que da la vuelta entera. */
export const RING_SECTORS = 4;

/**
 * Pone las piezas de una flor de tamaño `size` (px) con eje `axis` (página, unitario). `seed` da
 * la variación de cada pieza (ninguna flor es idéntica a otra: Infinigen deja un 25 % propio).
 */
export function layoutFlower(spec: FlowerSpec, size: number, axis: Vec3, seed: number): Piece[] {
  const { A, B, C } = flowerFrame(axis);
  const r = rng(seed);
  const g = () => r() + r() + r() - 1.5;
  const out: Piece[] = [];
  let theta = 0;
  const spin = r() * Math.PI * 2;
  spec.whorls.forEach((W, wi) => {
    const n = Math.max(1, Math.round(W.count));
    const zy = W.zygo;
    theta += W.turn ?? (wi === 0 ? (zy ? 0 : spin) : Math.PI / n);
    const p = W.petal, jit = W.jitter ?? 0.06;
    const rows = Math.max(1, W.rows ?? 1);
    const fused = (W.fuse ?? 0) > 0;
    // una pieza que da la vuelta entera (un disco, un espádice, un pistilo) va en cuatro cuartos:
    // la malla de cada pieza tiene pocos tramos a lo ancho y una vuelta en cuatro sería un cuadrado
    const ring = fused && n === 1 && (W.fuse ?? 0) >= 1;
    const sectors = ring ? RING_SECTORS : fused ? n : 0;
    const count = ring ? RING_SECTORS : n;
    for (let k = 0; k < count; k++) {
      const row = W.spiral ? Math.min(rows - 1, Math.floor((k * rows) / n)) : 0;
      const inner = rows > 1 ? row / (rows - 1) : 0;
      const az = W.spiral ? theta + k * GOLDEN : theta + (k * 2 * Math.PI) / count;
      const c = Math.cos(az), s = Math.sin(az);
      const rho: Vec3 = [c * B[0] + s * C[0], c * B[1] + s * C[1], c * B[2] + s * C[2]];
      const lz = (zy?.length?.[k] ?? 1) * (1 + jit * g()) * (1 - 0.35 * inner);
      const L = W.length * size * lz;
      const za = (zy?.angle?.[k] ?? 0) + jit * 0.5 * g();
      const open = W.angle[1] + za - (W.angle[1] - 0.3) * 0.55 * inner;
      const aBud = W.angle[0];
      const halfW = Math.max(0.3, (p.aspect / 2) * L);
      const piece: Piece = {
        whorl: wi, k, rho, axis: A,
        r0: (W.radius ?? 0.06) * size * (1 - 0.6 * inner), h0: (W.height ?? 0) * size + 0.15 * inner * size, L, halfW,
        aBud, aOpen: open, aWilt: W.angle[2] ?? 0.4,
        curl: (p.curl ?? 0.1) * (1 + jit * g()), reflex: p.reflex ?? 0, cup: p.cup ?? 0.35, wave: p.wave ?? 0, waves: p.waves ?? 3,
        sectors, fuse: fused ? Math.min(1, W.fuse!) : 0,
        budLen: budLength(W), budCurl: budCurl(W),
        thick: Math.max(0.35, (p.thickness ?? 0.014) * L),
        fate: FATE_CODE[whorlFate(spec, W)], kind: W.organ === "disc" ? 1 : 0,
      };
      // el lóbulo libre de una soldada empieza tan ancho como su sector en la boca del tubo
      if (fused && piece.fuse < 1) {
        const at = piecePoint(piece, { L, r0: piece.r0, ab: open, curl: piece.curl, reflex: piece.reflex, alpha: 1 }, piece.fuse, 0, [0, 0, 0]);
        piece.halfW = Math.max(piece.halfW, (Math.PI / n) * 1.04 * Math.max(0.5, at[0]));
      }
      out.push(piece);
    }
  });
  return out;
}

/** Los tiempos de una flor de esta especie que empieza a abrir en `open`. */
export function flowerTime(spec: FlowerSpec, birth: number, open: number) {
  return {
    birth: Math.min(birth, open), open, dur: spec.open ?? FLOWER_DEFAULTS.open, life: spec.last ?? FLOWER_DEFAULTS.last,
    wilt: spec.wilt ?? FLOWER_DEFAULTS.wilt, period: spec.period ?? FLOWER_DEFAULTS.period,
  };
}

/**
 * Cuánto ocupa la cabeza alrededor de su nodo, en px: lo más lejos que llega una pieza en botón,
 * abierta o marchita (sin el cabeceo del botón, que gira la flor alrededor de su nodo y no la
 * aleja). Es la esfera que la física mantiene libre de todo sólido.
 */
export function headReach(pieces: readonly Piece[]): number {
  let m = 0;
  const l = [0, 0, 0];
  const states: FlowerStage[] = [{ grow: 1, e: 0, w: 0, nod: 0 }, { grow: 1, e: 1, w: 0, nod: 0 }, { grow: 1, e: 1, w: 1, nod: 0 }];
  const now: PieceNow = { L: 0, r0: 0, ab: 0, curl: 0, reflex: 0, alpha: 1 };
  for (const P of pieces) for (const s of states) {
    pieceNow(P, s, now);
    if (now.alpha <= 0) continue;
    for (const v of [0.5, 1]) for (const u of [-1, 0, 1]) {
      piecePoint(P, now, v, u, l, s.e);
      m = Math.max(m, Math.hypot(l[0], l[1], l[2]) + P.thick);
    }
  }
  return m;
}

/** El eje de una flor que no dice el suyo: hacia donde apunta su pedicelo, según cómo mira la especie. */
export function facingAxis(face: FlowerSpec["face"], stalk: Vec3, droop = 0.8): Vec3 {
  const s = norm(stalk);
  switch (face) {
    case "up": return norm([0.2 * s[0], -1, 0.45]);
    // cuelga: entre su pedicelo (hacia afuera) y abajo, según `droop`, y algo hacia quien mira
    case "down": return norm([s[0] * (1 - droop), s[1] * (1 - droop) + droop, s[2] * (1 - droop) + 0.2]);
    case "out": return norm([s[0] * 0.8, -0.25, 0.8]);
    case "viewer": return [0, 0, 1];
    // hacia el sol de la página (light.ts, `toSun`), con algo de su vara
    case "sun": return norm([-0.5 + 0.25 * s[0], -0.62 + 0.2 * s[1], 0.6]);
    default: return norm([0.45 * s[0], 0.45 * s[1] - 0.1, 0.45 * s[2] + 0.95]);
  }
}
