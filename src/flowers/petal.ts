/* El genoma del pétalo: lo que una especie dice de cómo son las piezas de su flor. Como el de las
 * hojas (`leaves/spec.ts`), describe botánica y no dibujo: silueta (cuán ancho, dónde es más
 * ancho, la uña, la punta, la escotadura, el margen), cuerpo (taza, curva, reflejo, ondas,
 * grosor), acabado y dibujo. Vale para toda pieza de una flor: sépalo, pétalo, tépalo, lígula,
 * estambre, espata, bráctea (referencias/flores-render.md §3–§5, flores-especies.md §5).
 *
 * Los colores no van aquí: los pone el verticilo (`flowers/spec.ts`), porque el mismo pétalo
 * existe en rojo, rosado y blanco. El dibujo dice qué hay (una mancha basal, venas, puntos) y de
 * qué color, con `Hue`: un hex, o uno por paleta.
 */

/** Un color: el mismo en las dos paletas, o uno para mocha (oscura) y otro para latte (clara). */
export type Hue = string | { mocha: string; latte: string };

/**
 * Cómo devuelve la luz la superficie (referencias/flores-render.md §1 y §3):
 * - `velvet`: células cónicas, mate y hondo de frente, un brillo de costado (rosa, dalia, clavel);
 * - `satin`: estrías sin orden, un reflejo ancho y suave (tulipán, lirio, alstroemeria, cala);
 * - `gloss`: epidermis plana sobre aire, una chispa en los pétalos inclinados (botón de oro);
 * - `wax`: cutícula gruesa, carnoso, brillo y poca luz a través (copihue, espata del anthurium);
 * - `paper`: fino y arrugado, mucha luz a través (amapola, cosmos);
 * - `powder`: sin brillo (hortensia, lavanda, aciano, agapanto);
 * - `plain`: nada en particular (sépalos, estambres).
 */
export type Finish = "plain" | "velvet" | "satin" | "gloss" | "wax" | "paper" | "powder";
export const FINISHES: readonly Finish[] = ["plain", "velvet", "satin", "gloss", "wax", "paper", "powder"];

export interface PetalPattern {
  /** La uña de otro color (amarilla, blanca, verde) y hasta dónde llega, en fracción del largo. */
  claw?: Hue;
  clawTo?: number;
  /** Una mancha basal nítida (la amapola, la jara, el ojo de un pensamiento): color y largo. */
  eye?: Hue;
  eyeTo?: number;
  /** Venas desde la uña, en abanico, que se parten una vez: cuántas y cuánto oscurecen (0,15–0,3). */
  veins?: number;
  veinDark?: number;
  /** Venas de otro color (las guías de néctar, las rayas de la alstroemeria). */
  veinColor?: Hue;
  /** Borde de otro color (picotee): color y ancho en fracción del ancho. */
  edge?: Hue;
  edgeWidth?: number;
  /** Puntos (la dedalera, el lirio tigre, el capachito): color, cuántos y en qué tramo del largo. */
  spots?: Hue;
  spotCount?: number;
  spotFrom?: number;
  spotTo?: number;
  /** El halo claro de cada punto (la dedalera), que se funde con los vecinos. */
  spotHalo?: Hue;
  /** Puntos estirados a lo largo, en rayas (la alstroemeria): cuántas veces más largos que anchos. */
  streak?: number;
  /** La punta de otro color: la antera de un estambre, la punta de una lígula. Color y desde dónde. */
  tip?: Hue;
  tipFrom?: number;
  /**
   * Los puntos también en la cara de afuera: en una bolsa cerrada (el capachito) lo que se ve es el
   * envés, y sin esto los puntos quedarían adentro.
   */
  outside?: boolean;
}

export interface PetalSpec {
  /** Ancho sobre largo: amapola 1,3, rosa 1, tulipán 0,6, lígula de girasol 0,28, estambre 0,06. */
  aspect: number;
  /** Dónde es más ancho, de 0 (la base) a 1 (la punta): 0,5 elíptico, 0,7 obovado, 0,35 ovado. */
  widest?: number;
  /** El ancho de la uña, en fracción del máximo: 0,1 una uña angosta, 1 tan ancho abajo como arriba. */
  claw?: number;
  /** La punta: 0 redonda, 1 aguda. */
  tip?: number;
  /** Escotadura de la punta (el cerezo, la hortensia), en fracción del largo. */
  notch?: number;
  /** Dientes en el borde de la punta: 3 en la lígula del cosmos, 12 o más en el clavel (flecos). */
  teeth?: number;
  /** Cuán hondos son los dientes, en fracción del largo. */
  toothDepth?: number;
  /** Taza a lo ancho (+, los bordes suben hacia la cara de adentro) o lomo (−), en radianes en el borde. */
  cup?: number;
  /** Curva a lo largo: el giro total de la punta, en radianes; + hacia afuera (se abre), − hacia el eje. */
  curl?: number;
  /** Reflejo: lo que se echa atrás la punta además de la curva (lirio, ciclamen), en radianes. */
  reflex?: number;
  /** Ondas del borde: amplitud en fracción del ancho (0,03–0,1) y cuántas a lo largo. */
  wave?: number;
  waves?: number;
  /** Grosor en fracción del largo: papel 0,01, pétalo común 0,014, carnoso 0,025. Nunca cero. */
  thickness?: number;
  /** El acabado (arriba). */
  finish?: Finish;
  /** Cuánta luz pasa a contraluz: 0,6–0,85 un pétalo; 0,2 uno de cera. */
  translucency?: number;
  /**
   * Dónde está el pigmento: 0,5 en las dos caras (la amapola: las dos iguales), 0,8 casi todo en
   * la de adentro (envés pálido, contraluz más claro que la cara). referencias/flores-render.md §2.
   */
  pigment?: number;
  pattern?: PetalPattern;
}

/** Lo de omisión de un pétalo común. */
export const PETAL_DEFAULTS: Required<Omit<PetalSpec, "pattern">> = {
  aspect: 0.7, widest: 0.6, claw: 0.25, tip: 0.2, notch: 0, teeth: 0, toothDepth: 0.06, cup: 0.35, curl: 0.1, reflex: 0,
  wave: 0, waves: 3, thickness: 0.014, finish: "plain", translucency: 0.7, pigment: 0.65,
};

export function petalOf(p: PetalSpec): Required<Omit<PetalSpec, "pattern">> & { pattern: PetalPattern } {
  return { ...PETAL_DEFAULTS, ...p, pattern: p.pattern ?? {} };
}

/**
 * El medio ancho de la pieza a la fracción `v` de su largo, en fracción del máximo (1 = `aspect`/2
 * del largo). La base sube desde la uña hasta lo más ancho, y de ahí la punta cierra en cuarto de
 * elipse (redonda) o en línea (aguda). Sin la escotadura ni los dientes: esos van en el contorno.
 */
export function petalWidth(p: PetalSpec, v: number): number {
  const m = Math.min(0.92, Math.max(0.08, p.widest ?? PETAL_DEFAULTS.widest));
  const claw = Math.min(1, Math.max(0, p.claw ?? PETAL_DEFAULTS.claw));
  if (v <= 0) return claw;
  if (v >= 1) return 0;
  if (v < m) return claw + (1 - claw) * Math.pow(Math.sin((Math.PI / 2) * (v / m)), 1.2);
  const t = (v - m) / (1 - m), sharp = Math.min(1, Math.max(0, p.tip ?? PETAL_DEFAULTS.tip));
  return (1 - sharp) * Math.sqrt(Math.max(0, 1 - t * t)) + sharp * (1 - t);
}

/**
 * El contorno de la pieza, en (v, u): v de 0 (la base) a 1 (la punta), u de −1 a 1 (el medio
 * ancho). Lo más largo de la pieza llega a v = 1 aunque tenga escotadura. Con `tube` > 0 (una pieza
 * soldada) el contorno ocupa todo el ancho hasta `tube` y de ahí sigue el lóbulo libre, con su
 * propia silueta empezando ancha. `n` puntos por lado.
 */
export function petalOutline(p: PetalSpec, tube = 0, n = 28): [number, number][] {
  const side: [number, number][] = [];
  const notch = Math.max(0, p.notch ?? 0), teeth = Math.max(0, Math.round(p.teeth ?? 0)), deep = p.toothDepth ?? PETAL_DEFAULTS.toothDepth;
  const lobe: PetalSpec = tube > 0 ? { ...p, claw: 1 } : p;
  for (let k = 0; k <= n; k++) {
    const t = k / n;
    const v = tube > 0 ? tube + (1 - tube) * t : t;
    let w = tube > 0 && t === 0 ? 1 : petalWidth(lobe, t);
    // los dientes: un zigzag en el último cuarto del borde, más hondos hacia la punta
    if (teeth > 0 && t > 0.7) w *= 1 - (deep / Math.max(0.05, (p.aspect ?? 0.7) / 2)) * 0.5 * (1 - Math.cos(2 * Math.PI * teeth * (t - 0.7) / 0.3)) * ((t - 0.7) / 0.3);
    side.push([v, Math.max(0, w)]);
  }
  if (tube > 0) side.unshift([0, 1]);
  // la escotadura: una V que baja al medio desde lo más ancho de la punta; los dos lóbulos quedan
  // a cada lado (el corazón del pétalo de cerezo)
  const tipV = 1 - notch;
  if (notch > 0) for (const s of side) s[0] = Math.min(s[0], tipV + notch * Math.min(1, s[1] / 0.42));
  const out: [number, number][] = side.map(([v, w]) => [v, -w]);
  if (teeth > 0 && notch <= 0) {
    // en la punta misma, los dientes cortan al medio: lígula de tres dientes
    out.push([1 - deep * 0.6, 0]);
  } else out.push([tipV, 0]);
  for (let k = side.length - 1; k >= 0; k--) out.push([side[k][0], side[k][1]]);
  return out;
}
