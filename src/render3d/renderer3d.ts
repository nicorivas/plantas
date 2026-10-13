/* El renderizador 3D: un solo lienzo WebGL fijo sobre la página, transparente y sin puntero.
 *
 * Donde se puede, el lienzo va con la página (scroll-link.ts): cubre la ventana y un margen arriba
 * y abajo, y el navegador lo corre con el scroll en el mismo hilo que mueve el DOM; si no, las
 * plantas quedaban un cuadro atrás del DOM al hacer scroll. Las vistas y los recuadros (de costado,
 * desde arriba) se dibujan en un lienzo propio dentro de su elemento: el elemento puede ser sticky
 * o fijo, y ahí va con él.
 *
 * La escena está en coordenadas de página: un grupo raíz con escala y = −1 lo contiene todo
 * (three invierte el giro de las caras solo), así que una planta, una tarjeta y una hoja que cae
 * usan los mismos números que el DOM. La cámara es ortográfica y de frente: (x, y, z) se ve en
 * (x, y), y el scroll la mueve en el mismo cuadro en que se leyeron las cajas.
 *
 * La luz sale de la paleta (light.ts). Las sombras caen sobre la pared (un plano en z = 0 que
 * solo recibe sombra) y sobre la cara de adelante de cada tarjeta que flota; un plano en su cara
 * de atrás que solo escribe profundidad tapa lo que pasa detrás de ella.
 *
 * Lo que ningún dibujo 3D sabe dibujar (registry.ts) va, planta entera, al dibujo 2D en un
 * lienzo encima.
 */

import {
  BufferAttribute, BufferGeometry, CanvasTexture, DirectionalLight, DoubleSide, Group, HemisphereLight, LinearMipmapLinearFilter, Matrix4, Mesh, MeshBasicMaterial,
  type Object3D, OrthographicCamera, PCFShadowMap, PlaneGeometry, RepeatWrapping, SRGBColorSpace, Scene, ShadowMaterial, type Texture, Vector3,
  WebGLRenderer,
} from "three";
import type { Box } from "../core/geom";
import type { LeafGeom } from "../leaves/build";
import type { FallingLeaves } from "../physics/leaves";
import type { PlantView, PotView } from "../plant";
import { Renderer as Renderer2D, type Style } from "../render/canvas";
import { ScrollLink } from "../render/scroll-link";
import { mix } from "../core/color";
import type { Skeleton } from "../skeleton";
import type { Palette } from "../species/types";
import type { Solid, Tracked } from "../dom";
import { barkTile, paintBarkTile } from "./bark3d";
import { registerBuiltins } from "./builtin";
import { type SceneLight, sceneLight } from "./light";
import type { LeafLook3D } from "./leaves3d";
import { SUN_DIR } from "./materials";
import { PlantMesh } from "./plant3d";
import { type BuildContext3D, type Part3D, type PotPart, plantDrawersFor, potDrawerFor } from "./registry";
import { potBelow } from "../pot";

/** Una planta como la ve el renderizador en un cuadro. */
export interface PlantFrame {
  view: PlantView;
  ghost: PlantView | null;
  pot: PotView | null;
  /** Girada sobre su eje vertical (`Plant.turn`, radianes), alrededor de `pivot` (x, z de página). */
  turn?: number;
  pivot?: [number, number] | null;
}

/** Una planta dibujada en un rectángulo de la ventana (px), vista desde otro lado, en un lienzo dentro de `el`. */
export interface Inset {
  el: Element;
  rect: { x: number; y: number; w: number; h: number };
  plant: PlantFrame;
  /** Desde arriba: la escala (px de pantalla por px), en vez de la de la página o la que quepa. */
  scale?: number;
}

/**
 * Una vista (`view.ts`): sus plantas viven en un escenario lejos de la página y se dibujan de
 * frente en `rect`, con zoom `scale`, el centro del escenario (`x`) al centro del rectángulo y su
 * piso (`y`) a `floor` px del borde de abajo. Lo que no cabe se corta.
 */
export interface StageFrame {
  /** El elemento de la vista: se dibuja en un lienzo dentro de él. */
  el: Element;
  rect: { x: number; y: number; w: number; h: number };
  scale: number;
  floor: number;
  x: number;
  y: number;
  /** Cuánto se movió la vista, en px del escenario (la pared sigue terminando en el piso, `y`). */
  panX?: number;
  panY?: number;
  plants: readonly PlantFrame[];
}

export interface Frame {
  /** Lo que dibuja el lienzo empieza aquí (px de página): la ventana, o el tramo de `scrollArea`. */
  scrollX: number;
  scrollY: number;
  /** El scroll de la ventana, si el lienzo dibuja un tramo más grande (los `rect` son de la ventana). */
  viewY?: number;
  solids: readonly Solid[];
  plants: readonly PlantFrame[];
  falling: FallingLeaves;
  palette: Palette;
  time: number;
  style: Style;
  /**
   * Lo que sigue vivo aunque no se vea (los esqueletos y las geometrías de maceteros de todas las
   * plantas del jardín): no se desarma. Sin esto, una planta que se fue de la ventana por más de
   * 180 cuadros se desarma y, al volver con el scroll, se arma de nuevo (atlas, corteza y mallas:
   * 14 ms el arce de la demo, un cuadro perdido).
   */
  keep?: ReadonlySet<object>;
  /**
   * Las plantas vivas que no se ven, de la más cercana a la ventana a la más lejana. En un cuadro
   * holgado se arma una (atlas, corteza, mallas, su macetero) antes de que entre con el scroll:
   * armarla al entrar costaba un cuadro de 10 a 30 ms (el vivero con scroll, p99 30 ms).
   */
  warm?: readonly PlantFrame[];
  /**
   * Una planta vista de costado (la pared a la izquierda, quien mira a la derecha), dibujada dentro
   * de `rect` (px de la ventana) y escalada para caber: así se ve su fondo, que de frente no se ve.
   */
  side?: Inset;
  /**
   * Una planta vista desde arriba (la pared arriba, quien mira abajo), dibujada en `rect` en lugar
   * de su vista de frente, a la escala de la página si cabe.
   */
  top?: Inset;
  stages?: readonly StageFrame[];
}

const M1 = new Matrix4(), M2 = new Matrix4();

/** Gira un objeto `turn` radianes sobre el eje vertical que pasa por (px, ·, pz); 0 lo deja como estaba. */
function setTurn(o: Object3D, turn: number, pivot: readonly [number, number] | null | undefined) {
  if (!turn || !pivot) {
    if (!o.matrixAutoUpdate) { o.matrix.identity(); o.matrixAutoUpdate = true; o.matrixWorldNeedsUpdate = true; }
    return;
  }
  o.matrixAutoUpdate = false;
  o.matrix.makeTranslation(pivot[0], 0, pivot[1]).multiply(M1.makeRotationY(turn)).multiply(M2.makeTranslation(-pivot[0], 0, -pivot[1]));
  o.matrixWorldNeedsUpdate = true;
}

export interface Renderer3DOptions {
  zIndex: number;
  parent?: HTMLElement;
  /** Tamaño del mapa de sombras (texeles por lado). */
  shadowMap?: number;
  /** Intensidad de la sombra sobre la pared y las tarjetas: 1 la de la paleta, 0 sin sombras (ni su pasada). */
  shadow?: number;
  look3D?: (v: PlantView) => Partial<LeafLook3D> | undefined;
}

export interface Render3DInfo {
  calls: number;
  triangles: number;
  /** Milisegundos de GPU del último cuadro medido (EXT_disjoint_timer_query_webgl2), o -1. */
  gpuMs: number;
  /** Plantas que se dibujaron en 2D porque nadie sabe dibujarlas en 3D. */
  fallback: number;
}

/** ¿Hay WebGL2? Sin él, el jardín usa el dibujo 2D. */
export function webgl2Available(): boolean {
  try {
    if (typeof document === "undefined") return false;
    const c = document.createElement("canvas");
    return !!c.getContext("webgl2");
  } catch {
    return false;
  }
}

/** Bajo cuántos ms de dibujo en el cuadro se arma de antemano una planta que todavía no se ve. */
const WARM_UNDER = 4;

interface PlantEntry { parts: Part3D[]; idle: number; }
/** El lienzo 2D de una vista o un recuadro, dentro de su elemento: se le copia lo dibujado. */
interface Board { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; w: number; h: number; dpr: number; frame: number; blank: boolean }
/** Una vista o un recuadro por dibujar: dibuja en (x, y) del lienzo (px, desde abajo) y dice si dibujó algo. */
interface Target { el: Element; rect: { x: number; y: number; w: number; h: number }; draw: (x: number, y: number) => boolean }
interface PotEntry { part: PotPart; idle: number; key: string; }

export class Renderer3D {
  readonly canvas: HTMLCanvasElement;
  readonly renderer: WebGLRenderer;
  readonly scene = new Scene();
  /** Todo lo de la página: escala y = −1. */
  readonly root = new Group();
  readonly camera = new OrthographicCamera(-1, 1, 1, -1, 1, 4000);
  /** La de las vistas de costado y desde arriba (`Frame.side`, `Frame.top`). */
  private sideCam = new OrthographicCamera(-1, 1, 1, -1, 1, 4000);
  private sun = new DirectionalLight(0xffffff, 2);
  private hemi = new HemisphereLight(0xffffff, 0x808080, 1);
  private wall: Mesh;
  private wallMat = new ShadowMaterial({ opacity: 0.2, depthWrite: false });
  private cardMat = new ShadowMaterial({ opacity: 0.2, depthWrite: false });
  // un plano: en la pasada de sombras three dibuja la cara de atrás de lo que es de un lado
  private occluderMat = new MeshBasicMaterial({ colorWrite: false, depthWrite: true, shadowSide: DoubleSide });
  private cards: { front: Mesh; back: Mesh }[] = [];
  /**
   * Los sólidos pegados a la pared tapan la sombra: un rectángulo por sólido, justo delante de la
   * pared, que solo escribe profundidad. Un sólido es un prisma hasta quien mira y ninguna planta
   * está delante de él: una sombra sobre su texto diría lo contrario (y lo ensucia).
   */
  private mask = new Mesh(new BufferGeometry(), new MeshBasicMaterial({ colorWrite: false, depthWrite: true, side: DoubleSide }));
  private maskCap = 0;
  private plants = new Map<Skeleton, PlantEntry>();
  private pots = new Map<object, PotEntry>();
  private barks = new Map<string, Texture>();
  private owners = new WeakMap<LeafGeom, { part: PlantMesh; variant: number }>();
  private light: SceneLight | null = null;
  private paletteName = "";
  private w = 0;
  private h = 0;
  private dpr = 1;
  private overlay: Renderer2D | null = null;
  private overlayDirty = false;
  /** El lienzo con la página (scroll-link.ts). */
  private link: ScrollLink;
  private boards = new Map<Element, Board>();
  private frameNo = 0;
  private gpu: GpuTimer | null = null;
  private info0: Render3DInfo = { calls: 0, triangles: 0, gpuMs: -1, fallback: 0 };
  private ctx: BuildContext3D;

  constructor(private opts: Renderer3DOptions) {
    registerBuiltins();
    const c = (this.canvas = document.createElement("canvas"));
    c.setAttribute("aria-hidden", "true");
    c.dataset.plantas = "3d";
    Object.assign(c.style, {
      position: "fixed", left: "0", top: "0", pointerEvents: "none", zIndex: String(opts.zIndex), display: "block",
    } satisfies Partial<CSSStyleDeclaration>);
    (opts.parent ?? document.body).appendChild(c);
    this.link = new ScrollLink(c);
    const R = (this.renderer = new WebGLRenderer({ canvas: c, alpha: true, antialias: true, premultipliedAlpha: true }));
    R.setClearColor(0x000000, 0);
    // sin sombras (`shadow: 0`) no hay pasada de sombras: la GPU se ahorra la mitad de las llamadas
    const shade = Math.max(0, opts.shadow ?? 1);
    R.shadowMap.enabled = shade > 0;
    R.shadowMap.type = PCFShadowMap;
    R.info.autoReset = false;
    this.root.scale.y = -1;
    this.scene.add(this.root, this.sun, this.sun.target, this.hemi);
    const S = this.sun.shadow, size = opts.shadowMap ?? 2048;
    this.sun.castShadow = shade > 0;
    S.mapSize.set(size, size);
    S.radius = 3;
    S.bias = -0.0004;
    S.normalBias = 0.6;
    this.wall = new Mesh(new PlaneGeometry(1, 1), this.wallMat);
    this.wall.receiveShadow = true;
    this.wall.frustumCulled = false;
    this.wall.renderOrder = -2;
    this.wall.visible = shade > 0;
    this.root.add(this.wall);
    this.mask.frustumCulled = false;
    this.mask.renderOrder = -3;
    this.root.add(this.mask);
    this.camera.position.set(0, 0, 2000);
    this.gpu = GpuTimer.create(R.getContext() as WebGL2RenderingContext);
    this.ctx = {
      dpr: 1, toSun: [0, 0, 1], anisotropy: R.capabilities.getMaxAnisotropy(),
      bark: (v) => this.bark(v),
      own: (g, part, variant) => { if (part instanceof PlantMesh) this.owners.set(g, { part, variant }); },
      look3D: opts.look3D,
    };
  }

  destroy() {
    for (const e of this.plants.values()) for (const p of e.parts) p.dispose();
    for (const e of this.pots.values()) e.part.dispose();
    for (const t of this.barks.values()) t.dispose();
    this.renderer.dispose();
    this.link.destroy();
    this.canvas.remove();
    this.overlay?.destroy();
    for (const b of this.boards.values()) b.canvas.remove();
    this.boards.clear();
  }

  /** Si el lienzo va con la página: entonces dibuja un tramo más alto que la ventana (`scrollArea`). */
  get linked(): boolean {
    return this.link.linked;
  }

  info(): Render3DInfo {
    return { ...this.info0 };
  }

  resize(w: number, h: number) {
    const dpr = Math.min(typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1, 2);
    if (w === this.w && h === this.h && dpr === this.dpr) return;
    this.w = w; this.h = h; this.dpr = dpr;
    this.ctx.dpr = dpr;
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, true);
    this.overlay?.resize(w, h);
  }

  /** La luz de la paleta: cambia solo si cambia la paleta. */
  private setLight(p: Palette) {
    if (p.name === this.paletteName && this.light) return;
    this.paletteName = p.name;
    const L = (this.light = sceneLight(p));
    this.sun.color.set(L.sun);
    this.sun.intensity = L.sunIntensity;
    this.hemi.color.set(L.sky);
    this.hemi.groundColor.set(L.ground);
    this.hemi.intensity = L.hemiIntensity;
    const k = Math.max(0, this.opts.shadow ?? 1);
    this.wallMat.opacity = Math.min(1, L.shadow * k);
    this.cardMat.opacity = Math.min(1, L.shadow * 0.9 * k);
    // la sombra no es negra: el tono del fondo, oscurecido (en un fondo claro, más cálida)
    this.wallMat.color.set(mix(L.page, "#000000", 0.85));
    this.cardMat.color.copy(this.wallMat.color);
    this.ctx.toSun = L.toSun;
    SUN_DIR.value.set(L.toSun[0], -L.toSun[1], L.toSun[2]);
  }

  draw(f: Frame) {
    const t0 = performance.now();
    const R = this.renderer, W = this.w, H = this.h;
    this.setLight(f.palette);
    R.info.reset();
    this.frameNo++;
    let zMax = 60;
    // las plantas
    const used = new Set<Skeleton>();
    const fallback: PlantFrame[] = [];
    const frame = { time: f.time, palette: f.palette, solids: f.solids };
    for (const pf of f.plants) {
      for (const v of pf.ghost ? [pf.ghost, pf.view] : [pf.view]) {
        if (v.alpha <= 0) continue;
        const e = this.plantEntry(v);
        if (!e) { if (v === pf.view) fallback.push(pf); continue; }
        used.add(v.sk);
        for (const p of e.parts) { p.object.visible = true; p.update(v, frame); setTurn(p.object, pf.turn ?? 0, pf.pivot); }
        zMax = Math.max(zMax, v.zRange[1]);
      }
      if (pf.pot) this.potPart(pf.pot, f.palette);
    }
    for (const [sk, e] of this.plants) {
      if (used.has(sk)) { e.idle = 0; continue; }
      e.idle++;
      for (const p of e.parts) p.object.visible = false;
    }
    // las macetas que no se vieron este cuadro se esconden
    for (const e of this.pots.values()) if (e.idle++ > 0) e.part.object.visible = false;
    // las vistas y los recuadros, cada uno en su elemento, antes de la página: usan el mismo lienzo
    // para dibujar, y la página lo limpia entero
    this.drawTargets(f);
    // la planta que se ve desde arriba no se ve de frente (ni da sombra en la pared)
    const topHidden: Object3D[] = [];
    if (f.top) {
      const e = this.plants.get(f.top.plant.view.sk), pv = f.top.plant.pot, pot = pv ? this.pots.get(pv.geom) : undefined;
      for (const o of [...(e?.parts.map((p) => p.object) ?? []), ...(pot ? [pot.part.object] : [])]) if (o.visible) { o.visible = false; topHidden.push(o); }
    }
    this.fallingLeaves(f.falling, f.palette);
    this.floatingCards(f.solids);
    this.solidMask(f.solids, shadowBelow(f.plants, f.solids, this.light!.toShadow, f.falling));
    // la cámara: el rectángulo del lienzo, en coordenadas de página (y del mundo = −y de página)
    const cx = f.scrollX + W / 2, cy = -(f.scrollY + H / 2);
    const cam = this.camera;
    cam.left = -W / 2; cam.right = W / 2; cam.top = H / 2; cam.bottom = -H / 2;
    cam.position.set(cx, cy, 2000);
    cam.updateProjectionMatrix();
    this.wall.position.set(f.scrollX + W / 2, f.scrollY + H / 2, 0);
    this.wall.scale.set(W + 400, H + 400, 1);
    this.shadowCamera(f.scrollX, f.scrollY, zMax);
    const g = this.gpu;
    g?.begin();
    R.render(this.scene, cam);
    g?.end();
    this.info0 = { calls: R.info.render.calls, triangles: R.info.render.triangles, gpuMs: g?.last ?? -1, fallback: fallback.length };
    for (const o of topHidden) o.visible = true;
    this.link.place(f.scrollY);
    this.drawFallback(fallback, f);
    this.collect(f.keep);
    if (f.warm?.length && performance.now() - t0 < WARM_UNDER) this.warmOne(f.warm, f.palette);
  }

  /**
   * Las vistas y los recuadros de costado y desde arriba: cada uno se dibuja en un rincón libre del
   * lienzo y se copia al lienzo 2D de su elemento (`board`), así va con el elemento aunque sea
   * sticky o fijo. Se acomodan en filas desde abajo, sin pisarse, y se copian todos juntos (cada
   * copia de un lienzo WebGL lo resuelve entero). El orden importa por el mapa de sombras: los
   * recuadros de una planta de la página usan el del cuadro anterior, que es el de la página; los
   * de una planta de una vista, el de su vista, que se dibuja antes.
   */
  private drawTargets(f: Frame) {
    const W = this.w, H = this.h, dy = (f.viewY ?? f.scrollY) - f.scrollY;
    const stagePlants = new Set<Skeleton>();
    for (const st of f.stages ?? []) for (const pf of st.plants) stagePlants.add(pf.view.sk);
    const skip = f.top?.plant.view.sk;
    const inset = (s: Inset | undefined, mode: "side" | "top"): Target[] =>
      s ? [{ el: s.el, rect: s.rect, draw: (x, y) => this.drawInset(s, mode, x, y) }] : [];
    const forPage = (s?: Inset) => !!s && !stagePlants.has(s.plant.view.sk);
    const targets: Target[] = [
      ...(forPage(f.side) ? inset(f.side, "side") : []), ...(forPage(f.top) ? inset(f.top, "top") : []),
      ...(f.stages ?? []).map((st): Target => ({ el: st.el, rect: st.rect, draw: (x, y) => this.drawStage(st, f, x, y, skip) })),
      ...(forPage(f.side) ? [] : inset(f.side, "side")), ...(forPage(f.top) ? [] : inset(f.top, "top")),
    ];
    let x = 0, y = 0, row = 0;
    const done: { b: Board; x: number; y: number; w: number; h: number }[] = [];
    const flush = () => {
      const cv = this.canvas, d = this.dpr;
      for (const c of done) {
        const sw = Math.round(c.w * d), sh = Math.round(c.h * d);
        c.b.ctx.clearRect(0, 0, c.b.canvas.width, c.b.canvas.height);
        c.b.ctx.drawImage(cv, Math.round(c.x * d), cv.height - Math.round(c.y * d) - sh, sw, sh, 0, 0, sw, sh);
        c.b.blank = false;
      }
      done.length = 0;
    };
    for (const t of targets) {
      const { rect } = t, ry = rect.y + dy;
      // lo que está lejos del tramo que se dibuja no se dibuja (su lienzo, fuera de la vista, queda como estaba)
      if (rect.w < 8 || rect.h < 8 || rect.x + rect.w <= 0 || ry + rect.h <= 0 || rect.x >= W || ry >= H) { this.board(t.el, rect); continue; }
      const w = Math.min(Math.ceil(rect.w), W), h = Math.min(Math.ceil(rect.h), H);
      if (x + w > W) { x = 0; y += row; row = 0; }
      if (y + h > H) { flush(); x = 0; y = 0; row = 0; }
      const b = this.board(t.el, rect);
      if (t.draw(x, y)) { done.push({ b, x, y, w, h }); x += w; row = Math.max(row, h); }
      else if (!b.blank) { b.ctx.clearRect(0, 0, b.canvas.width, b.canvas.height); b.blank = true; }
    }
    flush();
    // los lienzos de lo que ya no se dibuja quedan en blanco, y los de elementos que ya no están, fuera
    for (const [el, b] of this.boards) {
      if (!el.isConnected) { b.canvas.remove(); this.boards.delete(el); continue; }
      if (b.frame !== this.frameNo && !b.blank) { b.ctx.clearRect(0, 0, b.canvas.width, b.canvas.height); b.blank = true; }
    }
  }

  /**
   * El lienzo 2D de una vista o un recuadro: el primer hijo de su elemento, sobre su caja de borde
   * (si el elemento no está posicionado, pasa a `relative` para contenerlo). Se ajusta a `rect`.
   */
  private board(el: Element, rect: { w: number; h: number }): Board {
    let b = this.boards.get(el);
    if (!b || b.canvas.parentNode !== el) {
      b?.canvas.remove();
      const c = document.createElement("canvas");
      c.setAttribute("aria-hidden", "true");
      c.dataset.plantas = "vista";
      Object.assign(c.style, { position: "absolute", pointerEvents: "none", display: "block" } satisfies Partial<CSSStyleDeclaration>);
      if (getComputedStyle(el).position === "static") (el as HTMLElement).style.position = "relative";
      el.prepend(c);
      b = { canvas: c, ctx: c.getContext("2d")!, w: 0, h: 0, dpr: 0, frame: 0, blank: true };
      this.boards.set(el, b);
    }
    b.frame = this.frameNo;
    const w = Math.min(Math.ceil(rect.w), this.w), h = Math.min(Math.ceil(rect.h), this.h), d = this.dpr;
    if (w !== b.w || h !== b.h || d !== b.dpr) {
      b.w = w; b.h = h; b.dpr = d;
      const c = b.canvas, E = el as HTMLElement;
      c.width = Math.round(w * d); c.height = Math.round(h * d);
      Object.assign(c.style, { left: -(E.clientLeft ?? 0) + "px", top: -(E.clientTop ?? 0) + "px", width: w + "px", height: h + "px" });
      b.blank = true;
    }
    return b;
  }

  /**
   * Una vista: sus plantas (y sus maceteros), de frente, con su zoom, del tamaño de su rectángulo
   * y en (vx, vy) del lienzo (px, desde abajo), con la pared del escenario detrás para recibir su
   * sombra (el mapa de sombras se rehace para el escenario: el de la página no lo cubre). `skip`: la
   * que se está viendo desde arriba. Dice si dibujó algo.
   */
  private drawStage(st: StageFrame, f: Frame, vx: number, vy: number, skip?: Skeleton): boolean {
    const R = this.renderer, { rect } = st, W = this.w, H = this.h, k = st.scale;
    const keep = new Set<Object3D>();
    const frame = { time: f.time, palette: f.palette, solids: f.solids };
    let zMax = 60;
    for (const pf of st.plants) {
      if (pf.view.sk === skip) continue;
      for (const v of pf.ghost ? [pf.ghost, pf.view] : [pf.view]) {
        if (v.alpha <= 0) continue;
        const e = this.plantEntry(v);
        if (!e) continue;
        e.idle = 0;
        for (const p of e.parts) { p.object.visible = true; p.update(v, frame); setTurn(p.object, pf.turn ?? 0, pf.pivot); keep.add(p.object); }
        zMax = Math.max(zMax, v.zRange[1]);
      }
      if (pf.pot) { this.potPart(pf.pot, f.palette); const pe = this.pots.get(pf.pot.geom); if (pe) keep.add(pe.part.object); }
    }
    if (!keep.size) return false;
    // la ventana del escenario, en px de página: lo que se ve en el rectángulo con este zoom
    const ww = rect.w / k, hh = rect.h / k, cx = st.x + (st.panX ?? 0);
    const sx = cx - ww / 2, sy = st.y + (st.panY ?? 0) + st.floor / k - hh;
    const cam = this.sideCam;
    cam.left = -ww / 2; cam.right = ww / 2; cam.top = hh / 2; cam.bottom = -hh / 2;
    cam.near = 1; cam.far = 4000;
    cam.position.set(cx, -(sy + hh / 2), 2000);
    cam.up.set(0, 1, 0);
    cam.lookAt(cx, -(sy + hh / 2), 0);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    // la pared del escenario, para la sombra, hasta el piso (debajo está el borde de la mesa), y el
    // sol ceñido a él
    const wall = this.wall, wTop = sy - 200;
    wall.position.set(cx, (wTop + st.y) / 2, 0);
    wall.scale.set(ww + 400, st.y - wTop, 1);
    keep.add(wall);
    const hidden: Object3D[] = [];
    for (const o of this.root.children) if (o.visible && !keep.has(o)) { o.visible = false; hidden.push(o); }
    const saved = { w: this.w, h: this.h };
    this.w = ww; this.h = hh;
    this.shadowCamera(sx, sy, zMax);
    this.w = saved.w; this.h = saved.h;
    this.renderAt(cam, vx, vy, rect.w, rect.h);
    for (const o of hidden) o.visible = true;
    // fuera de su vista no se ven (el cuadro siguiente las vuelve a esconder igual)
    for (const o of keep) if (o !== wall) o.visible = false;
    wall.position.set(f.scrollX + W / 2, f.scrollY + H / 2, 0);
    wall.scale.set(W + 400, H + 400, 1);
    return true;
  }

  /** Dibuja la escena con `cam` solo en un rectángulo del lienzo (px, desde abajo), limpiándolo antes. */
  private renderAt(cam: OrthographicCamera, x: number, y: number, w: number, h: number) {
    const R = this.renderer;
    R.setScissorTest(true);
    R.setViewport(x, y, w, h);
    R.setScissor(x, y, w, h);
    R.render(this.scene, cam);
    R.setScissorTest(false);
    R.setViewport(0, 0, this.w, this.h);
  }

  /**
   * Una planta vista desde otro lado, del tamaño de un rectángulo de la ventana y en (vx, vy) del
   * lienzo, que se limpia antes (deja ver el fondo del elemento). Solo la planta y su macetero, sin la pared ni las sombras
   * sobre ella, y con la luz de la escena (el sol, llevado al espacio de esta cámara: los
   * materiales lo leen ahí). `side`: desde la izquierda (hacia +x), con +z a la derecha, ceñida a la
   * planta de la pared a lo más adelante. `top`: desde arriba, la pared arriba y quien mira abajo,
   * con el eje de la planta al centro y a la escala de la página si cabe.
   */
  private drawInset(s: Inset, mode: "side" | "top", vx: number, vy: number): boolean {
    const R = this.renderer, { rect, plant } = s;
    const e = this.plants.get(plant.view.sk);
    if (!e) return false;
    // la planta como se dibuja: girada sobre su eje si está girada
    const b = plant.view.bend, T = plant.turn ?? 0, P = plant.pivot ?? [0, 0];
    const c = Math.cos(T), sn = Math.sin(T);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = 0;
    for (let i = 0; i < b.n; i++) {
      const dx = b.x[i] - P[0], dz = b.z[i] - P[1];
      const x = P[0] + dx * c + dz * sn, z = P[1] - dx * sn + dz * c;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x);
      y0 = Math.min(y0, b.y[i]); y1 = Math.max(y1, b.y[i]);
      z0 = Math.min(z0, z); z1 = Math.max(z1, z);
    }
    const pv = plant.pot, pot = pv ? this.pots.get(pv.geom) : undefined;
    if (pv) {
      x0 = Math.min(x0, pv.box.x); x1 = Math.max(x1, pv.box.x + pv.box.w);
      y0 = Math.min(y0, pv.box.y); y1 = Math.max(y1, pv.box.y + pv.box.h + 4);
      z0 = Math.min(z0, pv.z - pv.box.w / 2); z1 = Math.max(z1, pv.z + pv.box.w / 2);
    }
    if (!Number.isFinite(x0)) return false;
    // margen: las hojas pasan de sus nodos lo que mide la más larga
    const Ls = plant.view.leaves.set;
    let leaf = 0;
    for (let i = 0; i < Ls.count; i++) leaf = Math.max(leaf, Ls.length[i]);
    const pad = Math.max(8, leaf * 0.9, (y1 - y0) * 0.04);
    const cam = this.sideCam;
    let hw: number, hh: number;
    if (mode === "side") {
      const k = Math.min(rect.w / (z1 + 2 * pad), rect.h / (y1 - y0 + 2 * pad));
      hw = rect.w / (2 * k); hh = rect.h / (2 * k);
      // la pared en el borde izquierdo y la base en el de abajo
      const cz = -pad * 0.5 + hw, cy = -(y1 + pad) + hh, from = x0 - pad - 20;
      cam.near = 1; cam.far = x1 - x0 + 2 * pad + 40;
      cam.position.set(from, cy, cz);
      cam.up.set(0, 1, 0);
      cam.lookAt(from + 1, cy, cz);
    } else {
      // el eje al centro; a la escala de su vista o a la de la página, salvo que no quepa
      const ax = Math.max(P[0] - x0, x1 - P[0]) + pad, az = Math.max(P[1] - z0, z1 - P[1]) + pad;
      const k = s.scale ?? Math.min(1, rect.w / (2 * ax), rect.h / (2 * az));
      hw = rect.w / (2 * k); hh = rect.h / (2 * k);
      const top = -(y0 - pad) + 20;
      cam.near = 1; cam.far = y1 - y0 + 2 * pad + 40;
      cam.position.set(P[0], top, P[1]);
      cam.up.set(0, 0, -1);
      cam.lookAt(P[0], top - 1, P[1]);
    }
    cam.left = -hw; cam.right = hw; cam.top = hh; cam.bottom = -hh;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    // solo la planta y su macetero
    const keep = new Set<Object3D>(e.parts.map((p) => p.object));
    if (pot) keep.add(pot.part.object);
    const hidden: Object3D[] = [], shown: Object3D[] = [];
    for (const o of this.root.children) {
      if (keep.has(o)) { if (!o.visible) { o.visible = true; shown.push(o); } } else if (o.visible) { o.visible = false; hidden.push(o); }
    }
    const sun = SUN_DIR.value.clone();
    SUN_DIR.value.transformDirection(cam.matrixWorldInverse);
    const auto = R.shadowMap.autoUpdate;
    R.shadowMap.autoUpdate = false;
    this.renderAt(cam, vx, vy, rect.w, rect.h);
    R.shadowMap.autoUpdate = auto;
    SUN_DIR.value.copy(sun);
    for (const o of hidden) o.visible = true;
    for (const o of shown) o.visible = false;
    return true;
  }

  /**
   * Arma, escondida, la primera planta (o macetero) de `warm` que todavía no tiene sus partes, y
   * deja en la GPU lo que el primer cuadro en que se vea pagaría: sus texturas (atlas, corteza,
   * piel del macetero) y sus programas (en paralelo, si el navegador puede). En el vivero con
   * scroll eran cuadros de 10 a 21 ms, todos en `render()`, con texturas y programas nuevos.
   */
  private warmOne(warm: readonly PlantFrame[], palette: Palette) {
    for (const pf of warm) {
      if (pf.view.alpha > 0 && !this.plants.has(pf.view.sk)) {
        const e = this.plantEntry(pf.view);
        if (e) for (const p of e.parts) this.preload(p.object);
        return;
      }
      if (pf.pot && !this.pots.has(pf.pot.geom)) {
        this.potPart(pf.pot, palette);
        this.preload(this.pots.get(pf.pot.geom)!.part.object);
        return;
      }
    }
  }

  private preload(o: Object3D) {
    o.visible = false;
    const R = this.renderer, seen = new Set<Texture>();
    o.traverse((m) => {
      const mesh = m as Mesh;
      for (const mat of [mesh.material, mesh.customDepthMaterial].flat()) {
        if (!mat) continue;
        for (const v of Object.values(mat)) if ((v as Texture)?.isTexture && !seen.has(v as Texture)) { seen.add(v as Texture); R.initTexture(v as Texture); }
      }
    });
    // los programas, con las luces de la escena (KHR_parallel_shader_compile: no bloquea el cuadro)
    R.compileAsync(o, this.camera, this.scene).catch(() => {});
  }

  /** Las partes 3D de una planta, armadas la primera vez; null si nadie la sabe dibujar. */
  private plantEntry(v: PlantView): PlantEntry | null {
    let e = this.plants.get(v.sk);
    if (e) return e.parts.length ? e : null;
    const parts: Part3D[] = [];
    for (const d of plantDrawersFor(v)) {
      const p = d.build(v, this.ctx);
      if (p) { parts.push(p); this.root.add(p.object); }
    }
    e = { parts, idle: 0 };
    this.plants.set(v.sk, e);
    return parts.length ? e : null;
  }

  private potPart(pv: PotView, palette: Palette) {
    const key = palette.name;
    let e = this.pots.get(pv.geom);
    if (e && e.key !== key) { e.part.dispose(); e = undefined; }
    if (!e) {
      const d = potDrawerFor(pv);
      if (!d) return;
      e = { part: d.build(pv, palette, this.ctx), idle: 0, key };
      this.root.add(e.part.object);
      this.pots.set(pv.geom, e);
    }
    e.idle = 0;
    e.part.object.visible = true;
    e.part.update(pv, { time: 0, palette });
  }

  /** Cada hoja que cae, con la planta de la que salió (su atlas y su material). */
  private fallingLeaves(F: FallingLeaves, palette: Palette) {
    const touched = new Set<PlantMesh>();
    for (const e of this.plants.values()) for (const p of e.parts) if (p instanceof PlantMesh) { p.beginFallen(); touched.add(p); }
    for (let j = 0; j < F.count; j++) {
      const g = F.geom[j];
      if (!g || F.isDead(j)) continue;
      const o = this.owners.get(g);
      if (!o) continue;
      const d = Math.round(F.dry[j] * 4) / 4;
      const col = d > 0 ? mix(F.color[j], palette.dry, d * 0.8) : F.color[j];
      o.part.pushFallen(F, j, o.variant, col, F.alpha[j]);
      // una planta que ya no se dibuja sigue viva mientras caigan sus hojas
      o.part.object.visible = true;
      for (const e of this.plants.values()) if (e.parts.includes(o.part)) e.idle = 0;
    }
    for (const p of touched) p.endFallen();
  }

  /**
   * Las tarjetas que flotan: la cara de atrás tapa (solo profundidad) y da sombra; la de
   * adelante recibe la de las plantas.
   */
  private floatingCards(solids: readonly Solid[]) {
    let k = 0;
    for (const s of solids) {
      if (!s.back || s.back <= 0 || s.glyph !== -1) continue;
      const t = s.ref as Tracked | undefined;
      const front = t?.front ?? s.back + 4;
      let c = this.cards[k];
      if (!c) {
        const back = new Mesh(new PlaneGeometry(1, 1), this.occluderMat);
        // la tarjeta también da sombra en la pared: es lo que hace ver que flota
        back.renderOrder = -1; back.frustumCulled = false; back.castShadow = true;
        const fr = new Mesh(new PlaneGeometry(1, 1), this.cardMat);
        fr.receiveShadow = true; fr.frustumCulled = false; fr.renderOrder = 1;
        this.root.add(back, fr);
        c = this.cards[k] = { front: fr, back };
      }
      place(c.back, s, s.back);
      place(c.front, s, front + 0.01);
      c.back.visible = c.front.visible = true;
      k++;
    }
    for (; k < this.cards.length; k++) this.cards[k].back.visible = this.cards[k].front.visible = false;
  }

  /** Los rectángulos que tapan la sombra sobre los sólidos (`maskQuads`). */
  private solidMask(solids: readonly Solid[], below: ReadonlyMap<Solid, number>) {
    let n = 0;
    for (const s of solids) if (masks(s)) n += below.has(s) ? 2 : 1;
    const g = this.mask.geometry;
    if (n > this.maskCap) {
      const cap = (this.maskCap = Math.max(64, n * 2));
      const pos = new BufferAttribute(new Float32Array(cap * 12), 3);
      pos.setUsage(35048); // DYNAMIC_DRAW
      const idx = new Uint32Array(cap * 6);
      for (let k = 0; k < cap; k++) idx.set([4 * k, 4 * k + 1, 4 * k + 2, 4 * k, 4 * k + 2, 4 * k + 3], 6 * k);
      g.setAttribute("position", pos);
      g.setIndex(new BufferAttribute(idx, 1));
    }
    const pos = g.getAttribute("position") as BufferAttribute | undefined;
    if (!pos) { this.mask.visible = false; return; }
    const d = this.light!.toShadow;
    const k = maskQuads(solids, pos.array as Float32Array, below, [-d[0] / d[2], -d[1] / d[2]]);
    pos.clearUpdateRanges();
    pos.addUpdateRange(0, k * 12);
    pos.needsUpdate = true;
    g.setDrawRange(0, k * 6);
    this.mask.visible = k > 0;
  }

  /**
   * La cámara del sol: ceñida a lo que se ve (la ventana, de la pared hasta lo más adelante de
   * las plantas), con su centro redondeado a un texel para que la sombra no tiemble con el scroll.
   */
  private shadowCamera(sx: number, sy: number, zMax: number) {
    const L = this.light!, S = this.sun.shadow, cam = S.camera;
    const m = 160; // margen: lo que está fuera de la ventana también da sombra adentro
    const d = new Vector3(L.toShadow[0], -L.toShadow[1], L.toShadow[2]).normalize();
    const center = new Vector3(sx + this.w / 2, -(sy + this.h / 2), zMax / 2);
    this.sun.position.copy(center).addScaledVector(d, 3000);
    this.sun.target.position.copy(center);
    this.sun.updateMatrixWorld();
    this.sun.target.updateMatrixWorld();
    // las ocho esquinas de la caja en el espacio de la luz
    const view = new Matrix4().lookAt(this.sun.position, center, new Vector3(0, 1, 0));
    view.setPosition(this.sun.position);
    view.invert();
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    const p = new Vector3();
    for (const X of [sx - m, sx + this.w + m]) for (const Y of [sy - m, sy + this.h + m]) for (const Z of [0, zMax + 20]) {
      p.set(X, -Y, Z).applyMatrix4(view);
      x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z);
    }
    // un tamaño fijo por ventana y el centro en la grilla de texeles
    const sz = Math.max(x1 - x0, y1 - y0), tex = sz / S.mapSize.x;
    const mx = Math.round((x0 + x1) / 2 / tex) * tex, my = Math.round((y0 + y1) / 2 / tex) * tex;
    cam.left = mx - sz / 2; cam.right = mx + sz / 2; cam.bottom = my - sz / 2; cam.top = my + sz / 2;
    cam.near = Math.max(1, -z1 - 50); cam.far = -z0 + 50;
    cam.updateProjectionMatrix();
  }

  /** La baldosa de corteza de la especie de una planta, por paleta. */
  private bark(v: PlantView): Texture | null {
    const B = v.look.bark;
    if (!B) return null;
    const key = B.spec.name + "|" + v.palette.name;
    let t = this.barks.get(key);
    if (!t) {
      const tile = paintBarkTile(barkTile(B.spec, B.colors, B.spec.name.length * 977 + 13), 256);
      const tx = new CanvasTexture(tile as HTMLCanvasElement);
      tx.colorSpace = SRGBColorSpace;
      tx.wrapS = tx.wrapT = RepeatWrapping;
      tx.minFilter = LinearMipmapLinearFilter;
      tx.anisotropy = this.ctx.anisotropy;
      t = tx;
      this.barks.set(key, t);
    }
    return t;
  }

  /** Lo que el 3D no sabe dibujar, en 2D, en un lienzo encima. */
  private drawFallback(list: PlantFrame[], f: Frame) {
    if (!list.length && !this.overlayDirty) return;
    if (!this.overlay) {
      this.overlay = new Renderer2D(this.opts.zIndex, this.opts.parent ?? document.body);
      this.overlay.canvas.dataset.plantas = "2d-respaldo";
    }
    const O = this.overlay;
    O.resize(this.w, this.h);
    O.begin(f.scrollX, f.scrollY, f.solids);
    for (const pf of list) {
      if (pf.ghost) O.plant(pf.ghost, f.time, f.style);
      O.plant(pf.view, f.time, f.style);
    }
    this.overlayDirty = list.length > 0;
  }

  /** Desarma lo que hace rato no se usa (una planta que volvió a crecer, un macetero quitado). */
  private collect(keep?: ReadonlySet<object>) {
    for (const [sk, e] of this.plants) {
      if (e.idle < 180 || keep?.has(sk)) continue;
      for (const p of e.parts) p.dispose();
      this.plants.delete(sk);
    }
    for (const [k, e] of this.pots) {
      if (e.idle < 180 || keep?.has(k)) continue;
      e.part.dispose();
      this.pots.delete(k);
    }
  }
}

/**
 * Bajo cada sólido en que se apoyan plantas, cuánto de su sombra caería en la pared por debajo de
 * él (en px de z: el largo del barrido de `maskQuads`). Con prismas que van hasta quien mira, el
 * sólido le haría sombra a esa franja; sin esto, la sombra de un pasto sobre un suelo delgado se
 * veía como una mancha bajo el suelo. Puro.
 */
export function shadowBelow(plants: Frame["plants"], solids: readonly Solid[], toShadow: readonly number[], falling?: FallingLeaves): Map<Solid, number> {
  const out = new Map<Solid, number>();
  const ky = -toShadow[1] / toShadow[2];
  // las hojas caídas que se apoyan en un sólido: con el prisma hasta quien mira, una puede quedar
  // a 200 px de la pared sobre un suelo de 20, y su sombra caía 100 px más abajo
  if (falling) for (let i = 0; i < falling.count; i++) {
    const on = falling.on[i];
    if (!on || !falling.isResting(i)) continue;
    let s: Solid | null = null;
    for (const q of solids) if (q.ref === on && q.glyph === falling.glyph[i] && masks(q)) { s = q; break; }
    if (!s) continue;
    const reach = falling.y[i] + ky * (falling.z[i] + falling.len[i] * 0.5) - (s.y + s.h);
    if (reach > 0) out.set(s, Math.max(out.get(s) ?? 0, reach / ky));
  }
  for (const pf of plants) {
    const v = pf.view, B = v.bend;
    if (!B.n) continue;
    // la base: el pie de la maceta (con sus patas o su plato: la jardinera y el cono quedaban
    // 5 y 16 px sobre su repisa, y su sombra caía bajo ella) o la raíz
    const bx = pf.pot ? pf.pot.box.x + pf.pot.box.w / 2 : B.x[0];
    const by = pf.pot ? pf.pot.box.y + pf.pot.box.h + potBelow(pf.pot.geom.spec) : B.y[0];
    let s: Solid | null = null;
    for (const q of solids) if (masks(q) && bx >= q.x - 2 && bx <= q.x + q.w + 2 && Math.abs(by - q.y) < 5) { s = q; break; }
    if (!s) continue;
    // lo más bajo que llega la sombra de lo que está sobre el sólido (más algo de hoja), bajo él;
    // lo que cuelga por debajo (las guías de una enredadera) da su sombra donde cae
    const bottom = s.y + s.h;
    let reach = 0;
    for (let i = 0; i < B.n; i++) if (B.y[i] <= s.y + 1) reach = Math.max(reach, B.y[i] + ky * (B.z[i] + 6) - bottom);
    // una hoja larga o una cabeza de flor llega más lejos de su nodo que 6 px: la roseta basal de
    // una mata con flores (hojas de 45 px casi horizontales, que se curvan hacia abajo) daba su
    // mancha bajo el suelo. Tapar de más no se ve: el sólido, como prisma, ya le hace sombra ahí
    const L = v.sk?.leaves, F = v.sk?.flowers;
    if (L) for (let i = 0; i < L.count; i++) { const k = L.node[i]; if (B.y[k] <= s.y + 1) reach = Math.max(reach, B.y[k] + 0.5 * L.length[i] + ky * (B.z[k] + L.length[i]) - bottom); }
    if (F) for (let i = 0; i < F.count; i++) { const k = F.node[i], R = F.reach[i]; if (B.y[k] <= s.y + 1) reach = Math.max(reach, B.y[k] + R + ky * (B.z[k] + R) - bottom); }
    if (pf.pot) reach = Math.max(reach, by + ky * (pf.pot.z + pf.pot.box.w / 2) - bottom);
    if (reach > 0) out.set(s, Math.max(out.get(s) ?? 0, reach / ky));
  }
  return out;
}

/** Si un sólido tapa la sombra de la pared: los pegados a ella, salvo los maceteros (ya son cuerpos). */
function masks(s: Solid) {
  return !(s.back && s.back > 0) && s.glyph !== -2;
}

/**
 * Un cuadro por sólido pegado a la pared, medio px delante de ella (página: x, y, z por vértice,
 * cuatro vértices por cuadro): ninguna planta vive ahí dentro, sería penetración. Y, bajo un sólido
 * en que se apoyan plantas (`below`: cuánto z barre), el paralelogramo que barre su borde de abajo
 * en la dirección de la sombra (`dir`: cuánto se corre la sombra en x e y por px de z): la franja de
 * pared a la que el sólido, como prisma, le haría sombra. Devuelve cuántos escribió. Puro, para
 * probarlo sin WebGL.
 */
export function maskQuads(solids: readonly Solid[], out: Float32Array, below?: ReadonlyMap<Solid, number>, dir: readonly [number, number] = [0, 0]): number {
  let k = 0;
  for (const s of solids) {
    if (!masks(s) || (k + 1) * 12 > out.length) continue;
    const x0 = s.x, x1 = s.x + s.w, y0 = s.y, y1 = s.y + s.h, z = 0.5;
    out.set([x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z], 12 * k);
    k++;
    const zb = below?.get(s) ?? 0;
    if (zb <= 0 || (k + 1) * 12 > out.length) continue;
    const dx = dir[0] * zb, dy = dir[1] * zb;
    out.set([x0, y1, z, x1, y1, z, x1 + dx, y1 + dy, z, x0 + dx, y1 + dy, z], 12 * k);
    k++;
  }
  return k;
}

function place(m: Mesh, b: Box, z: number) {
  m.position.set(b.x + b.w / 2, b.y + b.h / 2, z);
  m.scale.set(b.w, b.h, 1);
}

/** El tiempo de GPU de cada cuadro, con la extensión de consultas de tiempo (si la hay). */
class GpuTimer {
  last = -1;
  private pending: WebGLQuery[] = [];
  private active: WebGLQuery | null = null;
  private constructor(private gl: WebGL2RenderingContext, private ext: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number }) {}
  static create(gl: WebGL2RenderingContext): GpuTimer | null {
    const ext = gl.getExtension("EXT_disjoint_timer_query_webgl2");
    return ext ? new GpuTimer(gl, ext) : null;
  }
  begin() {
    if (this.active || this.pending.length > 4) { this.poll(); return; }
    const q = this.gl.createQuery();
    if (!q) return;
    this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT, q);
    this.active = q;
  }
  end() {
    if (this.active) {
      this.gl.endQuery(this.ext.TIME_ELAPSED_EXT);
      this.pending.push(this.active);
      this.active = null;
    }
    this.poll();
  }
  private poll() {
    const gl = this.gl;
    while (this.pending.length) {
      const q = this.pending[0];
      if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) break;
      const disjoint = gl.getParameter(this.ext.GPU_DISJOINT_EXT);
      if (!disjoint) this.last = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6;
      gl.deleteQuery(q);
      this.pending.shift();
    }
  }
}


