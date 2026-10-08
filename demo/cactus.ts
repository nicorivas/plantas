/* Cactus: todas las formas, en maceta (arriba) y en el suelo (abajo).
 *   cactus.html   &tema=latte   &semilla=2 (otros ejemplares)   &viento=0.3   &flores=0
 *   &estilo=ink (solo contorno)   &crecer=4 (segundos que tarda en crecer)
 *   &dpr=2 dibuja a doble resolución aunque la pantalla no la tenga (para mirar el detalle)
 * Abajo, una nota flota sobre el saguaro: sus brazos no nacen donde no caben.
 */
import * as P from "../src";
import type { PotOptions, Species } from "../src";

const q = new URLSearchParams(location.search);
if (q.get("dpr")) Object.defineProperty(window, "devicePixelRatio", { get: () => +q.get("dpr")! });
const tema = q.get("tema") === "latte" ? "latte" : "mocha";
document.documentElement.className = tema;
const semilla = +(q.get("semilla") ?? 1);
const flores = q.get("flores") !== "0";
document.getElementById("titulo")!.textContent = `cactus · ${tema}`;

type Muestra = { nombre: string; planta: () => Species; pot?: PotOptions; colgar?: boolean };
const F = (n: number) => (flores ? n : 0);

const EN_MACETA: Muestra[] = [
  { nombre: "saguaro", planta: () => P.saguaro({ height: 130, width: 26, flowers: F(3) }), pot: { shape: "terracotta" } },
  { nombre: "quisco", planta: () => P.quisco({ height: 120, width: 20 }), pot: { shape: "terracotta", width: 58 } },
  { nombre: "oldMan", planta: () => P.oldMan({ height: 100, width: 24 }), pot: { shape: "cylinder", width: 62 } },
  { nombre: "barrel", planta: () => P.barrel({ width: 58, flowers: F(5) }), pot: { shape: "bowl", width: 86, height: 34 } },
  { nombre: "mammillaria", planta: () => P.mammillaria({ width: 30, flowers: F(9) }), pot: { shape: "bowl", width: 92, height: 30, finish: "speckled" } },
  { nombre: "copiapoa", planta: () => P.copiapoa({ width: 34, flowers: F(2) }), pot: { shape: "terracotta", width: 70 } },
  { nombre: "opuntia", planta: () => P.opuntia({ segment: 34, segments: 7, fruits: F(3) }), pot: { shape: "terracotta", width: 66 } },
  { nombre: "trigona", planta: () => P.trigona({ height: 130, width: 13 }), pot: { shape: "tall", width: 52, height: 64 } },
  { nombre: "schlumbergera", planta: () => P.schlumbergera({ flowers: F(6) }), pot: { shape: "terracotta", width: 56, hang: 60 }, colgar: true },
];

const EN_EL_SUELO: Muestra[] = [
  { nombre: "saguaro · con una nota encima", planta: () => P.saguaro({ height: 300, width: 44, arms: 4, flowers: F(4), fruits: F(2) }) },
  { nombre: "quisco", planta: () => P.quisco({ height: 240, width: 30 }) },
  { nombre: "opuntia", planta: () => P.opuntia({ segment: 52, segments: 14, flowers: F(3), fruits: F(5) }) },
  { nombre: "trigona · rubra", planta: () => P.trigona({ height: 230, width: 20, tone: "rubra" }) },
  { nombre: "copiapoa · mata", planta: () => P.copiapoa({ width: 46, heads: 5, flowers: F(4) }) },
];

const alto = Math.floor((innerHeight - 20) / 2);
const g = new P.Garden({ renderer: (new URLSearchParams(location.search).get("renderer") || undefined) as "2d" | "3d" | undefined, palette: tema, style: q.get("estilo") === "ink" ? "ink" : "flat", wind: { strength: +(q.get("viento") ?? 0.25) } });
const crecer = +(q.get("crecer") ?? 0);
const fila = (id: string, lista: Muestra[], base: number) => {
  const caja = document.getElementById(id)!;
  caja.style.setProperty("--cols", String(lista.length));
  caja.style.setProperty("--alto", `${alto}px`);
  lista.forEach((m, k) => {
    const cel = document.createElement("div");
    cel.className = "muestra";
    const repisa = document.createElement("div");
    repisa.className = "repisa";
    repisa.dataset.solid = "";
    const nombre = document.createElement("span");
    nombre.textContent = m.nombre;
    cel.append(repisa, nombre);
    caja.appendChild(cel);
    const seed = semilla * 100 + base + k;
    if (m.colgar) {
      const riel = document.createElement("div");
      riel.className = "riel"; riel.dataset.solid = "";
      cel.appendChild(riel);
      g.plant(m.planta(), { on: riel, edge: "bottom", at: 0.5, pot: m.pot, seed, growTime: crecer });
    } else g.plant(m.planta(), { on: repisa, at: 0.5, pot: m.pot, seed, growTime: crecer });
    if (k === 0 && id === "suelo") {
      // una nota a la derecha del tallo, a media altura: el brazo de ese lado no cabe
      const nota = document.createElement("div");
      nota.className = "nota"; nota.dataset.solid = "";
      nota.textContent = "una nota: los brazos no nacen donde no caben";
      Object.assign(nota.style, { left: "54%", width: "44%", bottom: "150px", height: "56px" });
      cel.appendChild(nota);
    }
  });
};
fila("macetas", EN_MACETA, 0);
fila("suelo", EN_EL_SUELO, 50);
(window as unknown as { garden: P.Garden }).garden = g;
