/* Una vista: un elemento de la página que es una ventana a un escenario propio, con zoom.
 *
 * Las plantas de una vista no crecen sobre el DOM: viven en un escenario lejos del contenido de la
 * página (sus coordenadas son las de siempre, px de página, pero en una región donde no hay nada),
 * con un piso propio, a la escala de la página (1 px del escenario es 1 px de página a zoom 1). El
 * dibujo 3D las trae al rectángulo del elemento con una cámara de frente: el centro del elemento
 * mira al centro del escenario y el piso queda a `floor` px del borde de abajo. Lo que no cabe se
 * sale de la vista y no se ve: la escala se mantiene sin achicar la planta ni agrandar el elemento.
 *
 * Con `contain`, los bordes del elemento (a la escala del zoom) son paredes del escenario: la
 * planta los esquiva y choca con ellos, como con un div.
 *
 * La vista se puede mover (`pan`, en px del escenario): con `drag`, arrastrando dentro del
 * elemento, hasta donde haga falta para ver las plantas enteras y sin bajar del piso; doble clic la
 * vuelve a centrar. Los ganchos y las paredes no se mueven con ella: son del escenario.
 *
 * Con `wheel`, la rueda (y el pellizco, en el trackpad o con dos dedos) acerca y aleja de forma
 * continua, entre `minScale` y `maxScale`, alrededor del puntero: lo que está bajo él se queda ahí.
 *
 * Solo en 3D: con el dibujo 2D, las plantas de una vista no se dibujan.
 */

import type { Box } from "./core/geom";
import type { Tracked } from "./dom";

export interface ViewOptions {
  /** Cuántos px de pantalla mide un px del escenario (el zoom). Por omisión, 1. */
  scale?: number;
  /** A cuántos px de pantalla del borde de abajo del elemento queda el piso. Por omisión, 0. */
  floor?: number;
  /** Si los bordes del elemento son paredes con las que las plantas chocan. Por omisión, no: lo que no cabe se sale de la vista. */
  contain?: boolean;
  /** Si se mueve arrastrando dentro del elemento (y se centra con doble clic). Por omisión, no. */
  drag?: boolean;
  /** Si la rueda y el pellizco (del trackpad o con dos dedos) cambian el zoom, alrededor del puntero. Por omisión, no. */
  wheel?: boolean;
  /** El zoom más chico y el más grande: los de `setScale`, la rueda y el pellizco. Por omisión, 0,05 y 16. */
  minScale?: number;
  maxScale?: number;
  /** Se llama cada vez que la vista se mueve o cambia de zoom (para mover lo que la página dibuja encima). */
  onChange?: (v: View) => void;
}

/** Un ancla del escenario: el piso, un gancho o una pared. Se porta como un elemento seguido. */
export interface ViewAnchor extends Tracked {
  readonly view: View;
}

/** Ancho del piso del escenario, px: más que cualquier planta. */
const FLOOR_W = 12000;
/** Dónde empiezan los escenarios: lejos a la izquierda de la página, donde no hay contenido. */
const STAGE_X0 = -40000, STAGE_DX = -16000, STAGE_Y = 8000;

let views = 0;

export class View {
  readonly el: Element;
  scale: number;
  floor: number;
  contain: boolean;
  /** El centro del escenario: x, y la del piso (px de página). */
  readonly x: number;
  readonly y: number;
  /** El piso, donde nace lo que se planta en la vista. */
  readonly ground: ViewAnchor;
  /** Lo que mide el elemento ahora (px de pantalla) y dónde está en la ventana. */
  rect = { x: 0, y: 0, w: 0, h: 0 };
  visible = false;
  /** Cuánto se movió la vista, en px del escenario (positivo: mira más a la derecha y más abajo). */
  pan = { x: 0, y: 0 };
  /** Lo que ocupan sus plantas (lo actualiza el jardín): hasta dónde se puede mover la vista. */
  extent: Box | null = null;
  drag: boolean;
  wheel: boolean;
  minScale: number;
  maxScale: number;
  onChange: ((v: View) => void) | null;
  private hooks: { a: ViewAnchor; top: number; w: number }[] = [];
  private walls: Box[] = [];
  private key = "";
  private off: (() => void) | null = null;

  constructor(el: Element, o: ViewOptions = {}) {
    this.el = el;
    this.minScale = Math.max(0.01, o.minScale ?? 0.05);
    this.maxScale = Math.max(this.minScale, o.maxScale ?? 16);
    this.scale = this.clampScale(o.scale ?? 1);
    this.floor = o.floor ?? 0;
    this.contain = o.contain ?? false;
    this.drag = o.drag ?? false;
    this.wheel = o.wheel ?? false;
    this.onChange = o.onChange ?? null;
    this.x = STAGE_X0 + STAGE_DX * views++;
    this.y = STAGE_Y;
    this.ground = this.anchor({ x: this.x - FLOOR_W / 2, y: this.y, w: FLOOR_W, h: 400 });
    this.listen();
  }

  /** Cambia el zoom (alrededor del centro de la vista). Lo que cuelga de un gancho lo sigue; con `contain`, las paredes se mueven. */
  setScale(k: number) {
    this.scale = this.clampScale(k);
    this.clampPan();
    this.onChange?.(this);
  }

  /**
   * Cambia el zoom dejando quieto el punto (sx, sy) de la ventana: lo que estaba bajo el puntero
   * sigue bajo él, dentro de lo que se puede mover la vista (si la planta cabe entera, vuelve al centro).
   */
  zoomAt(k: number, sx: number, sy: number) {
    const [x, y] = this.toStage(sx, sy);
    this.scale = this.clampScale(k);
    const [x2, y2] = this.toScreen(x, y);
    this.pan.x -= (sx - x2) / this.scale;
    this.pan.y -= (sy - y2) / this.scale;
    this.clampPan();
    this.onChange?.(this);
  }

  private clampScale(k: number) {
    return Math.max(this.minScale, Math.min(this.maxScale, k));
  }

  /** Mueve la vista `dx`, `dy` px de pantalla, como si se arrastrara lo que se ve (dentro de lo que ocupan sus plantas). */
  panBy(dx: number, dy: number) {
    this.pan.x -= dx / this.scale;
    this.pan.y -= dy / this.scale;
    this.clampPan();
    this.onChange?.(this);
  }

  /** Vuelve a centrarla: el centro del escenario al centro del elemento y el piso en su lugar. */
  resetPan() {
    this.pan.x = 0; this.pan.y = 0;
    this.onChange?.(this);
  }

  /** Deja de escuchar el puntero. */
  destroy() {
    this.off?.();
    this.off = null;
  }

  /**
   * Lo que se puede mover: lo justo para ver entera cada planta (con un margen), y nunca más abajo
   * del piso; si ya se ve entera, nada.
   */
  private clampPan() {
    const e = this.extent, k = this.scale, r = this.rect;
    if (!e || r.w <= 0) { this.pan.x = 0; this.pan.y = Math.min(0, this.pan.y); return; }
    const m = 24 / k, hw = r.w / (2 * k);
    const x0 = Math.min(0, e.x - m - (this.x - hw)), x1 = Math.max(0, e.x + e.w + m - (this.x + hw));
    // arriba: la copa entera a la vista; abajo, no más que el piso en su lugar
    const y0 = Math.min(0, e.y - m - (this.y - (r.h - this.floor) / k));
    this.pan.x = Math.max(x0, Math.min(x1, this.pan.x));
    this.pan.y = Math.max(y0, Math.min(0, this.pan.y));
  }

  private listen() {
    const el = this.el as HTMLElement;
    if (typeof el.addEventListener !== "function") return;
    // lo que está apoyado: con un dedo (o el ratón) se arrastra; con dos, si hay `wheel`, se
    // pellizca (el zoom sigue la distancia entre ellos, y la vista, su punto medio)
    const pts = new Map<number, { x: number; y: number }>();
    const pair = () => {
      const [a, b] = [...pts.values()];
      return { d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    };
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const ok = pts.size === 0 ? this.drag : pts.size === 1 && this.wheel && e.pointerType === "touch";
      if (!ok) return;
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      el.setPointerCapture?.(e.pointerId);
      el.classList.add("arrastrando");
      e.preventDefault();
    };
    const move = (e: PointerEvent) => {
      const p = pts.get(e.pointerId);
      if (!p) return;
      if (pts.size === 1) {
        this.panBy(e.clientX - p.x, e.clientY - p.y);
        p.x = e.clientX; p.y = e.clientY;
        return;
      }
      const a = pair();
      p.x = e.clientX; p.y = e.clientY;
      const b = pair();
      // lo que estaba bajo el punto medio sigue bajo él, adonde se movió
      this.zoomAt((this.scale * b.d) / a.d, a.x, a.y);
      this.panBy(b.x - a.x, b.y - a.y);
    };
    const up = (e: PointerEvent) => {
      if (!pts.delete(e.pointerId)) return;
      if (pts.size === 0) el.classList.remove("arrastrando");
    };
    const dbl = () => { if (this.drag) this.resetPan(); };
    // la rueda: un paso de ratón (~100 px) es un 16 % de zoom; el pellizco del trackpad llega como
    // rueda con Ctrl, en pasos chicos, y va más rápido
    const wheel = (e: WheelEvent) => {
      if (!this.wheel) return;
      e.preventDefault();
      const d = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
      this.zoomAt(this.scale * Math.exp(-d * (e.ctrlKey ? 0.01 : 0.0015)), e.clientX, e.clientY);
    };
    // Safari no manda el pellizco del trackpad como rueda sino como gesto, con la escala desde que
    // empezó; en el teléfono manda los dos (el gesto y los dedos): ahí valen los dedos
    let k0 = 1;
    type Gesture = UIEvent & { scale: number; clientX: number; clientY: number };
    const gstart = (e: Event) => { if (this.wheel) { e.preventDefault(); k0 = this.scale; } };
    const gchange = (e: Event) => {
      if (!this.wheel) return;
      e.preventDefault();
      if (pts.size > 1) return;
      const g = e as Gesture;
      this.zoomAt(k0 * g.scale, g.clientX, g.clientY);
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("dblclick", dbl);
    el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("gesturestart", gstart);
    el.addEventListener("gesturechange", gchange);
    this.off = () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("dblclick", dbl);
      el.removeEventListener("wheel", wheel);
      el.removeEventListener("gesturestart", gstart);
      el.removeEventListener("gesturechange", gchange);
    };
  }

  /**
   * Un gancho para colgar (`edge: "bottom"`): una viga de `w` px de pantalla de ancho a `top` px
   * de pantalla del borde de arriba del elemento. Sigue al borde con el zoom: la planta colgada se
   * corre con él, sin volver a crecer.
   */
  hook(top = 0, w = 200): ViewAnchor {
    const a = this.anchor({ x: 0, y: 0, w: 1, h: 1 });
    this.hooks.push({ a, top, w });
    this.place();
    return a;
  }

  /** De px del escenario a px de la ventana (con la vista movida `pan`). */
  toScreen(x: number, y: number): [number, number] {
    const r = this.rect, k = this.scale;
    return [r.x + r.w / 2 + (x - this.x - this.pan.x) * k, r.y + r.h - this.floor + (y - this.y - this.pan.y) * k];
  }

  /** De px de la ventana a px del escenario. */
  toStage(sx: number, sy: number): [number, number] {
    const r = this.rect, k = this.scale;
    return [this.x + this.pan.x + (sx - r.x - r.w / 2) / k, this.y + this.pan.y + (sy - (r.y + r.h - this.floor)) / k];
  }

  /** Hasta dónde puede crecer una planta del escenario (lo que para las de la página es la página). */
  get bounds(): Box {
    return { x: this.x - FLOOR_W / 2, y: this.y - 20000, w: FLOOR_W, h: 20400 };
  }

  /**
   * Relee el elemento y acomoda ganchos y paredes. Devuelve los sólidos del escenario (el piso, los
   * ganchos y, con `contain`, las paredes) y si cambió algo que obliga a las plantas a volver a
   * crecer (las paredes).
   */
  update(): { solids: (Box & { ref: Tracked })[]; changed: boolean } {
    const alive = this.el.isConnected;
    const r = alive ? this.el.getBoundingClientRect() : null;
    this.rect = r ? { x: r.left, y: r.top, w: r.width, h: r.height } : { x: 0, y: 0, w: 0, h: 0 };
    this.visible = !!r && r.width > 0 && r.height > 0;
    for (const a of [this.ground, ...this.hooks.map((h) => h.a)]) { a.alive = alive; a.visible = this.visible; }
    this.place();
    const solids: (Box & { ref: Tracked })[] = [{ x: this.ground.x, y: this.ground.y, w: this.ground.w, h: this.ground.h, ref: this.ground }];
    // un gancho es sólido solo si algo cuelga de él: si no, un árbol se apartaría de una viga que no se ve
    for (const h of this.hooks) if (h.a.anchors > 0) solids.push({ x: h.a.x, y: h.a.y, w: h.a.w, h: h.a.h, ref: h.a });
    let changed = false;
    if (this.contain && this.visible) {
      const k = this.scale, L = this.x - this.rect.w / (2 * k), R = this.x + this.rect.w / (2 * k), T = this.y - (this.rect.h - this.floor) / k;
      const key = `${Math.round(L)},${Math.round(R)},${Math.round(T)}`;
      if (key !== this.key) { this.key = key; changed = true; }
      this.walls = [
        { x: L - 2000, y: T - 2000, w: 2000, h: this.y - T + 2400 },
        { x: R, y: T - 2000, w: 2000, h: this.y - T + 2400 },
        { x: L - 2000, y: T - 2000, w: R - L + 4000, h: 2000 },
      ];
      for (const w of this.walls) solids.push({ ...w, ref: this.ground });
    } else if (this.key) { this.key = ""; this.walls = []; changed = true; }
    return { solids, changed };
  }

  private place() {
    const k = this.scale, top = this.y - (this.rect.h - this.floor) / k;
    for (const h of this.hooks) {
      const w = h.w / k, x = this.x - w / 2, y = top + h.top / k, hh = 6 / k;
      const a = h.a;
      a.dx = x - a.x; a.dy = y - a.y;
      a.x = x; a.y = y; a.w = w; a.h = hh;
    }
  }

  private anchor(b: Box): ViewAnchor {
    return {
      el: this.el, view: this, x: b.x, y: b.y, w: b.w, h: b.h, dx: 0, dy: 0, alive: true, visible: true,
      solid: true, letters: false, glyphs: null, glyphKey: "", anchors: 0, back: 0,
    };
  }
}
