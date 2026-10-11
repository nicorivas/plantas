/* La tabla de árboles: cómo crece cada especie, formalizado.
 *
 * Cada registro tiene tres partes, y lo que cada valor dice de dónde sale:
 *
 * - `architecture`: la arquitectura botánica. El modelo de Hallé y Oldeman (1970; Hallé, Oldeman y
 *   Tomlinson 1978: todo árbol, al menos de joven, sigue uno de 23) y los rasgos que lo definen:
 *   tronco monopódico (sigue de su yema) o simpódico (lo continúa una lateral), ejes ortótropos
 *   (hacia arriba) o plagiótropos (de lado), crecimiento rítmico o continuo, flor terminal o
 *   lateral; y la forma adulta: excurrente (un eje hasta la punta) o decurrente (se abre en ramas
 *   parecidas, por reiteración del modelo). `tier`: ramas por piso (1, en espiral). Ojo: un árbol
 *   templado sigue su modelo de joven; de adulto lo reitera desde yemas dormidas y deja de
 *   parecerse a él (Hallé, Oldeman y Tomlinson 1978, p. 226; Tomlinson 1983). Por ahora la
 *   arquitectura documenta y ordena; del generador solo mueve `adult` (excurrente) y `tier`.
 * - `form`: la forma, sin unidades: fracciones del alto y grados. Es lo que mueve el generador.
 * - `look`: lo que es del dibujo y no del árbol (corteza, hoja, racimos, colores, movimiento) y el
 *   tamaño del ejemplar por omisión, en px.
 *
 * `sources` dice de dónde sale cada valor de `architecture` y de `form`: `measured` (medido en
 * árboles reales: la calibración de la parte 2, informes/2026-10-11-tabla-de-arboles/), `source`
 * (la literatura, con la cita), `genus` (la literatura, pero del género), `estimate` (a ojo, con
 * criterio, para que se vea bien; la mayoría de los números todavía). Las fuentes largas están en
 * referencias/arboles-y-tallos.md.
 *
 * `optionsFrom` traduce un registro a las opciones de `tree()` (o de `conifer()`); trees.ts arma
 * de aquí los árboles con nombre, y un árbol pasado a la tabla sale idéntico al de antes
 * (test/tabla-de-arboles.test.ts).
 */

import { mix } from "../core/color";
import { leafSpec } from "../leaves/spec";
import { DEFAULT_BEND } from "../physics/bend";
import type { CrownShape } from "./architecture";
import type { ConiferOptions } from "./conifer";
import { LEAF_ANGLES } from "./phyllotaxis";
import { type TreeOptions, crownShade } from "./tree";
import type { Palette } from "./types";

/** Los 23 modelos arquitectónicos de Hallé y Oldeman. */
export type HalleModel =
  | "Holttum" | "Corner" | "Tomlinson" | "Chamberlain" | "Leeuwenberg" | "Schoute" | "Koriba" | "Prévost" | "Fagerlind" | "Petit"
  | "Nozeran" | "Aubréville" | "Scarrone" | "Stone" | "Rauh" | "Attims" | "Massart" | "Roux" | "Cook" | "Champagnat" | "Mangenot" | "Troll" | "McClure";

export interface Architecture {
  /** El modelo de Hallé y Oldeman; null si no se encontró. */
  model: HalleModel | null;
  trunk: "monopodial" | "sympodial";
  axes: "orthotropic" | "plagiotropic" | "mixed";
  growth: "rhythmic" | "continuous";
  flowering: "terminal" | "lateral" | null;
  /** La forma adulta: un eje hasta la punta, o ramas parecidas (por reiteración del modelo). */
  adult: "excurrent" | "decurrent";
  /** Ramas madre por piso: 1, en espiral (137,5°); 5, los verticilos de la araucaria. */
  tier: number;
}

export interface Form {
  crown: CrownShape;
  /** Fuste limpio: fracción del alto bajo la primera rama. */
  bole: number;
  /** Ángulo de las ramas madre con el tronco, abajo y arriba, en grados. */
  angles: [number, number];
  /** Niveles de ramas madre. */
  scaffolds: number;
  /** Giro entre ramas madre seguidas, en grados; sin valor, el de la forma de copa (137,5 casi siempre). */
  divergence?: number;
  /** Cuánto bajan las ramas largas por su peso, y cuánto vuelven las puntas a la luz (negativo: cuelgan). */
  droop: number;
  upturn: number;
  /** Zigzag simpodial de las ramitas, en radianes. */
  zigzag?: number;
  /** Ramitas colgantes desde las puntas: fracción de puntas y largo en segmentos. */
  pendulous?: { fraction: number; length: [number, number] };
  /** Esbeltez: alto sobre diámetro del tronco. */
  slender?: number;
  /** Exponente de la regla de Leonardo. */
  leonardo?: number;
  /** Tronco torcido, de 0 a 1. */
  gnarl?: number;
}

export type Confidence = "measured" | "source" | "genus" | "estimate";
export interface Source { confidence: Confidence; ref?: string; note?: string }

export interface TreeRecord {
  id: string;
  name: string;
  latin: string;
  /** Qué generador lo hace: `tree()` (colonización) o `conifer()` (cono de verticilos). */
  generator: "tree" | "conifer";
  architecture: Architecture;
  form: Form;
  /** El ejemplar por omisión, en px, y lo que es del dibujo. */
  look: TreeOptions & { height: number };
  /** De dónde sale cada valor (claves: las de `architecture` y `form`). */
  sources: Partial<Record<keyof Architecture | keyof Form, Source>>;
}

/* ── fuentes que se repiten ─────────────────────────────────────────────── */

const HOT = "Hallé, Oldeman y Tomlinson 1978, Tropical Trees and Forests (https://horizon.documentation.ird.fr/exl-doc/pleins_textes/divers20-09/09318.pdf)";
const BC2007 = "Barthélémy y Caraglio 2007, Plant architecture (https://pmc.ncbi.nlm.nih.gov/articles/PMC2802949/)";
const PR2000 = "Prusinkiewicz y Remphrey 2000, tabla de modelos (https://www.algorithmicbotany.org/papers/catm.tree2000.pdf)";
const WP1995 = "Weber y Penn 1995, apéndice (https://courses.cs.duke.edu/fall02/cps124/resources/p119-weber.pdf)";
const WYTHAM = "Calders y otros 2022, Wytham Woods: 19 Quercus robur escaneados con láser y reconstruidos con TreeQSM (https://zenodo.org/records/7307956)";
const DEMOL = "Demol y otros 2021: 15 Fagus sylvatica de Bélgica escaneados con láser y reconstruidos con TreeQSM (https://zenodo.org/records/4557401)";
/** Calibrado: el valor que, en el generador, da la arquitectura medida (informes/2026-10-11-tabla-de-arboles/informe.md). */
const meas = (ref: string, note: string): Source => ({ confidence: "measured", ref, note });
const ELOY = "Eloy 2011: 1,8 < Δ < 2,3 (https://arxiv.org/pdf/1105.2591)";
const est = (note?: string): Source => ({ confidence: "estimate", note });
const src = (ref: string, note?: string): Source => ({ confidence: "source", ref, note });
const gen = (ref: string, note?: string): Source => ({ confidence: "genus", ref, note });
/** Lo que se ajustó a ojo para que la especie se lea, en todas las de antes de la calibración. */
const FORM_EST = { crown: est(), bole: est(), angles: est(), scaffolds: est(), droop: est(), upturn: est(), zigzag: est(), pendulous: est(), gnarl: est() };

/* ── genomas de hoja y colores que no están en la librería ─────────────── */

/**
 * Las agujas de la paleta llevadas hacia su verde oscuro: el turquesa de `needles` en un pino o
 * un ciprés se leía celeste. `k` cuánto (0,5: verde gris de un piñonero; 0,75: casi negro).
 */
const deepNeedles = (k: number) => (p: Palette) => p.needles.map((c, i) => mix(c, i === 2 ? p.leaves[0] : crownShade(p), k));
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
const EUCALYPTUS = leafSpec("lanceolate", { name: "eucalyptus", aspect: 0.2, curl: 0.45, tone: { ds: -0.18, dh: 18 } });

/* ── la tabla ───────────────────────────────────────────────────────────── */

export const TREES = {
  oak: {
    id: "oak", name: "Roble", latin: "Quercus robur", generator: "tree",
    architecture: { model: "Rauh", trunk: "monopodial", axes: "orthotropic", growth: "rhythmic", flowering: "lateral", adult: "decurrent", tier: 1 },
    // calibrado con robles escaneados (antes: ángulos 66° y 24°, caída 0,75, vuelta 0,65, giro 137,5°)
    form: { crown: "spreading", bole: 0.16, angles: [92, 65], scaffolds: 7, divergence: 90, droop: 0, upturn: 1.45, zigzag: 0.12, slender: 28 },
    look: { height: 360, width: 400, leafAngles: LEAF_ANGLES.oak, bark: "oak", leaf: "oak", leafSize: 18 },
    sources: {
      ...FORM_EST, model: gen(HOT, "p. 227: «probablemente la mayoría de las especies de Quercus tienen este modelo»; PR2000 también"),
      trunk: gen(HOT, "definición de Rauh, p. 221"), axes: gen(HOT, "p. 221"), growth: gen(HOT, "p. 221"), flowering: gen(HOT, "p. 221: flor siempre lateral"),
      adult: src(HOT, "p. 226: «casi imposible encontrar un fresno, roble o arce que siga exacto el modelo»: el adulto se bifurca y reitera"), tier: gen(HOT, "p. 221"),
      angles: meas(WYTHAM, "da ramas madre a 64° del tronco abajo y 69° arriba; los robles medidos, 67° y 81° (antes 40° y 71°)"),
      divergence: meas(WYTHAM, "da 85° entre ramas madre seguidas; los medidos, 92° (antes 130°)"),
      droop: meas(WYTHAM, "con la vuelta: las puntas de las ramas madre suben 17°; las medidas, 19° (antes bajaban 26°). Son robles de arboleda: uno solitario puede tener las bajas más caídas"),
      upturn: meas(WYTHAM, "ver `droop`; en el borde de la búsqueda (hasta 1,45)"),
      slender: src(WP1995, "roble negro de California: Ratio 0,015 → H/D 28; los de Wytham dan 33 (27–40)"),
    },
  },
  birch: {
    id: "birch", name: "Abedul", latin: "Betula pendula", generator: "tree",
    architecture: { model: null, trunk: "sympodial", axes: "orthotropic", growth: "rhythmic", flowering: "lateral", adult: "excurrent", tier: 1 },
    form: { crown: "flame", bole: 0.2, angles: [55, 30], scaffolds: 10, droop: 0.5, upturn: 0.2, pendulous: { fraction: 0.6, length: [4, 12] }, slender: 38 },
    look: {
      height: 400, width: 210, leafAngles: LEAF_ANGLES.birch, bark: "birch", leaf: "birch", leafSize: 8, density: 1.8,
      // las ramitas cuelgan en cortinas: los racimos son borlas que cuelgan de ellas (largas, finas y en
      // espiral, como un sauce chico), y una copa liviana. Con racimos en abanico (`spray`) y apenas
      // caídos, el abedul en 3D se leía como matas y perdía lo colgante que el 2D sí tenía
      clusters: { fullness: 3, lift: -2.5, twig: 4, leaves: [10, 14], nearTip: 24, inner: 0.05, petiole: [15, 35], arrangement: "brush", size: 0.9 },
    },
    sources: {
      ...FORM_EST, model: est("sin modelo en la literatura revisada; HOT pone a su pariente Alnus incana en Attims (p. 231)"),
      trunk: gen(HOT, "p. 56: Betula es «seudomonopódico»: parece un eje, pero cada año lo continúa una yema lateral"), axes: est(), growth: est(), flowering: est(),
      adult: est("líder casi hasta arriba"), tier: est(), slender: est("35–40, estimación de referencias/arboles-y-tallos.md"),
    },
  },
  olive: {
    id: "olive", name: "Olivo", latin: "Olea europaea", generator: "tree",
    architecture: { model: null, trunk: "sympodial", axes: "mixed", growth: "rhythmic", flowering: "lateral", adult: "decurrent", tier: 1 },
    form: { crown: "spreading", bole: 0.3, angles: [58, 34], scaffolds: 5, droop: 0.35, upturn: 0.5, zigzag: 0.14, slender: 9, leonardo: 1.8, gnarl: 0.9 },
    look: {
      height: 240, width: 290, leafAngles: LEAF_ANGLES.olive, bark: "olive", leaf: OLIVE, leafSize: 12, density: 2.4, foliage: 1, clothed: 40,
      clusters: { fullness: 4.5 }, bend: { bend: 0.2 },
    },
    sources: {
      ...FORM_EST, model: est("sin fuente que lo asigne; Rauh es probable (crecimiento rítmico, flores axilares)"), trunk: est(), axes: est(),
      growth: src("Mezghani y otros 2007 (https://revues.cirad.fr/index.php/fruits/article/download/35948/34726/37991)", "rítmico, con tres flujos de crecimiento al año"),
      flowering: src("Mezghani y otros 2007", "inflorescencias axilares"), adult: est(), tier: est(),
      slender: est("un olivo viejo; referencias/arboles-y-tallos.md da 15–20 de joven"), leonardo: est(`dentro del rango de ${ELOY}`),
    },
  },
  stonePine: {
    id: "stonePine", name: "Pino piñonero", latin: "Pinus pinea", generator: "tree",
    architecture: { model: "Rauh", trunk: "monopodial", axes: "orthotropic", growth: "rhythmic", flowering: "lateral", adult: "decurrent", tier: 1 },
    form: { crown: "umbrella", bole: 0.58, angles: [52, 36], scaffolds: 4, droop: 0.2, upturn: 0.35, slender: 33 },
    look: {
      height: 380, width: 470, bark: "stonePine", leaf: "needle", needles: true, leafSize: 9, density: 1.2,
      // la sombrilla es una nube espesa de pinceles que miran al cielo, verde gris y oscura
      clusters: { fullness: 6, inner: 0.1, lift: 0.9, nearTip: 14 }, leafColors: deepNeedles(0.5), bend: { bend: 0.18 },
    },
    sources: {
      ...FORM_EST, model: gen(HOT, "p. 226: «la mayoría de las especies de Pinus tienen este modelo»; p. 327"), trunk: gen(HOT, "p. 221"), axes: gen(HOT, "p. 221"),
      growth: gen(HOT, "p. 221"), flowering: gen(HOT, "p. 221"), adult: est("la sombrilla del adulto; HOT p. 327: los pinos reiteran poco"), tier: gen(HOT, "p. 221"), bole: est("0,6–0,7, estimación de referencias/arboles-y-tallos.md"),
      slender: est("≈ 33 por 30 m de alto y 0,9 m de diámetro (referencias/arboles-y-tallos.md)"),
    },
  },
  cypress: {
    id: "cypress", name: "Ciprés", latin: "Cupressus sempervirens 'Stricta'", generator: "tree",
    architecture: { model: null, trunk: "monopodial", axes: "orthotropic", growth: "continuous", flowering: "lateral", adult: "excurrent", tier: 1 },
    form: { crown: "columnar", bole: 0.03, angles: [18, 9], scaffolds: 18, droop: 0.05, upturn: 0.5, zigzag: 0, slender: 30 },
    look: {
      height: 420, width: 80, bark: "cypress", leaf: CYPRESS, needles: true, leafSize: 13, density: 4, foliage: 1, clothed: 50,
      // una columna maciza de ramitas de escamas que suben pegadas: no se ve el tronco
      clusters: { fullness: 12, inner: 0, nearTip: 40, lift: 1.2, twig: 1.4, leaves: [10, 16], arrangement: "brush", petiole: [10, 35] },
      leafColors: deepNeedles(0.75), bend: { bend: 0.12, swayTrunk: 1.0 },
    },
    sources: {
      ...FORM_EST, model: est(`sin modelo en HOT; ramificación «difusa» en Cupressaceae y reiteración importante (${BC2007}, fig. 21): Rauh o Attims según si el crecimiento es rítmico`),
      trunk: est(), axes: est(), growth: est(), flowering: est(), adult: est(), tier: est(),
      crown: src("12–18 m de alto por 0,9 m de ancho (https://landscapeplants.oregonstate.edu/plants/cupressus-sempervirens-stricta)"), slender: est(),
    },
  },
  araucaria: {
    id: "araucaria", name: "Araucaria", latin: "Araucaria araucana", generator: "tree",
    architecture: { model: "Rauh", trunk: "monopodial", axes: "orthotropic", growth: "rhythmic", flowering: "lateral", adult: "excurrent", tier: 5 },
    form: { crown: "umbrella", bole: 0.55, angles: [96, 80], scaffolds: 6, droop: 0.25, upturn: 1.1, zigzag: 0, slender: 23 },
    look: {
      height: 440, width: 330, bark: "araucaria", leaf: SCALE, needles: true, leafSize: 7, clothed: true, density: 0.6, influence: 5,
      // las ramitas son cuerdas de escamas que terminan vueltas hacia arriba: pinceles largos y
      // cerrados, casi paralelos a su ramita
      clusters: { fullness: 4.5, inner: 0.15, lift: 0.9, twig: 2.6, leaves: [14, 22], petiole: [12, 32], nearTip: 16 },
      leafColors: deepNeedles(0.6), bend: { bend: 0.14 },
    },
    sources: {
      ...FORM_EST, model: src(HOT, "p. 226, en la lista de Rauh: «Araucaria araucana (Molina) Koch». El género suele ser Massart (A. heterophylla); según Falaschi y otros 2011, lo decide si las ramas son plagiótropas u ortótropas"),
      trunk: src(HOT, "p. 221"), axes: src(HOT, "p. 221: ortótropas, aunque salen horizontales y se vuelven hacia arriba"), growth: src(HOT, "p. 221"),
      flowering: est("los conos femeninos son terminales en las ramitas (Grosfeld y otros 1999)"),
      adult: est("tronco monopódico hasta la punta; reiteración solo ocasional (Grosfeld y otros 1999, https://publications.cirad.fr/une_notice.php?dk=391919)"), tier: est("verticilos de cinco ramas"), bole: est("0,6–0,7, estimación de referencias/arboles-y-tallos.md"), slender: est(),
    },
  },
  quillay: {
    id: "quillay", name: "Quillay", latin: "Quillaja saponaria", generator: "tree",
    architecture: { model: null, trunk: "monopodial", axes: "orthotropic", growth: "continuous", flowering: "terminal", adult: "decurrent", tier: 1 },
    form: { crown: "round", bole: 0.15, angles: [62, 36], scaffolds: 6, droop: 0.5, upturn: 0.1, pendulous: { fraction: 0.25, length: [2, 6] }, slender: 22 },
    look: { height: 300, width: 300, leafAngles: LEAF_ANGLES.laurel, bark: "quillay", leaf: QUILLAY, leafSize: 8, density: 2, foliage: 1, clusters: { fullness: 5.5, lift: 0.1 } },
    sources: {
      ...FORM_EST, model: est("sin datos en la literatura revisada"), trunk: est(), axes: est(), growth: est(), flowering: est(), adult: est(), tier: est(),
      pendulous: est("ramas terminales colgantes (referencias/arboles-y-tallos.md)"), slender: est(),
    },
  },
  peumo: {
    id: "peumo", name: "Peumo", latin: "Cryptocarya alba", generator: "tree",
    architecture: { model: null, trunk: "monopodial", axes: "orthotropic", growth: "continuous", flowering: "lateral", adult: "decurrent", tier: 1 },
    form: { crown: "round", bole: 0.22, angles: [56, 30], scaffolds: 7, droop: 0.4, upturn: 0.5, slender: 26 },
    look: { height: 340, width: 300, leafAngles: LEAF_ANGLES.laurel, bark: "peumo", leaf: PEUMO, leafSize: 9, density: 2, foliage: 1, clusters: { fullness: 6 } },
    sources: {
      ...FORM_EST, model: est("HOT p. 205 pone un Cryptocarya de Nueva Caledonia en Roux (crecimiento continuo, ramas plagiótropas): dudoso para el peumo, de clima mediterráneo"),
      trunk: est(), axes: est(), growth: est(), flowering: est(), adult: est(), tier: est(), slender: est(),
    },
  },
  planeTree: {
    id: "planeTree", name: "Plátano oriental", latin: "Platanus orientalis", generator: "tree",
    architecture: { model: null, trunk: "sympodial", axes: "orthotropic", growth: "rhythmic", flowering: "lateral", adult: "decurrent", tier: 1 },
    form: { crown: "round", bole: 0.24, angles: [64, 30], scaffolds: 7, droop: 0.55, upturn: 0.5, slender: 30 },
    look: { height: 420, width: 400, leafAngles: LEAF_ANGLES.plane, bark: "plane", leaf: PLANE, leafSize: 12 },
    sources: {
      ...FORM_EST, model: est("el estudio es Caraglio y Edelin 1990 (Bull. Soc. Bot. Fr. 137: 279–291), que no se pudo leer"),
      trunk: gen(BC2007, "fig. 18C: simpódico, porque la punta del brote muere"), axes: est(), growth: est(), flowering: est(), adult: est(), tier: est(), slender: est(),
    },
  },
  beech: {
    id: "beech", name: "Haya", latin: "Fagus sylvatica", generator: "tree",
    architecture: { model: "Troll", trunk: "sympodial", axes: "plagiotropic", growth: "rhythmic", flowering: "lateral", adult: "excurrent", tier: 1 },
    // calibrado con hayas escaneadas (antes: ángulos 70° y 40°, caída 0,55, vuelta 0,4, giro 137,5°)
    form: { crown: "round", bole: 0.2, angles: [85, 50], scaffolds: 9, divergence: 90, droop: 0, upturn: 1.45, zigzag: 0.1, slender: 32 },
    look: {
      height: 380, width: 300, leafAngles: LEAF_ANGLES.beech, phyllotaxis: 180, bark: "beech", leaf: "serrate", leafSize: 9, density: 1.8,
      // las ramitas en planos horizontales, con las hojas en dos filas: los pisos del haya
      clusters: { arrangement: "flat", fullness: 5.5, twig: 2 },
    },
    sources: {
      ...FORM_EST, model: src(HOT, "p. 250, en la lista de Troll: «Fagus sylvatica L., beech, Europe, Rauh 1939a»; Letort y otros (https://arxiv.org/pdf/1010.5145)"),
      trunk: src(HOT, "definición de Troll, p. 242: el tronco se arma superponiendo ejes"), axes: src(HOT, "p. 242: todos los ejes plagiótropos, la base se endereza después"),
      growth: est(), flowering: est(), adult: est("copa ovalada con líder"), tier: est(),
      angles: meas(DEMOL, "da ramas madre a 67° del tronco abajo y 49° arriba; las hayas medidas, 65° y 42° (antes 62° y 44°)"),
      divergence: meas(DEMOL, "da 93° entre ramas madre seguidas; las medidas, 97° (antes 131°)"),
      droop: meas(DEMOL, "con la vuelta: las puntas suben 12°; las medidas, 23° (antes bajaban 7°)"),
      upturn: meas(DEMOL, "ver `droop`; en el borde de la búsqueda (hasta 1,45)"),
      bole: est("las hayas medidas crecieron en bosque: fuste de 0,46 del alto y copa angosta (0,19 del alto); esto es una de jardín"),
      crown: est("ver `bole`"),
      slender: est("las hayas medidas, de bosque, dan 68; una de jardín, crecida sola, es mucho menos esbelta"),
    },
  },
  sequoia: {
    id: "sequoia", name: "Secuoya costera", latin: "Sequoia sempervirens", generator: "tree",
    architecture: { model: "Massart", trunk: "monopodial", axes: "plagiotropic", growth: "rhythmic", flowering: "lateral", adult: "excurrent", tier: 1 },
    form: { crown: "conical", bole: 0.42, angles: [104, 72], scaffolds: 30, droop: 0.7, upturn: 0.8, zigzag: 0.04, slender: 24, leonardo: 1.85 },
    look: {
      height: 2400, width: 760, bark: "sequoia", leaf: "needle", needles: true, leafSize: 18, tuft: 6, clothed: 30, density: 2.2, leafColors: deepNeedles(0.55),
      // pinceles colgando de las ramas que bajan: la secuoya se ve como cortinas de ramitas
      clusters: { fullness: 6, size: 1.6, lift: -0.2, nearTip: 16, inner: 0.1 },
      bend: { ...DEFAULT_BEND, bend: 0.12, sway: 3.2, swayTrunk: 0.55 },
    },
    sources: {
      ...FORM_EST, model: src(HOT, "p. 198, en la lista de Massart: «Sequoia sempervirens (D. Don) Endl., redwood», con ramas apenas plagiótropas: «cuán cerca está de Rauh»"),
      trunk: src(HOT, "definición de Massart"), axes: src(HOT, "p. 198"), growth: src(HOT, "definición de Massart"), flowering: est(),
      adult: est("los viejos reiteran mucho el tronco (Sillett y Van Pelt 2007)"), tier: est("Massart tiene pisos; en la secuoya se notan poco"),
      bole: est("fuste limpio en la mitad de abajo, estimación de referencias/arboles-y-tallos.md"), slender: est("10 y 24 en referencias/arboles-y-tallos.md"),
      leonardo: est(`dentro del rango de ${ELOY}`),
    },
  },
  mountainAsh: {
    id: "mountainAsh", name: "Fresno de montaña", latin: "Eucalyptus regnans", generator: "tree",
    architecture: { model: "Attims", trunk: "monopodial", axes: "orthotropic", growth: "continuous", flowering: "lateral", adult: "decurrent", tier: 1 },
    form: { crown: "round", bole: 0.62, angles: [48, 28], scaffolds: 6, droop: 0.5, upturn: 0.5, zigzag: 0.08, slender: 35, leonardo: 2.1 },
    look: {
      height: 2400, width: 900, leafAngles: LEAF_ANGLES.hanging, bark: "eucalyptus", leaf: EUCALYPTUS, leafSize: 15, density: 2,
      // la copa abierta de un eucalipto: manojos de hojas colgantes al final de las ramitas, que
      // tapan las ramas finas (desnudas, eran un costillar)
      clusters: { fullness: 4, size: 1, lift: -0.6, twig: 2.4, leaves: [10, 16], nearTip: 30, inner: 0, petiole: [25, 50] },
      bend: { ...DEFAULT_BEND, bend: 0.14, sway: 3.4, swayTrunk: 0.6 },
    },
    sources: {
      ...FORM_EST, model: src(HOT, "p. 230: «E. regnans es al parecer lo mismo [Attims], por la descripción de Cremer (1972)»; tentativo"),
      trunk: src(HOT, "definición de Attims, p. 228"), axes: src(HOT, "p. 228"), growth: src(HOT, "p. 231: continuo"), flowering: src(HOT, "p. 228: siempre lateral"),
      adult: est(), tier: est(), slender: est(), leonardo: est(`dentro del rango de ${ELOY}`),
    },
  },
  willow: {
    id: "willow", name: "Sauce llorón", latin: "Salix babylonica", generator: "tree",
    architecture: { model: null, trunk: "sympodial", axes: "mixed", growth: "rhythmic", flowering: "lateral", adult: "decurrent", tier: 1 },
    // Leonardo con exponente alto: las cortinas tienen cientos de puntas, y con 2,3 el tronco y las
    // ramas salían de elefante
    form: { crown: "weeping", bole: 0.18, angles: [50, 30], scaffolds: 6, droop: 0.45, upturn: -0.4, slender: 25, leonardo: 2.7 },
    look: {
      height: 380, width: 400, leafAngles: LEAF_ANGLES.hanging, bark: "oak", leaf: "willow", leafSize: 13, density: 0.9,
      // la cortina: cada racimo es una ramita que cuelga a plomo, larga, con las hojas en espiral a
      // lo largo; no se simulan (serían miles de nodos), se mecen con su nodo
      clusters: { fullness: 7, lift: -3, twig: 5.5, leaves: [16, 24], nearTip: 30, inner: 0.05, petiole: [12, 30], arrangement: "brush", size: 0.9 },
    },
    sources: {
      ...FORM_EST, model: est("sin modelo en la literatura revisada; el porte llorón recuerda a Champagnat (inferencia)"),
      trunk: gen(HOT, "p. 56: Salix es «seudomonopódico», simpódico por sustitución"), axes: est(), growth: est(), flowering: est(), adult: est(), tier: est(),
      droop: est("los de la copa `weeping`"), upturn: est("los de la copa `weeping`; Weber y Penn dan AttractionUp −3 al sauce"),
      slender: est("Weber y Penn dan 17 al sauce; con 17 el tronco se veía muy grueso para la cortina"),
      leonardo: est("sobre el rango de Eloy (1,8–2,3), a propósito: ver arriba"),
    },
  },
  japaneseMaple: {
    id: "japaneseMaple", name: "Arce japonés", latin: "Acer palmatum", generator: "tree",
    architecture: { model: "Rauh", trunk: "monopodial", axes: "orthotropic", growth: "rhythmic", flowering: "lateral", adult: "decurrent", tier: 1 },
    form: { crown: "spreading", bole: 0.2, angles: [72, 42], scaffolds: 6, droop: 0.5, upturn: 0.5, zigzag: 0.08 },
    look: { height: 210, width: 280, leaf: "maple", leafSize: 9, autumn: true, bark: "beech" },
    sources: {
      ...FORM_EST, model: gen(HOT, "p. 226: Acer pseudoplatanus y A. rubrum en Rauh; PR2000: el arce, ejemplo templado de Rauh"), trunk: gen(HOT, "p. 221"),
      axes: gen(HOT, "p. 221"), growth: gen(HOT, "p. 221"), flowering: gen(HOT, "p. 221"),
      adult: est(), tier: gen(HOT, "p. 221"), crown: est(), bole: est("el de la copa `spreading`"), angles: est("los de la copa `spreading`"), scaffolds: est("los de la copa `spreading`"),
      droop: est("el de la copa `spreading`"), upturn: est("el de la copa `spreading`"), zigzag: est("el de la copa `spreading`"), slender: est("30, el de `tree()`"),
    },
  },
  cherry: {
    id: "cherry", name: "Cerezo", latin: "Prunus serrulata", generator: "tree",
    architecture: { model: "Troll", trunk: "sympodial", axes: "plagiotropic", growth: "rhythmic", flowering: "lateral", adult: "decurrent", tier: 1 },
    form: { crown: "round", bole: 0.26, angles: [62, 32], scaffolds: 6, droop: 0.6, upturn: 0.6, zigzag: 0.07 },
    look: { height: 290, width: 290, leaf: "ovate", blossoms: 0.55 },
    sources: {
      ...FORM_EST, model: gen(PR2000, "Prunus como ejemplo de Troll; en conflicto: HOT no asigna Prunus y pone a Malus pumila en Rauh (p. 198)"),
      trunk: gen(PR2000), axes: gen(PR2000), growth: est(), flowering: est(`ramitas cortas con flores laterales en Prunus avium (${BC2007}, fig. 15)`),
      adult: est(), tier: est(), crown: est(), bole: est("el de la copa `round`"), angles: est("los de la copa `round`"), scaffolds: est("los de la copa `round`"),
      droop: est("el de la copa `round`"), upturn: est("el de la copa `round`"), zigzag: est("el de la copa `round`"), slender: est("30, el de `tree()`"),
    },
  },
  silverFir: {
    id: "silverFir", name: "Abeto", latin: "Abies alba", generator: "conifer",
    architecture: { model: "Massart", trunk: "monopodial", axes: "plagiotropic", growth: "rhythmic", flowering: "lateral", adult: "excurrent", tier: 1 },
    form: { crown: "conical", bole: 0, angles: [90, 90], scaffolds: 0, droop: 0.5, upturn: 0.5 },
    look: { height: 270 },
    sources: {
      model: src(HOT, "p. 198: «Abies alba Mill., Europe, Debazac 1966»; Taugourdeau y otros 2011: «desarrollo monopódico estricto (modelo de Massart)»"),
      trunk: src(HOT, "definición de Massart, p. 192"), axes: src(HOT, "p. 192"), growth: src(HOT, "p. 192"), flowering: est(), adult: src(HOT, "p. 192: el árbol de Navidad"), tier: est(),
      crown: est("`conifer()`: un cono de verticilos"), droop: est("el de `conifer()`"), upturn: est("el de `conifer()`"),
      bole: est("`conifer()` no tiene fuste limpio"), angles: est("`conifer()` saca las ramas horizontales y las dobla por su peso"), scaffolds: est("`conifer()` pone un verticilo por paso"),
    },
  },
} satisfies Record<string, TreeRecord>;

export type TreeId = keyof typeof TREES;

/** Las opciones de `tree()` que salen de un registro (las de `look` más las de la forma y la arquitectura). */
export function optionsFrom(r: TreeRecord): TreeOptions {
  const f = r.form, a = r.architecture;
  return {
    ...r.look,
    crown: f.crown, bole: f.bole, angles: f.angles, scaffolds: f.scaffolds, divergence: f.divergence, droop: f.droop, upturn: f.upturn,
    zigzag: f.zigzag, pendulous: f.pendulous, slender: f.slender, leonardo: f.leonardo, gnarl: f.gnarl,
    excurrent: a.adult === "excurrent", whorl: a.tier,
  };
}

/** Las de `conifer()`: el alto, el ancho de la base si lo trae y cuánto bajan y suben las ramas. */
export function coniferOptionsFrom(r: TreeRecord): ConiferOptions {
  return { height: r.look.height, width: r.look.width, droop: r.form.droop, upturn: r.form.upturn };
}
