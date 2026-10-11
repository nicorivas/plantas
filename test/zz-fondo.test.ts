import { it } from "vitest";
// Una sonda, no una prueba: ¿las plantas del vivero se reparten en profundidad o quedan en un plano?
// Corre solo con FONDO=<carpeta> y deja ahí fondo.txt. Cada planta crece dos veces: con el pie a
// la profundidad que le da el vivero (con macetero, el eje del macetero contra la pared; sin él,
// la de la especie) y con el pie lejos de la pared (z 400), donde nada la aplasta. Se mide sobre
// los nodos y las puntas de las hojas, respecto del pie: σz/σx (1 es redonda vista desde arriba),
// cuánto va hacia quien mira contra hacia la pared, y qué parte queda pegada a la pared.
import * as P from "../src";
import { GROUND, context } from "./helpers";

const env = (globalThis as any).process.env.FONDO as string | undefined;
const all = P as unknown as Record<string, (o?: unknown) => P.Species>;

// las del vivero (demo/index.html: PLANTAS, con su macetero; TAM, el ancho del macetero a 1)
const TAM: Record<string, number> = { terracotta: 62, cylinder: 58, cone: 74, bowl: 70, trough: 170, basket: 64, hex: 62, fluted: 60, urn: 66, tall: 46, bonsai: 104, kokedama: 50, crate: 126, selfwater: 58, globe: 58 };
const L: [string, string, Record<string, unknown>, string | null][] = [
  ["Monstera", "monstera", { height: 200, size: 90, count: 8 }, "cone"],
  ["Monstera 85 cm a escala", "monstera", { height: 160, size: 70, count: 9, maturity: 0.7, spread: 0.45 }, "cone"],
  ["Alocasia", "alocasia", { height: 180, size: 85 }, "cylinder"],
  ["Calathea", "calathea", { height: 125, size: 66 }, "terracotta"],
  ["Ficus lira", "fiddleLeaf", { stem: 180, size: 64 }, "basket"],
  ["Gomero", "rubberPlant", { stem: 190, size: 60 }, "selfwater"],
  ["Espatifilo", "peaceLily", { height: 95, size: 62 }, "fluted"],
  ["Strelitzia", "strelitzia", { height: 150, size: 86 }, "cylinder"],
  ["Areca", "areca", { height: 230 }, "tall"],
  ["Kentia", "kentia", { height: 250 }, "urn"],
  ["Banano", "banana", { stem: 170, size: 150 }, "urn"],
  ["Helecho", "fern", { height: 130, fronds: 9 }, "kokedama"],
  ["Anthurium", "anthurium", { height: 135, size: 80 }, "cylinder"],
  ["Begonia", "begonia", { height: 70, size: 78 }, "cylinder"],
  ["Peperomia", "peperomia", { height: 80, size: 44 }, "terracotta"],
  ["Echeveria", "echeveria", { size: 92 }, "bowl"],
  ["Agave", "agave", { size: 150 }, "terracotta"],
  ["Jade", "jade", { height: 130 }, "bonsai"],
  ["Olivo", "olive", { height: 230, width: 280 }, "tall"],
  ["Roble", "oak", { height: 330, width: 360 }, null],
  ["Boj", "bush", { height: 100, berries: 0.12 }, "crate"],
  ["Tulipán", "tulip", {}, "terracotta"],
  ["Rosa", "rose", {}, "urn"],
  ["Girasol", "sunflower", {}, null],
  ["Dalia", "dahlia", {}, null],
  ["Hortensia", "hydrangea", {}, "basket"],
  ["Lavanda", "lavender", {}, "terracotta"],
  ["Agapanto", "agapanthus", {}, "tall"],
];

function medir(sp: P.Species, z0: number) {
  const ctx = context(GROUND, 0, 0.5, [GROUND], 11);
  const sk = sp.grow({ ...ctx, z: z0 }).skeleton;
  const x0 = ctx.x;
  const pts: [number, number][] = [];
  for (let i = 1; i < sk.count; i++) pts.push([sk.x[i] - x0, sk.z[i] - z0]);
  const lv = sk.leaves;
  for (let k = 0; k < lv.count; k++) {
    const n = lv.node[k], tx = lv.tip[3 * k], tz = lv.tip[3 * k + 2];
    pts.push(Number.isNaN(tx) ? [sk.x[n] - x0, sk.z[n] - z0] : [sk.x[n] + tx * lv.length[k] - x0, sk.z[n] + tz * lv.length[k] - z0]);
  }
  let sx = 0, sz = 0, f = 0, b = 0, wall = 0, reach = 0;
  for (const [x, z] of pts) {
    sx += x * x; sz += z * z;
    if (z > 0) f += z; else b -= z;
    if (z + z0 < 8) wall++;
    reach = Math.max(reach, Math.abs(x));
  }
  const n = Math.max(1, pts.length);
  // solo los tallos (nodos), y hacia dónde apuntan las hojas (|tz| / |tx| medio de la punta)
  let nx = 0, nz = 0, ax = 0, az = 0;
  for (let i = 1; i < sk.count; i++) { nx += (sk.x[i] - x0) ** 2; nz += (sk.z[i] - z0) ** 2; }
  for (let k = 0; k < lv.count; k++) if (!Number.isNaN(lv.tip[3 * k])) { ax += Math.abs(lv.tip[3 * k]); az += Math.abs(lv.tip[3 * k + 2]); }
  return { stems: Math.sqrt(nz / Math.max(1e-6, nx)), tips: az / Math.max(1e-6, ax), r: Math.sqrt(sz / n) / Math.max(1e-6, Math.sqrt(sx / n)), fb: f / Math.max(1, b), wall: (100 * wall) / n, reach };
}

it.skipIf(!env)("fondo", async () => {
  const fs = "node:fs";
  const { writeFileSync } = await import(/* @vite-ignore */ fs);
  const rows = ["planta        pie z (vivero) | en el vivero: σz/σx  adelante/atrás  % pegado a la pared | lejos de la pared: σz/σx  adelante/atrás | alcance de costado | lejos: tallos σz/σx, hojas |tz|/|tx|"];
  for (const [nombre, f, o, pot] of L) {
    const sp = all[f](o);
    const zv = nombre.includes("escala") ? 26 : pot ? Math.round(TAM[pot] * 1.25) / 2 + 1 : sp.depth ?? 16;
    const v = medir(sp, zv), l = medir(all[f](o), 400);
    rows.push(`${nombre.padEnd(12)} ${String(Math.round(zv)).padStart(4)} ${pot ? "maceta" : "suelo "} | ${v.r.toFixed(2).padStart(5)} ${v.fb.toFixed(1).padStart(6)} ${v.wall.toFixed(0).padStart(4)} % | ${l.r.toFixed(2).padStart(5)} ${l.fb.toFixed(1).padStart(6)} | ${v.reach.toFixed(0).padStart(4)} | ${l.stems.toFixed(2).padStart(5)} ${l.tips.toFixed(2).padStart(5)}`);
  }
  writeFileSync(`${env}/fondo.txt`, rows.join("\n"));
});
