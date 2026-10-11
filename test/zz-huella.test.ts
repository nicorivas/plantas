import { it } from "vitest";
// Una sonda, no una prueba: la huella de cada árbol con nombre (su esqueleto con una semilla fija),
// para comprobar que pasar las recetas a la tabla no cambia ningún árbol. Corre con HUELLA=<archivo>.
import * as T from "../src/species/trees";
import { conifer } from "../src/species/conifer";
import { tree } from "../src/species/tree";
import { GROUND, context, growIn } from "./helpers";

const env = (globalThis as any).process.env.HUELLA as string | undefined;
const L: [string, () => any][] = [
  ...Object.entries(T).filter(([n, f]) => typeof f === "function" && !["fromTable", "japaneseMaple", "cherry", "silverFir"].includes(n)).map(([n, f]) => [n, () => (f as () => any)()] as [string, () => any]),
  // los de antes de la tabla, tal cual los planta el vivero, y sus registros nuevos (deben dar lo mismo)
  ["arce", () => tree({ height: 210, width: 280, crown: "spreading", leaf: "maple", leafSize: 9, autumn: true, bark: "beech" })],
  ["cerezo", () => tree({ height: 290, width: 290, leaf: "ovate", blossoms: 0.55 })],
  ["abeto", () => conifer({ height: 270 })],
  ["japaneseMaple=arce", () => T.japaneseMaple?.()],
  ["cherry=cerezo", () => T.cherry?.()],
  ["silverFir=abeto", () => T.silverFir?.()],
];
it.skipIf(!env)("huella", async () => {
  const fs = "node:fs";
  const { writeFileSync } = await import(/* @vite-ignore */ fs);
  const out: Record<string, string> = {};
  for (const [n, f] of L) {
    if (!f()) continue;
    const sk = growIn(f(), context(GROUND, 0, 0.5, [GROUND], 5)).grown.skeleton;
    let h = 0;
    const mixIn = (v: number) => { h = (Math.imul(h ^ Math.round(v * 1000), 2654435761) + 0x9e3779b9) >>> 0; };
    for (let i = 0; i < sk.count; i++) { mixIn(sk.x[i]); mixIn(sk.y[i]); mixIn(sk.z[i]); mixIn(sk.radius[i]); }
    for (let i = 0; i < sk.leaves.count; i++) { mixIn(sk.leaves.length[i]); mixIn(sk.leaves.tip[i * 3] || 0); }
    out[n] = `${sk.count}:${sk.leaves.count}:${h.toString(16)}`;
  }
  writeFileSync(env, JSON.stringify(out, null, 1));
});
