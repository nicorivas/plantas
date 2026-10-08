/* Laboratorio: una especie, varias semillas lado a lado, para afinar parámetros mirando.
 *   lab.html?especie=tree&n=3&opts={"crown":"round"}&viento=0
 *   &tema=latte para verlo en la paleta clara
 */
import * as P from "../src";
import type { Species } from "../src";

const q = new URLSearchParams(location.search);
// varias especies lado a lado: lab.html?especies=monstera,alocasia,banana
const varias = q.get("especies")?.split(",");
const especie = q.get("especie") ?? "tree";
const n = varias ? varias.length : +(q.get("n") ?? 3);
const opts = JSON.parse(q.get("opts") ?? "{}");
const lab = document.getElementById("lab")!;
lab.style.setProperty("--n", String(n));
document.getElementById("titulo")!.textContent = varias ? varias.join(" · ") : `${especie} ${JSON.stringify(opts)}`;
for (let k = 0; k < n; k++) { const d = document.createElement("div"); d.dataset.solid = ""; lab.appendChild(d); }

const make = (P as unknown as Record<string, (o: unknown) => Species>)[especie];
const tema = q.get("tema") === "latte" ? "latte" : "mocha";
document.documentElement.className = tema;
const g = new P.Garden({ wind: { strength: +(q.get("viento") ?? 0.3) }, seed: +(q.get("seed") ?? 1), palette: tema });
const all = P as unknown as Record<string, (o: unknown) => Species>;
lab.querySelectorAll("div").forEach((el, k) =>
  g.plant((varias ? all[varias[k]] : make)(opts), {
    on: el, at: 0.5, seed: 100 + k, growTime: +(q.get("crecer") ?? 0),
    // macetas=cone,bowl,… una por planta; maceta=terracotta, la misma para todas
    pot: (q.get("macetas")?.split(",")[k] ?? q.get("maceta") ?? undefined) as never,
  }));
(window as unknown as { garden: P.Garden }).garden = g;
