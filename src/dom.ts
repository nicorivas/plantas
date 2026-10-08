/* El mundo tal como lo ve el jardín: los elementos del DOM convertidos en cajas.
 *
 * Las coordenadas son de página (getBoundingClientRect más el scroll). Así el scroll no
 * mueve nada en el mundo: las plantas y las hojas caídas viven pegadas al contenido, y
 * el lienzo solo se traslada al dibujar.
 *
 * Las cajas se releen en cada cuadro. Es barato con decenas de elementos y es lo único
 * que atrapa todo: un hover que levanta una tarjeta, una transición de CSS, un acordeón
 * que se abre. Ningún observador avisa de un transform.
 *
 * En 3D un sólido es un prisma hacia quien mira: su caja en (x, y) y, en z, desde su cara de
 * atrás hasta la cámara. Lo normal es que esa cara esté en la pared (z = 0). Una tarjeta que
 * flota la declara con `data-depth="60"`: deja 60 px de hueco entre ella y la pared, por donde
 * pueden pasar ramas y hojas (ver DEPTH_ATTR). Su cara de adelante, la que recibe sombras, está
 * en `depth + grosor` (`data-thickness`, o `cardThickness` del jardín: 4 px).
 */

import type { Box } from "./core/geom";

/** El atributo de una tarjeta que flota: px de hueco entre ella y la pared. */
export const DEPTH_ATTR = "data-depth";
/** Su grosor, en px: dónde queda su cara de adelante. */
export const THICKNESS_ATTR = "data-thickness";

export interface Tracked {
  el: Element;
  /** Caja actual en píxeles de página. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Cuánto se movió desde el cuadro anterior. */
  dx: number;
  dy: number;
  alive: boolean;
  visible: boolean;
  /** Si las plantas lo esquivan y las hojas chocan con él. */
  solid: boolean;
  /** Si se choca letra por letra en vez de con la caja entera. */
  letters: boolean;
  /** Cajas de tinta de cada letra, relativas a (x, y): [x, y, w, h] por letra. */
  glyphs: Float32Array | null;
  /** Tamaño del elemento cuando se midieron las letras: si cambia, se vuelven a medir. */
  glyphKey: string;
  /** Cuántas plantas lo usan de ancla. */
  anchors: number;
  /** Cara de atrás del prisma, en z (px desde la pared): `data-depth`, 0 si no flota. */
  back?: number;
  /** Cara de adelante: `back` más su grosor. Sin flotar, el grosor por omisión. */
  front?: number;
}

/** Una caja sólida y de dónde viene: las hojas que aterrizan necesitan saber sobre qué. */
export interface Solid extends Box {
  ref: Tracked;
  /** Índice de letra, -1 si es el elemento entero, -2 si es algo que el elemento sostiene (un macetero). */
  glyph: number;
  /** Con glyph -2: el tramo de borde que sostiene, relativo a ref.x (inicio, ancho). */
  span?: [number, number];
}

export type ElementQuery = string | Element | ArrayLike<Element> | null | undefined;

export interface WorldOptions {
  /** Lo que las plantas esquivan y contra lo que chocan las hojas. */
  solids?: ElementQuery;
  /** Elementos cuyo texto choca letra por letra (un titular). */
  letters?: ElementQuery;
  /** Grosor de una tarjeta que no dice el suyo, en px. */
  thickness?: number;
}

export class DomWorld {
  readonly tracked = new Map<Element, Tracked>();
  solids: Solid[] = [];
  scrollX = 0;
  scrollY = 0;
  viewW = 0;
  viewH = 0;
  docW = 0;
  docH = 0;
  /** Cambia cuando cambia el conjunto de elementos sólidos o su geometría. */
  layoutVersion = 0;
  private dirty = true;
  private mo: MutationObserver | null = null;
  private lastSignature = "";
  private measureCtx: CanvasRenderingContext2D | null = null;
  private onFonts = () => this.remeasureGlyphs();

  constructor(private opts: WorldOptions) {
    if (typeof MutationObserver !== "undefined") {
      this.mo = new MutationObserver((records) => {
        for (const r of records) {
          // las mutaciones de nuestro propio lienzo no cuentan
          if (r.target instanceof HTMLCanvasElement) continue;
          this.dirty = true;
          // si cambió el texto de un elemento que choca letra por letra (un titular
          // editable), hay que volver a medir sus letras aunque no haya cambiado de tamaño
          const el = r.target.nodeType === 3 ? r.target.parentElement : (r.target as Element);
          if (el) for (const t of this.tracked.values()) if (t.letters && t.el.contains(el)) t.glyphKey = "";
        }
      });
      this.mo.observe(document.documentElement, {
        childList: true, subtree: true, characterData: true,
        attributes: true, attributeFilter: ["class", "data-solid", "data-letters", "style", "hidden", DEPTH_ATTR, THICKNESS_ATTR],
      });
    }
    document.fonts?.addEventListener?.("loadingdone", this.onFonts);
    document.fonts?.ready?.then(this.onFonts);
  }

  destroy() {
    this.mo?.disconnect();
    document.fonts?.removeEventListener?.("loadingdone", this.onFonts);
  }

  /** Empieza a seguir un elemento (para anclar una planta). */
  track(el: Element): Tracked {
    let t = this.tracked.get(el);
    if (!t) {
      t = {
        el, x: 0, y: 0, w: 0, h: 0, dx: 0, dy: 0, alive: true, visible: false,
        solid: false, letters: false, glyphs: null, glyphKey: "", anchors: 0,
      };
      this.tracked.set(el, t);
      this.read(t, true);
    }
    return t;
  }

  invalidate() {
    this.dirty = true;
  }

  /**
   * Solo el scroll: para un cuadro que no avanzó la física (una pantalla de 120 Hz con pasos de
   * 1/60 s dibuja la mitad de sus cuadros sin `update`), así el dibujo calza con la página.
   */
  syncScroll() {
    this.scrollX = window.scrollX;
    this.scrollY = window.scrollY;
  }

  /** Relee scroll, viewport y cada caja. Se llama en cada paso de la física. */
  update() {
    if (this.dirty) this.select();
    const de = document.documentElement;
    this.scrollX = window.scrollX;
    this.scrollY = window.scrollY;
    this.viewW = de.clientWidth;
    this.viewH = window.innerHeight;
    this.docW = Math.max(de.scrollWidth, this.viewW);
    this.docH = Math.max(de.scrollHeight, this.viewH);

    const solids: Solid[] = [];
    let sig = "";
    for (const t of this.tracked.values()) {
      this.read(t, false);
      if (!t.solid || !t.alive || !t.visible) continue;
      const back = t.back ?? 0;
      if (t.letters && t.glyphs) {
        const g = t.glyphs;
        for (let k = 0; k < g.length; k += 4) solids.push({ x: t.x + g[k], y: t.y + g[k + 1], w: g[k + 2], h: g[k + 3], back, ref: t, glyph: k / 4 });
      } else {
        solids.push({ x: t.x, y: t.y, w: t.w, h: t.h, back, ref: t, glyph: -1 });
      }
      sig += `${Math.round(t.x)},${Math.round(t.y)},${Math.round(t.w)},${Math.round(t.h)},${back};`;
    }
    this.solids = solids;
    if (sig !== this.lastSignature) { this.lastSignature = sig; this.layoutVersion++; }
  }

  private read(t: Tracked, first: boolean) {
    const el = t.el;
    if (!el.isConnected) { t.alive = false; t.visible = false; return; }
    const r = el.getBoundingClientRect();
    const x = r.left + window.scrollX, y = r.top + window.scrollY;
    t.dx = first ? 0 : x - t.x;
    t.dy = first ? 0 : y - t.y;
    t.x = x; t.y = y; t.w = r.width; t.h = r.height;
    t.visible = r.width > 0 && r.height > 0;
    // el hueco detrás y el grosor: se leen en cada cuadro porque cambiarlos no mueve la caja
    const depth = parseFloat(el.getAttribute(DEPTH_ATTR) ?? "");
    const thick = parseFloat(el.getAttribute(THICKNESS_ATTR) ?? "");
    t.back = depth > 0 ? depth : 0;
    t.front = t.back + (thick >= 0 ? thick : this.opts.thickness ?? 4);
    if (t.letters) {
      const key = `${Math.round(r.width * 4)}x${Math.round(r.height * 4)}`;
      if (key !== t.glyphKey) this.measureGlyphs(t, key);
    }
  }

  /** Vuelve a consultar los selectores: elementos nuevos, borrados o que cambiaron de clase. */
  private select() {
    this.dirty = false;
    const solid = new Set(resolve(this.opts.solids));
    const letters = new Set(resolve(this.opts.letters));
    for (const el of letters) solid.add(el);
    for (const [el, t] of this.tracked) {
      if (!el.isConnected && t.anchors === 0) { this.tracked.delete(el); continue; }
      t.solid = solid.has(el);
      const wasLetters = t.letters;
      t.letters = letters.has(el);
      if (t.letters !== wasLetters) t.glyphKey = "";
      if (!t.solid && t.anchors === 0) this.tracked.delete(el);
    }
    for (const el of solid) {
      const t = this.track(el);
      t.solid = true;
      t.letters = letters.has(el);
    }
  }

  private remeasureGlyphs() {
    for (const t of this.tracked.values()) t.glyphKey = "";
  }

  /**
   * Mide la caja de TINTA de cada letra, no la de su línea. Un Range sobre un carácter
   * da la caja de la línea con el kerning aplicado; dentro de ella, measureText del
   * mismo carácter con la misma fuente da dónde empieza y termina el trazo. Con eso
   * una hoja se apoya sobre la n más abajo que sobre la h, que es lo que se ve.
   */
  private measureGlyphs(t: Tracked, key: string) {
    t.glyphKey = key;
    const out: number[] = [];
    const ctx = (this.measureCtx ??= document.createElement("canvas").getContext("2d"));
    const walker = document.createTreeWalker(t.el, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    const r0 = t.el.getBoundingClientRect();
    for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
      const text = node.data;
      const parent = node.parentElement;
      if (!parent) continue;
      const cs = getComputedStyle(parent);
      if (ctx) ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const upper = cs.textTransform === "uppercase", lower = cs.textTransform === "lowercase";
      for (let i = 0; i < text.length; ) {
        const cp = text.codePointAt(i)!;
        const len = cp > 0xffff ? 2 : 1;
        let ch = text.slice(i, i + len);
        range.setStart(node, i);
        range.setEnd(node, i + len);
        i += len;
        if (/\s/.test(ch)) continue;
        const rr = range.getBoundingClientRect();
        if (rr.width <= 0 || rr.height <= 0) continue;
        let gx = rr.left, gy = rr.top, gw = rr.width, gh = rr.height;
        if (ctx) {
          if (upper) ch = ch.toUpperCase(); else if (lower) ch = ch.toLowerCase();
          const m = ctx.measureText(ch);
          if (m.actualBoundingBoxAscent !== undefined && m.fontBoundingBoxAscent !== undefined) {
            const fa = m.fontBoundingBoxAscent, fd = m.fontBoundingBoxDescent;
            const base = rr.top + (rr.height - (fa + fd)) / 2 + fa;
            const top = base - m.actualBoundingBoxAscent, bot = base + m.actualBoundingBoxDescent;
            const left = rr.left - m.actualBoundingBoxLeft, right = rr.left + m.actualBoundingBoxRight;
            if (bot > top && right > left) { gx = left; gy = top; gw = right - left; gh = bot - top; }
          }
        }
        out.push(gx - r0.left, gy - r0.top, gw, gh);
      }
    }
    range.detach?.();
    t.glyphs = Float32Array.from(out);
  }
}

export function resolve(q: ElementQuery): Element[] {
  if (!q) return [];
  if (typeof q === "string") return Array.from(document.querySelectorAll(q));
  if (q instanceof Element) return [q];
  return Array.from(q);
}
