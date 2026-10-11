import { it } from "vitest";
// Una sonda, no una prueba: ¿tiritan las hojas que tocan el suelo? Corre solo con TIRITAR=1.
// Para cada planta baja sobre el suelo: cuántas hojas tocan algo, y en esas, cuánto salta el
// aleteo de un cuadro al siguiente (|Δφ| medio y p99) y cuántas veces por segundo cambia de sentido.
import * as P from "../src";
import { rng } from "../src/core/rng";
import { DEFAULT_LEAF, LeafModel } from "../src/physics/leaves";
import { dressLeaves } from "../src/plant";
import { mocha } from "../src/render/palette";
import { Wind } from "../src/physics/wind";
import { GROUND, context, growIn, placePins } from "./helpers";

const env = (globalThis as any).process.env.TIRITAR as string | undefined;
const DT = 1 / 60;
const all = P as unknown as Record<string, (o?: unknown) => P.Species>;

export function tiritar(name: string, opts: unknown, windStrength: number, frames = 600) {
  const sp = all[name](opts);
  const { grown, model } = growIn(sp, context(GROUND, 0, 0.5, [GROUND], 5));
  placePins(grown, model, GROUND);
  model.rebuild([], []);
  const leaves = new LeafModel(grown.skeleton.leaves, { ...DEFAULT_LEAF, ...sp.leaf }, rng(1));
  dressLeaves(leaves, sp.look(mocha), mocha, 9);
  const wind = new Wind(3, { strength: windStrength });
  const n = grown.skeleton.leaves.count;
  const prev = new Float32Array(n), dprev = new Float32Array(n), touch = new Uint8Array(n);
  const jumps: number[] = [];
  let flips = 0;
  for (let k = 0; k < frames; k++) {
    wind.advance(DT);
    model.step(DT, (_i, x, y, o) => wind.at(x, y, o), [GROUND], []);
    // la tierra no es un sólido de la planta en el jardín: aquí el suelo es lo que se toca
    leaves.step(DT, k * DT, model, -Math.PI / 2, wind, null, [GROUND], [], rng(k), null);
    for (let i = 0; i < n; i++) {
      const step = leaves.phi[i] - prev[i];
      if (k > 60) {
        if (leaves.contact[i]) touch[i] = 1;
        if (touch[i]) {
          jumps.push(Math.abs(step));
          if (step * dprev[i] < 0 && Math.abs(step) > 0.02) flips++;
        }
      }
      dprev[i] = step; prev[i] = leaves.phi[i];
    }
  }
  let t = 0; for (let i = 0; i < n; i++) t += touch[i];
  jumps.sort((a, b) => a - b);
  const mean = jumps.reduce((s, v) => s + v, 0) / Math.max(1, jumps.length);
  const p99 = jumps[Math.floor(jumps.length * 0.99)] ?? 0;
  const secs = (frames - 60) * DT;
  return { leaves: n, touching: t, mean, p99, flipsPerLeafSec: t ? flips / t / secs : 0 };
}

it.skipIf(!env)("tiritar", () => {
  const rows: string[] = [];
  for (const [name, o] of [["calathea", {}], ["monstera", {}], ["alocasia", {}], ["bostonFern", {}], ["fittonia", {}], ["begonia", {}], ["peperomia", {}], ["bush", { height: 110 }]] as const)
    for (const w of [0, 0.4]) {
      const r = tiritar(name, o, w);
      rows.push(`${name.padEnd(11)} viento ${w}  hojas ${String(r.leaves).padStart(4)} tocan ${String(r.touching).padStart(4)}  |Δφ| medio ${r.mean.toFixed(4)} p99 ${r.p99.toFixed(3)}  cambios de sentido/hoja/s ${r.flipsPerLeafSec.toFixed(2)}`);
    }
  const fs = "node:fs";
  return import(/* @vite-ignore */ fs).then(({ writeFileSync }) => writeFileSync(`${env}/tiritar.txt`, rows.join("\n")));
});
