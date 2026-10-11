/* Una planta viva en el jardín: su esqueleto, su física, su ancla en el DOM y su
 * crecimiento. La especie dice cómo crece; esto la mantiene viva cuadro a cuadro. */

import { fromHsl, mix, shift, toHsl } from "./core/color";
import { type Box, type Circle, boxesOverlap, clamp } from "./core/geom";
import { gauss, hashSeed, rng } from "./core/rng";
import { buildLeaf } from "./leaves/build";
import { leafTone } from "./render/palette";
import { type PotGeom, type PotOptions, type PotShape, type PotSpec, buildPot, potBox, resolvePot } from "./pot";
import type { LeafSpec } from "./leaves/spec";
import type { DomWorld, Tracked } from "./dom";
import type { View, ViewAnchor } from "./view";
import { BendModel } from "./physics/bend";
import { type FallingLeaves, LeafModel } from "./physics/leaves";
import type { Wind } from "./physics/wind";
import type { Skeleton } from "./skeleton";
import { fitClusters, freeRadius } from "./species/twigs";
import { type GrowContext, type Look, type Palette, SIDES, SIDE_NORMAL, type Side, type SideName, type Species, edgePoint } from "./species/types";

/** Hasta dónde sigue el reloj de las hojas al terminar de crecer: una nacida en 1 se abre entera. */
export const OPEN_END = 1.12;

/**
 * El reloj con que se abren las hojas (`PlantView.opening`) a la fracción `t` de `growTime`:
 * el crecimiento mientras dura y, al terminar, sigue hasta `OPEN_END` en 0,4 de `growTime`.
 */
export function openingAt(t: number, progress: number, growTime: number): number {
  return growTime <= 0 ? OPEN_END : progress + clamp((t - 1) * 0.3, 0, OPEN_END - 1);
}

export interface Placement {
  /**
   * Dónde nace: un elemento (o su selector), el piso de una vista (`Garden.view`, la vista misma) o
   * un ancla de ella (`view.hook()`, para colgar).
   */
  on: Element | string | View | ViewAnchor;
  /** En qué borde del elemento. Por omisión, arriba. */
  edge?: SideName;
  /** En qué punto de ese borde, de 0 a 1. Por omisión, al medio. */
  at?: number;
  /** Qué tramo del borde ocupan las especies que se reparten (pasto, flores). */
  span?: [number, number];
  /** Hacia dónde crece. "out" es hacia afuera del borde. */
  grow?: "out" | SideName;
  /**
   * Un macetero: la planta crece de su tierra. Sobre el borde de arriba del elemento se
   * apoya; en el de abajo, cuelga. Una forma ("terracotta", "cylinder", "cone", "bowl",
   * "trough", "basket"), true para la terracota, o las opciones completas.
   */
  pot?: PotOptions | PotShape | true;
  seed?: number;
  /**
   * Profundidad de la base: px desde la pared (o desde la cara de atrás de una tarjeta que
   * flota) hacia quien mira. Por omisión la elige la especie (un árbol aparta su copa de la
   * pared); en un macetero es su centro. `"free"`: la planta de pie en medio de una mesa, no
   * contra el muro; la base tan adelante que nada de la planta (ni su macetero) llega a la pared.
   */
  z?: number | "free";
  /** Si vuelve a crecer cuando cambia el layout a su alrededor. Por omisión, sí. */
  adaptive?: boolean;
  /** Segundos que dura la animación de crecer. 0 = aparece crecida. */
  growTime?: number;
  /** Segundos de espera antes de empezar a crecer. */
  delay?: number;
  palette?: Palette;
}

/** Lo que el dibujo necesita de una planta: el estado de un cuadro. */
export interface PlantView {
  sk: Skeleton;
  bend: BendModel;
  leaves: LeafModel;
  look: Look;
  palette: Palette;
  progress: number;
  /**
   * El reloj con que se abren las hojas: `progress` mientras crece y, al terminar, 0,12 más en
   * 0,4 de `growTime`. Una hoja se abre en los 0,12 que siguen a su nacimiento, así que sin esto
   * las tardías (nacidas cerca de 1, en las puntas) quedaban a medio abrir o sin abrirse nunca.
   */
  opening: number;
  /**
   * El reloj de las flores (flowers/phenology.ts): el de las hojas mientras crece y, si la especie
   * sigue floreciendo (`Species.bloomSpeed`), avanza después a esa velocidad.
   */
  bloom?: number;
  alpha: number;
  upAngle: number;
  /** Lo más atrás y lo más adelante de la planta en este cuadro (z de sus nodos). */
  zRange: [number, number];
}

/** El macetero de una planta, para dibujarlo y para que choque. */
export interface PotView {
  geom: PotGeom;
  box: Box;
  /** Del borde del elemento al macetero, si cuelga: donde nacen las cuerdas. */
  hangFrom: [number, number] | null;
  /** Profundidad del eje del macetero (un cuerpo de revolución): px desde la pared. */
  z: number;
}

/** El fondo de un macetero como sólido: su diámetro alrededor de su eje, sin pasar de la pared. */
export function potDepth(pv: PotView, wall: number): { back: number; front: number } {
  const r = pv.box.w / 2;
  return { back: Math.max(wall, pv.z - r), front: pv.z + r };
}

/**
 * El reloj de las flores a los `elapsed` segundos de empezar a crecer: el de las hojas y, desde
 * que terminaron de abrirse (1,4 de `growTime`), `speed` por segundo más.
 */
export function bloomAt(opening: number, elapsed: number, growTime: number, speed: number): number {
  return speed > 0 ? opening + speed * Math.max(0, elapsed - growTime * 1.4) : opening;
}

/** Profundidad de la base de una planta que no dice la suya ni la trae su especie. */
export const DEFAULT_Z = 16;

/** Con `z: "free"`, a qué distancia de la pared crece la planta para medirse, y cuánto aire le queda atrás. */
const FAR = 4000, FREE_MARGIN = 6;

/** Cuánto más empuja el puntero a las ramas que a las hojas. */
const BRANCH_POINTER = 6;

export class Plant {
  readonly species: Species;
  readonly placement: Placement;
  readonly seed: number;
  anchor: Tracked | null = null;
  view: PlantView | null = null;
  /** La forma anterior, que se desvanece mientras aparece la nueva. */
  ghost: PlantView | null = null;
  bounds: Box = { x: 0, y: 0, w: 0, h: 0 };
  removed = false;
  /**
   * Cuánto está girada sobre su eje vertical (`pivot`), en radianes: solo en el dibujo 3D, como en
   * un plato giratorio. Positivo, lo que miraba a quien mira se va a la derecha. La física no gira.
   */
  turn = 0;
  /** La vista en cuyo escenario vive (`Garden.view`), o null si crece sobre la página. */
  stage: View | null = null;
  private side: Side;
  private up: [number, number];
  private pins: Int32Array = new Int32Array(0);
  private pinSide = new Uint8Array(0);
  private pinT = new Float32Array(0);
  private pinOff = new Float32Array(0);
  private startAt = 0;
  private growTime: number;
  private signature = "";
  private seenVersion = -1;
  private regrowDue = -1;
  private generation = 0;
  private palette: Palette | null = null;
  /** El macetero: dónde se apoya (o de dónde cuelga) y su forma. */
  private pot: PotSpec | null = null;
  private potSide: Side = 0;
  private potGeom: PotGeom | null = null;
  /** Con `z: "free"`, la profundidad de la base que la deja libre de la pared, y el ancla con que se midió. */
  private freeZ = -1;
  private freeKey = "-";

  constructor(species: Species, placement: Placement, seed: number) {
    this.species = species;
    this.placement = placement;
    this.seed = placement.seed ?? seed;
    this.side = SIDES[placement.edge ?? "top"] as Side;
    if (placement.pot) {
      // la planta crece desde la tierra, que es el borde de arriba del macetero
      this.pot = resolvePot(placement.pot);
      this.potSide = this.side === 2 ? 2 : 0;
      this.side = 0;
      this.potGeom = buildPot(this.pot, rng(hashSeed(this.seed, 77)));
    }
    const g = placement.grow ?? "out";
    this.up = g === "out" ? [...SIDE_NORMAL[this.side]] as [number, number] : [...SIDE_NORMAL[SIDES[g]]] as [number, number];
    this.growTime = placement.growTime ?? 4;
  }

  /** La caja de la que cuelga la planta: el macetero si tiene, si no el elemento. */
  frame(): Box | null {
    const A = this.anchor;
    if (!A) return null;
    if (!this.pot) return A;
    return potBox(A, this.potSide, clamp(this.placement.at ?? 0.5, 0, 1), this.pot);
  }

  /** En qué punto del borde nace: en un macetero, al medio de la tierra. */
  private at() {
    return this.pot ? 0.5 : clamp(this.placement.at ?? 0.5, 0, 1);
  }

  /** El eje vertical de la planta, en x y z de página: el del macetero o el punto donde nace. */
  pivot(): [number, number] | null {
    const A = this.frame();
    if (!A) return null;
    const x = this.pot ? A.x + A.w / 2 : edgePoint(A, this.side, this.at(), 0)[0];
    return [x, this.baseZ()];
  }

  potView(): PotView | null {
    const A = this.anchor, box = this.frame();
    if (!this.pot || !this.potGeom || !A || !box) return null;
    return { geom: this.potGeom, box, hangFrom: this.potSide === 2 ? [box.x + box.w / 2, A.y + A.h] : null, z: this.baseZ() };
  }

  /**
   * La profundidad de la base. Un macetero se apoya con su fondo contra la pared (o contra la
   * cara de atrás de la tarjeta que flota): su eje queda a medio ancho. Sin macetero, la de la
   * ubicación, la de la especie o `DEFAULT_Z`, delante de la cara de atrás del ancla.
   */
  baseZ(): number {
    const back = this.anchor?.back ?? 0, z = this.placement.z;
    if (z === "free" && this.freeZ >= 0) return back + this.freeZ;
    if (this.pot) return back + (typeof z === "number" ? z : this.pot.width / 2 + 1);
    return back + (typeof z === "number" ? z : this.species.depth ?? DEFAULT_Z);
  }

  /**
   * Con `z: "free"`: crece una vez lejos de la pared y mide cuánto se va hacia atrás desde la base
   * (nodos y puntas de hoja, más el radio del macetero). La base queda eso más un margen delante de
   * la pared. Se mide de nuevo solo si cambia el tamaño del ancla.
   */
  private measureFree(ctx: GrowContext) {
    const A = ctx.anchor, key = A ? `${Math.round(A.w)}x${Math.round(A.h)}` : "";
    if (key === this.freeKey) return;
    const back = A?.back ?? 0, far = ctx.z;
    const sk = this.species.grow({ ...ctx, rng: rng(hashSeed(this.seed, 0)) }).skeleton;
    let min = far;
    for (let i = 0; i < sk.count; i++) min = Math.min(min, sk.z[i] - sk.radius[i]);
    const L = sk.leaves;
    for (let k = 0; k < L.count; k++) {
      const n = L.node[k], tz = L.tip[3 * k + 2];
      if (!Number.isNaN(L.tip[3 * k])) min = Math.min(min, sk.z[n] + tz * L.length[k] - L.length[k] * L.width[k] * 0.25);
    }
    // una especie que no crece alrededor de su base en z (el pasto y los prados se reparten en
    // franjas desde la pared) no se mide así: queda donde la pondría sin esto
    const behind = far - min;
    this.freeZ = behind > this.species.reach * 2 ? -1 : Math.max(this.pot ? this.pot.width / 2 + 1 : 0, behind + FREE_MARGIN);
    this.freeKey = key;
  }

  get grown() {
    return this.view !== null;
  }

  /** Crece (o vuelve a crecer) leyendo el DOM de este cuadro. */
  grow(world: DomWorld, time: number, palette: Palette, instant: boolean) {
    const A0 = this.anchor;
    if (!A0 || !A0.alive || !A0.visible) return;
    const A = this.frame()!;
    this.palette = this.placement.palette ?? palette;
    const at = this.at();
    const [x, y] = edgePoint(A, this.side, at, 0);
    const reach = this.species.reach;
    const zone = this.zone(x, y, reach);
    const solids = world.solids.filter((s) => boxesOverlap(s, zone));
    const ctx0: GrowContext = {
      rng: rng(hashSeed(this.seed, 0)),
      x, y, z: this.baseZ(), ux: this.up[0], uy: this.up[1],
      side: this.side, at, span: this.placement.span ?? [0, 1],
      anchor: { x: A.x, y: A.y, w: A.w, h: A.h, back: A0.back ?? 0 },
      solids,
      bounds: this.stage ? this.stage.bounds : { x: 0, y: 0, w: world.docW, h: world.docH },
      pot: this.pot ? { r: A.w / 2 } : undefined,
      stage: !!this.stage,
    };
    let ctx = ctx0;
    if (this.placement.z === "free") {
      // su macetero, a la profundidad `z` (el sólido del cuadro se armó con la de antes)
      const pb = this.pot ? A : null, back = A0.back ?? 0, r = A.w / 2;
      const own = (q: Box) => pb && (q as { glyph?: number }).glyph === -2 && Math.abs(q.x - pb.x) < 0.5 && Math.abs(q.y - pb.y) < 0.5 && Math.abs(q.w - pb.w) < 0.5;
      const at = (z: number): GrowContext => ({ ...ctx0, z: back + z, solids: pb ? solids.map((q) => (own(q) ? { ...q, back: Math.max(back, back + z - r), front: back + z + r } : q)) : solids });
      this.measureFree(at(FAR));
      ctx = at(this.baseZ() - back);
    }
    const grown = this.species.grow(ctx);
    const sk = grown.skeleton;
    const pinned = new Uint8Array(sk.count);
    const n = grown.pins.length;
    this.pins = new Int32Array(n); this.pinSide = new Uint8Array(n); this.pinT = new Float32Array(n); this.pinOff = new Float32Array(n);
    grown.pins.forEach((p, k) => {
      pinned[p.node] = 1;
      this.pins[k] = p.node; this.pinSide[k] = p.side; this.pinT[k] = p.t; this.pinOff[k] = p.off;
    });
    const bend = new BendModel(sk, pinned, { ...this.species.bend });
    const look = this.species.look(this.palette);
    const leaves = new LeafModel(sk.leaves, { ...this.species.leaf }, rng(hashSeed(this.seed, 1)), look.leaf.roll);
    dressLeaves(leaves, look, this.palette, hashSeed(this.seed, 2), { x: sk.x, y: sk.y, ux: this.up[0], uy: this.up[1] });
    // un nodo que lleva una hoja tiene que quedar lejos de los divs lo que la hoja se
    // extiende hacia atrás: si se mueve, por su colisión; si está clavado, alejando el clavo
    const need = new Map<number, number>();
    for (let i = 0; i < sk.leaves.count; i++) {
      const g = leaves.geoms[i];
      let back = 0;
      for (let q = 0; q < g.probes.length; q += 2) back = Math.max(back, -g.probes[q]);
      if (back <= 0) continue;
      const k = sk.leaves.node[i], c = back * sk.leaves.length[i] + 1;
      bend.setClearance(k, c);
      need.set(k, Math.max(need.get(k) ?? 0, c));
    }
    // un racimo (species/twigs.ts) viaja rígido con su nodo: el nodo deja libre su esfera, ceñida
    // antes a lo que de verdad llegan sus hojas ya vestidas
    const C = sk.clusters;
    if (C) {
      const wall = (A0.back ?? 0) + 1;
      fitClusters(C, leaves.geoms, (c) => { const k = C.node[c]; return freeRadius(sk.x[k], sk.y[k], sk.z[k], solids, wall) - 1.5; });
      for (let c = 0; c < C.count; c++) bend.setClearance(C.node[c], C.radius[c]);
    }
    // una flor: su cabeza cabe en una esfera alrededor de su nodo, y el nodo la deja libre
    const F = sk.flowers;
    for (let i = 0; i < F.count; i++) bend.setClearance(F.node[i], F.reach[i]);
    for (let k = 0; k < this.pins.length; k++) {
      const c = need.get(this.pins[k]);
      if (c !== undefined && c > this.pinOff[k]) this.pinOff[k] = c;
    }

    if (this.view && instant) this.ghost = { ...this.view };
    this.view = {
      sk, bend, leaves, look, palette: this.palette,
      progress: instant ? 1 : 0,
      opening: instant ? OPEN_END : 0,
      bloom: instant ? OPEN_END : 0,
      alpha: this.ghost ? 0 : 1,
      upAngle: Math.atan2(this.up[1], this.up[0]),
      zRange: [0, 0],
    };
    this.startAt = time + (instant ? 0 : this.placement.delay ?? 0);
    if (instant) this.growTime = 0;
    this.generation++;
    this.signature = this.layoutSignature(world);
    this.seenVersion = world.layoutVersion;
    this.regrowDue = -1;
    this.updatePins();
    bend.rebuild([], []);
    this.measureBounds();
    leaves.pose(bend, this.view.upAngle, this.localSolids(world), []);
  }

  /** Los sólidos que pueden tocar a la planta: los que se cruzan con su caja. */
  private localSolids(world: DomWorld): Box[] {
    const b = this.bounds;
    const zone = { x: b.x - 30, y: b.y - 30, w: b.w + 60, h: b.h + 60 };
    const out: Box[] = [];
    for (const s of world.solids) if (boxesOverlap(s, zone)) out.push(s);
    return out;
  }

  /** ¿Cambió el contenido alrededor lo suficiente como para crecer de nuevo? */
  watchLayout(world: DomWorld, time: number): boolean {
    if (!this.view || this.placement.adaptive === false) return false;
    if (world.layoutVersion !== this.seenVersion) {
      this.seenVersion = world.layoutVersion;
      const sig = this.layoutSignature(world);
      // espera a que el layout se quede quieto: no crecer en cada cuadro de una transición
      if (sig !== this.signature) this.regrowDue = time + 0.4;
      else this.regrowDue = -1;
    }
    return this.regrowDue > 0 && time >= this.regrowDue;
  }

  /**
   * La firma del contenido que importa: el tamaño del ancla y las cajas cercanas,
   * relativas al ancla. Si la sección entera se mueve, nada cambió para la planta.
   */
  private layoutSignature(world: DomWorld): string {
    const A = this.frame();
    if (!A) return "";
    const at = this.at();
    const [x, y] = edgePoint(A, this.side, at, 0);
    const zone = this.zone(x, y, this.species.reach);
    const q = (v: number) => Math.round(v / 4);
    let s = `${q(A.w)},${q(A.h)}|`;
    for (const b of world.solids) {
      if (b.ref === this.anchor || !boxesOverlap(b, zone)) continue;
      s += `${q(b.x - A.x)},${q(b.y - A.y)},${q(b.w)},${q(b.h)};`;
    }
    return s;
  }

  private zone(x: number, y: number, reach: number): Box {
    const A = this.frame()!;
    if (this.species.kind === "vine" || this.species.kind === "grass" || this.species.kind === "flowers")
      return { x: A.x - reach, y: A.y - reach, w: A.w + 2 * reach, h: A.h + 2 * reach };
    return { x: x - reach, y: y - reach, w: 2 * reach, h: 2 * reach };
  }

  /** Mueve los nodos clavados a donde está hoy su borde. */
  updatePins() {
    const A = this.frame(), v = this.view;
    if (!A || !v) return;
    const { x, y } = v.bend;
    for (let k = 0; k < this.pins.length; k++) {
      const [px, py] = edgePoint(A, this.pinSide[k] as Side, this.pinT[k], this.pinOff[k]);
      x[this.pins[k]] = px; y[this.pins[k]] = py;
    }
  }

  step(
    dt: number, time: number, wind: Wind, world: DomWorld, circles: readonly Circle[], fall: FallingLeaves | null,
    pointerForce: (x: number, y: number, out: Float32Array) => void,
  ) {
    const v = this.view;
    if (!v) return;
    const t = (time - this.startAt) / Math.max(1e-3, this.growTime);
    v.progress = this.growTime <= 0 ? 1 : clamp(1 - Math.pow(1 - clamp(t, 0, 1), 2.2), 0, 1);
    v.opening = openingAt(t, v.progress, this.growTime);
    v.bloom = bloomAt(v.opening, time - this.startAt, this.growTime, this.species.bloomSpeed ?? 0);
    if (this.ghost) {
      this.ghost.alpha = Math.max(0, this.ghost.alpha - dt / 0.6);
      v.alpha = Math.min(1, v.alpha + dt / 0.6);
      if (this.ghost.alpha <= 0) this.ghost = null;
    }
    this.updatePins();
    const solids = this.localSolids(world);
    // El empuje del puntero sobre una rama se reparte entre todo lo que cuelga de ella y se
    // diluye; sobre una hoja llega entero. Por eso a las ramas se les da más: con la misma
    // fuerza, las hojas giraban 30° por cuadro mientras la rama se movía 5 px.
    const force = (_i: number, x: number, y: number, out: Float32Array) => {
      wind.at(x, y, out);
      const ox = out[0], oy = out[1];
      pointerForce(x, y, out);
      out[0] = ox + out[0] * BRANCH_POINTER; out[1] = oy + out[1] * BRANCH_POINTER;
    };
    v.bend.step(dt, force, solids, circles);
    const r = rng(hashSeed(this.seed, this.generation * 7919 + Math.floor(time * 60)));
    // la ventana, con un margen de lo que una hoja alcanza: lo de afuera no aletea
    const m = 160, view = world.viewW > 0
      ? [world.scrollX - m, world.scrollY - m, world.scrollX + world.viewW + m, world.scrollY + world.viewH + m] as const
      : null;
    v.leaves.step(dt, time, v.bend, v.upAngle, wind, pointerForce, solids, circles, r, fall, view);
    this.measureBounds();
  }

  /**
   * Para una planta fuera de la ventana: no se simula, pero sigue a su ancla. Sin esto
   * queda donde estaba al nacer, y si la página cambia de alto aparece metida en otro div.
   */
  follow(world: DomWorld) {
    if (!this.view) return;
    this.updatePins();
    const solids = this.localSolids(world);
    this.view.bend.rebuild(solids, []);
    this.measureBounds();
    this.view.leaves.pose(this.view.bend, this.view.upAngle, solids, []);
  }

  /** Suelta las hojas que estén a menos de `radius` de (x, y), con probabilidad p. */
  shed(x: number, y: number, radius: number, p: number, fall: FallingLeaves, time: number) {
    const v = this.view;
    if (!v) return;
    const S = v.leaves.set;
    for (let i = 0; i < S.count; i++) {
      if (!v.leaves.attached[i]) continue;
      const k = S.node[i];
      if (Math.hypot(v.bend.x[k] - x, v.bend.y[k] - y) < radius && Math.random() < p)
        v.leaves.detach(i, v.bend, fall, time);
    }
  }

  private measureBounds() {
    const v = this.view!;
    const { x, y, z, n } = v.bend;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < n; i++) {
      if (x[i] < x0) x0 = x[i]; if (x[i] > x1) x1 = x[i];
      if (y[i] < y0) y0 = y[i]; if (y[i] > y1) y1 = y[i];
      if (z[i] < z0) z0 = z[i]; if (z[i] > z1) z1 = z[i];
    }
    v.zRange[0] = z0; v.zRange[1] = z1;
    let m = 4;
    const L = v.leaves.set.length;
    for (let i = 0; i < L.length; i++) if (L[i] > m) m = L[i];
    const F = v.sk.flowers.reach;
    for (let i = 0; i < F.length; i++) if (F[i] + 2 > m) m = F[i] + 2;
    // un cactus es más ancho que su eje: su cuerpo y sus espinas (si no, se recorta en el borde de la ventana)
    const W = v.sk.body?.w;
    if (W) for (let i = 0; i < W.length; i++) if (W[i] + 10 > m) m = W[i] + 10;
    this.bounds = { x: x0 - m, y: y0 - m, w: x1 - x0 + 2 * m, h: y1 - y0 + 2 * m };
  }
}

/**
 * Le da a cada hoja su forma y su verde. Ninguna se repite: cada una se construye con su
 * propio azar, su edad y su madurez.
 *
 * El verde: una planta de hojas grandes tiene casi todas sus hojas del mismo verde (una
 * Monstera no tiene una hoja turquesa y otra limón); un árbol de hojas chicas mezcla sus
 * tonos, y esa mezcla es la que le da profundidad a la copa.
 *
 * Si el genoma tiene su color (`color.blade`) y la especie no pidió otros, la planta toma
 * el de su especie, con su propio corrimiento, en vez de los verdes de la paleta. Con
 * `light` (dónde está cada nodo y hacia dónde crece la planta), las hojas de arriba, que
 * reciben más luz, salen un poco más claras que las de abajo.
 */
export function dressLeaves(
  leaves: LeafModel, look: Look, palette: Palette, seed: number,
  light?: { x: Float32Array; y: Float32Array; ux: number; uy: number },
) {
  const S = leaves.set, spec: LeafSpec = look.leaf;
  const r = rng(seed);
  const own = spec.color?.blade && look.leaves === palette.leaves ? speciesGreens(leafTone(palette, spec.color.blade), r) : null;
  const greens = own ?? look.leaves;
  // si la especie pidió sus colores (o es otoño), mandan ellos: tampoco hay brote de color
  const tint: LeafSpec = look.leaves !== palette.leaves && spec.color?.young ? { ...spec, color: { ...spec.color, young: undefined } } : spec;
  // la altura de cada hoja en la planta, de 0 (abajo) a 1 (arriba)
  const lift = new Float32Array(S.count);
  if (light && S.count > 1) {
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < S.count; i++) { const k = S.node[i]; lift[i] = light.x[k] * light.ux + light.y[k] * light.uy; lo = Math.min(lo, lift[i]); hi = Math.max(hi, lift[i]); }
    for (let i = 0; i < S.count; i++) lift[i] = hi - lo > 30 ? (lift[i] - lo) / (hi - lo) - 0.5 : 0;
  }
  leaves.geoms = new Array(S.count);
  leaves.colors = new Array(S.count);
  let mean = 0;
  for (let i = 0; i < S.count; i++) mean += S.length[i];
  mean /= Math.max(1, S.count);
  const cohesion = Math.max(0, Math.min(0.85, (mean - 12) / 30));
  const pick = spec.tone?.pick;
  const main = greens[(pick ?? Math.floor(r() * greens.length)) % greens.length];
  for (let i = 0; i < S.count; i++) {
    const age = S.age[i];
    leaves.geoms[i] = buildLeaf(spec, r, { size: S.length[i], age, maturity: S.maturity[i], width: S.width[i], curl: S.curl[i] });
    // una hoja con curvatura pedida no se espeja: espejarla la curvaría al revés
    if (Number.isFinite(S.curl[i])) { leaves.flip[i] = 1; leaves.ws[i] = Math.abs(leaves.ws[i]); }
    const base = mix(greens[S.tone[i] % greens.length], main, cohesion);
    // las chicas se dibujan en lote, un relleno por color: su verde va en pasos más
    // gruesos, para que un árbol de mil hojas no sean mil rellenos
    leaves.colors[i] = leafColor(base, tint, palette, age, r, leaves.geoms[i].detailed ? 1 : 2.5, lift[i]);
  }
}

/**
 * Los verdes de una planta cuya especie tiene su color: el tono del genoma corrido un poco
 * para esta planta (dos fitonias no son idénticas), y tres vecinos más claros y más
 * oscuros, que dan a la copa la misma profundidad que los cuatro verdes de la paleta.
 */
export function speciesGreens(tone: string, r: () => number): string[] {
  const b = shift(tone, gauss(r, 3), gauss(r, 0.02), gauss(r, 0.015));
  return [b, shift(b, 4, 0.02, 0.035), shift(b, -4, -0.02, -0.035), shift(b, 0, -0.04, -0.06)];
}

/**
 * Del brote al verde, por el tono y no en línea recta por RGB: el bronce del ficus o el
 * rojo de la fitonia pasan por oliva, como en la planta; mezclados en RGB pasaban por gris.
 */
function budMix(a: string, b: string, t: number): string {
  if (t <= 0 || a === b) return a;
  const A = toHsl(a), B = toHsl(b);
  // un gris no tiene tono: toma el del otro
  if (A.s < 0.04) A.h = B.h;
  if (B.s < 0.04) B.h = A.h;
  // el tono llega antes que la luz: con el techo de 0,6 del brote, la hoja más nueva
  // queda en el tono del brote (y no en un amarillo a medio camino)
  const dh = ((B.h - A.h + 540) % 360) - 180, th = Math.min(1, t * 1.7);
  return fromHsl({ h: A.h + dh * th, s: A.s + (B.s - A.s) * t, l: A.l + (B.l - A.l) * t });
}

/** El verde de una hoja: el de su tono, con su propio azar, más claro si es joven, más oscuro si es vieja, a veces amarillento. */
export function leafColor(base: string, spec: LeafSpec, palette: Palette, age: number, r: () => number, coarse = 1, lift = 0): string {
  const t = spec.tone ?? {};
  const young = Math.max(0, 1 - age / 0.3);
  // el brote de color (rojo, bronce, pálido) se va poniendo verde al crecer
  const bud = spec.color?.young;
  if (bud) base = budMix(base, leafTone(palette, bud), Math.round(Math.max(0, 1 - age / 0.4) * 0.6 * 8) / 8);
  // ni la más joven se destiñe: la luz queda bajo un techo que depende del fondo
  const L0 = toHsl(base).l;
  const q = (v: number, step: number) => Math.round(v / (step * coarse)) * step * coarse;
  const dl = q(Math.min((t.dl ?? 0) + gauss(r, 0.025) + 0.035 * young - 0.035 * age + 0.06 * lift, Math.max(0, 0.74 - L0)), 0.01);
  let c = shift(base, q((t.dh ?? 0) + gauss(r, 3) - 6 * young, 2), q((t.ds ?? 0) + gauss(r, 0.03), 0.01), dl);
  if (r() < spec.defects * Math.pow(age, 3) * 0.3) c = mix(c, palette.halo, 0.3 + 0.4 * r());
  return c;
}
