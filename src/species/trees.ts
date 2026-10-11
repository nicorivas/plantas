/* Árboles con nombre: cada uno es `tree()` con la arquitectura, la corteza, la esbeltez y
 * la hoja de una especie real. Los números salen de referencias/arboles-y-tallos.md: la
 * esbeltez H/D de Weber y Penn y de las fichas de cada especie, los ángulos de las ramas
 * madre de su apéndice, el fuste limpio (`BaseSize`) y la forma de la copa. Las hojas que
 * la librería no tiene van aquí como genomas propios, sin tocar `leaves/`.
 *
 * Todos aceptan las mismas opciones que `tree()`, que pisan las de la especie.
 */

import { mix } from "../core/color";
import { leafSpec } from "../leaves/spec";
import { DEFAULT_BEND } from "../physics/bend";
import { LEAF_ANGLES } from "./phyllotaxis";
import { type TreeOptions, crownShade, tree } from "./tree";
import type { Palette, Species } from "./types";

/**
 * Las agujas de la paleta llevadas hacia su verde oscuro: el turquesa de `needles` en un pino o
 * un ciprés se leía celeste. `k` cuánto (0,5: verde gris de un piñonero; 0,75: casi negro).
 */
const deepNeedles = (k: number) => (p: Palette) => p.needles.map((c, i) => mix(c, i === 2 ? p.leaves[0] : crownShade(p), k));

const preset = (base: TreeOptions) => (o: TreeOptions = {}): Species =>
  tree({ ...base, ...o, bend: { ...base.bend, ...o.bend } });

/** Hoja del olivo: lanceolada y angosta, gris verdosa (el envés plateado se ve desde lejos). */
const OLIVE = leafSpec("lanceolate", { name: "olive", aspect: 0.27, curl: 0.18, defects: 0.25, tone: { ds: -0.1, dh: -6, dl: 0.03 } });
/** Quillay: elíptica, coriácea y brillante, a veces con dientes chicos. */
const QUILLAY = leafSpec("elliptic", { name: "quillay", aspect: 0.55, glossy: true, margin: { type: "serrate", count: 8, depth: 0.014 }, tone: { dl: -0.04, ds: -0.05 } });
/** Peumo: aovada, entera, brillante y aromática; verde oscuro. */
const PEUMO = leafSpec("ovate", { name: "peumo", aspect: 0.56, glossy: true, defects: 0.4, tone: { dl: -0.06, pick: 0 } });
/** Plátano oriental: palmeada de lóbulos menos hondos que el arce. */
const PLANE = leafSpec("maple", { name: "plane", lobes: { count: 5, spread: 3.1, depth: 0.42, sharp: 2.0 }, margin: { type: "dentate", count: 7, depth: 0.04 } });
/** Agujas cortas y gruesas de araucaria. */
const SCALE = leafSpec("needle", { name: "scale", curl: 0.05 });
/** Ciprés: ramitas de escamas que de lejos se ven como hojitas angostas y oscuras. */
const CYPRESS = leafSpec("elliptic", { name: "cypress", aspect: 0.5, curl: 0.1, roll: 0.2, defects: 0.1, veins: { pattern: "none", count: 0, angle: 0, tone: "pale", width: 0 }, petiole: 0 });

/** Roble (Quercus robur): copa ancha decurrente, ramas en S, corteza de surcos hondos. H/D 28. */
export const oak = preset({
  leafAngles: LEAF_ANGLES.oak,
  height: 360, crown: "spreading", width: 400, slender: 28, bole: 0.16, angles: [66, 24], scaffolds: 7,
  droop: 0.75, upturn: 0.65, zigzag: 0.12, bark: "oak", leaf: "oak", leafSize: 18,
});

/** Abedul (Betula pendula): esbelto, con líder casi hasta arriba, ramitas colgantes y corteza blanca. H/D 38. */
export const birch = preset({
  leafAngles: LEAF_ANGLES.birch,
  height: 400, crown: "flame", width: 210, slender: 38, bole: 0.2, excurrent: true, angles: [55, 30], scaffolds: 10,
  droop: 0.5, upturn: 0.2, pendulous: { fraction: 0.6, length: [4, 12] }, bark: "birch", leaf: "birch", leafSize: 8, density: 1.8,
  // las ramitas cuelgan en cortinas: los racimos son borlas que cuelgan de ellas (largas, finas y en
  // espiral, como un sauce chico), y una copa liviana. Con racimos en abanico (`spray`) y apenas
  // caídos, el abedul en 3D se leía como matas y perdía lo colgante que el 2D sí tenía
  clusters: { fullness: 3, lift: -2.5, twig: 4, leaves: [10, 14], nearTip: 24, inner: 0.05, petiole: [15, 35], arrangement: "brush", size: 0.9 },
});

/** Olivo (Olea europaea): bajo, de tronco grueso y torcido, copa redonda gris verdosa. H/D 9 (viejo; la referencia da 15–20 de joven). */
export const olive = preset({
  leafAngles: LEAF_ANGLES.olive,
  height: 240, crown: "spreading", width: 290, slender: 9, leonardo: 1.8, gnarl: 0.9, bole: 0.3, angles: [58, 34], scaffolds: 5,
  droop: 0.35, upturn: 0.5, zigzag: 0.14, bark: "olive", leaf: OLIVE, leafSize: 12, density: 2.4, foliage: 1, clothed: 40,
  clusters: { fullness: 4.5 },
  bend: { bend: 0.2 },
});

/** Pino piñonero (Pinus pinea): fuste alto y desnudo, copa plana en sombrilla. H/D 33. */
export const stonePine = preset({
  height: 380, crown: "umbrella", width: 470, slender: 33, bole: 0.58, angles: [52, 36], scaffolds: 4,
  droop: 0.2, upturn: 0.35, bark: "stonePine", leaf: "needle", needles: true, leafSize: 9, density: 1.2,
  // la sombrilla es una nube espesa de pinceles que miran al cielo, verde gris y oscura
  clusters: { fullness: 6, inner: 0.1, lift: 0.9, nearTip: 14 }, leafColors: deepNeedles(0.5),
  bend: { bend: 0.18 },
});

/** Ciprés columnar (Cupressus sempervirens 'Stricta'): ramas que suben pegadas al tronco. H/D 30. */
export const cypress = preset({
  height: 420, crown: "columnar", width: 80, slender: 30, bole: 0.03, excurrent: true, angles: [18, 9], scaffolds: 18,
  droop: 0.05, upturn: 0.5, zigzag: 0, bark: "cypress", leaf: CYPRESS, needles: true, leafSize: 13, density: 4, foliage: 1, clothed: 50,
  // una columna maciza de ramitas de escamas que suben pegadas: no se ve el tronco
  clusters: { fullness: 12, inner: 0, nearTip: 40, lift: 1.2, twig: 1.4, leaves: [10, 16], arrangement: "brush", petiole: [10, 35] },
  leafColors: deepNeedles(0.75),
  bend: { bend: 0.12, swayTrunk: 1.0 },
});

/**
 * Araucaria (A. araucana): tronco monopódico hasta la punta con verticilos de cinco ramas
 * horizontales, que se vuelven hacia arriba; las bajas se caen y queda la sombrilla sobre
 * un fuste desnudo. Ramas vestidas de hojas en todo su largo. H/D 23.
 */
export const araucaria = preset({
  height: 440, crown: "umbrella", width: 330, slender: 23, bole: 0.55, excurrent: true, whorl: 5, scaffolds: 6,
  angles: [96, 80], droop: 0.25, upturn: 1.1, zigzag: 0, bark: "araucaria", leaf: SCALE, needles: true,
  leafSize: 7, clothed: true, density: 0.6, influence: 5,
  // las ramitas son cuerdas de escamas que terminan vueltas hacia arriba: pinceles largos y
  // cerrados, casi paralelos a su ramita
  clusters: { fullness: 4.5, inner: 0.15, lift: 0.9, twig: 2.6, leaves: [14, 22], petiole: [12, 32], nearTip: 16 },
  leafColors: deepNeedles(0.6),
  bend: { bend: 0.14 },
});

/** Quillay (Quillaja saponaria): copa ancha y densa, ramitas terminales colgantes, corteza gris oscura rasgada. H/D 22. */
export const quillay = preset({
  leafAngles: LEAF_ANGLES.laurel,
  height: 300, crown: "round", width: 300, slender: 22, bole: 0.15, angles: [62, 36], scaffolds: 6,
  droop: 0.5, upturn: 0.1, pendulous: { fraction: 0.25, length: [2, 6] }, bark: "quillay", leaf: QUILLAY,
  leafSize: 8, density: 2, foliage: 1, clusters: { fullness: 5.5, lift: 0.1 },
});

/** Peumo (Cryptocarya alba): tronco recto, copa densa y redonda, hojas oscuras brillantes. H/D 26. */
export const peumo = preset({
  leafAngles: LEAF_ANGLES.laurel,
  height: 340, crown: "round", width: 300, slender: 26, bole: 0.22, angles: [56, 30], scaffolds: 7,
  droop: 0.4, upturn: 0.5, bark: "peumo", leaf: PEUMO, leafSize: 9, density: 2, foliage: 1, clusters: { fullness: 6 },
});

/** Plátano oriental (Platanus orientalis): copa grande redonda, corteza que se descascara en parches. H/D 30. */
export const planeTree = preset({
  leafAngles: LEAF_ANGLES.plane,
  height: 420, crown: "round", width: 400, slender: 30, bole: 0.24, angles: [64, 30], scaffolds: 7,
  droop: 0.55, upturn: 0.5, bark: "plane", leaf: PLANE, leafSize: 12,
});

/** Haya (Fagus sylvatica): corteza lisa y gris, copa ovalada con líder. H/D 32. */
export const beech = preset({
  leafAngles: LEAF_ANGLES.beech, phyllotaxis: 180,
  height: 380, crown: "round", width: 300, slender: 32, bole: 0.2, excurrent: true, angles: [70, 40], scaffolds: 9,
  droop: 0.55, upturn: 0.4, zigzag: 0.1, bark: "beech", leaf: "serrate", leafSize: 9, density: 1.8,
  // las ramitas en planos horizontales, con las hojas en dos filas: los pisos del haya
  clusters: { arrangement: "flat", fullness: 5.5, twig: 2 },
});

/**
 * Secuoya costera (Sequoia sempervirens), un gigante: 2.400 px por omisión. Cono angosto
 * con líder hasta la punta, ramas que salen horizontales o bajan y vuelven la punta hacia
 * arriba, fuste limpio en la mitad de abajo, base ensanchada con contrafuertes. H/D 24.
 */
export const sequoia = preset({
  height: 2400, crown: "conical", width: 760, slender: 24, leonardo: 1.85, bole: 0.42, excurrent: true,
  angles: [104, 72], scaffolds: 30, droop: 0.7, upturn: 0.8, zigzag: 0.04, bark: "sequoia", leaf: "needle",
  needles: true, leafSize: 18, tuft: 6, clothed: 30, density: 2.2, leafColors: deepNeedles(0.55),
  // pinceles colgando de las ramas que bajan: la secuoya se ve como cortinas de ramitas
  clusters: { fullness: 6, size: 1.6, lift: -0.2, nearTip: 16, inner: 0.1 },
  bend: { ...DEFAULT_BEND, bend: 0.12, sway: 3.2, swayTrunk: 0.55 },
});

/**
 * Fresno de montaña (Eucalyptus regnans), el otro gigante: fuste recto y limpio, copa
 * abierta y chica para su tamaño, corteza lisa con una «media» áspera abajo. H/D 35.
 */
export const mountainAsh = preset({
  leafAngles: LEAF_ANGLES.hanging,
  height: 2400, crown: "round", width: 900, slender: 35, leonardo: 2.1, bole: 0.62, angles: [48, 28], scaffolds: 6,
  droop: 0.5, upturn: 0.5, zigzag: 0.08, bark: "eucalyptus", leaf: leafSpec("lanceolate", { name: "eucalyptus", aspect: 0.2, curl: 0.45, tone: { ds: -0.18, dh: 18 } }),
  leafSize: 15, density: 2,
  // la copa abierta de un eucalipto: manojos de hojas colgantes al final de las ramitas, que
  // tapan las ramas finas (desnudas, eran un costillar)
  clusters: { fullness: 4, size: 1, lift: -0.6, twig: 2.4, leaves: [10, 16], nearTip: 30, inner: 0, petiole: [25, 50] },
  bend: { ...DEFAULT_BEND, bend: 0.14, sway: 3.4, swayTrunk: 0.6 },
});

/**
 * Sauce llorón (Salix babylonica): tronco corto, ramas que se arquean y, desde sus puntas,
 * cortinas de ramitas que caen hasta casi el suelo con hojas angostas a lo largo. H/D 25.
 */
export const willow = preset({
  leafAngles: LEAF_ANGLES.hanging,
  // corteza de surcos hondos y ramas finas para lo que cargan (Leonardo con exponente alto: las
  // cortinas tienen cientos de puntas, y con 2,3 el tronco y las ramas salían de elefante)
  height: 380, crown: "weeping", width: 400, slender: 25, bole: 0.18, angles: [50, 30], scaffolds: 6, leonardo: 2.7,
  bark: "oak", leaf: "willow", leafSize: 13, density: 0.9,
  // la cortina: cada racimo es una ramita que cuelga a plomo, larga, con las hojas en espiral a
  // lo largo; no se simulan (serían miles de nodos), se mecen con su nodo
  clusters: { fullness: 7, lift: -3, twig: 5.5, leaves: [16, 24], nearTip: 30, inner: 0.05, petiole: [12, 30], arrangement: "brush", size: 0.9 },
});
