/* La pose de una planta en una textura: lo que el sombreador de vértices lee para que la malla
 * de las ramas, armada una vez en reposo, siga a la física en cada cuadro sin rehacerla.
 *
 * Dos texeles RGBA32F por nodo, en la misma fila: (x, y, z, 1) y el cuaternión del doblado
 * (qx, qy, qz, qw), que lleva un vector del reposo a ahora. Coordenadas de página; el grupo raíz
 * de la escena da vuelta la y. Una fila mide POSE_W texeles (par), así que el nodo i está en
 * (2i mod W, ⌊2i / W⌋) y (2i + 1 mod W, …).
 */

import type { BendModel } from "../physics/bend";

export const POSE_W = 512;

/** Alto de la textura para n nodos. */
export function poseRows(n: number) {
  return Math.max(1, Math.ceil((2 * n) / POSE_W));
}

/** Copia la pose de este cuadro al arreglo de la textura (de a 4 por texel). */
export function packPose(b: BendModel, out: Float32Array) {
  const { x, y, z, q, n } = b;
  for (let i = 0; i < n; i++) {
    const o = i * 8, k = i * 4;
    out[o] = x[i]; out[o + 1] = y[i]; out[o + 2] = z[i]; out[o + 3] = 1;
    out[o + 4] = q[k]; out[o + 5] = q[k + 1]; out[o + 6] = q[k + 2]; out[o + 7] = q[k + 3];
  }
}

/**
 * Las funciones GLSL que comparten las ramas y las hojas: leer la pose y girar con un
 * cuaternión. `uPose` es la textura; `nodePos(i)` y `nodeRot(i)`.
 */
export const POSE_GLSL = /* glsl */ `
uniform highp sampler2D uPose;
vec4 poseTexel(int t) { return texelFetch(uPose, ivec2(t % ${POSE_W}, t / ${POSE_W}), 0); }
vec3 nodePos(float i) { return poseTexel(2 * int(i + 0.5)).xyz; }
vec4 nodeRot(float i) { return poseTexel(2 * int(i + 0.5) + 1); }
vec3 qrot(vec4 q, vec3 v) { return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v); }
`;
