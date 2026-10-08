/* Rotaciones en 3D: cuaterniones (x, y, z, w) guardados de a cuatro en un Float32Array, y
 * vectores sueltos. Las coordenadas son las del modelo: x a la derecha, y de página hacia
 * abajo, z hacia quien mira. Para pasar un cuaterión al mundo de three.js (y hacia arriba)
 * se refleja: (−qx, qy, −qz, qw).
 */

export type Vec3 = [number, number, number];

export const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const scale = (a: Vec3, s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s];
export const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const len = (a: Vec3) => Math.hypot(a[0], a[1], a[2]);
export function norm(a: Vec3): Vec3 {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
}

/** Gira `v` alrededor del eje unitario `k` en `ang` radianes (Rodrigues). */
export function rotateAxis(v: Vec3, k: Vec3, ang: number): Vec3 {
  const c = Math.cos(ang), s = Math.sin(ang), d = dot(k, v) * (1 - c);
  const x = cross(k, v);
  return [v[0] * c + x[0] * s + k[0] * d, v[1] * c + x[1] * s + k[1] * d, v[2] * c + x[2] * s + k[2] * d];
}

/**
 * Dos ejes perpendiculares a `t` (unitario): `u` es lo que queda de z (hacia quien mira) al
 * quitarle la parte de `t`, y `v = t × u`. Para un segmento en el plano de la página, `u` es z
 * y girar alrededor de él es girar en el plano: el grado de libertad del doblado 2D. Si `t`
 * mira hacia quien mira, `u` sale de la vertical.
 */
export function perpFrame(t: Vec3): [Vec3, Vec3] {
  let u: Vec3 = [-t[2] * t[0], -t[2] * t[1], 1 - t[2] * t[2]];
  if (len(u) < 1e-3) u = [-t[1] * t[0], 1 - t[1] * t[1], -t[1] * t[2]];
  u = norm(u);
  return [u, cross(t, u)];
}

/** Cuaternión de un vector de rotación (eje por ángulo), en `out[o..o+3]`. */
export function quatFromRotVec(wx: number, wy: number, wz: number, out: Float32Array | Float64Array | number[], o = 0) {
  const a = Math.hypot(wx, wy, wz);
  if (a < 1e-9) { out[o] = wx * 0.5; out[o + 1] = wy * 0.5; out[o + 2] = wz * 0.5; out[o + 3] = 1; return; }
  const s = Math.sin(a * 0.5) / a;
  out[o] = wx * s; out[o + 1] = wy * s; out[o + 2] = wz * s; out[o + 3] = Math.cos(a * 0.5);
}

/** out = a · b (primero b, después a). */
export function quatMul(a: ArrayLike<number>, ai: number, b: ArrayLike<number>, bi: number, out: Float32Array | Float64Array | number[], oi: number) {
  const ax = a[ai], ay = a[ai + 1], az = a[ai + 2], aw = a[ai + 3];
  const bx = b[bi], by = b[bi + 1], bz = b[bi + 2], bw = b[bi + 3];
  out[oi] = aw * bx + ax * bw + ay * bz - az * by;
  out[oi + 1] = aw * by - ax * bz + ay * bw + az * bx;
  out[oi + 2] = aw * bz + ax * by - ay * bx + az * bw;
  out[oi + 3] = aw * bw - ax * bx - ay * by - az * bz;
}

/** Gira (vx, vy, vz) con el cuaternión q[qi..]; deja el resultado en out[0..2]. */
export function quatRotate(q: ArrayLike<number>, qi: number, vx: number, vy: number, vz: number, out: Float32Array | Float64Array | number[]) {
  const x = q[qi], y = q[qi + 1], z = q[qi + 2], w = q[qi + 3];
  // v + 2w(q×v) + 2 q×(q×v)
  const tx = 2 * (y * vz - z * vy), ty = 2 * (z * vx - x * vz), tz = 2 * (x * vy - y * vx);
  out[0] = vx + w * tx + (y * tz - z * ty);
  out[1] = vy + w * ty + (z * tx - x * tz);
  out[2] = vz + w * tz + (x * ty - y * tx);
}

/** Gira con el inverso de q (el conjugado: q es unitario). */
export function quatRotateInv(q: ArrayLike<number>, qi: number, vx: number, vy: number, vz: number, out: Float32Array | Float64Array | number[]) {
  const x = -q[qi], y = -q[qi + 1], z = -q[qi + 2], w = q[qi + 3];
  const tx = 2 * (y * vz - z * vy), ty = 2 * (z * vx - x * vz), tz = 2 * (x * vy - y * vx);
  out[0] = vx + w * tx + (y * tz - z * ty);
  out[1] = vy + w * ty + (z * tx - x * tz);
  out[2] = vz + w * tz + (x * ty - y * tx);
}
