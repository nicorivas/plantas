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
  private hooks: { a: ViewAnchor; top: number; w: number }[] = [];
  private walls: Box[] = [];
  private key = "";

  constructor(el: Element, o: ViewOptions = {}) {
    this.el = el;
    this.scale = Math.max(0.01, o.scale ?? 1);
    this.floor = o.floor ?? 0;
    this.contain = o.contain ?? false;
    this.x = STAGE_X0 + STAGE_DX * views++;
    this.y = STAGE_Y;
    this.ground = this.anchor({ x: this.x - FLOOR_W / 2, y: this.y, w: FLOOR_W, h: 400 });
  }

  /** Cambia el zoom. Lo que cuelga de un gancho lo sigue; con `contain`, las paredes se mueven. */
  setScale(k: number) {
    this.scale = Math.max(0.01, k);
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

  /** De px del escenario a px de la ventana. */
  toScreen(x: number, y: number): [number, number] {
    const r = this.rect, k = this.scale;
    return [r.x + r.w / 2 + (x - this.x) * k, r.y + r.h - this.floor + (y - this.y) * k];
  }

  /** De px de la ventana a px del escenario. */
  toStage(sx: number, sy: number): [number, number] {
    const r = this.rect, k = this.scale;
    return [this.x + (sx - r.x - r.w / 2) / k, this.y + (sy - (r.y + r.h - this.floor)) / k];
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
