/* Maceteros: todas las formas y todas las terminaciones, cada una con una planta.
 *   macetas.html                      las formas, con su terminación de siempre
 *   macetas.html?ver=terminaciones    las terminaciones, repartidas en varias formas
 *   macetas.html?m=hex:copper,urn     una lista propia (forma:terminación)
 *   &tema=latte  &colgar=1  &cols=5  &semilla=2 (otros ejemplares)
 *   &escala=2 (maceteros del doble, para mirar la terminación de cerca)
 */
import * as P from "../src";
import type { PotOptions, PotShape, PotFinish, Species } from "../src";

const q = new URLSearchParams(location.search);
const tema = q.get("tema") === "latte" ? "latte" : "mocha";
document.documentElement.className = tema;

/** Una planta chica que le queda bien a cada forma (las parejas de referencias/especies-y-maceteros.md). */
const PLANTA: Record<PotShape, () => Species> = {
  terracotta: () => P.calathea({ height: 100, size: 50 }),
  cylinder: () => P.pilea({ height: 70, size: 28 }),
  cone: () => P.monstera({ height: 140, size: 62, count: 6 }),
  bowl: () => P.grass({ height: 30 }),
  trough: () => P.flowers({ height: 50, grass: true }),
  basket: () => P.fern({ height: 100, fronds: 9 }),
  hex: () => P.calathea({ height: 95, size: 46 }),
  fluted: () => P.pilea({ height: 75, size: 30 }),
  urn: () => P.monstera({ height: 160, size: 66, count: 7 }),
  tall: () => P.fiddleLeaf({ stem: 140, size: 48 }),
  bonsai: () => P.tree({ height: 100, width: 120, leaf: "maple", leafSize: 7 }),
  kokedama: () => P.fern({ height: 80, fronds: 9 }),
  crate: () => P.flowers({ height: 52, grass: true }),
  selfwater: () => P.alocasia({ height: 130, size: 56 }),
  globe: () => P.pilea({ height: 55, size: 20, count: 5 }),
};

const FORMAS_TERMINACION: PotShape[] = ["cylinder", "hex", "fluted", "urn", "tall", "terracotta", "selfwater", "bowl"];

let lista: { shape: PotShape; finish?: PotFinish }[];
const m = q.get("m");
if (m) lista = m.split(",").map((t) => { const [shape, finish] = t.split(":"); return { shape: shape as PotShape, finish: (finish || undefined) as PotFinish | undefined }; });
else if (q.get("ver") === "terminaciones") lista = P.POT_FINISHES.map((finish, k) => ({ shape: finish === "moss" ? "kokedama" : finish === "glass" ? "globe" : FORMAS_TERMINACION[k % FORMAS_TERMINACION.length], finish }));
else lista = P.POT_SHAPES.map((shape) => ({ shape }));

const cols = +(q.get("cols") ?? (lista.length > 15 ? 8 : 5));
const filas = Math.ceil(lista.length / cols);
const caja = document.getElementById("muestras")!;
caja.style.setProperty("--cols", String(cols));
caja.style.setProperty("--alto", `${Math.floor((innerHeight - 10) / filas)}px`);
const colgar = q.get("colgar") === "1";
const semilla = +(q.get("semilla") ?? 1);
document.getElementById("titulo")!.textContent = `maceteros · ${tema}${colgar ? " · colgados" : ""}`;

const g = new P.Garden({ renderer: (new URLSearchParams(location.search).get("renderer") || undefined) as "2d" | "3d" | undefined, palette: tema, wind: { strength: +(q.get("viento") ?? 0.2) } });
lista.forEach(({ shape, finish }, k) => {
  const cel = document.createElement("div");
  cel.className = "muestra";
  const repisa = document.createElement("div");
  repisa.dataset.solid = "";
  const nombre = document.createElement("span");
  nombre.textContent = finish ? `${shape} · ${finish}` : shape;
  cel.append(repisa, nombre);
  caja.appendChild(cel);
  const esc = +(q.get("escala") ?? 1), base = P.resolvePot(shape);
  const pot: PotOptions = { shape, ...(finish ? { finish } : {}), ...(colgar ? { hang: 120 } : {}), ...(esc !== 1 ? { width: base.width * esc, height: base.height * esc } : {}) };
  if (colgar) {
    // colgado: del borde de abajo de un riel arriba de la celda
    cel.style.position = "relative";
    const riel = document.createElement("div");
    riel.className = "riel"; riel.dataset.solid = "";
    cel.appendChild(riel);
    g.plant(PLANTA[shape](), { on: riel, edge: "bottom", at: 0.5, pot, seed: semilla * 100 + k, growTime: 0 });
  } else g.plant(PLANTA[shape](), { on: repisa, at: 0.5, pot, seed: semilla * 100 + k, growTime: 0 });
});
(window as unknown as { garden: P.Garden }).garden = g;
