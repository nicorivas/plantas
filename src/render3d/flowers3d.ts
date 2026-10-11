/* Las flores de una planta en la escena 3D: todas sus piezas (sépalos, pétalos, estambres,
 * discos, espatas) y sus tarjetas de lejos, en una sola malla de instancias fija en el marco de
 * cada nodo, que el sombreador lleva a la pose de la física (como los racimos de `clusters.ts`) y
 * abre, marchita y suelta con el reloj de flores (`petalmat.ts`). En la CPU, nada por cuadro: el
 * reloj y la opacidad son uniformes.
 *
 * Una flor que se ve chica (su cabeza mide menos de `MESH_MIN_PX` píxeles de dispositivo) va como
 * una tarjeta: la flor entera pintada desde la inclinación más cercana a la suya, que se gira en la
 * imagen hacia donde apunta su eje (referencias/flores-render.md §7). Las grandes, pieza por pieza.
 *
 * Planear y armar las instancias es puro (se prueba en node); pintar el atlas necesita un lienzo.
 */

import {
  BufferAttribute, DataTexture, Group, InstancedBufferAttribute, InstancedBufferGeometry, LinearFilter, LinearMipmapLinearFilter,
  Mesh, RGBAFormat, SRGBColorSpace, UnsignedByteType,
} from "three";
import { hashSeed } from "../core/rng";
import { hue, PARTS } from "../flowers/colors";
import { FINISHES } from "../flowers/petal";
import { type Piece, facingAxis, flowerTime, layoutFlower } from "../flowers/geometry";
import { CARD_VIEWS, cardView, paintCard, paintDisc, paintPiece } from "../flowers/paint";
import { type FlowerSpec, simpleFlower } from "../flowers/spec";
import type { PlantView } from "../plant";
import { LEGACY } from "../skeleton";
import type { Palette } from "../species/types";
import { PAD, bleed, packCells } from "./atlas";
import { type PetalUniforms, petalMaterials, petalUniforms } from "./petalmat";
import type { Frame3D, Part3D } from "./registry";

/** Desde cuántos píxeles de dispositivo de diámetro una cabeza va pieza por pieza. */
export const MESH_MIN_PX = 28;

/** Tramos de la malla de una pieza: a lo largo (el meridiano, las ondas) y a lo ancho (la taza, el tubo). */
export const PIECE_GRID = [8, 4] as const;

export interface FlowerPlan {
  /** Los genomas de la planta (los de `look.blooms` y los simples de las flores de siempre). */
  genomes: FlowerSpec[];
  /** El genoma de cada flor. */
  of: Int32Array;
  /** El eje de cada flor, de a tres, en reposo. */
  axis: Float32Array;
  /** 1 si va pieza por pieza; 0, tarjeta. */
  mesh: Uint8Array;
  /** Las piezas de cada flor que va en malla. */
  pieces: (Piece[] | null)[];
  /** La vista de la tarjeta de cada flor que va de lejos. */
  view: Int8Array;
}

const legacyCache = new Map<string, FlowerSpec>();

/** Decide, para cada flor, su genoma, su eje y si va en malla o en tarjeta. */
export function planFlowers(v: PlantView, dpr: number): FlowerPlan {
  const F = v.sk.flowers, sk = v.sk, n = F.count;
  const genomes: FlowerSpec[] = [...(v.look.blooms ?? [])];
  const local = new Map<string, number>();
  const plan: FlowerPlan = { genomes, of: new Int32Array(n), axis: new Float32Array(n * 3), mesh: new Uint8Array(n), pieces: new Array(n).fill(null), view: new Int8Array(n) };
  for (let j = 0; j < n; j++) {
    let g = F.genome[j];
    if (g === LEGACY || g >= genomes.length) {
      // la flor de siempre: un genoma simple de sus pétalos y su color
      const color = v.look.flowers[F.tone[j] % Math.max(1, v.look.flowers.length)] ?? "#f5c2e7";
      const key = `${F.petals[j]}|${color}|${v.look.pollen}`;
      let k = local.get(key);
      if (k === undefined) {
        let spec = legacyCache.get(key);
        if (!spec) { spec = simpleFlower(F.petals[j], color, v.look.pollen); if (legacyCache.size > 500) legacyCache.clear(); legacyCache.set(key, spec); }
        k = genomes.length; genomes.push(spec); local.set(key, k);
      }
      g = k;
    }
    plan.of[j] = g;
    const spec = genomes[g], k = F.node[j];
    let ax = [F.axis[j * 3], F.axis[j * 3 + 1], F.axis[j * 3 + 2]];
    if (Number.isNaN(ax[0])) {
      const p = sk.parent[k];
      const st: [number, number, number] = p >= 0 ? [sk.x[k] - sk.x[p], sk.y[k] - sk.y[p], sk.z[k] - sk.z[p]] : [0, -1, 0];
      ax = facingAxis(spec.face, Math.hypot(...st) > 1e-6 ? st : [0, -1, 0], spec.droop);
    }
    plan.axis.set(ax, j * 3);
    const D = 2 * F.reach[j] * dpr;
    const mesh = spec.lod === "mesh" || (spec.lod !== "card" && D >= MESH_MIN_PX);
    plan.mesh[j] = mesh ? 1 : 0;
    if (mesh) plan.pieces[j] = layoutFlower(spec, F.size[j], ax as [number, number, number], hashSeed(sk.count, j * 7 + 3));
    else plan.view[j] = cardView(ax);
  }
  return plan;
}

/** Una celda: u0, v0, du, dv (sin el margen). */
export type Rect = [number, number, number, number];

export interface FlowerAtlas {
  width: number;
  height: number;
  data: Uint8ClampedArray;
  /** Por `genoma:verticilo`: la cara de adentro y la de afuera (en un disco: abierto y cerrado). */
  piece: Map<string, [Rect, Rect]>;
  /** Por `genoma:vista`: abierta y en botón. */
  card: Map<string, [Rect, Rect]>;
  /** El alcance de la cabeza pintada en cada tarjeta, en unidades del tamaño de la flor. */
  cardReach: Map<number, number>;
}

/** Lo que hay que pintar: el tamaño de cada celda (puro). */
export function atlasCells(plan: FlowerPlan, sizes: Float32Array, dpr: number) {
  const pieceCells = new Map<string, { w: number; h: number; disc: boolean }>();
  const cardCells = new Set<string>();
  plan.of.forEach((g, j) => {
    const P = plan.pieces[j];
    if (!P) { cardCells.add(`${g}:${plan.view[j]}`); return; }
    for (const p of P) {
      const key = `${g}:${p.whorl}`;
      const ring = p.sectors === 1 && p.fuse >= 0.99;
      const along = pow2(Math.max(16, Math.min(128, p.L * dpr * (p.kind === 1 ? 1.6 : 1.1))));
      const across = ring || p.kind === 1 ? along : Math.max(8, Math.min(128, Math.ceil((along * 2 * p.halfW) / Math.max(1e-6, p.L) / 4) * 4));
      const prev = pieceCells.get(key);
      if (!prev || prev.w < along) pieceCells.set(key, { w: along, h: across, disc: p.kind === 1 });
    }
  });
  void sizes;
  return { pieceCells, cardCells };
}

const pow2 = (x: number) => Math.pow(2, Math.ceil(Math.log2(Math.max(1, x))));
const CARD = 64;

/** Pinta el atlas de las flores de una planta. */
export function paintFlowerAtlas(plan: FlowerPlan, sizes: Float32Array, palette: Palette, dpr: number): FlowerAtlas {
  const { pieceCells, cardCells } = atlasCells(plan, sizes, dpr);
  const cells: { w: number; h: number }[] = [];
  const keys: { kind: "piece" | "card"; key: string; side: number }[] = [];
  for (const [key, c] of pieceCells) for (let s = 0; s < 2; s++) { cells.push({ w: c.w, h: c.h }); keys.push({ kind: "piece", key, side: s }); }
  for (const key of cardCells) for (let s = 0; s < 2; s++) { cells.push({ w: CARD, h: CARD }); keys.push({ kind: "card", key, side: s }); }
  const pk = packCells(cells.length ? cells : [{ w: 8, h: 8 }]);
  const cv = makeCanvas(pk.w, pk.h);
  const c = cv.getContext("2d") as CanvasRenderingContext2D;
  const out: FlowerAtlas = { width: pk.w, height: pk.h, data: new Uint8ClampedArray(0), piece: new Map(), card: new Map(), cardReach: new Map() };
  const rect = (i: number): Rect => [(pk.at[i][0] + PAD) / pk.w, (pk.at[i][1] + PAD) / pk.h, cells[i].w / pk.w, cells[i].h / pk.h];
  keys.forEach((k, i) => {
    const [g, w] = k.key.split(":").map(Number);
    const spec = plan.genomes[g];
    c.setTransform(1, 0, 0, 1, pk.at[i][0] + PAD, pk.at[i][1] + PAD);
    if (k.kind === "piece") {
      const W = spec.whorls[w];
      if (W.organ === "disc") paintDisc(c, W, palette, cells[i].w, cells[i].h, k.side === 0);
      else paintPiece(c, W, palette, cells[i].w, cells[i].h, k.side === 0, hashSeed(g, w));
      const m = out.piece.get(k.key) ?? [rect(i), rect(i)];
      m[k.side] = rect(i);
      out.piece.set(k.key, m);
    } else {
      const reach = paintCard(c, spec, palette, CARD / 2, CARD / 2, CARD / 2, CARD_VIEWS[w], k.side === 0 ? 1 : 0);
      out.cardReach.set(g, reach);
      const m = out.card.get(k.key) ?? [rect(i), rect(i)];
      m[k.side] = rect(i);
      out.card.set(k.key, m);
    }
  });
  c.setTransform(1, 0, 0, 1, 0, 0);
  const img = c.getImageData(0, 0, pk.w, pk.h);
  bleed(img.data, pk.w, pk.h, 3);
  out.data = img.data;
  return out;
}

function makeCanvas(w: number, h: number): HTMLCanvasElement | OffscreenCanvas {
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(w, h);
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return c;
}

/** Los datos de las instancias, todos fijos. */
export interface FlowerInstances {
  count: number;
  rig: Float32Array; axis: Float32Array; rho: Float32Array;
  base: Float32Array; bend: Float32Array; body: Float32Array; time: Float32Array; time2: Float32Array;
  cellF: Float32Array; cellB: Float32Array; look: Float32Array; misc: Float32Array;
}

const FATE_PACK = (fate: number, budCurl: number) => fate + Math.min(0.99, Math.max(0, budCurl / 2));

/**
 * El largo del gancho del pedicelo de una flor cuyo botón cuelga (la amapola), en px: la cabeza
 * cuelga al final de ese arco y, al abrir, el arco se endereza (`petalmat.ts`). 0 si no cuelga.
 */
export function hookOf(spec: FlowerSpec, size: number): number {
  return (spec.budNod ?? 0) > 0 ? 0.35 * size : 0;
}

/** Arma las instancias: una por pieza de cada flor en malla y una por tarjeta. */
export function buildFlowerInstances(v: PlantView, plan: FlowerPlan, atlas: Pick<FlowerAtlas, "piece" | "card" | "cardReach">): FlowerInstances {
  const F = v.sk.flowers;
  let n = 0;
  for (let j = 0; j < F.count; j++) n += plan.pieces[j] ? plan.pieces[j]!.length + (hookOf(plan.genomes[plan.of[j]], F.size[j]) > 0 ? 1 : 0) : 1;
  const I: FlowerInstances = {
    count: n, rig: new Float32Array(n * 3), axis: new Float32Array(n * 3), rho: new Float32Array(n * 3),
    base: new Float32Array(n * 4), bend: new Float32Array(n * 4), body: new Float32Array(n * 4), time: new Float32Array(n * 4), time2: new Float32Array(n * 4),
    cellF: new Float32Array(n * 4), cellB: new Float32Array(n * 4), look: new Float32Array(n * 4), misc: new Float32Array(n * 4),
  };
  let i = 0;
  for (let j = 0; j < F.count; j++) {
    const g = plan.of[j], spec = plan.genomes[g];
    const T = flowerTime(spec, F.birth[j], F.open[j]);
    const nod = spec.budNod ?? 0;
    const bright = 0.94 + 0.1 * ((hashSeed(j, 0xf1) % 1000) / 1000);
    const hook = hookOf(spec, F.size[j]);
    const put = (k: number) => {
      I.rig[k * 3] = F.node[j]; I.rig[k * 3 + 1] = T.birth; I.rig[k * 3 + 2] = hook;
      I.time.set([T.open, T.dur, T.life, T.wilt], k * 4);
    };
    const P = plan.pieces[j];
    if (!P) {
      const cell = atlas.card.get(`${g}:${plan.view[j]}`);
      put(i);
      I.axis.set(plan.axis.subarray(j * 3, j * 3 + 3), i * 3);
      I.rho.set([1, 0, 0], i * 3);
      // la tarjeta pinta la cabeza a 0,92 de su medio lado
      const reach = (atlas.cardReach.get(g) ?? 1.2) * F.size[j];
      I.base.set([reach / 0.92, 0, 0, 0], i * 4);
      I.time2.set([T.period, FATE_PACK(spec.fate === "drop" ? 1 : spec.fate === "never" ? 0 : 2, 0), nod, 1], i * 4);
      if (cell) { I.cellF.set(cell[0], i * 4); I.cellB.set(cell[1], i * 4); }
      I.look.set([0.5, 0, 0.6, 2], i * 4);
      I.misc.set([0.92, 0.75, 0, bright], i * 4);
      i++;
      continue;
    }
    if (hook > 0) {
      // el gancho del pedicelo: un tubo del grosor del tallo que se endereza al abrir
      put(i);
      I.axis.set(plan.axis.subarray(j * 3, j * 3 + 3), i * 3);
      I.rho.set([1, 0, 0], i * 3);
      I.base.set([Math.max(0.45, v.sk.radius[F.node[j]]), 0, hook, 0], i * 4);
      I.time2.set([T.period, 0, nod, 1], i * 4);
      I.look.set([0.3, 0, 0.5, 3], i * 4);
      I.misc.set([0.9, 0.72, 0, 1], i * 4);
      i++;
    }
    for (const p of P) {
      const W = spec.whorls[p.whorl], cell = atlas.piece.get(`${g}:${p.whorl}`);
      put(i);
      I.axis.set(p.axis, i * 3); I.rho.set(p.rho, i * 3);
      I.base.set([p.r0, p.h0, p.L, p.halfW], i * 4);
      I.bend.set([p.aBud, p.aOpen, p.aWilt, p.curl], i * 4);
      // las ondas (cuántas + amplitud); en un disco, qué cuarto es (su dibujo va por el ángulo de verdad)
      const waves = p.kind === 1 ? p.k : p.wave > 0 ? Math.max(1, Math.round(p.waves)) + Math.min(0.99, p.wave) : 0;
      I.body.set([p.reflex, p.cup, waves, p.sectors > 0 ? p.sectors + Math.min(0.99, p.fuse) : 0], i * 4);
      I.time2.set([T.period, FATE_PACK(p.fate, p.budCurl), nod, p.budLen], i * 4);
      if (cell) { I.cellF.set(cell[0], i * 4); I.cellB.set(cell[1], i * 4); }
      const pet = W.petal;
      I.look.set([pet.translucency ?? 0.7, Math.max(0, FINISHES.indexOf(pet.finish ?? "plain")), pet.pigment ?? 0.65, p.kind], i * 4);
      // lo de adentro de la flor recibe algo menos de cielo
      const inner = W.organ === "stamen" || W.organ === "pistil" || W.organ === "spadix" ? 0.85 : 1;
      I.misc.set([0.9 * inner, 0.72, p.thick, bright], i * 4);
      i++;
    }
  }
  return I;
}

/** Un cuadro de `sx` × `sy` tramos en [0, 1]², en dos capas (z = 1 la de adentro, −1 la de afuera). */
export function petalGrid(sx: number, sy: number) {
  const g = new InstancedBufferGeometry();
  const pos: number[] = [], idx: number[] = [];
  const per = (sx + 1) * (sy + 1);
  for (let l = 0; l < 2; l++) {
    const z = l === 0 ? 1 : -1;
    for (let j = 0; j <= sy; j++) for (let i = 0; i <= sx; i++) pos.push(i / sx, j / sy, z);
    for (let j = 0; j < sy; j++) for (let i = 0; i < sx; i++) {
      const a = l * per + j * (sx + 1) + i, b = a + 1, c = a + sx + 1, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  // sin `normal`, three sombrea plano (sin vNormal); la de verdad la calcula el vértice
  g.setAttribute("normal", new BufferAttribute(new Float32Array(pos.length), 3));
  g.setIndex(idx);
  return g;
}

/** Las flores de una planta: una malla (y su sombra) que comparte la textura de pose de sus ramas. */
export class FlowerMesh implements Part3D {
  readonly object = new Group();
  readonly mesh: Mesh | null = null;
  readonly plan: FlowerPlan;
  readonly instances: number = 0;
  private atlas: DataTexture | null = null;
  readonly U: PetalUniforms = petalUniforms();

  constructor(v: PlantView, pose: PetalUniforms["uPose"], dpr: number, anisotropy: number) {
    this.object.name = "flores";
    this.plan = planFlowers(v, dpr);
    if (!v.sk.flowers.count || !pose.value) return;
    const A = paintFlowerAtlas(this.plan, v.sk.flowers.size, v.palette, dpr);
    const tex = new DataTexture(A.data, A.width, A.height, RGBAFormat, UnsignedByteType);
    tex.colorSpace = SRGBColorSpace;
    tex.generateMipmaps = true;
    tex.minFilter = LinearMipmapLinearFilter; tex.magFilter = LinearFilter;
    tex.anisotropy = anisotropy;
    tex.needsUpdate = true;
    this.atlas = tex;
    const I = buildFlowerInstances(v, this.plan, A);
    this.instances = I.count;
    // una planta de solo tarjetas (un prado) no necesita la malla de una pieza: un cuadro
    const g = this.plan.mesh.some((m) => m === 1) ? petalGrid(PIECE_GRID[0], PIECE_GRID[1]) : petalGrid(1, 1);
    const at = (name: string, arr: Float32Array, size: number) => g.setAttribute(name, new InstancedBufferAttribute(arr, size));
    at("aRig", I.rig, 3); at("aAxis", I.axis, 3); at("aRho", I.rho, 3); at("aBase", I.base, 4); at("aBend", I.bend, 4);
    at("aBody", I.body, 4); at("aTime", I.time, 4); at("aTime2", I.time2, 4); at("aCellF", I.cellF, 4); at("aCellB", I.cellB, 4);
    at("aLook", I.look, 4); at("aMisc", I.misc, 4);
    g.instanceCount = I.count;
    this.U.uPose = pose;
    this.U.uWilted.value.set(hue(PARTS.wilted, v.palette));
    this.U.uStem.value.set(v.look.stems[0] ?? v.palette.stem);
    const { material, depth } = petalMaterials(this.U, tex);
    const m = new Mesh(g, material);
    m.customDepthMaterial = depth;
    m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
    m.name = "flores";
    this.mesh = m;
    this.object.add(m);
  }

  update(v: PlantView, _f?: Frame3D) {
    this.U.uClock.value = v.bloom ?? v.opening;
    this.U.uAlpha.value = v.alpha;
  }

  dispose() {
    if (this.mesh) {
      this.mesh.geometry.dispose();
      (this.mesh.material as { dispose(): void }).dispose();
      (this.mesh.customDepthMaterial as { dispose(): void } | undefined)?.dispose();
    }
    this.atlas?.dispose();
    this.object.removeFromParent();
  }
}
