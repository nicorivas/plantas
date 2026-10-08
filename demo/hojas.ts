/* Herbario: cada genoma en ocho hojas, de la más joven a la más vieja (y de juvenil a
 * adulta), a tamaño grande. La última columna es la misma hoja de envés.
 *   hojas.html?solo=monstera,banana&size=140&tema=latte
 */
import { buildLeaf } from "../src/leaves/build";
import { drawDetailed, emitHalf, emitLeaf, emitMidrib, shades } from "../src/leaves/draw";
import { LEAVES, type LeafName, type LeafSpec } from "../src/leaves/spec";
import { rng } from "../src/core/rng";
import { leafColor, speciesGreens } from "../src/plant";
import { latte, leafTone, mocha } from "../src/render/palette";

const q = new URLSearchParams(location.search);
const size = +(q.get("size") ?? 110);
const pal = q.get("tema") === "latte" ? latte : mocha;
if (pal === latte) document.documentElement.className = "latte";
const names = (q.get("solo")?.split(",") ?? Object.keys(LEAVES).filter((n) => n !== "needle")) as LeafName[];
const cols = 9, cell = size * 1.35, label = 90;
const cv = document.getElementById("herbario") as HTMLCanvasElement;
const dpr = Math.min(2, devicePixelRatio || 1);
const W = label + cols * cell + cell * 0.6, H = names.length * cell;
cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + "px"; cv.style.height = H + "px";
const ctx = cv.getContext("2d")!;
const view = new DOMMatrix([dpr, 0, 0, dpr, 0, 0]);
document.getElementById("nota")!.textContent = `${names.length} genomas · ${size} px · edad y madurez crecen hacia la derecha · última columna: envés · luego, la misma hoja a 14 px`;

names.forEach((name, row) => {
  const spec = LEAVES[name] as LeafSpec;
  ctx.setTransform(view);
  ctx.fillStyle = getComputedStyle(document.body).color;
  ctx.font = "12px ui-monospace, monospace";
  ctx.fillText(name, 0, row * cell + cell * 0.55);
  const r = rng(1000 + row * 31);
  // la especie con su color, si lo tiene; si no, los verdes de la paleta
  const greens = spec.color?.blade ? speciesGreens(leafTone(pal, spec.color.blade), r) : pal.leaves;
  for (let j = 0; j < cols; j++) {
    const k = Math.min(j, cols - 2) / (cols - 2);
    const g = buildLeaf(spec, r, { size, age: k, maturity: 0.15 + 0.85 * k, width: 1 });
    const main = greens[(spec.color?.blade ? 0 : spec.tone?.pick ?? row) % greens.length];
    const sh = shades(leafColor(main, spec, pal, k, r), spec, pal);
    const cx = label + j * cell + cell / 2;
    if (g.line) continue;
    // de abajo hacia arriba, centrada en su celda y achicada si no cabe
    let x0 = 0, x1 = 0, y0 = 0, y1 = 0;
    for (let i = 0; i < g.outline.length; i += 2) {
      x0 = Math.min(x0, g.outline[i]); x1 = Math.max(x1, g.outline[i]);
      y0 = Math.min(y0, g.outline[i + 1]); y1 = Math.max(y1, g.outline[i + 1]);
    }
    const fit = Math.min(size, (cell * 0.92) / Math.max(x1 - x0, y1 - y0));
    const bx = cx - ((y0 + y1) / 2) * fit, by = row * cell + cell / 2 + ((x0 + x1) / 2) * fit;
    const ws = j === cols - 1 ? -0.85 : 1;
    drawDetailed(ctx, view, g, sh, sh.vein, bx, by, -Math.PI / 2, fit, 1, Math.abs(ws), ws < 0, false, dpr);
    ctx.setTransform(view);
  }
  // la misma familia a tamaño de árbol: así se ve en lote
  const sx = label + cols * cell + cell * 0.1;
  for (let j = 0; j < 6; j++) {
    const g = buildLeaf(spec, r, { size: 14, age: j / 5, maturity: 1, width: 1 });
    const sh = shades(leafColor(greens[j % 4], spec, pal, j / 5, r, 2.5), spec, pal);
    const p = new Path2D(), l = new Path2D(), m = new Path2D();
    const bx = sx + (j % 2) * 26, by = row * cell + cell * 0.25 + Math.floor(j / 2) * 26 + 18;
    emitLeaf(p, g, bx, by, 0, -1, 14 * (spec.name === "monstera" || spec.name === "banana" ? 1.4 : 1), 1);
    emitHalf(l, g, true, bx, by, 0, -1, 14 * (spec.name === "monstera" || spec.name === "banana" ? 1.4 : 1), 1);
    emitMidrib(m, g, bx, by, 0, -1, 14 * (spec.name === "monstera" || spec.name === "banana" ? 1.4 : 1), 1);
    ctx.fillStyle = sh.blade; ctx.fill(p);
    ctx.fillStyle = sh.light; ctx.fill(l);
    if (spec.color?.vein) { ctx.strokeStyle = sh.midrib; ctx.lineWidth = 0.7; ctx.stroke(m); }
  }
});
