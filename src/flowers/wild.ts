/* Genomas de las flores silvestres, de prado y chilenas (f3-silvestres), con sus variedades.
 *
 * Cuentas, tamaños, formas y colores de referencias/flores-especies.md §2 y §3 (con su fuente:
 * nzflora, fichas del MMA, Trees and Shrubs Online, patentes); los arquetipos, de su §5: pétalos
 * libres (amapola, botón de oro, copihue, azulillo, alstroemeria), campana o embudo (campanula,
 * añañuca), bilabiada en bolsa (capachito), capítulo (margarita, diente de león, aciano,
 * milenrama), cabezuela (trébol). Una variedad es el mismo genoma con otros colores (`recolor`) o,
 * a veces, con otra forma (la margarita de césped, la amapola de Islandia).
 *
 * Los colores van por paleta. En mocha no hay rojo oscuro ni amarillo de verdad: los rojos van
 * hacia un escarlata o un carmesí y los amarillos hacia un dorado (lo mismo que aprendió f2-jardin:
 * con la receta pastel la amapola salía salmón y el diente de león, crema).
 */

import { mix } from "../core/color";
import { type Cat, LATTE, MOCHA, PARTS, pair } from "./colors";
import type { Hue, PetalPattern } from "./petal";
import { BELLFLOWER, DAISY, POPPY } from "./catalog";
import type { FlowerSpec, Whorl } from "./spec";
import { pistil, sepals, stamens } from "./spec";

/** Un color con una receta por paleta. */
const two = (m: (c: Cat) => string, l: (c: Cat) => string): Hue => pair(m(MOCHA), l(LATTE));

/** El escarlata de mocha (la amapola, la añañuca roja): el durazno hacia un rojo de verdad. */
const SCARLET = "#c81e1e";
/** El carmesí de mocha (el copihue): el rojo de la paleta hacia un granate. */
const CRIMSON = "#8c1c32";
/** El dorado hacia el que van los amarillos de mocha (el mismo de f2-jardin). */
const GOLD = "#f0b020";
/** El blanco de pétalo. */
const WHITE = PARTS.white;

/**
 * Otra variedad del mismo genoma: `paint` recibe cada verticilo y devuelve lo que cambia (color,
 * envés, dibujo). Lo que no devuelve queda igual. (La misma idea que `recolor` de f2-jardin.)
 */
export function repaint(f: FlowerSpec, name: string, paint: (w: Whorl, i: number) => (Partial<Whorl> & { pattern?: PetalPattern }) | undefined): FlowerSpec {
  return {
    ...f, name,
    whorls: f.whorls.map((w, i) => {
      const c = paint(w, i);
      if (!c) return w;
      const { pattern, ...rest } = c;
      return { ...w, ...rest, petal: pattern ? { ...w.petal, pattern: { ...w.petal.pattern, ...pattern } } : w.petal };
    }),
  };
}

const corolla = (w: Whorl) => w.organ === "petal" || w.organ === "tepal" || w.organ === "ligule";

/** Una variedad que solo cambia el color de la corola (y, si se da, su dibujo). */
const tint = (f: FlowerSpec, name: string, color: Hue, pattern?: PetalPattern) =>
  repaint(f, name, (w) => (corolla(w) ? { color, pattern } : undefined));

/* ─── amapola ───────────────────────────────────────────────────────────────── */

/**
 * El rojo de la amapola (real `#d8231f`). La receta de la referencia daba en mocha un salmón
 * (`#f7a196`, lo que vieron el motor y su revisión): ahora el durazno va hacia un escarlata, que
 * sigue claro para leerse sobre el fondo oscuro.
 */
export const POPPY_SCARLET = two((c) => mix(c.peach, SCARLET, 0.55), (c) => mix(c.peach, c.red, 0.65));

/** Amapola (Papaver rhoeas), la del motor con el rojo de verdad. */
export const POPPY_WILD: FlowerSpec = tint(POPPY, "amapola", POPPY_SCARLET);

/**
 * Las amapolas: la silvestre; la Shirley (la selección de jardín de la misma especie, rosada con el
 * borde blanco y sin mancha negra); la blanca de mancha oscura; la de ojo blanco (la mancha basal
 * a veces es blanca, nzflora), y la de Islandia (P. nudicaule): naranja, satinada, sin mancha.
 */
export const POPPIES: Record<string, FlowerSpec> = {
  red: POPPY_WILD,
  shirley: tint(POPPY, "amapola Shirley", two((c) => mix(c.red, c.flamingo, 0.25), (c) => mix(mix(c.red, c.pink, 0.45), c.base, 0.2)),
    { eye: two((c) => mix(c.rosewater, c.text, 0.4), (c) => c.white), eyeTo: 0.14, edge: WHITE, edgeWidth: 0.12 }),
  white: tint(POPPY, "amapola blanca", WHITE, { eye: PARTS.eye, eyeTo: 0.2 }),
  whiteEye: tint(POPPY, "amapola de ojo blanco", POPPY_SCARLET, { eye: two((c) => mix(c.rosewater, c.text, 0.3), (c) => c.white), eyeTo: 0.17 }),
  iceland: repaint(POPPY, "amapola de Islandia", (w) =>
    corolla(w) ? { color: two((c) => mix(c.peach, "#e8590c", 0.45), (c) => mix(c.peach, c.yellow, 0.25)), petal: { ...w.petal, finish: "satin", wave: 0.04, pattern: { claw: two(() => GOLD, (c) => c.yellow), clawTo: 0.18, veins: 7, veinDark: 0.08 } } } : undefined),
};

/* ─── margarita ─────────────────────────────────────────────────────────────── */

/** El disco amarillo: en mocha la receta del motor sale durazno; hacia el dorado. */
const DISC_GOLD = two((c) => mix(c.yellow, GOLD, 0.75), (c) => c.yellow);
/** La margarita del motor con el disco dorado. */
const DAISY_GOLD: FlowerSpec = repaint(DAISY, "margarita", (w) => (w.organ === "disc" ? { color: DISC_GOLD } : undefined));

/**
 * Margarita de césped (Bellis perennis): un capítulo chico de ~40 lígulas angostas en dos vueltas,
 * blancas con la punta rosada (más de noche: se cierra), y un disco amarillo; sin hojas en el escapo.
 */
const BELLIS: FlowerSpec = {
  ...DAISY_GOLD, name: "margarita de césped",
  whorls: [
    DAISY_GOLD.whorls[0],
    { ...DAISY_GOLD.whorls[1], count: 40, rows: 2, radius: 0.32, petal: { ...DAISY_GOLD.whorls[1].petal, aspect: 0.16, teeth: 0, tip: 0.1,
      pattern: { tip: two((c) => mix(c.pink, c.red, 0.35), (c) => mix(c.pink, c.red, 0.3)), tipFrom: 0.72 } } },
    { ...DAISY_GOLD.whorls[2], length: 0.38 },
  ],
};

/**
 * Las margaritas: la común (Leucanthemum vulgare); la shasta (L. × superbum, de jardín: más grande,
 * ~32 lígulas anchas); la de césped (Bellis), y la de las Canarias (Argyranthemum frutescens, la
 * margarita de maceta: lígulas finas y disco chico).
 */
export const DAISIES: Record<string, FlowerSpec> = {
  common: DAISY_GOLD,
  shasta: { ...DAISY_GOLD, name: "margarita shasta", whorls: [DAISY_GOLD.whorls[0], { ...DAISY_GOLD.whorls[1], count: 32, petal: { ...DAISY_GOLD.whorls[1].petal, aspect: 0.3 } }, DAISY_GOLD.whorls[2]] },
  bellis: BELLIS,
  marguerite: { ...DAISY_GOLD, name: "margarita de las Canarias", whorls: [DAISY_GOLD.whorls[0], { ...DAISY_GOLD.whorls[1], count: 18, petal: { ...DAISY_GOLD.whorls[1].petal, aspect: 0.22, teeth: 0 } }, { ...DAISY_GOLD.whorls[2], length: 0.3 }] },
};

/* ─── diente de león ────────────────────────────────────────────────────────── */

/** El amarillo del diente de león (real `#f5b800`): mocha hacia el dorado, latte el amarillo. */
const DANDELION_YELLOW = two((c) => mix(c.yellow, GOLD, 0.7), (c) => mix(c.yellow, "#e8b400", 0.5));

/** Brácteas del involucro: las de adentro erguidas y apretadas; las de afuera echadas atrás. */
const dandelionBracts = (open: number): Whorl[] => [
  { organ: "bract", count: 10, spiral: true, color: PARTS.bract, length: 0.45, radius: 0.22, height: -0.12, angle: [0.12, open, 0.1], budLength: 1, fate: "never",
    petal: { aspect: 0.16, widest: 0.4, claw: 0.7, tip: 0.85, cup: 0.3, curl: 0.4, thickness: 0.03, translucency: 0.3 } },
  { organ: "bract", count: 14, spiral: true, color: two((c) => mix(c.green, c.base, 0.3), (c) => mix(c.green, c.text, 0.2)), length: 0.5, radius: 0.2, height: -0.05, angle: [0.05, 0.25, -0.1], budLength: 1, fate: "never",
    petal: { aspect: 0.14, widest: 0.4, claw: 0.8, tip: 0.8, cup: 0.6, curl: -0.1, thickness: 0.03, translucency: 0.3 } },
];

/**
 * Diente de león (Taraxacum officinale): un capítulo de solo lígulas (de 40 a más de 100, sin
 * flores de disco), en espiral áurea y en varias vueltas, las de adentro más cortas y erguidas; la
 * punta de cada lígula con cinco dientes. Las brácteas de afuera echadas atrás. Cuando termina, la
 * cabeza se cierra (las lígulas vuelven hacia el eje y se secan) y queda un botón: de ahí sale el
 * reloj (`DANDELION_CLOCK`).
 */
export const DANDELION: FlowerSpec = {
  name: "diente de león", face: "sun", open: 0.1, last: 0.45, wilt: 0.15, fate: "wither",
  whorls: [
    ...dandelionBracts(2.3),
    { organ: "ligule", count: 110, spiral: true, rows: 6, color: DANDELION_YELLOW, length: 1, radius: 0.16, height: 0.02, angle: [0.04, 1.45, -1.0], jitter: 0.04, budLength: 0.35,
      petal: { aspect: 0.19, widest: 0.8, claw: 0.45, tip: 0, teeth: 5, toothDepth: 0.04, cup: 0.12, curl: 0.05, thickness: 0.012, finish: "satin", translucency: 0.7, pigment: 0.55,
        pattern: { veins: 3, veinDark: 0.08 } } },
  ],
};

/** El blanco del vilano: casi transparente, con el pico pardo del aquenio abajo. */
const PAPPUS = two((c) => mix(c.white, "#f4f4f0", 0.5), (c) => mix(c.white, c.overlay0, 0.12));
const BEAK = two((c) => mix(c.overlay1, c.peach, 0.2), (c) => mix(c.overlay1, c.peach, 0.25));

/** Una vuelta de aquenios con su vilano, a un ángulo del eje: el reloj es una esfera de ellas. */
const pappusRow = (count: number, open: number): Whorl => ({
  organ: "stamen", count, color: PAPPUS, length: 1, radius: 0.14, height: 0.08, angle: [0.03, open, 0], jitter: 0.06, fate: "drop", budLength: 0.28,
  petal: { aspect: 0.075, widest: 0.95, claw: 0.02, tip: 0, cup: 0, curl: 0, thickness: 0.012, finish: "powder", translucency: 0.92, pigment: 0.5,
    pattern: { claw: BEAK, clawTo: 0.42 } },
});

/**
 * El reloj del diente de león: la cabeza que se cerró después de florecer se abre otra vez como una
 * esfera de aquenios, cada uno con su pico y su paraguas de vilano (real: aquenio de 3 mm, pico de
 * 7–10, vilano de 5–7). En botón es la cabeza cerrada con las brácteas apretadas y un mechón blanco;
 * al final los aquenios se van con el viento (`drop`). El escapo del reloj es más alto.
 */
export const DANDELION_CLOCK: FlowerSpec = {
  name: "reloj de diente de león", face: "up", open: 0.12, last: 0.5, wilt: 0.25, fate: "drop",
  whorls: [
    ...dandelionBracts(2.7),
    pappusRow(7, 0.12), pappusRow(15, 0.5), pappusRow(21, 0.9), pappusRow(25, 1.3), pappusRow(25, 1.7), pappusRow(21, 2.1), pappusRow(14, 2.5), pappusRow(7, 2.85),
    // el receptáculo pelado, verde claro, que asoma entre los aquenios
    { organ: "disc", count: 1, color: two((c) => mix(c.green, c.text, 0.5), (c) => mix(c.green, c.white, 0.5)), length: 0.2, radius: 0, height: 0.04, angle: [1.4, 1.5], fuse: 1, budLength: 1,
      petal: { aspect: 1, claw: 1, widest: 0.5, tip: 0, cup: 0, curl: 0.8, thickness: 0.05, translucency: 0.2, finish: "powder" } },
  ],
};

export const DANDELIONS: Record<string, FlowerSpec> = { common: DANDELION, clock: DANDELION_CLOCK };

/* ─── campanula ─────────────────────────────────────────────────────────────── */

/** Las campanulas: la azul (C. rotundifolia), la blanca (hay en la misma especie) y la lila. */
export const BELLFLOWERS: Record<string, FlowerSpec> = {
  blue: BELLFLOWER,
  white: tint(BELLFLOWER, "campanula blanca", WHITE, { veins: 3, veinDark: 0.05 }),
  lilac: tint(BELLFLOWER, "campanula lila", two((c) => mix(c.mauve, c.pink, 0.25), (c) => mix(c.mauve, c.base, 0.3))),
};

/* ─── aciano ────────────────────────────────────────────────────────────────── */

/** El azul del aciano (protocianina, real `#3b5fd0`): mocha el azul de la paleta hacia ese azul. */
const CORNFLOWER_BLUE = two((c) => mix(c.blue, "#3b5fd0", 0.4), () => "#4063d4");

/**
 * Aciano (Centaurea cyanus): un capítulo sin lígulas. El involucro es una urna de brácteas verde
 * grisáceo con un apéndice de flecos negros (el borde oscuro dentado); las flores de afuera,
 * agrandadas, son embudos estériles de cinco a siete dientes hondos, radiantes; las de adentro, chicas
 * y oscuras, con las anteras asomando.
 */
export const CORNFLOWER: FlowerSpec = {
  name: "aciano", face: "stalk", open: 0.1, last: 0.55, wilt: 0.15, fate: "wither",
  whorls: [
    { organ: "bract", count: 14, spiral: true, color: two((c) => mix(c.green, c.overlay1, 0.45), (c) => mix(c.green, c.overlay1, 0.4)), length: 0.46, radius: 0.2, height: -0.4, angle: [0.15, 0.3, 0.05], budLength: 1, fate: "never",
      petal: { aspect: 0.62, widest: 0.6, claw: 0.7, tip: 0.2, teeth: 6, toothDepth: 0.05, cup: 0.9, curl: -0.1, thickness: 0.03, translucency: 0.25,
        pattern: { edge: two((c) => mix(c.crust, c.overlay0, 0.3), (c) => mix(c.text, c.crust, 0.2)), edgeWidth: 0.2 } } },
    { organ: "petal", count: 13, spiral: true, color: CORNFLOWER_BLUE, length: 1, radius: 0.2, height: 0.14, angle: [0.12, 1.0, 0.45], jitter: 0.16, budLength: 0.35,
      petal: { aspect: 0.48, widest: 0.92, claw: 0.06, tip: 0, teeth: 5, toothDepth: 0.2, cup: 2.1, curl: 0.3, reflex: 0.15, thickness: 0.014, finish: "powder", translucency: 0.7, pigment: 0.55,
        pattern: { veins: 5, veinDark: 0.12 } } },
    // las flores del centro: tubitos oscuros con la antera clara
    { organ: "stamen", count: 16, spiral: true, color: two((c) => mix(c.mauve, c.base, 0.55), (c) => mix(c.mauve, c.text, 0.65)), length: 0.42, radius: 0.04, height: 0.14, angle: [0.08, 0.45, 0.2], jitter: 0.12, budLength: 0.6,
      petal: { aspect: 0.22, widest: 0.8, claw: 0.5, tip: 0.3, cup: 0.4, curl: 0.15, thickness: 0.03, translucency: 0.3, pattern: { tip: two((c) => mix(c.lavender, c.text, 0.4), (c) => mix(c.mauve, c.white, 0.55)), tipFrom: 0.75 } } },
  ],
};

/** Los acianos: el azul silvestre y los cultivares de jardín rosa, blanco y granate ('Black Ball'). */
export const CORNFLOWERS: Record<string, FlowerSpec> = {
  blue: CORNFLOWER,
  pink: tint(CORNFLOWER, "aciano rosa", two((c) => mix(c.pink, c.red, 0.45), (c) => mix(mix(c.pink, c.red, 0.3), c.base, 0.15))),
  white: tint(CORNFLOWER, "aciano blanco", WHITE),
  maroon: tint(CORNFLOWER, "aciano granate", two((c) => mix(c.maroon, "#6e1630", 0.55), (c) => mix(c.maroon, c.text, 0.45))),
};

/* ─── trébol ────────────────────────────────────────────────────────────────── */

/**
 * Una cabezuela de trébol como un objeto (flores-especies.md §5.6: sus florecitas miden 2 a 4 px):
 * las florecitas papilionáceas son piezas en vueltas desde arriba (0,25 rad del eje) hasta abajo, y
 * la cabeza mira arriba. Al marchitarse solo las de abajo se doblan hacia el tallo y se ponen
 * pardas (en el trébol las viejas cuelgan y se secan desde la base de la cabezuela, observación de
 * la referencia); las de arriba quedan.
 */
function cloverHead(name: string, color: Hue, top: Hue, globe: number): FlowerSpec {
  // cada florecita nace en la superficie de la bola (centro a 0,34, radio 0,28) y sale hacia afuera
  const floret = (count: number, a: number, len: number, c: Hue, fate: Whorl["fate"]): Whorl => ({
    organ: "petal", count, spiral: true, color: c, length: len, radius: 0.28 * Math.sin(a), height: 0.34 + 0.28 * Math.cos(a), angle: [0.05, a, 0.9], jitter: 0.12, budLength: 0.5, fate,
    petal: { aspect: 0.2, widest: 0.7, claw: 0.35, tip: 0.3, cup: 1.7, curl: -0.2, thickness: 0.035, finish: "powder", translucency: 0.55, pigment: 0.6, pattern: { claw: PARTS.sepal, clawTo: 0.22 } },
  });
  return {
    name, face: "up", open: 0.12, last: 0.7, wilt: 0.3, fate: "wither",
    whorls: [
      // el corazón de la cabezuela: una bola que llena entre las florecitas
      { organ: "pistil", count: 1, color, length: 0.34 * Math.PI, radius: 0, height: 0.0, angle: [Math.PI / 2, Math.PI / 2], fuse: 1, budLength: 1, fate: "never",
        petal: { aspect: 1, widest: 0.5, claw: 1, tip: 0, cup: 0, curl: -Math.PI, thickness: 0.05, translucency: 0.3, finish: "powder" } },
      floret(16, 2.05 * globe, 0.62, color, "wither"),
      floret(18, 1.55 * globe, 0.66, color, "never"),
      floret(16, 1.05, 0.66, color, "never"),
      floret(11, 0.6, 0.6, top, "never"),
      floret(5, 0.2, 0.5, top, "never"),
    ],
  };
}

/** Los tréboles: el blanco (T. repens, cabezuela globosa, las de arriba verdosas) y el rojo (T. pratense, ovoide). */
export const CLOVERS: Record<string, FlowerSpec> = {
  white: cloverHead("trébol blanco", WHITE, two((c) => mix(c.green, c.text, 0.55), (c) => mix(c.green, c.white, 0.6)), 1),
  red: cloverHead("trébol rosado", two((c) => mix(mix(c.red, c.mauve, 0.25), c.base, 0.12), (c) => mix(mix(c.red, c.pink, 0.6), c.text, 0.2)),
    two((c) => mix(c.pink, c.mauve, 0.35), (c) => mix(c.pink, c.base, 0.25)), 0.9),
};


/* ─── copihue ───────────────────────────────────────────────────────────────── */

/**
 * El carmesí del copihue (real `#b3183a`): en mocha el rojo de la paleta hacia un carmesí saturado.
 * Hacia el granate oscuro (`CRIMSON`, a la mitad) salía un rosa viejo (a* 46, b* 7) que con la luz
 * se leía rosado, casi igual a la variedad rosada; así queda en a* 60, b* 16.
 */
const COPIHUE_RED = two((c) => mix(c.red, "#c0183a", 0.72), (c) => mix(mix(c.peach, c.red, 0.9), c.text, 0.2));
/** Las pintas claras de los tépalos. */
const COPIHUE_FLECK = two((c) => mix(c.maroon, c.text, 0.25), (c) => mix(c.pink, c.white, 0.45));

/** Un tépalo de copihue: grueso y ceroso, en campana, apenas abierto en la punta. */
const copihueTepal = (aspect: number, color: Hue, pattern: PetalPattern): Whorl["petal"] => ({
  aspect, widest: 0.58, claw: 0.45, tip: 0.55, cup: 0.85, curl: 0.22, reflex: 0.22, thickness: 0.034, finish: "wax", translucency: 0.25, pigment: 0.6, pattern,
});

/**
 * Copihue (Lapageria rosea), la flor nacional: una campana colgante de 9 × 6 cm hecha de 6 tépalos
 * libres, carnosos y cerosos (los 3 de adentro más largos y anchos), con pintas claras; 6 estambres
 * y el estilo en maza, adentro. Dura semanas en la guía y se marchita pegada.
 */
function copihueFlower(name: string, color: Hue, fleck: PetalPattern): FlowerSpec {
  return {
    name, face: "down", droop: 0.92, open: 0.1, last: 0.9, wilt: 0.2, fate: "wither",
    whorls: [
      { organ: "tepal", count: 3, color, length: 0.88, radius: 0.09, height: 0, angle: [0.04, 0.3, 0.12], budLength: 0.6, budCurl: 0.2,
        petal: copihueTepal(0.5, color, fleck) },
      { organ: "tepal", count: 3, color, length: 1, radius: 0.07, height: 0.02, angle: [0.03, 0.26, 0.1], budLength: 0.6, budCurl: 0.2,
        petal: copihueTepal(0.66, color, fleck) },
      stamens(6, { length: 0.78, radius: 0.04, angle: [0.03, 0.1, 0.05], anther: PARTS.pollen, color: PARTS.white }),
      pistil({ length: 0.86, color: PARTS.white, petal: { aspect: 0.1, widest: 0.85, claw: 0.6, tip: 0, cup: 0, curl: 0, reflex: 0, thickness: 0.04, translucency: 0.2, pattern: { tip: PARTS.stigma, tipFrom: 0.85 } } }),
    ],
  };
}

const flecks = (c: Hue): PetalPattern => ({ spots: c, spotCount: 26, spotFrom: 0.15, spotTo: 0.9, veins: 5, veinDark: 0.08 });

/** Los copihues: rojo, rosado ('Ongol'), blanco ('Toqui') y pintado (blanco con rayas rojas, 'Nahuelbuta'). */
export const COPIHUES: Record<string, FlowerSpec> = {
  red: copihueFlower("copihue rojo", COPIHUE_RED, flecks(COPIHUE_FLECK)),
  pink: copihueFlower("copihue rosado", two((c) => mix(c.pink, c.red, 0.45), (c) => mix(mix(c.red, c.pink, 0.55), c.base, 0.2)), flecks(two((c) => mix(c.pink, c.text, 0.5), (c) => c.white))),
  white: copihueFlower("copihue blanco", two((c) => mix(c.white, c.green, 0.06), (c) => c.white), { veins: 5, veinDark: 0.05 }),
  painted: copihueFlower("copihue pintado", two((c) => mix(c.white, c.pink, 0.2), (c) => c.white),
    { spots: COPIHUE_RED, spotCount: 22, spotFrom: 0.25, spotTo: 0.95, streak: 3.5, edge: two((c) => mix(c.red, CRIMSON, 0.2), (c) => mix(c.red, c.pink, 0.3)), edgeWidth: 0.08 }),
};

/* ─── alstroemeria ──────────────────────────────────────────────────────────── */

/** Las rayas de los tépalos de adentro (59A): un púrpura oscuro. */
const ALSTRO_STREAK = pair("#5e3f53", "#833f53");

/**
 * Alstroemeria, lirio del campo (A. ligtu y sus híbridos): una trompeta de 6 tépalos libres, algo
 * zigomorfa. Los 3 de afuera anchos, espatulados, con la punta escotada y a veces verde (uno arriba,
 * dos abajo); los 3 de adentro más angostos (dos arriba, uno abajo), con rayas finas oscuras sobre
 * una uña amarilla. 6 estambres curvos hacia arriba.
 */
function alstroemeria(name: string, outer: Hue, inner: Hue, claw: Hue, tip?: Hue): FlowerSpec {
  return {
    name, face: "stalk", open: 0.1, last: 0.7, wilt: 0.15, fate: "wither",
    whorls: [
      { organ: "tepal", count: 3, color: outer, length: 1, radius: 0.08, angle: [0.08, 0.72, 0.4], turn: 0, budLength: 0.55,
        petal: { aspect: 0.6, widest: 0.7, claw: 0.25, tip: 0.2, notch: 0.05, cup: 0.6, curl: 0.4, reflex: 0.15, thickness: 0.016, finish: "satin", translucency: 0.65, pigment: 0.6,
          pattern: { veins: 7, veinDark: 0.08, ...(tip ? { tip, tipFrom: 0.86 } : {}) } } },
      { organ: "tepal", count: 3, color: inner, length: 0.92, radius: 0.06, height: 0.02, angle: [0.06, 0.62, 0.35], budLength: 0.55,
        zygo: { length: [1, 0.92, 1], angle: [-0.12, 0.08, -0.12] },
        petal: { aspect: 0.36, widest: 0.62, claw: 0.2, tip: 0.55, cup: 0.4, curl: 0.4, reflex: 0.2, thickness: 0.015, finish: "satin", translucency: 0.65, pigment: 0.6,
          pattern: { claw, clawTo: 0.45, spots: ALSTRO_STREAK, spotCount: 14, spotFrom: 0.12, spotTo: 0.6, streak: 4 } } },
      stamens(6, { length: 0.72, radius: 0.04, angle: [0.08, 0.32, 0.2], anther: pair("#7d6b5c", "#8c6b4f"), petal: { aspect: 0.06, widest: 0.9, claw: 0.7, tip: 0, cup: 0, curl: -0.45, thickness: 0.02, translucency: 0.2, pattern: { tip: pair("#7d6b5c", "#8c6b4f"), tipFrom: 0.84 } } }),
    ],
  };
}

const ALSTRO_YELLOW = two(() => GOLD, (c) => c.yellow);

/** Las alstroemerias: la silvestre rosada (A. ligtu), los híbridos naranja ('Sweet Laura'), amarillo, blanco y lila. */
export const ALSTROEMERIAS: Record<string, FlowerSpec> = {
  ligtu: alstroemeria("alstroemeria rosada", pair("#da8b9e", "#e2799a"), two((c) => mix(c.pink, c.white, 0.35), (c) => mix(c.pink, c.white, 0.55)), ALSTRO_YELLOW),
  orange: alstroemeria("alstroemeria naranja", two((c) => mix(c.peach, "#e8590c", 0.4), (c) => mix(c.peach, c.red, 0.45)), two((c) => mix(c.peach, GOLD, 0.5), (c) => mix(c.peach, c.yellow, 0.5)), ALSTRO_YELLOW,
    two((c) => mix(c.green, c.base, 0.25), (c) => c.green)),
  yellow: alstroemeria("alstroemeria amarilla", two((c) => mix(c.yellow, GOLD, 0.6), (c) => mix(c.yellow, c.peach, 0.15)), two((c) => mix(c.yellow, c.text, 0.3), (c) => mix(c.yellow, c.white, 0.5)), two((c) => mix(c.peach, "#e8590c", 0.3), (c) => c.peach)),
  white: alstroemeria("alstroemeria blanca", WHITE, WHITE, ALSTRO_YELLOW, two((c) => mix(c.green, c.text, 0.4), (c) => mix(c.green, c.white, 0.3))),
  lilac: alstroemeria("alstroemeria lila", two((c) => mix(c.mauve, c.pink, 0.35), (c) => mix(c.mauve, c.base, 0.35)), two((c) => mix(c.lavender, c.white, 0.4), (c) => mix(c.lavender, c.white, 0.5)), ALSTRO_YELLOW),
};

/* ─── añañuca ───────────────────────────────────────────────────────────────── */

/**
 * Añañuca (Rhodophiala, hoy Zephyranthes): un embudo de 6 tépalos oblanceolados unidos en un tubo
 * corto, que se abren fuertemente hacia atrás, con líneas oscuras tenues en el tubo; los estambres
 * largos asoman y se curvan hacia arriba. Brota y florece sola, sin hojas, en el desierto florido.
 */
function ananuca(name: string, color: Hue, throat: Hue): FlowerSpec {
  const tepal = (len: number, ab: number): Whorl => ({
    organ: "tepal", count: 3, color, length: len, radius: 0.06, angle: [0.05, ab, 0.35], fuse: 0.16, budLength: 0.6, budCurl: 0.4,
    petal: { aspect: 0.3, widest: 0.66, claw: 0.55, tip: 0.5, cup: 0.45, curl: 0.95, reflex: 0.45, thickness: 0.014, finish: "satin", translucency: 0.72, pigment: 0.6,
      pattern: { claw: throat, clawTo: 0.3, veins: 5, veinDark: 0.14 } },
  });
  return {
    name, face: "stalk", open: 0.1, last: 0.55, wilt: 0.15, fate: "wither",
    whorls: [
      { ...tepal(1, 0.42), turn: 0 },
      tepal(0.95, 0.38),
      stamens(6, { length: 0.75, radius: 0.03, angle: [0.05, 0.22, 0.2], anther: PARTS.pollen, color: throat,
        zygo: { angle: [-0.1, -0.1, 0.05, 0.1, 0.05, -0.1] }, petal: { aspect: 0.035, widest: 0.9, claw: 0.7, tip: 0, cup: 0, curl: -0.25, thickness: 0.015, translucency: 0.2, pattern: { tip: PARTS.pollen, tipFrom: 0.88 } } }),
      pistil({ length: 0.85, color: throat, petal: { aspect: 0.035, widest: 0.5, claw: 1, tip: 0, cup: 0, curl: -0.2, reflex: 0, thickness: 0.015, translucency: 0.2, pattern: { tip: PARTS.white, tipFrom: 0.92 } } }),
    ],
  };
}

/** Las añañucas: la fucsia (R. laeta), la roja (R. phycelloides) y la amarilla (R. bagnoldii). */
/** La garganta verde amarillenta clara, que se lee como garganta y no como gris. */
const THROAT = two((c) => mix(mix(c.green, c.yellow, 0.6), c.text, 0.25), (c) => mix(mix(c.green, c.yellow, 0.6), c.white, 0.35));

export const ANANUCAS: Record<string, FlowerSpec> = {
  fuchsia: ananuca("añañuca fucsia", two((c) => mix(c.red, c.mauve, 0.3), (c) => mix(c.red, c.pink, 0.5)), THROAT),
  red: ananuca("añañuca roja", two((c) => mix(c.peach, SCARLET, 0.6), (c) => mix(c.peach, c.red, 0.7)), two(() => GOLD, (c) => c.yellow)),
  yellow: ananuca("añañuca amarilla", two((c) => mix(c.yellow, GOLD, 0.65), (c) => c.yellow), two((c) => mix(c.green, c.yellow, 0.5), (c) => mix(c.green, c.yellow, 0.6))),
};

/* ─── topa-topa, capachito ──────────────────────────────────────────────────── */

const CALCEOLARIA_YELLOW = two(() => GOLD, () => "#e8a211");

/**
 * Topa-topa o capachito (Calceolaria): bilabiada. Un cáliz de 4 sépalos; el labio de arriba, una
 * capucha chica; el de abajo, una bolsa grande e inflada (la taza muy honda y la punta que vuelve
 * hacia el eje: el zapatito); 2 estambres escondidos. Amarilla, a veces con puntos rojos.
 */
function calceolaria(name: string, color: Hue, spots?: Hue): FlowerSpec {
  const dots: PetalPattern = spots ? { spots, spotCount: 34, spotFrom: 0.15, spotTo: 0.95, outside: true } : { veins: 3, veinDark: 0.06 };
  return {
    name, face: "out", open: 0.1, last: 0.6, wilt: 0.15, fate: "wither",
    whorls: [
      sepals(4, { length: 0.3, turn: Math.PI / 4, angle: [0.2, 0.9, 0.2] }),
      // la capucha, arriba (lo dorsal): abierta lo bastante para asomar sobre la bolsa (más cerrada
      // quedaba adentro de la bola y el capachito se leía como una baya)
      { organ: "petal", count: 1, color, length: 0.6, radius: 0.18, height: 0.05, angle: [0.15, 0.85, 0.3], turn: -Math.PI / 4, budLength: 0.7, budCurl: 0.3,
        petal: { aspect: 1.15, widest: 0.6, claw: 0.6, tip: 0, cup: 1.6, curl: 0.3, thickness: 0.02, finish: "satin", translucency: 0.6, pigment: 0.6, pattern: dots } },
      // la bolsa: inflada, casi una bola (una pieza que da la vuelta entera y se cierra sobre sí
      // misma), delante de la capucha; en botón es una bolita. De afuera se ve su envés: del mismo
      // color y con los puntos (sin `back` salía pálida, como de cera vieja, junto a la capucha)
      { organ: "petal", count: 1, color, back: color, length: 0.33 * Math.PI, radius: 0, height: 0.12, angle: [Math.PI / 2, Math.PI / 2, 0.2], fuse: 1, budLength: 0.55, budCurl: 0,
        petal: { aspect: 1, widest: 0.5, claw: 1, tip: 0, cup: 0, curl: -Math.PI, thickness: 0.03, finish: "satin", translucency: 0.6, pigment: 0.7, pattern: dots } },
    ],
  };
}

/** Los capachitos: amarillo (C. integrifolia), con puntos rojos (C. williamsii, la topa-topa) y naranja. */
export const CALCEOLARIAS: Record<string, FlowerSpec> = {
  yellow: calceolaria("capachito amarillo", CALCEOLARIA_YELLOW),
  spotted: calceolaria("topa-topa con puntos", CALCEOLARIA_YELLOW, pair("#a8504a", "#a8302a")),
  orange: calceolaria("capachito naranja", two((c) => mix(c.peach, "#e8590c", 0.62), (c) => mix(c.peach, c.yellow, 0.3)), two((c) => mix(c.red, CRIMSON, 0.3), (c) => mix(c.red, c.text, 0.3))),
};

/* ─── chagual ───────────────────────────────────────────────────────────────── */

/**
 * Chagual (Puya chilensis): flores cerosas amarillo verdosas; 3 tépalos de afuera cortos (2,5 cm) y 3
 * de adentro largos (5–6 cm) que forman un cilindro; 6 estambres de polen naranja que asoman. Su
 * pariente P. alpestris tiene los pétalos azul verde metálico.
 */
function puya(name: string, color: Hue, finish: "wax" | "gloss"): FlowerSpec {
  return {
    name, face: "out", open: 0.1, last: 0.6, wilt: 0.15, fate: "wither",
    whorls: [
      { organ: "sepal", count: 3, color: two((c) => mix(c.green, c.base, 0.3), (c) => mix(c.green, c.text, 0.3)), length: 0.48, radius: 0.08, angle: [0.12, 0.42, 0.2], budLength: 1,
        petal: { aspect: 0.42, widest: 0.45, claw: 0.7, tip: 0.6, cup: 0.6, curl: 0.15, thickness: 0.03, finish: "wax", translucency: 0.3 } },
      { organ: "tepal", count: 3, color, length: 1, radius: 0.07, angle: [0.03, 0.2, 0.25], budLength: 0.6, budCurl: 0.15,
        petal: { aspect: 0.4, widest: 0.6, claw: 0.5, tip: 0.4, cup: 0.9, curl: 0.35, reflex: 0.35, thickness: 0.03, finish, translucency: 0.3, pigment: 0.6, pattern: { veins: 5, veinDark: 0.06 } } },
      stamens(6, { length: 0.9, radius: 0.03, angle: [0.03, 0.14, 0.1], anther: two((c) => c.peach, (c) => mix(c.peach, c.yellow, 0.3)), color: two((c) => mix(c.green, c.text, 0.5), (c) => mix(c.green, c.white, 0.4)) }),
    ],
  };
}

/** Los chaguales: P. chilensis, amarillo verdoso, y P. alpestris, azul verde metálico. */
export const PUYAS: Record<string, FlowerSpec> = {
  chilensis: puya("chagual", two((c) => mix(c.green, c.yellow, 0.45), (c) => mix(mix(c.green, c.yellow, 0.5), c.base, 0.2)), "wax"),
  alpestris: puya("chagual azul", two((c) => mix(c.teal, "#1f7a70", 0.45), (c) => c.teal), "gloss"),
};

/* ─── azulillo ──────────────────────────────────────────────────────────────── */

/**
 * Azulillo (Pasithea caerulea): una estrella de 6 tépalos azul profundo, de 2 cm, con 6 estambres de
 * antera crema; en una panícula aérea y rala.
 */
export const PASITHEA: FlowerSpec = {
  name: "azulillo", face: "stalk", open: 0.1, last: 0.45, wilt: 0.12, fate: "wither",
  whorls: [
    { organ: "tepal", count: 6, color: two((c) => mix(c.blue, "#2f3fb8", 0.5), (c) => mix(mix(c.mauve, c.blue, 0.7), c.text, 0.3)), length: 1, radius: 0.06, angle: [0.08, 1.3, 0.45], budLength: 0.55,
      petal: { aspect: 0.34, widest: 0.5, claw: 0.3, tip: 0.6, cup: 0.25, curl: 0.15, thickness: 0.014, finish: "satin", translucency: 0.7, pigment: 0.65, pattern: { veins: 3, veinDark: 0.15 } } },
    stamens(6, { length: 0.42, radius: 0.04, angle: [0.1, 0.4, 0.3], anther: two((c) => mix(c.yellow, c.text, 0.5), (c) => mix(c.yellow, c.white, 0.6)) }),
  ],
};

/* ─── las de prado ──────────────────────────────────────────────────────────── */

/**
 * Botón de oro (Ranunculus acris): 5 pétalos obovados de amarillo brillante, como un espejo (la capa
 * de aire bajo la epidermis, Vignolini y otros 2012), muchos estambres, 5 sépalos.
 */
export const BUTTERCUP: FlowerSpec = {
  name: "botón de oro", face: "stalk", open: 0.08, last: 0.45, wilt: 0.12, fate: "drop",
  whorls: [
    sepals(5, { length: 0.4, angle: [0.2, 1.3, 0.3] }),
    { organ: "petal", count: 5, color: two((c) => mix(c.yellow, GOLD, 0.8), (c) => mix(c.green, c.yellow, 0.8)), length: 1, radius: 0.1, angle: [0.12, 0.95, 0.5], budLength: 0.5,
      petal: { aspect: 0.85, widest: 0.68, claw: 0.3, tip: 0, cup: 0.7, curl: 0.2, thickness: 0.014, finish: "gloss", translucency: 0.6, pigment: 0.75 } },
    stamens(20, { length: 0.3, radius: 0.08, angle: [0.15, 0.6, 0.3], anther: two(() => GOLD, (c) => c.yellow) }),
  ],
};

/**
 * Milenrama (Achillea millefolium): un capítulo de 5–10 mm con 4–7 lígulas cortas y anchas y un
 * disco chico; van muchos en un corimbo plano (la especie lo arma con `corymb`).
 */
export function yarrow(name: string, color: Hue): FlowerSpec {
  return {
    name, face: "up", open: 0.1, last: 0.8, wilt: 0.2, fate: "wither",
    whorls: [
      { organ: "ligule", count: 5, color, length: 1, radius: 0.3, angle: [0.2, 1.35, 0.5], budLength: 0.4,
        petal: { aspect: 0.95, widest: 0.6, claw: 0.4, tip: 0, notch: 0.1, cup: 0.3, curl: 0.15, thickness: 0.02, finish: "powder", translucency: 0.6, pigment: 0.6 } },
      { organ: "disc", count: 1, color: two((c) => mix(c.yellow, c.text, 0.45), (c) => mix(c.yellow, c.white, 0.45)), back: PARTS.discBud, length: 0.36, radius: 0, height: 0.06, angle: [1.45, 1.5], fuse: 1, budLength: 1,
        petal: { aspect: 1, claw: 1, widest: 0.5, tip: 0, cup: 0, curl: 0.6, thickness: 0.05, translucency: 0.15, finish: "powder" } },
    ],
  };
}

export const YARROWS: Record<string, FlowerSpec> = {
  white: yarrow("milenrama", WHITE),
  pink: yarrow("milenrama rosada", two((c) => mix(mix(c.red, c.pink, 0.4), c.base, 0.2), () => "#d386a4")),
};
