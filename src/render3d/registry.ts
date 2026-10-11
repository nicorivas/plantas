/* El registro de dibujos 3D: cómo se le enseña al renderizador a dibujar algo nuevo (un cuerpo de
 * cactus, una roseta carnosa, un macetero con su terminación) sin tocar el renderizador.
 *
 * Un dibujo de planta (`PlantDrawer`) dice qué plantas sabe dibujar y arma, para cada una, una
 * parte (`Part3D`): un objeto de three.js en coordenadas de página que se actualiza en cada
 * cuadro. Una planta puede tener varias partes (las ramas y hojas de omisión más un cuerpo). Si
 * ningún dibujo la acepta, la planta entera se dibuja en 2D, en un lienzo encima: nada deja de
 * verse mientras se porta. Un dibujo de macetero (`PotDrawer`) hace lo mismo por forma.
 *
 * Los registrados después tienen prioridad; uno con `exclusive` deja fuera a los demás para esa
 * planta (un cactus no quiere las ramas de omisión).
 */

import type { Object3D, Texture } from "three";
import type { Box } from "../core/geom";
import type { LeafGeom } from "../leaves/build";
import type { PlantView, PotView } from "../plant";
import type { Palette } from "../species/types";
import type { LeafLook3D } from "./leaves3d";

/** Lo que se sabe de la escena al armar una parte. */
export interface BuildContext3D {
  /** Píxeles de dispositivo por px. */
  dpr: number;
  /** Hacia el sol (página, unitario). */
  toSun: readonly number[];
  anisotropy: number;
  /** La baldosa de corteza de la especie de esta planta (cacheada por la escena), o null. */
  bark(v: PlantView): Texture | null;
  /** Registra la celda de una hoja: así la encuentra la hoja cuando cae. */
  own(g: LeafGeom, part: unknown, variant: number): void;
  look3D?: (v: PlantView) => Partial<LeafLook3D> | undefined;
}

/** Lo de cada cuadro. */
export interface Frame3D {
  time: number;
  palette: Palette;
  /** Los sólidos de este cuadro: un dibujo que agranda la hoja más allá de sus sondas (grosor, curva) se ciñe a ellos. */
  solids?: readonly Box[];
}

export interface Part3D {
  /** Lo que se agrega a la escena, en coordenadas de página (el grupo raíz da vuelta la y). */
  readonly object: Object3D;
  /** Antes de dibujar, con el estado de este cuadro. */
  update(v: PlantView, f: Frame3D): void;
  dispose(): void;
}

export interface PlantDrawer {
  name: string;
  accepts(v: PlantView): boolean;
  build(v: PlantView, ctx: BuildContext3D): Part3D | null;
  /** Si es el único que dibuja las plantas que acepta. */
  exclusive?: boolean;
}

export interface PotPart {
  readonly object: Object3D;
  update(pv: PotView, f: Frame3D): void;
  dispose(): void;
}

export interface PotDrawer {
  name: string;
  accepts(pv: PotView): boolean;
  build(pv: PotView, palette: Palette, ctx: BuildContext3D): PotPart;
}

const plants: PlantDrawer[] = [];
const pots: PotDrawer[] = [];

/** Agrega un dibujo de planta. Devuelve cómo quitarlo. */
export function registerPlantDrawer(d: PlantDrawer): () => void {
  plants.unshift(d);
  return () => { const i = plants.indexOf(d); if (i >= 0) plants.splice(i, 1); };
}

/** Agrega un dibujo de macetero. Devuelve cómo quitarlo. */
export function registerPotDrawer(d: PotDrawer): () => void {
  pots.unshift(d);
  return () => { const i = pots.indexOf(d); if (i >= 0) pots.splice(i, 1); };
}

/** Los dibujos que aceptan esta planta, en orden; vacío si ninguno (va al 2D). */
export function plantDrawersFor(v: PlantView): PlantDrawer[] {
  const out: PlantDrawer[] = [];
  for (const d of plants) {
    if (!d.accepts(v)) continue;
    if (d.exclusive) return [d];
    out.push(d);
  }
  return out;
}

export function potDrawerFor(pv: PotView): PotDrawer | null {
  for (const d of pots) if (d.accepts(pv)) return d;
  return null;
}
