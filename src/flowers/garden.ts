/* Genomas de las flores de jardín y de florista (f2-jardin), con sus variedades de color.
 *
 * Cuentas, tamaños, formas y colores de referencias/flores-especies.md §1 (con su fuente: patentes
 * de plantas, nzflora, HortFlora); los arquetipos, de su §5: verticilos libres, doble en espiral,
 * capítulo, tubo o campana, bilabiada, espata, bola estéril. Una variedad es el mismo genoma con
 * otros colores (`recolor`). Los colores van por paleta: en mocha un rojo sale rosado (la paleta no
 * tiene rojo oscuro) y un amarillo, crema; los rojos van hacia un granate (`deepRed`) y los amarillos
 * hacia un dorado (`GOLD`).
 */

import { mix } from "../core/color";
import { type Cat, LATTE, MOCHA, PARTS, cat, pair } from "./colors";
import type { Hue, PetalPattern } from "./petal";
import { FOXGLOVE } from "./catalog";
import type { FlowerSpec, Whorl } from "./spec";
import { pistil, sepals, stamens } from "./spec";

/** Un color con una receta por paleta. */
const two = (m: (c: Cat) => string, l: (c: Cat) => string): Hue => pair(m(MOCHA), l(LATTE));

/**
 * Otra variedad del mismo genoma: `paint` recibe cada verticilo y devuelve lo que cambia (color,
 * envés, dibujo). Lo que no devuelve queda igual.
 */
export function recolor(f: FlowerSpec, name: string, paint: (w: Whorl, i: number) => Partial<Whorl> & { pattern?: PetalPattern } | undefined): FlowerSpec {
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

/** Lo que es corola (pétalos, tépalos, lígulas). */
const corolla = (w: Whorl) => w.organ === "petal" || w.organ === "tepal" || w.organ === "ligule";

/** Una variedad que solo cambia el color de la corola (y, si se da, su dibujo). */
const tint = (f: FlowerSpec, name: string, color: Hue, pattern?: PetalPattern, back?: Hue) =>
  recolor(f, name, (w) => (corolla(w) ? { color, back, pattern } : undefined));

/* ─── tulipán ───────────────────────────────────────────────────────────────── */

/** Un rojo que en mocha no se vuelva rosado ni malva: el rojo de la paleta hacia un granate. */
const deepRed = (k: number) => (c: Cat) => mix(c.red, "#8c1c32", k);
/** El dorado hacia el que van los amarillos de mocha (pastel, casi crema: un girasol salía margarita). */
const GOLD = "#f0b020";
const TULIP_RED = two(deepRed(0.38), (c) => mix(c.peach, c.red, 0.8));

/**
 * Tulipán (Tulipa gesneriana): 6 tépalos libres en dos verticilos de 3 (el de adentro girado 60°),
 * anchos y de punta redonda, en copa erguida que se abre en estrella al envejecer; satinados, con
 * la mancha basal oscura; 6 estambres de antera negra alrededor del pistilo de estigma de tres
 * lóbulos. Botón erguido, casi del tamaño de la flor, que se colorea al abrir. Suelta los tépalos.
 */
export const TULIP: FlowerSpec = {
  name: "tulipán", face: "up", open: 0.12, last: 0.5, wilt: 0.15, fate: "drop",
  whorls: [
    {
      organ: "tepal", count: 3, color: TULIP_RED, length: 1, radius: 0.1, angle: [0.05, 0.42, 0.75], budLength: 0.8, budCurl: 0.25,
      petal: { aspect: 0.66, widest: 0.62, claw: 0.45, tip: 0.15, cup: 1.0, curl: 0.18, reflex: 0.1, thickness: 0.016, finish: "satin", translucency: 0.6, pigment: 0.62,
        pattern: { eye: PARTS.discDark, eyeTo: 0.13, veins: 7, veinDark: 0.05 } },
    },
    {
      organ: "tepal", count: 3, color: TULIP_RED, length: 0.95, radius: 0.07, height: 0.01, angle: [0.03, 0.3, 0.6], budLength: 0.8, budCurl: 0.25,
      petal: { aspect: 0.72, widest: 0.62, claw: 0.45, tip: 0.1, cup: 1.1, curl: 0.14, thickness: 0.016, finish: "satin", translucency: 0.6, pigment: 0.62,
        pattern: { eye: PARTS.discDark, eyeTo: 0.15, veins: 7, veinDark: 0.05 } },
    },
    stamens(6, { anther: PARTS.anther, length: 0.38, radius: 0.08, angle: [0.08, 0.28, 0.2] }),
    pistil({ length: 0.3, color: pair("#c9d3a6", "#a9b65f"), petal: { aspect: 0.22, widest: 0.6, claw: 1, tip: 0, cup: 0, curl: 0, reflex: -1, thickness: 0.05, translucency: 0.2,
      pattern: { tip: pair("#e6e0b8", "#c5bc72"), tipFrom: 0.78 } } }),
  ],
};

export const TULIPS: Record<string, FlowerSpec> = {
  red: TULIP,
  yellow: tint(TULIP, "tulipán amarillo", two((c) => mix(c.yellow, GOLD, 0.35), (c) => mix(c.yellow, "#f0c020", 0.5)), { eye: two((c) => mix(c.green, c.yellow, 0.5), (c) => mix(c.green, c.yellow, 0.6)), eyeTo: 0.1 }),
  pink: tint(TULIP, "tulipán rosado", two((c) => mix(c.red, c.pink, 0.55), (c) => mix(c.pink, c.red, 0.35)), { eye: two((c) => mix(c.yellow, c.base, 0.1), (c) => c.yellow), eyeTo: 0.1 }),
  white: tint(TULIP, "tulipán blanco", PARTS.white, { eye: two((c) => mix(c.green, c.yellow, 0.4), (c) => mix(c.green, c.yellow, 0.5)), eyeTo: 0.12 }),
  // 'Queen of Night': un granate casi negro, que en mocha sólo puede ser un ciruela hondo
  purple: tint(TULIP, "tulipán púrpura", two((c) => mix(mix(c.red, c.mauve, 0.55), c.base, 0.42), (c) => mix(mix(c.red, c.mauve, 0.55), c.text, 0.55)), { eye: PARTS.eye, eyeTo: 0.12 }),
  // 'Flaming Parrot', o los tulipanes de Rembrandt: amarillo con llamas rojas desde el borde
  flamed: tint(TULIP, "tulipán flameado", two((c) => mix(c.yellow, c.peach, 0.5), () => "#d29a24"),
    { edge: TULIP_RED, edgeWidth: 0.3, veins: 9, veinDark: 0, veinColor: TULIP_RED, eye: two((c) => mix(c.green, c.yellow, 0.5), (c) => mix(c.green, c.yellow, 0.6)), eyeTo: 0.1 }),
};

/* ─── rosa ──────────────────────────────────────────────────────────────────── */

const ROSE_RED = two((c) => mix(c.red, "#8c1c32", 0.4), (c) => mix(mix(c.yellow, c.red, 0.7), c.text, 0.28));

/** Un pétalo de rosa: obovado y ancho, en taza, aterciopelado, con la uña más clara. */
const rosePetal = (o: Partial<Whorl["petal"]> = {}): Whorl["petal"] => ({
  aspect: 1.05, widest: 0.62, claw: 0.3, tip: 0.05, cup: 1.1, curl: 0.15, reflex: 0, wave: 0.02, waves: 2, thickness: 0.017,
  finish: "velvet", translucency: 0.5, pigment: 0.8, ...o,
});

/**
 * Rosa híbrida de té: botón en punta; 5 sépalos angostos que se echan atrás al abrir; unos 30 pétalos
 * en tres vueltas de espiral: los de afuera abiertos con la punta enrollada hacia atrás (la punta
 * aguda de la silueta), los del medio en taza y los de adentro apretados y erguidos (el centro alto).
 * Aterciopelada (Charlie), con la uña más clara. Suelta los pétalos.
 */
export const ROSE: FlowerSpec = {
  name: "rosa", face: "stalk", open: 0.14, last: 0.55, wilt: 0.15, fate: "drop",
  whorls: [
    sepals(5, { length: 0.55, radius: 0.12, angle: [0.12, 2.0, 0.2], petal: { aspect: 0.28, widest: 0.25, claw: 0.7, tip: 1, cup: 0.3, curl: 0.5, thickness: 0.02, translucency: 0.3 } }),
    { organ: "petal", count: 8, spiral: true, length: 1, radius: 0.16, angle: [0.1, 1.2, 0.5], budLength: 0.85, budCurl: 0.4, color: ROSE_RED,
      petal: rosePetal({ cup: 0.9, reflex: 1.1, curl: 0.2 }) },
    { organ: "petal", count: 10, spiral: true, length: 0.85, radius: 0.1, height: 0.03, angle: [0.08, 0.72, 0.4], budLength: 0.88, budCurl: 0.3, color: ROSE_RED,
      petal: rosePetal({ cup: 1.3, reflex: 0.7 }) },
    // los de adentro, casi cerrados: desde afuera se les ve el envés, que va del color de la flor
    // (sacado del pigmento salía pálido y el centro se veía como una burbuja de vidrio)
    { organ: "petal", count: 12, spiral: true, length: 0.62, radius: 0.05, height: 0.08, angle: [0.05, 0.3, 0.4], budLength: 0.92, budCurl: 0.2, color: ROSE_RED, back: ROSE_RED,
      petal: rosePetal({ cup: 1.6, aspect: 1.1, reflex: 0.2, pigment: 0.6 }) },
  ],
};

const roseVariety = (name: string, color: Hue, claw?: Hue) =>
  recolor(ROSE, name, (w) => (corolla(w) ? { color, back: w.back && color, pattern: claw ? { claw, clawTo: 0.22 } : undefined } : undefined));

/** Rosa mosqueta (Rosa rubiginosa), la silvestre de Chile: 5 pétalos rosados de base blanca, muchos estambres amarillos. */
export const ROSEHIP: FlowerSpec = {
  name: "rosa mosqueta", face: "stalk", open: 0.1, last: 0.4, wilt: 0.12, fate: "drop",
  whorls: [
    sepals(5, { length: 0.6, radius: 0.1, angle: [0.12, 1.7, 0.2], petal: { aspect: 0.25, widest: 0.25, claw: 0.7, tip: 1, cup: 0.2, curl: 0.4, thickness: 0.02, translucency: 0.3 } }),
    { organ: "petal", count: 5, length: 1, radius: 0.12, angle: [0.1, 1.38, 0.5], color: two((c) => mix(c.pink, c.red, 0.25), (c) => mix(c.pink, c.flamingo, 0.4)),
      petal: { aspect: 1.15, widest: 0.62, claw: 0.3, tip: 0, notch: 0.06, cup: 0.5, curl: 0.15, wave: 0.03, thickness: 0.013, finish: "satin", translucency: 0.75, pigment: 0.7,
        pattern: { claw: PARTS.white, clawTo: 0.4, veins: 7, veinDark: 0.05 } } },
    stamens(40, { length: 0.3, radius: 0.12, angle: [0.15, 0.7, 0.4], anther: PARTS.pollen, color: pair("#e9d79e", "#d8b54a") }),
    { organ: "disc", count: 1, color: pair("#c8c38d", "#b1a440"), length: 0.16, radius: 0, height: 0.04, angle: [1.45, 1.5], fuse: 1, budLength: 1,
      petal: { aspect: 1, claw: 1, widest: 0.5, tip: 0, cup: 0, curl: 0.3, thickness: 0.04, translucency: 0.15, finish: "powder" } },
  ],
};

export const ROSES: Record<string, FlowerSpec> = {
  red: ROSE,
  pink: roseVariety("rosa rosada", two((c) => mix(mix(c.red, c.pink, 0.55), c.base, 0.12), (c) => mix(mix(c.red, c.pink, 0.75), c.text, 0.25)), two((c) => c.pink, (c) => mix(c.pink, c.base, 0.4))),
  yellow: roseVariety("rosa amarilla", two((c) => mix(c.yellow, c.peach, 0.45), (c) => mix(c.yellow, c.base, 0.15)), two((c) => mix(c.yellow, c.text, 0.3), (c) => c.yellow)),
  white: roseVariety("rosa blanca", PARTS.white, two((c) => mix(c.yellow, c.text, 0.6), (c) => mix(c.yellow, c.base, 0.75))),
  // 'Peace': crema con el borde rosado
  peace: recolor(ROSE, "rosa Peace", (w) => (corolla(w) ? { color: two((c) => mix(c.yellow, c.rosewater, 0.5), (c) => mix(c.yellow, c.base, 0.45)), back: w.back && two((c) => mix(c.yellow, c.rosewater, 0.5), (c) => mix(c.yellow, c.base, 0.45)), pattern: { edge: two((c) => c.pink, (c) => mix(c.pink, c.red, 0.3)), edgeWidth: 0.16 } } : undefined)),
  wild: ROSEHIP,
};

/* ─── girasol ───────────────────────────────────────────────────────────────── */

const SUN_YELLOW = two((c) => mix(c.yellow, GOLD, 0.5), (c) => mix(c.yellow, "#f2b705", 0.35));
/** El disco del girasol: casi negro abierto; cerrado al centro, verde pardo. */
const SUN_DISC = pair("#5a463f", "#6b4632");
const SUN_DISC_BUD = pair("#7d7a55", "#6f6a2a");

/**
 * Girasol (Helianthus annuus): un capítulo grande. Brácteas verdes en dos o tres filas, ovadas con una
 * punta larga (arista), por detrás; 34 lígulas en espiral áurea, angostas y en punta, abiertas en
 * plano con la punta algo caída; el disco ancho (más de la mitad de la cabeza) de flores en
 * filotaxis de Vogel que abren de afuera adentro: el anillo de polen avanza hacia el centro verde.
 */
export const SUNFLOWER: FlowerSpec = {
  name: "girasol", face: "sun", open: 0.14, last: 0.7, wilt: 0.2, fate: "wither",
  whorls: [
    { organ: "bract", count: 24, spiral: true, rows: 2, color: PARTS.sepal, length: 0.62, radius: 1.1, height: -0.22, angle: [0.35, 2.0, 0.2], budLength: 1, jitter: 0.1,
      petal: { aspect: 0.42, widest: 0.32, claw: 0.7, tip: 1, cup: 0.3, curl: 0.35, thickness: 0.03, translucency: 0.3, pigment: 0.5 } },
    { organ: "ligule", count: 34, spiral: true, length: 1, radius: 1.32, height: 0, angle: [0.15, 1.55, 0.9], jitter: 0.1, budLength: 0.35,
      color: SUN_YELLOW,
      petal: { aspect: 0.32, widest: 0.42, claw: 0.55, tip: 0.75, cup: 0.35, curl: 0.18, reflex: 0.15, wave: 0.03, waves: 2, thickness: 0.012, finish: "satin", translucency: 0.7, pigment: 0.6,
        pattern: { veins: 5, veinDark: 0.08 } } },
    { organ: "disc", count: 1, color: SUN_DISC, back: SUN_DISC_BUD, length: 1.4, radius: 0, height: 0.06, angle: [1.5, 1.53], fuse: 1, budLength: 1,
      petal: { aspect: 1, claw: 1, widest: 0.5, tip: 0, cup: 0, curl: 0.25, thickness: 0.06, translucency: 0.1, finish: "powder" } },
  ],
};

export const SUNFLOWERS: Record<string, FlowerSpec> = {
  classic: SUNFLOWER,
  // 'Velvet Queen': lígulas granate a bronce, con la punta más clara
  red: recolor(SUNFLOWER, "girasol rojo", (w) => (corolla(w) ? { color: two((c) => mix(mix(c.peach, c.red, 0.45), "#7a2a1e", 0.35), (c) => mix(mix(c.peach, c.red, 0.5), c.text, 0.45)), pattern: { tip: two((c) => mix(c.peach, c.base, 0.15), (c) => mix(c.peach, c.yellow, 0.5)), tipFrom: 0.82 } } : undefined)),
  // 'Lemon Queen': amarillo limón pálido y disco pardo claro
  lemon: recolor(SUNFLOWER, "girasol limón", (w) => (corolla(w) ? { color: two((c) => mix(c.yellow, "#f0e040", 0.3), (c) => mix(c.yellow, "#e8d040", 0.6)) } : w.organ === "disc" ? { color: pair("#7a6248", "#8a6a3a") } : undefined)),
  // 'Ring of Fire': la mitad de abajo de cada lígula roja
  fire: recolor(SUNFLOWER, "girasol anillo de fuego", (w) => (corolla(w) ? { pattern: { claw: two((c) => mix(mix(c.peach, c.red, 0.5), c.base, 0.3), (c) => mix(c.red, c.text, 0.35)), clawTo: 0.5 } } : undefined)),
};

/* ─── dalia ─────────────────────────────────────────────────────────────────── */

/** El centro de una flor doble: las flores del disco todavía cerradas, casi tapadas. */
const hiddenCenter = (r: number): Whorl => ({ organ: "disc", count: 1, color: PARTS.discBud, length: r, radius: 0, height: 0.1, angle: [1.3, 1.4], fuse: 1, budLength: 1,
  petal: { aspect: 1, claw: 1, widest: 0.5, tip: 0, cup: 0, curl: 0.9, thickness: 0.05, translucency: 0.15, finish: "powder" } });

/** Una lígula de dalia: ancha, ovada, algo en punta, aterciopelada. */
const dahliaLigule = (o: Partial<Whorl["petal"]> = {}): Whorl["petal"] => ({
  aspect: 0.66, widest: 0.55, claw: 0.35, tip: 0.45, cup: 0.7, curl: 0.2, thickness: 0.016, finish: "velvet", translucency: 0.55, pigment: 0.72, ...o,
});
const dahliaBracts = sepals(8, { organ: "bract", length: 0.32, radius: 0.12, height: -0.04, angle: [0.25, 1.9, 0.2], color: PARTS.sepal, spiral: true });

/**
 * Dalia decorativa formal: ~70 lígulas anchas y planas en seis vueltas de espiral, las de afuera
 * echadas atrás hacia el tallo, las de adentro cada vez más chicas y erguidas, cerrando el centro.
 * Abre de afuera hacia adentro (el capítulo), aterciopelada.
 */
export const DAHLIA: FlowerSpec = {
  name: "dalia", face: "stalk", open: 0.16, last: 0.6, wilt: 0.18, fate: "drop",
  whorls: [
    dahliaBracts,
    { organ: "ligule", count: 72, spiral: true, rows: 6, length: 1, radius: 0.16, height: 0, angle: [0.08, 1.85, 0.4], jitter: 0.06, budLength: 0.4, budCurl: 0.5,
      color: two(deepRed(0.3), (c) => mix(mix(c.peach, c.red, 0.6), c.text, 0.32)), petal: dahliaLigule() },
    hiddenCenter(0.14),
  ],
};

/** Dalia pompón: una bola de lígulas enrolladas hacia adentro casi en tubo, en muchas vueltas. */
export const DAHLIA_POMPON: FlowerSpec = {
  ...DAHLIA, name: "dalia pompón",
  whorls: [
    dahliaBracts,
    { organ: "ligule", count: 90, spiral: true, rows: 8, length: 1, radius: 0.12, height: 0.05, angle: [0.08, 1.95, 0.3], jitter: 0.04, budLength: 0.45, budCurl: 0.5,
      color: two((c) => mix(c.mauve, c.pink, 0.45), (c) => mix(c.mauve, c.pink, 0.55)), petal: dahliaLigule({ aspect: 0.55, widest: 0.6, tip: 0, cup: 2.6, curl: 0.15 }) },
  ],
};

/** Dalia cactus: lígulas angostas enrolladas hacia atrás a lo largo (en lomo), en punta: una estrella erizada. */
export const DAHLIA_CACTUS: FlowerSpec = {
  ...DAHLIA, name: "dalia cactus",
  whorls: [
    dahliaBracts,
    { organ: "ligule", count: 60, spiral: true, rows: 5, length: 1, radius: 0.14, height: 0, angle: [0.08, 1.7, 0.4], jitter: 0.08, budLength: 0.4, budCurl: 0.5,
      color: two((c) => mix(c.pink, c.red, 0.35), (c) => mix(c.pink, c.red, 0.3)), petal: dahliaLigule({ aspect: 0.32, widest: 0.35, tip: 1, cup: -2.2, curl: 0.25, reflex: 0.2 }) },
  ],
};

/** Dalia sencilla ('Bishop of Llandaff'): 8 lígulas escarlata y el disco oscuro a la vista. */
export const DAHLIA_SINGLE: FlowerSpec = {
  ...DAHLIA, name: "dalia sencilla",
  whorls: [
    dahliaBracts,
    { organ: "ligule", count: 8, length: 1, radius: 0.32, angle: [0.1, 1.5, 0.6], budLength: 0.4,
      color: two((c) => mix(mix(c.red, c.peach, 0.45), "#a8241c", 0.35), (c) => mix(c.red, c.peach, 0.25)), petal: dahliaLigule({ aspect: 0.62, widest: 0.6, tip: 0.2, cup: 0.4, curl: 0.12, finish: "satin" }) },
    { organ: "disc", count: 1, color: PARTS.discDark, back: pair("#6f5a3e", "#7b6031"), length: 0.38, radius: 0, height: 0.06, angle: [1.45, 1.5], fuse: 1, budLength: 1,
      petal: { aspect: 1, claw: 1, widest: 0.5, tip: 0, cup: 0, curl: 0.6, thickness: 0.05, translucency: 0.15, finish: "powder" } },
  ],
};

export const DAHLIAS: Record<string, FlowerSpec> = {
  red: DAHLIA,
  orange: tint(DAHLIA, "dalia naranja", two((c) => mix(c.peach, c.base, 0.05), (c) => mix(mix(c.yellow, c.peach, 0.65), c.base, 0.2))),
  pompon: DAHLIA_POMPON,
  cactus: DAHLIA_CACTUS,
  // 'Café au Lait': crema rosada, enorme
  cafe: tint(DAHLIA, "dalia café au lait", two((c) => mix(c.rosewater, c.peach, 0.25), (c) => mix(mix(c.rosewater, c.peach, 0.3), c.base, 0.45))),
  single: DAHLIA_SINGLE,
};

/* ─── peonía ────────────────────────────────────────────────────────────────── */

const PEONY_PINK = two((c) => mix(mix(c.red, c.rosewater, 0.2), c.text, 0.2), (c) => mix(mix(c.pink, c.flamingo, 0.55), c.base, 0.3));

/**
 * Peonía doble (Paeonia lactiflora 'Sarah Bernhardt'): botón globoso y duro; 5 sépalos redondos;
 * una vuelta de 8 pétalos de guarda grandes, redondos y en taza honda, y adentro un remolino de ~60
 * petaloides más chicos, ondulados y apretados que forman la bola. Satinada. La cabeza pesa y cabecea.
 */
export const PEONY: FlowerSpec = {
  name: "peonía", face: "stalk", open: 0.16, last: 0.55, wilt: 0.18, fate: "drop",
  whorls: [
    sepals(5, { length: 0.45, radius: 0.12, angle: [0.2, 1.75, 0.2], petal: { aspect: 0.8, widest: 0.5, claw: 0.6, tip: 0.3, cup: 0.8, curl: 0.3, thickness: 0.025, translucency: 0.3 } }),
    { organ: "petal", count: 8, spiral: true, length: 1, radius: 0.16, angle: [0.12, 1.25, 0.5], budLength: 0.5, budCurl: 0.6, color: PEONY_PINK,
      petal: { aspect: 1.1, widest: 0.64, claw: 0.25, tip: 0, cup: 1.5, curl: 0.25, wave: 0.05, waves: 3, thickness: 0.014, finish: "satin", translucency: 0.7, pigment: 0.65, pattern: { veins: 9, veinDark: 0.05 } } },
    { organ: "petal", count: 60, spiral: true, rows: 5, length: 0.72, radius: 0.1, height: 0.04, angle: [0.06, 0.95, 0.4], jitter: 0.12, budLength: 0.55, budCurl: 0.4, color: PEONY_PINK,
      petal: { aspect: 0.85, widest: 0.62, claw: 0.3, tip: 0.1, cup: 1.7, curl: 0.2, wave: 0.08, waves: 4, thickness: 0.013, finish: "satin", translucency: 0.7, pigment: 0.65 } },
    // el centro de la bola: los petaloides más chicos, tan apretados que son un domo
    { ...hiddenCenter(0.12), organ: "petal", color: PEONY_PINK, height: 0.14, fate: "drop" },
  ],
};

/** Peonía sencilla: 5–10 pétalos blancos en copa abierta y la corona de estambres amarillos alrededor de los carpelos. */
export const PEONY_SINGLE: FlowerSpec = {
  name: "peonía sencilla", face: "stalk", open: 0.14, last: 0.5, wilt: 0.15, fate: "drop",
  whorls: [
    sepals(5, { length: 0.42, radius: 0.12, angle: [0.2, 1.6, 0.2], petal: { aspect: 0.8, widest: 0.5, claw: 0.6, tip: 0.3, cup: 0.8, curl: 0.3, thickness: 0.025, translucency: 0.3 } }),
    { organ: "petal", count: 9, spiral: true, length: 1, radius: 0.14, angle: [0.1, 1.05, 0.5], budLength: 0.5, budCurl: 0.6, color: PARTS.white,
      petal: { aspect: 1.05, widest: 0.64, claw: 0.25, tip: 0, cup: 1.1, curl: 0.25, wave: 0.06, waves: 3, thickness: 0.013, finish: "satin", translucency: 0.75, pigment: 0.6,
        pattern: { claw: two((c) => mix(c.pink, c.text, 0.5), (c) => mix(c.pink, c.base, 0.6)), clawTo: 0.2, veins: 9, veinDark: 0.04 } } },
    stamens(70, { length: 0.3, radius: 0.12, angle: [0.15, 0.85, 0.4], anther: PARTS.pollen, color: pair("#f0d9a0", "#e0b93a") }),
    { organ: "pistil", count: 5, color: pair("#a6c08e", "#7aa04a"), length: 0.22, radius: 0.04, height: 0.02, angle: [0.15, 0.3], budLength: 1,
      petal: { aspect: 0.5, widest: 0.5, claw: 0.8, tip: 0.3, cup: 0.6, curl: -0.3, thickness: 0.05, translucency: 0.2, pattern: { tip: PARTS.stigma, tipFrom: 0.8 } } },
  ],
};

export const PEONIES: Record<string, FlowerSpec> = {
  pink: PEONY,
  white: tint(PEONY, "peonía blanca", PARTS.white),
  // 'Red Charm': rojo hondo y brillante
  red: tint(PEONY, "peonía roja", two(deepRed(0.45), (c) => mix(c.red, c.text, 0.25))),
  // 'Coral Charm': coral, que palidece a durazno
  coral: tint(PEONY, "peonía coral", two((c) => mix(c.peach, c.red, 0.35), (c) => mix(mix(c.peach, c.red, 0.4), c.base, 0.2))),
  single: PEONY_SINGLE,
};

/* ─── cosmos ────────────────────────────────────────────────────────────────── */

/**
 * Cosmos (C. bipinnatus): un capítulo abierto y plano de 8 lígulas anchas, obovadas, con la punta
 * cortada en dientes finos, de papel (mucha luz a contraluz); el disco amarillo chico; dos filas de
 * brácteas. Se marchita y suelta las lígulas.
 */
export const COSMOS: FlowerSpec = {
  name: "cosmos", face: "stalk", open: 0.12, last: 0.45, wilt: 0.15, fate: "drop",
  whorls: [
    sepals(8, { organ: "bract", length: 0.3, radius: 0.16, height: -0.04, angle: [0.25, 1.7, 0.2], color: PARTS.sepal }),
    { organ: "ligule", count: 8, length: 1, radius: 0.24, angle: [0.1, 1.5, 0.6], jitter: 0.08, budLength: 0.3, budCurl: 0.5,
      color: two((c) => mix(mix(c.red, c.mauve, 0.25), c.base, 0.1), (c) => mix(mix(c.red, c.pink, 0.65), c.base, 0.3)),
      petal: { aspect: 0.62, widest: 0.75, claw: 0.3, tip: 0, teeth: 5, toothDepth: 0.05, cup: 0.3, curl: 0.12, wave: 0.03, waves: 2, thickness: 0.01,
        finish: "paper", translucency: 0.82, pigment: 0.55, pattern: { veins: 7, veinDark: 0.08 } } },
    { organ: "disc", count: 1, color: PARTS.discYellow, back: PARTS.discBud, length: 0.27, radius: 0, height: 0.08, angle: [1.4, 1.48], fuse: 1, budLength: 1,
      petal: { aspect: 1, claw: 1, widest: 0.5, tip: 0, cup: 0, curl: 0.9, thickness: 0.06, translucency: 0.15, finish: "powder" } },
  ],
};

/** Cosmos sulphureus: más chico, naranja, semidoble (dos vueltas de lígulas). */
export const COSMOS_ORANGE: FlowerSpec = {
  ...COSMOS, name: "cosmos naranja",
  whorls: [
    COSMOS.whorls[0],
    { ...COSMOS.whorls[1], count: 13, spiral: true, rows: 2, color: two((c) => mix(c.peach, c.base, 0.05), (c) => mix(c.peach, c.yellow, 0.25)),
      petal: { ...COSMOS.whorls[1].petal, aspect: 0.7, cup: 0.5 } },
    COSMOS.whorls[2],
  ],
};

export const COSMOSES: Record<string, FlowerSpec> = {
  pink: COSMOS,
  magenta: tint(COSMOS, "cosmos magenta", two((c) => mix(mix(c.red, c.mauve, 0.3), "#8c1c52", 0.45), (c) => mix(c.red, c.mauve, 0.2))),
  white: tint(COSMOS, "cosmos blanco", PARTS.white),
  // 'Picotee': blanco con el borde y unas rayas carmín
  picotee: tint(COSMOS, "cosmos picotee", PARTS.white, { edge: two(deepRed(0.2), (c) => mix(c.red, c.mauve, 0.2)), edgeWidth: 0.12, veins: 5, veinDark: 0, veinColor: two((c) => mix(c.red, c.pink, 0.5), (c) => mix(c.red, c.pink, 0.5)) }),
  orange: COSMOS_ORANGE,
};

/* ─── crisantemo ────────────────────────────────────────────────────────────── */

/**
 * Crisantemo decorativo (C. × morifolium 'Rose Delano'): ~120 lígulas angostas en seis vueltas, las
 * de afuera echadas atrás y las de adentro curvadas hacia el centro, que lo tapan (el disco casi no
 * se ve). Abre de afuera hacia adentro y dura mucho.
 */
export const MUM: FlowerSpec = {
  name: "crisantemo", face: "stalk", open: 0.16, last: 0.8, wilt: 0.2, fate: "wither",
  whorls: [
    sepals(10, { organ: "bract", length: 0.25, radius: 0.12, height: -0.04, angle: [0.25, 1.8, 0.2], color: PARTS.sepal, spiral: true }),
    { organ: "ligule", count: 120, spiral: true, rows: 6, length: 1, radius: 0.12, angle: [0.06, 1.8, 0.4], jitter: 0.08, budLength: 0.35, budCurl: 0.5,
      color: two((c) => mix(c.yellow, GOLD, 0.4), (c) => mix(c.yellow, "#f2b705", 0.3)),
      petal: { aspect: 0.27, widest: 0.6, claw: 0.5, tip: 0.3, cup: 0.9, curl: 0.25, thickness: 0.014, finish: "satin", translucency: 0.6, pigment: 0.6 } },
    hiddenCenter(0.1),
  ],
};

/** Crisantemo sencillo (coreano): una vuelta de lígulas y el disco amarillo a la vista, como una margarita grande. */
export const MUM_SINGLE: FlowerSpec = {
  ...MUM, name: "crisantemo sencillo",
  whorls: [
    MUM.whorls[0],
    { organ: "ligule", count: 21, spiral: true, length: 1, radius: 0.3, angle: [0.08, 1.5, 0.6], jitter: 0.07, budLength: 0.3,
      color: two((c) => mix(c.pink, c.mauve, 0.3), (c) => mix(c.pink, c.mauve, 0.3)),
      petal: { aspect: 0.3, widest: 0.6, claw: 0.5, tip: 0.2, cup: 0.25, curl: 0.12, thickness: 0.012, finish: "satin", translucency: 0.7, pigment: 0.6 } },
    { organ: "disc", count: 1, color: PARTS.discYellow, back: PARTS.discBud, length: 0.34, radius: 0, height: 0.08, angle: [1.45, 1.5], fuse: 1, budLength: 1,
      petal: { aspect: 1, claw: 1, widest: 0.5, tip: 0, cup: 0, curl: 0.7, thickness: 0.05, translucency: 0.15, finish: "powder" } },
  ],
};

export const MUMS: Record<string, FlowerSpec> = {
  yellow: MUM,
  white: tint(MUM, "crisantemo blanco", PARTS.white),
  bronze: tint(MUM, "crisantemo bronce", two((c) => mix(mix(c.peach, c.red, 0.25), c.base, 0.2), (c) => mix(mix(c.peach, c.red, 0.3), c.text, 0.3))),
  purple: tint(MUM, "crisantemo morado", two((c) => mix(mix(c.red, c.mauve, 0.5), c.base, 0.2), (c) => mix(mix(c.red, c.mauve, 0.6), c.text, 0.25))),
  // 'Rose Delano': rosado con el centro jaspeado
  pink: tint(MUM, "crisantemo rosado", two((c) => mix(c.pink, c.red, 0.25), (c) => mix(c.pink, c.red, 0.2)), { claw: two((c) => mix(c.red, c.base, 0.45), (c) => mix(c.red, c.text, 0.4)), clawTo: 0.25 }),
  single: MUM_SINGLE,
};

/* ─── clavel ────────────────────────────────────────────────────────────────── */

const CARNATION_PINK = two((c) => mix(mix(c.red, c.pink, 0.55), c.base, 0.05), (c) => mix(mix(c.red, c.pink, 0.75), c.base, 0.2));

/**
 * Clavel (Dianthus caryophyllus): un cáliz largo en tubo, gris verde, de 5 sépalos soldados, y saliendo
 * de su boca unos 40 pétalos en abanico, de uña larga y borde aserrado en flecos, ondulados, en cuatro
 * vueltas: una pompa con el centro alto. Se enrolla y se seca pegado.
 */
export const CARNATION: FlowerSpec = {
  name: "clavel", face: "stalk", open: 0.14, last: 0.9, wilt: 0.2, fate: "curl",
  whorls: [
    sepals(5, { length: 0.8, radius: 0.16, angle: [0.03, 0.08, 0.05], fuse: 0.82, budLength: 1, color: pair("#88a395", "#6f8f7a"),
      petal: { aspect: 0.5, widest: 0.5, claw: 1, tip: 0.8, cup: 0, curl: 0.05, thickness: 0.025, translucency: 0.3, finish: "wax", pigment: 0.5 } }),
    { organ: "petal", count: 40, spiral: true, rows: 4, length: 1, radius: 0.1, height: 0.62, angle: [0.05, 1.35, 0.4], jitter: 0.1, budLength: 0.35, budCurl: 0.3,
      color: CARNATION_PINK,
      petal: { aspect: 0.82, widest: 0.82, claw: 0.12, tip: 0, teeth: 11, toothDepth: 0.07, cup: 0.6, curl: 0.2, wave: 0.07, waves: 3, thickness: 0.012, finish: "velvet", translucency: 0.6, pigment: 0.7 } },
  ],
};

export const CARNATIONS: Record<string, FlowerSpec> = {
  pink: CARNATION,
  red: tint(CARNATION, "clavel rojo", two(deepRed(0.35), (c) => mix(c.red, c.text, 0.15))),
  white: tint(CARNATION, "clavel blanco", PARTS.white),
  // picotee: blanco con el borde aserrado de otro color
  picotee: tint(CARNATION, "clavel picotee", PARTS.white, { edge: two(deepRed(0.15), (c) => mix(c.red, c.pink, 0.3)), edgeWidth: 0.12 }),
  yellow: tint(CARNATION, "clavel amarillo", two((c) => mix(c.yellow, GOLD, 0.35), (c) => mix(c.yellow, "#f0c020", 0.45))),
  // jaspeado: rayas rojas sobre blanco
  striped: tint(CARNATION, "clavel jaspeado", PARTS.white, { veins: 6, veinDark: 0, veinColor: two(deepRed(0.2), (c) => mix(c.red, c.pink, 0.2)) }),
};

/* ─── cala ──────────────────────────────────────────────────────────────────── */

/**
 * Cala (Zantedeschia aethiopica): una espata sola que se enrolla en embudo hasta la mitad y se abre en
 * un limbo ancho con la punta aguda vuelta hacia atrás (detrás, más largo; adelante, el labio corto), blanco marfil por dentro y verdoso en la base
 * por fuera, cerosa; adentro, el espádice amarillo de la mitad de su largo. El limbo va detrás (lo
 * dorsal de una flor que mira arriba es la pared): la boca mira a quien mira. No se suelta: verdea.
 */
export const CALLA: FlowerSpec = {
  name: "cala", face: "up", open: 0.14, last: 0.9, wilt: 0.25, fate: "wither",
  whorls: [
    // la espata en dos mitades soldadas hasta la mitad: la de atrás sigue en el limbo largo, la de
    // adelante es el labio corto del embudo (una pieza sola de una vuelta abría un abanico plano)
    { organ: "spathe", count: 2, color: PARTS.white, back: pair("#d6dcc6", "#e3ead2"), length: 1, radius: 0.05, height: -0.04, angle: [0.04, 0.2, 0.2], fuse: 0.5, turn: 0,
      zygo: { length: [1, 0.52], angle: [0.05, 0.1] }, budLength: 0.75, budCurl: 0.4,
      petal: { aspect: 0.62, widest: 0.42, claw: 1, tip: 0.9, cup: 0.5, curl: 0.45, reflex: 0.8, thickness: 0.02, finish: "wax", translucency: 0.45, pigment: 0.55,
        pattern: { claw: two((c) => mix(c.green, c.yellow, 0.45), (c) => mix(c.green, c.yellow, 0.45)), clawTo: 0.12, veins: 7, veinDark: 0.04 } } },
    { organ: "spadix", count: 1, color: two((c) => mix(c.yellow, c.peach, 0.9), (c) => c.yellow), length: 0.48, radius: 0.04, height: 0, angle: [0.04, 0.1], fuse: 1, budLength: 0.8,
      petal: { aspect: 1, claw: 1, widest: 0.5, tip: 0, cup: 0, curl: 0, reflex: -1.4, thickness: 0.05, finish: "powder", translucency: 0.15 } },
  ],
};

const callaTint = (name: string, color: Hue, throat?: Hue) =>
  recolor(CALLA, name, (w) => (w.organ === "spathe" ? { color, back: undefined, pattern: throat ? { claw: throat, clawTo: 0.3 } : undefined } : undefined));

export const CALLAS: Record<string, FlowerSpec> = {
  white: CALLA,
  // los híbridos de color (Z. elliottiana, Z. rehmannii): espata más chica, con la garganta oscura
  yellow: callaTint("cala amarilla", two((c) => mix(c.yellow, GOLD, 0.35), (c) => mix(c.yellow, "#f0c020", 0.4))),
  pink: callaTint("cala rosada", two((c) => mix(c.pink, c.red, 0.3), (c) => mix(c.pink, c.red, 0.25)), two((c) => mix(c.red, c.base, 0.4), (c) => mix(c.red, c.text, 0.4))),
  black: callaTint("cala negra", two((c) => mix(mix(c.red, c.mauve, 0.6), c.base, 0.55), (c) => mix(mix(c.red, c.mauve, 0.6), c.text, 0.6))),
  orange: callaTint("cala naranja", two((c) => mix(c.peach, c.red, 0.15), (c) => mix(c.peach, c.red, 0.2))),
};

/* ─── iris ──────────────────────────────────────────────────────────────────── */

const IRIS_VIOLET = two((c) => mix(c.mauve, c.base, 0.12), (c) => mix(mix(c.mauve, c.blue, 0.4), c.text, 0.35));
const IRIS_BEARD = two((c) => mix(c.yellow, c.peach, 0.45), () => "#d4a020");

/**
 * Iris barbado (I. germanica): tres «falls» (los sépalos) que salen abiertos y caen en arco, con la
 * barba amarilla y la uña venada de pardo; tres «standards» (los pétalos) erguidos y curvados hacia
 * adentro en una cúpula ondulada; y tres estilos petaloides sobre los falls que tapan los estambres.
 * Mira arriba. Se marchita pegado.
 */
export const IRIS: FlowerSpec = {
  name: "iris", face: "up", open: 0.12, last: 0.4, wilt: 0.15, fate: "wither",
  whorls: [
    { organ: "tepal", count: 3, color: IRIS_VIOLET, length: 1, radius: 0.08, angle: [0.06, 1.25, 0.4], budLength: 0.5, budCurl: 0.3,
      petal: { aspect: 0.62, widest: 0.62, claw: 0.25, tip: 0, cup: -0.35, curl: 1.25, reflex: 0.3, wave: 0.05, waves: 2, thickness: 0.016, finish: "velvet", translucency: 0.6, pigment: 0.7,
        pattern: { claw: IRIS_BEARD, clawTo: 0.32, veins: 9, veinDark: 0, veinColor: two((c) => mix(c.peach, c.base, 0.5), (c) => mix(c.peach, c.text, 0.5)) } } },
    { organ: "tepal", count: 3, color: IRIS_VIOLET, length: 0.92, radius: 0.06, height: 0.05, angle: [0.04, 0.42, 0.4], budLength: 0.5, budCurl: 0.2,
      petal: { aspect: 0.82, widest: 0.62, claw: 0.25, tip: 0, cup: 1.0, curl: -0.6, wave: 0.07, waves: 3, thickness: 0.016, finish: "satin", translucency: 0.65, pigment: 0.65 } },
    { organ: "petal", count: 3, color: two((c) => mix(c.mauve, c.text, 0.3), (c) => mix(c.lavender, c.base, 0.3)), length: 0.48, radius: 0.04, height: 0.06, angle: [0.05, 1.05, 0.2], turn: Math.PI / 3, budLength: 0.7,
      petal: { aspect: 0.4, widest: 0.7, claw: 0.5, tip: 0, notch: 0.15, cup: 0.6, curl: 0.25, thickness: 0.02, finish: "satin", translucency: 0.5, pigment: 0.6 } },
  ],
};

const irisColors = (name: string, falls: Hue, standards: Hue, beard: Hue = IRIS_BEARD) =>
  recolor(IRIS, name, (w, i) => (i === 0 ? { color: falls, pattern: { claw: beard } } : i === 1 ? { color: standards } : { color: standards }));

export const IRISES: Record<string, FlowerSpec> = {
  violet: IRIS,
  white: irisColors("iris blanco", PARTS.white, PARTS.white),
  yellow: irisColors("iris amarillo", two((c) => mix(c.yellow, "#e8a820", 0.45), (c) => mix(c.yellow, "#f0c020", 0.4)), two((c) => mix(c.yellow, "#f0c030", 0.25), (c) => mix(c.yellow, c.base, 0.3)), two((c) => c.peach, (c) => c.peach)),
  // amoena: standards blancos, falls violeta
  bicolor: irisColors("iris bicolor", two((c) => mix(c.mauve, c.base, 0.3), (c) => mix(mix(c.mauve, c.blue, 0.3), c.text, 0.45)), PARTS.white),
  dusky: irisColors("iris oscuro", two((c) => mix(mix(c.mauve, c.red, 0.3), c.base, 0.5), (c) => mix(mix(c.mauve, c.red, 0.3), c.text, 0.6)), two((c) => mix(mix(c.mauve, c.red, 0.3), c.base, 0.42), (c) => mix(mix(c.mauve, c.red, 0.3), c.text, 0.5))),
};

/* ─── lirio ─────────────────────────────────────────────────────────────────── */

const LILY_ORANGE = two((c) => mix(c.peach, c.red, 0.12), (c) => mix(mix(c.yellow, c.peach, 0.9), c.text, 0.1));
const LILY_SPOTS = two((c) => mix(c.red, c.base, 0.7), (c) => mix(c.red, c.text, 0.7));

/** Seis tépalos de lirio en dos verticilos, con estambres largos que asoman y el pistilo. */
function lilyWhorls(tepal: Whorl["petal"], color: Hue, angle: [number, number, number], fuse = 0, anther: Hue = pair("#7a4a3a", "#8a4a2a")): Whorl[] {
  return [
    { organ: "tepal", count: 3, color, length: 1, radius: 0.06, angle, fuse, budLength: 0.75, budCurl: 0.2, petal: tepal },
    { organ: "tepal", count: 3, color, length: 0.96, radius: 0.05, height: 0.01, angle: [angle[0], angle[1] - 0.05, angle[2]], fuse, budLength: 0.75, budCurl: 0.2, petal: { ...tepal, aspect: tepal.aspect * 1.15 } },
    stamens(6, { length: 0.78, radius: 0.04, angle: [0.05, 0.42, 0.3], anther, petal: { aspect: 0.05, widest: 0.9, claw: 0.8, tip: 0, cup: 0, curl: 0.35, thickness: 0.02, translucency: 0.2, pattern: { tip: anther, tipFrom: 0.86 } } }),
    pistil({ length: 0.85, petal: { aspect: 0.05, widest: 0.5, claw: 1, tip: 0, cup: 0, curl: 0.3, reflex: 0, thickness: 0.025, translucency: 0.2, pattern: { tip: PARTS.stigma, tipFrom: 0.9 } } }),
  ];
}

/**
 * Lirio tigre (Lilium lancifolium): flores colgantes en racimo, seis tépalos angostos que se enrollan
 * hacia atrás hasta tocar el pedicelo (el turbante), naranja con puntos púrpura oscuro, y los
 * estambres largos colgando con sus anteras pardas. Al abrir, el borde crece más que el nervio y se
 * ondula (Liang y Mahadevan 2011).
 */
export const TIGER_LILY: FlowerSpec = {
  name: "lirio tigre", face: "down", droop: 0.55, open: 0.12, last: 0.45, wilt: 0.15, fate: "wither",
  whorls: lilyWhorls({ aspect: 0.26, widest: 0.42, claw: 0.35, tip: 0.6, cup: 0.5, curl: 1.3, reflex: 1.6, wave: 0.04, waves: 3, thickness: 0.016, finish: "satin", translucency: 0.6, pigment: 0.65,
    pattern: { spots: LILY_SPOTS, spotCount: 22, spotFrom: 0.08, spotTo: 0.6, veins: 1, veinDark: 0.15 } }, LILY_ORANGE, [0.06, 1.3, 0.3]),
};

/** Lirio oriental ('Stargazer'): de costado y abierto en estrella, tépalos anchos ondulados, rosa carmín con el borde blanco y puntos. */
export const ORIENTAL_LILY: FlowerSpec = {
  name: "lirio oriental", face: "out", open: 0.12, last: 0.5, wilt: 0.15, fate: "wither",
  whorls: lilyWhorls({ aspect: 0.4, widest: 0.42, claw: 0.3, tip: 0.65, cup: 0.6, curl: 0.4, reflex: 0.7, wave: 0.07, waves: 4, thickness: 0.016, finish: "satin", translucency: 0.6, pigment: 0.65,
    pattern: { edge: PARTS.white, edgeWidth: 0.14, spots: LILY_SPOTS, spotCount: 16, spotFrom: 0.1, spotTo: 0.55, veins: 1, veinDark: 0.15 } },
    two((c) => mix(c.red, c.pink, 0.4), (c) => mix(c.red, c.pink, 0.55)), [0.06, 1.35, 0.3]),
};

/** Lirio regio (L. regale): trompeta soldada en la base, blanca por dentro con la garganta amarilla y púrpura rosado por fuera. */
export const REGAL_LILY: FlowerSpec = {
  name: "lirio regio", face: "out", open: 0.12, last: 0.5, wilt: 0.15, fate: "wither",
  whorls: lilyWhorls({ aspect: 0.32, widest: 0.6, claw: 0.4, tip: 0.6, cup: 0.4, curl: 0.75, reflex: 0.6, wave: 0.03, thickness: 0.016, finish: "satin", translucency: 0.6, pigment: 0.8,
    pattern: { claw: two((c) => mix(c.yellow, c.peach, 0.4), (c) => c.yellow), clawTo: 0.35 } }, PARTS.white, [0.03, 0.3, 0.3], 0.42, PARTS.pollen)
    .map((w) => (w.organ === "tepal" ? { ...w, back: two((c) => mix(c.pink, c.mauve, 0.4), (c) => mix(c.pink, c.mauve, 0.5)) } : w)),
};

/** Lirio asiático: mira arriba, abierto en copa ancha, amarillo con pocos puntos. */
export const ASIATIC_LILY: FlowerSpec = {
  name: "lirio asiático", face: "up", open: 0.12, last: 0.45, wilt: 0.15, fate: "wither",
  whorls: lilyWhorls({ aspect: 0.34, widest: 0.5, claw: 0.35, tip: 0.6, cup: 0.6, curl: 0.45, reflex: 0.45, wave: 0.03, waves: 3, thickness: 0.016, finish: "satin", translucency: 0.6, pigment: 0.65,
    pattern: { spots: LILY_SPOTS, spotCount: 8, spotFrom: 0.08, spotTo: 0.35, veins: 1, veinDark: 0.1 } },
    two((c) => mix(c.yellow, GOLD, 0.35), (c) => mix(c.yellow, "#f0c020", 0.35)), [0.06, 1.12, 0.3]),
};

export const LILIES: Record<string, FlowerSpec> = {
  tiger: TIGER_LILY,
  oriental: ORIENTAL_LILY,
  regal: REGAL_LILY,
  yellow: ASIATIC_LILY,
};

/* ─── agapanto ──────────────────────────────────────────────────────────────── */

/**
 * Agapanto (A. praecox): flores en embudo de 6 tépalos soldados en la base, abiertos en la boca, con
 * los estambres que asoman; en una umbela de 40–60 que abre de afuera hacia adentro (al azar en la
 * seudoumbela), sobre un escapo alto.
 */
export const AGAPANTHUS: FlowerSpec = {
  name: "agapanto", face: "stalk", open: 0.1, last: 0.5, wilt: 0.15, fate: "wither",
  whorls: [
    { organ: "tepal", count: 6, color: two((c) => mix(mix(c.mauve, c.blue, 0.6), c.base, 0.2), (c) => mix(mix(c.mauve, c.sapphire, 0.5), c.base, 0.2)), length: 1, radius: 0.06, angle: [0.04, 0.42, 0.3], fuse: 0.32,
      budLength: 0.7, budCurl: 0.2,
      petal: { aspect: 0.34, widest: 0.6, claw: 1, tip: 0.4, cup: 0.4, curl: 0.55, reflex: 0.25, thickness: 0.016, finish: "powder", translucency: 0.65, pigment: 0.6,
        pattern: { veins: 1, veinDark: 0.25 } } },
    stamens(6, { length: 0.75, radius: 0.04, angle: [0.05, 0.3, 0.2], anther: pair("#4a4060", "#4a4a80") }),
  ],
};

export const AGAPANTHI: Record<string, FlowerSpec> = {
  blue: AGAPANTHUS,
  white: tint(AGAPANTHUS, "agapanto blanco", PARTS.white),
  navy: tint(AGAPANTHUS, "agapanto azul oscuro", two((c) => mix(mix(c.mauve, c.blue, 0.5), c.base, 0.42), (c) => mix(mix(c.mauve, c.blue, 0.7), c.text, 0.35))),
  // 'Peter Pan': celeste pálido
  pale: tint(AGAPANTHUS, "agapanto celeste", two((c) => mix(c.lavender, c.sky, 0.3), (c) => mix(c.blue, c.base, 0.45))),
};

/* ─── hortensia ─────────────────────────────────────────────────────────────── */

/** Rosado 65A (suelo de pH 6) y azul 104C (pH 4,5): flores-especies.md, la hortensia. */
export const HYDRANGEA_PINK = two((c) => mix(mix(c.red, c.mauve, 0.25), c.base, 0.1), (c) => mix(mix(c.pink, c.flamingo, 0.3), c.text, 0.1));
export const HYDRANGEA_BLUE = two((c) => mix(mix(c.mauve, c.blue, 0.3), c.base, 0.2), (c) => mix(mix(c.mauve, c.blue, 0.95), c.text, 0.3));

/** El color de una hortensia según el pH del suelo: el aluminio del suelo ácido la vuelve azul. */
export function hydrangeaColor(ph: number): Hue {
  const t = Math.min(1, Math.max(0, (ph - 4.5) / 1.5));
  const p = HYDRANGEA_PINK as { mocha: string; latte: string }, b = HYDRANGEA_BLUE as { mocha: string; latte: string };
  return pair(mix(b.mocha, p.mocha, t), mix(b.latte, p.latte, t));
}

/**
 * Hortensia (Hydrangea macrophylla, «mophead»): una bola de flores estériles, cada una de 4 sépalos
 * petaloides orbiculares con la punta apenas escotada y un ojito al centro (la flor fértil que no
 * se desarrolló). Abren al azar en la bola; duran mucho y se secan pegadas.
 */
export const HYDRANGEA: FlowerSpec = {
  name: "hortensia", face: "stalk", open: 0.12, last: 1.2, wilt: 0.3, fate: "wither",
  whorls: [
    { organ: "petal", count: 4, color: HYDRANGEA_PINK, length: 1, radius: 0.06, angle: [0.15, 1.42, 0.5], turn: 0.3, budLength: 0.5,
      petal: { aspect: 1.0, widest: 0.6, claw: 0.3, tip: 0, notch: 0.05, cup: 0.3, curl: 0.1, wave: 0.03, thickness: 0.014, finish: "powder", translucency: 0.65, pigment: 0.6,
        pattern: { claw: two((c) => mix(c.text, c.base, 0.1), (c) => c.base), clawTo: 0.12, veins: 5, veinDark: 0.06 } } },
    { organ: "disc", count: 1, color: two((c) => mix(c.lavender, c.base, 0.3), (c) => mix(c.blue, c.base, 0.4)), length: 0.12, radius: 0, height: 0.04, angle: [1.4, 1.5], fuse: 1, budLength: 1,
      petal: { aspect: 1, claw: 1, widest: 0.5, tip: 0, cup: 0, curl: 0.8, thickness: 0.05, translucency: 0.15, finish: "powder" } },
  ],
};

export const HYDRANGEAS: Record<string, FlowerSpec> = {
  pink: HYDRANGEA,
  blue: tint(HYDRANGEA, "hortensia azul", HYDRANGEA_BLUE),
  purple: tint(HYDRANGEA, "hortensia morada", hydrangeaColor(5.3)),
  white: tint(HYDRANGEA, "hortensia blanca", PARTS.white),
  // la flor vieja (o la que recién abre): verde grisáceo 194A
  green: tint(HYDRANGEA, "hortensia verde", two((c) => mix(mix(c.green, c.yellow, 0.7), c.base, 0.5), (c) => mix(mix(c.green, c.yellow, 0.55), c.text, 0.6))),
};

/* ─── lavanda ───────────────────────────────────────────────────────────────── */

const LAVENDER = two((c) => mix(c.mauve, c.base, 0.35), (c) => mix(mix(c.pink, c.lavender, 0.55), c.text, 0.4));

/**
 * Lavanda (L. angustifolia): flores de 5 mm (de 1 a 2 px: siempre en tarjeta), bilabiadas, con el
 * cáliz tubular gris violáceo, en verticilos apretados a lo largo de una espiga que abre de abajo arriba.
 */
export const LAVENDER_FLOWER: FlowerSpec = {
  name: "lavanda", face: "out", open: 0.08, last: 0.6, wilt: 0.2, fate: "wither", lod: "card",
  whorls: [
    sepals(5, { length: 0.6, radius: 0.08, angle: [0.05, 0.12, 0.05], fuse: 0.8, color: two((c) => mix(c.mauve, c.base, 0.55), (c) => mix(c.mauve, c.text, 0.5)) }),
    { organ: "petal", count: 5, color: LAVENDER, length: 1, radius: 0.12, height: 0.3, angle: [0.05, 1.0, 0.3], fuse: 0.45, turn: Math.PI / 5,
      zygo: { length: [1.15, 0.9, 0.85, 0.9, 1.15], angle: [0.3, 0, -0.1, 0, 0.3] },
      petal: { aspect: 0.7, widest: 0.6, claw: 1, tip: 0, cup: 0.3, curl: 0.3, thickness: 0.02, finish: "powder", translucency: 0.5, pigment: 0.6 } },
  ],
};

export const LAVENDERS: Record<string, FlowerSpec> = {
  lavender: LAVENDER_FLOWER,
  // 'Hidcote': violeta hondo
  hidcote: tint(LAVENDER_FLOWER, "lavanda Hidcote", two((c) => mix(mix(c.mauve, c.blue, 0.3), c.base, 0.5), (c) => mix(mix(c.mauve, c.blue, 0.3), c.text, 0.55))),
  white: tint(LAVENDER_FLOWER, "lavanda blanca", PARTS.white),
  // 'Rosea': rosa lila pálido
  pink: tint(LAVENDER_FLOWER, "lavanda rosada", two((c) => mix(c.pink, c.mauve, 0.3), (c) => mix(c.pink, c.base, 0.35))),
};

/* ─── dedalera ──────────────────────────────────────────────────────────────── */

/** La dedalera del motor (`catalog.ts`, la púrpura silvestre) con sus variedades de jardín. */
export const FOXGLOVES: Record<string, FlowerSpec> = {
  purple: FOXGLOVE,
  // 'Alba': blanca con las manchas granate
  white: tint(FOXGLOVE, "dedalera blanca", PARTS.white, { spots: two((c) => mix(c.red, c.base, 0.55), (c) => mix(c.red, c.text, 0.5)), spotHalo: PARTS.white }),
  // 'Sutton's Apricot': damasco pálido con manchas apenas
  apricot: tint(FOXGLOVE, "dedalera damasco", two((c) => mix(c.peach, c.rosewater, 0.45), (c) => mix(mix(c.peach, c.rosewater, 0.5), c.base, 0.25)), { spots: two((c) => mix(c.peach, c.base, 0.4), (c) => mix(c.peach, c.text, 0.4)), spotCount: 10 }),
  pink: tint(FOXGLOVE, "dedalera rosada", two((c) => mix(c.pink, c.red, 0.25), (c) => mix(c.pink, c.red, 0.15))),
};

/* ─── lupino ────────────────────────────────────────────────────────────────── */

const LUPINE_BLUE = two((c) => mix(mix(c.blue, c.mauve, 0.4), c.base, 0.1), (c) => mix(mix(c.mauve, c.blue, 0.4), c.text, 0.3));

/**
 * Lupino (L. polyphyllus): flor papilionácea de 5 piezas desde la de arriba: el estandarte ancho y
 * erguido, echado atrás (a menudo de otro color), las dos alas que envuelven la quilla y la quilla en
 * bote (dos pétalos). Diminuta (3–5 px): de lejos, una tarjeta en un racimo denso.
 */
export function lupineFlower(name: string, color: Hue, standard: Hue = color): FlowerSpec {
  return {
    name, face: "out", open: 0.08, last: 0.5, wilt: 0.15, fate: "wither",
    whorls: [
      sepals(5, { length: 0.4, radius: 0.08, angle: [0.1, 0.3, 0.1], fuse: 0.6 }),
      { organ: "petal", count: 5, color, length: 1, radius: 0.08, angle: [0.06, 0.45, 0.4], turn: 0,
        zygo: { length: [1, 0.9, 0.8, 0.8, 0.9], angle: [0.95, -0.05, -0.3, -0.3, -0.05], color: [standard, color, color, color, color] },
        petal: { aspect: 0.85, widest: 0.6, claw: 0.35, tip: 0.2, cup: 0.9, curl: 0.25, thickness: 0.02, finish: "satin", translucency: 0.6, pigment: 0.65 } },
    ],
  };
}

export const LUPINES: Record<string, FlowerSpec> = {
  // el estandarte blanco del azul de jardín ('Gallery Blue')
  blue: lupineFlower("lupino azul", LUPINE_BLUE, two((c) => mix(c.text, c.lavender, 0.3), (c) => mix(c.base, c.lavender, 0.3))),
  purple: lupineFlower("lupino púrpura", two((c) => mix(c.mauve, c.base, 0.25), (c) => mix(mix(c.mauve, c.red, 0.15), c.text, 0.3))),
  pink: lupineFlower("lupino rosa", two((c) => mix(c.red, c.mauve, 0.25), (c) => mix(c.pink, c.red, 0.2))),
  yellow: lupineFlower("lupino amarillo", two((c) => mix(c.yellow, GOLD, 0.35), (c) => mix(c.yellow, "#f0c020", 0.4))),
  // 'The Governor' y los bicolores: quilla y alas de un color, estandarte de otro
  bicolor: lupineFlower("lupino bicolor", two((c) => mix(mix(c.mauve, c.red, 0.35), c.base, 0.2), (c) => mix(c.red, c.mauve, 0.35)), two((c) => mix(c.yellow, c.peach, 0.3), (c) => mix(c.yellow, c.base, 0.2))),
};

/* ─── boca de dragón ────────────────────────────────────────────────────────── */

/**
 * Boca de dragón (Antirrhinum majus): corola bilabiada cerrada (personada): un tubo ancho hasta la
 * mitad, el labio de arriba de dos lóbulos erguidos y echados atrás, el de abajo de tres lóbulos
 * grandes y redondos que cierran la boca con el paladar amarillo. Abre de abajo arriba en racimo.
 */
export const SNAPDRAGON: FlowerSpec = {
  name: "boca de dragón", face: "out", open: 0.1, last: 0.5, wilt: 0.15, fate: "wither",
  whorls: [
    sepals(5, { length: 0.25, radius: 0.1, angle: [0.2, 0.5, 0.2] }),
    { organ: "petal", count: 5, color: two((c) => mix(c.red, c.pink, 0.35), (c) => mix(mix(c.red, c.pink, 0.4), c.base, 0.2)), length: 1, radius: 0.16, angle: [0.05, 0.3, 0.3], fuse: 0.45, turn: Math.PI / 5,
      budLength: 0.55, budCurl: 0.3,
      // desde arriba: los dos del labio de arriba (0 y 4) se echan atrás; los tres de abajo cierran la boca
      zygo: { length: [0.85, 1.05, 1.1, 1.05, 0.85], angle: [0.85, 0.15, -0.05, 0.15, 0.85] },
      petal: { aspect: 0.85, widest: 0.6, claw: 1, tip: 0, cup: 0.5, curl: 0.4, reflex: 0.3, thickness: 0.02, finish: "velvet", translucency: 0.55, pigment: 0.65,
        pattern: { claw: two((c) => mix(c.yellow, c.peach, 0.45), (c) => c.yellow), clawTo: 0.5 } } },
  ],
};

export const SNAPDRAGONS: Record<string, FlowerSpec> = {
  pink: SNAPDRAGON,
  yellow: tint(SNAPDRAGON, "boca de dragón amarilla", two((c) => mix(c.yellow, GOLD, 0.35), (c) => mix(c.yellow, "#f0c020", 0.45)), { claw: two((c) => c.peach, (c) => c.peach) }),
  white: tint(SNAPDRAGON, "boca de dragón blanca", PARTS.white),
  red: tint(SNAPDRAGON, "boca de dragón roja", two(deepRed(0.3), (c) => mix(c.red, c.text, 0.15))),
  // 'Sonnet Bronze': bronce con el paladar amarillo
  bronze: tint(SNAPDRAGON, "boca de dragón bronce", two((c) => mix(c.peach, c.red, 0.3), (c) => mix(mix(c.peach, c.red, 0.35), c.text, 0.15))),
  purple: tint(SNAPDRAGON, "boca de dragón púrpura", two((c) => mix(mix(c.red, c.mauve, 0.5), c.base, 0.15), (c) => mix(c.mauve, c.red, 0.35))),
};

/** Una hortensia del color que le da el pH de su suelo (4,5 azul, 6 rosada). */
export const hydrangeaFlower = (ph: number) => tint(HYDRANGEA, `hortensia pH ${ph}`, hydrangeaColor(ph));
