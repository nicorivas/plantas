/* Las suculentas en 3D: la hoja carnosa como un cuerpo con grosor, por instancias.
 *
 * El 2D pinta una hoja carnosa como una imagen plana que sabe qué cara muestra (arriba, canto o
 * quilla: `leaves/fleshy.ts`). Aquí la hoja es una malla: la silueta del genoma (`profile` y
 * `aspect`) a lo largo, una sección con la cara de arriba casi plana y la de abajo con quilla, y
 * un grosor `thick` veces el ancho (referencias/cactus-y-suculentas.md §4, arquitectura-3d.md §8).
 * La luz hace el resto: la cara de arriba de las de atrás, la quilla de las de adelante, el canto
 * de las de los costados. Los acentos (pruina, punta roja, borde del jade, ventanas, bandas de la
 * Haworthia, manchas del aloe) van en el sombreador, por la posición en la hoja.
 *
 * Cada hoja se orienta con la física (`LeafModel.tip` y `.normal`, que parten de la pose 3D que
 * da la especie), igual que las hojas planas. Lo demás de la planta (el eje, el tallo del jade,
 * las colas, la vara floral, las flores) lo dibuja el dibujo de omisión, sin sus hojas.
 *
 * Lo que se arma es puro (sin three.js) y se prueba en node; `FleshyPart` lo sube.
 */

import {
  BufferAttribute, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, MeshDepthMaterial, MeshLambertMaterial, RGBADepthPacking,
  type IUniform, type Material, type WebGLProgramParametersWithUniforms, Color,
} from "three";
import { type Fleshy, fleshTone } from "../leaves/fleshy";
import { type Box, penetration3 } from "../core/geom";
import type { LeafSpec } from "../leaves/spec";
import type { PlantView } from "../plant";
import type { Skeleton } from "../skeleton";
import { linearRGB } from "./light";
import { withSun } from "./materials";
import { PlantMesh } from "./plant3d";
import type { BuildContext3D, Frame3D, Part3D } from "./registry";

/** La malla unitaria de una hoja carnosa: x a lo largo (0 a 1), y a lo ancho, z hacia la cara de arriba. */
export interface FleshyLeafMesh {
  position: Float32Array;
  normal: Float32Array;
  /** (u a lo largo, s de −1 a 1 a lo ancho, cara: 1 arriba, −1 abajo). */
  uvs: Float32Array;
  index: Uint32Array;
}

/** El ancho relativo del genoma en u (0 a 1), de su `profile`, con 1 en lo más ancho. */
export function profileAt(spec: LeafSpec, u: number): number {
  const P = (spec as { profile?: readonly (readonly number[])[] }).profile;
  if (!P || P.length < 2) return Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, u))), 0.7);
  if (u <= P[0][0]) return P[0][1];
  for (let k = 1; k < P.length; k++) {
    if (u <= P[k][0]) {
      const a = P[k - 1], b = P[k], f = (u - a[0]) / Math.max(1e-6, b[0] - a[0]);
      // un paso suave entre puntos: la silueta sin quiebres
      const g = f * f * (3 - 2 * f);
      return Math.max(0, a[1] + (b[1] - a[1]) * g);
    }
  }
  return P[P.length - 1][1];
}

/**
 * La hoja carnosa unitaria: anillos a lo largo, `around` vértices por sección. La sección: arriba
 * casi plana (una cuarta parte del grosor) y abajo con quilla (lo demás); una perla o una hoja de
 * cola de burro, redondas (`round`). El ancho y el grosor van con la silueta del genoma, y la
 * punta y la base se cierran.
 */
export function fleshyLeafMesh(spec: LeafSpec, rings = 14, around = 12): FleshyLeafMesh {
  const F: Fleshy = spec.fleshy ?? { thick: 0.4 };
  const aspect = spec.aspect, thick = F.thick;
  const round = thick >= 0.7;
  const top = round ? 0.5 : 0.28, keel = 1 - top;
  const P: number[] = [], U: number[] = [], I: number[] = [];
  for (let j = 0; j <= rings; j++) {
    // más anillos cerca de la punta y de la base, donde la silueta cambia rápido
    const t = j / rings, u = 0.5 - 0.5 * Math.cos(Math.PI * t);
    const w = profileAt(spec, u);
    const hw = 0.5 * aspect * w, T = thick * aspect * w;
    for (let q = 0; q < around; q++) {
      const th = (q / around) * Math.PI * 2, c = Math.cos(th), s = Math.sin(th);
      const up = s >= 0;
      // la quilla: más aguda que un semicírculo, salvo en las redondas
      const zz = up ? top * T * s : -keel * T * Math.pow(-s, round ? 1 : 0.75);
      // la cara de arriba, apenas cóncava al medio (una canaleta)
      const dip = up && !round ? -0.25 * top * T * (1 - c * c) : 0;
      P.push(u, hw * c, zz + dip);
      U.push(u, c, up ? 1 : -1);
    }
  }
  const tipBase = P.length / 3;
  P.push(0, 0, 0); U.push(0, 0, 0);
  P.push(1, 0, 0); U.push(1, 0, 1);
  for (let j = 0; j < rings; j++) for (let q = 0; q < around; q++) {
    const a = j * around + q, b = j * around + ((q + 1) % around), c = a + around, d = b + around;
    // el frente hacia afuera (en coordenadas de página, como todo lo que se arma)
    I.push(a, b, c, b, d, c);
  }
  for (let q = 0; q < around; q++) {
    I.push(tipBase, (q + 1) % around, q);
    const o = rings * around;
    I.push(tipBase + 1, o + q, o + ((q + 1) % around));
  }
  const position = Float32Array.from(P), index = Uint32Array.from(I);
  return { position, normal: smoothNormals(position, index), uvs: Float32Array.from(U), index };
}

/** Normales por vértice, el promedio de las caras (con su área), hacia afuera. */
function smoothNormals(P: Float32Array, I: Uint32Array): Float32Array {
  const N = new Float32Array(P.length);
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3;
    const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2];
    const vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const k of [a, b, c]) { N[k] += nx; N[k + 1] += ny; N[k + 2] += nz; }
  }
  for (let k = 0; k < N.length; k += 3) {
    const m = Math.hypot(N[k], N[k + 1], N[k + 2]) || 1;
    N[k] /= m; N[k + 1] /= m; N[k + 2] /= m;
  }
  return N;
}

/** Los acentos de un genoma carnoso, para el sombreador: (pruina, punta, borde, bandas) y (ventana, manchas, espina, _). */
export function fleshyAccents(spec: LeafSpec): { a: [number, number, number, number]; b: [number, number, number, number] } {
  const F: Fleshy = spec.fleshy ?? { thick: 0.4 };
  const win = F.window === "tip" ? 1 : F.window === "moon" ? 2 : F.window === "top" ? 3 : 0;
  return { a: [F.bloom ?? 0, F.blush ?? 0, F.rim ?? 0, F.bands ?? 0], b: [win, F.spots ?? 0, F.spine ?? 0, 0] };
}

/** Las instancias de las hojas de una planta: base, largo, punta, normal, color y curva. */
export interface FleshyInstances {
  count: number;
  base: Float32Array;
  tip: Float32Array;
  norm: Float32Array;
  /** Color (lineal) y semilla de la hoja. */
  tint: Float32Array;
  /** (curva del nervio, ancho, vejez, cuánto grosor y curva caben: 1 todo, 0 la lámina probada). */
  shape: Float32Array;
}

export function buildFleshyInstances(sk: Skeleton, colors: readonly string[], toRGB: (c: string) => ArrayLike<number>): FleshyInstances {
  const S = sk.leaves, n = S.count;
  const I: FleshyInstances = {
    count: n, base: new Float32Array(n * 4), tip: new Float32Array(n * 3), norm: new Float32Array(n * 3),
    tint: new Float32Array(n * 4), shape: new Float32Array(n * 4),
  };
  for (let i = 0; i < n; i++) {
    const c = toRGB(colors[i] ?? "#7fa7b6");
    I.tint[i * 4] = c[0]; I.tint[i * 4 + 1] = c[1]; I.tint[i * 4 + 2] = c[2];
    I.tint[i * 4 + 3] = ((i * 0.618034) % 1);
    // la curva: el 2D la guarda con el signo del lado de la pantalla hacia el que apunta la hoja
    // (para una planta que crece hacia arriba, el de la x de la punta); aquí importa si cae o sube
    const curl = Number.isNaN(S.curl[i]) ? 0 : S.curl[i], tx = S.tip[i * 3];
    I.shape[i * 4] = Math.abs(tx) > 0.05 && !Number.isNaN(tx) ? curl * Math.sign(tx) : Math.abs(curl);
    // el ancho del genoma: el 3D dibuja el grosor de verdad, así que no usa el ancho que la especie
    // agranda para el 2D (de canto); una hoja sin pose sí lo usa
    I.shape[i * 4 + 1] = Number.isNaN(tx) ? S.width[i] : 1; I.shape[i * 4 + 2] = S.age[i]; I.shape[i * 4 + 3] = 1;
  }
  return I;
}

/**
 * La sección de la hoja unitaria por anillo, para ceñirla a los sólidos en la CPU: u, medio ancho,
 * lo que sube la cara de arriba y lo que baja la quilla (negativo).
 */
export interface FleshySection { u: Float32Array; hw: Float32Array; top: Float32Array; keel: Float32Array }

export function fleshySection(M: FleshyLeafMesh, rings = 14, around = 12): FleshySection {
  const n = rings + 1, S: FleshySection = { u: new Float32Array(n), hw: new Float32Array(n), top: new Float32Array(n), keel: new Float32Array(n) };
  for (let j = 0; j < n; j++) {
    let hw = 0, top = 0, keel = 0;
    for (let q = 0; q < around; q++) {
      const o = (j * around + q) * 3;
      hw = Math.max(hw, Math.abs(M.position[o + 1])); top = Math.max(top, M.position[o + 2]); keel = Math.min(keel, M.position[o + 2]);
    }
    S.u[j] = M.position[j * around * 3]; S.hw[j] = hw; S.top[j] = top; S.keel[j] = keel;
  }
  return S;
}

/**
 * Ciñe cada hoja a los sólidos: la física prueba la hoja como una lámina recta (sus sondas van en
 * el plano de la punta y el ancho), pero el 3D le dibuja grosor y la curva del nervio, que la
 * sacan de ese plano. Una hoja de agave casi horizontal sobre una repisa caía 11 px dentro de
 * ella (ARQUITECTURA-3D.md §1: el dibujo no agranda lo que la física probó). Donde el grosor o la
 * curva entrarían en un sólido, se achatan (`shape.w`, de 1 a lo justo) hacia el plano probado;
 * lo demás no cambia. Los maceteros (glyph −2) no cuentan: los dibuja el mismo lienzo.
 */
export function fitFleshy(I: FleshyInstances, sec: FleshySection, solids: readonly (Box & { glyph?: number })[] | undefined) {
  const n = I.count;
  for (let i = 0; i < n; i++) I.shape[i * 4 + 3] = 1;
  if (!solids || !solids.length || !n) return;
  // los sólidos cerca de la planta (casi siempre uno o dos)
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < n; i++) {
    const L = I.base[i * 4 + 3];
    if (L <= 0) continue;
    x0 = Math.min(x0, I.base[i * 4] - L); x1 = Math.max(x1, I.base[i * 4] + L);
    y0 = Math.min(y0, I.base[i * 4 + 1] - L); y1 = Math.max(y1, I.base[i * 4 + 1] + L);
  }
  const near = solids.filter((b) => b.glyph !== -2 && b.x < x1 && b.x + b.w > x0 && b.y < y1 && b.y + b.h > y0);
  if (!near.length) return;
  const J = sec.u.length;
  for (let i = 0; i < n; i++) {
    const i4 = i * 4, i3 = i * 3, L = I.base[i4 + 3];
    if (L <= 0) continue;
    const bx = I.base[i4], by = I.base[i4 + 1], bz = I.base[i4 + 2];
    let cand = false;
    for (const b of near) if (b.x < bx + L && b.x + b.w > bx - L && b.y < by + L && b.y + b.h > by - L) { cand = true; break; }
    if (!cand) continue;
    // el marco del sombreador (fleshyPose)
    let tx = I.tip[i3], ty = I.tip[i3 + 1], tz = I.tip[i3 + 2];
    const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
    let nx = I.norm[i3], ny = I.norm[i3 + 1], nz = I.norm[i3 + 2];
    const dn = nx * tx + ny * ty + nz * tz; nx -= dn * tx; ny -= dn * ty; nz -= dn * tz;
    const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
    const wx = ny * tz - nz * ty, wy = nz * tx - nx * tz, wz = nx * ty - ny * tx;
    const ws = I.shape[i4 + 1], c = I.shape[i4];
    const deepest = (k: number) => {
      let worst = 0;
      for (let j = 1; j < J; j++) {
        const u = sec.u[j], bend = -c * u * u * 0.5;
        const ax = bx + tx * u * L, ay = by + ty * u * L, az = bz + tz * u * L;
        const hw = sec.hw[j] * ws * L;
        // los dos bordes (en el plano probado) y la cara de arriba y la quilla, con la curva
        for (const [s, o] of [[hw, bend], [-hw, bend], [0, sec.top[j] * ws + bend], [0, sec.keel[j] * ws + bend]] as const) {
          const off = o * k * L;
          const x = ax + wx * s + nx * off, y = ay + wy * s + ny * off, z = az + wz * s + nz * off;
          for (const b of near) worst = Math.max(worst, penetration3(x, y, z, b, 0));
        }
      }
      return worst;
    };
    const full = deepest(1);
    if (full <= 0) continue;
    // lo más que se puede dejar sin entrar más que la hoja plana (que es lo que la física probó)
    const flat = deepest(0) + 0.05;
    let lo = 0, hi = 1;
    for (let it = 0; it < 6; it++) { const m = (lo + hi) / 2; if (deepest(m) <= flat) lo = m; else hi = m; }
    I.shape[i4 + 3] = lo;
  }
}

/** Lo de cada cuadro: dónde está la base (y cuánto creció) y hacia dónde apunta, de la física. */
export function updateFleshyInstances(I: FleshyInstances, v: PlantView, time: number) {
  const S = v.sk.leaves, M = v.leaves, B = v.bend, g = v.opening;
  for (let i = 0; i < I.count; i++) {
    const k = S.node[i], i4 = i * 4, i3 = i * 3;
    let s = Math.min(1, Math.max(0, (g - S.birth[i]) / 0.12));
    const regrown = (time - M.bornAt[i]) / 2.5;
    if (regrown < 1) s *= Math.max(0, regrown);
    if (!M.attached[i]) s = 0;
    I.base[i4] = B.x[k]; I.base[i4 + 1] = B.y[k]; I.base[i4 + 2] = B.z[k]; I.base[i4 + 3] = S.length[i] * s * M.shown[i];
    I.tip[i3] = M.tip[i3]; I.tip[i3 + 1] = M.tip[i3 + 1]; I.tip[i3 + 2] = M.tip[i3 + 2];
    I.norm[i3] = M.normal[i3]; I.norm[i3 + 1] = M.normal[i3 + 1]; I.norm[i3 + 2] = M.normal[i3 + 2];
  }
}

/** ¿Es una planta de hojas carnosas (y no un cactus)? */
export const isFleshy = (v: PlantView) => !!v.look.leaf.fleshy && !(v.look.body && v.sk.body);

/* ─── el dibujo ─────────────────────────────────────────────────────────────── */

interface FleshyUniforms {
  [k: string]: IUniform;
  uAlpha: IUniform<number>;
  uAccA: IUniform<number[]>;
  uAccB: IUniform<number[]>;
  uBloomC: IUniform<Color>;
  uBlushC: IUniform<Color>;
  uRimC: IUniform<Color>;
  uWinC: IUniform<Color>;
  uSpotC: IUniform<Color>;
}

const VERT_PARS = /* glsl */ `
attribute vec3 aUV;
attribute vec4 aBase;
attribute vec3 aTip;
attribute vec3 aNorm;
attribute vec4 aTint;
attribute vec4 aShape;
varying vec3 vUV;
varying vec4 vTint;
varying float vAge;
void fleshyPose(out vec3 pos, out vec3 nrm) {
  vec3 t = normalize(aTip), n = normalize(aNorm - dot(aNorm, t) * t), w = cross(n, t);
  float L = aBase.w, ws = aShape.y;
  // la curva del nervio: con aShape.x > 0 la punta cae (se aleja de la cara de arriba)
  // k: cuánto grosor y curva caben sin entrar en un sólido (fitFleshy); 1 casi siempre
  float k = aShape.w, c = aShape.x * k;
  float u = position.x, bend = -c * u * u * 0.5;
  vec3 p = vec3(u, position.y * ws, position.z * ws * k + bend);
  pos = aBase.xyz + (t * p.x + w * p.y + n * p.z) * L;
  // la normal: la escala del ancho y el corte de la curva (z += b(u)) por la inversa transpuesta
  vec3 nl = normalize(vec3(normal.x, normal.y / max(ws, 0.3), normal.z / max(ws * k, 0.3)));
  nl = normalize(vec3(nl.x + c * u * nl.z, nl.y, nl.z));
  nrm = t * nl.x + w * nl.y + n * nl.z;
}
`;

const FRAG_PARS = /* glsl */ `
uniform float uAlpha;
uniform vec4 uAccA;
uniform vec4 uAccB;
uniform vec3 uBloomC, uBlushC, uRimC, uWinC, uSpotC;
varying vec3 vUV;
varying vec4 vTint;
varying float vAge;
float hash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float dither(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
vec3 fleshyColor() {
  float u = vUV.x, s = vUV.y, up = vUV.z;
  vec3 c = vTint.rgb;
  // la pruina: un velo claro, más denso abajo y en la base
  c = mix(c, uBloomC, uAccA.x * (0.32 + 0.33 * (1.0 - u)) * (up > 0.0 ? 0.8 : 1.0));
  // la punta roja, más en las viejas, y un poco por el borde
  float tipR = smoothstep(0.72, 1.0, u) + 0.2 * smoothstep(0.88, 1.0, abs(s)) * smoothstep(0.5, 0.9, u);
  c = mix(c, uBlushC, clamp(uAccA.y * tipR * (0.35 + 0.5 * vAge), 0.0, 1.0));
  // el borde rojo del jade
  c = mix(c, uRimC, uAccA.z > 0.0 ? smoothstep(0.82, 0.97, abs(s)) * smoothstep(0.2, 0.5, u) * 0.85 : 0.0);
  // las bandas de tubérculos blancos de la Haworthia, en la quilla
  if (uAccA.w > 0.0 && up < 0.0) {
    float b = fract(u / uAccA.w + vTint.a * 3.0);
    c = mix(c, uSpotC, smoothstep(0.62, 0.72, b) * (1.0 - smoothstep(0.86, 0.96, b)) * smoothstep(0.05, 0.2, u) * 0.85);
  }
  // las manchas claras del aloe
  if (uAccB.y > 0.0) {
    vec2 q = vec2(u * 14.0, s * 3.0 + up * 7.0 + vTint.a * 31.0);
    float h = hash2(floor(q));
    float d = length(fract(q) - 0.5);
    c = mix(c, uSpotC, step(h, 0.22 * min(1.0, uAccB.y / 4.0) * (1.4 - vAge)) * smoothstep(0.32, 0.18, d) * 0.8);
  }
  // las ventanas translúcidas: la punta de la cooperi, la media luna de la perla, el techo del Lithops
  if (uAccB.x > 0.5 && up > 0.0) {
    float win = uAccB.x < 1.5 ? smoothstep(0.62, 0.86, u) * (1.0 - smoothstep(0.7, 1.0, abs(s)))
      : uAccB.x < 2.5 ? (1.0 - smoothstep(0.06, 0.16, abs(s))) * smoothstep(0.15, 0.3, u) * (1.0 - smoothstep(0.82, 0.95, u))
      : smoothstep(0.72, 0.92, u);
    c = mix(c, uWinC, win * 0.8);
  }
  return c;
}
`;

function patch(s: WebGLProgramParametersWithUniforms, U: FleshyUniforms, depth: boolean) {
  Object.assign(s.uniforms, U);
  s.vertexShader = s.vertexShader
    .replace("#include <common>", `#include <common>\n${VERT_PARS}`)
    .replace("#include <begin_vertex>", depth
      ? "vec3 transformed, fnrm; fleshyPose(transformed, fnrm);"
      : "vec3 transformed = fpos;");
  if (!depth) {
    s.vertexShader = s.vertexShader.replace("#include <beginnormal_vertex>",
      "vec3 fpos, fnrm; fleshyPose(fpos, fnrm); vec3 objectNormal = fnrm; vUV = aUV; vTint = aTint; vAge = aShape.z;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\n${FRAG_PARS}`)
      .replace("#include <color_fragment>", "diffuseColor.rgb = fleshyColor();\nif (dither(gl_FragCoord.xy) > uAlpha) discard;");
  }
}

function fleshyMaterials(U: FleshyUniforms) {
  const m = withSun(new MeshLambertMaterial({ color: 0xffffff }));
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { patch(s, U, false); prev.call(m, s, r); };
  const key = m.customProgramCacheKey.bind(m);
  m.customProgramCacheKey = () => key() + "|carnosa";
  const d = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
  d.onBeforeCompile = (s) => patch(s, U, true);
  d.customProgramCacheKey = () => "carnosa-sombra";
  return { material: m, depth: d };
}

const tone = (c: string) => new Color().setRGB(...(linearRGB(c) as [number, number, number]));

/** Una planta sin sus hojas: lo que dibuja el dibujo de omisión (eje, tallos, colas, vara, flores). */
function withoutLeaves(v: PlantView): PlantView {
  return { ...v, sk: { ...v.sk, leaves: { ...v.sk.leaves, count: 0 } } };
}

/** Una suculenta: sus tallos y flores con el dibujo de omisión, y sus hojas carnosas por instancias. */
export class FleshyPart implements Part3D {
  readonly object = new Group();
  private inner: PlantMesh | null = null;
  private I: FleshyInstances;
  private geo: InstancedBufferGeometry;
  private U: FleshyUniforms;
  private mats: Material[] = [];
  private sec: FleshySection;

  constructor(v: PlantView, ctx: BuildContext3D) {
    this.object.name = "suculenta";
    const bare = withoutLeaves(v);
    if (v.sk.count > 1 || v.sk.flowers.count > 0) {
      this.inner = new PlantMesh(bare, ctx);
      this.object.add(this.inner.object);
    }
    const spec = v.look.leaf, F = spec.fleshy ?? { thick: 0.4 }, p = v.palette, T = F.tones ?? {};
    const acc = fleshyAccents(spec);
    this.U = {
      uAlpha: { value: 1 }, uAccA: { value: acc.a }, uAccB: { value: acc.b },
      uBloomC: { value: tone(fleshTone(p, T.bloom ?? "bloom")) },
      uBlushC: { value: tone(fleshTone(p, T.blush ?? (spec.name === "jade" ? "jadeRim" : "blush"))) },
      uRimC: { value: tone(fleshTone(p, T.rim ?? "jadeRim")) },
      uWinC: { value: tone(fleshTone(p, T.window ?? "window")) },
      uSpotC: { value: tone(fleshTone(p, T.spot ?? (F.bands ? "spot" : "spot"))) },
    };
    const M = fleshyLeafMesh(spec);
    this.sec = fleshySection(M);
    this.I = buildFleshyInstances(v.sk, v.leaves.colors as string[], linearRGB);
    const g = (this.geo = new InstancedBufferGeometry());
    g.setAttribute("position", new BufferAttribute(M.position, 3));
    g.setAttribute("normal", new BufferAttribute(M.normal, 3));
    g.setAttribute("aUV", new BufferAttribute(M.uvs, 3));
    g.setIndex(new BufferAttribute(M.index, 1));
    const at = (name: string, arr: Float32Array, size: number, dynamic: boolean) => {
      const a = new InstancedBufferAttribute(arr, size);
      if (dynamic) a.setUsage(35048); // DYNAMIC_DRAW
      g.setAttribute(name, a);
    };
    at("aBase", this.I.base, 4, true); at("aTip", this.I.tip, 3, true); at("aNorm", this.I.norm, 3, true);
    at("aTint", this.I.tint, 4, false); at("aShape", this.I.shape, 4, true);
    g.instanceCount = this.I.count;
    const { material, depth } = fleshyMaterials(this.U);
    this.mats.push(material, depth);
    const m = new Mesh(g, material);
    m.customDepthMaterial = depth;
    m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
    if (this.I.count) this.object.add(m);
  }

  update(v: PlantView, f: Frame3D) {
    this.inner?.update(withoutLeaves(v), f);
    updateFleshyInstances(this.I, v, f.time);
    fitFleshy(this.I, this.sec, f.solids);
    for (const n of ["aBase", "aTip", "aNorm", "aShape"]) (this.geo.getAttribute(n) as InstancedBufferAttribute).needsUpdate = true;
    this.U.uAlpha.value = v.alpha;
  }

  dispose() {
    this.inner?.dispose();
    this.geo.dispose();
    for (const m of this.mats) m.dispose();
    this.object.removeFromParent();
  }
}
