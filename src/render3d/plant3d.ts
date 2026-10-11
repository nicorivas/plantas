/* Una planta en la escena 3D: sus ramas (una malla) y sus hojas y flores (una malla de
 * instancias), con su textura de pose y su atlas. Se arma una vez, cuando la planta crece, y en
 * cada cuadro solo se suben la pose, la orientación de las hojas y los uniformes. Cuatro llamadas
 * de dibujo por planta: ramas y hojas, y las mismas en la pasada de sombras.
 */

import {
  BufferAttribute, BufferGeometry, DataTexture, DoubleSide, FloatType, Group, InstancedBufferAttribute, InstancedBufferGeometry,
  LinearMipmapLinearFilter, LinearFilter, Mesh, NearestFilter, RGBAFormat, SRGBColorSpace, UnsignedByteType,
} from "three";
import { hashSeed } from "../core/rng";
import type { LeafGeom } from "../leaves/build";
import type { PlantView } from "../plant";
import { crownShell } from "../skeleton";
import type { FallingLeaves } from "../physics/leaves";
import { type AtlasCell, paintAtlas, pickVariants } from "./atlas";
import { linearRGB } from "./light";
import { type LeafInstances, type LeafLook3D, buildLeafInstances, leafLayers, leafLook3D, updateLeafInstances } from "./leaves3d";
import { type BranchUniforms, type LeafUniforms, applyLeafLook, branchMaterials, branchUniforms, leafMaterials, leafUniforms } from "./materials";
import { POSE_W, packPose, poseRows } from "./pose";
import type { BuildContext3D, Frame3D, Part3D } from "./registry";
import { buildBlades } from "./grass3d";
import { type TubeData, buildTubes } from "./tubes";
import { clusterMesh } from "./clusters";
import { FlowerMesh } from "./flowers3d";

/**
 * Un cuadro subdividido para las hojas: `sx` × `sy` tramos, en [0, 1]², repetido en `layers`
 * capas (z de 1, el haz, a −1, el envés) para dar grosor a la lámina (materials.ts).
 */
export function leafGrid(sx: number, sy: number, layers = 1) {
  const g = new InstancedBufferGeometry();
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const per = (sx + 1) * (sy + 1);
  for (let l = 0; l < layers; l++) {
    const z = layers === 1 ? 1 : 1 - (2 * l) / (layers - 1);
    for (let j = 0; j <= sy; j++) for (let i = 0; i <= sx; i++) { pos.push(i / sx, j / sy, z); uv.push(i / sx, j / sy); }
    for (let j = 0; j < sy; j++) for (let i = 0; i < sx; i++) {
      const a = l * per + j * (sx + 1) + i, b = a + 1, c = a + sx + 1, d = c + 1;
      idx.push(a, b, c, b, d, c);
    }
  }
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx);
  return g;
}

export class PlantMesh implements Part3D {
  readonly group = new Group();
  readonly branches: Mesh | null = null;
  readonly leaves: Mesh | null = null;
  /** Las hojas que se soltaron de esta planta: otra malla, con el mismo material. */
  readonly fallen: Mesh | null = null;
  /** Los racimos de hojas de un árbol (`clusters.ts`): siguen la pose en el sombreador. */
  readonly clusters: Mesh | null = null;
  /** Las flores (`flowers3d.ts`): sus piezas y tarjetas, que siguen la pose en el sombreador. */
  readonly flowers: FlowerMesh | null = null;
  readonly fallenCap: number = 0;
  readonly cells: AtlasCell[] = [];
  readonly look: LeafLook3D | null = null;
  private pose: DataTexture | null = null;
  private poseData: Float32Array | null = null;
  private atlas: DataTexture | null = null;
  private inst: LeafInstances | null = null;
  readonly bu: BranchUniforms = branchUniforms();
  readonly lu: LeafUniforms = leafUniforms();
  /** Cuadros seguidos sin usarse: la escena la desarma cuando pasa de un tope. */
  idle = 0;

  constructor(v: PlantView, ctx: BuildContext3D) {
    const sk = v.sk;
    this.group.name = "planta";
    if (sk.count > 1) {
      // el pasto, como cintas (grass3d.ts); lo demás, tubos
      const T: TubeData & { ao?: Float32Array } = v.look.blades !== undefined ? buildBlades(sk, v.look.blades) : buildTubes(sk, { dpr: ctx.dpr, flare: v.look.bark?.spec.flare ?? 0 });
      if (T.vertices > 0) {
        const g = new BufferGeometry();
        g.setAttribute("position", new BufferAttribute(T.offset, 3));
        g.setAttribute("normal", new BufferAttribute(T.normal, 3));
        g.setAttribute("uv", new BufferAttribute(T.uv, 2));
        g.setAttribute("aNodes", new BufferAttribute(T.nodes, 3));
        g.setAttribute("aGrow", new BufferAttribute(T.grow, 3));
        g.setAttribute("aTone", new BufferAttribute(T.tone, 1));
        g.setAttribute("aAO", new BufferAttribute(T.ao ?? branchShade(v, T.nodes, T.vertices), 1));
        g.setIndex(new BufferAttribute(T.index, 1));
        const rows = poseRows(sk.count);
        this.poseData = new Float32Array(POSE_W * rows * 4);
        this.pose = new DataTexture(this.poseData, POSE_W, rows, RGBAFormat, FloatType);
        this.pose.magFilter = NearestFilter; this.pose.minFilter = NearestFilter;
        this.bu.uPose.value = this.pose;
        v.look.stems.forEach((c, k) => { if (k < 8) this.bu.uStems.value[k].set(c); });
        const { material, depth } = branchMaterials(this.bu, ctx.bark(v));
        if (T.ao) { material.side = DoubleSide; depth.side = DoubleSide; }
        const m = new Mesh(g, material);
        m.customDepthMaterial = depth;
        m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
        this.branches = m;
        this.group.add(m);
      }
    }
    const S = sk.leaves, F = sk.flowers;
    // las flores van aparte (flowers3d.ts), con la pose de la planta: la textura existe aunque no
    // haya ramas que dibujar
    if (F.count > 0) {
      if (!this.pose) {
        const rows = poseRows(sk.count);
        this.poseData = new Float32Array(POSE_W * rows * 4);
        this.pose = new DataTexture(this.poseData, POSE_W, rows, RGBAFormat, FloatType);
        this.pose.magFilter = NearestFilter; this.pose.minFilter = NearestFilter;
        this.bu.uPose.value = this.pose;
      }
      this.flowers = new FlowerMesh(v, this.bu.uPose, ctx.dpr, ctx.anisotropy);
      this.group.add(this.flowers.object);
    }
    if (S.count > 0) {
      const variants = pickVariants(S);
      const geoms: LeafGeom[] = [], colors: string[] = [], lengths: number[] = [];
      for (let k = 0; k < variants.rep.length; k++) {
        const i = variants.rep[k];
        geoms.push(v.leaves.geoms[i]); colors.push(v.leaves.colors[i]);
        lengths.push(0);
      }
      let meanL = 0;
      for (let i = 0; i < S.count; i++) { lengths[variants.of[i]] = Math.max(lengths[variants.of[i]], S.length[i]); meanL += S.length[i]; }
      meanL /= Math.max(1, S.count);
      const A = paintAtlas({
        geoms, colors, lengths, spec: v.look.leaf, palette: v.palette, stem: v.look.stems[v.look.stems.length - 1], dpr: ctx.dpr,
      });
      this.cells = A.cells;
      const tex = new DataTexture(A.data, A.width, A.height, RGBAFormat, UnsignedByteType);
      tex.colorSpace = SRGBColorSpace;
      tex.generateMipmaps = true;
      tex.minFilter = LinearMipmapLinearFilter; tex.magFilter = LinearFilter;
      tex.anisotropy = ctx.anisotropy;
      tex.needsUpdate = true;
      this.atlas = tex;
      const look = { ...leafLook3D(v.look.leaf, !!sk.crown, meanL), ...(ctx.look3D?.(v) ?? {}) };
      this.look = look;
      let maxL = 0;
      for (let i = 0; i < S.count; i++) maxL = Math.max(maxL, S.length[i]);
      const layers = leafLayers(look, maxL, ctx.dpr);
      applyLeafLook(this.lu, look, layers);
      const I = buildLeafInstances(v, { variants, cells: A.cells, look, toSun: ctx.toSun, seed: hashSeed(sk.count, 0x3d), flowers: false });
      this.inst = I;
      for (let i = 0; i < S.count; i++) if (v.leaves.geoms[i]) ctx.own(v.leaves.geoms[i], this, variants.of[i]);
      const big = meanL > 40;
      const g = leafGrid(big ? 6 : 4, big ? 3 : 2, layers);
      const at = (name: string, arr: Float32Array, size: number, dynamic: boolean) => {
        const a = new InstancedBufferAttribute(arr, size);
        if (dynamic) a.setUsage(35048); // DYNAMIC_DRAW
        g.setAttribute(name, a);
      };
      at("aBase", I.base, 4, true); at("aTip", I.tip, 3, true); at("aNorm", I.norm, 3, true);
      at("aBox", I.box, 4, false); at("aShape", I.shape, 4, false); at("aCellF", I.cellF, 4, false); at("aCellB", I.cellB, 4, false);
      at("aTint", I.tint, 3, false); at("aMisc", I.misc, 4, false);
      g.instanceCount = I.count;
      const { material, depth } = leafMaterials(this.lu, tex);
      const m = new Mesh(g, material);
      m.customDepthMaterial = depth;
      m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
      this.leaves = m;
      this.group.add(m);
      // los racimos: hojas chicas, un cuadro de 2 × 2 (dobla por el nervio y se curva); una aguja
      // es una cinta sin doblez ni curva, un cuadro solo
      const cg = v.look.leaf.form === "needle" ? leafGrid(1, 1) : leafGrid(2, 2);
      this.clusters = clusterMesh(v, { variants, cells: A.cells, look, toSun: ctx.toSun, seed: hashSeed(sk.count, 0xc1) }, cg, this.lu, this.bu, tex);
      if (this.clusters) this.group.add(this.clusters);
      // las que caen: la misma forma y el mismo material, con todos sus datos por cuadro
      const cap = Math.min(256, Math.max(32, S.count));
      this.fallenCap = cap;
      const fg = leafGrid(4, 2, layers);
      for (const [name, size] of [["aBase", 4], ["aTip", 3], ["aNorm", 3], ["aBox", 4], ["aShape", 4], ["aCellF", 4], ["aCellB", 4], ["aTint", 3], ["aMisc", 4]] as const) {
        const a = new InstancedBufferAttribute(new Float32Array(cap * size), size);
        a.setUsage(35048);
        fg.setAttribute(name, a);
      }
      fg.instanceCount = 0;
      const fm = new Mesh(fg, material);
      fm.customDepthMaterial = depth;
      fm.castShadow = true; fm.receiveShadow = true; fm.frustumCulled = false;
      this.fallen = fm;
      this.group.add(fm);
      const C = I.crown;
      this.lu.uCrownR.value = [C.rx, C.ry, C.rz];
    }
  }

  get object() {
    return this.group;
  }

  /** Lo de este cuadro: la pose, las hojas, el crecimiento y lo que se desvanece. */
  update(v: PlantView, f: Frame3D) {
    const time = f.time;
    this.idle = 0;
    this.bu.uProgress.value = v.progress;
    this.bu.uOpening.value = v.opening;
    this.bu.uAlpha.value = v.alpha;
    this.lu.uAlpha.value = v.alpha;
    if (this.pose && this.poseData) {
      packPose(v.bend, this.poseData);
      this.pose.needsUpdate = true;
    }
    this.flowers?.update(v, f);
    if (this.inst && this.leaves) {
      updateLeafInstances(this.inst, v, time);
      const g = this.leaves.geometry;
      g.getAttribute("aBase").needsUpdate = true;
      g.getAttribute("aTip").needsUpdate = true;
      g.getAttribute("aNorm").needsUpdate = true;
      // la copa se va con lo que se movió la raíz (una tarjeta que se arrastra)
      const C = this.inst.crown, b = v.bend, s = v.sk;
      this.lu.uCrownC.value = [C.x + b.x[0] - s.x[0], C.y + b.y[0] - s.y[0], C.z + b.z[0] - s.z[0]];
    }
  }

  private nFallen = 0;

  /** Empieza a juntar las hojas sueltas de este cuadro. */
  beginFallen() {
    this.nFallen = 0;
  }

  /**
   * Una hoja suelta de esta planta: su centro y orientación de la física, su variante y su color
   * de ahora (se seca al apoyarse). `alpha` la desvanece.
   */
  pushFallen(f: FallingLeaves, j: number, variant: number, color: string, alpha: number) {
    const m = this.fallen, cell = this.cells[variant];
    if (!m || !cell || this.nFallen >= this.fallenCap) return;
    const g = m.geometry, i = this.nFallen++;
    const set = (name: string, size: number, vals: ArrayLike<number>) => {
      (g.getAttribute(name).array as Float32Array).set(vals, i * size);
    };
    const t0 = f.tip[j * 3], t1 = f.tip[j * 3 + 1], t2 = f.tip[j * 3 + 2], L = f.len[j];
    // la física describe la hoja suelta por su centro; la malla, desde su base
    set("aBase", 4, [f.x[j] - t0 * L * 0.5, f.y[j] - t1 * L * 0.5, f.z[j] - t2 * L * 0.5, L]);
    set("aTip", 3, [t0, t1, t2]);
    set("aNorm", 3, [f.normal[j * 3], f.normal[j * 3 + 1], f.normal[j * 3 + 2]]);
    set("aBox", 4, cell.box);
    // que no sea papel plano (b3-guias): al caer, la lámina se flexiona con cada vaivén (el aire la
    // carga de un lado y del otro); al secarse en el suelo se ahueca, con los bordes hacia arriba
    const dry = f.dry[j], flex = Math.sin(f.phase[j] * 2);
    const fold = (this.look?.fold ?? 0.3) * (0.9 + 0.3 * flex) + 0.45 * dry;
    const curl = (this.look?.curl ?? -0.3) * (0.7 + 0.5 * flex) * (1 - 0.6 * dry) + 0.5 * dry;
    set("aShape", 4, [f.geom[j]?.line ? -1 : fold, curl, f.flip[j] < 0 ? -1 : 1, this.look?.translucency ?? 0.5]);
    set("aCellF", 4, cell.front);
    set("aCellB", 4, cell.back);
    tint(color, cell.color, TMP);
    set("aTint", 3, TMP);
    set("aMisc", 4, [1, 1, 0, Math.max(0, Math.min(1, alpha))]);
  }

  /** Cierra el cuadro: sube lo juntado. */
  endFallen() {
    const m = this.fallen;
    if (!m) return;
    const g = m.geometry as InstancedBufferGeometry;
    g.instanceCount = this.nFallen;
    m.visible = this.nFallen > 0;
    if (!this.nFallen) return;
    for (const name of ["aBase", "aTip", "aNorm", "aBox", "aShape", "aCellF", "aCellB", "aTint", "aMisc"]) {
      const a = g.getAttribute(name) as InstancedBufferAttribute;
      a.clearUpdateRanges();
      a.addUpdateRange(0, this.nFallen * a.itemSize);
      a.needsUpdate = true;
    }
  }

  dispose() {
    for (const m of [this.branches, this.leaves, this.fallen, this.clusters]) {
      if (!m) continue;
      m.geometry.dispose();
      (m.material as { dispose(): void }).dispose();
      (m.customDepthMaterial as { dispose(): void } | undefined)?.dispose();
    }
    this.flowers?.dispose();
    this.pose?.dispose();
    this.atlas?.dispose();
    this.group.removeFromParent();
  }
}

/**
 * Cuánta luz recibe cada vértice de las ramas: en una planta con copa, menos hacia adentro (la
 * tapan las hojas); el tronco bajo la copa queda a media luz, no negro. Sin copa, toda.
 */
function branchShade(v: PlantView, nodes: Float32Array, n: number): Float32Array {
  const out = new Float32Array(n).fill(BRANCH_LIGHT);
  const C = v.sk.crown;
  if (!C) return out;
  const sk = v.sk;
  for (let i = 0; i < n; i++) {
    const k = nodes[i * 3 + 1];
    const r = crownShell(C, sk.x[k], sk.y[k], sk.z[k]);
    const s = Math.min(1, Math.max(0, (r - 0.2) / 0.8));
    out[i] = BRANCH_LIGHT * (0.5 + 0.5 * s * s * (3 - 2 * s));
  }
  return out;
}

/** Las ramas reciben menos que las hojas: con la luz calibrada para hojas, la corteza brillaba. */
const BRANCH_LIGHT = 0.72;

const TMP = new Float32Array(3);
const A3 = [0, 0, 0], B3 = [0, 0, 0];
const tintCache = new Map<string, [number, number, number]>();

/** El tinte de un color sobre el de su variante, en lineal (cacheado: pocos colores se repiten mucho). */
function tint(color: string, base: string, out: Float32Array) {
  const key = color + base;
  let t = tintCache.get(key);
  if (!t) {
    linearRGB(color, A3); linearRGB(base, B3);
    t = [0, 1, 2].map((k) => Math.min(5, Math.max(0.2, (A3[k] + 1e-4) / (B3[k] + 1e-4)))) as [number, number, number];
    if (tintCache.size > 4000) tintCache.clear();
    tintCache.set(key, t);
  }
  out[0] = t[0]; out[1] = t[1]; out[2] = t[2];
}
