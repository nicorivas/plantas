/* El dibujo. Un solo lienzo fijo sobre la ventana, que no captura el puntero: la
 * página sigue funcionando debajo. El mundo está en coordenadas de página y el lienzo
 * se traslada por el scroll al dibujar.
 *
 * Todo se agrupa por color y por grosor para que una planta de miles de segmentos se
 * dibuje con unas decenas de trazos. Color plano, sin degradados: el estilo está en el
 * dibujo, no en el modelo (la lección de nico/proyectos/shaders).
 *
 * El modelo es 3D y esto dibuja su proyección: (x, y, z) se ve en (x, y). De atrás hacia
 * adelante: las plantas por la profundidad de su base y, dentro de una planta con volumen,
 * por capas de z (cada capa con sus ramas y sus hojas, agrupadas como siempre). Lo que pasa
 * detrás de una tarjeta que flota se recorta donde la tarjeta lo tapa. Las hojas se escorzan:
 * una que apunta hacia quien mira se ve corta.
 */

import { mix } from "../core/color";
import { DETAIL_PX, type LeafGeom } from "../leaves/build";
import { drawDetailed, emitHalf, emitLeaf, emitMidrib, emitNeedle, emitPetiole, shades } from "../leaves/draw";
import type { LeafSpec } from "../leaves/spec";
import type { FallingLeaves } from "../physics/leaves";
import type { PlantView, PotView } from "../plant";
import { paintPot, potColors, potExtent } from "../pot";
import type { Box } from "../core/geom";
import type { Palette } from "../species/types";
import { buildBark } from "./bark";
import { drawBodies } from "./body";
import { drawBlooms2D } from "../flowers/cards2d";
import { LEGACY } from "../skeleton";
import { ScrollLink } from "./scroll-link";

export type Style = "flat" | "ink";

export class Renderer {
  readonly canvas: HTMLCanvasElement;
  /** El lienzo con la página (scroll-link.ts): `begin` lo pone donde empieza lo que dibuja. */
  readonly link: ScrollLink;
  private ctx: CanvasRenderingContext2D;
  private dpr = 1;
  private w = 0;
  private h = 0;
  private buckets = new Map<number, number[]>();
  /** La transformación del lienzo en este cuadro: dpr y scroll. */
  private view = new DOMMatrix();
  /** Lo que se ve, en coordenadas de página: x0, y0, x1, y1. */
  private port: [number, number, number, number] = [-1e9, -1e9, 1e9, 1e9];
  /** Las tarjetas que flotan (sólidos con `back`), que tapan lo que pasa detrás de ellas. */
  private floating: Box[] = [];
  /** La capa de z de cada nodo de la planta que se está dibujando, o null si es una sola. */
  private layer: Uint8Array | null = null;
  private current = 0;

  constructor(zIndex: number, parent: HTMLElement = document.body) {
    const c = (this.canvas = document.createElement("canvas"));
    c.setAttribute("aria-hidden", "true");
    c.dataset.plantas = "";
    Object.assign(c.style, {
      position: "fixed", left: "0", top: "0", pointerEvents: "none", zIndex: String(zIndex), display: "block",
    } satisfies Partial<CSSStyleDeclaration>);
    parent.appendChild(c);
    this.ctx = c.getContext("2d")!;
    this.link = new ScrollLink(c);
  }

  destroy() {
    this.link.destroy();
    this.canvas.remove();
  }

  resize(w: number, h: number) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (w === this.w && h === this.h && dpr === this.dpr) return;
    this.w = w; this.h = h; this.dpr = dpr;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.canvas.style.width = w + "px";
    this.canvas.style.height = h + "px";
  }

  begin(scrollX: number, scrollY: number, solids: readonly Box[] = []) {
    this.floating = solids.filter((s) => (s.back ?? 0) > 0);
    const c = this.ctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.view = new DOMMatrix([this.dpr, 0, 0, this.dpr, -scrollX * this.dpr, -scrollY * this.dpr]);
    this.port = [scrollX, scrollY, scrollX + this.w, scrollY + this.h];
    this.link.place(scrollY);
    c.setTransform(this.view);
    c.lineCap = "round";
    c.lineJoin = "round";
  }

  plant(v: PlantView, time: number, style: Style) {
    if (v.alpha <= 0) return;
    const c = this.ctx;
    c.globalAlpha = v.alpha;
    const layers = this.layers(v);
    for (let k = 0; k < layers.length; k++) {
      const clip = layers[k];
      this.current = k;
      if (clip.length) {
        // lo de esta capa queda detrás de estas tarjetas: no se ve donde ellas están
        c.save();
        const P = new Path2D();
        const [x0, y0, x1, y1] = this.port;
        P.rect(x0 - 10, y0 - 10, x1 - x0 + 20, y1 - y0 + 20);
        for (const b of clip) P.rect(b.x, b.y, b.w, b.h);
        c.clip(P, "evenodd");
      }
      // un cactus es un volumen, no ramas: sus partes se estampan desde imágenes
      if (v.look.body && v.sk.body) { if (k === 0) drawBodies(c, v, this.view, this.dpr, this.port, style === "ink"); }
      else this.branches(v, style);
      this.leaves(v, time, style);
      this.flowers(v, time, style);
      if (clip.length) c.restore();
    }
    this.layer = null;
    c.globalAlpha = 1;
  }

  /**
   * Las capas de z de una planta, de atrás hacia adelante, con las tarjetas que tapan a cada
   * una. Una planta en un plano y sin tarjetas que floten cerca es una sola capa, sin recorte:
   * lo de siempre. Una con volumen se parte en dos (la mitad de atrás y la de adelante), y
   * cada tarjeta que flota a una profundidad intermedia agrega un corte en su cara de atrás.
   * Deja en `layer` la capa de cada nodo.
   */
  private layers(v: PlantView): Box[][] {
    const [z0, z1] = v.zRange;
    const b = v.bend;
    const cuts: number[] = [];
    if (z1 - z0 > 8) cuts.push((z0 + z1) / 2);
    const near: Box[] = [];
    if (this.floating.length) {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (let i = 0; i < b.n; i++) {
        if (b.x[i] < x0) x0 = b.x[i]; if (b.x[i] > x1) x1 = b.x[i];
        if (b.y[i] < y0) y0 = b.y[i]; if (b.y[i] > y1) y1 = b.y[i];
      }
      const m = 80;
      for (const f of this.floating) {
        if (f.x > x1 + m || f.x + f.w < x0 - m || f.y > y1 + m || f.y + f.h < y0 - m) continue;
        near.push(f);
        if (f.back! > z0 && f.back! <= z1) cuts.push(f.back!);
      }
    }
    if (!cuts.length && !near.some((f) => f.back! > z1)) { this.layer = null; return [[]]; }
    cuts.sort((a, c) => a - c);
    const n = cuts.length + 1;
    const L = (this.layer = new Uint8Array(b.n));
    for (let i = 0; i < b.n; i++) {
      // un tramo va en la capa de su punto medio
      const p = b.parent[i], z = p >= 0 ? (b.z[i] + b.z[p]) / 2 : b.z[i];
      let k = 0;
      while (k < cuts.length && z >= cuts[k]) k++;
      L[i] = k;
    }
    const out: Box[][] = [];
    for (let k = 0; k < n; k++) {
      const top = k < cuts.length ? cuts[k] : Infinity;
      out.push(near.filter((f) => f.back! >= top || (top === Infinity && f.back! > z1)));
    }
    return out;
  }

  /** ¿El nodo i se dibuja en la capa de ahora? */
  private here(i: number) {
    return !this.layer || this.layer[i] === this.current;
  }

  private branches(v: PlantView, style: Style) {
    const c = this.ctx;
    const { sk, bend, look } = v;
    const { parent, radius, birth, tone } = sk;
    const { x, y } = bend;
    const g = v.progress;
    const B = this.buckets;
    for (const arr of B.values()) arr.length = 0;
    const tones = look.stems.length;
    const [vx0, vy0, vx1, vy1] = this.port;
    for (let i = 0; i < sk.count; i++) {
      const p = parent[i];
      if (p < 0 || birth[p] > g || !this.here(i)) continue;
      // lo que no se ve no se traza: un árbol gigante es casi todo fuera de la ventana
      const m = radius[i] * 2 + 2;
      if ((x[i] < vx0 - m && x[p] < vx0 - m) || (x[i] > vx1 + m && x[p] > vx1 + m) ||
        (y[i] < vy0 - m && y[p] < vy0 - m) || (y[i] > vy1 + m && y[p] > vy1 + m)) continue;
      // el tronco engorda mientras la planta crece
      const w = style === "ink" ? 1 : Math.max(0.6, 2 * radius[i] * growth(g, birth[i]));
      // anchos finos en cuartos de px; los gruesos, en pasos de ~3 %, para no tener un trazo por segmento
      const q = w < 16 ? Math.round(w * 4) : 64 + Math.round(Math.log(w / 16) / 0.03);
      const key = (tone[i] % tones) * 4096 + Math.min(4095, q);
      let arr = B.get(key);
      if (!arr) B.set(key, (arr = []));
      arr.push(i);
    }
    // Un tronco con corteza es grueso: el remate redondo de sus primeros trazos (el de la
    // base y el del segmento que sigue, que también empieza cerca del suelo) asomaba bajo
    // el suelo, sobre el div. Se recorta el trazo al lado de arriba de la base.
    const clip = !!look.bark && style === "flat" && radius[0] > 3;
    if (clip) {
      const ux = Math.cos(v.upAngle), uy = Math.sin(v.upAngle), F = 1e5;
      const bx = x[0] - ux * 0.5, by = y[0] - uy * 0.5;
      c.save();
      c.beginPath();
      c.moveTo(bx + uy * F, by - ux * F);
      c.lineTo(bx - uy * F, by + ux * F);
      c.lineTo(bx - uy * F + ux * F, by + ux * F + uy * F);
      c.lineTo(bx + uy * F + ux * F, by - ux * F + uy * F);
      c.closePath();
      c.clip();
    }
    for (const [key, arr] of B) {
      if (!arr.length) continue;
      const q = key & 4095;
      c.strokeStyle = look.stems[key >> 12];
      c.lineWidth = q < 64 ? q / 4 : 16 * Math.exp((q - 64) * 0.03);
      c.beginPath();
      for (const i of arr) {
        const p = parent[i];
        let ex = x[i], ey = y[i];
        const partial = birth[i] > g;
        if (partial) {
          // segmento a medio crecer
          const f = (g - birth[p]) / Math.max(1e-4, birth[i] - birth[p]);
          ex = x[p] + (x[i] - x[p]) * f; ey = y[p] + (y[i] - y[p]) * f;
        }
        // De mitad a mitad de segmento, con el nodo como control: la rama se curva en vez
        // de quebrarse en cada nodo. En una bifurcación todas las hijas salen del mismo
        // punto, la mitad del segmento de la madre.
        const gp = parent[p];
        const mx = (x[p] + ex) / 2, my = (y[p] + ey) / 2;
        if (gp < 0) {
          // la base: el remate redondo no se asoma bajo el suelo. Con corteza lo recorta el
          // clip de arriba; sin ella, se acorta lo que haga falta
          const d = Math.hypot(ex - x[p], ey - y[p]) || 1, o = Math.min(radius[i] * growth(g, birth[i]), d * 0.5);
          if (clip) c.moveTo(x[p], y[p]);
          else c.moveTo(x[p] + ((ex - x[p]) / d) * o, y[p] + ((ey - y[p]) / d) * o);
          c.lineTo(mx, my);
        } else {
          c.moveTo((x[gp] + x[p]) / 2, (y[gp] + y[p]) / 2);
          c.quadraticCurveTo(x[p], y[p], mx, my);
        }
        // la punta (o lo que va creciendo) llega hasta el nodo
        if (partial || this.leafless(sk, i)) c.lineTo(ex, ey);
      }
      c.stroke();
    }
    // la corteza, dentro del mismo recorte: sus marcas del pie tampoco bajan del suelo
    if (look.bark && style === "flat") this.bark(v);
    if (clip) c.restore();
  }

  /** Nodos sin hijos, por esqueleto: la última mitad de su segmento se dibuja recta. */
  private tips = new WeakMap<object, Uint8Array>();
  private leafless(sk: PlantView["sk"], i: number) {
    let t = this.tips.get(sk);
    if (!t) {
      t = new Uint8Array(sk.count).fill(1);
      for (let k = 0; k < sk.count; k++) if (sk.parent[k] >= 0) t[sk.parent[k]] = 0;
      this.tips.set(sk, t);
    }
    return t[i] === 1;
  }

  /**
   * La corteza: construida una vez por esqueleto y paleta, y estampada en cada cuadro con
   * la transformación de su segmento (posición, giro y lo que engordó al crecer).
   */
  private barks = new WeakMap<object, {
    key: string; sig: number[]; fills: Path2D[][];
    layers: { color: string; segs: number[]; ends: number[]; paths: Path2D[] }[];
  }>();
  private bark(v: PlantView) {
    const { sk, bend, look } = v;
    const L = look.bark!;
    const key = v.palette.name + "|" + L.spec.name;
    let cached = this.barks.get(sk);
    if (!cached || cached.key !== key) {
      const data = buildBark({
        sk, spec: L.spec, colors: L.colors, stems: look.stems, ux: Math.cos(v.upAngle), uy: Math.sin(v.upAngle),
        seed: sk.seed ?? skeletonSeed(sk), shade: L.shade, shine: L.shine,
      });
      cached = {
        key, sig: [], fills: [],
        layers: data.layers.map((l) => ({
          color: l.color, segs: l.segs, ends: l.ends,
          paths: l.polys.map((flat) => {
            const P = new Path2D();
            for (let k = 0; k < flat.length;) {
              const n = flat[k++];
              P.moveTo(flat[k], flat[k + 1]);
              for (let j = 1; j < n; j++) P.lineTo(flat[k + 2 * j], flat[k + 2 * j + 1]);
              P.closePath();
              k += 2 * n;
            }
            return P;
          }),
        })),
      };
      this.barks.set(sk, cached);
    }
    const { parent, birth, radius } = sk;
    const { x, y } = bend;
    const g = v.progress;
    const [vx0, vy0, vx1, vy1] = this.port;
    // si nada grueso se movió más de un cuarto de px, ni la ventana ni el crecimiento, se
    // vuelve a pintar lo mismo del cuadro anterior
    // cada capa de z tiene su propia corteza: la de los tramos que van en ella
    const cur = this.current;
    let sig = g * 7919 + vx0 * 0.37 + vy0 * 0.61 + cur * 0.123;
    for (const l of cached.layers) for (const i of l.segs) if (this.here(i)) sig += Math.round(x[i] * 4) * 1.3 + Math.round(y[i] * 4) * 0.7 + i;
    const c = this.ctx;
    const fills = (cached.fills[cur] ??= []);
    if (sig === cached.sig[cur]) {
      for (let k = 0; k < cached.layers.length; k++) {
        if (!fills[k]) continue;
        c.fillStyle = cached.layers[k].color;
        c.fill(fills[k]);
      }
      return;
    }
    cached.sig[cur] = sig;
    const mats = new Map<number, DOMMatrix2DInit | null>();
    const mat = (i: number, e: number) => {
      let M = mats.get(i);
      if (M !== undefined) return M;
      const p = parent[i];
      M = null;
      const m = radius[i] * 3 + 40;
      const off = (x[i] < vx0 - m && x[e] < vx0 - m) || (x[i] > vx1 + m && x[e] > vx1 + m) ||
        (y[i] < vy0 - m && y[e] < vy0 - m) || (y[i] > vy1 + m && y[e] > vy1 + m);
      if (!off && birth[e] <= g) {
        const dx = x[i] - x[p], dy = y[i] - y[p], d = Math.hypot(dx, dy) || 1;
        const ca = dx / d, sa = dy / d, gw = growth(g, birth[i]);
        M = { a: ca, b: sa, c: -sa * gw, d: ca * gw, e: x[p], f: y[p] };
      }
      mats.set(i, M);
      return M;
    };
    for (let q = 0; q < cached.layers.length; q++) {
      const l = cached.layers[q];
      const P = new Path2D();
      let any = false;
      for (let k = 0; k < l.segs.length; k++) {
        if (!this.here(l.segs[k])) continue;
        const M = mat(l.segs[k], l.ends[k]);
        if (!M) continue;
        P.addPath(l.paths[k], M);
        any = true;
      }
      fills[q] = any ? P : (null as unknown as Path2D);
      if (!any) continue;
      c.fillStyle = l.color;
      c.fill(P);
    }
  }

  private leaves(v: PlantView, time: number, style: Style) {
    const c = this.ctx;
    const { leaves: M, look, bend } = v;
    M.project2D();
    const S = M.set, spec = look.leaf;
    const g = v.opening;
    const fills = new Map<string, Path2D>();
    const lights = new Map<string, Path2D>();
    const needles = new Map<string, Path2D>();
    const pet = new Path2D(), mids = new Path2D();
    const big: number[] = [];
    const path = (m: Map<string, Path2D>, k: string) => { let p = m.get(k); if (!p) m.set(k, (p = new Path2D())); return p; };
    const [vx0, vy0, vx1, vy1] = this.port;
    for (let i = 0; i < S.count; i++) {
      if (!M.attached[i] || !this.here(S.node[i])) continue;
      const kn = S.node[i], reach = S.length[i] * 1.2 + 2;
      if (bend.x[kn] < vx0 - reach || bend.x[kn] > vx1 + reach || bend.y[kn] < vy0 - reach || bend.y[kn] > vy1 + reach) continue;
      let s = Math.min(1, Math.max(0, (g - S.birth[i]) / 0.12));
      const regrown = (time - M.bornAt[i]) / 2.5;
      if (regrown < 1) s *= Math.max(0, regrown);
      if (s <= 0) continue;
      const geom = M.geoms[i];
      if (!geom) continue;
      // escorzada: una hoja que apunta hacia quien mira (o hacia la pared) se ve más corta
      const L = S.length[i] * s * M.shown[i] * M.fore[i];
      // t5: las carnosas van siempre de a una (orden de pintura de la roseta)
      if (geom.detailed && L >= (geom.flesh ? 2 : DETAIL_PX * 0.7)) { big.push(i); continue; }
      const k = S.node[i], a = M.angle[i], ws = M.ws[i];
      const ca = Math.cos(a), sa = Math.sin(a), bx = bend.x[k], by = bend.y[k];
      const sh = shades(M.colors[i], spec, v.palette);
      if (geom.line) { emitNeedle(path(needles, sh.blade), geom, bx, by, ca, sa, L); continue; }
      const under = M.under[i] === 1;
      emitLeaf(path(fills, under ? sh.under : sh.blade), geom, bx, by, ca, sa, L, ws);
      if (L >= 8 && style === "flat") emitHalf(path(lights, under ? sh.underLight : sh.light), geom, ca * Math.sign(ws) > 0, bx, by, ca, sa, L, ws);
      if (L >= 5) emitPetiole(pet, geom, bx, by, ca, sa, L);
      // con venas de contraste, el nervio se ve desde antes
      if (L >= (spec.color?.vein ? 9 : 13)) emitMidrib(mids, geom, bx, by, ca, sa, L, ws);
    }
    const sh0 = shades(look.leaves[0], spec, v.palette);
    c.strokeStyle = sh0.petiole;
    c.lineWidth = 0.8;
    c.stroke(pet);
    for (const [col, p] of needles) { c.strokeStyle = col; c.lineWidth = style === "flat" ? 1.3 : 1; c.stroke(p); }
    if (style === "ink") {
      c.lineWidth = 1;
      for (const [col, p] of fills) { c.strokeStyle = col; c.stroke(p); }
    } else {
      for (const [col, p] of fills) { c.fillStyle = col; c.fill(p); }
      for (const [col, p] of lights) { c.fillStyle = col; c.fill(p); }
      c.strokeStyle = sh0.midrib;
      c.lineWidth = spec.color?.vein ? 0.7 : 0.5;
      c.stroke(mids);
    }
    // las grandes, de a una y con todo su detalle
    if (big.length) {
      const stem = look.stems[look.stems.length - 1];
      for (const i of big) {
        let s = Math.min(1, Math.max(0, (g - S.birth[i]) / 0.12));
        const regrown = (time - M.bornAt[i]) / 2.5;
        if (regrown < 1) s *= Math.max(0, regrown);
        const k = S.node[i];
        drawDetailed(c, this.view, M.geoms[i], shades(M.colors[i], spec, v.palette), stem,
          bend.x[k], bend.y[k], M.angle[i], S.length[i] * M.shown[i] * M.fore[i], s, M.ws[i], M.under[i] === 1, style === "ink", this.dpr);
      }
      c.setTransform(this.view);
    }
  }

  private flowers(v: PlantView, _time: number, style: Style) {
    const F = v.sk.flowers;
    if (!F.count) return;
    const c = this.ctx;
    // las flores con genoma: su tarjeta (flowers/cards2d.ts); en tinta, como las de siempre
    const genomes = style !== "ink" && !!v.look.blooms?.length;
    if (genomes) drawBlooms2D(c, v, (k) => this.here(k));
    const { look, bend, sk } = v;
    const g = v.progress;
    const n = look.flowers.length;
    const petals: Path2D[] = [];
    for (let k = 0; k < n; k++) petals.push(new Path2D());
    const pollen = new Path2D();
    for (let i = 0; i < F.count; i++) {
      if (genomes && F.genome[i] !== LEGACY) continue;
      const s = Math.min(1, Math.max(0, (g - F.birth[i]) / 0.15));
      if (s <= 0 || !this.here(F.node[i])) continue;
      const k = F.node[i];
      const p = sk.parent[k];
      const rot = p >= 0 ? Math.atan2(bend.y[k] - bend.y[p], bend.x[k] - bend.x[p]) : 0;
      const size = F.size[i] * s, P = F.petals[i];
      const path = petals[F.tone[i] % n];
      if (P === 0) { circle(path, bend.x[k], bend.y[k], size * 0.6); continue; }
      for (let q = 0; q < P; q++) {
        const a = rot + (q * Math.PI * 2) / P;
        const bx = bend.x[k] + Math.cos(a) * size * 0.12, by = bend.y[k] + Math.sin(a) * size * 0.12;
        petal(path, bx, by, a, size, size * 0.62);
      }
      circle(pollen, bend.x[k], bend.y[k], size * 0.3);
    }
    for (let k = 0; k < n; k++) this.paint(petals[k], look.flowers[k], null, style);
    this.paint(pollen, look.pollen, null, style);
  }

  /**
   * Un macetero. Con todo su detalle se pinta una vez en una imagen (por paleta) y se
   * estampa; las cuerdas de un macetero colgado llegan al elemento y se dibujan en vivo.
   */
  pot(pv: PotView, palette: Palette, style: Style) {
    const c = this.ctx, g = pv.geom, b = pv.box, s = g.spec;
    const col = potColors(s, palette);
    if (pv.hangFrom) {
      // macramé: una argolla, un nudo que junta las cuerdas, y tres cuerdas al borde
      const hx = pv.hangFrom[0], hy = pv.hangFrom[1] + 3;
      const gx = hx, gy = hy + Math.min(14, (b.y - hy) * 0.25);
      const ends = [0.06, 0.5, 0.94].map((f) => [b.x + s.width / 2 + (2 * f - 1) * (g.half[0]), b.y] as const);
      c.strokeStyle = col.cord; c.lineWidth = 1.1; c.lineCap = "round";
      c.beginPath(); c.arc(hx, hy, 2.6, 0, Math.PI * 2); c.stroke();
      c.beginPath();
      for (const [ex, ey] of ends) { c.moveTo(gx, gy); c.lineTo(ex, ey); }
      c.stroke();
      c.fillStyle = col.cord;
      c.fillRect(gx - 2.2, gy - 3, 4.4, 4.5);
      for (const [ex, ey] of ends) { const t = 0.45; c.beginPath(); c.ellipse(gx + (ex - gx) * t, gy + (ey - gy) * t, 1.5, 1.2, 0, 0, Math.PI * 2); c.fill(); }
    }
    if (style === "ink") {
      c.strokeStyle = col.body; c.lineWidth = 1;
      c.beginPath();
      const n = g.half.length - 1;
      for (let k = 0; k <= n; k++) { const y = b.y + (k / n) * s.height; (k ? c.lineTo(b.x + s.width / 2 - g.half[k], y) : c.moveTo(b.x + s.width / 2 - g.half[k], y)); }
      for (let k = n; k >= 0; k--) c.lineTo(b.x + s.width / 2 + g.half[k], b.y + (k / n) * s.height);
      c.closePath(); c.stroke();
      c.beginPath(); c.ellipse(b.x + s.width / 2, b.y, g.half[0], g.ry, 0, 0, Math.PI * 2); c.stroke();
      return;
    }
    const key = `${palette.name}|${this.dpr}|${pv.hangFrom ? 1 : 0}`;
    const store = ((g as { sprites?: Map<string, { c: HTMLCanvasElement; e: ReturnType<typeof potExtent> }> }).sprites ??= new Map());
    let sp = store.get(key);
    if (!sp) {
      const e = potExtent(g);
      const cv = document.createElement("canvas");
      cv.width = Math.ceil((s.width + e.left + e.right) * this.dpr);
      cv.height = Math.ceil((s.height + e.top + e.bottom) * this.dpr);
      const x = cv.getContext("2d")!;
      x.setTransform(this.dpr, 0, 0, this.dpr, e.left * this.dpr, e.top * this.dpr);
      paintPot(x, g, col, !!pv.hangFrom);
      sp = { c: cv, e };
      store.set(key, sp);
    }
    c.drawImage(sp.c, b.x - sp.e.left, b.y - sp.e.top, sp.c.width / this.dpr, sp.c.height / this.dpr);
  }

  falling(f: FallingLeaves, palette: Palette, style: Style) {
    const c = this.ctx;
    const full = new Map<string, Path2D>();
    for (let i = 0; i < f.count; i++) {
      const g = f.geom[i];
      if (f.isDead(i) || !g) continue;
      // una hoja apoyada se va secando: su color va hacia el café
      const d = Math.round(f.dry[i] * 4) / 4;
      const col = d > 0 ? dried(f.color[i], palette.dry, d * 0.8) : f.color[i];
      const a = f.angle[i], L = f.len[i] * f.fore[i], ws = f.ws[i];
      const ca = Math.cos(a), sa = Math.sin(a);
      // la hoja suelta se describe por su centro; el trazo empieza en su base
      const bx = f.x[i] - ca * L * 0.5, by = f.y[i] - sa * L * 0.5;
      const sh = shades(col, g.spec as LeafSpec, palette);
      // detrás de una tarjeta que flota (más cerca de la pared que su cara de atrás), la tarjeta
      // la tapa: sin recorte se dibujaba encima de su texto
      const behind = this.floating.length ? this.behind(f.x[i], f.y[i], f.z[i], f.len[i]) : null;
      if (behind) {
        const P = new Path2D(), [x0, y0, x1, y1] = this.port;
        P.rect(x0 - 10, y0 - 10, x1 - x0 + 20, y1 - y0 + 20);
        for (const b of behind) P.rect(b.x, b.y, b.w, b.h);
        c.save();
        c.clip(P, "evenodd");
      }
      if (g.detailed && L >= (g.flesh ? 2 : DETAIL_PX * 0.7)) {
        c.globalAlpha = Math.max(0, Math.min(1, f.alpha[i]));
        drawDetailed(c, this.view, g, sh, sh.vein, bx, by, a, L, 1, ws, f.isUnder(i), style === "ink", this.dpr);
        c.setTransform(this.view);
        c.globalAlpha = 1;
        if (behind) c.restore();
        continue;
      }
      const key = f.isUnder(i) ? sh.under : sh.blade;
      if (f.alpha[i] < 1 || behind) {
        const p = new Path2D();
        if (g.line) emitNeedle(p, g, bx, by, ca, sa, L); else emitLeaf(p, g, bx, by, ca, sa, L, ws);
        c.globalAlpha = Math.max(0, Math.min(1, f.alpha[i]));
        this.paint(p, key, g, style);
        c.globalAlpha = 1;
        if (behind) c.restore();
        continue;
      }
      let p = full.get(key + (g.line ? "|" : ""));
      if (!p) full.set(key + (g.line ? "|" : ""), (p = new Path2D()));
      if (g.line) emitNeedle(p, g, bx, by, ca, sa, L); else emitLeaf(p, g, bx, by, ca, sa, L, ws);
    }
    for (const [key, p] of full) {
      const line = key.endsWith("|");
      const col = line ? key.slice(0, -1) : key;
      if (line) { c.strokeStyle = col; c.lineWidth = 1.2; c.stroke(p); }
      else this.paint(p, col, null, style);
    }
  }

  /** Las tarjetas que flotan delante de una hoja suelta en (x, y, z), o null si ninguna la tapa. */
  private behind(x: number, y: number, z: number, len: number): Box[] | null {
    let out: Box[] | null = null;
    for (const b of this.floating) {
      if (z >= b.back! || x < b.x - len || x > b.x + b.w + len || y < b.y - len || y > b.y + b.h + len) continue;
      (out ??= []).push(b);
    }
    return out;
  }

  private paint(p: Path2D, color: string, g: LeafGeom | null, style: Style) {
    const c = this.ctx;
    if (g?.line || style === "ink") {
      c.strokeStyle = color;
      c.lineWidth = 1;
      c.stroke(p);
    } else {
      c.fillStyle = color;
      c.fill(p);
    }
  }
}

/** Cuánto del grosor final tiene un segmento en este momento del crecimiento. */
function growth(g: number, birth: number) {
  return 0.35 + 0.65 * Math.min(1, Math.max(0, (g - birth) / 0.45));
}

/** Una semilla que sale del esqueleto: la misma planta da la misma corteza. */
function skeletonSeed(sk: PlantView["sk"]) {
  let h = sk.count * 2654435761;
  for (let i = 0; i < Math.min(sk.count, 16); i++) h = Math.imul(h ^ Math.round(sk.x[i] * 16 + sk.y[i] * 7), 0x9e3779b1);
  return h >>> 0;
}

const dryCache = new Map<string, string>();
function dried(c: string, dry: string, t: number) {
  const k = c + dry + t;
  let v = dryCache.get(k);
  if (!v) dryCache.set(k, (v = mix(c, dry, t)));
  return v;
}

function circle(p: Path2D, x: number, y: number, r: number) {
  p.moveTo(x + r, y);
  p.arc(x, y, r, 0, Math.PI * 2);
}

/** Un pétalo: un óvalo de largo L y ancho W desde (bx, by), con ángulo a. */
function petal(p: Path2D, bx: number, by: number, a: number, L: number, W: number) {
  const dx = Math.cos(a), dy = Math.sin(a);
  const nx = -dy, ny = dx;
  const X = (u: number, v: number) => bx + dx * u * L + nx * v * W;
  const Y = (u: number, v: number) => by + dy * u * L + ny * v * W;
  p.moveTo(bx, by);
  p.quadraticCurveTo(X(0.5, 1), Y(0.5, 1), X(1, 0), Y(1, 0));
  p.quadraticCurveTo(X(0.5, -1), Y(0.5, -1), bx, by);
}
