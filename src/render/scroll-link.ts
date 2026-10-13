/* El lienzo va con la página.
 *
 * Un lienzo fijo en la ventana, dibujado en cada cuadro con el scroll de ese cuadro, llega tarde: el
 * navegador mueve la página en otro hilo, sin esperar a que se dibuje el cuadro, y las plantas
 * quedaban uno o dos cuadros atrás del DOM al hacer scroll, y después se ajustaban.
 *
 * Ahora el lienzo cubre un tramo de la página (la ventana y un margen arriba y abajo) y está fijo
 * con `top` donde empieza el tramo; una animación ligada al scroll (`ScrollTimeline`) lo corre
 * `-scroll` en el mismo hilo que mueve la página. Entre un cuadro y el siguiente el lienzo va con el
 * DOM, y el margen cubre lo que la página alcanzó a moverse. Cada cuadro se dibuja el tramo de su
 * scroll y se corre `top` con él, juntos. Al ser fijo, no agranda la página aunque el tramo pase de
 * su fin.
 *
 * Sin `ScrollTimeline` (o sin DOM), como antes: fijo en la ventana, sin margen.
 */

/** El margen arriba y abajo de la ventana, px: lo que la página se mueve en uno o dos cuadros de un scroll rápido. */
const MARGIN = 240;

/** Si el lienzo puede ir con la página en este navegador. */
export const canLink = (): boolean =>
  typeof window !== "undefined" && typeof ScrollTimeline === "function" && typeof Element.prototype.animate === "function";

/**
 * El tramo de la página que dibuja el lienzo (px de página, y desde arriba): con el lienzo atado, la
 * ventana y un margen arriba y abajo, dentro de la página; si no, la ventana.
 */
export function scrollArea(scrollY: number, viewH: number, docH: number, linked: boolean): { y: number; h: number } {
  if (!linked) return { y: scrollY, h: viewH };
  const m = Math.round(Math.min(MARGIN, viewH / 3)), h = viewH + 2 * m;
  return { y: Math.max(0, Math.min(scrollY - m, docH - h)), h };
}

/** Ata un lienzo fijo al scroll de la página (ver arriba). */
export class ScrollLink {
  readonly linked: boolean;
  private anim: Animation | null = null;
  private max = -1;
  private top = NaN;

  constructor(private el: HTMLElement) {
    this.linked = canLink();
  }

  /** Pone el lienzo donde empieza su tramo (`y`, px de página). Sin atar, no hace nada. */
  place(y: number) {
    if (!this.linked) return;
    const se = document.scrollingElement ?? document.documentElement;
    const max = Math.max(0, se.scrollHeight - se.clientHeight);
    if (max !== this.max) {
      this.max = max;
      // de 0 a −max a lo largo de todo el scroll: el lienzo se corre lo que se movió la página
      const frames = [{ transform: "translateY(0px)" }, { transform: `translateY(${-max}px)` }];
      if (this.anim) (this.anim.effect as KeyframeEffect).setKeyframes(frames);
      else this.anim = this.el.animate(frames, { timeline: new ScrollTimeline({ source: se, axis: "block" }), fill: "both", easing: "linear" });
    }
    if (y !== this.top) { this.top = y; this.el.style.top = y + "px"; }
  }

  destroy() {
    this.anim?.cancel();
    this.anim = null;
  }
}
