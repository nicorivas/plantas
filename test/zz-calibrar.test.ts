import { it } from "vitest";
// Una sonda, no una prueba: compara la arquitectura de árboles reales escaneados (convertidos con
// informes/2026-10-11-tabla-de-arboles/qsm_a_json.py) con la de un árbol de la tabla, y busca los
// parámetros de su forma que más se le acercan. Corre con CALIB=<carpeta> CALIB_ARBOL=<id de la
// tabla> CALIB_DATOS=<json de árboles reales> [CALIB_HABITO=forest] [CALIB_BUSCAR=1]; deja
// calib-<id>[-<hábito>].json y .txt.
import * as T from "../src/species/trees";
import { hashSeed } from "../src/core/rng";
import { type Metrics, type Tree3, fromSkeleton, measure } from "./medidas-arbol";
import { context, growIn } from "./helpers";

const P = (globalThis as any).process.env;
const env = P.CALIB as string | undefined;
const SUELO = { x: -4000, y: 6000, w: 8000, h: 60 };
const KEYS = ["widthRatio", "bole", "angleLow", "angleHigh", "divergence", "tipElevation", "dominance", "order2Angle", "order2Ratio", "leonardo", "areaRatio", "slender"] as const;
type K = (typeof KEYS)[number];
const q = (a: number[], p: number) => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); if (!s.length) return NaN; const i = (s.length - 1) * p, lo = Math.floor(i); return s[lo] + (s[Math.min(s.length - 1, lo + 1)] - s[lo]) * (i - lo); };
const stats = (ms: Metrics[]) => {
  const o: Record<string, [number, number, number]> = {};
  for (const k of KEYS) { const v = ms.map((m) => m[k] as number); o[k] = [q(v, 0.25), q(v, 0.5), q(v, 0.75)]; }
  for (const j of [0, 1, 2]) { const v = ms.map((m) => m.lengthProfile[j]); o[`length${j}`] = [q(v, 0.25), q(v, 0.5), q(v, 0.75)]; }
  // la forma del perfil de largos (sobre el del medio): lo que no depende de si creció en bosque
  for (const j of [0, 2]) { const v = ms.map((m) => m.lengthProfile[j] / m.lengthProfile[1]); o[`shape${j}`] = [q(v, 0.25), q(v, 0.5), q(v, 0.75)]; }
  return o;
};
/** Lo que se calibra (lo que no depende de si el árbol creció en bosque o solo): ángulos, giro, puntas, dominancia, segundo orden, perfil de largos. */
const FIT: [string, number][] = [["angleLow", 1 / 10], ["angleHigh", 1 / 10], ["tipElevation", 1 / 12], ["order2Angle", 1 / 10], ["order2Ratio", 1 / 0.15], ["dominance", 1 / 0.6], ["divergence", 1 / 20], ["shape0", 1 / 0.25], ["shape2", 1 / 0.25]];

it.skipIf(!env)("calibrar", async () => {
  const fs = "node:fs";
  const { writeFileSync, readFileSync } = await import(/* @vite-ignore */ fs);
  const id = P.CALIB_ARBOL as string, habit = P.CALIB_HABITO as "open" | "forest" | undefined;
  const make = (habit ? T.fromTable(id as never, habit) : (T as any)[id]) as (o?: object) => any;
  const reales = JSON.parse(readFileSync(P.CALIB_DATOS, "utf8")) as (Tree3 & { archivo: string })[];
  const mr = reales.map((t) => measure(t));
  const real = stats(mr);
  const ours = (o: object = {}, seeds = [1, 2, 3]) => stats(seeds.map((sd) => {
    const ctx = { ...context(SUELO, 0, 0.5, [SUELO], hashSeed(sd, 0)), bounds: { x: -8000, y: -4000, w: 16000, h: 10100 } };
    return measure(fromSkeleton(growIn(make(o), ctx).grown.skeleton));
  }));
  const err = (s: Record<string, [number, number, number]>) => FIT.reduce((e, [k, w]) => { const d = (s[k][1] - real[k][1]) * w; return e + (Number.isFinite(d) ? d * d : 4); }, 0);
  const antes = ours({}, [1, 2, 3, 4, 5]);
  let mejor = { o: {} as object, e: err(antes), s: antes };
  const lines: string[] = [];
  if (P.CALIB_BUSCAR) {
    // la búsqueda: ángulos (abajo, arriba), peso y vuelta de las puntas; después, alrededor de la mejor
    const grid: object[] = [];
    for (const lo of [40, 55, 70, 85]) for (const hi of [20, 35, 50, 65, 80]) for (const droop of [0, 0.25, 0.5, 0.8]) for (const upturn of [0.3, 0.6, 0.9, 1.3]) grid.push({ angles: [lo, hi], droop, upturn });
    for (const o of grid) { const s = ours(o, [1, 2]); const e = err(s); if (e < mejor.e) mejor = { o, e, s }; }
    const b = mejor.o as { angles: [number, number]; droop: number; upturn: number };
    for (const dl of [-7, 0, 7]) for (const dh of [-7, 0, 7]) for (const dd of [-0.12, 0, 0.12]) for (const du of [-0.15, 0, 0.15]) for (const dv of [undefined, 90, 110]) {
      const o = { angles: [b.angles[0] + dl, b.angles[1] + dh], droop: Math.max(0, b.droop + dd), upturn: b.upturn + du, divergence: dv };
      const s = ours(o, [1, 2, 3]); const e = err(s); if (e < mejor.e) mejor = { o, e, s };
    }
    mejor.s = ours(mejor.o, [1, 2, 3, 4, 5]); mejor.e = err(mejor.s);
  }
  const f = (v: number) => (Number.isFinite(v) ? (Math.abs(v) >= 10 ? v.toFixed(0) : v.toFixed(2)) : "—");
  lines.push(`${id}: ${reales.length} árboles reales; error antes ${err(antes).toFixed(2)}, después ${mejor.e.toFixed(2)} con ${JSON.stringify(mejor.o)}`);
  for (const k of [...KEYS, "length0", "length1", "length2", "shape0", "shape2"]) {
    const r = real[k], a = antes[k], d = mejor.s[k];
    lines.push(`${k.padEnd(13)} real ${f(r[1])} (${f(r[0])}–${f(r[2])})  antes ${f(a[1])}  después ${f(d[1])}${FIT.some(([x]) => x === k) ? "  ← se calibra" : ""}`);
  }
  writeFileSync(`${env}/calib-${id}${habit ? "-" + habit : ""}.json`, JSON.stringify({ id, n: reales.length, real, antes, despues: mejor.s, opciones: mejor.o, error: [err(antes), mejor.e] }, null, 1));
  writeFileSync(`${env}/calib-${id}${habit ? "-" + habit : ""}.txt`, lines.join("\n"));
});
