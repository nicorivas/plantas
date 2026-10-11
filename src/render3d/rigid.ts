/* Partes rígidas: lo que se dibuja de un cuerpo que no se dobla por dentro (un tallo de cactus,
 * una paleta, un eslabón, una hoja carnosa). Cada parte se arma una vez en su reposo, en su
 * propio marco (el origen en su nodo base), y en cada cuadro solo cambia su transformación: dónde
 * está la base, cuánto giró y cuánto creció. Es lo que hace el dibujo 2D de los cuerpos
 * (render/body.ts: cada parte se estampa girada con la cuerda de su eje), llevado a 3D.
 *
 * Las transformaciones van en una textura (dos texeles por parte: (x, y, z, escala) y el
 * cuaternión), como la pose de las ramas (pose.ts): el sombreador de vértices la lee y la
 * malla no se toca. Tres tipos de malla la leen: un cuerpo (vértices con su parte), sólidos
 * por instancias (esferas, conos, pétalos: con su marco y su escala) y cintas por instancias
 * (espinas, pelo), que siempre miran a quien mira.
 */

import {
  DataTexture, DoubleSide, FloatType, FrontSide, MeshDepthMaterial, MeshLambertMaterial, NearestFilter, RGBADepthPacking, RGBAFormat,
  type IUniform, type Side, type WebGLProgramParametersWithUniforms,
} from "three";
import { withSun } from "./materials";

export const PART_W = 512;

/** La textura de las partes: n partes, dos texeles cada una. */
export function partTexture(n: number) {
  const rows = Math.max(1, Math.ceil((2 * n) / PART_W));
  const data = new Float32Array(PART_W * rows * 4);
  const tex = new DataTexture(data, PART_W, rows, RGBAFormat, FloatType);
  tex.magFilter = NearestFilter; tex.minFilter = NearestFilter;
  tex.needsUpdate = true;
  return { tex, data };
}

/** Escribe la parte i: base (x, y, z), escala k y cuaternión q. */
export function putPart(out: Float32Array, i: number, x: number, y: number, z: number, k: number, q: ArrayLike<number>) {
  const o = i * 8;
  out[o] = x; out[o + 1] = y; out[o + 2] = z; out[o + 3] = k;
  out[o + 4] = q[0]; out[o + 5] = q[1]; out[o + 6] = q[2]; out[o + 7] = q[3];
}

/** El cuaternión que lleva el vector unitario a al unitario b por el camino más corto (x, y, z, w). */
export function arc(ax: number, ay: number, az: number, bx: number, by: number, bz: number, out: number[] | Float32Array) {
  const d = ax * bx + ay * by + az * bz;
  if (d < -0.9999) {
    // opuestos: media vuelta alrededor de cualquier perpendicular
    let px = -ay, py = ax, pz = 0;
    if (px * px + py * py < 1e-6) { px = 0; py = -az; pz = ay; }
    const m = Math.hypot(px, py, pz);
    out[0] = px / m; out[1] = py / m; out[2] = pz / m; out[3] = 0;
    return out;
  }
  const cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx, w = 1 + d;
  const m = Math.hypot(cx, cy, cz, w);
  out[0] = cx / m; out[1] = cy / m; out[2] = cz / m; out[3] = w / m;
  return out;
}

/** Gira v con el cuaternión q (x, y, z, w). */
export function qapply(q: ArrayLike<number>, x: number, y: number, z: number, out: number[] | Float32Array) {
  // v + 2·q×(q×v + w·v)
  const qx = q[0], qy = q[1], qz = q[2], qw = q[3];
  const tx = qy * z - qz * y + qw * x, ty = qz * x - qx * z + qw * y, tz = qx * y - qy * x + qw * z;
  out[0] = x + 2 * (qy * tz - qz * ty);
  out[1] = y + 2 * (qz * tx - qx * tz);
  out[2] = z + 2 * (qx * ty - qy * tx);
  return out;
}

const PART_GLSL = /* glsl */ `
uniform highp sampler2D uParts;
uniform float uAlpha;
vec4 partTexel(int t) { return texelFetch(uParts, ivec2(t % ${PART_W}, t / ${PART_W}), 0); }
vec3 qrot(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
vec3 gP; vec4 gQ; float gK;
void partXf(float i) {
  vec4 a = partTexel(2 * int(i + 0.5));
  gP = a.xyz; gK = a.w; gQ = partTexel(2 * int(i + 0.5) + 1);
}
`;

/** Cómo arma su vértice cada tipo de malla (en el marco de la parte, antes de la transformación). */
const KINDS = {
  /** Un cuerpo: `position` y `normal` ya están en el marco de su parte (`aPart`). */
  body: {
    pars: "attribute float aPart;",
    pos: "partXf(aPart); vec3 lp = position; vec3 ln = normal;",
  },
  /**
   * Un sólido por instancia: la malla unitaria (x a lo largo, z hacia afuera) llevada al marco
   * (aAxis, aUp × aAxis, aUp) con su escala, en `aOff`. La normal, con la escala inversa.
   */
  solid: {
    pars: "attribute float aPart; attribute vec3 aOff; attribute vec3 aAxis; attribute vec3 aUp; attribute vec3 aScale;",
    pos: `partXf(aPart);
      vec3 sd = cross(aUp, aAxis);
      vec3 lp = aOff + aAxis * position.x * aScale.x + sd * position.y * aScale.y + aUp * position.z * aScale.z;
      vec3 ln = normalize(aAxis * normal.x / aScale.x + sd * normal.y / aScale.y + aUp * normal.z / aScale.z);`,
  },
  /**
   * Una cinta (espina, pelo): de `aOff` hacia `aAxis` (largo aScale.x, ancho aScale.y, que se
   * afina hacia la punta), de cara a quien mira; aScale.z la hace caer (el pelo).
   */
  ribbon: {
    pars: "attribute float aPart; attribute vec3 aOff; attribute vec3 aAxis; attribute vec3 aScale;",
    pos: `partXf(aPart);
      vec3 dq = qrot(gQ, aAxis);
      // z × eje: así la cara de la cinta mira a quien mira (dq × acr ≈ +z). Al revés quedaba de
      // espaldas y, con dos caras, three le daba vuelta la normal: espinas grises, sin sol
      vec3 acr = cross(vec3(0.0, 0.0, 1.0), dq);
      acr = dot(acr, acr) < 1e-4 ? vec3(1.0, 0.0, 0.0) : normalize(acr);
      // en página, después de girar: la cinta se arma ya en el mundo de la parte
      // la normal, entre quien mira y el sol: una espina es fina y deja pasar la luz; de frente
      // pura se veía gris al lado del 2D
      vec3 lp = vec3(0.0); vec3 ln = normalize(vec3(-0.3, -0.35, 1.0));
      vec3 rib = dq * aScale.x * position.x + acr * aScale.y * position.y * (1.0 - 0.55 * position.x)
        + vec3(0.0, aScale.z * position.x * position.x, 0.0);`,
  },
} as const;

export type RigidKind = keyof typeof KINDS;

/** Los uniformes de una malla de partes: la textura y la opacidad (para desvanecerse). */
export interface RigidUniforms {
  uParts: IUniform<DataTexture | null>;
  uAlpha: IUniform<number>;
}

export function rigidUniforms(tex: DataTexture | null): RigidUniforms {
  return { uParts: { value: tex }, uAlpha: { value: 1 } };
}

function patch(shader: WebGLProgramParametersWithUniforms, U: RigidUniforms, kind: RigidKind, depth: boolean) {
  Object.assign(shader.uniforms, U);
  const K = KINDS[kind];
  const place = kind === "ribbon"
    ? "vec3 transformed = gP + qrot(gQ, aOff * gK) + rib * gK;"
    : "vec3 transformed = gP + qrot(gQ, lp * gK);";
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", `#include <common>\n${PART_GLSL}\n${K.pars}`)
    .replace("#include <begin_vertex>", depth ? `${K.pos}\n${place}` : place);
  if (!depth) {
    shader.vertexShader = shader.vertexShader.replace("#include <beginnormal_vertex>",
      `${K.pos}\nvec3 objectNormal = ${kind === "ribbon" ? "ln" : "qrot(gQ, ln)"};`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>
        uniform float uAlpha;
        float dither(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }`)
      .replace("#include <map_fragment>", "#include <map_fragment>\nif (dither(gl_FragCoord.xy) > uAlpha) discard;");
  }
}

/**
 * El material de un tipo de malla de partes y su gemelo para la sombra (null si no da sombra).
 * Lambert con el sol que sombrea a las plantas (`withSun`) y color por vértice o por instancia.
 */
export function rigidMaterials(U: RigidUniforms, kind: RigidKind, o: { side?: Side; shadow?: boolean } = {}) {
  const m = withSun(new MeshLambertMaterial({ vertexColors: true, side: o.side ?? (kind === "body" ? FrontSide : DoubleSide) }));
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { patch(s, U, kind, false); prev.call(m, s, r); };
  const key = m.customProgramCacheKey.bind(m);
  m.customProgramCacheKey = () => key() + "|rigid-" + kind;
  let d: MeshDepthMaterial | null = null;
  if (o.shadow !== false) {
    d = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, side: DoubleSide });
    d.onBeforeCompile = (s) => patch(s, U, kind, true);
    d.customProgramCacheKey = () => "rigid-depth-" + kind;
  }
  return { material: m, depth: d };
}
