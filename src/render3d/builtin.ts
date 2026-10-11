/* Los dibujos que trae el renderizador 3D: ramas, hojas y flores de toda planta que no sea un
 * cuerpo, el cuerpo de los cactus (bodies.ts), las hojas carnosas de las suculentas
 * (succulent3d.ts) y el macetero como cuerpo de revolución con la piel
 * de su terminación (potmesh.ts).
 */

import { CactusMesh } from "./bodies";
import { PlantMesh } from "./plant3d";
import { PotMesh } from "./potmesh";
import { FleshyPart, isFleshy } from "./succulent3d";
import { registerPlantDrawer, registerPotDrawer } from "./registry";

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
  // las suculentas: hojas carnosas con grosor (succulent3d.ts); sus tallos y flores, con el de omisión
  registerPlantDrawer({
    name: "suculentas", exclusive: true,
    accepts: isFleshy,
    build: (v, ctx) => new FleshyPart(v, ctx),
  });
  registerPotDrawer({
    name: "revolución",
    accepts: () => true,
    build: (pv, palette, ctx) => new PotMesh(pv, palette, ctx),
  });
}
