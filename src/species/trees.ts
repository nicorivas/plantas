/* Árboles con nombre: cada uno es `tree()` (o `conifer()`) con el registro de su especie en la
 * tabla de árboles (tree-table.ts): su arquitectura, su forma, de dónde sale cada número, y lo que
 * es del dibujo (la corteza, la hoja, los racimos).
 *
 * Todos aceptan las mismas opciones que `tree()`, que pisan las de la especie.
 */

import { conifer, type ConiferOptions } from "./conifer";
import { type TreeOptions, tree } from "./tree";
import { type Habit, TREES, type TreeId, coniferOptionsFrom, optionsFrom } from "./tree-table";
import type { Species } from "./types";

/**
 * El árbol de la tabla `id`, con lo que se quiera pisar. `habit`: crecido solo (`open`, por omisión)
 * o en bosque (`forest`, más angosto y de ramas que suben); si la tabla no tiene la forma de bosque
 * de la especie, sale el solitario.
 */
export function fromTable(id: TreeId, habit: Habit = "open") {
  const r = TREES[id];
  if (r.generator === "conifer") return (o: ConiferOptions = {}): Species => conifer({ ...coniferOptionsFrom(r), ...o });
  const base = optionsFrom(r, habit);
  return (o: TreeOptions = {}): Species => tree({ ...base, ...o, bend: { ...base.bend, ...o.bend } });
}

/**
 * Roble (Quercus robur) solitario: el tronco, corto y grueso, se abre bajo en cuatro ramas gruesas,
 * y cada una lleva su propia cúpula; la copa sale más ancha que alta, de bultos. Corteza de surcos
 * hondos. El de arboleda, calibrado con 19 robles escaneados: `fromTable("oak", "forest")`.
 */
export const oak = fromTable("oak");
/** Abedul (Betula pendula): esbelto, con líder casi hasta arriba, ramitas colgantes y corteza blanca. H/D 38. */
export const birch = fromTable("birch");
/** Olivo (Olea europaea): bajo, de tronco grueso y torcido, copa redonda gris verdosa. H/D 9 (viejo). */
export const olive = fromTable("olive");
/** Pino piñonero (Pinus pinea): fuste alto y desnudo, copa plana en sombrilla. H/D 33. */
export const stonePine = fromTable("stonePine");
/** Ciprés columnar (Cupressus sempervirens 'Stricta'): ramas que suben pegadas al tronco. H/D 30. */
export const cypress = fromTable("cypress");
/**
 * Araucaria (A. araucana): tronco monopódico hasta la punta con verticilos de cinco ramas
 * horizontales, que se vuelven hacia arriba; las bajas se caen y queda la sombrilla sobre
 * un fuste desnudo. Ramas vestidas de hojas en todo su largo. H/D 23.
 */
export const araucaria = fromTable("araucaria");
/** Quillay (Quillaja saponaria): copa ancha y densa, ramitas terminales colgantes, corteza gris oscura rasgada. H/D 22. */
export const quillay = fromTable("quillay");
/** Peumo (Cryptocarya alba): tronco recto, copa densa y redonda, hojas oscuras brillantes. H/D 26. */
export const peumo = fromTable("peumo");
/** Plátano oriental (Platanus orientalis): copa grande redonda, corteza que se descascara en parches. H/D 30. */
export const planeTree = fromTable("planeTree");
/** Haya (Fagus sylvatica): corteza lisa y gris, copa ovalada con líder. H/D 32. La de bosque, calibrada con 15 hayas escaneadas: `fromTable("beech", "forest")`. */
export const beech = fromTable("beech");
/**
 * Secuoya costera (Sequoia sempervirens), un gigante: 2.400 px por omisión. Cono angosto
 * con líder hasta la punta, ramas que salen horizontales o bajan y vuelven la punta hacia
 * arriba, fuste limpio en la mitad de abajo, base ensanchada con contrafuertes. H/D 24.
 */
export const sequoia = fromTable("sequoia");
/**
 * Fresno de montaña (Eucalyptus regnans), el otro gigante: fuste recto y limpio, copa
 * abierta y chica para su tamaño, corteza lisa con una «media» áspera abajo. H/D 35.
 */
export const mountainAsh = fromTable("mountainAsh");
/**
 * Sauce llorón (Salix babylonica): tronco corto, ramas que se arquean y, desde sus puntas,
 * cortinas de ramitas que caen hasta casi el suelo con hojas angostas a lo largo. H/D 25.
 */
export const willow = fromTable("willow");
/** Arce japonés (Acer palmatum): bajo y extendido, de hojas palmeadas que se ponen rojas en otoño. */
export const japaneseMaple = fromTable("japaneseMaple");
/** Cerezo (Prunus serrulata): copa redonda, en flor. */
export const cherry = fromTable("cherry");
/** Abeto (Abies alba): un cono de verticilos con líder hasta la punta (`conifer()`). */
export const silverFir = fromTable("silverFir");
