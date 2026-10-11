/* Las hojas (y las flores) de una planta como instancias: los datos de cada una, en arreglos.
 * Puro: se arma al crecer la planta y se actualiza en cada cuadro sin tocar three.js, así que
 * se prueba en node. El renderizador sube los arreglos a atributos de instancia.
 *
 * Lo fijo de cada hoja: su celda en el atlas (haz y envés), su caja, su doblez y su curvatura,
 * el espejo, el tinte (su color sobre el de su variante), cuánto le llega del cielo dentro de la
 * copa y cuánto del sol a través de ella. Lo de cada cuadro: dónde se une, su largo (con lo que
 * creció) y su orientación, que da la física (`LeafModel.tip`, `.normal`).
 */

import { rng } from "../core/rng";
import { GENOME_LOOK3D } from "../leaves/look3d";
import type { LeafSpec } from "../leaves/spec";
import type { PlantView } from "../plant";
import { type Crown, crownShell } from "../skeleton";
import type { AtlasCell, Variants } from "./atlas";
import { linearRGB } from "./light";

/** Cómo es una hoja en el espacio, por genoma: lo que el atlas plano no dice. */
export interface LeafLook3D {
  /** Doblez en V por el nervio, radianes (cada mitad). */
  fold: number;
  /** Curvatura a lo largo: giro total de la punta, radianes; negativo, hacia el envés (cae). */
  curl: number;
  /** Cuánta luz pasa a contraluz: 0,6 una hoja fina, 0,3 una de cuero, 0,1 una carnosa. */
  translucency: number;
  /** Cuánto se mezcla su normal con la de la copa (0 cada hoja se lee sola, 0,7 una masa). */
  round: number;
  /** Brillo del haz, de 0 (mate) a 1 (el gomero, la Zamioculca): un reflejo del sol hoja por hoja. */
  gloss?: number;
  /** Terciopelo, de 0 a 1 (anthurium clarinervium, alocasia Frydek): mate de frente, borde claro de canto. */
  sheen?: number;
  /** Cera, de 0 a 1: el envés (y algo el haz) agrisado y azulado (Strelitzia, eucalipto). */
  wax?: number;
  /**
   * Grosor de la lámina en el nervio, en fracción de su largo (con tope de `LEAF_THICK_MAX` px):
   * de canto, la hoja es una banda con cuerpo y no una línea. 0, papel (lo de los árboles, cuyas
   * hojas son de 2 a 20 px). Se afina hacia el borde y la punta.
   */
  thickness?: number;
  /**
   * La sección curvada a lo ancho, además del doblez: positiva, en taza (los bordes suben hacia
   * el haz); negativa, en lomo (los bordes caen). Es lo que se gira la lámina en el borde, en
   * radianes, para una hoja de ancho igual a su largo. De canto, una medialuna y no una línea.
   */
  cup?: number;
}

/** Tope del grosor dibujado de una hoja, en px: lo que la física no ve no puede crecer mucho. */
export const LEAF_THICK_MAX = 3.2;

/** El grosor de una hoja de largo `L` px en el nervio, en px. */
export function leafThickness(look: LeafLook3D, L: number): number {
  return Math.min(LEAF_THICK_MAX, Math.max(0, look.thickness ?? 0) * L);
}

/**
 * Cuántas capas lleva la malla de las hojas de una planta para que el canto se vea lleno: una
 * cada ~1,5 px de dispositivo entre el haz y el envés, hasta 4. Una sola (sin grosor) si la hoja
 * más grande no llega a 1 px de dispositivo de grosor.
 */
export function leafLayers(look: LeafLook3D, maxLength: number, dpr: number): number {
  const h = leafThickness(look, maxLength) * dpr;
  return h < 1 ? 1 : Math.min(4, Math.ceil(h / 1.5) + 1);
}

/**
 * Lo de omisión, desde el genoma. Una tabla por especie es de la tanda B: `look3D` en las
 * opciones del renderizador la reemplaza.
 */
export function leafLook3D(spec: LeafSpec, crowned: boolean, meanLength: number): LeafLook3D {
  const fleshy = !!spec.fleshy;
  const big = meanLength > 40;
  const base: LeafLook3D = {
    fold: fleshy ? 0.05 : big ? 0.12 : 0.32,
    curl: fleshy ? 0 : big ? -0.25 : -0.4,
    translucency: fleshy ? 0.1 : spec.glossy ? 0.3 : 0.6,
    round: fleshy ? 0 : crowned ? 0.78 : big ? 0.3 : 0.42,
    gloss: fleshy ? 0.25 : spec.glossy ? 0.5 : 0.12,
    sheen: 0,
    wax: spec.under === "pale" ? 0.12 : 0,
    // una hoja de cuero tiene más cuerpo que una fina; las carnosas tienen su propio dibujo. En
    // una copa, papel: miles de hojas chicas en las que el canto no se ve y las capas costarían
    thickness: fleshy || crowned ? 0 : spec.glossy ? 0.022 : 0.016,
    cup: fleshy ? 0 : big ? -0.35 : 0,
  };
  // lo que se sabe del genoma (leaves/look3d.ts) y lo que el genoma dice de sí (`look3D`) mandan
  // sobre lo deducido; la redondez no: depende de si la planta es una copa
  const own = { ...GENOME_LOOK3D[spec.name], ...spec.look3D };
  return { ...base, ...own, round: own.round ?? base.round };
}

export interface LeafInstances {
  /** Hojas y, después, flores. */
  count: number;
  leaves: number;
  flowers: number;
  /** De cada cuadro: x, y, z, largo (de a 4); punta y normal del haz (de a 3). */
  base: Float32Array;
  tip: Float32Array;
  norm: Float32Array;
  /** Fijos. */
  box: Float32Array;
  shape: Float32Array;
  cellF: Float32Array;
  cellB: Float32Array;
  tint: Float32Array;
  misc: Float32Array;
  /** La copa (o la caja de las hojas, si la especie no la da), en reposo. */
  crown: Crown;
}

/** La copa de la planta: la que trae, o un elipsoide alrededor de sus hojas. */
export function crownOf(v: PlantView): Crown {
  const { sk } = v;
  if (sk.crown) return sk.crown;
  const S = sk.leaves;
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity, L = 0;
  const n = S.count || sk.count;
  for (let i = 0; i < n; i++) {
    const k = S.count ? S.node[i] : i;
    x0 = Math.min(x0, sk.x[k]); x1 = Math.max(x1, sk.x[k]);
    y0 = Math.min(y0, sk.y[k]); y1 = Math.max(y1, sk.y[k]);
    z0 = Math.min(z0, sk.z[k]); z1 = Math.max(z1, sk.z[k]);
    if (S.count) L += S.length[i];
  }
  L = S.count ? L / S.count : 0;
  const rx = Math.max(8, (x1 - x0) / 2 + L * 0.5), ry = Math.max(8, (y1 - y0) / 2 + L * 0.5);
  // una planta en un plano no tiene fondo: se le da uno, para que la luz la redondee
  const rz = Math.max((z1 - z0) / 2 + L * 0.3, 0.6 * Math.max(rx, ry));
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, rx, ry, rz };
}

/**
 * Cuánto de su camino hacia el sol pasa una hoja dentro de la copa, en radios: 0 en la cáscara
 * del lado del sol, ~1 en el centro, ~2 del lado de atrás.
 */
export function pathToSun(c: Crown, x: number, y: number, z: number, toSun: readonly number[]): number {
  const px = (x - c.x) / c.rx, py = (y - c.y) / c.ry, pz = (z - c.z) / c.rz;
  const dx = toSun[0] / c.rx, dy = toSun[1] / c.ry, dz = toSun[2] / c.rz;
  const a = dx * dx + dy * dy + dz * dz, b = px * dx + py * dy + pz * dz, cc = px * px + py * py + pz * pz;
  if (cc >= 1) return 0;
  const t = (-b + Math.sqrt(Math.max(0, b * b - a * (cc - 1)))) / a;
  // la distancia en radios de la copa: el largo en el espacio normalizado
  return t * Math.sqrt(a);
}

export interface BuildLeafOptions {
  variants: Variants;
  cells: AtlasCell[];
  look: LeafLook3D;
  toSun: readonly number[];
  seed: number;
  /**
   * Si las flores van como una instancia más de las hojas (una corola en taza, lo de antes del
   * motor de flores). El dibujo de la librería las arma aparte (`flowers3d.ts`): false.
   */
  flowers?: boolean;
}

/** Arma los datos fijos de las hojas y las flores de una planta. */
export function buildLeafInstances(v: PlantView, o: BuildLeafOptions): LeafInstances {
  const S = v.sk.leaves, F = v.sk.flowers, M = v.leaves;
  const nl = S.count, nf = o.flowers === false ? 0 : F.count, n = nl + nf;
  const I: LeafInstances = {
    count: n, leaves: nl, flowers: nf,
    base: new Float32Array(n * 4), tip: new Float32Array(n * 3), norm: new Float32Array(n * 3),
    box: new Float32Array(n * 4), shape: new Float32Array(n * 4), cellF: new Float32Array(n * 4), cellB: new Float32Array(n * 4),
    tint: new Float32Array(n * 3), misc: new Float32Array(n * 4), crown: crownOf(v),
  };
  const r = rng(o.seed), C = I.crown, crowned = !!v.sk.crown;
  const a = [0, 0, 0], b = [0, 0, 0];
  const put = (i: number, cell: AtlasCell, own: string) => {
    I.box.set(cell.box, i * 4);
    I.cellF.set(cell.front, i * 4);
    I.cellB.set(cell.back, i * 4);
    linearRGB(own, a); linearRGB(cell.color, b);
    for (let k = 0; k < 3; k++) I.tint[i * 3 + k] = Math.min(5, Math.max(0.2, (a[k] + 1e-4) / (b[k] + 1e-4)));
  };
  const shade = (i: number, x: number, y: number, z: number, round: number) => {
    // el interior de la copa recibe menos cielo (Reeves y Blau 1985) y menos sol
    const rr = crownShell(C, x, y, z);
    const s = Math.min(1, Math.max(0, (rr - 0.1) / 0.85)), ss = s * s * (3 - 2 * s);
    // y lo de atrás de la copa, más apagado: separa las capas como la distancia
    const back = Math.min(1, Math.max(0, (C.z - z) / C.rz));
    I.misc[i * 4] = (crowned ? 0.6 + 0.4 * ss : 0.78 + 0.22 * ss) * (1 - 0.3 * back);
    I.misc[i * 4 + 1] = 0.5 + 0.5 * Math.exp(-0.9 * pathToSun(C, x, y, z, o.toSun));
    I.misc[i * 4 + 2] = round;
    // opacidad propia: la de una hoja suelta que se desvanece
    I.misc[i * 4 + 3] = 1;
  };
  const L3 = o.look;
  for (let i = 0; i < nl; i++) {
    const cell = o.cells[o.variants.of[i]];
    put(i, cell, M.colors[i] ?? cell.color);
    const g = M.geoms[i];
    const line = !!g?.line;
    // una aguja lleva doblez −1: el sombreador la gira sobre su eje hacia quien mira
    I.shape[i * 4] = line ? -1 : L3.fold * (0.6 + 0.8 * r());
    // la curva: la del genoma; si la especie pidió un arco a la hoja (`curl` del esqueleto) y la
    // orientó en 3D, el arco cae hacia el envés (en 2D el signo era el del lado de la página)
    const arch = S.curl[i], posed = !Number.isNaN(S.tip[i * 3]);
    I.shape[i * 4 + 1] = line ? 0 : posed && Number.isFinite(arch) ? -Math.abs(arch) * 0.9 + L3.curl * 0.5 * (0.5 + r()) : L3.curl * (0.5 + r());
    I.shape[i * 4 + 2] = M.flip[i] < 0 ? -1 : 1;
    I.shape[i * 4 + 3] = L3.translucency;
    const k = S.node[i];
    shade(i, v.sk.x[k], v.sk.y[k], v.sk.z[k], line ? 0.85 : L3.round);
  }
  const nc = o.cells.length - (o.variants.rep.length);
  for (let j = 0; j < nf; j++) {
    const i = nl + j, cell = o.cells[o.variants.rep.length + (F.tone[j] % Math.max(1, nc))];
    if (!cell) continue;
    put(i, cell, cell.color);
    // la corola, una taza y no un disco (b3-guias): los pétalos se levantan hacia el haz, a lo
    // largo y a lo ancho, y la luz la modela como una cabeza en volumen
    I.shape[i * 4] = 0.3;
    I.shape[i * 4 + 1] = 0.75;
    I.shape[i * 4 + 2] = 1;
    I.shape[i * 4 + 3] = 0.35;
    const k = F.node[j];
    shade(i, v.sk.x[k], v.sk.y[k], v.sk.z[k], 0);
    // los pétalos claros de mocha se quemaban a blanco con el sol de las hojas (b3-guias)
    I.misc[i * 4 + 1] *= 0.6;
  }
  return I;
}

/** Lo de este cuadro: dónde se une cada hoja, cuánto creció y hacia dónde mira. */
export function updateLeafInstances(I: LeafInstances, v: PlantView, time: number) {
  const S = v.sk.leaves, M = v.leaves, B = v.bend, g = v.opening;
  for (let i = 0; i < I.leaves; i++) {
    const k = S.node[i], i4 = i * 4, i3 = i * 3;
    let s = Math.min(1, Math.max(0, (g - S.birth[i]) / 0.12));
    const regrown = (time - M.bornAt[i]) / 2.5;
    if (regrown < 1) s *= Math.max(0, regrown);
    if (!M.attached[i]) s = 0;
    I.base[i4] = B.x[k]; I.base[i4 + 1] = B.y[k]; I.base[i4 + 2] = B.z[k]; I.base[i4 + 3] = S.length[i] * s * M.shown[i];
    I.tip[i3] = M.tip[i3]; I.tip[i3 + 1] = M.tip[i3 + 1]; I.tip[i3 + 2] = M.tip[i3 + 2];
    I.norm[i3] = M.normal[i3]; I.norm[i3 + 1] = M.normal[i3 + 1]; I.norm[i3 + 2] = M.normal[i3 + 2];
  }
  const F = v.sk.flowers;
  for (let j = 0; j < I.flowers; j++) {
    const i = I.leaves + j, k = F.node[j], p = v.sk.parent[k], i4 = i * 4, i3 = i * 3;
    const s = Math.min(1, Math.max(0, (g - F.birth[j]) / 0.15));
    I.base[i4] = B.x[k]; I.base[i4 + 1] = B.y[k]; I.base[i4 + 2] = B.z[k] + 0.5; I.base[i4 + 3] = F.size[j] * s;
    // la flor mira hacia donde apunta su vara, llevada hacia quien mira y algo hacia arriba
    // (b3-guias): una vara que se abre de costado la muestra de perfil, una elipse
    let tx = p >= 0 ? B.x[k] - B.x[p] : 0, ty = p >= 0 ? B.y[k] - B.y[p] : -1, tz = p >= 0 ? B.z[k] - B.z[p] : 0;
    const d = Math.hypot(tx, ty, tz) || 1;
    tx /= d; ty /= d; tz /= d;
    let nx = 0.45 * tx, ny = 0.45 * ty - 0.1, nz = 0.45 * tz + 0.95;
    // la punta: lo que queda de "arriba" sobre la cara de la flor
    const nl = Math.hypot(nx, ny, nz);
    nx /= nl; ny /= nl; nz /= nl;
    const du = -ny;
    tx = -nx * du; ty = -1 - ny * du; tz = -nz * du;
    const tl = Math.hypot(tx, ty, tz) || 1;
    I.tip[i3] = tx / tl; I.tip[i3 + 1] = ty / tl; I.tip[i3 + 2] = tz / tl;
    I.norm[i3] = nx; I.norm[i3 + 1] = ny; I.norm[i3 + 2] = nz;
  }
}
