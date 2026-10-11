/* El genoma de la flor: sus verticilos, hacia dónde mira y su tiempo.
 *
 * Una flor son verticilos de piezas, de afuera hacia adentro (referencias/flores-morfologia.md §1):
 * cáliz, corola, androceo, gineceo; en una compuesta, las brácteas, las lígulas y el disco; en una
 * arácea, la espata y el espádice. Cada verticilo dice cuántas piezas, su pétalo (el genoma de
 * `petal.ts`), su color, dónde se inserta en el receptáculo, en qué ángulo con el eje de la flor va
 * en botón, abierta y marchita, y si sus piezas se sueldan en un tubo (la campana, el embudo, el
 * tubo de la dedalera). Es la fórmula floral, con la forma de cada pieza.
 *
 * Unidades: todo lo de largo va en fracción del `size` de la flor, que es el largo de su pieza más
 * grande en px (lo que el `flower()` de siempre llamaba radio). Los ángulos, en radianes desde el
 * eje de la flor: 0 a lo largo del eje, π/2 abierto en plano, más de π/2 echado atrás.
 *
 * El tiempo va en el reloj de las flores de la planta (`PlantView.bloom`): el de las hojas mientras
 * la planta crece (de 0 a 1,12) y, si la especie lo pide, sigue lento después (`bloomSpeed`).
 */

import { type Hue, type PetalSpec } from "./petal";
import { PARTS } from "./colors";

export type Organ = "sepal" | "petal" | "tepal" | "ligule" | "stamen" | "pistil" | "spathe" | "bract" | "disc" | "spadix";

/**
 * Qué pasa con una pieza al final: `drop`, se suelta todavía turgente (la mayoría de las
 * dicotiledóneas, el cerezo); `wither`, se marchita pegada (las monocotiledóneas, la petunia);
 * `curl`, se enrolla y se seca (el clavel); `open`, se cae al abrir la flor (los sépalos de la
 * amapola); `never`, queda (el disco, el pistilo, los sépalos de casi todas). van Doorn 2001.
 */
export type Fate = "never" | "drop" | "wither" | "curl" | "open";
export const FATES: readonly Fate[] = ["never", "drop", "wither", "curl", "open"];

export interface Whorl {
  organ: Organ;
  /** Cuántas piezas. */
  count: number;
  petal: PetalSpec;
  /** El color de la cara de adentro (el haz). */
  color: Hue;
  /** El de afuera (el envés), si no es el que sale del pigmento (`petal.pigment`). */
  back?: Hue;
  /** Largo de la pieza, en fracción del tamaño de la flor. */
  length: number;
  /** Dónde se inserta: radio y altura sobre el receptáculo, en fracción del tamaño. */
  radius?: number;
  height?: number;
  /** Ángulo con el eje en botón, abierta y lo que agrega al marchitarse (radianes). */
  angle: [number, number, number?];
  /** Soldadura: hasta qué fracción del largo las piezas forman un tubo (0 libres, 1 un tubo cerrado). */
  fuse?: number;
  /** Giro del verticilo respecto del anterior, en radianes. Por omisión, media pieza (alternan). */
  turn?: number;
  /**
   * En espiral (filotaxis de 137,5°) en vez de en verticilo: las lígulas de una compuesta, los
   * pétalos de una flor doble. Con `rows`, las piezas se reparten en tantas vueltas: las de adentro
   * más chicas y más erguidas (la zinnia de ABOP, la rosa).
   */
  spiral?: boolean;
  rows?: number;
  /** Cuánto varía cada pieza de su verticilo (largo y ángulo): 0,06 por omisión. */
  jitter?: number;
  /**
   * Una flor zigomorfa: por pieza, contando desde la de arriba (la dorsal), un factor de largo, un
   * ángulo que se suma y el color (el labelo de la orquídea, el estandarte del lupino).
   */
  zygo?: { length?: number[]; angle?: number[]; color?: Hue[] };
  /** Qué pasa al final. Por omisión, el `fate` de la flor para pétalos y lígulas, y `never` para lo demás. */
  fate?: Fate;
  /** El largo en botón respecto del de abierta: 0,55 los pétalos, 1 los sépalos. */
  budLength?: number;
  /** Cuánto se cierra la punta hacia el eje en el botón, en radianes (0,6 un pétalo; 0 un sépalo). */
  budCurl?: number;
}

export type Facing = "stalk" | "up" | "out" | "down" | "viewer" | "sun";

export interface FlowerSpec {
  name: string;
  whorls: Whorl[];
  /**
   * Hacia dónde mira la flor abierta: `stalk`, hacia donde apunta su pedicelo; `up`, al cielo;
   * `out`, de costado y hacia quien mira; `down`, cuelga (el copihue, la campanula); `viewer`, de
   * frente; `sun`, hacia el sol de la página (arriba a la izquierda y de frente: el girasol joven, que
   * sigue al sol; Kutschera y Briggs 2016). La especie que da el eje de cada flor (`axis` en
   * `bloom`) manda sobre esto.
   */
  face?: Facing;
  /** Una flor que cuelga (`face: "down"`): cuánto mira hacia abajo y no hacia afuera, de 0 a 1. Por omisión, 0,8. */
  droop?: number;
  /** El botón cuelga tanto bajo su posición de abierta y se endereza al abrir (la amapola: ~2,4). */
  budNod?: number;
  /** Cuánto tarda en abrir, cuánto dura abierta y cuánto en marchitarse, en reloj de flores. */
  open?: number;
  last?: number;
  wilt?: number;
  /** Qué pasa al final con sus pétalos (ver `Fate`). */
  fate?: Fate;
  /**
   * Si la flor vuelve a empezar: cada cuánto, en reloj de flores (0, nunca). Con `bloomSpeed` en la
   * especie, una planta que terminó de crecer sigue floreciendo: unas se van y otras abren.
   */
  period?: number;
  /** De lejos o de cerca: "auto" (por el tamaño en pantalla), "mesh" (siempre pétalos) o "card". */
  lod?: "auto" | "mesh" | "card";
}

export const FLOWER_DEFAULTS = { open: 0.12, last: 0.5, wilt: 0.15, fate: "drop" as Fate, budNod: 0, period: 0 };

/** El destino de un verticilo: el suyo, o el de la flor para lo que es corola. */
export function whorlFate(f: FlowerSpec, w: Whorl): Fate {
  if (w.fate) return w.fate;
  return w.organ === "petal" || w.organ === "tepal" || w.organ === "ligule" ? f.fate ?? FLOWER_DEFAULTS.fate : "never";
}

/** Una pieza de corola por omisión: se abre desde un botón cerrado, más corta en el botón. */
export function budLength(w: Whorl): number {
  if (w.budLength !== undefined) return w.budLength;
  return w.organ === "petal" || w.organ === "tepal" || w.organ === "ligule" || w.organ === "spathe" ? 0.55 : w.organ === "stamen" || w.organ === "pistil" ? 0.7 : 1;
}

export function budCurl(w: Whorl): number {
  if (w.budCurl !== undefined) return w.budCurl;
  return w.organ === "petal" || w.organ === "tepal" || w.organ === "ligule" ? 0.6 : 0;
}

/* ─── piezas de uso común ───────────────────────────────────────────────────── */

/** Un cáliz de `n` sépalos verdes. */
export function sepals(n: number, o: Partial<Whorl> = {}): Whorl {
  return {
    organ: "sepal", count: n, color: PARTS.sepal, length: 0.42, radius: 0.05, angle: [0.25, 1.15, 0.2],
    petal: { aspect: 0.42, widest: 0.35, claw: 0.6, tip: 0.8, cup: 0.4, curl: 0.25, thickness: 0.02, finish: "plain", translucency: 0.35, pigment: 0.5 },
    ...o,
  };
}

/** Estambres: filamentos con la antera en la punta. */
export function stamens(n: number, o: Partial<Whorl> & { anther?: Hue } = {}): Whorl {
  const { anther, ...rest } = o;
  return {
    organ: "stamen", count: n, color: PARTS.filament, length: 0.32, radius: 0.07, height: 0.02, angle: [0.15, 0.5, 0.3], jitter: 0.15,
    petal: { aspect: 0.08, widest: 0.9, claw: 0.7, tip: 0, cup: 0, curl: 0.2, thickness: 0.02, translucency: 0.2, pattern: { tip: anther ?? PARTS.pollen, tipFrom: 0.78 } },
    ...rest,
  };
}

/** El pistilo: un estilo al centro, con el estigma en la punta. */
export function pistil(o: Partial<Whorl> = {}): Whorl {
  return {
    organ: "pistil", count: 1, color: PARTS.filament, length: 0.3, radius: 0, height: 0.03, angle: [0, 0, 0], fuse: 1,
    petal: { aspect: 0.12, widest: 0.5, claw: 1, tip: 0.2, cup: 0, curl: 0, reflex: -1.2, thickness: 0.03, translucency: 0.2, pattern: { tip: PARTS.stigma, tipFrom: 0.8 } },
    ...o,
  };
}

/**
 * La flor de siempre, la de `SkeletonBuilder.flower(node, size, petals, tone, birth)`: `petals`
 * pétalos libres del color de su tono, abiertos en taza, con un centro de polen; 0 pétalos es un
 * botón o una baya (el espádice del espatifilo, los botones de la orquídea).
 */
export function simpleFlower(petals: number, color: Hue, pollen: Hue = PARTS.pollen): FlowerSpec {
  if (petals <= 0) {
    return {
      name: "bola", lod: "auto", fate: "never", open: 0.05, last: 3,
      // una esfera de radio 0,6: el meridiano sale del polo de abajo hacia afuera y da media vuelta
      whorls: [{ organ: "pistil", count: 1, color, length: 0.6 * Math.PI, radius: 0, height: -0.6, angle: [Math.PI / 2, Math.PI / 2], fuse: 1,
        budLength: 1, petal: { aspect: 1, widest: 0.5, claw: 1, tip: 0, cup: 0, curl: -Math.PI, thickness: 0.05, translucency: 0.3, finish: "wax" } }],
    };
  }
  return {
    // abre rápido y no se marchita: era una flor fija, y así sigue al terminar de crecer
    name: `simple${petals}`, fate: "wither", open: 0.05, last: 3,
    whorls: [
      { organ: "petal", count: petals, color, length: 1, radius: 0.1, angle: [0.2, 1.05, 0.5],
        petal: { aspect: 0.62, widest: 0.55, claw: 0.25, tip: 0.15, cup: 0.4, curl: 0.25, thickness: 0.014, translucency: 0.65, pigment: 0.7 } },
      { organ: "disc", count: 1, color: pollen, length: 0.3, radius: 0, height: 0.04, angle: [1.45, 1.5], fuse: 1,
        petal: { aspect: 1, claw: 1, widest: 0.5, tip: 0, cup: 0, curl: 0.3, thickness: 0.04, translucency: 0.2, finish: "powder" } },
    ],
  };
}
