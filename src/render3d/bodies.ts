/* Los dibujos 3D de los cuerpos: el cactus (body3d.ts) sube su cuerpo y sus instancias a
 * three.js. Cinco mallas por planta (cuerpo, esferas, puntos, pétalos y espinas) y tres más en la
 * pasada de sombras (las espinas y los puntos no dan sombra: medio px no se ve en la pared).
 */

import {
  BufferAttribute, BufferGeometry, DoubleSide, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, SphereGeometry,
  type Material,
} from "three";
import type { PlantView } from "../plant";
import { type CactusGeometry, type PartInstances, type Rigid, buildCactus, poseParts } from "./body3d";
import { linearRGB } from "./light";
import type { BuildContext3D, Part3D } from "./registry";
import { type RigidKind, type RigidUniforms, partTexture, rigidMaterials, rigidUniforms } from "./rigid";

const rgb = (c: string) => linearRGB(c) as [number, number, number];

/** Una grilla [0, 1] × [−½, ½] en x, y: la base de los pétalos y las cintas. */
function grid(sx: number, sy: number, shape?: (x: number, y: number) => [number, number, number]) {
  const g = new BufferGeometry();
  const pos: number[] = [], idx: number[] = [];
  for (let j = 0; j <= sy; j++) for (let i = 0; i <= sx; i++) {
    const x = i / sx, y = j / sy - 0.5;
    pos.push(...(shape ? shape(x, y) : [x, y, 0]));
  }
  for (let j = 0; j < sy; j++) for (let i = 0; i < sx; i++) {
    const a = j * (sx + 1) + i, b = a + 1, c = a + sx + 1, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Un pétalo: lanceolado, ahuecado (los bordes suben hacia `up`) y con la punta que se vuelve. */
export const petalShape = (x: number, y: number): [number, number, number] => {
  const w = Math.pow(Math.sin(Math.PI * Math.min(1, 0.08 + x * 0.95)), 0.7);
  const yy = y * w;
  return [x, yy, 1.4 * yy * yy - 0.35 * x * x];
};

let SHARED: { sphere: BufferGeometry; dot: BufferGeometry; petal: BufferGeometry; ribbon: BufferGeometry } | null = null;
function shared() {
  if (!SHARED) {
    const s = new SphereGeometry(1, 8, 5);
    // la malla unitaria va con x a lo largo: la esfera de three tiene los polos en y
    s.rotateZ(Math.PI / 2);
    const d = new SphereGeometry(1, 6, 3);
    d.rotateZ(Math.PI / 2);
    SHARED = { sphere: s, dot: d, petal: grid(5, 4, petalShape), ribbon: grid(3, 1) };
  }
  return SHARED;
}

/** Una malla de instancias sobre una geometría unitaria. */
function instanced(base: BufferGeometry, I: PartInstances, kind: RigidKind, U: RigidUniforms, shadow: boolean) {
  const g = new InstancedBufferGeometry();
  g.setIndex(base.getIndex());
  g.setAttribute("position", base.getAttribute("position"));
  g.setAttribute("normal", base.getAttribute("normal"));
  g.setAttribute("aPart", new InstancedBufferAttribute(I.part, 1));
  g.setAttribute("aOff", new InstancedBufferAttribute(I.off, 3));
  g.setAttribute("aAxis", new InstancedBufferAttribute(I.axis, 3));
  g.setAttribute("aUp", new InstancedBufferAttribute(I.up, 3));
  g.setAttribute("aScale", new InstancedBufferAttribute(I.scale, 3));
  g.setAttribute("color", new InstancedBufferAttribute(I.color, 3));
  g.instanceCount = I.count;
  const { material, depth } = rigidMaterials(U, kind, { side: DoubleSide, shadow });
  const m = new Mesh(g, material);
  if (depth) { m.customDepthMaterial = depth; m.castShadow = true; }
  m.receiveShadow = true; m.frustumCulled = false;
  return m;
}

/** Un cuerpo de cactus: sus partes rígidas, cada una con su transformación por cuadro. */
export class CactusMesh implements Part3D {
  readonly object = new Group();
  private parts: Rigid[];
  private U: RigidUniforms;
  private data: Float32Array;
  private tex: ReturnType<typeof partTexture>["tex"];
  readonly geometry: CactusGeometry;

  constructor(v: PlantView, _ctx: BuildContext3D) {
    const G = (this.geometry = buildCactus(v.sk, v.look.body!, rgb));
    this.parts = G.parts;
    const T = partTexture(G.parts.length);
    this.tex = T.tex; this.data = T.data;
    this.U = rigidUniforms(T.tex);
    this.object.name = "cactus";
    const B = G.body;
    if (B.index.length) {
      const g = new BufferGeometry();
      g.setAttribute("position", new BufferAttribute(B.position, 3));
      g.setAttribute("normal", new BufferAttribute(B.normal, 3));
      g.setAttribute("color", new BufferAttribute(B.color, 3));
      g.setAttribute("aPart", new BufferAttribute(B.part, 1));
      g.setIndex(new BufferAttribute(B.index, 1));
      const { material, depth } = rigidMaterials(this.U, "body");
      const m = new Mesh(g, material);
      m.customDepthMaterial = depth!;
      m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
      this.object.add(m);
    }
    const S = shared();
    if (G.blobs.count) this.object.add(instanced(S.sphere, G.blobs, "solid", this.U, true));
    if (G.dots.count) this.object.add(instanced(S.dot, G.dots, "solid", this.U, false));
    if (G.petals.count) this.object.add(instanced(S.petal, G.petals, "solid", this.U, true));
    if (G.ribbons.count) this.object.add(instanced(S.ribbon, G.ribbons, "ribbon", this.U, false));
  }

  update(v: PlantView) {
    const b = v.bend;
    poseParts(v.sk, this.parts, b.x, b.y, b.z, v.progress, this.data);
    this.tex.needsUpdate = true;
    this.U.uAlpha.value = v.alpha;
  }

  dispose() {
    const S = SHARED;
    this.object.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      // las geometrías unitarias son compartidas: solo se sueltan sus instancias
      const g = o.geometry as BufferGeometry;
      if (g !== S?.sphere && g !== S?.dot && g !== S?.petal && g !== S?.ribbon) g.dispose();
      (o.material as Material).dispose();
      (o.customDepthMaterial as Material | undefined)?.dispose();
    });
    this.tex.dispose();
    this.object.removeFromParent();
  }
}
