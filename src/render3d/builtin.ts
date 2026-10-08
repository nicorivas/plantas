/* Los dibujos que trae el renderizador 3D: ramas, hojas y flores de toda planta que no sea un
 * cuerpo (los cactus van al 2D hasta que la tanda B registre el suyo), y el macetero como cuerpo
 * de revolución para cualquier forma.
 */

import { BufferAttribute, BufferGeometry, CylinderGeometry, Group, LineBasicMaterial, LineSegments, Mesh, MeshLambertMaterial } from "three";
import type { PotView } from "../plant";
import { potColors } from "../pot";
import type { Palette } from "../species/types";
import { linearRGB } from "./light";
import { withSun } from "./materials";
import { CactusMesh } from "./bodies";
import { PlantMesh } from "./plant3d";
import { lathe, potBase, potProfile, potSides, type PotMeshData } from "./pots3d";
import { type PotPart, registerPlantDrawer, registerPotDrawer } from "./registry";

const rgb = (c: string) => linearRGB(c) as [number, number, number];

function meshOf(D: PotMeshData, m: MeshLambertMaterial) {
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(D.position, 3));
  geo.setAttribute("normal", new BufferAttribute(D.normal, 3));
  geo.setAttribute("color", new BufferAttribute(D.color, 3));
  geo.setIndex(new BufferAttribute(D.index, 1));
  const o = new Mesh(geo, m);
  o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false;
  return o;
}

class PotMesh implements PotPart {
  readonly object = new Group();
  private mat = withSun(new MeshLambertMaterial({ vertexColors: true }));
  /** Las cuerdas de un macetero colgado: del borde del elemento a tres puntos del borde. */
  private cords: LineSegments | null = null;
  constructor(pv: PotView, palette: Palette) {
    const g = pv.geom, c = potColors(g.spec, palette);
    if (pv.hangFrom) {
      const geo = new BufferGeometry();
      geo.setAttribute("position", new BufferAttribute(new Float32Array(18), 3));
      this.cords = new LineSegments(geo, new LineBasicMaterial({ color: c.cord }));
      this.cords.frustumCulled = false;
      this.object.add(this.cords);
    }
    this.object.add(meshOf(lathe(potProfile(g, c), potSides(g), rgb), this.mat));
    const B = potBase(g, c);
    if (B.saucer) this.object.add(meshOf(lathe(B.saucer, 40, rgb), this.mat));
    for (const L of B.legs) {
      const leg = new Mesh(new CylinderGeometry(L.r, L.r * 0.8, L.h, 6), withSun(new MeshLambertMaterial({ color: L.col })));
      leg.position.set(L.x, g.spec.height + L.h / 2, L.z);
      leg.castShadow = true; leg.frustumCulled = false;
      this.object.add(leg);
    }
  }
  update(pv: PotView) {
    // el eje al medio de la caja, a la profundidad del macetero; y desde la boca hacia abajo
    this.object.position.set(pv.box.x + pv.box.w / 2, pv.box.y, pv.z);
    if (this.cords && pv.hangFrom) {
      const a = this.cords.geometry.getAttribute("position") as BufferAttribute, h = pv.geom.half[0];
      const hx = pv.hangFrom[0] - this.object.position.x, hy = pv.hangFrom[1] + 3 - pv.box.y;
      const ends = [[-h * 0.94, 0, h * 0.2], [h * 0.94, 0, h * 0.2], [0, 0, -h * 0.9]];
      ends.forEach(([x, y, z], k) => { a.setXYZ(2 * k, hx, hy, 0); a.setXYZ(2 * k + 1, x, y, z); });
      a.needsUpdate = true;
    }
  }
  dispose() {
    this.object.traverse((o) => {
      if (!(o instanceof Mesh) && !(o instanceof LineSegments)) return;
      o.geometry.dispose();
      (o.material as MeshLambertMaterial).dispose();
    });
    this.object.removeFromParent();
  }
}

let done = false;

/** Registra los dibujos de omisión (una vez). */
export function registerBuiltins() {
  if (done) return;
  done = true;
  registerPlantDrawer({
    name: "plantas",
    accepts: (v) => !(v.look.body && v.sk.body),
    build: (v, ctx) => new PlantMesh(v, ctx),
  });
  // los cactus: un cuerpo con costillas, areolas y espinas (bodies.ts), no ramas con hojas
  registerPlantDrawer({
    name: "cactus", exclusive: true,
    accepts: (v) => !!(v.look.body && v.sk.body),
    build: (v, ctx) => new CactusMesh(v, ctx),
  });
  registerPotDrawer({
    name: "revolución",
    accepts: () => true,
    build: (pv, palette) => new PotMesh(pv, palette),
  });
}
