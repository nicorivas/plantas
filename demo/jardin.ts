/* Las flores de jardín (f2-jardin): cada especie con sus variedades de cerca y en un macizo.
 *   jardin.html?especie=rose                arriba sus variedades de cerca, abajo un macizo mezclado
 *   jardin.html?especies=rose,tulip,dahlia  arriba una de cada una, abajo un macizo de todas
 *   &escala=2 (cerca)  &varas=1 (cerca)  &n=12 (plantas del macizo)  &vista=cerca|macizo
 *   &cerca=rose:red,dahlia:cactus  qué se mira de cerca (especie:variedad)
 *   &vista=etapas      botón, abriendo, abierta y marchita (una fila por especie o variedad)
 *   &tema=latte  &renderer=2d  &crecer=6 (segundos: se ve abrir)  &viento=0.3  &seed=3
 */
import * as P from "../src";
import type { GardenFlower, Species } from "../src";

const q = new URLSearchParams(location.search);
const tema = q.get("tema") === "latte" ? "latte" : "mocha";
document.documentElement.className = tema;
const renderer = q.get("renderer") as "2d" | "3d" | null;
const all = P as unknown as Record<string, GardenFlower>;
const una = q.get("especie");
const especies = una ? [una] : (q.get("especies") ?? "tulip").split(",");
// lo que se mira de cerca: las variedades de una especie, o la primera de cada una
// &cerca=rose:red,dahlia:cactus elige a mano qué se mira de cerca
const cerca: [string, string][] = q.get("cerca")
  ? q.get("cerca")!.split(",").map((s) => s.split(":") as [string, string])
  : una
    ? (q.get("variedades")?.split(",") ?? all[una].varieties).map((v) => [una, v])
    : especies.map((s) => [s, all[s].varieties[0]]);
const vista = q.get("vista") ?? "ambas";
const escala = +(q.get("escala") ?? 2);
const crecer = +(q.get("crecer") ?? 0);
const seed = +(q.get("seed") ?? 1);
const opts = JSON.parse(q.get("opts") ?? "{}");
// el título nombra lo que se ve: con &cerca= y sin especies, lo de cerca (no el tulipán de omisión)
const nombres = q.get("cerca") && !una && !q.get("especies") ? [...new Set(cerca.map(([s]) => s))] : especies;
document.getElementById("titulo")!.textContent = `${nombres.join(" · ")} · ${vista}`;
const g = new P.Garden({ wind: { strength: +(q.get("viento") ?? 0) }, seed: 1, palette: tema, ...(renderer ? { renderer } : {}) });

/** Una celda con su suelo (un sólido) y un nombre. */
function cell(row: HTMLElement, name: string): HTMLElement {
  const d = document.createElement("div");
  const s = document.createElement("div");
  s.className = "suelo"; s.dataset.solid = "";
  const t = document.createElement("span");
  t.className = "nombre"; t.textContent = name;
  d.append(s, t);
  row.appendChild(d);
  return s;
}

/** Cuánto alto pide una planta (su vara, su inflorescencia y su flor), con aire. */
function tall(sp: Species): number {
  return Math.max(160, sp.reach * 0.9 + 40);
}

// el reloj de flores llega a 1,12 al terminar de crecer: abrir antes o después deja cada etapa
const STAGES = [{ name: "botón", open: 1.3 }, { name: "abriendo", open: 1.065 }, { name: "abierta", open: 0.85 }, { name: "marchita", open: 0.05 }];

const top = document.getElementById("cerca")!, bed = document.getElementById("macizo")!;
if (vista === "etapas") {
  top.style.setProperty("--n", String(STAGES.length));
  let h = 0;
  cerca.forEach(([sp, v], row) => STAGES.forEach((st, k) => {
    const o = { ...opts, variety: v, scale: escala, stems: +(q.get("varas") ?? 1), open: st.open, birth: Math.min(0.35, st.open - 0.3) };
    const s = all[sp](o);
    h = Math.max(h, tall(s));
    g.plant(s, { on: cell(top, `${sp} ${v} · ${st.name}`), at: 0.5, seed: seed + row * 10, growTime: crecer });
  }));
  top.style.gridAutoRows = `${Math.round(h)}px`;
} else {
  if (vista !== "macizo") {
    top.style.setProperty("--n", String(cerca.length));
    let h = 0;
    cerca.forEach(([sp, v], k) => {
      const s = all[sp]({ ...opts, variety: v, scale: escala, stems: +(q.get("varas") ?? 1) });
      h = Math.max(h, tall(s));
      g.plant(s, { on: cell(top, `${sp} · ${v}`), at: 0.5, seed: seed + k, growTime: crecer });
    });
    top.style.gridAutoRows = `${Math.round(h)}px`;
  }
  if (vista !== "cerca") {
    // un macizo: una franja de tierra con plantas de todas las variedades, a distintas hondura
    bed.style.setProperty("--n", "1");
    const n = +(q.get("n") ?? 12);
    const ground = cell(bed, `macizo · ${especies.join(", ")}`);
    let h = 0;
    for (let k = 0; k < n; k++) {
      const sp = especies[k % especies.length];
      const vs = all[sp].varieties;
      const s = all[sp]({ ...opts, variety: vs[(k * 7 + Math.floor(k / especies.length)) % vs.length] });
      h = Math.max(h, tall(s));
      const at = (k + 0.5) / n + (((k * 0.618) % 1) - 0.5) * 0.4 / n;
      g.plant(s, { on: ground, at, seed: seed + 50 + k, growTime: crecer, z: (s.depth ?? 18) + ((k * 37) % 3) * 20 });
    }
    bed.style.gridAutoRows = `${Math.round(h + 40)}px`;
  }
}
(window as unknown as { garden: P.Garden }).garden = g;
