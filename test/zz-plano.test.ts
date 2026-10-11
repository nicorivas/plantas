import { it } from "vitest";
// Una sonda, no una prueba: cuánto se reparten las ramas de cada árbol en profundidad y hacia
// dónde crecen (diagnóstico del 11-oct-2026, informes/2026-10-11-arboles/). Corre solo con
// PLANO=<carpeta>: deja ahí plano.txt (las medidas) y plano.json (los esqueletos, para dibujarlos).
import * as T from "../src/species/trees";
import { tree, bush } from "../src/species/tree";
import { GROUND, context, growIn } from "./helpers";

// el tercer valor, si está, fija la z del pie (para probar dónde plantar)
const L: [string, () => any, number?][] = [
  ["oak", () => T.oak()], ["maple", () => tree({ height: 500, width: 600, leaf: "maple", leafSize: 13, autumn: true })],
  ["birch", () => T.birch()], ["beech", () => T.beech()], ["planeTree", () => T.planeTree()], ["peumo", () => T.peumo()],
  ["quillay", () => T.quillay()], ["stonePine", () => T.stonePine()], ["olive", () => T.olive()], ["tree", () => tree()],
  ["sequoia", () => T.sequoia()],
  ["bush", () => bush({ height: 110 })],
  ["oak kz=1", () => T.oak({ depth: 1 })],
];
const env = (globalThis as any).process.env.PLANO as string | undefined;
const pct = (a: number[], p: number) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor((s.length - 1) * p)]; };

it.skipIf(!env)("plano", async () => {
  const fs = "node:fs";
  const { writeFileSync } = await import(/* @vite-ignore */ fs);
  const rows: string[] = [];
  const dump: Record<string, unknown> = {};
  for (const [n, f, zz] of L) {
    const sp = f();
    const ctx0 = context(GROUND, 0, 0.5, [GROUND], 11);
    const g = zz ? { skeleton: sp.grow({ ...ctx0, z: zz }).skeleton } : growIn(sp, ctx0).grown;
    const sk = g.skeleton, P = sk.parent;
    let T0 = 1; while (T0 < sk.count && P[T0] === T0 - 1) T0++;
    const cr = sk.crown!;
    const xs: number[] = [], zs: number[] = [];
    let near = 0;
    // por segmento de rama: cuánto avanza de costado (|dx|) y en profundidad (|dz|), hacia quien mira y hacia la pared
    let sx = 0, sz = 0, fwd = 0, back = 0, totH = 0;
    const sec = new Float64Array(8);
    for (let i = T0; i < sk.count; i++) {
      const p = P[i]; if (p < 0) continue;
      xs.push(sk.x[i] - cr.x); zs.push(sk.z[i] - cr.z);
      if (sk.z[i] < 12) near++;
      const dx = sk.x[i] - sk.x[p], dz = sk.z[i] - sk.z[p];
      sx += Math.abs(dx); sz += Math.abs(dz); if (dz > 0) fwd += dz; else back -= dz;
      const h = Math.hypot(dx, dz); totH += h;
      const a = Math.atan2(dz, dx); sec[((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8] += h;
    }
    // las ramas madre: el primer hijo fuera del tronco de cada nodo del tronco, y hasta dónde llega su rama
    const kids: number[][] = Array.from({ length: sk.count }, () => []);
    for (let i = 1; i < sk.count; i++) if (P[i] >= 0) kids[P[i]].push(i);
    const sc: { az: number; dx: number; dz: number }[] = [];
    for (let t = 0; t < T0; t++) for (const c of kids[t]) {
      if (c < T0) continue;
      let maxX = 0, maxZ = 0; const st = [c];
      while (st.length) { const k = st.pop()!; maxX = Math.max(maxX, Math.abs(sk.x[k] - sk.x[t])); maxZ = Math.max(maxZ, Math.abs(sk.z[k] - sk.z[t])); st.push(...kids[k]); }
      sc.push({ az: Math.atan2(sk.z[c] - sk.z[t], sk.x[c] - sk.x[t]) * 180 / Math.PI, dx: maxX, dz: maxZ });
    }
    if (["oak", "maple", "beech", "birch", "bush"].includes(n)) dump[n] = { T0, crown: cr, x: Array.from(sk.x), y: Array.from(sk.y), z: Array.from(sk.z), parent: Array.from(P), radius: Array.from(sk.radius) };
    const sd = (a: number[]) => Math.sqrt(a.reduce((s, v) => s + v * v, 0) / a.length);
    const wX = pct(xs, 0.95) - pct(xs, 0.05), wZ = pct(zs, 0.95) - pct(zs, 0.05);
    const s8 = Array.from(sec).map((v) => Math.round((100 * v) / totH));
    rows.push(`${n.padEnd(10)} nodos ${String(sk.count).padStart(5)} tronco ${String(T0).padStart(3)} | σx ${sd(xs).toFixed(0).padStart(4)} σz ${sd(zs).toFixed(0).padStart(4)} σz/σx ${(sd(zs) / sd(xs)).toFixed(2)} | ancho90 x ${wX.toFixed(0).padStart(4)} z ${wZ.toFixed(0).padStart(4)} | copa rx ${cr.rx.toFixed(0)} rz ${cr.rz.toFixed(0)} cz ${cr.z.toFixed(0)} z-tronco ${sk.z[T0 - 1].toFixed(0)} | Σ|dz|/Σ|dx| ${(sz / sx).toFixed(2)} adelante/atrás ${(fwd / Math.max(1, back)).toFixed(1)} | <12px de la pared ${((100 * near) / xs.length).toFixed(0)}% | sectores(+x,+x+z,+z,-x+z,-x,-x-z,-z,+x-z) ${s8.join(" ")}`);
    rows.push(`           madres ${sc.length}: ` + sc.map((s) => `${s.az.toFixed(0)}°(x${s.dx.toFixed(0)},z${s.dz.toFixed(0)})`).join(" "));
  }
  writeFileSync(`${env}/plano.txt`, rows.join("\n")); writeFileSync(`${env}/plano.json`, JSON.stringify(dump));
});
