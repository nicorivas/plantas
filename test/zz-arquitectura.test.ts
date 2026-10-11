import { it } from "vitest";
// Una sonda, no una prueba: las medidas de arquitectura (test/medidas-arbol.ts) de los árboles de la
// tabla, con varias semillas. Corre con ARQ=<carpeta>: deja arq.json y arq.txt.
import * as T from "../src/species/trees";
import { TREES } from "../src/species/tree-table";
import { hashSeed } from "../src/core/rng";
import { fromSkeleton, measure } from "./medidas-arbol";
import { context, growIn } from "./helpers";

const env = (globalThis as any).process.env.ARQ as string | undefined;
const only = ((globalThis as any).process.env.ARQ_SOLO as string | undefined)?.split(",");
// un suelo ancho y una página alta: que nada recorte al árbol
const SUELO = { x: -4000, y: 6000, w: 8000, h: 60 };
it.skipIf(!env)("arquitectura", async () => {
  const fs = "node:fs";
  const { writeFileSync } = await import(/* @vite-ignore */ fs);
  const out: Record<string, unknown> = {}, rows: string[] = [];
  for (const id of Object.keys(TREES)) {
    if (only && !only.includes(id)) continue;
    const make = (T as any)[id] as () => any;
    const ms = [1, 2, 3, 4, 5].map((sd) => {
      const ctx = { ...context(SUELO, 0, 0.5, [SUELO], hashSeed(sd, 0)), bounds: { x: -8000, y: -4000, w: 16000, h: 10100 } };
      return measure(fromSkeleton(growIn(make(), ctx).grown.skeleton));
    });
    const keys = ["widthRatio", "bole", "angleLow", "angleHigh", "divergence", "leonardo", "areaRatio", "dominance", "slender", "tipElevation", "branches"] as const;
    const avg: Record<string, number> = {};
    for (const k of keys) { const v = ms.map((m) => m[k] as number).filter(Number.isFinite); avg[k] = v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN; }
    const lp = [0, 1, 2].map((q) => { const v = ms.map((m) => m.lengthProfile[q]).filter(Number.isFinite); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN; });
    out[id] = { ...avg, lengthProfile: lp };
    const f = (v: number, d = 2) => (Number.isFinite(v) ? v.toFixed(d) : "—");
    rows.push(`${id.padEnd(14)} ancho/alto ${f(avg.widthRatio)} fuste ${f(avg.bole)} ángulo ${f(avg.angleLow, 0)}°→${f(avg.angleHigh, 0)}° giro ${f(avg.divergence, 0)}° Leonardo ${f(avg.leonardo)} áreas ${f(avg.areaRatio)} dominancia ${f(avg.dominance)} H/D ${f(avg.slender, 0)} puntas ${f(avg.tipElevation, 0)}° ramas ${f(avg.branches, 0)} largo ${lp.map((v) => f(v)).join("/")}`);
  }
  writeFileSync(`${env}/arq.json`, JSON.stringify(out, null, 1));
  writeFileSync(`${env}/arq.txt`, rows.join("\n"));
});
