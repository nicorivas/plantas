/* El genoma de una hoja: lo que una especie dice de cómo son sus hojas. De un genoma
 * salen infinitas hojas distintas, porque cada una se construye con su propio azar, su
 * edad y su madurez: ninguna es simétrica, ninguna es idéntica a otra, y las viejas
 * tienen mordidas, bordes secos y manchas.
 *
 * Las siluetas se describen como botánica, no como dibujo: base (cuneada, redondeada,
 * acorazonada, sagitada), ápice, margen (entero, aserrado, doblemente aserrado,
 * dentado, crenado, ondulado, lobulado), nervadura (pinnada, palmeada, paralela).
 */

import type { LeafTone } from "../render/palette";
import type { Fleshy } from "./fleshy";
import type { LeafLook3D } from "../render3d/leaves3d";

/** Un tono de hoja con nombre: lo resuelve la paleta (`leafTone` en `render/palette.ts`). */
export type { LeafTone };

export type Margin = "entire" | "serrate" | "double" | "dentate" | "crenate" | "wavy" | "lobed";
export type Form = "profile" | "palmate" | "fan" | "needle";
export type VeinPattern = "pinnate" | "palmate" | "parallel" | "radial" | "fan" | "acrodromous" | "none";

/**
 * Las venas. Sobre lo de siempre (patrón, cuántas, ángulo, tono, ancho), la jerarquía:
 * el nervio central es de 1.er orden, las secundarias de 2.º (la mitad de ancho, como dice
 * la ley de Murray con n = 2) y el reticulado de 3.º y 4.º, que solo se ve en las hojas
 * grandes y en las que lo tienen de otro color (Fittonia).
 */
export interface Veins {
  pattern: VeinPattern;
  count: number;
  angle: number;
  tone: "pale" | "dark" | "white";
  width: number;
  /** Hasta qué orden llega el color de contraste (`color.vein`): 1 el nervio, 2 las secundarias, 3 el reticulado. Por omisión, todos. */
  colored?: number;
  /** Reticulado entre secundarias: 1 venas de 3.er orden que cruzan de una a otra, 2 además el 4.º. */
  reticulate?: number;
  /** Las secundarias se unen en arcos antes del margen (broquidódromas: Fittonia, aráceas). */
  loops?: boolean;
  /** Una vena que corre junto al borde, a esta fracción del medio ancho hacia adentro. */
  marginal?: number;
  /** Palmeada en una hoja de perfil (begonia): semiángulo del abanico de primarias, en radianes. */
  spread?: number;
  /** Ancho de la banda `color.halo` a lo largo de cada vena, en fracción del largo. */
  halo?: number;
  /** El halo se deshace en plumas hacia la lámina (Frydek, clarinervium); sin esto, es una banda pareja. */
  feather?: boolean;
  /** En una palmeada de perfil, pares de laterales que salen del nervio central en la mitad de arriba (anthurium). */
  laterals?: number;
}

/**
 * Los colores propios de una especie, por nombre de tono. La paleta da la base y el
 * genoma la corrige: sin `blade`, la hoja toma los verdes de la paleta como siempre.
 */
export interface LeafColors {
  /** La lámina. */
  blade?: LeafTone;
  /** Las venas de contraste. */
  vein?: LeafTone;
  /** El nervio central, si es de otro color que las demás venas. */
  midrib?: LeafTone;
  /** Una banda junto a cada vena (Frydek, clarinervium, Syngonium; oscura en la peperomia). */
  halo?: LeafTone;
  /** El dibujo (`pattern`): rayas, pares, bandas, llama, zonas. */
  pattern?: LeafTone;
  /** El segundo color del dibujo: manchas de la maranta, plata de la begonia. */
  pattern2?: LeafTone;
  /** Una banda en el borde. */
  margin?: LeafTone;
  /** El envés. */
  under?: LeafTone;
  /** El color del brote: las hojas nuevas salen así y se van poniendo verdes. */
  young?: LeafTone;
  /** El pecíolo, si no es del color del tallo. */
  petiole?: LeafTone;
}

export type LeafPattern = "calathea" | "pinstripe" | "pairs" | "bands" | "blaze" | "zones" | "stripes";

export interface LeafSpec {
  name: string;
  form: Form;
  /**
   * Silueta de la mitad derecha, de la base al ápice: pares (u, v) con u a lo largo del
   * nervio central (0 la base, 1 el ápice; negativo para lóbulos que van hacia atrás) y
   * v en fracción del medio ancho máximo.
   */
  profile?: readonly (readonly [number, number])[];
  /** Ancho sobre largo. */
  aspect: number;
  /** Cuánto se aparta cada hoja de la silueta ideal. */
  jitter: number;
  /** Diferencia entre las dos mitades. */
  asymmetry: number;
  /** Hojas palmeadas: lóbulos que salen de la base. */
  lobes?: { count: number; spread: number; depth: number; sharp: number };
  /** Abanico (ginkgo): apertura y escotadura del borde. */
  fan?: { spread: number; notch: number };
  margin?: { type: Margin; count: number; depth: number };
  /** Cortes del margen hacia el nervio (Monstera). Dependen de la madurez de la hoja. */
  slits?: { depth: [number, number]; width: number };
  /** Agujeros (fenestraciones) junto al nervio. Dependen de la madurez. */
  fenestrae?: { count: number; size: number };
  /** Rasgaduras a lo largo de las nervaduras paralelas (banano). */
  tears?: { count: [number, number]; depth: [number, number] };
  veins: Veins;
  /** Largo del pecíolo, en fracción del largo de la lámina. */
  petiole: number;
  /** Peltada: el pecíolo se une dentro de la lámina, a esta fracción de la base. */
  peltate?: number;
  /** Curvatura máxima del nervio central, en radianes sobre la lámina. */
  curl: number;
  /** Giro máximo en torno al nervio: una hoja de canto se ve angosta. */
  roll: number;
  /** Cuánto daño acumulan las hojas viejas. 0 ninguno, 1 normal, 2 maltratadas. */
  defects: number;
  /** Jaspeado (pothos, Monstera albo), de 0 a 1. */
  variegation?: number;
  /** Dibujo propio de la especie. */
  pattern?: LeafPattern;
  /** Colores propios de la especie (lámina, venas, dibujo, brote, envés). */
  color?: LeafColors;
  /** Ancho de la banda del borde (`color.margin`), en fracción del largo. */
  edge?: number;
  /** Brillo: la mitad iluminada se aclara más. */
  glossy?: boolean;
  /** Color del envés. */
  under?: "pale" | "purple";
  /**
   * Corrimiento respecto de los verdes de la paleta, y cuál de ellos tomar de base
   * (`pick`, un índice); sin `pick` se elige al azar por planta.
   */
  tone?: { dh?: number; ds?: number; dl?: number; pick?: number };
  /** t5: hoja carnosa, con grosor (suculentas; `leaves/fleshy.ts`). */
  fleshy?: Fleshy;
  /**
   * Cómo es en el espacio, lo que el atlas plano no dice (render3d/leaves3d.ts): doblez por el
   * nervio, curva, translucidez, brillo, terciopelo y cera. Lo que falte se deduce del genoma.
   */
  look3D?: Partial<LeafLook3D>;
}

const P = {
  elliptic: [[0, 0], [0.03, 0.32], [0.12, 0.66], [0.3, 0.94], [0.5, 1], [0.7, 0.9], [0.86, 0.58], [0.96, 0.22], [1, 0]],
  ovate: [[0, 0], [0.02, 0.38], [0.1, 0.8], [0.24, 0.98], [0.38, 1], [0.58, 0.85], [0.78, 0.52], [0.93, 0.18], [1, 0]],
  obovate: [[0, 0], [0.1, 0.22], [0.28, 0.52], [0.48, 0.82], [0.66, 0.98], [0.8, 0.94], [0.92, 0.64], [0.985, 0.26], [1, 0]],
  lanceolate: [[0, 0], [0.04, 0.4], [0.14, 0.82], [0.3, 1], [0.5, 0.92], [0.7, 0.64], [0.87, 0.3], [1, 0]],
  cordate: [[0, 0], [-0.07, 0.28], [-0.09, 0.6], [-0.03, 0.86], [0.1, 1], [0.28, 0.98], [0.5, 0.78], [0.72, 0.46], [0.88, 0.18], [1, 0]],
  acuminate: [[0, 0], [-0.06, 0.3], [-0.07, 0.62], [0, 0.88], [0.12, 1], [0.3, 0.95], [0.52, 0.72], [0.7, 0.42], [0.84, 0.17], [0.93, 0.05], [1, 0]],
  monstera: [[0, 0], [-0.07, 0.3], [-0.09, 0.62], [-0.03, 0.86], [0.08, 0.97], [0.26, 1], [0.46, 0.95], [0.66, 0.78], [0.83, 0.5], [0.94, 0.2], [1, 0]],
  sagittate: [[0, 0], [-0.1, 0.22], [-0.3, 0.55], [-0.42, 0.8], [-0.27, 0.88], [-0.02, 0.98], [0.25, 0.92], [0.5, 0.7], [0.75, 0.4], [0.92, 0.12], [1, 0]],
  lyrate: [[0, 0], [0.05, 0.3], [0.18, 0.46], [0.34, 0.5], [0.46, 0.62], [0.62, 0.9], [0.78, 1], [0.9, 0.86], [0.975, 0.45], [1, 0]],
  oblong: [[0, 0], [0.005, 0.55], [0.03, 0.88], [0.1, 1], [0.5, 1], [0.86, 0.96], [0.95, 0.72], [0.99, 0.32], [1, 0]],
  orbicular: [[0, 0], [-0.03, 0.32], [0.04, 0.7], [0.18, 0.94], [0.38, 1], [0.6, 0.95], [0.8, 0.74], [0.94, 0.4], [1, 0]],
  strap: [[0, 0], [0.02, 0.6], [0.08, 0.92], [0.2, 1], [0.6, 0.95], [0.85, 0.6], [1, 0]],
  // t2
  /** Lóbulos basales hondos que casi se tocan (Anthurium clarinervium). */
  cordateDeep: [[0, 0], [-0.1, 0.22], [-0.17, 0.55], [-0.12, 0.86], [0.04, 1], [0.28, 0.97], [0.52, 0.78], [0.74, 0.48], [0.9, 0.18], [1, 0]],
  /** Ápice truncado con una punta corta (Maranta). */
  truncate: [[0, 0], [0.02, 0.45], [0.1, 0.84], [0.28, 1], [0.6, 0.97], [0.82, 0.8], [0.92, 0.5], [0.96, 0.2], [1, 0]],
  /** Deltoide, ancha en la base (Coleus). */
  deltoid: [[0, 0], [0.01, 0.5], [0.07, 0.9], [0.2, 1], [0.4, 0.86], [0.6, 0.6], [0.8, 0.32], [1, 0]],
} as const;

const base = { jitter: 0.06, asymmetry: 0.06, petiole: 0.25, curl: 0.25, roll: 0.5, defects: 0.6 } as const;
const pinnate = (count: number, angle = 0.8, width = 0.012): LeafSpec["veins"] => ({ pattern: "pinnate", count, angle, tone: "pale", width });

export const LEAVES = {
  elliptic: { ...base, name: "elliptic", form: "profile", profile: P.elliptic, aspect: 0.48, veins: pinnate(7) },
  ovate: { ...base, name: "ovate", form: "profile", profile: P.ovate, aspect: 0.58, veins: pinnate(7) },
  obovate: { ...base, name: "obovate", form: "profile", profile: P.obovate, aspect: 0.55, veins: pinnate(7) },
  lanceolate: { ...base, name: "lanceolate", form: "profile", profile: P.lanceolate, aspect: 0.22, veins: pinnate(9, 0.6), curl: 0.4 },
  cordate: { ...base, name: "cordate", form: "profile", profile: P.cordate, aspect: 0.78, veins: pinnate(5, 0.9) },
  orbicular: { ...base, name: "orbicular", form: "profile", profile: P.orbicular, aspect: 0.88, veins: pinnate(5, 0.95) },
  /** Abedul: aovada, doblemente aserrada. */
  birch: { ...base, name: "birch", form: "profile", profile: P.ovate, aspect: 0.62, margin: { type: "double", count: 14, depth: 0.025 }, veins: pinnate(7, 0.7) },
  /** Haya, olmo: elíptica aserrada. */
  serrate: { ...base, name: "serrate", form: "profile", profile: P.elliptic, aspect: 0.5, margin: { type: "serrate", count: 16, depth: 0.022 }, veins: pinnate(9, 0.7) },
  willow: { ...base, name: "willow", form: "profile", profile: P.lanceolate, aspect: 0.14, margin: { type: "serrate", count: 22, depth: 0.008 }, veins: pinnate(12, 0.5), curl: 0.5, petiole: 0.08 },
  oak: { ...base, name: "oak", form: "profile", profile: P.obovate, aspect: 0.62, margin: { type: "lobed", count: 4.5, depth: 0.55 }, veins: pinnate(5, 0.85), petiole: 0.08 },
  maple: { ...base, name: "maple", form: "palmate", aspect: 1, lobes: { count: 5, spread: 3.5, depth: 0.6, sharp: 2.6 }, margin: { type: "dentate", count: 9, depth: 0.055 }, veins: { pattern: "palmate", count: 5, angle: 0, tone: "pale", width: 0.012 }, petiole: 0.6, roll: 0.45 },
  ivy: { ...base, name: "ivy", form: "palmate", aspect: 1, lobes: { count: 5, spread: 3.4, depth: 0.42, sharp: 1.5 }, veins: { pattern: "palmate", count: 5, angle: 0, tone: "white", width: 0.014 }, petiole: 0.4, tone: { dl: -0.02, pick: 3 }, color: { blade: "dark", vein: "silverGreen" } },
  ginkgo: { ...base, name: "ginkgo", form: "fan", aspect: 1, fan: { spread: 1.7, notch: 0.25 }, veins: { pattern: "fan", count: 16, angle: 0, tone: "pale", width: 0.006 }, petiole: 0.55, defects: 0.3 },
  /** Hiedra del diablo: acorazonada con punta larga, jaspeada de crema. */
  pothos: { ...base, name: "pothos", form: "profile", profile: P.acuminate, aspect: 0.72, veins: pinnate(5, 0.85, 0.014), variegation: 0.55, glossy: true, petiole: 0.3, asymmetry: 0.1 },
  philodendron: { ...base, name: "philodendron", form: "profile", profile: P.acuminate, aspect: 0.66, veins: pinnate(6, 0.8, 0.014), glossy: true, petiole: 0.35, tone: { dl: -0.05 } },
  monstera: {
    ...base, name: "monstera", form: "profile", profile: P.monstera, aspect: 0.92, asymmetry: 0.09,
    slits: { depth: [0.35, 0.7], width: 0.05 }, fenestrae: { count: 9, size: 0.11 },
    veins: pinnate(8, 1.0, 0.016), petiole: 0, curl: 0.18, roll: 0.55, defects: 0.5, tone: { dl: 0.02, ds: 0.03, pick: 0 }, glossy: true,
    color: { blade: "glossy", young: "paleYoung" },
  },
  alocasia: {
    ...base, name: "alocasia", form: "profile", profile: P.sagittate, aspect: 0.6, margin: { type: "wavy", count: 4, depth: 0.012 },
    veins: { pattern: "pinnate", count: 5, angle: 1.0, tone: "white", width: 0.02, marginal: 0.05 }, petiole: 0, glossy: true, under: "purple",
    curl: 0.15, defects: 0.35, tone: { pick: 0 }, color: { blade: "teal", vein: "white", under: "purple" },
  },
  calathea: {
    ...base, name: "calathea", form: "profile", profile: P.elliptic, aspect: 0.55, margin: { type: "wavy", count: 3, depth: 0.008 },
    veins: pinnate(12, 0.95, 0.01), pattern: "calathea", under: "purple", petiole: 0, defects: 0.45, tone: { pick: 0, dl: -0.02 },
  },
  banana: {
    ...base, name: "banana", form: "profile", profile: P.oblong, aspect: 0.36, tears: { count: [2, 9], depth: [0.3, 0.97] },
    veins: { pattern: "parallel", count: 34, angle: 1.3, tone: "pale", width: 0.016 }, petiole: 0, curl: 0.2, roll: 0.4, defects: 1.2, tone: { pick: 0, dh: -4 }, color: { blade: "medium" },
  },
  /** Ficus lira: angosta abajo, ancha arriba, ondulada, con nervios claros. */
  fiddle: {
    ...base, name: "fiddle", form: "profile", profile: P.lyrate, aspect: 0.66, margin: { type: "wavy", count: 4, depth: 0.014 },
    veins: pinnate(7, 0.95, 0.016), glossy: true, petiole: 0.06, curl: 0.15, tone: { pick: 0 }, color: { blade: "dark", vein: "paleYoung" },
  },
  /** Pilea: monedas peltadas, el pecíolo se une al centro. */
  pilea: { ...base, name: "pilea", form: "profile", profile: P.orbicular, aspect: 0.96, peltate: 0.42, veins: { pattern: "radial", count: 9, angle: 0, tone: "pale", width: 0.01 }, petiole: 0, curl: 0.05, roll: 0.7, defects: 0.25 },
  /** Pinna de helecho: lanceolada y profundamente lobulada. */
  pinna: { ...base, name: "pinna", form: "profile", profile: P.lanceolate, aspect: 0.3, margin: { type: "lobed", count: 9, depth: 0.72 }, veins: pinnate(9, 0.8, 0.008), petiole: 0, curl: 0.15, roll: 0.3, defects: 0.25 },
  /** Hoja en cinta: pasto, dracena. */
  strap: { ...base, name: "strap", form: "profile", profile: P.strap, aspect: 0.12, veins: { pattern: "none", count: 0, angle: 0, tone: "pale", width: 0.01 }, petiole: 0, curl: 0.35, roll: 0.3, defects: 0.3 },
  needle: { ...base, name: "needle", form: "needle", aspect: 0.05, veins: { pattern: "none", count: 0, angle: 0, tone: "pale", width: 0 }, petiole: 0, curl: 0.1, roll: 0, defects: 0, jitter: 0.05 },

  // — t2: hojas de venas de contraste y color por especie —
  // Formas, cuentas y colores de `referencias/hojas-y-nervaduras.md` (patentes USPTO en
  // códigos RHS, fotos de Wikimedia Commons medidas y recetas Catppuccin).

  /** Fittonia blanca: ovada, ondulada, una red de venas blancas hasta el 4.º orden, con arcos y vena por el borde. */
  fittonia: {
    ...base, name: "fittonia", form: "profile", profile: P.ovate, aspect: 0.62, margin: { type: "wavy", count: 3, depth: 0.01 },
    veins: { pattern: "pinnate", count: 6, angle: 0.95, tone: "white", width: 0.02, loops: true, marginal: 0.1, reticulate: 2 },
    petiole: 0.2, defects: 0.35, color: { blade: "dark", vein: "white", midrib: "silverGreen", young: "paleYoung" },
  },
  /** Fittonia roja ('Forest Flame'): la misma red en rosa rojizo, el nervio más oscuro y el brote rojo. */
  fittoniaRed: {
    ...base, name: "fittoniaRed", form: "profile", profile: P.ovate, aspect: 0.62, margin: { type: "wavy", count: 3, depth: 0.01 },
    veins: { pattern: "pinnate", count: 6, angle: 0.95, tone: "white", width: 0.02, loops: true, marginal: 0.1, reticulate: 2 },
    petiole: 0.2, defects: 0.35, color: { blade: "dark", vein: "rose", midrib: "red", young: "redYoung" },
  },
  /** Maranta de nervio rojo: oblonga, laterales rojas en espina de pescado, llama clara y manchas oscuras. */
  maranta: {
    ...base, name: "maranta", form: "profile", profile: P.truncate, aspect: 0.58, edge: 0.035,
    veins: { pattern: "pinnate", count: 9, angle: 0.75, tone: "pale", width: 0.024, colored: 2 }, pattern: "blaze", petiole: 0.08, curl: 0.12, defects: 0.4,
    color: { blade: "dark", vein: "red", pattern: "flame", pattern2: "blotch", margin: "edge", under: "burgundy" },
  },
  /** Alocasia 'Frydek': flecha de terciopelo casi negra, venas blancas con un halo lima que se deshace. */
  alocasiaFrydek: {
    ...base, name: "alocasiaFrydek", form: "profile", profile: P.sagittate, aspect: 0.5, margin: { type: "wavy", count: 3, depth: 0.008 },
    veins: { pattern: "pinnate", count: 5, angle: 1.0, tone: "white", width: 0.022, marginal: 0.05, halo: 0.045, feather: true }, petiole: 0, curl: 0.15, defects: 0.3,
    color: { blade: "deep", vein: "white", halo: "limeHalo", under: "burgundy" },
  },
  /** Anthurium clarinervium: corazón de lóbulos hondos, verde casi negro mate, venas blanco plata con halo y reticulado pálido. */
  anthurium: {
    ...base, name: "anthurium", form: "profile", profile: P.cordateDeep, aspect: 0.7,
    veins: { pattern: "palmate", count: 7, angle: 0, tone: "white", width: 0.026, spread: 2.3, laterals: 3, marginal: 0.1, reticulate: 1, colored: 2, halo: 0.022, feather: true },
    petiole: 0, curl: 0.08, roll: 0.35, defects: 0.25, color: { blade: "deep", vein: "ivory", halo: "limeHalo", young: "bronze" },
  },
  /** Philodendron gloriosum: corazón de terciopelo, pocas venas gruesas claras, nervio rosado y margen rosa. */
  gloriosum: {
    ...base, name: "gloriosum", form: "profile", profile: P.cordate, aspect: 0.72, edge: 0.012,
    veins: { pattern: "pinnate", count: 5, angle: 0.9, tone: "white", width: 0.024 }, petiole: 0, curl: 0.12, defects: 0.35,
    color: { blade: "deep", vein: "ivory", midrib: "pink", margin: "rosyEdge", young: "bronze" },
  },
  /** Philodendron 'Birkin': verde oscuro brillante con decenas de rayas finas crema; cada hoja con otro dibujo. */
  birkin: {
    ...base, name: "birkin", form: "profile", profile: P.ovate, aspect: 0.52, veins: { pattern: "pinnate", count: 9, angle: 0.95, tone: "white", width: 0.014 },
    pattern: "pinstripe", glossy: true, petiole: 0.18, defects: 0.3, color: { blade: "dark", vein: "cream", pattern: "cream", young: "paleYoung" },
  },
  /** Caladium: flecha peltada rosada, venas rojas que irradian del nervio y un borde verde. */
  caladium: {
    ...base, name: "caladium", form: "profile", profile: P.sagittate, aspect: 0.64, peltate: 0.1, edge: 0.05,
    veins: { pattern: "pinnate", count: 8, angle: 1.05, tone: "pale", width: 0.018, marginal: 0.08, reticulate: 1 }, petiole: 0, curl: 0.12, defects: 0.4,
    color: { blade: "pinkBlade", vein: "crimson", margin: "green" },
  },
  /** Begonia rex ('Painter's Palette'): oblicua y aserrada, centro burdeo, banda verde con manchas plata y venas oscuras. */
  begoniaRex: {
    ...base, name: "begoniaRex", form: "profile", profile: P.cordate, aspect: 0.68, asymmetry: 0.22, margin: { type: "serrate", count: 18, depth: 0.012 }, edge: 0.012,
    veins: { pattern: "palmate", count: 7, angle: 0, tone: "dark", width: 0.016, spread: 1.9 }, pattern: "zones", petiole: 0.1, curl: 0.1, defects: 0.4,
    color: { blade: "dark", vein: "veinDark", pattern: "burgundy", pattern2: "silver", margin: "veinDark", under: "burgundy" },
  },
  /** Coleus: deltoide y festoneado, chartreuse con venas magenta hasta el reticulado y el centro del mismo color. */
  coleus: {
    ...base, name: "coleus", form: "profile", profile: P.deltoid, aspect: 0.75, margin: { type: "crenate", count: 10, depth: 0.03 },
    veins: { pattern: "pinnate", count: 5, angle: 0.85, tone: "pale", width: 0.026, reticulate: 1 }, pattern: "zones", petiole: 0.22, defects: 0.4,
    color: { blade: "chartreuse", vein: "burgundy", pattern: "burgundy" },
  },
  /** Tradescantia zebrina: angosta y algo suculenta, dos franjas plata a lo largo, envés morado. */
  tradescantia: {
    ...base, name: "tradescantia", form: "profile", profile: P.elliptic, aspect: 0.36, veins: pinnate(4, 0.3, 0.008), pattern: "stripes",
    petiole: 0, curl: 0.2, roll: 0.4, defects: 0.25, edge: 0.012, color: { blade: "grayGreen", pattern: "silver", margin: "purple", under: "purple" },
  },
  /** Peperomia sandía: peltada, plateada, con bandas verde oscuro sobre las venas que corren hacia el ápice. */
  peperomia: {
    ...base, name: "peperomia", form: "profile", profile: P.ovate, aspect: 0.76, peltate: 0.28,
    veins: { pattern: "acrodromous", count: 10, angle: 0, tone: "dark", width: 0.012, halo: 0.03 }, glossy: true, petiole: 0, curl: 0.06, roll: 0.6, defects: 0.25,
    color: { blade: "silverGreen", vein: "green", halo: "green", petiole: "rose" },
  },
  /** Calathea ornata: elíptica, pares de rayas rosadas (blancas en las viejas) entre el nervio y el borde, envés morado. */
  calatheaOrnata: {
    ...base, name: "calatheaOrnata", form: "profile", profile: P.elliptic, aspect: 0.5, veins: pinnate(16, 1.0, 0.01), pattern: "pairs",
    glossy: true, under: "purple", petiole: 0, defects: 0.35, color: { blade: "dark", pattern: "pink", pattern2: "white", under: "purple" },
  },
  /** Calathea orbifolia: redonda y ondulada, bandas plata anchas entre las secundarias, contraste bajo. */
  calatheaOrbifolia: {
    ...base, name: "calatheaOrbifolia", form: "profile", profile: P.orbicular, aspect: 0.9, margin: { type: "wavy", count: 4, depth: 0.01 },
    veins: pinnate(9, 1.05, 0.012), pattern: "bands", petiole: 0, curl: 0.1, defects: 0.35, color: { blade: "medium", pattern: "orbifolia", under: "silverGreen" },
  },
  /** Syngonium: flecha verde con crema a lo largo de las venas, brote verde lima pálido. */
  syngonium: {
    ...base, name: "syngonium", form: "profile", profile: P.sagittate, aspect: 0.48,
    veins: { pattern: "pinnate", count: 5, angle: 1.0, tone: "white", width: 0.016, marginal: 0.1, halo: 0.05 }, petiole: 0, curl: 0.12, defects: 0.35,
    color: { blade: "edge", vein: "cream", halo: "creamHalo", young: "paleYoung" },
  },
  /** Ficus elastica: elíptica, coriácea, verde oscuro brillante; las nuevas salen bronceadas. */
  rubber: {
    ...base, name: "rubber", form: "profile", profile: P.elliptic, aspect: 0.46, veins: pinnate(14, 1.25, 0.016), glossy: true, petiole: 0.12, curl: 0.1, defects: 0.3,
    color: { blade: "glossy", young: "bronze" },
  },
  /** Zamioculcas: folíolo elíptico grueso, verde oscuro de cera. */
  zamioculcas: {
    ...base, name: "zamioculcas", form: "profile", profile: P.elliptic, aspect: 0.42, veins: pinnate(5, 0.7, 0.008), glossy: true, petiole: 0.03, curl: 0.12, defects: 0.15,
    tone: { dl: -0.04 }, color: { blade: "glossy" },
  },
  /** Eucalipto adulto: lanceolada y falcada, glauca. */
  eucalyptus: {
    ...base, name: "eucalyptus", form: "profile", profile: P.lanceolate, aspect: 0.18, veins: pinnate(10, 0.55, 0.008), petiole: 0.12, curl: 0.55, defects: 0.4,
    color: { blade: "glaucous" },
  },
  /** Pothos neón: la forma del pothos, sin jaspeado, verde lima. */
  pothosNeon: {
    ...base, name: "pothosNeon", form: "profile", profile: P.acuminate, aspect: 0.72, veins: pinnate(5, 0.85, 0.014), glossy: true, petiole: 0.3, asymmetry: 0.1,
    color: { blade: "lime" },
  },

  // — t3: hojas de las especies nuevas (species/foliage.ts) —
  // Formas, proporciones y colores de `referencias/especies-y-maceteros.md` (NCSU, IFAS,
  // llifle, patentes), con los tonos con nombre de la paleta.

  /** Sansevieria: espada rígida y larga, de punta aguda, con bandas transversales gris azuladas sobre verde oscuro. */
  sansevieria: {
    ...base, name: "sansevieria", form: "profile", profile: [[0, 0], [0.02, 0.55], [0.08, 0.86], [0.25, 1], [0.55, 0.97], [0.8, 0.7], [0.94, 0.3], [1, 0]], aspect: 0.085,
    veins: { pattern: "pinnate", count: 12, angle: 1.45, tone: "dark", width: 0.003, colored: 0 }, pattern: "bands",
    petiole: 0, curl: 0.06, roll: 0.3, defects: 0.25, color: { blade: "dark", pattern: "glaucous" },
  },
  /** Cinta (Chlorophytum 'Vittatum'): lineal, con una franja crema ancha al centro y puntas que se secan. */
  chlorophytum: {
    ...base, name: "chlorophytum", form: "profile", profile: [[0, 0], [0.01, 0.7], [0.05, 0.95], [0.2, 1], [0.6, 0.92], [0.85, 0.6], [0.96, 0.22], [1, 0]], aspect: 0.07,
    veins: { pattern: "pinnate", count: 0, angle: 0.3, tone: "white", width: 0.022 },
    petiole: 0, curl: 0.5, roll: 0.35, defects: 0.5, color: { blade: "medium", vein: "cream" },
  },
  /** Folíolo de palmera areca: lineal y angosto, de punta fina, verde amarillento, con el nervio claro. */
  areca: {
    ...base, name: "areca", form: "profile", profile: [[0, 0], [0.03, 0.5], [0.12, 0.9], [0.35, 1], [0.65, 0.84], [0.88, 0.42], [1, 0]], aspect: 0.1,
    veins: { pattern: "pinnate", count: 0, angle: 0.3, tone: "pale", width: 0.014 },
    petiole: 0, curl: 0.35, roll: 0.45, defects: 0.45, color: { blade: "chartreuse" },
  },
  /** Folíolo de kentia: más largo, más angosto y más oscuro; cuelga del raquis. */
  kentia: {
    ...base, name: "kentia", form: "profile", profile: [[0, 0], [0.03, 0.5], [0.12, 0.9], [0.35, 1], [0.65, 0.84], [0.88, 0.42], [1, 0]], aspect: 0.085,
    veins: { pattern: "pinnate", count: 0, angle: 0.3, tone: "pale", width: 0.012 },
    petiole: 0, curl: 0.4, roll: 0.4, defects: 0.35, color: { blade: "dark", vein: "paleYoung" },
  },
  /** Ave del paraíso (Strelitzia reginae): oblonga como la del banano, gris verdosa, de nervio claro; se rasga menos. */
  strelitzia: {
    ...base, name: "strelitzia", form: "profile", profile: [[0, 0], [0.03, 0.4], [0.1, 0.76], [0.26, 0.96], [0.5, 1], [0.74, 0.92], [0.9, 0.6], [0.98, 0.2], [1, 0]], aspect: 0.4,
    tears: { count: [0, 4], depth: [0.2, 0.7] }, margin: { type: "wavy", count: 3, depth: 0.008 },
    veins: { pattern: "parallel", count: 26, angle: 1.2, tone: "pale", width: 0.014, colored: 1 },
    petiole: 0, curl: 0.15, roll: 0.35, defects: 0.6, tone: { dl: -0.08 }, color: { blade: "glaucous", midrib: "flame", vein: "flame" },
  },
  /** Espatifilo: elíptica acuminada, verde oscuro brillante, de nervios hundidos casi paralelos. */
  spathiphyllum: {
    ...base, name: "spathiphyllum", form: "profile", profile: [[0, 0], [0.03, 0.3], [0.12, 0.68], [0.3, 0.95], [0.48, 1], [0.66, 0.88], [0.82, 0.55], [0.92, 0.22], [1, 0]], aspect: 0.4,
    margin: { type: "wavy", count: 3, depth: 0.006 }, veins: { pattern: "pinnate", count: 14, angle: 0.75, tone: "dark", width: 0.01 },
    glossy: true, petiole: 0.04, curl: 0.3, defects: 0.4, color: { blade: "dark", young: "paleYoung" },
  },
  /** Orquídea Phalaenopsis: oblonga, ancha y carnosa, brillante, con el surco al medio y el borde rojizo. */
  phalaenopsis: {
    ...base, name: "phalaenopsis", form: "profile", profile: [[0, 0], [0.02, 0.5], [0.1, 0.8], [0.3, 0.95], [0.6, 1], [0.82, 0.9], [0.94, 0.6], [0.99, 0.25], [1, 0]], aspect: 0.38,
    veins: { pattern: "pinnate", count: 0, angle: 0.3, tone: "dark", width: 0.016 }, glossy: true, edge: 0.012,
    petiole: 0, curl: 0.3, roll: 0.3, defects: 0.2, color: { blade: "edge", margin: "burgundy", under: "burgundy" },
  },
  /** Pinna del helecho de Boston: lanceolada, angosta, con un aserrado leve; verde claro amarillento. */
  nephrolepis: {
    ...base, name: "nephrolepis", form: "profile", profile: P.lanceolate, aspect: 0.3, margin: { type: "serrate", count: 10, depth: 0.014 },
    veins: pinnate(5, 0.7, 0.008), petiole: 0, curl: 0.15, roll: 0.3, defects: 0.3, tone: { dh: -6 }, color: { blade: "medium" },
  },

  // — t5: hojas carnosas (suculentas) —
  // Proporciones y dibujo de `referencias/cactus-y-suculentas.md` §4: la patente de una
  // Echeveria (hoja de 4,2 × 1,6 × 0,7 cm), Aloe vera (25–50 × 4,5–7 cm, dientes cada 1–2 cm),
  // Haworthiopsis attenuata, Haworthia cooperi, Agave americana, Crassula ovata, Sedum
  // morganianum, Curio rowleyanus y Lithops. Sin nervaduras a la vista: el dibujo es el grosor.

  /** Echeveria: oblanceolada, cóncava, de punta mucronada; pruina y punta rosada. */
  echeveria: {
    ...base, name: "echeveria", form: "profile", aspect: 0.38, jitter: 0.05, asymmetry: 0.05,
    profile: [[0, 0], [0.04, 0.45], [0.18, 0.72], [0.42, 0.92], [0.64, 1], [0.8, 0.93], [0.91, 0.68], [0.975, 0.3], [1, 0]],
    veins: { pattern: "none", count: 0, angle: 0, tone: "pale", width: 0 }, petiole: 0, curl: 0.1, roll: 0.12, defects: 0.06,
    fleshy: { thick: 0.45, bloom: 0.85, blush: 0.75 },
  },
  /** Aloe vera: lanceolada y larga, dientes pálidos y firmes, manchas blancas (más en las jóvenes). */
  aloe: {
    ...base, name: "aloe", form: "profile", aspect: 0.24, jitter: 0.04,
    profile: [[0, 0], [0.02, 0.85], [0.1, 1], [0.32, 0.9], [0.58, 0.66], [0.8, 0.38], [0.94, 0.13], [1, 0]],
    margin: { type: "dentate", count: 16, depth: 0.011 },
    veins: { pattern: "none", count: 0, angle: 0, tone: "pale", width: 0 }, petiole: 0, curl: 0.15, roll: 0.1, defects: 0.2,
    fleshy: { thick: 0.35, bloom: 0.35, teeth: true, spots: 4, tones: { tooth: "aloeTooth" } },
  },
  /** Haworthiopsis attenuata (cebra): angosta, se afina en punta, con bandas de tubérculos blancos. */
  haworthia: {
    ...base, name: "haworthia", form: "profile", aspect: 0.2, jitter: 0.04,
    profile: [[0, 0], [0.02, 0.75], [0.08, 1], [0.3, 0.82], [0.6, 0.5], [0.85, 0.2], [1, 0]],
    veins: { pattern: "none", count: 0, angle: 0, tone: "pale", width: 0 }, petiole: 0, curl: 0.1, roll: 0.1, defects: 0.15,
    fleshy: { thick: 0.5, bands: 0.075 },
  },
  /** Haworthia cooperi: corta y regordeta, con la punta translúcida y estriada (la ventana). */
  cooperi: {
    ...base, name: "cooperi", form: "profile", aspect: 0.48, jitter: 0.05,
    profile: [[0, 0], [0.03, 0.6], [0.15, 0.9], [0.4, 1], [0.65, 0.95], [0.85, 0.72], [0.96, 0.35], [1, 0]],
    veins: { pattern: "none", count: 0, angle: 0, tone: "pale", width: 0 }, petiole: 0, curl: 0.08, roll: 0.1, defects: 0.1,
    fleshy: { thick: 0.7, window: "tip", blush: 0.15 },
  },
  /** Agave americana: larga y triangular, rígida y glauca; dientes pardos, espina terminal, la huella de la vecina. */
  agave: {
    // 15 cm de ancho sobre 0,9 m de largo: la más ancha de la referencia; más angosta se lee como pasto
    ...base, name: "agave", form: "profile", aspect: 0.17, jitter: 0.03,
    profile: [[0, 0], [0.02, 0.85], [0.1, 1], [0.35, 0.88], [0.65, 0.55], [0.88, 0.2], [1, 0]],
    margin: { type: "dentate", count: 14, depth: 0.013 },
    veins: { pattern: "none", count: 0, angle: 0, tone: "pale", width: 0 }, petiole: 0, curl: 0.06, roll: 0.08, defects: 0.3,
    fleshy: { thick: 0.3, bloom: 0.6, teeth: true, spine: 0.05, imprint: true },
  },
  /** Crassula ovata (jade): obovada en cuña, gruesa, de borde rojo. */
  jade: {
    ...base, name: "jade", form: "profile", aspect: 0.58, jitter: 0.05,
    profile: [[0, 0], [0.06, 0.3], [0.25, 0.6], [0.5, 0.88], [0.72, 1], [0.88, 0.9], [0.97, 0.55], [1, 0]],
    veins: { pattern: "none", count: 0, angle: 0, tone: "pale", width: 0 }, petiole: 0.03, curl: 0.12, roll: 0.25, defects: 0.2, glossy: true,
    fleshy: { thick: 0.4, rim: 0.022, bloom: 0.1 },
  },
  /** Sedum morganianum (cola de burro): huso curvo, glauco, con cera. */
  sedum: {
    ...base, name: "sedum", form: "profile", aspect: 0.42, jitter: 0.05,
    profile: [[0, 0], [0.05, 0.55], [0.2, 0.9], [0.45, 1], [0.7, 0.85], [0.9, 0.45], [1, 0]],
    veins: { pattern: "none", count: 0, angle: 0, tone: "pale", width: 0 }, petiole: 0, curl: 0.3, roll: 0.15, defects: 0.05,
    fleshy: { thick: 0.9, bloom: 0.7 },
  },
  /** Curio rowleyanus (perla): una esfera con una puntita y una ventana en media luna. */
  pearl: {
    ...base, name: "pearl", form: "profile", aspect: 0.92, jitter: 0.04, asymmetry: 0.03,
    profile: [[0, 0], [0.03, 0.55], [0.15, 0.9], [0.35, 1], [0.6, 0.93], [0.8, 0.68], [0.92, 0.35], [0.97, 0.12], [1, 0]],
    veins: { pattern: "none", count: 0, angle: 0, tone: "pale", width: 0 }, petiole: 0.22, curl: 0.05, roll: 0.15, defects: 0.05,
    fleshy: { thick: 1, window: "moon" },
  },
  /** Lithops: media piedra, truncada arriba, con la ventana oscura y puntos y líneas rojas. */
  lithops: {
    ...base, name: "lithops", form: "profile", aspect: 1.0, jitter: 0.04, asymmetry: 0.04,
    // sale ancha de la tierra (lo enterrado no se ve): sin la cintura de una hoja con base
    profile: [[0, 0], [0.015, 0.62], [0.12, 0.76], [0.45, 0.93], [0.75, 1], [0.88, 0.92], [0.96, 0.68], [0.995, 0.3], [1, 0]],
    veins: { pattern: "none", count: 0, angle: 0, tone: "pale", width: 0 }, petiole: 0, curl: 0, roll: 0.05, defects: 0.1,
    fleshy: { thick: 0.6, window: "top", tones: { window: "lithopsWindow" } },
  },
} satisfies Record<string, LeafSpec>;

export type LeafName = keyof typeof LEAVES;

/** Un genoma por nombre, con cambios encima: leafSpec("maple", { defects: 1.5 }). */
export function leafSpec(name: LeafName, overrides: Partial<LeafSpec> = {}): LeafSpec {
  return { ...(LEAVES[name] as LeafSpec), ...overrides };
}

export function resolveLeaf(l: LeafSpec | LeafName | undefined, fallback: LeafName): LeafSpec {
  if (!l) return LEAVES[fallback] as LeafSpec;
  return typeof l === "string" ? (LEAVES[l] as LeafSpec) : l;
}
