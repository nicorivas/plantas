/* Los racimos de hojas en la escena 3D (el modelo, en `species/twigs.ts`).
 *
 * Un racimo viaja rígido con la pose de su nodo, y esa pose ya está en la textura de la planta
 * (`pose.ts`). Así que sus hojas no cuestan nada por cuadro en la CPU: son una malla de
 * instancias aparte, con lo de cada hoja en reposo (la unión desde su nodo, la punta y la normal)
 * y el sombreador las lleva a la pose de ahora con `nodePos` y `nodeRot`, como a las ramas. Con
 * 20.000 hojas por árbol, hacerlo en la CPU y subirlas en cada cuadro costaba ~2 ms.
 *
 * El material es el de las hojas (`leafMaterials`: atlas, haz y envés, normales de la copa,
 * contraluz) con un paso más al principio del vértice. Lo fijo de cada hoja (celda, tinte,
 * doblez, luz de la copa) sigue las mismas reglas que las hojas sueltas de `leaves3d.ts`.
 * Lo que arma la malla es puro y se prueba en node.
 */

import { InstancedBufferAttribute, type InstancedBufferGeometry, type Material, Mesh, type Texture } from "three";
import { rng } from "../core/rng";
import type { PlantView } from "../plant";
import { crownShell } from "../skeleton";
import type { AtlasCell, Variants } from "./atlas";
import { type LeafLook3D, crownOf, pathToSun } from "./leaves3d";
import { linearRGB } from "./light";
import { type BranchUniforms, type LeafUniforms, leafMaterials } from "./materials";
import { POSE_GLSL } from "./pose";

/** Lo de cada hoja de los racimos de una planta, todo fijo. */
export interface ClusterInstances {
  count: number;
  /** La unión desde su nodo, en reposo, y el largo de la hoja. */
  base: Float32Array;
  /** Punta y normal del haz, en reposo. */
  tip: Float32Array;
  norm: Float32Array;
  /** (nodo, nacimiento del racimo): de qué nodo toma la pose y cuándo aparece. */
  rig: Float32Array;
  box: Float32Array;
  shape: Float32Array;
  cellF: Float32Array;
  cellB: Float32Array;
  tint: Float32Array;
  misc: Float32Array;
}

export interface ClusterBuildOptions {
  variants: Variants;
  cells: AtlasCell[];
  look: LeafLook3D;
  toSun: readonly number[];
  seed: number;
}

/**
 * Arma las instancias de los racimos. Cada hoja toma la celda del atlas y el color de su hoja de
 * referencia (una hoja suelta de ese nodo o de uno cercano), con un poco de azar en el tono: una
 * ramita no es de un verde parejo. La luz de la copa (cielo, sol por la copa) se calcula donde
 * queda la hoja, no en su nodo: un racimo grande asoma afuera de la copa.
 */
export function buildClusterInstances(v: PlantView, o: ClusterBuildOptions): ClusterInstances | null {
  const C = v.sk.clusters;
  if (!C || !C.leaves) return null;
  const n = C.leaves;
  const I: ClusterInstances = {
    count: n,
    base: new Float32Array(n * 4), tip: new Float32Array(n * 3), norm: new Float32Array(n * 3), rig: new Float32Array(n * 2),
    box: new Float32Array(n * 4), shape: new Float32Array(n * 4), cellF: new Float32Array(n * 4), cellB: new Float32Array(n * 4),
    tint: new Float32Array(n * 3), misc: new Float32Array(n * 4),
  };
  const sk = v.sk, crown = crownOf(v), crowned = !!sk.crown, L3 = o.look;
  const r = rng(o.seed ^ 0x7a19);
  const a = [0, 0, 0], b = [0, 0, 0];
  let lastRef = -1;
  // en latte el cielo (el hemisferio) pesa más y llena la sombra: el interior, más hondo
  // y el sol que llega por la copa también: si no, en latte el lado de la sombra quedaba casi
  // igual de claro que el del sol (1,1 veces, contra 1,7 en mocha)
  const latte = v.palette.name === "latte";
  const deep = latte ? 0.38 : 0.5, sun0 = latte ? 0.3 : 0.42, sunK = latte ? 1.4 : 1.1, sideK = latte ? 0.5 : 0.25;
  const g = [0, 0, 0];
  for (let j = 0; j < n; j++) {
    const ref = C.ref[j], cell = o.cells[o.variants.of[ref]];
    const c = C.of[j], k = C.node[c], j3 = j * 3, j4 = j * 4;
    I.base[j4] = C.off[j3]; I.base[j4 + 1] = C.off[j3 + 1]; I.base[j4 + 2] = C.off[j3 + 2]; I.base[j4 + 3] = C.length[j];
    I.tip.set(C.tip.subarray(j3, j3 + 3), j3);
    I.norm.set(C.normal.subarray(j3, j3 + 3), j3);
    I.rig[j * 2] = k; I.rig[j * 2 + 1] = C.birth[c];
    if (!cell) { I.base[j4 + 3] = 0; continue; }
    I.box.set(cell.box, j4); I.cellF.set(cell.front, j4); I.cellB.set(cell.back, j4);
    if (ref !== lastRef) { linearRGB(v.leaves.colors[ref] ?? cell.color, a); linearRGB(cell.color, b); lastRef = ref; }
    const t = 1 + (r() - 0.5) * 0.16;
    for (let q = 0; q < 3; q++) I.tint[j3 + q] = Math.min(5, Math.max(0.2, ((a[q] + 1e-4) / (b[q] + 1e-4)) * t));
    const line = !!v.leaves.geoms[ref]?.line;
    I.shape[j4] = line ? -1 : L3.fold * (0.6 + 0.8 * r());
    I.shape[j4 + 1] = line ? 0 : L3.curl * (0.5 + r());
    I.shape[j4 + 2] = C.flip[j];
    I.shape[j4 + 3] = L3.translucency;
    // la luz de la copa donde queda la hoja: la regla de `leaves3d.ts`, más honda. Con racimos la
    // copa tiene varias veces las hojas, y las de adentro quedan detrás de muchas más
    const x = sk.x[k] + C.off[j3] + C.tip[j3] * C.length[j] * 0.5;
    const y = sk.y[k] + C.off[j3 + 1] + C.tip[j3 + 1] * C.length[j] * 0.5;
    const z = sk.z[k] + C.off[j3 + 2] + C.tip[j3 + 2] * C.length[j] * 0.5;
    const rr = crownShell(crown, x, y, z, g);
    const s = Math.min(1, Math.max(0, (rr - 0.1) / 0.85)), ss = s * s * (3 - 2 * s);
    const back = Math.min(1, Math.max(0, (crown.z - z) / crown.rz));
    // el lado de la sombra recibe menos cielo: la copa misma le tapa la mitad del cielo que da
    // al sol. Sin esto, en latte el cielo (blanco y fuerte) llenaba la sombra y la copa salía
    // plana: el lado del sol ya satura el verde, así que el contraste se gana abajo
    const gl = Math.hypot(g[0], g[1], g[2]) || 1;
    const side = (g[0] * o.toSun[0] + g[1] * o.toSun[1] + g[2] * o.toSun[2]) / gl;
    const shadeSide = 1 - sideK * Math.min(1, Math.max(0, 0.5 - 0.5 * side)) * Math.min(1, rr * 1.4);
    I.misc[j4] = (crowned ? deep + (1 - deep) * ss : 0.78 + 0.22 * ss) * (1 - 0.3 * back) * shadeSide;
    I.misc[j4 + 1] = sun0 + (1 - sun0) * Math.exp(-sunK * pathToSun(crown, x, y, z, o.toSun));
    // un poco más redondas que las sueltas: el racimo es la masa que la luz modela
    I.misc[j4 + 2] = line ? 0.85 : Math.min(0.92, L3.round + 0.08);
    I.misc[j4 + 3] = 1;
  }
  return I;
}

/*
 * El paso que se agrega al vértice de las hojas: la unión, la punta y la normal salen de la pose
 * del nodo (aRig.x) y crecen con la planta desde que nace el racimo (aRig.y). El resto del
 * sombreador de las hojas no se entera: lee `aBase`, `aTip` y `aNorm`, que aquí pasan a ser las
 * variables que calcula `rig()`.
 */
const RIG_GLSL = /* glsl */ `
attribute vec2 aRig;
uniform float uGrow;
${POSE_GLSL}
vec4 rBase; vec3 rTip; vec3 rNorm;
void rig() {
  vec4 q = nodeRot(aRig.x);
  float s = clamp((uGrow - aRig.y) / 0.12, 0.0, 1.0);
  rBase = vec4(nodePos(aRig.x) + qrot(q, aBase.xyz) * s, aBase.w * s);
  rTip = qrot(q, aTip);
  rNorm = qrot(q, aNorm);
}
`;

/** Agrega `rig()` a un sombreador de hojas ya parchado. Exportado para probarlo sin WebGL. */
export function patchRig(vs: string): string {
  const decl = /attribute vec4 aBase;[^\n]*\n|attribute vec3 aTip;[^\n]*\n|attribute vec3 aNorm;[^\n]*\n/g;
  const decls = vs.match(decl) ?? [];
  if (decls.length !== 3 || !vs.includes("void main() {")) throw new Error("clusters: el sombreador de las hojas cambió");
  // las declaraciones quedan; el resto de los usos lee lo que calcula rig()
  let out = vs.replace(decl, (m) => `\u0000${decls.indexOf(m)}\u0000`);
  out = out.replace(/\baBase\b/g, "rBase").replace(/\baTip\b/g, "rTip").replace(/\baNorm\b/g, "rNorm");
  out = out.replace(/\u0000(\d)\u0000/g, (_, k) => decls[+k]);
  const at = out.lastIndexOf(decls[decls.length - 1]) + decls[decls.length - 1].length;
  out = out.slice(0, at) + RIG_GLSL + out.slice(at);
  return out.replace("void main() {", "void main() {\n  rig();");
}

function rigged<M extends Material>(m: M, bu: BranchUniforms, key: string): M {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    prev.call(m, s, r);
    Object.assign(s.uniforms, { uPose: bu.uPose, uGrow: bu.uProgress });
    s.vertexShader = patchRig(s.vertexShader);
  };
  m.customProgramCacheKey = () => key;
  return m;
}

/**
 * La malla de los racimos de una planta: `grid` es el cuadro subdividido de las hojas
 * (`leafGrid`), y comparte con las hojas sueltas el atlas y los uniformes de la copa, y con las
 * ramas la textura de pose y el crecimiento. Dos llamadas de dibujo más por árbol (la malla y su
 * sombra). Sin racimos, `null`.
 */
export function clusterMesh(
  v: PlantView, o: ClusterBuildOptions, grid: InstancedBufferGeometry, lu: LeafUniforms, bu: BranchUniforms, atlas: Texture,
): Mesh | null {
  const I = buildClusterInstances(v, o);
  if (!I || !bu.uPose.value) { grid.dispose(); return null; }
  const at = (name: string, arr: Float32Array, size: number) => grid.setAttribute(name, new InstancedBufferAttribute(arr, size));
  at("aBase", I.base, 4); at("aTip", I.tip, 3); at("aNorm", I.norm, 3); at("aRig", I.rig, 2);
  at("aBox", I.box, 4); at("aShape", I.shape, 4); at("aCellF", I.cellF, 4); at("aCellB", I.cellB, 4);
  at("aTint", I.tint, 3); at("aMisc", I.misc, 4);
  grid.instanceCount = I.count;
  const { material, depth } = leafMaterials(lu, atlas);
  const m = new Mesh(grid, rigged(material, bu, "plantas-leaf-rig"));
  m.customDepthMaterial = rigged(depth, bu, "plantas-leaf-rig-depth");
  m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
  m.name = "racimos";
  return m;
}
