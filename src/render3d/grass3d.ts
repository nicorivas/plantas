/* El pasto como cintas: una hoja de pasto no es un tubo sino una lámina angosta, doblada en V por
 * el nervio, que se arquea hacia donde mira su cara y se tuerce un poco hacia la punta. De frente
 * algunas se ven anchas y otras de canto, y cada una recibe otra luz: esa variedad es la que hace
 * que una mata se lea como pasto (referencias/render-3d.md, el pasto de Ghost of Tsushima).
 *
 * Arma lo mismo que `buildTubes` (los mismos atributos, el mismo sombreador de ramas, que lee la
 * pose de cada nodo), con anillos de tres vértices: borde, nervio, borde. Las cadenas que no son
 * hojas (la vara de una flor) van como medio tubo vuelto hacia quien mira: con la cámara siempre de
 * frente, la mitad de atrás de un tubo no se ve. El material va de dos caras. Puro, se prueba en node.
 */

import type { Skeleton } from "../skeleton";
import { type TubeData, chainsOf, reflect2 } from "./tubes";

export interface BladeData extends TubeData {
  /** La luz que le llega a cada vértice (la base de la mata y lo de atrás, más oscuros). */
  ao: Float32Array;
}

export interface BladeOptions {
  /** El radio más chico que se dibuja. */
  minRadius?: number;
  /** Medio ancho de la hoja en veces el radio del nodo. */
  widthScale?: number;
  /** Cuánto se dobla en V por el nervio (los bordes van hacia atrás `fold` veces el medio ancho). */
  fold?: number;
}

type V3 = [number, number, number];

/** Luz de una vara (lo mismo que una rama de árbol, `BRANCH_LIGHT`). */
const STEM_LIGHT = 0.72;

/**
 * Las cintas y varas de un esqueleto. Una cadena es hoja si el tono de su primer tramo es
 * `from` o más (el pasto: todos; las flores con pasto: el pasto, no las varas).
 */
export function buildBlades(sk: Skeleton, from: number, o: BladeOptions = {}): BladeData {
  const minR = o.minRadius ?? 0.3, ws = o.widthScale ?? 1.8, fold = o.fold ?? 0.35;
  const chains = chainsOf(sk);
  let nv = 0, ni = 0, nr = 0;
  for (const { nodes: c } of chains) { nv += c.length * 3; ni += (c.length - 1) * 12; nr += c.length; }
  const offset = new Float32Array(nv * 3), normal = new Float32Array(nv * 3), nodes = new Float32Array(nv * 3);
  const grow = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), tone = new Float32Array(nv), ao = new Float32Array(nv);
  const index = new Uint32Array(ni);
  const { x, y, z, radius, birth } = sk;
  const P = (i: number): V3 => [x[i], y[i], z[i]];
  // la profundidad de la mata: lo de más atrás recibe menos cielo
  let z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < sk.count; i++) { z0 = Math.min(z0, z[i]); z1 = Math.max(z1, z[i]); }
  const zSpan = Math.max(1, z1 - z0);
  let v = 0, w = 0;
  chains.forEach(({ nodes: c, lateral }, ci) => {
    const blade = sk.tone[c[1]] >= from;
    const T: V3[] = c.map((k, j) => {
      const a = j > 0 ? sub(P(k), P(c[j - 1])) : null;
      const b = j < c.length - 1 ? sub(P(c[j + 1]), P(k)) : null;
      return nrm(a && b ? add(nrm(a), nrm(b)) : (b ?? a)!);
    });
    // la cara de la hoja: hacia donde se arquea (una hoja de pasto se dobla por su eje débil, así
    // que su cara queda en el plano de la curva), girada un poco al azar; la de una vara, de frente
    let N: V3;
    if (blade) {
      const d = sub(P(c[c.length - 1]), P(c[0]));
      const t0 = T[0];
      let f = sub(d, scale(t0, dot(d, t0)));
      if (dot(f, f) < 1e-4) f = perp(t0);
      N = rotateAbout(nrm(f), t0, (hash(ci) - 0.5) * 1.8);
    } else N = perp(T[0]);
    // cuánto se tuerce hasta la punta
    const twist = blade ? (hash(ci + 0.5) - 0.5) * 1.6 : 0;
    const r0 = Math.max(minR, radius[c[1]]);
    const circumference = 2 * Math.PI * r0;
    let along = 0, total = 0;
    for (let j = 1; j < c.length; j++) total += len(sub(P(c[j]), P(c[j - 1])));
    const base = v;
    for (let j = 0; j < c.length; j++) {
      const k = c[j];
      if (j > 0) {
        const x0 = P(c[j - 1]), x1 = P(k);
        N = reflect2(x0, x1, N, T[j - 1], T[j]);
        along += len(sub(x1, x0));
      }
      const t = T[j], u = total > 0 ? along / total : 0;
      // de frente, sin perspectiva: una vara siempre mira a quien mira
      const n = blade ? rotateAbout(N, t, twist * u) : perp(t);
      const s = cross(t, n);
      // el arranque lleva el grosor del primer tramo (la raíz del pasto tiene radio 0)
      const rk = Math.max(minR, j === 0 ? Math.max(radius[c[1]], lateral ? 0 : radius[k]) : radius[k]);
      const half = blade ? rk * ws : rk;
      const a = j === 0 ? k : c[j - 1];
      const rot = j === 0 ? c[1] : k;
      const bornA = birth[a], bornB = j === 0 ? birth[c[1]] : birth[k];
      // la luz: la base de la mata en sombra, la punta al sol; lo de atrás, apagado
      const back = 0.72 + 0.28 * (z[k] - z0) / zSpan;
      const light = blade ? (0.5 + 0.5 * smooth(0, 0.65, u)) * back : STEM_LIGHT;
      for (let q = 0; q < 3; q++) {
        // borde, nervio, borde: en la hoja los bordes van hacia atrás (el doblez en V); en la vara,
        // medio tubo: −s, n, s
        const e = q - 1;
        let ox: number, oy: number, oz: number, nx: number, ny: number, nz: number;
        if (blade) {
          ox = s[0] * e * half - n[0] * Math.abs(e) * half * fold;
          oy = s[1] * e * half - n[1] * Math.abs(e) * half * fold;
          oz = s[2] * e * half - n[2] * Math.abs(e) * half * fold;
          const m = nrm(add(n, scale(s, e * fold)));
          nx = m[0]; ny = m[1]; nz = m[2];
        } else {
          const m: V3 = e === 0 ? n : scale(s, e);
          nx = m[0]; ny = m[1]; nz = m[2];
          ox = m[0] * half; oy = m[1] * half; oz = m[2] * half;
        }
        offset[v * 3] = ox; offset[v * 3 + 1] = oy; offset[v * 3 + 2] = oz;
        normal[v * 3] = nx; normal[v * 3 + 1] = ny; normal[v * 3 + 2] = nz;
        nodes[v * 3] = a; nodes[v * 3 + 1] = k; nodes[v * 3 + 2] = rot;
        grow[v * 3] = bornA; grow[v * 3 + 1] = bornB; grow[v * 3 + 2] = 0;
        uv[v * 2] = q / 2; uv[v * 2 + 1] = along / circumference;
        tone[v] = sk.tone[j === 0 ? c[1] : k];
        ao[v] = light;
        v++;
      }
    }
    for (let j = 0; j < c.length - 1; j++) {
      const a0 = base + j * 3, b0 = a0 + 3;
      for (let q = 0; q < 2; q++) {
        index[w++] = a0 + q; index[w++] = a0 + q + 1; index[w++] = b0 + q;
        index[w++] = a0 + q + 1; index[w++] = b0 + q + 1; index[w++] = b0 + q;
      }
    }
  });
  return { offset, normal, nodes, grow, uv, tone, index, vertices: nv, rings: nr, chains: chains.length, ao };
}

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const scale = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function nrm(a: V3): V3 {
  const l = len(a);
  return l > 1e-9 ? [a[0] / l, a[1] / l, a[2] / l] : [0, -1, 0];
}

/** Lo más hacia quien mira que deja la tangente (como en tubes.ts). */
function perp(t: V3): V3 {
  let u: V3 = [-t[2] * t[0], -t[2] * t[1], 1 - t[2] * t[2]];
  if (len(u) < 1e-3) u = [1 - t[0] * t[0], -t[0] * t[1], -t[0] * t[2]];
  return nrm(u);
}

/** Gira v (perpendicular a k, unitario) un ángulo a alrededor de k. */
function rotateAbout(v: V3, k: V3, a: number): V3 {
  const c = Math.cos(a), s = Math.sin(a), kv = cross(k, v);
  return nrm([v[0] * c + kv[0] * s, v[1] * c + kv[1] * s, v[2] * c + kv[2] * s]);
}

/** Un azar fijo por cadena: la misma mata se arma igual cada vez. */
function hash(i: number) {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function smooth(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
