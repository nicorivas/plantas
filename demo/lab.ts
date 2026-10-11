/* Laboratorio: una especie, varias semillas lado a lado, para afinar parámetros mirando.
 *   lab.html?especie=tree&n=3&opts={"crown":"round"}&viento=0
 *   &tema=latte para verlo en la paleta clara
 *   &habito=forest: un árbol de la tabla crecido en bosque (lab.html?especie=oak&habito=forest)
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

const habito = q.get("habito") as "open" | "forest" | null;
const make = habito ? (P.fromTable(especie as P.TreeId, habito) as (o: unknown) => Species) : (P as unknown as Record<string, (o: unknown) => Species>)[especie];
const tema = q.get("tema") === "latte" ? "latte" : "mocha";
document.documentElement.className = tema;
const renderer = q.get("renderer") as "2d" | "3d" | null;
const g = new P.Garden({ wind: { strength: +(q.get("viento") ?? 0.3) }, seed: +(q.get("seed") ?? 1), palette: tema, ...(renderer ? { renderer } : {}) });
const all = P as unknown as Record<string, (o: unknown) => Species>;
lab.querySelectorAll("div").forEach((el, k) =>
  g.plant((varias ? all[varias[k]] : make)(opts), {
    on: el, at: 0.5, seed: 100 + k, growTime: +(q.get("crecer") ?? 0),
    // macetas=cone,bowl,… una por planta; maceta=terracotta, la misma para todas
    pot: (q.get("macetas")?.split(",")[k] ?? q.get("maceta") ?? undefined) as never,
  }));
(window as unknown as { garden: P.Garden }).garden = g;

// &lado=1: la planta vista de costado, para mirar su profundidad (z hacia la derecha, la
// pared a la izquierda), en un recuadro arriba a la derecha. Ramas por grosor; hojas, puntos.
if (q.get("lado")) {
  const cv = document.createElement("canvas");
  const W = 520, H = 420;
  cv.width = W * 2; cv.height = H * 2;
  Object.assign(cv.style, { position: "fixed", right: "8px", top: "8px", width: W + "px", height: H + "px", zIndex: "9", border: "1px solid var(--linea)", background: "var(--fondo, transparent)" });
  document.body.appendChild(cv);
  const c = cv.getContext("2d")!;
  const draw = () => {
    c.setTransform(2, 0, 0, 2, 0, 0);
    c.clearRect(0, 0, W, H);
    const ps = g.plants.filter((p) => p.view);
    let y0 = Infinity, y1 = -Infinity, z1 = 1;
    for (const p of ps) { const b = p.view!.bend; for (let i = 0; i < b.n; i++) { y0 = Math.min(y0, b.y[i]); y1 = Math.max(y1, b.y[i]); z1 = Math.max(z1, b.z[i]); } }
    const s = Math.min((H - 20) / Math.max(1, y1 - y0), (W / ps.length - 20) / z1);
    ps.forEach((p, k) => {
      const v = p.view!, b = v.bend, ox = 10 + k * (W / ps.length);
      c.strokeStyle = "#888"; c.lineWidth = 1;
      c.beginPath(); c.moveTo(ox, 0); c.lineTo(ox, H); c.stroke();
      c.strokeStyle = getComputedStyle(document.documentElement).color || "#ccc";
      for (let i = 0; i < b.n; i++) {
        const pp = b.parent[i];
        if (pp < 0) continue;
        c.lineWidth = Math.max(0.5, v.sk.radius[i] * s * 2);
        c.beginPath(); c.moveTo(ox + b.z[pp] * s, 10 + (b.y[pp] - y0) * s); c.lineTo(ox + b.z[i] * s, 10 + (b.y[i] - y0) * s); c.stroke();
      }
      c.fillStyle = "#7fbf7f";
      const L = v.leaves;
      for (let i = 0; i < L.set.count; i++) { const n = L.set.node[i]; c.fillRect(ox + b.z[n] * s - 0.7, 10 + (b.y[n] - y0) * s - 0.7, 1.4, 1.4); }
    });
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
}
