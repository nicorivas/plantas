/* La luz de la escena, desde la paleta. Puro: no toca three.js, así se prueba en node.
 *
 * Un sol direccional de arriba a la izquierda y algo de frente, que proyecta sombras, más un
 * hemisferio (cielo arriba, suelo abajo). Los colores salen de Catppuccin: el sol apenas cálido,
 * el cielo apenas azul, el suelo con algo del fondo de la página. Las intensidades suman ≈ π
 * para una hoja que mira al sol: con Lambert (albedo/π) sale con el color de su paleta, y las
 * que miran hacia otro lado, o están dentro de la copa, más oscuras (referencias/render-3d.md §1).
 *
 * Direcciones en coordenadas de página (x →, y ↓, z hacia quien mira): `toSun` apunta hacia
 * el sol. El renderizador da vuelta la y al pasarlas a three.
 */

import { mix } from "../core/color";
import type { Palette } from "../species/types";

export interface SceneLight {
  /**
   * Hacia el sol que sombrea, unitario, en coordenadas de página: de arriba a la izquierda y de
   * costado, para que la copa se lea como un volumen con un lado claro y otro oscuro.
   */
  toSun: [number, number, number];
  /**
   * Hacia el sol que da la sombra en la pared: más de frente, para que la sombra caiga cerca de
   * lo que la da (corrida −z·(x, y)/z). Con un solo sol, o la copa sale plana (de frente) o la
   * sombra se va lejos (de costado): por eso son dos (referencias/render-3d.md §1).
   */
  toShadow: [number, number, number];
  sun: string;
  sunIntensity: number;
  sky: string;
  ground: string;
  hemiIntensity: number;
  /** Opacidad de la sombra sobre la pared y las tarjetas: discreta, que no ensucie el texto. */
  shadow: number;
  /** El fondo de la página: hacia él se apaga lo que está más cerca de la pared. */
  page: string;
  /** Cuánto se apaga lo de atrás (0 nada). */
  haze: number;
  /** Cuánto pasa la luz por una hoja a contraluz, y hacia qué color. */
  translucency: number;
  transmit: string;
}

/** Los colores de Catppuccin que usa la luz. */
const MOCHA = { base: "#1e1e2e", rosewater: "#f5e0dc", sky: "#89dceb", green: "#a6e3a1", yellow: "#f9e2af" };
const LATTE = { base: "#eff1f5", rosewater: "#dc8a78", sky: "#04a5e5", green: "#40a02b", yellow: "#df8e1d" };

function normalize(v: [number, number, number]): [number, number, number] {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

/**
 * La luz para una paleta. Mocha y latte tienen la suya; una paleta propia toma la de la que se
 * le parece (oscura o clara) según el verde de sus hojas.
 */
export function sceneLight(p: Palette): SceneLight {
  const dark = p.name === "mocha" || (p.name !== "latte" && lum(p.leaves[0] ?? "#888888") > 0.35);
  const C = dark ? MOCHA : LATTE;
  return {
    // el sombreado, de arriba a la izquierda y de costado; la sombra, más de frente: cae abajo
    // a la derecha y corta
    toSun: normalize([-0.5, -0.62, 0.6]),
    toShadow: normalize([-0.3, -0.45, 0.84]),
    sun: mix("#ffffff", C.rosewater, dark ? 0.12 : 0.08),
    // con el sol de costado, una hoja de frente recibe menos (n·L 0,6 en vez de 0,84): algo más fuerte
    sunIntensity: dark ? 3.7 : 3.2,
    sky: mix("#ffffff", C.sky, dark ? 0.22 : 0.12),
    ground: mix(mix("#ffffff", C.base, 0.55), C.green, 0.15),
    hemiIntensity: dark ? 2.5 : 2.1,
    shadow: dark ? 0.34 : 0.17,
    page: C.base,
    haze: dark ? 0.16 : 0.1,
    translucency: 0.55,
    transmit: C.yellow,
  };
}

/** Luminancia aproximada de un color (0 a 1), en sRGB. */
function lum(c: string) {
  const n = parseInt(c.slice(1, 7), 16);
  return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
}

/** sRGB a lineal, por canal (0 a 1). */
export function toLinear(v: number) {
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

/** Un hex a RGB lineal. */
export function linearRGB(c: string, out: Float32Array | number[] = [0, 0, 0], o = 0) {
  const n = parseInt(c.slice(1, 7), 16);
  out[o] = toLinear(((n >> 16) & 255) / 255);
  out[o + 1] = toLinear(((n >> 8) & 255) / 255);
  out[o + 2] = toLinear((n & 255) / 255);
  return out;
}

/**
 * Lo que recibe una superficie de normal `n` (página), sin sombra: la cuenta de Lambert de
 * three (sol·max(n·L, 0) + hemisferio). Dividido por π es cuánto de su albedo devuelve: sirve
 * para calibrar la luz y para probarla.
 */
export function irradiance(L: SceneLight, n: [number, number, number]): number {
  const nl = Math.max(0, n[0] * L.toSun[0] + n[1] * L.toSun[1] + n[2] * L.toSun[2]);
  // el hemisferio: cielo arriba (y de página negativa), suelo abajo; gris medio de los dos
  const w = 0.5 * -n[1] + 0.5;
  const sky = lum(L.sky), ground = lum(L.ground);
  return L.sunIntensity * nl * lum(L.sun) + L.hemiIntensity * (ground + (sky - ground) * w);
}
