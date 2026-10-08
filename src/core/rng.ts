/* Azar con semilla. Una planta que no se puede volver a generar igual no se puede
   depurar ni elegir: misma semilla, misma forma, siempre. */

export type Rng = () => number;

/** mulberry32: 32 bits de estado, rápido y con buena dispersión para esto. */
export function rng(seed: number): Rng {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const range = (r: Rng, a: number, b: number) => a + (b - a) * r();
export const chance = (r: Rng, p: number) => r() < p;
export const pick = <T>(r: Rng, xs: readonly T[]): T => xs[Math.floor(r() * xs.length) % xs.length];
/** Aproximadamente normal (suma de tres uniformes), acotada en ±3σ. */
export const gauss = (r: Rng, sigma = 1) => (r() + r() + r() - 1.5) * 2 * sigma;

/** Mezcla un entero en otro: semillas derivadas sin correlación visible. */
export function hashSeed(a: number, b: number): number {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}
