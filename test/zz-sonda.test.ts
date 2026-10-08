import { it } from "vitest";
import * as T from "../src/species/trees";
import { tree, bush } from "../src/species/tree";
import { conifer } from "../src/species/conifer";
import { GROUND, context, growIn } from "./helpers";
const L: [string, () => any][] = [
  ["oak", () => T.oak()], ["maple", () => tree({ height: 500, width: 600, leaf: "maple", leafSize: 13, autumn: true })],
  ["birch", () => T.birch()], ["stonePine", () => T.stonePine()], ["beech", () => T.beech()], ["cypress", () => T.cypress()],
  ["araucaria", () => T.araucaria()], ["quillay", () => T.quillay()], ["peumo", () => T.peumo()], ["planeTree", () => T.planeTree()],
  ["olive", () => T.olive()], ["willow", () => tree({ height: 380, crown: "weeping", leaf: "willow", leafSize: 13, bark: "olive" })],
  ["tree", () => tree()], ["sequoia", () => T.sequoia()], ["mountainAsh", () => T.mountainAsh()], ["bush", () => bush({ height: 110 })], ["conifer", () => conifer({ height: 300 })],
];
it("sonda", () => {
  const only = (globalThis as any).process.env.SONDA?.split(",");
  for (const [n, f] of L) {
    if (only && !only.includes(n)) continue;
    const t0 = performance.now();
    const sk = growIn(f(), context(GROUND, 0, 0.5, [GROUND], 11)).grown.skeleton;
    const C = sk.clusters;
    let a = 0; for (let i = 0; i < sk.leaves.count; i++) a += sk.leaves.length[i] ** 2 * 0.3;
    if (C) for (let i = 0; i < C.leaves; i++) a += C.length[i] ** 2 * 0.3;
    const cr = sk.crown; const full = cr ? a / (Math.PI * cr.rx * cr.ry) : 0;
    console.log(`${n.padEnd(10)} lleno ${full.toFixed(1)} nodos ${sk.count} hojas ${sk.leaves.count} racimos ${C?.count ?? 0} hojas-racimo ${C?.leaves ?? 0} ms ${(performance.now() - t0).toFixed(0)}`);
  }
});
