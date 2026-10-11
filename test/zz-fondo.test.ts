import { it } from "vitest";
// Una sonda, no una prueba: ¿las plantas del vivero se reparten en profundidad o quedan en un plano?
// Corre solo con FONDO=<carpeta> y deja ahí fondo.txt y fondo.json. Cada planta crece en su
// macetero (o sobre la mesa) dos veces: contra la pared, como en la página (el eje del macetero a
// medio ancho de la pared), y de pie en medio de la mesa, como en la vitrina (`z: "free"`: la base
// tan adelante que nada llega a la pared). Se mide sobre los nodos y las puntas de las hojas,
// respecto del pie: σz/σx (1 es redonda vista desde arriba), cuánto va hacia quien mira contra
// hacia la pared, los tallos solos y hacia dónde apuntan las hojas (|tz|/|tx| medio de la punta).
import * as P from "../src";
import type { Box } from "../src/core/geom";
import { hashSeed } from "../src/core/rng";
import { context } from "./helpers";

// la mesa de la vitrina (600 px de ancho) y, encima, el macetero
const MESA: Box = { x: 370, y: 840, w: 600, h: 34 };

const env = (globalThis as any).process.env.FONDO as string | undefined;
const all = P as unknown as Record<string, (o?: unknown) => P.Species>;

// las del vivero, leídas de demo/index.html (PLANTAS y TAM, el ancho de cada macetero a 1)
function vivero(src: string) {
  const arr = (name: string, open: string, close: string) => {
    const i = src.indexOf(`const ${name} = ${open}`), j = src.indexOf(`\n  ${close};`, i);
    return new Function(`return ${src.slice(i + `const ${name} = `.length, j + 3 + close.length)}`)();
  };
  const PL = arr("PLANTAS", "[", "]") as { nombre: string; f: string; o: Record<string, unknown>; m: string[] | null }[];
  const TAM = arr("TAM", "{", "}") as Record<string, [number, number]>;
  return PL.map((p) => [p.nombre, p.f, p.o, p.m ? p.m[0] : null, p.m ? TAM[p.m[0]][0] : 0] as const);
}

const FAR = 4000;
function medir1(sp: P.Species, A: Box, z0: number | "free", potW: number, seed: number) {
  // el macetero, con su fondo (garden.ts: potDepth) a la profundidad z
  const at = (z: number) => ({ ...context(A, 0, 0.5, potW ? [MESA, { ...A, back: Math.max(0, z - potW / 2), front: z + potW / 2 }] : [MESA], seed), pot: potW ? { r: potW / 2 } : undefined });
  let z = typeof z0 === "number" ? z0 : 0;
  if (z0 === "free") {
    // como Plant.measureFree
    const sk = sp.grow({ ...at(FAR), z: FAR }).skeleton;
    let min = FAR;
    for (let i = 0; i < sk.count; i++) min = Math.min(min, sk.z[i] - sk.radius[i]);
    const L = sk.leaves;
    for (let k = 0; k < L.count; k++) if (!Number.isNaN(L.tip[3 * k])) min = Math.min(min, sk.z[L.node[k]] + L.tip[3 * k + 2] * L.length[k] - L.length[k] * L.width[k] * 0.25);
    z = FAR - min > sp.reach * 2 ? (potW ? potW / 2 + 1 : sp.depth ?? 16) : Math.max(potW ? potW / 2 + 1 : 0, FAR - min + 6);
  }
  const ctx = at(z);
  const sk = sp.grow({ ...ctx, z }).skeleton;
  const x0 = ctx.x;
  const pts: [number, number][] = [];
  for (let i = 1; i < sk.count; i++) pts.push([sk.x[i] - x0, sk.z[i] - z]);
  const lv = sk.leaves;
  for (let k = 0; k < lv.count; k++) {
    const n = lv.node[k], tx = lv.tip[3 * k], tz = lv.tip[3 * k + 2];
    pts.push(Number.isNaN(tx) ? [sk.x[n] - x0, sk.z[n] - z] : [sk.x[n] + tx * lv.length[k] - x0, sk.z[n] + tz * lv.length[k] - z]);
  }
  let sx = 0, sz = 0, f = 0, b = 0;
  for (const [x, zz] of pts) { sx += x * x; sz += zz * zz; if (zz > 0) f += zz; else b -= zz; }
  const n = Math.max(1, pts.length);
  let nx = 0, nz = 0, ax = 0, az = 0;
  for (let i = 1; i < sk.count; i++) { nx += (sk.x[i] - x0) ** 2; nz += (sk.z[i] - z) ** 2; }
  for (let k = 0; k < lv.count; k++) if (!Number.isNaN(lv.tip[3 * k])) { ax += Math.abs(lv.tip[3 * k]); az += Math.abs(lv.tip[3 * k + 2]); }
  const r2 = (v: number) => Math.round(v * 100) / 100;
  return { z: Math.round(z), r: r2(Math.sqrt(sz / n) / Math.max(1e-6, Math.sqrt(sx / n))), fb: r2(f / Math.max(1, b)), stems: r2(Math.sqrt(nz / Math.max(1e-6, nx))), tips: r2(az / Math.max(1e-6, ax)) };
}

// el promedio de ocho semillas: con 5 o 12 hojas, una sola dice más de la semilla que de la especie
function medir(sp: P.Species, A: Box, z0: number | "free", potW: number) {
  // semillas mezcladas como las del jardín (Plant: hashSeed): las consecutivas sin mezclar se parecen
  const ms = [11, 12, 13, 14, 15, 16, 17, 18].map((sd) => medir1(sp, A, z0, potW, hashSeed(sd, 0)));
  const avg = (k: "z" | "r" | "fb" | "stems" | "tips") => Math.round((ms.reduce((a, m) => a + m[k], 0) / ms.length) * 100) / 100;
  return { z: Math.round(avg("z")), r: avg("r"), fb: avg("fb"), stems: avg("stems"), tips: avg("tips") };
}

it.skipIf(!env)("fondo", async () => {
  const fs = "node:fs";
  const { writeFileSync, readFileSync } = await import(/* @vite-ignore */ fs);
  const L = vivero(readFileSync("demo/index.html", "utf8"));
  const rows = ["planta              macetero | contra la pared: σz/σx adel/atrás | de pie: pie z  σz/σx adel/atrás  tallos σz/σx  hojas |tz|/|tx|"];
  const out: Record<string, unknown> = {};
  for (const [nombre, f, o, pot, w0] of L) {
    if (!all[f]) { rows.push(`${nombre}: no está ${f}`); continue; }
    const w = Math.round(w0 * 1.25);
    const A: Box = pot ? { x: 670 - w / 2, y: MESA.y - 60, w, h: 60 } : MESA;
    const c = medir(all[f](o), A, pot ? w / 2 + 1 : all[f](o).depth ?? 16, w), d = medir(all[f](o), A, "free", pot ? w : 0);
    out[nombre] = { pared: c, libre: d };
    rows.push(`${nombre.slice(0, 18).padEnd(18)} ${(pot ?? "—").padEnd(10)} | ${c.r.toFixed(2).padStart(5)} ${c.fb.toFixed(1).padStart(6)} | ${String(d.z).padStart(5)} ${d.r.toFixed(2).padStart(6)} ${d.fb.toFixed(1).padStart(6)} ${d.stems.toFixed(2).padStart(8)} ${d.tips.toFixed(2).padStart(8)}`);
  }
  writeFileSync(`${env}/fondo.json`, JSON.stringify(out));
  writeFileSync(`${env}/fondo.txt`, rows.join("\n"));
});
