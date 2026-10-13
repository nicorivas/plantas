/* El jardín: lo único que toca quien usa la librería.
 *
 *   const g = new Garden({ solids: ".card, h1, footer" });
 *   g.plant(tree(), { on: "footer", at: 0.2 });
 *   g.plant(vine(), { on: ".card", edge: "top", at: 0.1 });
 *
 * Arma el lienzo, sigue el DOM, mueve el viento y el puntero, y en cada cuadro avanza la
 * física de cada planta y la dibuja.
 */

import { type Circle, penetration3 } from "./core/geom";
import { hashSeed } from "./core/rng";
import { clusterProbes } from "./species/twigs";
import { flowerProbes } from "./flowers/probes";
import { DomWorld, type ElementQuery, resolve } from "./dom";
import { DEFAULT_FALL, type FallParams, FallingLeaves } from "./physics/leaves";
import { Wind, type WindOptions } from "./physics/wind";
import { Plant, type Placement, potDepth } from "./plant";
import { View, type ViewAnchor, type ViewOptions } from "./view";
import { Renderer, type Style } from "./render/canvas";
import { type PlantFrame, Renderer3D, webgl2Available } from "./render3d/renderer3d";
import type { LeafLook3D } from "./render3d/leaves3d";
import type { PlantView, PotView } from "./plant";
import { latte, mocha } from "./render/palette";
import { scrollArea } from "./render/scroll-link";
import type { Palette, Species } from "./species/types";

export interface GardenOptions {
  /**
   * Lo que las plantas esquivan y contra lo que chocan las hojas. Por omisión, `[data-solid]`.
   * Un sólido con `data-depth="60"` flota 60 px delante de la pared: las plantas pueden pasar
   * por detrás.
   */
  solids?: ElementQuery;
  /** Grosor de una tarjeta que flota y no dice el suyo (`data-thickness`), en px. Por omisión, 4. */
  cardThickness?: number;
  /** Elementos cuyo texto choca letra por letra. Por omisión, `[data-letters]`. */
  letters?: ElementQuery;
  wind?: WindOptions;
  /** "mocha" (oscura), "latte" (clara) o una paleta propia. */
  palette?: Palette | "mocha" | "latte";
  /** "flat" rellena con color plano; "ink" dibuja solo el contorno. */
  style?: Style;
  /**
   * Cómo se dibuja: "3d" (WebGL2 con three.js: luz, sombras, ramas en volumen) o "2d" (Canvas2D,
   * la proyección). Por omisión, 3D si hay WebGL2. El estilo "ink" se dibuja siempre en 2D.
   */
  renderer?: "2d" | "3d";
  /** En 3D: el aspecto de las hojas de una planta (doblez, curvatura, contraluz, redondez). */
  look3D?: (v: PlantView) => Partial<LeafLook3D> | undefined;
  /** En 3D: texeles por lado del mapa de sombras. Por omisión, 2048. */
  shadowMap?: number;
  /**
   * En 3D: la intensidad de la sombra de las plantas sobre la página. 1 (por omisión) es la de la
   * paleta, discreta; 0,5 la mitad; 0 la apaga (y se ahorra la pasada de sombras).
   */
  shadow?: number;
  /** z-index del lienzo. Por omisión, 5: delante del contenido. */
  zIndex?: number;
  /**
   * Si el puntero empuja las plantas y levanta las hojas caídas, y con qué fuerza: true
   * (o 1) es un roce suave; 2 lo duplica; false o 0 lo apaga.
   */
  pointer?: boolean | number;
  /** Si un clic sacude la planta y suelta hojas. */
  shake?: boolean;
  /** Si el scroll agita el viento, y cuánto. 0 lo apaga. */
  scrollWind?: number;
  /** Si las hojas que caen se apoyan en el fondo de la página. */
  floor?: boolean;
  fall?: Partial<FallParams>;
  seed?: number;
  /** Con prefers-reduced-motion, viento suave y nada que caiga. Por omisión, sí. */
  respectReducedMotion?: boolean;
  /** Arranca solo. Por omisión, sí. */
  autostart?: boolean;
}

export interface GardenStats {
  plants: number;
  nodes: number;
  leaves: number;
  falling: number;
  resting: number;
  solids: number;
  /** Milisegundos del último cuadro: física y dibujo (la CPU). */
  frameMs: number;
  /** Con qué se dibuja. */
  renderer: "2d" | "3d";
  /** En 3D: milisegundos de GPU del último cuadro medido (-1 si no se puede medir). */
  gpuMs?: number;
  /** En 3D: llamadas de dibujo del último cuadro (con la pasada de sombras). */
  drawCalls?: number;
  /** En 3D: plantas dibujadas en 2D porque el 3D aún no sabe dibujarlas. */
  fallback?: number;
  /** Hojas de los racimos de los árboles (solo las dibuja el 3D; no están en `leaves`). */
  clusterLeaves: number;
}

/** Cuánto se mete cada cosa en los sólidos, medido en 3D: en el prisma de cada uno. */
export interface Penetration {
  /** La mayor penetración de un nodo de rama en un sólido, en px. */
  branches: number;
  /** La mayor penetración de una hoja colgada (punta, medio, lo más ancho de cada lado y, en las grandes, el contorno). */
  leaves: number;
  /** La mayor penetración del centro de una hoja suelta. */
  falling: number;
  /** La mayor penetración de una pieza de una flor (sépalo, pétalo, estambre: la base, el medio y la punta, al centro y en los bordes). */
  flowers: number;
}

const DT = 1 / 60;

export class Garden {
  readonly world: DomWorld;
  readonly wind: Wind;
  readonly falling: FallingLeaves;
  readonly plants: Plant[] = [];
  palette: Palette;
  style: Style;
  private renderer: Renderer | null = null;
  private r3: Renderer3D | null = null;
  /** Lo que el renderizador 3D no debe desarmar: lo de las plantas vivas, se vean o no. */
  private keep = new Set<object>();
  private side: { el: Element; plant: Plant } | null = null;
  private views: View[] = [];
  private top: { el: Element; plant: Plant } | null = null;
  private opts: GardenOptions;
  private time = 0;
  private acc = 0;
  private last = 0;
  private raf = 0;
  private running = false;
  private frameMs = 0;
  private reduced = false;
  private lastScroll = 0;
  private pointer = { x: 0, y: 0, vx: 0, vy: 0, active: false, cx: 0, cy: 0, t: 0 };
  /** El puntero no es un obstáculo para las plantas, solo las empuja: no hay círculos. */
  private circles: Circle[] = [];
  private pointerGain = 1;
  private handlers: [EventTarget, string, EventListener][] = [];

  constructor(opts: GardenOptions = {}) {
    this.opts = opts;
    this.world = new DomWorld({ solids: opts.solids ?? "[data-solid]", letters: opts.letters ?? "[data-letters]", thickness: opts.cardThickness });
    const seed = opts.seed ?? 1;
    this.wind = new Wind(hashSeed(seed, 99), opts.wind);
    this.falling = new FallingLeaves({ ...DEFAULT_FALL, ...opts.fall });
    this.palette = typeof opts.palette === "object" ? opts.palette : opts.palette === "latte" ? latte : mocha;
    this.style = opts.style ?? "flat";
    const want = opts.renderer ?? (webgl2Available() ? "3d" : "2d");
    if (want === "3d" && this.style !== "ink") {
      try {
        this.r3 = new Renderer3D({ zIndex: opts.zIndex ?? 5, shadowMap: opts.shadowMap, shadow: opts.shadow, look3D: opts.look3D });
      } catch {
        // sin contexto WebGL2 (bloqueado, perdido): el dibujo 2D
        this.r3 = null;
      }
    }
    if (!this.r3) this.renderer = new Renderer(opts.zIndex ?? 5);
    this.reduced = (opts.respectReducedMotion ?? true) && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (this.reduced) this.wind.strength *= 0.3;
    this.listen();
    if (opts.autostart ?? true) this.start();
  }

  /** Planta una especie en el borde de un elemento (o en una vista). Crece en el próximo cuadro. */
  plant(species: Species, placement: Placement): Plant {
    const on = placement.on;
    if (this.reduced) placement = { ...placement, growTime: 0 };
    const p = new Plant(species, placement, hashSeed(this.opts.seed ?? 1, this.plants.length + 1));
    if (on instanceof View || (typeof on === "object" && "view" in on && on.view instanceof View)) {
      // en el escenario de una vista: su piso o un ancla de ella
      const v = on instanceof View ? on : on.view;
      p.stage = v;
      p.anchor = on instanceof View ? v.ground : (on as ViewAnchor);
    } else {
      const el = typeof on === "string" ? resolve(on)[0] : on;
      if (!el) throw new Error(`no encuentro dónde plantar: ${String(on)}`);
      p.anchor = this.world.track(el as Element);
    }
    p.anchor.anchors++;
    this.plants.push(p);
    return p;
  }

  /**
   * Una vista: el elemento `el` pasa a ser una ventana con zoom a un escenario propio, donde crecen
   * las plantas que se plantan en ella (`plant(especie, { on: vista })`), a la escala de la página.
   * Lo que no cabe se sale de la vista; con `contain`, los bordes del elemento son paredes. Solo en
   * 3D (ver `view.ts`).
   */
  view(el: Element | string, o: ViewOptions = {}): View {
    const e = typeof el === "string" ? document.querySelector(el) : el;
    if (!e) throw new Error(`no encuentro la vista: ${String(el)}`);
    const v = new View(e, o);
    this.views.push(v);
    return v;
  }

  /** Quita una vista (sus plantas quedan sin dibujarse: sácalas con `remove`). */
  removeView(v: View) {
    const i = this.views.indexOf(v);
    if (i >= 0) this.views.splice(i, 1);
  }

  remove(p: Plant) {
    const i = this.plants.indexOf(p);
    if (i < 0) return;
    this.plants.splice(i, 1);
    p.removed = true;
    if (p.anchor) p.anchor.anchors--;
  }

  /**
   * Muestra la planta `plant` vista de costado dentro del elemento `el` (la pared a la izquierda,
   * quien mira a la derecha), escalada para caber: de frente no se ve su fondo. Solo en 3D; el
   * elemento pone el fondo y no es un sólido (nada crece hacia él). `null` la quita.
   */
  sideView(el: Element | string | null, plant: Plant | null) {
    const e = typeof el === "string" ? document.querySelector(el) : el;
    this.side = e && plant ? { el: e, plant } : null;
  }

  /**
   * Muestra la planta `plant` vista desde arriba dentro del elemento `el`, en lugar de su vista de
   * frente (la pared arriba, quien mira abajo), a la escala de la página si cabe. Solo en 3D; `null`
   * vuelve a la de frente.
   */
  topView(el: Element | string | null, plant: Plant | null) {
    const e = typeof el === "string" ? document.querySelector(el) : el;
    this.top = e && plant ? { el: e, plant } : null;
  }

  /**
   * Gira la planta sobre su eje vertical, `angle` radianes (positivo: lo de adelante va a la
   * derecha), como en un plato giratorio: solo el dibujo 3D, con su luz y su sombra; la física y
   * el macetero no giran.
   */
  turn(plant: Plant, angle: number) {
    plant.turn = angle;
  }

  /** Vuelve a crecer todas las plantas, con otra semilla si se da. */
  regrow(p?: Plant) {
    for (const q of p ? [p] : this.plants) q.grow(this.world, this.time, this.palette, true);
  }

  /** Suelta hojas cerca de (x, y) en coordenadas de página. */
  shed(x: number, y: number, radius = 120, p = 0.35) {
    for (const q of this.plants) q.shed(x, y, radius, p, this.falling, this.time);
  }

  /**
   * Sacude las plantas que están en (x, y), en coordenadas de página, y les suelta algunas
   * hojas: lo que hace un clic. Con `shake: false` el jardín no lo hace solo, y la página
   * decide cuándo (por ejemplo, no al empezar a arrastrar una tarjeta).
   */
  shake(x: number, y: number) {
    for (const p of this.plants) {
      const b = p.bounds;
      if (!p.view || x < b.x - 20 || x > b.x + b.w + 20 || y < b.y - 20 || y > b.y + b.h + 20) continue;
      p.view.bend.impulse(x, y, 160, (Math.random() < 0.5 ? -1 : 1) * 2.2);
      if (!this.reduced) p.shed(x, y, 70, 0.3, this.falling, this.time);
    }
  }

  /** Quita todas las hojas sueltas: las que caen y las apoyadas. */
  clearFalling() {
    this.falling.count = 0;
  }

  /** Una ráfaga que dura un momento. */
  gust(strength = 1) {
    this.wind.burst += strength;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    const loop = (now: number) => {
      if (!this.running) return;
      this.frame(now);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  destroy() {
    this.stop();
    for (const [t, e, h] of this.handlers) t.removeEventListener(e, h);
    this.world.destroy();
    this.renderer?.destroy();
    this.r3?.destroy();
  }

  /**
   * Avanza el mundo `steps` pasos sin esperar al navegador. Existe para probar: Chrome
   * suspende requestAnimationFrame en una pestaña de fondo, y entonces todo parece
   * congelado sin estarlo.
   */
  advance(steps: number) {
    for (let k = 0; k < steps; k++) this.tick(DT);
    this.draw();
  }

  stats(): GardenStats {
    let nodes = 0, leaves = 0, resting = 0, clusterLeaves = 0;
    for (const p of this.plants) if (p.view) { nodes += p.view.sk.count; leaves += p.view.leaves.set.count; clusterLeaves += p.view.sk.clusters?.leaves ?? 0; }
    for (let i = 0; i < this.falling.count; i++) if (this.falling.isResting(i)) resting++;
    return {
      plants: this.plants.length, nodes, leaves, clusterLeaves, falling: this.falling.count - resting, resting,
      solids: this.world.solids.length, frameMs: this.frameMs, renderer: this.r3 ? "3d" : "2d",
      ...(this.r3 ? (({ gpuMs, calls, fallback }) => ({ gpuMs, drawCalls: calls, fallback }))(this.r3.info()) : {}),
    };
  }

  /** Mide cuánto se mete cada cosa en los sólidos, ahora. Debería dar cero. */
  penetration(): Penetration {
    const S = this.world.solids;
    const out: Penetration = { branches: 0, leaves: 0, falling: 0, flowers: 0 };
    for (const p of this.plants) {
      const v = p.view, A = p.anchor;
      // una planta cuyo elemento no se ve no está en el mundo: ni se simula ni se dibuja
      if (!v || !A || !A.alive || !A.visible) continue;
      const { bend } = v;
      for (let i = 0; i < bend.n; i++) {
        if (bend.pinned[i]) continue;
        // la base nace sobre su div: los primeros tramos no cuentan
        let d = 0, k = i;
        while (k >= 0 && !bend.pinned[k] && d < 3) { k = bend.parent[k]; d++; }
        if (d < 3) continue;
        for (const s of S) out.branches = Math.max(out.branches, penetration3(bend.x[i], bend.y[i], bend.z[i], s, 0));
      }
      const L = v.leaves.set;
      // las sondas de la hoja, en 3D: punta, medio, lo más ancho de cada lado y el contorno
      const probe = (x: number, y: number, z: number) => {
        for (const s of S) out.leaves = Math.max(out.leaves, penetration3(x, y, z, s, 0));
      };
      for (let i = 0; i < L.count; i++) if (v.leaves.attached[i]) v.leaves.probes(i, bend, probe);
      clusterProbes(v, probe, S);
      flowerProbes(v, (x, y, z) => { for (const s of S) out.flowers = Math.max(out.flowers, penetration3(x, y, z, s, 0)); }, S);
    }
    const f = this.falling;
    // la lámina de las que caen, no solo su centro: de canto, la punta asomaba por delante de una tarjeta
    const fall = (x: number, y: number, z: number) => {
      for (const s of S) out.falling = Math.max(out.falling, penetration3(x, y, z, s, 0));
    };
    for (let i = 0; i < f.count; i++) {
      if (f.isDead(i)) continue;
      fall(f.x[i], f.y[i], f.z[i]);
      if (!f.isResting(i)) f.probes(i, fall);
    }
    return out;
  }

  private frame(now: number) {
    const t0 = performance.now();
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    this.acc += dt;
    let n = 0;
    while (this.acc >= DT && n < 4) { this.tick(DT); this.acc -= DT; n++; }
    if (n === 4) this.acc = 0;
    // sin paso de física, la cámara (o el lienzo 2D) igual va con el scroll de este cuadro
    if (n === 0) this.world.syncScroll();
    this.draw();
    this.frameMs = performance.now() - t0;
  }

  private tick(dt: number) {
    this.time += dt;
    const W = this.world;
    W.update();
    // los escenarios de las vistas: su piso, sus ganchos y, con `contain`, sus paredes. Si las paredes
    // se movieron (otro zoom, otro tamaño), las plantas de esa vista vuelven a crecer
    for (const v of this.views) {
      // lo que ocupan sus plantas: hasta dónde se puede mover la vista
      let e: { x: number; y: number; w: number; h: number } | null = null;
      for (const p of this.plants) {
        if (p.stage !== v || !p.view) continue;
        const b = p.bounds;
        e = e ? { x: Math.min(e.x, b.x), y: Math.min(e.y, b.y), w: Math.max(e.x + e.w, b.x + b.w) - Math.min(e.x, b.x), h: Math.max(e.y + e.h, b.y + b.h) - Math.min(e.y, b.y) } : { ...b };
      }
      v.extent = e;
      const { solids, changed } = v.update();
      for (const s of solids) W.solids.push({ ...s, back: 0, glyph: -1 });
      if (changed) W.layoutVersion++;
    }
    // los maceteros son sólidos: sostenidos por su elemento, se van con él. Con su fondo (su
    // diámetro alrededor de su eje): delante y detrás de un macetero puede colgar una hoja
    for (const p of this.plants) {
      const pv = p.potView(), A = p.anchor;
      if (!pv || !A || !A.alive || !A.visible) continue;
      W.solids.push({ ...pv.box, ...potDepth(pv, A.back ?? 0), ref: A, glyph: -2, span: [pv.box.x - A.x, pv.box.w] });
    }
    this.wind.advance(dt);
    this.updatePointer(dt);

    for (const p of this.plants) {
      if (!p.grown) { p.grow(W, this.time, this.palette, false); continue; }
      if (p.watchLayout(W, this.time)) p.grow(W, this.time, this.palette, true);
      const A = p.anchor;
      if (!A || !A.alive || !A.visible) continue;
      // lejos de la ventana no se simula, solo sigue a su ancla (una planta de una vista se
      // simula si su vista se ve)
      if (A.dx || A.dy) p.follow(W);
      const b = p.bounds, m = 300;
      if (p.stage ? !p.stage.visible || p.stage.rect.y > W.viewH + m || p.stage.rect.y + p.stage.rect.h < -m
        : b.x > W.scrollX + W.viewW + m || b.x + b.w < W.scrollX - m || b.y > W.scrollY + W.viewH + m || b.y + b.h < W.scrollY - m) continue;
      p.step(dt, this.time, this.wind, W, this.circles, this.reduced ? null : this.falling, this.pointerForce);
    }
    const floor = this.opts.floor ? W.docH : null;
    this.falling.step(dt, this.wind, W.solids, [], floor, this.pointer);
  }

  private draw() {
    const W = this.world;
    if (this.r3) { this.draw3D(); return; }
    const R = this.renderer!;
    // lo que dibuja el lienzo: la ventana y, si va con la página, un margen arriba y abajo
    const A = scrollArea(W.scrollY, W.viewH, W.docH, R.link.linked);
    R.resize(W.viewW, A.h);
    R.begin(W.scrollX, A.y, W.solids);
    // de atrás hacia adelante: cada planta por la profundidad de su base
    const order: Plant[] = [];
    for (const p of this.plants) {
      const A = p.anchor;
      if (!p.view || !A || !A.alive || !A.visible) continue;
      const b = p.bounds;
      if (b.x > W.scrollX + W.viewW || b.x + b.w < W.scrollX || b.y > A.y + A.h || b.y + b.h < A.y) continue;
      order.push(p);
    }
    order.sort((a, b) => a.baseZ() - b.baseZ());
    for (const p of order) {
      const pv = p.potView();
      if (pv) R.pot(pv, p.view!.palette, this.style);
      if (p.ghost) R.plant(p.ghost, this.time, this.style);
      R.plant(p.view!, this.time, this.style);
    }
    R.falling(this.falling, this.palette, this.style);
  }

  /** En 3D no hace falta ordenar: lo resuelve la profundidad. Solo lo que se ve. */
  private draw3D() {
    const W = this.world, R = this.r3!;
    const A = scrollArea(W.scrollY, W.viewH, W.docH, R.linked);
    R.resize(W.viewW, A.h);
    const plants = [], warm: { view: PlantView; ghost: null; pot: PotView | null; d: number }[] = [], keep = this.keep;
    const stages = new Map<View, PlantFrame[]>();
    keep.clear();
    for (const p of this.plants) {
      const A = p.anchor;
      if (!p.view || !A || !A.alive || !A.visible) continue;
      keep.add(p.view.sk);
      if (p.ghost) keep.add(p.ghost.sk);
      const pv = p.potView();
      if (pv) keep.add(pv.geom);
      // la de una vista se dibuja en su vista, no en la página
      if (p.stage) {
        const st = p.stage;
        if (st.visible) (stages.get(st) ?? stages.set(st, []).get(st)!).push({ view: p.view, ghost: p.ghost, pot: pv, turn: p.turn, pivot: p.turn ? p.pivot() : null });
        continue;
      }
      // el margen es el de la sombra: una copa a 300 px de la pared la corre ~160 px abajo. El sol
      // está arriba a la izquierda (light.ts): solo da sombra en lo que se dibuja una planta que
      // está arriba o a la izquierda; las de abajo y las de la derecha la echan más allá
      const b = p.bounds, m = 200;
      if (b.x > W.scrollX + W.viewW || b.x + b.w < W.scrollX - m || b.y > A.y + A.h || b.y + b.h < A.y - m) {
        // la que no se ve se arma de antemano, la más cercana primero (lo decide el renderizador)
        const d = Math.max(b.y - (A.y + A.h), A.y - (b.y + b.h), b.x - (W.scrollX + W.viewW), W.scrollX - (b.x + b.w));
        warm.push({ view: p.view, ghost: null, pot: pv, d });
        continue;
      }
      plants.push({ view: p.view, ghost: p.ghost, pot: pv, turn: p.turn, pivot: p.turn ? p.pivot() : null });
    }
    // las vistas de costado y desde arriba, si su planta sigue viva y su elemento se ve
    const inset = (S: { el: Element; plant: Plant } | null) => {
      if (!S || S.plant.removed || !S.plant.view || !S.el.isConnected) return undefined;
      const r = S.el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return undefined;
      const p = S.plant;
      // desde arriba, una planta de una vista va al zoom de su vista
      return { el: S.el, rect: { x: r.left, y: r.top, w: r.width, h: r.height }, plant: { view: p.view!, ghost: null, pot: p.potView(), turn: p.turn, pivot: p.pivot() }, scale: p.stage?.scale };
    };
    R.draw({
      scrollX: W.scrollX, scrollY: A.y, viewY: W.scrollY, solids: W.solids, plants, falling: this.falling,
      palette: this.palette, time: this.time, style: this.style, keep, warm: warm.sort((a, b) => a.d - b.d),
      side: inset(this.side), top: inset(this.top),
      stages: [...stages].map(([v, list]) => ({ el: v.el, rect: v.rect, scale: v.scale, floor: v.floor, x: v.x, y: v.y, panX: v.pan.x, panY: v.pan.y, plants: list })),
    });
  }

  /**
   * El puntero empuja lo que roza, en la dirección en que se mueve: un roce, no un golpe.
   * No es un obstáculo: lo fue, y una rama que tocaba saltaba 256 px en un cuadro. La
   * fuerza se desvanece suave hacia el borde de su radio y tiene tope, así que una mano
   * rápida mece la planta en vez de sacudirla.
   */
  private pointerForce = (x: number, y: number, out: Float32Array) => {
    const P = this.pointer;
    out[0] = 0; out[1] = 0;
    if (!P.active || this.pointerGain <= 0) return;
    const dx = x - P.x, dy = y - P.y, R = 80;
    const d2 = dx * dx + dy * dy;
    if (d2 > R * R) return;
    const q = 1 - Math.sqrt(d2) / R;
    const f = q * q * 0.0011 * this.pointerGain;
    let fx = P.vx * f, fy = P.vy * f;
    const m = Math.hypot(fx, fy), cap = 0.8 * this.pointerGain;
    if (m > cap) { fx *= cap / m; fy *= cap / m; }
    out[0] = fx; out[1] = fy;
  };

  private updatePointer(dt: number) {
    const P = this.pointer;
    if (!P.active) return;
    // velocidad suavizada: el evento llega a saltos y la mano da tirones; las plantas no
    // tienen por qué sentir cada uno
    const nx = P.cx + this.world.scrollX, ny = P.cy + this.world.scrollY;
    const vx = (nx - P.x) / dt, vy = (ny - P.y) / dt;
    P.vx += (vx - P.vx) * 0.18; P.vy += (vy - P.vy) * 0.18;
    P.x = nx; P.y = ny;
    if (performance.now() - P.t > 1500) { P.vx *= 0.8; P.vy *= 0.8; }
  }

  private listen() {
    const on = (t: EventTarget, e: string, h: EventListener, o?: AddEventListenerOptions) => {
      t.addEventListener(e, h, o);
      this.handlers.push([t, e, h]);
    };
    const pg = this.opts.pointer ?? true;
    this.pointerGain = pg === true ? 1 : pg === false ? 0 : pg;
    if (this.pointerGain > 0) {
      on(window, "pointermove", ((e: PointerEvent) => {
        const P = this.pointer;
        if (!P.active) { P.x = e.clientX + window.scrollX; P.y = e.clientY + window.scrollY; P.vx = 0; P.vy = 0; }
        P.cx = e.clientX; P.cy = e.clientY; P.active = true; P.t = performance.now();
      }) as EventListener, { passive: true });
      on(document.documentElement, "pointerleave", (() => { this.pointer.active = false; }) as EventListener);
      on(window, "blur", (() => { this.pointer.active = false; }) as EventListener);
    }
    if (this.opts.shake ?? true) {
      on(window, "pointerdown", ((e: PointerEvent) => this.shake(e.clientX + window.scrollX, e.clientY + window.scrollY)) as EventListener, { passive: true });
    }
    const sw = this.opts.scrollWind ?? 0.0012;
    this.lastScroll = window.scrollY;
    on(window, "scroll", (() => {
      const d = Math.abs(window.scrollY - this.lastScroll);
      this.lastScroll = window.scrollY;
      if (sw > 0) this.wind.burst = Math.min(1.2, this.wind.burst + d * sw);
    }) as EventListener, { passive: true });
    on(window, "resize", (() => this.world.invalidate()) as EventListener);
  }
}
