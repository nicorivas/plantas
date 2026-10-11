/* El dibujo de las flores en un lienzo 2D: cada pieza sin luz (su albedo, de adentro y de afuera,
 * con su dibujo), el disco de una compuesta y la flor entera vista desde una inclinación (la tarjeta
 * de lejos). Lo usan el atlas del 3D y el dibujo 2D.
 *
 * Una pieza se pinta en su celda con x a lo largo (de la uña a la punta) e y a lo ancho; el disco,
 * desenrollado en polares (x el radio, y el ángulo). Las capas del dibujo, en el orden de
 * referencias/flores-render.md §4: degradado de la uña, mancha basal, venas, borde, puntos, punta.
 */

import { mix } from "../core/color";
import { rng } from "../core/rng";
import type { Palette } from "../species/types";
import { PARTS, hue } from "./colors";
import { headReach, layoutFlower, pieceNow, piecePoint, toPage } from "./geometry";
import { type Hue, type PetalSpec, petalOutline } from "./petal";
import type { FlowerSpec, Whorl } from "./spec";

type Ctx2D = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

const lin = (c: number) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
const srgb = (v: number) => Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(Math.max(0, v), 1 / 2.4) - 0.055));

/**
 * El envés que sale del pigmento (referencias/flores-render.md §2, Kubelka–Munk de dos capas): con
 * `s` del pigmento en la cara de adentro, el de afuera es A^((1 − s)/s) sobre el blanco de un pétalo.
 * s = 0,5, iguales; s = 0,8, un envés pálido.
 */
export function backOf(front: string, s: number): string {
  const n = parseInt(front.slice(1, 7), 16), W = 0.8;
  const k = (1 - s) / Math.max(0.05, s);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => srgb(W * Math.pow(Math.min(1, lin(c) / W), k)));
  return "#" + ch.map((c) => Math.max(0, Math.min(255, c)).toString(16).padStart(2, "0")).join("");
}

/** Los colores de una pieza en esta paleta: adentro y afuera. */
export function pieceColors(w: Whorl, p: Palette): { front: string; back: string } {
  const front = hue(w.color, p);
  return { front, back: w.back ? hue(w.back, p) : backOf(front, w.petal.pigment ?? 0.65) };
}

function outlinePath(c: Ctx2D, P: PetalSpec, tube: number, W: number, H: number) {
  const o = petalOutline(P, tube);
  c.beginPath();
  o.forEach(([v, u], i) => { const x = v * W, y = ((u + 1) / 2) * H; if (i) c.lineTo(x, y); else c.moveTo(x, y); });
  c.closePath();
}

/**
 * Pinta una pieza en una celda de W × H (el origen ya puesto en su esquina): `front` la cara de
 * adentro con todo su dibujo; si no, la de afuera, con las venas apenas.
 */
export function paintPiece(c: Ctx2D, w: Whorl, p: Palette, W: number, H: number, front: boolean, seed: number) {
  const P = w.petal, pat = P.pattern ?? {};
  const { front: cf, back: cb } = pieceColors(w, p);
  const tube = w.fuse && w.fuse < 1 ? w.fuse : 0;
  const full = (w.fuse ?? 0) >= 1;
  c.save();
  if (full) { c.beginPath(); c.rect(0, 0, W, H); } else outlinePath(c, P, tube, W, H);
  c.fillStyle = front ? cf : cb;
  c.fill();
  c.clip();
  const h = (x?: Hue) => hue(x, p);
  if (front && pat.claw) {
    const g = c.createLinearGradient(0, 0, (pat.clawTo ?? 0.3) * W, 0);
    g.addColorStop(0, h(pat.claw)); g.addColorStop(0.55, h(pat.claw)); g.addColorStop(1, h(pat.claw) + "00");
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  if (front && pat.eye) {
    const to = (pat.eyeTo ?? 0.2) * W;
    const g = c.createLinearGradient(0, 0, to, 0);
    g.addColorStop(0, h(pat.eye)); g.addColorStop(0.78, h(pat.eye)); g.addColorStop(1, h(pat.eye) + "00");
    c.fillStyle = g; c.fillRect(0, 0, to, H);
  }
  const nv = pat.veins ?? 0;
  if (nv > 0) {
    const dark = (pat.veinDark ?? 0.15) * (front ? 1 : 0.5);
    const base = front ? cf : cb;
    c.strokeStyle = pat.veinColor ? h(pat.veinColor) : dark >= 0 ? mix(base, "#000000", dark) : mix(base, "#ffffff", -dark);
    c.lineWidth = Math.max(0.6, H / 48);
    c.lineCap = "round";
    for (let i = 0; i < nv; i++) {
      const u = nv === 1 ? 0 : -0.82 + (1.64 * i) / (nv - 1);
      const y0 = H / 2 + u * H * 0.08, y1 = H / 2 + u * H * 0.42;
      c.beginPath();
      if (full) { c.moveTo(0, ((i + 0.5) / nv) * H); c.lineTo(W, ((i + 0.5) / nv) * H); }
      else { c.moveTo(0, y0); c.quadraticCurveTo(W * 0.45, H / 2 + u * H * 0.3, W * 0.93, y1); }
      c.stroke();
      // se parte una vez, hacia el borde
      if (!full && W > 24) {
        c.beginPath();
        c.moveTo(W * 0.5, H / 2 + u * H * 0.33);
        c.lineTo(W * 0.85, H / 2 + (u + (u >= 0 ? 0.12 : -0.12)) * H * 0.45);
        c.stroke();
      }
    }
  }
  if (front && pat.edge) {
    c.strokeStyle = h(pat.edge);
    c.lineWidth = Math.max(1, (pat.edgeWidth ?? 0.08) * H * 2);
    outlinePath(c, P, tube, W, H);
    c.stroke();
  }
  if ((front || pat.outside) && pat.spots) {
    const r = rng(seed ^ 0x51a7), n = pat.spotCount ?? 12, a = pat.spotFrom ?? 0.3, b = pat.spotTo ?? 0.8;
    const rad = Math.max(0.9, 0.035 * W), st = pat.streak ?? 1;
    const dots: [number, number][] = [];
    for (let k = 0; k < n; k++) dots.push([(a + (b - a) * Math.pow(r(), 0.8)) * W, H * (0.5 + (r() - 0.5) * 0.7)]);
    if (pat.spotHalo) {
      c.fillStyle = h(pat.spotHalo);
      for (const [x, y] of dots) { c.beginPath(); c.ellipse(x, y, rad * 1.8 * st, rad * 1.8, 0, 0, Math.PI * 2); c.fill(); }
    }
    c.fillStyle = h(pat.spots);
    for (const [x, y] of dots) { c.beginPath(); c.ellipse(x, y, rad * st, rad, 0, 0, Math.PI * 2); c.fill(); }
  }
  if (pat.tip) {
    const t0 = (pat.tipFrom ?? 0.8) * W;
    c.fillStyle = h(pat.tip);
    c.beginPath(); c.ellipse((t0 + W) / 2, H / 2, (W - t0) / 2 + 0.5, H / 2 + 0.5, 0, 0, Math.PI * 2); c.fill();
  }
  c.restore();
}

/**
 * El disco de una compuesta, de frente, en un cuadrado de lado W (el sombreador busca cada punto
 * del disco por su radio y su ángulo): las flores del disco en filotaxis de Vogel (φ = n·137,5°,
 * r = √(n/N); ABOP cap. 4), abiertas (con su polen, un punto claro) o cerradas (más verdes). El
 * sombreador elige una u otra con el anillo que avanza de afuera adentro.
 */
export function paintDisc(c: Ctx2D, w: Whorl, p: Palette, W: number, _H: number, open: boolean) {
  const { front, back } = pieceColors(w, p);
  const col = open ? front : back;
  const R = W / 2;
  c.fillStyle = mix(col, "#000000", 0.1);
  c.fillRect(0, 0, W, W);
  const N = Math.round(Math.min(400, R * R * 0.9));
  const GA = Math.PI * (3 - Math.sqrt(5));
  const rd = Math.max(0.7, (R / Math.sqrt(N)) * 0.62);
  const light = open ? mix(col, "#ffffff", 0.35) : mix(col, "#ffffff", 0.1);
  const dark = mix(col, "#000000", 0.22);
  for (let n = 1; n <= N; n++) {
    const rr = R * Math.sqrt(n / N) * 0.97, ph = n * GA;
    const x = R + rr * Math.cos(ph), y = R + rr * Math.sin(ph);
    c.fillStyle = dark; c.beginPath(); c.arc(x + rd * 0.25, y + rd * 0.25, rd, 0, Math.PI * 2); c.fill();
    c.fillStyle = col; c.beginPath(); c.arc(x, y, rd * 0.9, 0, Math.PI * 2); c.fill();
    if (open) { c.fillStyle = light; c.beginPath(); c.arc(x - rd * 0.2, y - rd * 0.2, rd * 0.4, 0, Math.PI * 2); c.fill(); }
  }
}

/** Las inclinaciones de las tarjetas, del eje hacia quien mira (0) al eje hacia la pared (π). */
export const CARD_VIEWS = [0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4, Math.PI];

/** La vista más cercana a un eje (página, unitario). */
export function cardView(axis: readonly number[]): number {
  const th = Math.acos(Math.max(-1, Math.min(1, axis[2])));
  let best = 0;
  for (let k = 1; k < CARD_VIEWS.length; k++) if (Math.abs(CARD_VIEWS[k] - th) < Math.abs(CARD_VIEWS[best] - th)) best = k;
  return best;
}

/** Hacia el sol que sombrea, en la página (light.ts, `toSun`). */
const SUN = (() => { const v = [-0.5, -0.62, 0.6], l = Math.hypot(v[0], v[1], v[2]); return v.map((x) => x / l); })();

/**
 * La flor entera vista desde la inclinación `theta` (su eje se aleja de quien mira hacia arriba de
 * la página), en un cuadrado de medio lado `half` centrado en (cx, cy), abierta (`e` = 1) o en
 * botón (0): cada pieza en una malla chica, de atrás hacia adelante, con una luz sencilla. Es la
 * tarjeta de una flor que se ve chica (menos de ~28 px de dispositivo). Devuelve el alcance de la
 * cabeza en unidades del tamaño de la flor (para escalar la tarjeta). Con `w` (de 0 a 1), marchita:
 * las piezas que se marchitan, caídas y hacia el pardo de `PARTS.wilted` (el 2D no tiene sombreador).
 */
export function paintCard(c: Ctx2D, spec: FlowerSpec, p: Palette, cx: number, cy: number, half: number, theta: number, e: number, w = 0): number {
  const axis = [0, -Math.sin(theta), Math.cos(theta)] as [number, number, number];
  const pieces = layoutFlower(spec, 1, axis, 7);
  const reach = headReach(pieces);
  const s = (half * 0.92) / Math.max(1e-6, reach);
  const st = { grow: 1, e, w, nod: 0 };
  const wilted = hue(PARTS.wilted, p);
  const now = { L: 0, r0: 0, ab: 0, curl: 0, reflex: 0, alpha: 1 };
  const quads: { z: number; pts: number[]; col: string }[] = [];
  const NV = 5, NU = 3;
  const l = [0, 0, 0], g = [0, 0, 0];
  for (const P of pieces) {
    pieceNow(P, st, now);
    if (now.alpha <= 0.05) continue;
    const W = spec.whorls[P.whorl];
    const { front, back } = pieceColors(W, p);
    const grid: number[][] = [];
    for (let i = 0; i <= NV; i++) for (let j = 0; j <= NU; j++) {
      piecePoint(P, now, i / NV, (2 * j) / NU - 1, l, e);
      toPage(P, l, g);
      grid.push([g[0], g[1], g[2]]);
    }
    const at = (i: number, j: number) => grid[i * (NU + 1) + j];
    for (let i = 0; i < NV; i++) for (let j = 0; j < NU; j++) {
      const a = at(i, j), b = at(i + 1, j), cc = at(i + 1, j + 1), d = at(i, j + 1);
      // la normal de la cara de adentro (a lo largo × a lo ancho)
      const ex = [cc[0] - a[0], cc[1] - a[1], cc[2] - a[2]], ey = [d[0] - b[0], d[1] - b[1], d[2] - b[2]];
      let nx = ex[1] * ey[2] - ex[2] * ey[1], ny = ex[2] * ey[0] - ex[0] * ey[2], nz = ex[0] * ey[1] - ex[1] * ey[0];
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      const inside = nz >= 0;
      if (!inside) { nx = -nx; ny = -ny; nz = -nz; }
      const v = (i + 0.5) / NV;
      let col = inside ? front : back;
      const pat = W.petal.pattern ?? {};
      if (P.kind === 1) col = e > 0.5 ? front : back;
      else if (inside && pat.eye && v < (pat.eyeTo ?? 0.2)) col = hue(pat.eye, p);
      else if (inside && pat.claw && v < (pat.clawTo ?? 0.3)) col = mix(hue(pat.claw, p), col, v / (pat.clawTo ?? 0.3));
      if (pat.tip && v > (pat.tipFrom ?? 0.8)) col = hue(pat.tip, p);
      if (w > 0 && P.fate !== 0) col = mix(col, wilted, 0.7 * w);
      const lit = 0.62 + 0.5 * Math.max(0, nx * SUN[0] + ny * SUN[1] + nz * SUN[2]);
      const k = Math.min(1.25, lit);
      col = k >= 1 ? mix(col, "#ffffff", (k - 1) * 0.5) : mix(col, "#000000", 1 - k);
      quads.push({ z: (a[2] + b[2] + cc[2] + d[2]) / 4, pts: [a[0], a[1], b[0], b[1], cc[0], cc[1], d[0], d[1]], col });
    }
  }
  quads.sort((q1, q2) => q1.z - q2.z);
  c.lineJoin = "round";
  c.lineWidth = Math.max(0.4, half / 64);
  for (const q of quads) {
    c.beginPath();
    for (let k = 0; k < 4; k++) { const x = cx + q.pts[2 * k] * s, y = cy + q.pts[2 * k + 1] * s; if (k) c.lineTo(x, y); else c.moveTo(x, y); }
    c.closePath();
    c.fillStyle = q.col; c.strokeStyle = q.col;
    c.fill(); c.stroke();
  }
  return reach;
}
