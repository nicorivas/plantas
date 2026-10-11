/* La curva de un tallo: pecíolos, varas florales, frondas, hojas de pasto y guías.
 *
 * Un tallo real no es un arco de círculo. Tres cosas le dan la forma, y las tres salen de
 * `referencias/arboles-y-tallos.md` §6:
 *
 * - Se endereza sintiendo su inclinación y su propia curvatura (gravitropismo con
 *   propiocepción, Bastien y otros, PNAS 2013): la inclinación de la base se pierde como
 *   A(s) = A0·e^(−s/Lc). Con Lc corto hay un codo abajo y el resto sube derecho; con Lc
 *   largo, un arco amplio que no alcanza a enderezarse.
 * - Cede a su peso: la curvatura es M/EI, con M el peso de lo que cuelga por su brazo
 *   horizontal y EI ∝ r⁴. Un tallo vertical no se dobla; uno inclinado, más en la base, y si
 *   se afina, también cerca de la punta. Una lámina o una flor en la punta pesan aparte.
 * - La punta vuelve hacia la luz (Jirasek, Prusinkiewicz y Moulia 2000): el peso baja el
 *   tallo y el tropismo levanta la punta, y así sale la S.
 *
 * Devuelve el ángulo de cada tramo respecto de la dirección de crecimiento de la planta,
 * positivo hacia afuera. Quien lo usa lo suma al ángulo de "arriba" con su signo.
 */

import { type Box, insideAny3, penetration, segmentHitsAny, segmentHitsBox } from "../core/geom";
import { type Vec3, cross, dot, len, norm, rotateAxis } from "../core/quat";
import { type Rng, range } from "../core/rng";

export interface Elastica {
  /** Inclinación de la base respecto de la vertical de la planta, en radianes (positivo, hacia afuera). */
  lean: number;
  /**
   * En qué largo se endereza, en fracción del tallo (Lc/L). 0,2: un codo abajo y derecho
   * arriba; 1: un arco amplio; Infinity: no se endereza.
   */
  settle: number;
  /** Cuánto cae por su peso: los radianes que bajaría la punta de un tallo horizontal parejo. */
  sag: number;
  /** El peso de lo que lleva en la punta (lámina, flores, una plantita), en pesos del tallo entero. */
  load?: number;
  /** Cuánto se afina hacia la punta, de 0 a 0,9: más fino, más se dobla cerca de la punta. */
  taper?: number;
  /** Cuánto vuelve la punta hacia arriba, de 0 a 1 (1: termina vertical). Negativo, la punta cuelga más. */
  lift?: number;
  /** Desde dónde se nota la vuelta de la punta, en fracción del largo. */
  liftFrom?: number;
}

/** El ángulo de cada uno de `n` tramos, desde la vertical de la planta, positivo hacia afuera. */
export function elastica(n: number, e: Elastica): Float64Array {
  const N = Math.max(1, Math.round(n));
  const ds = 1 / N;
  const base = new Float64Array(N);
  for (let k = 0; k < N; k++) {
    const s = (k + 0.5) * ds;
    base[k] = e.lean * (Number.isFinite(e.settle) ? Math.exp(-s / Math.max(0.02, e.settle)) : 1);
  }
  const phi = Float64Array.from(base);
  const load = e.load ?? 0, taper = Math.min(0.9, Math.max(0, e.taper ?? 0.5));
  if (e.sag > 0) {
    // radio, rigidez (∝ r⁴) y peso (∝ r², la sección) de cada tramo
    const stiff = new Float64Array(N), rho = new Float64Array(N);
    for (let k = 0; k < N; k++) { const r = 1 - taper * (k + 0.5) * ds; rho[k] = r * r; stiff[k] = r * r * r * r; }
    // normalizado para que un tallo horizontal de esta forma baje `sag` en la punta: así
    // `taper` y `load` deciden dónde se dobla, y `sag` cuánto
    let norm = 0;
    for (let k = 0; k < N; k++) {
      let M = load * (1 - k * ds);
      for (let j = k; j < N; j++) M += ((j + 0.5) * ds - k * ds) * rho[j] * ds;
      norm += (M / stiff[k]) * ds;
    }
    const x = new Float64Array(N + 1), xm = new Float64Array(N), next = new Float64Array(N);
    // punto fijo: la forma cargada cambia los brazos, y los brazos la forma
    for (let it = 0; it < 8; it++) {
      for (let k = 0; k < N; k++) { xm[k] = x[k] + 0.5 * Math.sin(phi[k]) * ds; x[k + 1] = x[k] + Math.sin(phi[k]) * ds; }
      let acc = 0;
      for (let k = 0; k < N; k++) {
        // el momento en el comienzo del tramo k: el tallo que sigue y la carga de la punta
        let M = load * (x[N] - x[k]);
        for (let j = k; j < N; j++) M += (xm[j] - x[k]) * rho[j] * ds;
        acc += (e.sag * M) / (norm * stiff[k]) * ds;
        next[k] = Math.min(2.7, Math.max(-2.7, base[k] + acc));
      }
      for (let k = 0; k < N; k++) phi[k] = 0.5 * phi[k] + 0.5 * next[k];
    }
  }
  const lift = e.lift ?? 0;
  if (lift) {
    const from = Math.min(0.95, Math.max(0, e.liftFrom ?? 0.55));
    for (let k = 0; k < N; k++) {
      const s = (k + 0.5) * ds;
      const t = Math.max(0, Math.min(1, (s - from) / (1 - from)));
      phi[k] *= 1 - lift * t * t * (3 - 2 * t);
    }
  }
  return phi;
}

/**
 * La misma curva con el azar de un brote: dos tallos de una planta no se curvan igual
 * (±`vary` en la inclinación, el enderezamiento y el peso; la referencia sugiere ±30 %).
 */
export function varied(e: Elastica, r: Rng, vary = 0.3): Elastica {
  const f = () => range(r, 1 - vary, 1 + vary);
  return { ...e, lean: e.lean * f(), settle: e.settle * f(), sag: e.sag * f() };
}

/** Cuánto gira en total una curva, de la base a la punta. */
export function totalTurn(phi: Float64Array): number {
  return phi.length ? phi[phi.length - 1] - phi[0] : 0;
}

/**
 * Un tallo que cae sobre algo (el borde de su macetero, una tarjeta) se apoya y pasa por
 * encima, en vez de cortarse: si el tramo de (x, y) en la dirección `ang` choca, se prueba
 * girarlo hacia `-sgn` (de vuelta hacia arriba y afuera) de a poco, hasta `max` radianes.
 * Devuelve el giro que hizo falta (0 si no chocaba), o NaN si no hay paso.
 */
export function clearTurn(
  x: number, y: number, ang: number, len: number, sgn: number, solids: readonly Box[], pad = 1.5, max = 1.4,
): number {
  for (let d = 0; d <= max + 1e-6; d += 0.14) {
    const a = ang - sgn * d;
    const x1 = x + Math.cos(a) * len, y1 = y + Math.sin(a) * len;
    if (!segmentHitsAny(x, y, x1, y1, solids, pad) && !crossesAny(x, y, x1, y1, solids)) return d;
  }
  return NaN;
}

/**
 * ¿Cruza el tramo una caja, sin margen? `segmentHitsAny` deja pasar un tramo que arranca dentro
 * del margen si termina menos hundido: uno que roza el borde del macetero podía cortar su
 * esquina. Lo que nace pegado a la caja (la raíz, sobre la tierra) no cuenta.
 */
function crossesAny(x0: number, y0: number, x1: number, y1: number, solids: readonly Box[]): boolean {
  for (const b of solids) {
    if (penetration(x0, y0, b, 0.02) === 0) { if (segmentHitsBox(x0, y0, x1, y1, b, 0)) return true; continue; }
    // arranca sobre el borde (una guía que corrió por la tierra): que ningún punto del tramo entre
    for (let t = 0.125; t <= 1; t += 0.125) if (penetration(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, b, 0) > 0) return true;
  }
  return false;
}

/* ─── La curva en 3D ────────────────────────────────────────────────────────────
 *
 * La curva de arriba vive en un plano vertical: el de la página en 2D. En 3D cada tallo tiene
 * su azimut ψ alrededor del eje de la planta (0 a la derecha, π/2 hacia quien mira, −π/2 hacia
 * la pared) y su curva se arma en ese plano. Así un abanico pasa a ser una cúpula: hojas que
 * vienen, otras que se van y se acortan (referencias/arquitectura-3d.md §6).
 */

/** El plano de un tallo: arriba de la planta (`U`) y hacia afuera en horizontal (`H`), unitarios. */
export interface StemPlane { U: Vec3; H: Vec3 }

/** El plano de azimut `psi` alrededor de "arriba" (ux, uy) de la planta. */
export function stemPlane(ux: number, uy: number, psi: number): StemPlane {
  const c = Math.cos(psi), s = Math.sin(psi);
  // el perpendicular en la página es (−uy, ux): con arriba (0, −1), la derecha
  return { U: [ux, uy, 0], H: [-uy * c, ux * c, s] };
}

/** La dirección a `phi` de arriba, hacia afuera, en el plano. */
export function planeDir(p: StemPlane, phi: number): Vec3 {
  const c = Math.cos(phi), s = Math.sin(phi);
  return [c * p.U[0] + s * p.H[0], c * p.U[1] + s * p.H[1], c * p.U[2] + s * p.H[2]];
}

/**
 * El azimut más cercano a `psi` que no lleva nada detrás de `zMin`: un tallo que se aleja
 * `back` px en horizontal desde `z0` se gira hacia el costado (sin cambiar de lado).
 */
export function fitAzimuth(psi: number, back: number, z0: number, zMin: number): number {
  const s = Math.sin(psi);
  if (s >= 0 || back <= 1e-6) return psi;
  const lim = -Math.max(0, Math.min(1, (z0 - zMin) / back));
  if (s >= lim) return psi;
  const a = Math.asin(lim);
  return Math.cos(psi) >= 0 ? a : Math.PI - a;
}

/**
 * La orientación de una lámina que sale a `phi` de arriba en el plano `p`: la punta en el plano
 * y el haz hacia el lado de arriba de la curva (al cielo si es horizontal, hacia afuera si cuelga,
 * hacia el eje si sube derecha). Después la lámina entera se gira hacia `toward` en la fracción
 * `face` del ángulo, con tope `cap`: el pulvínulo de las aráceas y las marantáceas la orienta a la
 * luz en cabeceo y en giro a la vez (la receta de §3, paso 4). `twist` la tuerce sobre el nervio:
 * girar cuesta de 11 a 39 veces menos que doblar. Devuelve [punta, haz], unitarios.
 */
export function bladePose(p: StemPlane, phi: number, toward: Vec3, face: number, cap = 1.2, twist = 0): [Vec3, Vec3] {
  let t = planeDir(p, phi);
  const s = Math.sin(phi), c = Math.cos(phi);
  let n: Vec3 = [s * p.U[0] - c * p.H[0], s * p.U[1] - c * p.H[1], s * p.U[2] - c * p.H[2]];
  const v = norm(toward);
  const axis = cross(n, v), sa = len(axis);
  if (sa > 1e-5 && face > 0) {
    const turn = Math.min(cap, Math.atan2(sa, dot(n, v)) * face);
    const k: Vec3 = [axis[0] / sa, axis[1] / sa, axis[2] / sa];
    n = rotateAxis(n, k, turn);
    t = rotateAxis(t, k, turn);
  }
  if (twist) n = rotateAxis(n, t, twist);
  return [norm(t), norm(n)];
}

/** Una lámina ya puesta, para que las siguientes no la atraviesen: unión, punta, haz, largo y medio ancho. */
export interface PlacedBlade { x: number; y: number; z: number; t: Vec3; n: Vec3; L: number; hw: number }

const BLADE_SAMPLES: [number, number][] = [];
for (const a of [0.12, 0.3, 0.5, 0.7, 0.85, 0.97]) for (const b of [0, 0.5, -0.5, 0.9, -0.9]) BLADE_SAMPLES.push([a, b]);

/** Si la lámina `q` atraviesa a `p`: tiene puntos dentro de la silueta de `p` a uno y otro lado de su plano. */
function pierces(q: PlacedBlade, p: PlacedBlade): boolean {
  const w = cross(p.n, p.t), wq = cross(q.n, q.t);
  let above = false, below = false;
  for (const [a, b] of BLADE_SAMPLES) {
    // la silueta como una elipse a lo largo del nervio
    const half = q.hw * Math.sqrt(Math.max(0, 1 - (2 * a - 1) ** 2));
    const px = q.x + q.t[0] * a * q.L + wq[0] * b * half - p.x;
    const py = q.y + q.t[1] * a * q.L + wq[1] * b * half - p.y;
    const pz = q.z + q.t[2] * a * q.L + wq[2] * b * half - p.z;
    const u = (px * p.t[0] + py * p.t[1] + pz * p.t[2]) / p.L;
    if (u <= 0.02 || u >= 1) continue;
    const v = px * w[0] + py * w[1] + pz * w[2];
    if (Math.abs(v) > p.hw * Math.sqrt(1 - (2 * u - 1) ** 2)) continue;
    const d = px * p.n[0] + py * p.n[1] + pz * p.n[2];
    if (d > 1) above = true; else if (d < -1) below = true;
    if (above && below) return true;
  }
  return false;
}

/**
 * Cuántas de las láminas ya puestas atraviesa `q` o la atraviesan. Dos hojas que se cruzan
 * dejan ver una tira de la de atrás sobre la de adelante: con la punta seca de una Monstera, una
 * cinta café en zigzag.
 */
export function bladeCrossings(q: PlacedBlade, placed: readonly PlacedBlade[]): number {
  let c = 0;
  for (const p of placed) {
    const dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z;
    if (dx * dx + dy * dy + dz * dz > (q.L + p.L) ** 2) continue;
    if (pierces(q, p) || pierces(p, q)) c++;
  }
  return c;
}

/**
 * Una lámina que apunta casi hacia quien mira (o hacia la pared) se ve desde la punta: en una
 * cámara sin perspectiva queda un zigzag de lóbulos sin forma. Se la inclina hacia el plano de la
 * página hasta que la punta tenga a lo más `m` de z, girando punta y haz juntos.
 */
export function limitTip(t: Vec3, n: Vec3, m = 0.6): [Vec3, Vec3] {
  const tz = t[2];
  if (Math.abs(tz) <= m) return [t, n];
  const a = cross(t, [0, 0, 1]);
  if (len(a) < 1e-6) return [t, n];
  const ax = norm(a);
  // un giro positivo sobre t × z lleva la punta hacia +z
  const th = tz > 0 ? -(Math.acos(m) - Math.acos(tz)) : Math.acos(tz) - Math.acos(-m);
  return [norm(rotateAxis(t, ax, th)), norm(rotateAxis(n, ax, th))];
}

/**
 * Gira la lámina sobre su nervio (la torsión del pecíolo) para que no quede de canto a quien
 * mira: la normal `n` se lleva hacia +z (o hacia −z, si lo que se ve es el envés, que sigue a la
 * vista), en `k` del giro que la dejaría de frente y con tope `cap`, en radianes. Lo hace más
 * cuanto más de canto está: una hoja ya de frente casi no se toca. La punta no cambia.
 */
export function faceViewer(t: Vec3, n: Vec3, k = 0.6, cap = 0.8): Vec3 {
  const c = cross(t, n);
  // los dos giros que dejan la normal lo más de frente posible: hacia el haz o hacia el envés
  const up = Math.atan2(c[2], n[2]), down = Math.atan2(-c[2], -n[2]);
  const th = Math.abs(up) <= Math.abs(down) ? up : down;
  const edge = 1 - Math.min(1, Math.abs(n[2]) / 0.7);
  const turn = Math.sign(th) * Math.min(cap, Math.abs(th) * k * (0.35 + 0.65 * edge));
  return norm(rotateAxis(n, t, turn));
}

/**
 * El plano de azimut `psi` alrededor de un eje `U` cualquiera (unitario): una fronda que sale
 * de la punta de un tallo inclinado, una vara que sale de otra. `psi` se mide como en
 * `stemPlane`: 0 hacia la derecha de la planta (arriba = (ux, uy)), π/2 hacia quien mira.
 */
export function tiltedPlane(U: Vec3, psi: number, ux: number, uy: number): StemPlane {
  const c = Math.cos(psi), s = Math.sin(psi);
  const h: Vec3 = [-uy * c, ux * c, s];
  const k = dot(h, U);
  const H: Vec3 = [h[0] - k * U[0], h[1] - k * U[1], h[2] - k * U[2]];
  // un eje que apunta justo hacia `psi` no tiene costado ahí: se toma el de 90° más allá
  return len(H) > 1e-4 ? { U, H: norm(H) } : tiltedPlane(U, psi + Math.PI / 2, ux, uy);
}

/**
 * La orientación de un folíolo (o una pinna) que sale de un raquis de dirección `d` (unitaria),
 * en un raquis que se arquea en el plano `p`. Sale hacia el lado `side` (±1, a uno y otro lado
 * del plano), a `a` del raquis, y se levanta `rise` sobre el plano de la fronda (negativo: cuelga,
 * como en la kentia; positivo: en V, como en la areca). La lámina del folíolo contiene al raquis
 * a lo ancho: su haz mira al lado de arriba del raquis. Devuelve [punta, haz], unitarios.
 */
export function pinnaPose(d: Vec3, p: StemPlane, side: number, a: number, rise: number): [Vec3, Vec3] {
  // el costado de la fronda: perpendicular a su plano
  const L = norm(cross(p.U, p.H));
  // el lado de arriba del raquis, en su plano (hacia el cielo de la planta)
  let up: Vec3 = [p.U[0] - dot(p.U, d) * d[0], p.U[1] - dot(p.U, d) * d[1], p.U[2] - dot(p.U, d) * d[2]];
  up = len(up) > 1e-4 ? norm(up) : norm(cross(d, L));
  const ca = Math.cos(a), sa = Math.sin(a), cr = Math.cos(rise), sr = Math.sin(rise);
  const t = norm([
    ca * d[0] + sa * (side * cr * L[0] + sr * up[0]),
    ca * d[1] + sa * (side * cr * L[1] + sr * up[1]),
    ca * d[2] + sa * (side * cr * L[2] + sr * up[2]),
  ]);
  let n = cross(t, d);
  if (len(n) < 1e-4) return [t, up];
  n = norm(n);
  // el haz, del lado de arriba (y algo hacia quien mira, que desempata las de canto)
  if (n[0] * up[0] + n[1] * up[1] + n[2] * up[2] + 0.2 * n[2] < 0) n = [-n[0], -n[1], -n[2]];
  // la punta y el haz perpendiculares: se quita a n lo que tenga de t
  const k = dot(n, t);
  return [t, norm([n[0] - k * t[0], n[1] - k * t[1], n[2] - k * t[2]])];
}

/**
 * Que la punta de una hoja de largo `L` que nace a la profundidad `z` no pase detrás de `zMin`
 * (la pared): si se iría atrás, la punta se endereza hacia adelante lo justo, y el haz se vuelve
 * a poner perpendicular. Devuelve [punta, haz].
 */
export function keepFront(t: Vec3, n: Vec3, z: number, L: number, zMin = 2): [Vec3, Vec3] {
  const need = (zMin - z) / Math.max(1e-6, L);
  if (t[2] >= need) return [t, n];
  const lim = Math.min(0.95, need);
  const h = Math.hypot(t[0], t[1]);
  const s = h > 1e-6 ? Math.sqrt(1 - lim * lim) / h : 0;
  const t2: Vec3 = h > 1e-6 ? [t[0] * s, t[1] * s, lim] : [0, 0, 1];
  const k = dot(n, t2);
  const m: Vec3 = [n[0] - k * t2[0], n[1] - k * t2[1], n[2] - k * t2[2]];
  return [t2, len(m) > 1e-4 ? norm(m) : n];
}

/**
 * Una pose de hoja que no entre en un sólido. `pose(f)` da la orientación con la hoja levantada
 * una fracción `f` (0 como la pidió la especie, 1 lo más levantada, −1 lo más bajada); se prueba
 * la punta, el medio, lo ancho de cada lado (`halfW`, en px) y, en una peltada, lo que queda
 * detrás de la unión (`behind`, en fracción del largo), y se queda la primera libre. Al crecer,
 * porque en la física la hoja solo se defiende girando alrededor de z, y una que cuelga hacia
 * quien mira sobre un macetero no sale de su prisma girando así. Devuelve [punta, haz, libre].
 */
export function clearPose(
  x: number, y: number, z: number, L: number, halfW: number, solids: readonly Box[], pose: (f: number) => [Vec3, Vec3], behind = 0, steps = 6,
): [Vec3, Vec3, boolean] {
  const pts: [number, number][] = [[1, 0], [0.55, 0], [0.45, 1], [0.45, -1], [0.8, 0.6], [0.8, -0.6], [0.15, 0.7], [0.15, -0.7]];
  if (behind > 0) pts.push([-behind, 0], [-behind * 0.5, 0.8], [-behind * 0.5, -0.8]);
  // de a poco, hacia arriba y hacia abajo: la pose libre más cercana a la que pidió la especie
  const fs = [0];
  for (let s = 1; s <= steps; s++) fs.push(s / steps, -s / steps);
  let top: [Vec3, Vec3] | null = null;
  for (const f of fs) {
    const [t, n] = pose(f);
    if (f === 1) top = [t, n];
    const w = cross(n, t);
    let hit = false;
    for (const [a, b] of pts) {
      const px = x + t[0] * a * L + w[0] * b * halfW, py = y + t[1] * a * L + w[1] * b * halfW, pz = Math.max(0, z + t[2] * a * L + w[2] * b * halfW);
      if (insideAny3(px, py, pz, solids, 1)) { hit = true; break; }
    }
    if (!hit) return [t, n, true];
  }
  // ninguna: la más levantada
  const [t, n] = top ?? pose(1);
  return [t, n, false];
}
