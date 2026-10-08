/* El dibujo de una hoja.
 *
 * Dos niveles, según el tamaño en pantalla:
 *
 *   · Las chicas (un árbol tiene miles) se agregan a un camino por color y se rellenan
 *     de una vez. Cada una con su silueta propia, su pecíolo y las dos mitades en tonos
 *     distintos: una hoja real está doblada por el nervio y una mitad recibe más luz.
 *   · Las grandes se dibujan de a una, recortadas a su silueta: así el jaspeado, las
 *     puntas secas, las manchas y las nervaduras quedan dentro de la lámina, y los
 *     agujeros quedan vacíos.
 *
 * Todas las siluetas se emiten con el mismo sentido de giro y los agujeros con el
 * contrario. Con la regla de relleno nonzero, dos hojas que se tapan suman y un
 * agujero resta: se ve la hoja de atrás por el agujero de la de adelante.
 */

import { mix, shift, toHsl } from "../core/color";
import { leafTone } from "../render/palette";
import type { Palette } from "../species/types";
import type { LeafGeom, Role } from "./build";
import type { LeafSpec } from "./spec";
import { type FleshShades, fleshShades, fleshUp, paintFlesh } from "./fleshy";

export interface Shades {
  blade: string;
  light: string;
  under: string;
  underLight: string;
  vein: string;
  dry: string;
  dryEdge: string;
  halo: string;
  spot: string;
  cream: string;
  pattern: string;
  patternLight: string;
  // t2: los colores de la especie
  /** Nervio central, secundarias y reticulado: el contraste llega hasta `veins.colored`. */
  midrib: string;
  vein2: string;
  vein3: string;
  /** Las venas en el envés: pierden el color. */
  underVein: string;
  petiole: string;
  zone: string;
  edge: string;
  accent: string;
  accent2: string;
  veinHalo: string;
  /** t5: los de una hoja carnosa. */
  flesh?: FleshShades;
}

const cache = new Map<string, Shades>();

/** Los colores de una hoja, derivados de su verde. Se guardan: hay miles de hojas y pocos verdes. */
export function shades(base: string, spec: LeafSpec, p: Palette): Shades {
  const key = `${base}|${spec.name}|${p.name}`;
  let s = cache.get(key);
  if (s) return s;
  const C = spec.color ?? {};
  const T = (t: Parameters<typeof leafTone>[1]) => leafTone(p, t);
  // el envés, más claro y más amarillo. Las láminas oscuras de especie (fitonia,
  // anthurium) tienen poca saturación: restarle 0,12 las dejaba en gris puro
  const pale = C.blade ? shift(base, -6, -0.3 * toHsl(base).s, 0.08) : shift(base, -4, -0.12, 0.09);
  const under = C.under ? mix(base, T(C.under), 0.7) : spec.under === "purple" ? mix(base, p.purple, 0.6) : pale;
  const plain = spec.veins.tone === "white" ? mix(base, p.cream, 0.72) : spec.veins.tone === "dark" ? shift(base, 0, 0, -0.1) : shift(base, 0, -0.1, 0.09);
  // la vena de contraste se tiñe apenas del verde de su hoja, para que no parezca pegada
  const vein = C.vein ? mix(T(C.vein), base, 0.1) : plain;
  const k = spec.veins.colored ?? 3;
  const accent = C.pattern ? T(C.pattern) : vein;
  s = {
    blade: base,
    light: shift(base, 0, 0, spec.glossy ? 0.09 : 0.05),
    under,
    underLight: shift(under, 0, 0, 0.04),
    vein,
    dry: p.dry,
    dryEdge: shift(p.dry, 0, 0, -0.12),
    halo: mix(p.halo, base, 0.35),
    spot: shift(p.dry, 0, 0.05, -0.08),
    cream: mix(p.cream, base, spec.name === "pothos" ? 0.25 : 0.15),
    pattern: shift(base, 0, 0.02, -0.17),
    patternLight: shift(base, 0, -0.06, 0.13),
    midrib: C.midrib ? T(C.midrib) : k >= 1 ? vein : plain,
    vein2: k >= 2 ? vein : plain,
    vein3: k >= 3 ? vein : plain,
    underVein: shift(under, 0, -0.06, 0.07),
    petiole: C.petiole ? T(C.petiole) : plain,
    zone: accent,
    edge: C.margin ? T(C.margin) : base,
    accent,
    accent2: C.pattern2 ? T(C.pattern2) : accent,
    veinHalo: C.halo ? mix(T(C.halo), base, 0.15) : base,
    flesh: spec.fleshy ? fleshShades(base, spec.fleshy, p) : undefined,
  };
  cache.set(key, s);
  return s;
}

/**
 * Agrega la silueta de una hoja chica a un camino. (bx, by) es donde se une a la rama,
 * (c, s) el coseno y seno de su ángulo, L su largo y ws la escala del ancho: el giro en
 * torno al nervio (cerca de cero, de canto), negativa si la hoja está espejada.
 */
export function emitLeaf(p: Path2D, g: LeafGeom, bx: number, by: number, c: number, s: number, L: number, ws: number) {
  emitPoly(p, g.outline, bx, by, c, s, L, ws, 0, g.outline.length / 2 - 1);
  for (const h of g.holes) emitPoly(p, h, bx, by, c, s, L, ws, 0, h.length / 2 - 1);
}

/** La mitad de la hoja: del índice 0 al ápice (derecha) o del ápice a la base (izquierda). */
export function emitHalf(p: Path2D, g: LeafGeom, left: boolean, bx: number, by: number, c: number, s: number, L: number, ws: number) {
  const o = g.outline, n = o.length / 2;
  const idx: number[] = [];
  if (!left) for (let i = 0; i <= g.apex; i++) idx.push(i);
  else { for (let i = g.apex; i < n; i++) idx.push(i); idx.push(0); }
  if (ws < 0) idx.reverse();
  for (let k = 0; k < idx.length; k++) {
    const i = idx[k];
    const x = o[i * 2] * L, y = o[i * 2 + 1] * L * ws;
    const X = bx + x * c - y * s, Y = by + x * s + y * c;
    if (k === 0) p.moveTo(X, Y); else p.lineTo(X, Y);
  }
  p.closePath();
}

function emitPoly(p: Path2D, a: Float32Array, bx: number, by: number, c: number, s: number, L: number, ws: number, i0: number, i1: number) {
  const rev = ws < 0;
  for (let k = i0; k <= i1; k++) {
    const i = rev ? i1 - (k - i0) : k;
    const x = a[i * 2] * L, y = a[i * 2 + 1] * L * ws;
    const X = bx + x * c - y * s, Y = by + x * s + y * c;
    if (k === i0) p.moveTo(X, Y); else p.lineTo(X, Y);
  }
  p.closePath();
}

/** El pecíolo y el nervio central de una hoja chica, como segmentos. */
export function emitPetiole(p: Path2D, g: LeafGeom, bx: number, by: number, c: number, s: number, L: number) {
  if (g.pet <= 0) return;
  p.moveTo(bx, by);
  p.lineTo(bx + g.pet * L * c, by + g.pet * L * s);
}

export function emitMidrib(p: Path2D, g: LeafGeom, bx: number, by: number, c: number, s: number, L: number, ws: number) {
  const m = g.midrib;
  for (let i = 0; i < m.length; i += 2) {
    const x = m[i] * L, y = m[i + 1] * L * ws;
    const X = bx + x * c - y * s, Y = by + x * s + y * c;
    if (i === 0) p.moveTo(X, Y); else p.lineTo(X, Y);
  }
}

/** Una aguja: un trazo. */
export function emitNeedle(p: Path2D, g: LeafGeom, bx: number, by: number, c: number, s: number, L: number) {
  const o = g.outline;
  for (let i = 0; i < o.length; i += 2) {
    const x = o[i] * L, y = o[i + 1] * L;
    const X = bx + x * c - y * s, Y = by + x * s + y * c;
    if (i === 0) p.moveTo(X, Y); else p.lineTo(X, Y);
  }
}

interface Paths {
  body: Path2D;
  right: Path2D;
  left: Path2D;
  midrib: Path2D;
  veins: Path2D;
  veins1: Path2D;
  veins3: Path2D;
  /** El dibujo de la especie: se pinta antes que el daño. */
  decor: [Role, number, Path2D][];
  patches: [Role, Path2D][];
  strokes: [Role, number, Path2D][];
}

const DECOR: Role[] = ["zone", "edge", "accent", "accent2", "veinHalo"];

/** Los caminos de una hoja grande, en sus coordenadas: se arman una vez y se transforman. */
function paths(g: LeafGeom): Paths {
  if (g.cache) return g.cache as Paths;
  const body = new Path2D();
  emitLeaf(body, g, 0, 0, 1, 0, 1, 1);
  const right = new Path2D(), left = new Path2D();
  emitHalf(right, g, false, 0, 0, 1, 0, 1, 1);
  emitHalf(left, g, true, 0, 0, 1, 0, 1, 1);
  const midrib = new Path2D();
  emitMidrib(midrib, g, 0, 0, 1, 0, 1, 1);
  const lines = (vs: Float32Array[]) => {
    const p = new Path2D();
    for (const v of vs) for (let i = 0; i < v.length; i += 2) (i ? p.lineTo(v[i], v[i + 1]) : p.moveTo(v[i], v[i + 1]));
    return p;
  };
  const veins = lines(g.veins), veins1 = lines(g.veins1), veins3 = lines(g.veins3);
  // el dibujo de la especie, por capas: zonas, borde, rayas, manchas, halo. Un relleno
  // por capa, y un trazo por capa y ancho
  const decor: [Role, number, Path2D][] = [];
  for (const role of DECOR) {
    const fill = new Path2D();
    let any = false;
    for (const pt of g.patches) if (pt.role === role) {
      any = true;
      for (let i = 0; i < pt.poly.length; i += 2) (i ? fill.lineTo(pt.poly[i], pt.poly[i + 1]) : fill.moveTo(pt.poly[i], pt.poly[i + 1]));
      fill.closePath();
    }
    if (any) decor.push([role, 0, fill]);
    const byW = new Map<number, Path2D>();
    for (const st of g.strokes) if (st.role === role) {
      const w = Math.round(st.width * 2000) / 2000;
      let p = byW.get(w);
      if (!p) byW.set(w, (p = new Path2D()));
      for (let i = 0; i < st.line.length; i += 2) (i ? p.lineTo(st.line[i], st.line[i + 1]) : p.moveTo(st.line[i], st.line[i + 1]));
      if (st.closed) p.closePath();
    }
    for (const [w, p] of byW) decor.push([role, w, p]);
  }
  const byRole = new Map<Role, Path2D>();
  for (const pt of g.patches) {
    if (DECOR.includes(pt.role)) continue;
    let p = byRole.get(pt.role);
    if (!p) byRole.set(pt.role, (p = new Path2D()));
    for (let i = 0; i < pt.poly.length; i += 2) (i ? p.lineTo(pt.poly[i], pt.poly[i + 1]) : p.moveTo(pt.poly[i], pt.poly[i + 1]));
    p.closePath();
  }
  // orden de pintura: el dibujo y el jaspeado abajo, el daño encima
  const order: Role[] = ["patternLight", "pattern", "cream", "halo", "dry", "spot", "dryEdge"];
  const patches = order.filter((r) => byRole.has(r)).map((r) => [r, byRole.get(r)!] as [Role, Path2D]);
  const strokes = g.strokes.filter((st) => !DECOR.includes(st.role)).map((st) => {
    const p = new Path2D();
    for (let i = 0; i < st.line.length; i += 2) (i ? p.lineTo(st.line[i], st.line[i + 1]) : p.moveTo(st.line[i], st.line[i + 1]));
    if (st.closed) p.closePath();
    return [st.role, st.width, p] as [Role, number, Path2D];
  });
  const out = { body, right, left, midrib, veins, veins1, veins3, decor, patches, strokes };
  g.cache = out;
  return out;
}

/**
 * Pinta una hoja grande en sus coordenadas, con el contexto ya ubicado en el punto de
 * unión y el ancho sin aplastar: lámina, mitad iluminada, dibujo, daño y nervaduras.
 */
function paint(ctx: CanvasRenderingContext2D, g: LeafGeom, sh: Shades, stem: string, L: number, under: boolean, upperLeft: boolean | null) {
  const P = paths(g);
  ctx.scale(L, L);
  if (g.pet > 0) {
    ctx.strokeStyle = stem;
    ctx.lineWidth = 1.2 / L;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(g.pet, 0); ctx.stroke();
  }
  ctx.fillStyle = under ? sh.under : sh.blade;
  ctx.fill(P.body);
  ctx.save();
  ctx.clip(P.body);
  // la mitad que mira hacia arriba recibe más luz; una carnosa tiene caras y canto (t5). Sin
  // lado (null) no hay luz pintada: el albedo para el atlas del 3D, donde la luz la pone la escena
  if (g.flesh && sh.flesh) paintFlesh(ctx, g.flesh, sh.flesh, P.body, L, upperLeft ?? false);
  else if (upperLeft !== null) {
    ctx.fillStyle = under ? sh.underLight : sh.light;
    ctx.fill(upperLeft ? P.left : P.right);
  }
  // el dibujo de la especie se ve de haz; el envés es liso
  if (!under) for (const [role, w, p] of P.decor) {
    if (w === 0) { ctx.fillStyle = sh[role]; ctx.fill(p); continue; }
    ctx.strokeStyle = sh[role];
    ctx.lineWidth = w;
    ctx.stroke(p);
  }
  for (const [role, p] of P.patches) {
    if (under && (role === "pattern" || role === "patternLight")) continue;
    ctx.fillStyle = sh[role];
    ctx.fill(p);
  }
  for (const [role, w, p] of P.strokes) {
    ctx.strokeStyle = sh[role];
    ctx.lineWidth = w;
    ctx.stroke(p);
  }
  // una carnosa no muestra venas
  if (g.flesh) { ctx.restore(); return; }
  // las venas, de las finas a las gruesas: reticulado, secundarias, primarias y nervio.
  // En el envés pierden el color de contraste
  const vw = Math.max(0.5, L * g.spec.veins.width);
  // las venas de contraste tienen un ancho mínimo en px: en una hoja de 30 px la cuenta
  // de Murray las deja bajo el píxel y la red blanca de una fitonia se volvía un gris
  const k = g.spec.veins.colored ?? 3, lit = !!g.spec.color?.vein && !under;
  const w = (order: number, f: number, min: number) => Math.max(lit && k >= order ? min : 0, vw * f) / L;
  if (g.veins3.length) {
    ctx.strokeStyle = under ? sh.underVein : sh.vein3;
    ctx.lineWidth = Math.max(0.5 / L, w(3, k >= 3 && g.spec.color?.vein ? 0.4 : 0.28, 0.6));
    ctx.stroke(P.veins3);
  }
  ctx.strokeStyle = under ? sh.underVein : sh.vein2;
  ctx.lineWidth = w(2, 0.55, 0.75);
  ctx.stroke(P.veins);
  ctx.strokeStyle = under ? sh.underVein : sh.midrib;
  if (g.veins1.length) {
    ctx.lineWidth = w(1, 0.8, 0.9);
    ctx.stroke(P.veins1);
  }
  ctx.lineWidth = w(1, 1, 1.1);
  ctx.stroke(P.midrib);
  ctx.restore();
}

/**
 * Pinta una hoja sin luz (su albedo) en sus coordenadas, con el contexto ya ubicado en el punto
 * de unión y escalado a px: la lámina, el dibujo, el daño, las venas y el pecíolo. Lo usa el
 * atlas del renderizador 3D. Una aguja es un trazo.
 */
export function paintAlbedo(ctx: CanvasRenderingContext2D, g: LeafGeom, sh: Shades, stem: string, L: number, under: boolean) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (g.line) {
    const o = g.outline;
    ctx.strokeStyle = under ? sh.under : sh.blade;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < o.length; i += 2) (i ? ctx.lineTo(o[i] * L, o[i + 1] * L) : ctx.moveTo(o[i] * L, o[i + 1] * L));
    ctx.stroke();
    return;
  }
  ctx.save();
  paint(ctx, g, sh, stem, L, under, null);
  ctx.restore();
}

interface Sprite {
  canvas: HTMLCanvasElement;
  /** Dónde va la esquina de la imagen, en px de la hoja a tamaño completo. */
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * La imagen de una hoja grande, pintada una vez. Recortar a la silueta, pintar el
 * jaspeado, el daño y las nervaduras de cien hojas en cada cuadro cuesta milisegundos;
 * estampar cien imágenes ya pintadas, casi nada. Hay hasta cuatro por hoja: con la luz de
 * un lado o del otro, de haz o de envés; se hacen recién cuando se necesitan.
 */
function sprite(g: LeafGeom, sh: Shades, stem: string, L: number, under: boolean, upperLeft: boolean, dpr: number): Sprite {
  const key = `${sh.blade}|${Math.round(L)}|${under ? 1 : 0}${upperLeft ? 1 : 0}|${dpr}`;
  const store = ((g as { sprites?: Map<string, Sprite> }).sprites ??= new Map());
  let sp = store.get(key);
  if (sp) return sp;
  let x0 = 0, x1 = 0, y0 = 0, y1 = 0;
  const o = g.outline;
  for (let i = 0; i < o.length; i += 2) {
    x0 = Math.min(x0, o[i]); x1 = Math.max(x1, o[i]); y0 = Math.min(y0, o[i + 1]); y1 = Math.max(y1, o[i + 1]);
  }
  const pad = 2;
  const x = x0 * L - pad, y = y0 * L - pad, w = (x1 - x0) * L + 2 * pad, h = (y1 - y0) * L + 2 * pad;
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.ceil(w * dpr));
  c.height = Math.max(1, Math.ceil(h * dpr));
  const ctx = c.getContext("2d")!;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.setTransform(dpr, 0, 0, dpr, -x * dpr, -y * dpr);
  paint(ctx, g, sh, stem, L, under, upperLeft);
  sp = { canvas: c, x, y, w, h };
  store.set(key, sp);
  return sp;
}

/**
 * Dibuja una hoja grande con todo su detalle. `view` es la transformación del lienzo
 * (dpr y scroll); L el largo a tamaño completo y s la escala de crecimiento; ws aplasta
 * el ancho según el giro sobre el nervio (negativo si la hoja está espejada).
 */
export function drawDetailed(
  ctx: CanvasRenderingContext2D, view: DOMMatrix, g: LeafGeom, sh: Shades, stem: string,
  bx: number, by: number, a: number, L: number, s: number, ws: number, under: boolean, ink: boolean, dpr: number,
) {
  ctx.setTransform(view);
  ctx.translate(bx, by);
  ctx.rotate(a);
  const wy = Math.abs(ws) < 0.04 ? 0.04 * Math.sign(ws || 1) : ws;
  if (ink) {
    const P = paths(g);
    ctx.scale(L * s, L * s * wy);
    ctx.strokeStyle = sh.blade;
    ctx.lineWidth = 1 / (L * s);
    ctx.stroke(P.body);
    ctx.lineWidth = 0.6 / (L * s);
    ctx.stroke(P.midrib);
    return;
  }
  // la mitad que mira hacia arriba: depende del ángulo y de si la hoja está espejada
  const upperLeft = g.flesh ? fleshUp(g.flesh, a, ws) : Math.cos(a) * Math.sign(ws || 1) > 0;
  const sp = sprite(g, sh, stem, L, under, upperLeft, dpr);
  ctx.scale(s, s * wy);
  ctx.drawImage(sp.canvas, sp.x, sp.y, sp.w, sp.h);
}
