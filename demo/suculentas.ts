/* Suculentas: cada especie en el macetero que le queda (referencias/cactus-y-suculentas.md §7.4).
 *   suculentas.html                 las nueve, apoyadas
 *   suculentas.html?colgar=1        las colgantes (y alguna roseta) en macramé
 *   &tema=latte  &cols=5  &semilla=2 (otros ejemplares)  &viento=0
 */
import * as P from "../src";
import type { PotOptions, Species } from "../src";

const q = new URLSearchParams(location.search);
const tema = q.get("tema") === "latte" ? "latte" : "mocha";
document.documentElement.className = tema;

/** El barro con plato es el clásico; el cuenco bajo, para las rosetas chicas y los Lithops. */
const APOYADAS: [string, () => Species, PotOptions][] = [
  ["echeveria", () => P.echeveria(), { shape: "bowl", width: 84 }],
  ["aloe", () => P.aloe(), { shape: "terracotta" }],
  ["haworthia", () => P.haworthia(), { shape: "cylinder", finish: "concrete" }],
  ["cooperi", () => P.cooperi(), { shape: "bowl", finish: "speckled" }],
  ["agave", () => P.agave({ size: 150 }), { shape: "terracotta", width: 80, height: 70 }],
  ["agave marginata", () => P.agave({ size: 120, marginata: true }), { shape: "hex", finish: "matteblack" }],
  ["jade", () => P.jade(), { shape: "terracotta" }],
  ["cola de burro", () => P.burrosTail(), { shape: "cylinder", height: 70 }],
  ["collar de perlas", () => P.pearls(), { shape: "terracotta" }],
  ["lithops", () => P.lithops(), { shape: "bowl", finish: "stone" }],
];
const COLGADAS: [string, () => Species, PotOptions][] = [
  ["cola de burro", () => P.burrosTail({ length: 170 }), { shape: "terracotta" }],
  ["collar de perlas", () => P.pearls({ length: 190 }), { shape: "bowl" }],
  ["cola de burro · kokedama", () => P.burrosTail({ length: 150, strands: 6 }), { shape: "kokedama" }],
  ["perlas · vidrio", () => P.pearls({ length: 160, strands: 6 }), { shape: "globe" }],
  ["echeveria", () => P.echeveria({ size: 70 }), { shape: "bowl" }],
];

const colgar = q.get("colgar") === "1";
const lista = colgar ? COLGADAS : APOYADAS;
const cols = +(q.get("cols") ?? 5);
const filas = Math.ceil(lista.length / cols);
const caja = document.getElementById("muestras")!;
caja.style.setProperty("--cols", String(cols));
caja.style.setProperty("--alto", `${Math.floor((innerHeight - 10) / filas)}px`);
const semilla = +(q.get("semilla") ?? 1);
document.getElementById("titulo")!.textContent = `suculentas · ${tema}${colgar ? " · colgadas" : ""}`;

const g = new P.Garden({ renderer: (new URLSearchParams(location.search).get("renderer") || undefined) as "2d" | "3d" | undefined, palette: tema, wind: { strength: +(q.get("viento") ?? 0.2) } });
lista.forEach(([nombre, planta, pot], k) => {
  const cel = document.createElement("div");
  cel.className = "muestra";
  const repisa = document.createElement("div");
  repisa.dataset.solid = "";
  const rotulo = document.createElement("span");
  rotulo.textContent = nombre;
  cel.append(repisa, rotulo);
  caja.appendChild(cel);
  if (colgar) {
    cel.style.position = "relative";
    const riel = document.createElement("div");
    riel.className = "riel"; riel.dataset.solid = "";
    cel.appendChild(riel);
    g.plant(planta(), { on: riel, edge: "bottom", at: 0.5, pot: { ...pot, hang: 40 }, seed: semilla * 100 + k, growTime: 0 });
  } else g.plant(planta(), { on: repisa, at: 0.5, pot, seed: semilla * 100 + k, growTime: 0 });
});
(window as unknown as { garden: P.Garden }).garden = g;
