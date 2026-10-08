/* Construye una hoja: de un genoma, una geometría única.
 *
 * La hoja se arma en coordenadas propias: u a lo largo del nervio central (0 la base de
 * la lámina, 1 el ápice) y v de costado, en unidades del largo. El orden es el de la
 * botánica:
 *
 *   1. la silueta de cada mitad, con su propio azar: ninguna hoja es simétrica;
 *   2. el margen: dientes, ondas o lóbulos;
 *   3. los cortes: las ranuras de la Monstera, las rasgaduras del banano;
 *   4. el daño: mordidas de insecto en el borde, agujeros, puntas secas, manchas;
 *   5. las nervaduras;
 *   6. la curvatura del nervio y el pecíolo.
 *
 * Lo que depende del tamaño en pantalla: una hoja de 10 px no lleva dientes que no se
 * verían, ni manchas, ni nervaduras laterales; una de 100 px lleva todo.
 */

import { type Rng, gauss, range } from "../core/rng";
import type { LeafSpec } from "./spec";
import { type FleshGeom, buildFlesh, mapFlesh } from "./fleshy";

type Pt = [number, number];

/** Qué color usa cada parche o trazo de detalle; el dibujo lo resuelve contra la hoja. */
export type Role = "dry" | "dryEdge" | "halo" | "spot" | "cream" | "pattern" | "patternLight"
  // t2: el dibujo de la especie, debajo del daño: zonas, banda del borde, rayas y el halo de las venas
  | "zone" | "edge" | "accent" | "accent2" | "veinHalo";

export interface Patch {
  role: Role;
  poly: Float32Array;
}

export interface Stroke {
  role: Role;
  line: Float32Array;
  /** Ancho en unidades de la hoja. */
  width: number;
  closed: boolean;
}

export interface LeafGeom {
  spec: LeafSpec;
  /** Aguja: se dibuja como una línea. */
  line: boolean;
  /** Contorno cerrado, en pares x, y: base, lado derecho, ápice, lado izquierdo. Área negativa. */
  outline: Float32Array;
  /** Agujeros, con el giro contrario: con la regla nonzero quedan vacíos. */
  holes: Float32Array[];
  /** Índice del punto del ápice en el contorno: separa la mitad derecha de la izquierda. */
  apex: number;
  midrib: Float32Array;
  /** Primarias además del nervio central (palmeadas en una hoja de perfil, acródromas): 1.er orden. */
  veins1: Float32Array[];
  /** Secundarias (y la vena marginal y los arcos): 2.º orden. */
  veins: Float32Array[];
  /** Reticulado: 3.º y 4.º orden, solo en las hojas detalladas que lo piden. */
  veins3: Float32Array[];
  /** El pecíolo va de (0, 0) a (pet, 0). */
  pet: number;
  /** Puntos que se revisan contra los divs: punta, medio y lo más ancho de cada lado. */
  probes: Float32Array;
  /** Distancia máxima de la hoja a su punto de unión, en unidades del largo. */
  reach: number;
  /** Si lleva todo el detalle (parches, trazos, nervaduras laterales). */
  detailed: boolean;
  patches: Patch[];
  strokes: Stroke[];
  /** Lo que el dibujo guarda para no reconstruir caminos en cada cuadro. */
  cache?: unknown;
  /** t5: la hoja carnosa (`fleshy.ts`): sus caras, su canto y su dibujo. */
  flesh?: FleshGeom;
}

export interface LeafInstance {
  /** Largo en px en pantalla: decide cuánto detalle vale la pena. */
  size: number;
  /** 0 recién brotada, 1 vieja. */
  age: number;
  /** 0 juvenil, 1 adulta: en la Monstera decide los cortes y agujeros. */
  maturity: number;
  /** Multiplica el ancho. */
  width: number;
  /** Curvatura pedida del nervio, con signo; sin ella, una al azar según el genoma. */
  curl?: number;
}

/** Desde qué largo en pantalla una hoja se dibuja con todo su detalle. */
export const DETAIL_PX = 22;
/**
 * t5: lo mismo para una hoja carnosa. Una suculenta tiene hojas chicas, y su grosor (dos
 * caras y un canto) es lo que la hace suculenta; además una roseta se pinta de atrás hacia
 * adelante, y eso solo se respeta si todas sus hojas van de a una.
 */
export const FLESH_PX = 5;

/**
 * Una hoja más angosta que esto no lleva detalle aunque sea larga: en un folíolo de palmera
 * de 4 px de ancho el detalle no se ve, y dibujarlos de a uno costaba ~1,7 ms por palmera.
 * Salvo que lo propio de la especie viva en el detalle: un dibujo (las bandas de la
 * Sansevieria) o un nervio de contraste de más de un píxel (la franja crema de la cinta).
 */
export const NARROW_PX = 6;

/** Si una hoja de este genoma y este largo se dibuja con todo su detalle. */
export function isDetailed(spec: LeafSpec, size: number): boolean {
  if (spec.form === "needle") return false;
  if (spec.fleshy) return size >= FLESH_PX;
  if (size < DETAIL_PX) return false;
  if (spec.aspect * size >= NARROW_PX || spec.pattern) return true;
  return !!(spec.color?.vein ?? spec.color?.midrib) && spec.veins.width * size > 1;
}

export function buildLeaf(spec: LeafSpec, r: Rng, inst: LeafInstance): LeafGeom {
  const detailed = isDetailed(spec, inst.size);
  const g: LeafGeom = {
    spec, line: false, outline: new Float32Array(0), holes: [], apex: 0, midrib: new Float32Array(0), veins1: [], veins: [], veins3: [],
    pet: spec.petiole * range(r, 0.8, 1.2), probes: new Float32Array(0), reach: 1.2, detailed, patches: [], strokes: [],
  };
  if (spec.form === "needle") {
    g.line = true;
    const L = range(r, 0.85, 1.1);
    const k = gauss(r, spec.curl) * 0.5;
    g.outline = Float32Array.from([0, 0, L * 0.5, k * 0.25, L, k * 0.5]);
    g.probes = Float32Array.from([L, k * 0.5, L * 0.5, k * 0.25]);
    return g;
  }

  // 1. cuántos puntos por lado: lo justo para que se vea lo que hay que ver
  const m = spec.margin;
  let n = Math.round(Math.min(110, Math.max(8, inst.size * 0.9)));
  if (spec.form === "palmate") n = Math.max(n, inst.size < 16 ? 20 : 34);
  if (m?.type === "lobed") n = Math.max(n, Math.ceil(m.count * (inst.size < 20 ? 4 : 7)));
  const teeth = m && m.type !== "lobed" && m.type !== "wavy" && inst.size >= 16;
  if (teeth) n = Math.max(n, Math.min(150, Math.ceil(m!.count * 4)));

  // 2. las dos mitades, cada una con su azar
  const asym = gauss(r, spec.asymmetry);
  const wR = inst.width * (1 + asym), wL = inst.width * (1 - asym);
  let right: Pt[], left: Pt[];
  let lobeTips: Pt[] = [];
  if (spec.form === "palmate") {
    const a = palmateSide(spec, r, n, wR), b = palmateSide(spec, r, n, wL);
    // los dos lados comparten el lóbulo central: se promedia su punta
    const s = 1 / Math.max(a.apexX, b.apexX);
    right = a.pts.map(([x, y]) => [x * s, y * s]);
    left = b.pts.map(([x, y]) => [x * s, -y * s]);
    lobeTips = [...a.tips.map(([x, y]) => [x * s, y * s] as Pt), ...b.tips.slice(1).map(([x, y]) => [x * s, -y * s] as Pt)];
  } else if (spec.form === "fan") {
    right = fanSide(spec, r, n, wR);
    left = fanSide(spec, r, n, wL).map(([x, y]) => [x, -y]);
  } else {
    right = profileSide(spec, r, n, wR);
    left = profileSide(spec, r, n, wL).map(([x, y]) => [x, -y]);
  }
  const rightClean = right.slice(), leftClean = left.slice();

  // 3. el margen
  if (m) {
    if (m.type === "lobed") { lobe(right, m, r, 1); lobe(left, m, r, -1); }
    else if (m.type === "wavy" || teeth) { teethe(right, m, r, 1); teethe(left, m, r, -1); }
  }

  // 4. cortes: Monstera y banano
  const veinU = pinnateU(spec, r);
  const slitsAt: { side: number; u: number; phi: number; depth: number }[] = [];
  if (spec.slits && inst.maturity > 0.42) {
    const k = (inst.maturity - 0.42) / 0.58;
    for (const sgn of [1, -1]) {
      // las ranuras van entre las nervaduras; las adultas tienen más y más hondas
      for (let i = 0; i < veinU.length - 1; i++) {
        // no todas las nervaduras tienen ranura, y la punta de la hoja queda entera
        if (r() > 0.25 + 0.55 * k) continue;
        const u = (veinU[i] + veinU[i + 1]) / 2 + gauss(r, 0.02);
        if (u > 0.74) continue;
        const depth = Math.min(0.95, (spec.slits.depth[0] + (spec.slits.depth[1] - spec.slits.depth[0]) * k) * range(r, 0.8, 1.12));
        slitsAt.push({ side: sgn, u, phi: veinAngle(spec, u), depth });
      }
    }
    for (const s of slitsAt) {
      const hw = spec.slits.width * range(r, 0.7, 1.3) / 2;
      const res = cut(s.side > 0 ? right : left, s.side > 0 ? rightClean : leftClean, s.side, s.u, s.phi, s.depth, hw * range(r, 1.8, 2.6), hw, 0.002, r);
      if (res) { if (s.side > 0) right = res; else left = res; }
    }
  }
  if (spec.tears) {
    const [a, b] = spec.tears.count;
    const count = Math.round((a + (b - a) * r()) * Math.min(1.5, spec.defects) * (0.4 + 0.8 * inst.age));
    for (let k = 0; k < count; k++) {
      const sgn = r() < 0.5 ? 1 : -1;
      const u = range(r, 0.08, 0.9);
      const depth = range(r, spec.tears.depth[0], spec.tears.depth[1]);
      // algunas rasgaduras se abren: las tiras se separan
      const open = r() < 0.35;
      const hw = open ? range(r, 0.015, 0.04) : range(r, 0.004, 0.009);
      const res = cut(sgn > 0 ? right : left, sgn > 0 ? rightClean : leftClean, sgn, u, veinAngle(spec, u) + gauss(r, 0.04), depth, hw, open ? 0.004 : hw * 0.6, 0.003, r);
      if (res) { if (sgn > 0) right = res; else left = res; }
    }
  }

  // contorno: base → derecha → ápice → izquierda → base
  const pts: Pt[] = [...right, ...left.slice(1, -1).reverse()];
  let apex = right.length - 1;

  // 5. mordidas en el borde: más en las hojas viejas
  // t5: una hoja carnosa no se muerde ni se agujerea así: es un cuerpo, no una lámina
  const bites = spec.fleshy ? 0 : poisson(r, spec.defects * Math.pow(inst.age, 1.5) * 1.3);
  let outline = pts;
  for (let k = 0; k < bites; k++) {
    const res = bite(outline, apex, spec, r);
    if (res) { outline = res.pts; apex = res.apex; }
  }

  // agujeros: fenestraciones de la Monstera y agujeros de insecto
  const holes: Pt[][] = [];
  if (spec.fenestrae && inst.maturity > 0.25) {
    const want = Math.round(spec.fenestrae.count * ((inst.maturity - 0.25) / 0.75) * range(r, 0.6, 1.3));
    for (let k = 0, tries = 0; k < want && tries < want * 12; tries++) {
      const sgn = r() < 0.5 ? 1 : -1;
      const i = Math.floor(r() * Math.max(1, veinU.length - 1));
      const u = (veinU[i] + (veinU[i + 1] ?? 0.9)) / 2 + gauss(r, 0.01);
      const phi = veinAngle(spec, u);
      const dx = Math.cos(phi), dy = sgn * Math.sin(phi);
      const hit = ray(sgn > 0 ? rightClean : leftClean, u, 0, dx, dy);
      if (!hit) continue;
      const slit = slitsAt.find((s) => s.side === sgn && Math.abs(s.u - u) < 0.03);
      const reach = slit ? 1 - slit.depth - 0.07 : 0.55;
      if (reach < 0.13) continue;
      const t = hit.t * range(r, 0.1, reach);
      const len = spec.fenestrae.size * range(r, 0.6, 1.3);
      const hole = ellipse(r, u + dx * t, dy * t, phi * sgn, len / 2, (len / 2) * range(r, 0.3, 0.55), 12, 0.12);
      if (fits(hole, outline, holes, 0.012)) { holes.push(hole); k++; }
    }
  }
  if (detailed && !spec.fleshy) {
    const insects = poisson(r, spec.defects * inst.age * 1.1);
    for (let k = 0, tries = 0; k < insects && tries < 20; tries++) {
      const u = range(r, 0.15, 0.85), v = range(r, -0.3, 0.3) * spec.aspect;
      const rad = range(r, 0.012, 0.035);
      const hole = ellipse(r, u, v, r() * Math.PI, rad, rad * range(r, 0.6, 1), 9, 0.3);
      if (fits(hole, outline, holes, 0.01)) { holes.push(hole); k++; g.strokes.push({ role: "dryEdge", line: flat(hole), width: 0.012, closed: true }); }
    }
  }

  // 6. nervaduras
  const veins: Pt[][] = [], veins1: Pt[][] = [], veins3: Pt[][] = [];
  // las venas mayores de cada lado, en orden, para tender el reticulado entre vecinas
  const sec: { sgn: number; key: number; pts: Pt[] }[] = [];
  let midrib: Pt[] = [];
  const V = spec.veins;
  if (V.pattern === "palmate" && lobeTips.length) {
    for (const tip of lobeTips) {
      veins.push([[0, 0], [tip[0] * 0.45, tip[1] * 0.42], [tip[0] * 0.88, tip[1] * 0.88]]);
      if (detailed) for (const f of [0.35, 0.6]) {
        const bx = tip[0] * f, by = tip[1] * f;
        for (const s of [1, -1]) {
          const a = Math.atan2(tip[1], tip[0]) + s * 0.7;
          const l = Math.hypot(tip[0], tip[1]) * 0.22;
          veins.push([[bx, by], [bx + Math.cos(a) * l, by + Math.sin(a) * l]]);
        }
      }
    }
  } else if (V.pattern === "palmate") {
    // palmeada en una hoja de perfil (begonia, la base del anthurium): primarias que
    // salen juntas de la base en abanico y se curvan hacia el ápice
    const u0 = spec.peltate ?? 0.02, half = Math.max(1, Math.floor((V.count - 1) / 2)), sp = V.spread ?? 1.6;
    midrib = [[u0, 0], [0.5, gauss(r, 0.004)], [0.97, 0]];
    for (const sgn of [1, -1]) {
      sec.push({ sgn, key: 0, pts: midrib });
      for (let k = 1; k <= half; k++) {
        const a = (sp * k) / half + gauss(r, 0.05);
        const dx = Math.cos(a), dy = sgn * Math.sin(a);
        const hit = ray(sgn > 0 ? rightClean : leftClean, u0, 0, dx, dy);
        if (!hit) continue;
        const t = hit.t * 0.86;
        const pts: Pt[] = [[u0, 0], [u0 + dx * t * 0.5, dy * t * 0.5], [u0 + dx * t + t * 0.12, dy * t * 0.9]];
        veins1.push(pts);
        sec.push({ sgn, key: k, pts });
        // secundarias hacia el lado de afuera de cada primaria
        if (detailed) for (const f of [0.4, 0.68]) {
          const [bx, by] = along(pts, f), aa = a + 0.6;
          const l = t * 0.3;
          veins.push([[bx, by], [bx + Math.cos(aa) * l, by + sgn * Math.sin(aa) * l]]);
        }
      }
      // laterales del nervio central, en la mitad de arriba, curvadas hacia el ápice
      for (let k = 0; k < (V.laterals ?? 0); k++) {
        const u = 0.32 + (0.5 * (k + 0.5)) / V.laterals! + gauss(r, 0.01);
        const phi = 0.95 * (1 - 0.3 * u) + gauss(r, 0.04);
        const dx = Math.cos(phi), dy = sgn * Math.sin(phi);
        const hit = ray(sgn > 0 ? rightClean : leftClean, u, 0, dx, dy);
        if (!hit) continue;
        const t = hit.t * 0.84;
        const pts: Pt[] = [[u, 0], [u + dx * t * 0.55, dy * t * 0.55], [u + dx * t + t * 0.12, dy * t * 0.95]];
        veins.push(pts);
        sec.push({ sgn, key: 2 + u, pts });
      }
    }
  } else if (V.pattern === "acrodromous") {
    // acródromas (peperomia): nacen juntas del punto del pecíolo y corren hacia el
    // ápice a una fracción fija del medio ancho, las de afuera bajando antes hacia la base
    const u0 = spec.peltate ?? 0.02, half = Math.max(1, Math.floor(V.count / 2));
    midrib = [[u0, 0], [0.5, gauss(r, 0.004)], [0.97, 0]];
    // en una peltada, una vena baja del punto del pecíolo a la base: sin ella, la cuña
    // de abajo queda lisa (la sandía tiene su banda también ahí)
    if (u0 > 0.1) veins1.push([[u0, 0], [u0 * 0.5, gauss(r, 0.004)], [0.03, 0]]);
    for (const sgn of [1, -1]) {
      sec.push({ sgn, key: 0, pts: midrib });
      const side = sgn > 0 ? rightClean : leftClean;
      for (let k = 1; k <= half; k++) {
        const f = (k / (half + 0.6)) * range(r, 0.95, 1.05);
        const back = Math.pow(f, 1.4) * Math.max(0, u0 - 0.03);
        const cp: Pt[] = [[u0, 0]];
        for (const u of [u0 - back, u0 + 0.06, 0.5, 0.7, 0.86]) {
          const w = ray(side, u, 0, 0, sgn);
          if (w) cp.push([u, w.t * f]);
        }
        cp.push([0.97, 0]);
        // `catmull` trabaja con el lado positivo; se refleja después
        const pts = resample(catmull(cp, 6), 16).map(([x, y]) => [x, sgn * y] as Pt);
        veins1.push(pts);
        sec.push({ sgn, key: k, pts });
      }
    }
  } else if (V.pattern === "fan") {
    const a = (spec.fan?.spread ?? 2) / 2;
    for (let k = 0; k < V.count; k++) {
      const t = -a + (2 * a * (k + 0.5)) / V.count;
      veins.push([[0, 0], [Math.cos(t) * 0.94, Math.sin(t) * 0.94]]);
    }
  } else if (V.pattern === "radial") {
    for (let k = 0; k < V.count; k++) {
      const t = (k / V.count) * Math.PI * 2 + gauss(r, 0.05);
      const dx = Math.cos(t), dy = Math.sin(t);
      const hit = ray(dy >= 0 ? rightClean : leftClean, 0.42, 0, dx, dy);
      if (hit) veins.push([[0.42, 0], [0.42 + dx * hit.t * 0.82, dy * hit.t * 0.82]]);
    }
  } else if (V.pattern !== "none") {
    midrib = [[0, 0], [0.5, gauss(r, 0.004)], [0.97, 0]];
    if (detailed || V.pattern === "parallel") {
      const us = V.pattern === "parallel" ? Array.from({ length: V.count }, (_, k) => 0.03 + (0.94 * (k + 0.5)) / V.count) : veinU;
      for (const sgn of [1, -1]) for (const u0 of us) {
        const u = u0 + gauss(r, 0.006);
        const phi = veinAngle(spec, u) + gauss(r, 0.04);
        const dx = Math.cos(phi), dy = sgn * Math.sin(phi);
        const hit = ray(sgn > 0 ? rightClean : leftClean, u, 0, dx, dy);
        if (!hit) continue;
        const t = hit.t * (V.pattern === "parallel" ? 0.97 : 0.86);
        // se curvan hacia el ápice al acercarse al borde
        const bend = V.pattern === "parallel" ? 0 : 0.35;
        const ex = u + dx * t + bend * t * 0.35, ey = dy * t * (1 - bend * 0.15);
        const pts: Pt[] = [[u, 0], [u + dx * t * 0.55, dy * t * 0.55], [ex, ey]];
        veins.push(pts);
        if (V.pattern === "pinnate") sec.push({ sgn, key: u, pts });
      }
    }
  }
  sec.sort((a, b) => a.sgn - b.sgn || a.key - b.key);
  if (detailed) {
    // arcos: cada secundaria se une con la siguiente antes del margen
    if (V.loops) for (let i = 0; i + 1 < sec.length; i++) {
      const A = sec[i], B = sec[i + 1];
      if (A.sgn !== B.sgn || A.key === 0) continue;
      const a = A.pts[A.pts.length - 1], b = along(B.pts, 0.72);
      const m: Pt = [(a[0] + b[0]) / 2 + 0.02, (a[1] + b[1]) / 2 + A.sgn * 0.015];
      veins.push([a, m, b]);
    }
    // la vena marginal: corre por dentro del borde, a una fracción del medio ancho
    if (V.marginal) for (const [sgn, side] of [[1, rightClean], [-1, leftClean]] as const) {
      const pts: Pt[] = [];
      for (const [u, v] of side) if (Math.abs(v) > 0.015) pts.push([u, v * (1 - V.marginal)]);
      if (pts.length > 2) veins.push(pts);
      void sgn;
    }
    // el reticulado: venas de 3.er orden que cruzan de una mayor a la vecina, con un
    // quiebre; con 4.º, cada celda se parte una vez más. Solo donde se alcanza a ver; si
    // va en color (Fittonia) se ve desde antes, y es lo que hace a la especie: una
    // fitonia en maceta tiene hojas de 25 a 35 px
    const colorNet = !!spec.color?.vein && (V.colored ?? 3) >= 3;
    const net3 = colorNet ? 24 : 36, net4 = colorNet ? 60 : 90;
    if (V.reticulate && inst.size >= net3) for (let i = 0; i + 1 < sec.length; i++) {
      const A = sec[i], B = sec[i + 1];
      if (A.sgn !== B.sgn) continue;
      const gap = dist(along(A.pts, 0.5), along(B.pts, 0.5));
      const m = Math.max(1, Math.min(6, Math.round(polyLen(A.pts) / Math.max(0.03, gap * 1.1))));
      let prev: Pt[] | null = null;
      for (let j = 1; j <= m; j++) {
        const f = (j - 0.5 + gauss(r, 0.12)) / m;
        const a = along(A.pts, Math.min(0.95, f)), b = along(B.pts, Math.min(0.92, f * 0.9 + 0.05));
        const k: Pt = [(a[0] + b[0]) / 2 + gauss(r, gap * 0.12), (a[1] + b[1]) / 2 + gauss(r, gap * 0.12)];
        const pc: Pt[] = [a, k, b];
        veins3.push(pc);
        if (prev && V.reticulate >= 2 && inst.size >= net4) {
          const c = along(prev, range(r, 0.35, 0.65)), d = along(pc, range(r, 0.35, 0.65));
          veins3.push([c, [(c[0] + d[0]) / 2 + gauss(r, gap * 0.08), (c[1] + d[1]) / 2 + gauss(r, gap * 0.08)], d]);
        }
        prev = pc;
      }
    }
  }

  // detalle de la superficie: dibujo, jaspeado, puntas secas, quemaduras, manchas
  if (detailed) surface(g, spec, r, inst, outline, veinU, rightClean, leftClean, sec, [midrib, ...veins1, ...veins].filter((v) => v.length > 1));

  // t5: la hoja carnosa; en ella `maturity` es cuánto se ve de su cara de arriba
  if (spec.fleshy && detailed) g.flesh = buildFlesh(spec.fleshy, r, inst.size, inst.age, inst.maturity, right, left, rightClean, leftClean);

  // peltada: el pecíolo se une dentro de la lámina
  const shiftU = spec.peltate ? -spec.peltate : 0;
  // 7. curvatura del nervio central y pecíolo
  const kappa = inst.curl !== undefined && Number.isFinite(inst.curl) ? inst.curl + gauss(r, spec.curl * 0.15) : gauss(r, spec.curl) / 2;
  const T = (p: Pt): Pt => bendPt(p[0] + shiftU, p[1], kappa, g.pet);
  // el contorno se arma siempre igual (base, lado derecho, ápice, lado izquierdo), así
  // que su sentido de giro es siempre el mismo: área negativa. Los agujeros, al revés.
  let o = outline.map(T);
  // una hoja chica se dibuja en lote y miles por cuadro: se simplifica su contorno con
  // una tolerancia de un cuarto de píxel, cada mitad por separado para conservar el ápice
  if (!detailed) {
    const eps = 0.25 / Math.max(4, inst.size);
    const right = simplify(o.slice(0, apex + 1), eps), left = simplify([...o.slice(apex), o[0]], eps);
    o = [...right, ...left.slice(1, -1)];
    apex = right.length - 1;
  }
  const hs = holes.map((h) => h.map(T)).map((h) => (area(h) < 0 ? h.reverse() : h));
  g.outline = flat(o);
  g.holes = hs.map(flat);
  g.apex = apex;
  g.midrib = flat(midrib.map(T));
  g.veins = veins.map((v) => flat(v.map(T)));
  g.veins1 = veins1.map((v) => flat(v.map(T)));
  g.veins3 = veins3.map((v) => flat(v.map(T)));
  for (const p of g.patches) p.poly = mapFlat(p.poly, T);
  for (const s of g.strokes) s.line = mapFlat(s.line, T);
  if (g.flesh) mapFlesh(g.flesh, T);

  // sondas de colisión: punta, medio y lo más ancho de cada lado
  let iR = 0, iL = 0;
  for (let i = 0; i < o.length; i++) { if (o[i][1] > o[iR][1]) iR = i; if (o[i][1] < o[iL][1]) iL = i; }
  const mid = T([0.5, 0]);
  const probes = [o[apex][0], o[apex][1], mid[0], mid[1], o[iR][0], o[iR][1], o[iL][0], o[iL][1]];
  // una hoja grande puede meter medio borde en un div sin que la punta lo toque: se
  // revisan además puntos repartidos por todo el contorno
  if (detailed) for (let k = 1; k < 14; k++) { const p = o[Math.floor((k / 14) * o.length)]; probes.push(p[0], p[1]); }
  g.probes = Float32Array.from(probes);
  let reach = 0;
  for (const p of o) reach = Math.max(reach, Math.hypot(p[0], p[1]));
  g.reach = reach + 0.02;
  return g;
}

/* ─── siluetas ──────────────────────────────────────────────────────────────── */

function profileSide(spec: LeafSpec, r: Rng, n: number, w: number): Pt[] {
  const P = spec.profile!;
  const cp: Pt[] = P.map(([u, v], i) => {
    const end = i === 0 || i === P.length - 1;
    return end ? [u, v] : [u + gauss(r, spec.jitter * 0.25), v * (1 + gauss(r, spec.jitter))];
  });
  const hw = (spec.aspect / 2) * w;
  return resample(catmull(cp, 14), n).map(([u, v]) => [u, v * hw]);
}

/** Lóbulos palmeados: en polares alrededor de un centro, con la base en θ = π. */
function palmateSide(spec: LeafSpec, r: Rng, n: number, w: number) {
  const { count, spread, depth, sharp } = spec.lobes!;
  const half = Math.max(1, (count - 1) / 2);
  const step = spread / 2 / half;
  const angs: number[] = [], lens: number[] = [];
  for (let k = 0; k <= half; k++) {
    angs.push(step * k + (k ? gauss(r, 0.06) : 0));
    lens.push((k === 0 ? 1 : (1 - 0.14 * k - 0.07 * k * k)) * (1 + (k ? gauss(r, spec.jitter * 1.5) : 0)));
  }
  const rs = 1 - depth;
  const rad = (t: number) => {
    let best = 0;
    for (let k = 0; k < angs.length; k++) {
      const x = Math.abs(t - angs[k]) / step;
      const f = rs + (1 - rs) * Math.pow(Math.max(0, 1 - 2 * x), sharp);
      best = Math.max(best, lens[k] * Math.max(f, x < 0.5 ? rs : 0));
    }
    // hacia la base, la lámina se cierra sobre el pecíolo
    const last = angs[angs.length - 1] + step * 0.5;
    if (t > last) best *= 0.04 + 0.96 * Math.pow(Math.max(0, (Math.PI - t) / (Math.PI - last)), 1.4);
    return best;
  };
  const cx = rad(Math.PI);
  const raw: Pt[] = [];
  const m = n * 4;
  for (let i = 0; i <= m; i++) {
    const t = Math.PI * (1 - i / m);
    const q = rad(t);
    raw.push([cx + Math.cos(t) * q, Math.sin(t) * q * w]);
  }
  const tips = angs.map((a, k) => [cx + Math.cos(a) * lens[k], Math.sin(a) * lens[k] * w] as Pt);
  // el ancho de la hoja palmeada ya está en sus lóbulos: `aspect` no se usa
  return { pts: resample(raw, n), tips, apexX: cx + lens[0] };
}

/** Abanico (ginkgo): un borde recto desde la base y el arco de afuera, escotado al medio. */
function fanSide(spec: LeafSpec, r: Rng, n: number, w: number): Pt[] {
  const a = (spec.fan!.spread / 2) * w * (1 + gauss(r, spec.jitter * 0.5));
  const notch = spec.fan!.notch * range(r, 0.5, 1.3);
  const out: Pt[] = [];
  for (let i = 0; i <= 6; i++) out.push([(Math.cos(a) * i) / 6, (Math.sin(a) * i) / 6]);
  const m = n * 2;
  const wob = range(r, 0, 6);
  for (let i = 1; i <= m; i++) {
    const t = a * (1 - i / m);
    const q = 1 - notch * Math.exp(-((t / 0.12) ** 2)) + 0.02 * Math.sin(t * 14 + wob);
    out.push([Math.cos(t) * q, Math.sin(t) * q]);
  }
  return resample(out, n);
}

/* ─── margen ────────────────────────────────────────────────────────────────── */

function teethe(side: Pt[], m: NonNullable<LeafSpec["margin"]>, r: Rng, sgn: number) {
  const s = arcParams(side);
  const amp: number[] = [];
  for (let k = 0; k < m.count * 3 + 4; k++) amp.push(1 + gauss(r, 0.25));
  const nrm = normals(side, sgn);
  for (let i = 1; i < side.length - 1; i++) {
    const win = smooth(0, 0.07, s[i]) * smooth(1, 0.92, s[i]);
    const x = s[i] * m.count;
    const k = Math.floor(x), f = x - k;
    let off = 0;
    switch (m.type) {
      case "serrate": off = f < 0.8 ? f / 0.8 : (1 - f) / 0.2; break;
      case "double": {
        const f2 = (x * 3) % 1;
        off = 0.7 * (f < 0.8 ? f / 0.8 : (1 - f) / 0.2) + 0.35 * (f2 < 0.8 ? f2 / 0.8 : (1 - f2) / 0.2);
        break;
      }
      case "dentate": off = 1 - Math.abs(2 * f - 1); break;
      case "crenate": off = Math.pow(Math.sin(Math.PI * f), 0.6); break;
      case "wavy": off = Math.sin(2 * Math.PI * x + amp[0]); break;
    }
    off *= m.depth * amp[k % amp.length] * win;
    side[i] = [side[i][0] + nrm[i][0] * off, side[i][1] + nrm[i][1] * off];
  }
}

/** Lóbulos pinnados (roble, pinna de helecho): senos que se hunden hacia el nervio. */
function lobe(side: Pt[], m: NonNullable<LeafSpec["margin"]>, r: Rng, _sgn: number) {
  const s = arcParams(side);
  const phase = gauss(r, 0.08);
  const depth: number[] = [];
  for (let k = 0; k < m.count + 3; k++) depth.push(m.depth * range(r, 0.75, 1.15));
  for (let i = 1; i < side.length - 1; i++) {
    const win = smooth(0, 0.1, s[i]) * smooth(1, 0.88, s[i]);
    const x = s[i] * m.count + phase;
    const q = Math.pow(0.5 + 0.5 * Math.cos(2 * Math.PI * x), 3);
    const d = depth[Math.max(0, Math.round(x)) % depth.length];
    side[i] = [side[i][0], side[i][1] * (1 - d * q * win)];
  }
}

/* ─── cortes ────────────────────────────────────────────────────────────────── */

/**
 * Un corte desde el margen hacia el nervio central, siguiendo la nervadura de ángulo
 * `phi` que nace en u. `depth` es la fracción de la distancia margen-nervio que se
 * corta. Devuelve el lado nuevo, o null si el corte no cabe (choca con otro).
 */
function cut(side: Pt[], clean: Pt[], sgn: number, u: number, phi: number, depth: number, hwm: number, hwe: number, ragged: number, r: Rng): Pt[] | null {
  const dx = Math.cos(phi), dy = sgn * Math.sin(phi);
  const hit = ray(side, u, 0, dx, dy);
  if (!hit) return null;
  const tm = hit.t;
  const Mx = u + dx * tm, My = dy * tm;
  // el rayo tiene que salir por el margen original, no por otro corte
  let near = Infinity;
  for (const p of clean) near = Math.min(near, Math.hypot(p[0] - Mx, p[1] - My));
  if (near > 0.03) return null;
  // las esquinas de la boca, caminando por el margen desde M: exactas, aunque la
  // boca sea más angosta que la distancia entre dos puntos del margen
  const A = walk(side, hit.i, Mx, My, hwm, -1), B = walk(side, hit.i, Mx, My, hwm, 1);
  if (!A || !B || A.i < 1 || B.i > side.length - 2 || A.i >= B.i + 1) return null;
  const px = sgn * -dy, py = sgn * dx; // hacia la base, a lo largo del margen
  const Ex = u + dx * tm * (1 - depth), Ey = dy * tm * (1 - depth);
  const eaX = Ex + px * hwe, eaY = Ey + py * hwe, ebX = Ex - px * hwe, ebY = Ey - py * hwe;
  const len = tm * depth;
  const k = Math.max(4, Math.round(len / 0.02));
  ragged = Math.min(ragged, Math.max(hwm, hwe) * 0.35);
  // Cada borde del corte: desde la esquina de la boca se curva hasta quedar paralelo
  // al corte, y de ahí baja recto. Así la punta de cada tira queda redondeada, como en
  // una Monstera, y una rasgadura angosta queda como una línea.
  const edge = (cx: number, cy: number, sx: number, sy: number, fromMouth: boolean): Pt[] => {
    const out: Pt[] = [];
    const bend = Math.min(len * 0.3, Math.max(hwm - hwe, 0) * 2.2);
    const kx = sx + dx * (len - bend), ky = sy + dy * (len - bend);
    for (let j = 1; j < k; j++) {
      const t = fromMouth ? j / k : 1 - j / k;
      // t = 0 en la boca, 1 en el fondo
      let x: number, y: number;
      const tb = bend / len;
      if (t < tb && tb > 0) {
        const q = t / tb;
        const ax = cx, ay = cy, mx = sx + dx * len, my = sy + dy * len;
        x = (1 - q) * (1 - q) * ax + 2 * (1 - q) * q * mx + q * q * kx;
        y = (1 - q) * (1 - q) * ay + 2 * (1 - q) * q * my + q * q * ky;
      } else {
        const q = tb < 1 ? (t - tb) / (1 - tb) : 1;
        x = kx + (sx - kx) * q; y = ky + (sy - ky) * q;
      }
      const n = gauss(r, ragged);
      out.push([x + px * n, y + py * n]);
    }
    return out;
  };
  // el fondo del corte, redondeado, del lado del nervio
  const cap: Pt[] = [];
  const a0 = Math.atan2(py, px);
  const midDir = Math.atan2(-dy, -dx);
  const s = Math.cos(a0 + Math.PI / 2 - midDir) > 0 ? 1 : -1;
  for (let j = 0; j <= 5; j++) {
    const a = a0 + (s * Math.PI * j) / 5;
    cap.push([Ex + Math.cos(a) * hwe, Ey + Math.sin(a) * hwe]);
  }
  const head = side.slice(0, A.i + 1);
  const mid: Pt[] = [[A.x, A.y], ...edge(A.x, A.y, eaX, eaY, true), ...cap, ...edge(B.x, B.y, ebX, ebY, false), [B.x, B.y]];
  const out = [...head, ...mid, ...side.slice(B.i + 1)];
  // un corte que entra muy oblicuo al margen puede cruzarse consigo mismo o con otro:
  // ese no se hace
  if (crossesAt(out, head.length - 1, head.length + mid.length, false)) return null;
  return out;
}

/** ¿Algún segmento entre i0 e i1 cruza otro segmento de la polilínea (cerrada o no)? */
function crossesAt(p: Pt[], i0: number, i1: number, closed: boolean): boolean {
  const n = p.length, m = closed ? n : n - 1;
  const side = (a: Pt, b: Pt, q: Pt) => Math.sign((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]));
  for (let i = Math.max(0, i0); i < Math.min(m, i1); i++) {
    const a = p[i], b = p[(i + 1) % n];
    for (let j = 0; j < m; j++) {
      if (Math.abs(i - j) <= 1 || (closed && ((i === 0 && j === m - 1) || (j === 0 && i === m - 1)))) continue;
      const c = p[j], d = p[(j + 1) % n];
      if (side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0) return true;
    }
  }
  return false;
}

/**
 * Camina `dist` por la polilínea desde el punto (mx, my), que está en el segmento i,
 * hacia atrás (dir = -1) o hacia adelante. Devuelve el punto y el índice del último
 * vértice que queda antes de él en el recorrido.
 */
function walk(side: Pt[], i: number, mx: number, my: number, dist: number, dir: number): { x: number; y: number; i: number } | null {
  let x = mx, y = my, left = dist;
  let j = dir < 0 ? i : i + 1; // el próximo vértice en esa dirección
  while (j >= 0 && j < side.length) {
    const d = Math.hypot(side[j][0] - x, side[j][1] - y);
    if (d >= left) {
      const f = left / (d || 1);
      return { x: x + (side[j][0] - x) * f, y: y + (side[j][1] - y) * f, i: dir < 0 ? j : j - 1 };
    }
    left -= d; x = side[j][0]; y = side[j][1];
    j += dir;
  }
  return null;
}

/** Una mordida de insecto: un arco que se come el borde. */
function bite(pts: Pt[], apex: number, spec: LeafSpec, r: Rng): { pts: Pt[]; apex: number } | null {
  const n = pts.length;
  const s = arcParams([...pts, pts[0]]);
  const target = range(r, 0.06, 0.94);
  let c0 = 0;
  while (c0 < n - 1 && s[c0] < target) c0++;
  const A = area(pts) >= 0 ? 1 : -1;
  const a = pts[(c0 - 1 + n) % n], b = pts[(c0 + 1) % n];
  let tx = b[0] - a[0], ty = b[1] - a[1];
  const tl = Math.hypot(tx, ty) || 1;
  tx /= tl; ty /= tl;
  const nx = A > 0 ? ty : -ty, ny = A > 0 ? -tx : tx; // normal hacia afuera
  const rad = range(r, 0.035, 0.11) * Math.min(1, spec.aspect * 1.6 + 0.3);
  const pen = rad * range(r, 0.55, 1.3);
  const cx = pts[c0][0] + nx * (rad - pen), cy = pts[c0][1] + ny * (rad - pen);
  const inside = (p: Pt) => (p[0] - cx) ** 2 + (p[1] - cy) ** 2 < rad * rad;
  if (!inside(pts[c0])) return null;
  let i0 = c0, i1 = c0;
  while (inside(pts[(i0 - 1 + n) % n]) && (c0 - i0) < n / 3) i0--;
  while (inside(pts[(i1 + 1) % n]) && (i1 - c0) < n / 3) i1++;
  // no tocar la base ni el ápice: una mordida no se come el pecíolo
  const idx = (i: number) => ((i % n) + n) % n;
  for (let i = i0; i <= i1; i++) if (idx(i) === 0 || idx(i) === apex) return null;
  const pa = pts[idx(i0 - 1)], pb = pts[idx(i1 + 1)];
  const ang0 = Math.atan2(pa[1] - cy, pa[0] - cx), ang1 = Math.atan2(pb[1] - cy, pb[0] - cx);
  // el arco que va por dentro de la hoja: el que pasa por la dirección contraria a la normal
  let d = ang1 - ang0;
  while (d <= -Math.PI) d += 2 * Math.PI;
  while (d > Math.PI) d -= 2 * Math.PI;
  const inward = Math.atan2(-ny, -nx);
  const midA = ang0 + d / 2;
  if (Math.cos(midA - inward) < 0) d = d > 0 ? d - 2 * Math.PI : d + 2 * Math.PI;
  const k = Math.max(4, Math.round(Math.abs(d) * 6));
  const arc: Pt[] = [];
  for (let j = 1; j < k; j++) {
    const t = ang0 + (d * j) / k;
    const q = rad * (1 + gauss(r, 0.05));
    arc.push([cx + Math.cos(t) * q, cy + Math.sin(t) * q]);
  }
  // reemplazar la corrida [i0, i1] por el arco, cuidando el corte circular del arreglo
  const out: Pt[] = [];
  let newApex = apex;
  const removed = new Set<number>();
  for (let i = i0; i <= i1; i++) removed.add(idx(i));
  let at = -1;
  for (let i = 0; i < n; i++) {
    if (removed.has(i)) {
      if (i === idx(i0)) { at = out.length; for (const p of arc) out.push(p); }
      continue;
    }
    if (i === apex) newApex = out.length;
    out.push(pts[i]);
  }
  // una mordida que cruza un corte o el otro borde no se hace
  if (at >= 0 && crossesAt(out, at - 1, at + arc.length, true)) return null;
  return { pts: out, apex: newApex };
}

/* ─── superficie ────────────────────────────────────────────────────────────── */

type Major = { sgn: number; key: number; pts: Pt[] };

function surface(g: LeafGeom, spec: LeafSpec, r: Rng, inst: LeafInstance, outline: Pt[], veinU: number[], right: Pt[], left: Pt[], sec: Major[], majors: Pt[][]) {
  const age = inst.age, D = spec.defects;
  // t2: el dibujo de la especie va primero; el daño se pinta encima
  decor(g, spec, r, inst, outline, veinU, right, left, sec, majors);
  // el dibujo de la calathea: plumas oscuras a lo largo de las nervaduras
  if (spec.pattern === "calathea") {
    g.patches.push({ role: "patternLight", poly: flat([[0.02, 0.03], [0.95, 0.008], [0.95, -0.008], [0.02, -0.03]]) });
    veinU.forEach((u, k) => {
      for (const sgn of [1, -1]) {
        const phi = veinAngle(spec, u);
        const dx = Math.cos(phi), dy = sgn * Math.sin(phi);
        const hit = ray(sgn > 0 ? right : left, u, 0, dx, dy);
        if (!hit) continue;
        const L = hit.t * (k % 2 ? 0.38 : 0.66) * range(r, 0.9, 1.1);
        const c = [u + dx * (L / 2 + 0.03), dy * (L / 2 + 0.03)];
        g.patches.push({ role: "pattern", poly: flat(ellipse(r, c[0], c[1], phi * sgn, L / 2, 0.022 + 0.012 * (k % 2 ? 0 : 1), 14, 0.05)) });
      }
    });
  }
  // jaspeado: vetas de crema desde el nervio hacia el borde
  if (spec.variegation) {
    const streaks = Math.round(spec.variegation * range(r, 3, 9));
    for (let k = 0; k < streaks; k++) {
      const sgn = r() < 0.5 ? 1 : -1;
      const u = range(r, 0.05, 0.85);
      const phi = veinAngle(spec, u) + gauss(r, 0.15);
      const dx = Math.cos(phi), dy = sgn * Math.sin(phi);
      const w0 = range(r, 0.004, 0.015), w1 = range(r, 0.02, 0.09) * spec.variegation;
      const px = -dy, py = dx;
      const a: Pt[] = [], b: Pt[] = [];
      for (let j = 0; j <= 8; j++) {
        const t = (j / 8) * 0.9, w = w0 + (w1 - w0) * (j / 8);
        const n1 = gauss(r, w * 0.3), n2 = gauss(r, w * 0.3);
        a.push([u + dx * t + px * (w + n1), dy * t + py * (w + n1)]);
        b.push([u + dx * t - px * (w + n2), dy * t - py * (w + n2)]);
      }
      g.patches.push({ role: "cream", poly: flat([...a, ...b.reverse()]) });
    }
    const specks = Math.round(spec.variegation * range(r, 6, 20));
    for (let k = 0; k < specks; k++) {
      const u = range(r, 0.1, 0.9), v = range(r, -0.35, 0.35) * spec.aspect;
      g.patches.push({ role: "cream", poly: flat(ellipse(r, u, v, veinAngle(spec, u) * Math.sign(v || 1), range(r, 0.015, 0.05), range(r, 0.004, 0.01), 8, 0.2)) });
    }
  }
  // punta seca: café, con un halo amarillo antes y una línea más oscura en el borde
  if (r() < Math.min(0.85, D * age * 0.45)) {
    const ut = range(r, 0.7, 0.92);
    // el frente del daño avanza irregular: más por un lado que por el otro, con lenguas
    const tilt = gauss(r, 0.08), ph = r() * 6;
    const front = (u: number): Pt[] => {
      const pts: Pt[] = [];
      for (let j = 0; j <= 22; j++) {
        const v = -0.6 + (1.2 * j) / 22;
        pts.push([u + tilt * v * 2 + 0.035 * Math.sin(j * 0.9 + ph) + 0.02 * Math.sin(j * 2.3 + ph * 2) + gauss(r, 0.01), v]);
      }
      return pts;
    };
    const halo = front(ut - 0.045), dry = front(ut);
    g.patches.push({ role: "halo", poly: flat([...halo, [2, 0.6], [2, -0.6]]) });
    g.patches.push({ role: "dry", poly: flat([...dry, [2, 0.6], [2, -0.6]]) });
    g.strokes.push({ role: "dryEdge", line: flat(dry), width: 0.008, closed: false });
  }
  // borde quemado en un tramo
  if (r() < Math.min(0.7, D * age * 0.35)) {
    const n = outline.length;
    const start = Math.floor(r() * n), span = Math.floor(n * range(r, 0.08, 0.3));
    const seg: Pt[] = [];
    for (let j = 0; j <= span; j++) seg.push(outline[(start + j) % n]);
    const w = range(r, 0.025, 0.07);
    g.strokes.push({ role: "halo", line: flat(seg), width: w * 2 + 0.04, closed: false });
    g.strokes.push({ role: "dry", line: flat(seg), width: w * 2, closed: false });
  }
  // manchas: centro café y halo amarillo
  const spots = poisson(r, D * age * 1.6);
  for (let k = 0; k < spots; k++) {
    const u = range(r, 0.1, 0.9), v = range(r, -0.35, 0.35) * spec.aspect;
    const rad = range(r, 0.008, 0.025);
    g.patches.push({ role: "halo", poly: flat(ellipse(r, u, v, 0, rad * 2, rad * 1.8, 10, 0.15)) });
    g.patches.push({ role: "spot", poly: flat(ellipse(r, u, v, 0, rad, rad * 0.9, 8, 0.2)) });
  }
}

/**
 * El dibujo que hace bonita a cada especie, de las fotos de la referencia: la banda del
 * borde, el halo junto a las venas, las rayas finas de la Birkin, los pares de la
 * Calathea ornata, las bandas plata de la orbifolia, la llama de la maranta, las zonas
 * de la begonia y las franjas de la Tradescantia.
 */
function decor(g: LeafGeom, spec: LeafSpec, r: Rng, inst: LeafInstance, outline: Pt[], veinU: number[], right: Pt[], left: Pt[], sec: Major[], majors: Pt[][]) {
  const C = spec.color ?? {};
  const side = (sgn: number) => (sgn > 0 ? right : left);
  const halfAt = (sgn: number, u: number) => ray(side(sgn), u, 0, 0, sgn)?.t ?? 0;
  if (C.margin) g.strokes.push({ role: "edge", line: flat(outline), width: 2 * (spec.edge ?? 0.03) * range(r, 0.85, 1.15), closed: true });
  // el halo: una banda junto a cada vena, con plumas que se deshacen en la lámina
  if (C.halo && spec.veins.halo) {
    const w = spec.veins.halo;
    for (const v of majors) {
      g.strokes.push({ role: "veinHalo", line: flat(v), width: w * range(r, 0.8, 1.2), closed: false });
      const n = spec.veins.feather ? Math.round(polyLen(v) / (w * 1.4)) : 0;
      for (let k = 1; k < n; k++) {
        const f = (k + gauss(r, 0.2)) / n, a = along(v, f), b = along(v, Math.min(1, f + 0.02));
        const d = Math.atan2(b[1] - a[1], b[0] - a[0]);
        for (const s of [1, -1]) {
          const t = d + s * range(r, 0.5, 0.9), l = w * range(r, 0.6, 1.3);
          g.strokes.push({ role: "veinHalo", line: flat([a, [a[0] + Math.cos(t) * l, a[1] + Math.sin(t) * l]]), width: w * 0.3, closed: false });
        }
      }
    }
  }
  const P = spec.pattern;
  if (P === "pinstripe") {
    // Birkin: decenas de rayas finas sobre las secundarias, más densas al centro. Es una
    // quimera: alguna hoja sale toda verde y otra casi blanca
    const kind = r();
    if (kind < 0.1) return;
    const per = Math.round(range(r, 20, 36) * (kind > 0.93 ? 2 : 1));
    for (const sgn of [1, -1]) for (let k = 0; k < per; k++) {
      const u = 0.04 + 0.86 * (0.5 + (r() + r() - 1) * 0.5);
      const phi = veinAngle(spec, u) + gauss(r, 0.05);
      const dx = Math.cos(phi), dy = sgn * Math.sin(phi);
      const hit = ray(side(sgn), u, 0, dx, dy);
      if (!hit) continue;
      const t0 = hit.t * range(r, 0.04, 0.2), t1 = hit.t * range(r, 0.5, 0.94);
      const pts: Pt[] = [];
      for (let j = 0; j <= 4; j++) { const t = t0 + ((t1 - t0) * j) / 4; pts.push([u + dx * t + t * t * 0.4, dy * t]); }
      g.strokes.push({ role: "accent", line: flat(pts), width: range(r, 0.005, 0.011) * (kind > 0.93 ? 1.8 : 1), closed: false });
    }
  } else if (P === "pairs") {
    // Calathea ornata: pares de rayas finas que no tocan ni el nervio ni el borde; rosadas
    // en la hoja joven, blancas en la vieja
    const role: Role = inst.age > 0.55 ? "accent2" : "accent";
    for (const m of sec) {
      if (m.key === 0 || r() < 0.25) continue;
      const a0 = range(r, 0.12, 0.22), a1 = range(r, 0.72, 0.85), d = range(r, 0.013, 0.018);
      for (const s of [1, -1]) {
        const pts: Pt[] = [];
        for (let j = 0; j <= 6; j++) pts.push(along(m.pts, a0 + ((a1 - a0) * j) / 6));
        g.strokes.push({ role, line: flat(offset(pts, s * d)), width: range(r, 0.009, 0.013), closed: false });
      }
    }
  } else if (P === "bands") {
    // orbifolia: bandas plata anchas entre las secundarias
    for (let i = 0; i + 1 < sec.length; i++) {
      const A = sec[i], B = sec[i + 1];
      if (A.sgn !== B.sgn || A.key === 0) continue;
      const pts: Pt[] = [];
      for (let j = 0; j <= 8; j++) { const a = along(A.pts, 0.08 + 0.84 * (j / 8)), b = along(B.pts, 0.08 + 0.8 * (j / 8)); pts.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); }
      const w = dist(along(A.pts, 0.5), along(B.pts, 0.5)) * range(r, 0.28, 0.4);
      g.strokes.push({ role: "accent", line: flat(pts), width: w, closed: false });
    }
  } else if (P === "blaze") {
    // maranta: una llama clara sobre el nervio, con borde en espina de pescado, y una
    // mancha oscura por intervalo, pegada a la llama
    for (const sgn of [1, -1]) {
      const pts: Pt[] = [[0.02, 0]];
      veinU.forEach((u, k) => {
        const h = halfAt(sgn, u);
        const phi = veinAngle(spec, u), w = h * range(r, 0.22, 0.32);
        pts.push([u - 0.012, sgn * w * 0.55], [u + Math.cos(phi) * w * 1.1, sgn * Math.sin(phi) * w * 1.6]);
        const un = veinU[k + 1] ?? 0.95;
        // la mancha, entre esta secundaria y la siguiente
        if (k < veinU.length - 1) {
          const mu = (u + un) / 2 + 0.02, mh = halfAt(sgn, mu);
          g.patches.push({ role: "accent2", poly: flat(ellipse(r, mu + 0.015, sgn * mh * 0.5, sgn * 0.5, (un - u) * 0.42, mh * 0.18, 10, 0.15)) });
        }
      });
      pts.push([0.97, 0]);
      g.patches.push({ role: "accent", poly: flat(sgn > 0 ? pts : pts.reverse()) });
    }
  } else if (P === "zones") {
    // begonia rex, coleus: el centro de otro color, siguiendo el contorno, y manchas del
    // segundo color en la banda de afuera, entre las primarias
    const cx = 0.38, z = range(r, 0.55, 0.68);
    const ph = r() * 6;
    const zone = outline.map(([x, y], i): Pt => { const q = z * (1 + 0.06 * Math.sin(i * 0.7 + ph) + gauss(r, 0.015)); return [cx + (x - cx) * q, y * q]; });
    g.patches.push({ role: "zone", poly: flat(zone) });
    if (C.pattern2) for (let i = 0; i + 1 < sec.length; i++) {
      const A = sec[i], B = sec[i + 1];
      if (A.sgn !== B.sgn) continue;
      // muchas manchas chicas, salpicadas entre las dos primarias, afuera del centro
      const n = Math.round(range(r, 4, 8));
      for (let k = 0; k < n; k++) {
        const f = range(r, z + 0.04, 0.92), w = range(r, 0.2, 0.8);
        const a = along(A.pts, f), b = along(B.pts, f);
        const c: Pt = [a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w];
        const rad = Math.min(0.035, dist(a, b) * range(r, 0.06, 0.12));
        g.patches.push({ role: "accent2", poly: flat(ellipse(r, c[0], c[1], r() * 3, rad, rad * range(r, 0.55, 0.9), 9, 0.25)) });
      }
    }
  } else if (P === "stripes") {
    // Tradescantia: una franja plata ancha a cada lado del nervio, que sigue la curva
    for (const sgn of [1, -1]) {
      const f0 = range(r, 0.22, 0.3), f1 = range(r, 0.7, 0.8);
      const a: Pt[] = [], b: Pt[] = [];
      for (let j = 0; j <= 14; j++) {
        const u = 0.05 + 0.88 * (j / 14), h = halfAt(sgn, u);
        a.push([u, sgn * h * f0]); b.push([u, sgn * h * f1]);
      }
      g.patches.push({ role: "accent", poly: flat(sgn > 0 ? [...a, ...b.reverse()] : [...b, ...a.reverse()]) });
    }
  }
}

/** Una polilínea corrida d hacia su izquierda. */
function offset(p: Pt[], d: number): Pt[] {
  return p.map((q, i) => {
    const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)];
    const l = dist(a, b) || 1;
    return [q[0] - ((b[1] - a[1]) / l) * d, q[1] + ((b[0] - a[0]) / l) * d];
  });
}

/* ─── nervaduras ────────────────────────────────────────────────────────────── */

function pinnateU(spec: LeafSpec, r: Rng): number[] {
  const n = spec.veins.pattern === "pinnate" ? spec.veins.count : 0;
  const out: number[] = [];
  for (let k = 0; k < n; k++) out.push(0.06 + (0.84 * (k + 0.5)) / n + gauss(r, 0.008));
  return out;
}

/** Las nervaduras se inclinan hacia el ápice, más cuanto más arriba nacen. */
function veinAngle(spec: LeafSpec, u: number) {
  return spec.veins.angle * (1 - 0.32 * Math.max(0, u));
}

/* ─── geometría ─────────────────────────────────────────────────────────────── */

function catmull(cp: Pt[], per: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < cp.length - 1; i++) {
    const p0 = cp[Math.max(0, i - 1)], p1 = cp[i], p2 = cp[i + 1], p3 = cp[Math.min(cp.length - 1, i + 2)];
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), Math.max(0, f(p0[1], p1[1], p2[1], p3[1]))]);
    }
  }
  out.push(cp[cp.length - 1] as Pt);
  return out;
}

function resample(pts: Pt[], n: number): Pt[] {
  const s = [0];
  for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const total = s[s.length - 1] || 1;
  const out: Pt[] = [];
  let j = 0;
  for (let k = 0; k < n; k++) {
    const t = (k / (n - 1)) * total;
    while (j < s.length - 2 && s[j + 1] < t) j++;
    const f = (t - s[j]) / ((s[j + 1] - s[j]) || 1);
    out.push([pts[j][0] + (pts[j + 1][0] - pts[j][0]) * f, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * f]);
  }
  return out;
}

function arcParams(pts: Pt[]): number[] {
  const s = [0];
  for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const t = s[s.length - 1] || 1;
  return s.map((v) => v / t);
}

/** Normales hacia afuera de un lado recorrido de la base al ápice. */
function normals(side: Pt[], sgn: number): Pt[] {
  return side.map((_, i) => {
    const a = side[Math.max(0, i - 1)], b = side[Math.min(side.length - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1];
    const l = Math.hypot(tx, ty) || 1;
    tx /= l; ty /= l;
    return sgn > 0 ? [-ty, tx] : [ty, -tx];
  });
}

/** Primer cruce de un rayo con una polilínea: distancia y segmento. */
export function ray(poly: Pt[], ox: number, oy: number, dx: number, dy: number): { t: number; i: number } | null {
  let best: { t: number; i: number } | null = null;
  for (let i = 0; i < poly.length - 1; i++) {
    const ax = poly[i][0], ay = poly[i][1], bx = poly[i + 1][0], by = poly[i + 1][1];
    const ex = bx - ax, ey = by - ay;
    const den = dx * ey - dy * ex;
    if (Math.abs(den) < 1e-12) continue;
    const t = ((ax - ox) * ey - (ay - oy) * ex) / den;
    const s = ((ax - ox) * dy - (ay - oy) * dx) / den;
    if (t > 1e-6 && s >= 0 && s <= 1 && (!best || t < best.t)) best = { t, i };
  }
  return best;
}

function ellipse(r: Rng, cx: number, cy: number, rot: number, a: number, b: number, n: number, noise: number): Pt[] {
  const out: Pt[] = [];
  const c = Math.cos(rot), s = Math.sin(rot);
  const ph = r() * 6;
  for (let k = 0; k < n; k++) {
    const t = (k / n) * Math.PI * 2;
    const q = 1 + noise * (Math.sin(t * 3 + ph) * 0.6 + gauss(r, 0.4));
    const x = Math.cos(t) * a * q, y = Math.sin(t) * b * q;
    out.push([cx + x * c - y * s, cy + x * s + y * c]);
  }
  return out;
}

/** ¿El agujero cabe adentro, con aire hasta el borde y sin tocar otro agujero? */
function fits(hole: Pt[], outline: Pt[], holes: Pt[][], clearance: number): boolean {
  for (const p of hole) {
    if (!inPoly(p, outline) || distPoly(p, outline) < clearance) return false;
    for (const h of holes) if (inPoly(p, h) || distPoly(p, h) < clearance) return false;
  }
  return true;
}

export function inPoly(p: Pt, poly: Pt[]): boolean {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i], b = poly[j];
    if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c;
  }
  return c;
}

function distPoly(p: Pt, poly: Pt[]): number {
  let d = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[j], b = poly[i];
    const ex = b[0] - a[0], ey = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * ex + (p[1] - a[1]) * ey) / (ex * ex + ey * ey || 1)));
    d = Math.min(d, Math.hypot(p[0] - a[0] - ex * t, p[1] - a[1] - ey * t));
  }
  return d;
}

export function area(poly: Pt[]): number {
  let s = 0;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) s += poly[j][0] * poly[i][1] - poly[i][0] * poly[j][1];
  return s / 2;
}

/** Dobla la lámina a lo largo de un arco de curvatura kappa y la corre por el pecíolo. */
function bendPt(x: number, y: number, kappa: number, pet: number): Pt {
  if (Math.abs(kappa) < 1e-4) return [x + pet, y];
  const t = kappa * x;
  return [pet + Math.sin(t) / kappa - y * Math.sin(t), (1 - Math.cos(t)) / kappa + y * Math.cos(t)];
}

/** Ramer–Douglas–Peucker: quita los puntos que se apartan menos de eps de la recta. */
function simplify(pts: Pt[], eps: number): Pt[] {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const stack: [number, number][] = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    const ax = pts[a][0], ay = pts[a][1], dx = pts[b][0] - ax, dy = pts[b][1] - ay;
    const L2 = dx * dx + dy * dy || 1e-12;
    let far = -1, fd = eps;
    for (let i = a + 1; i < b; i++) {
      const t = Math.max(0, Math.min(1, ((pts[i][0] - ax) * dx + (pts[i][1] - ay) * dy) / L2));
      const d = Math.hypot(pts[i][0] - ax - dx * t, pts[i][1] - ay - dy * t);
      if (d > fd) { fd = d; far = i; }
    }
    if (far > 0) { keep[far] = 1; stack.push([a, far], [far, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}

/** El punto a una fracción del largo de una polilínea. */
function along(p: Pt[], f: number): Pt {
  const total = polyLen(p);
  let left = Math.max(0, Math.min(1, f)) * total;
  for (let i = 1; i < p.length; i++) {
    const d = dist(p[i - 1], p[i]);
    if (d >= left) { const t = left / (d || 1); return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t]; }
    left -= d;
  }
  return p[p.length - 1];
}

function polyLen(p: Pt[]): number {
  let s = 0;
  for (let i = 1; i < p.length; i++) s += dist(p[i - 1], p[i]);
  return s;
}

function dist(a: Pt, b: Pt) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

function mapFlat(a: Float32Array, T: (p: Pt) => Pt): Float32Array {
  const out = new Float32Array(a.length);
  for (let i = 0; i < a.length; i += 2) { const p = T([a[i], a[i + 1]]); out[i] = p[0]; out[i + 1] = p[1]; }
  return out;
}

function flat(pts: Pt[]): Float32Array {
  const out = new Float32Array(pts.length * 2);
  pts.forEach((p, i) => { out[i * 2] = p[0]; out[i * 2 + 1] = p[1]; });
  return out;
}

function smooth(a: number, b: number, v: number) {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function poisson(r: Rng, lambda: number): number {
  if (lambda <= 0) return 0;
  const L = Math.exp(-lambda);
  let k = 0, p = 1;
  do { k++; p *= r(); } while (p > L && k < 50);
  return k - 1;
}
