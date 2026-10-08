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

import { type Box, penetration, segmentHitsAny, segmentHitsBox } from "../core/geom";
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
