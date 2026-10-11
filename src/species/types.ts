/* Lo que comparte toda especie: cómo se le pide crecer y qué devuelve. */

import type { Box } from "../core/geom";
import type { LeafSpec } from "../leaves/spec";
import type { Rng } from "../core/rng";
import type { BendParams } from "../physics/bend";
import type { BarkColors, BarkSpec } from "../render/bark";
import type { BodyLook } from "../render/body";
import type { LeafParams } from "../physics/leaves";
import type { Skeleton } from "../skeleton";
import type { FlowerSpec } from "../flowers/spec";

/** 0 arriba, 1 derecha, 2 abajo, 3 izquierda: el borde del ancla. */
export type Side = 0 | 1 | 2 | 3;
export const SIDES = { top: 0, right: 1, bottom: 2, left: 3 } as const;
export type SideName = keyof typeof SIDES;

/**
 * Un nodo clavado a un borde del ancla. Se guarda en proporción y no en píxeles: si la
 * tarjeta se ensancha, el pasto se reparte y la enredadera sigue abrazando el borde.
 */
export interface Pin {
  node: number;
  side: Side;
  /** Posición a lo largo del borde, de 0 a 1 (izquierda→derecha, arriba→abajo). */
  t: number;
  /** Separación hacia afuera del borde, en px. */
  off: number;
}

export interface GrowContext {
  rng: Rng;
  /** Punto de nacimiento, en píxeles de página. */
  x: number;
  y: number;
  /**
   * Su profundidad: px desde la pared hacia quien mira. Lo que la especie no piense en 3D
   * crece en este plano (`new SkeletonBuilder(ctx.z)`).
   */
  z: number;
  /** Hacia dónde crece (unitario). Para un ancla por arriba, (0, -1). */
  ux: number;
  uy: number;
  /** Borde del ancla en que nace, y en qué proporción de ese borde. */
  side: Side;
  at: number;
  /** Tramo del borde que ocupa una especie que se reparte (pasto, flores), de 0 a 1. */
  span: [number, number];
  /** La caja del ancla, si hay. */
  anchor: Box | null;
  /** Lo que hay que esquivar: prismas hacia quien mira (`back` es su cara de atrás). */
  solids: readonly Box[];
  /** Hasta dónde puede crecer: la página. */
  bounds: Box;
  /**
   * Si nace en la tierra de un macetero (un cuerpo con fondo, no un div): el radio de su boca. Lo
   * que cuelga puede caer por delante y por detrás de él, no solo por los costados.
   */
  pot?: { r: number };
  /**
   * Si crece en el escenario de una vista (`Garden.view`), lejos de la página: sin el contenido
   * delante ni la sombra sobre él, no hacen falta los topes que la cuidan (el fondo de una copa).
   */
  stage?: boolean;
}

export interface Grown {
  skeleton: Skeleton;
  pins: Pin[];
}

export interface Look {
  /** Color de las ramas, uno por tono de nodo. */
  stems: string[];
  leaves: string[];
  flowers: string[];
  /** Centro de las flores. */
  pollen: string;
  /** El genoma de las hojas. */
  leaf: LeafSpec;
  /** La corteza, si la planta tiene tronco: se pinta sobre los segmentos gruesos. */
  bark?: BarkLook;
  /** Un cuerpo de cactus en vez de ramas (render/body.ts). */
  body?: BodyLook;
  /**
   * Los genomas de sus flores (flowers/spec.ts): una flor con genoma (`SkeletonBuilder.bloom`)
   * guarda su índice aquí. Las flores de siempre (`flower()`) no lo necesitan.
   */
  blooms?: FlowerSpec[];
  /**
   * Desde qué tono los tallos son hojas planas (el pasto): en 3D se dibujan como cintas dobladas
   * en V (render3d/grass3d.ts) y no como tubos. Sin valor, todo son tubos.
   */
  blades?: number;
}

/** Corteza resuelta contra la paleta (render/bark.ts). */
export interface BarkLook {
  spec: BarkSpec;
  colors: BarkColors;
  /** Sombra y luz de los costados del tronco, translúcidas sobre cualquier tono. */
  shade: string;
  shine: string;
}

/** Colores que se pueden pedir por nombre en vez de por valor. */
export type ColorOverride = Partial<Pick<Look, "stems" | "leaves" | "flowers" | "pollen">>;

export interface Species {
  kind: string;
  grow(ctx: GrowContext): Grown;
  bend: BendParams;
  leaf: LeafParams;
  /** El aspecto, resuelto contra la paleta del jardín. */
  look(p: Palette): Look;
  /** Cuánto se aleja como máximo del punto de nacimiento: para saber qué cajas importan. */
  reach: number;
  /**
   * A qué profundidad prefiere nacer, en px desde la pared, si la ubicación no lo dice y no va
   * en un macetero: un árbol, cerca de la pared para apartar su copa; una enredadera, pegada.
   */
  depth?: number;
  /**
   * Si sigue floreciendo después de crecer: cuánto avanza el reloj de sus flores por segundo
   * (`PlantView.bloom`). Sin valor, las flores quedan como estaban al terminar de crecer.
   */
  bloomSpeed?: number;
}

export interface Palette {
  name: string;
  bark: string;
  stem: string;
  leaves: string[];
  needles: string[];
  grass: string[];
  autumn: string[];
  flowers: string[];
  pollen: string;
  ink: string;
  /** Jaspeado de las hojas variegadas. */
  cream: string;
  /** Hoja seca: puntas, bordes quemados, manchas. */
  dry: string;
  /** El amarillo que rodea al daño y tiñe a las hojas que envejecen. */
  halo: string;
  /** Envés de las hojas moradas (calathea, alocasia). */
  purple: string;
  /** Maceteros, por terminación, y la tierra. */
  pots: { clay: string; ceramic: string; dark: string; stone: string; wicker: string; wood: string };
  soil: string;
  /** Cortezas por especie (render/bark.ts). Sin ellas, se deducen de `bark`. */
  barks?: Record<string, BarkColors>;
  /** Brotes del año, verdes. */
  shoot?: string;
  /** Sombra y luz de los costados del tronco. */
  barkShade?: string;
  barkShine?: string;
}

/** Punto sobre el borde `side` de la caja, a proporción t, separado `off` hacia afuera. */
export function edgePoint(b: Box, side: Side, t: number, off: number): [number, number] {
  switch (side) {
    case 0: return [b.x + t * b.w, b.y - off];
    case 1: return [b.x + b.w + off, b.y + t * b.h];
    case 2: return [b.x + t * b.w, b.y + b.h + off];
    default: return [b.x - off, b.y + t * b.h];
  }
}

/** Normal hacia afuera de cada borde. */
export const SIDE_NORMAL: readonly [number, number][] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
