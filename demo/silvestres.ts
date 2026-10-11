/* Las flores silvestres, chilenas y los prados (f3-silvestres).
 *   silvestres.html?especie=poppy             arriba sus variedades de cerca, abajo un macizo de ellas
 *   silvestres.html?especies=poppy,daisy      una de cada una de cerca, y un macizo de todas
 *   &cerca=poppy:shirley,ananuca:red          qué se mira de cerca (especie:variedad)
 *   &vista=cerca|macizo|etapas|prado          etapas: botón, abriendo, abierta, marchita
 *   &prado=wild|chilean (con vista=prado)     &densidad=0.07  &lod=card
 *   &escala=2 (cerca)  &varas=1  &n=10 (plantas del macizo)  &tema=latte  &renderer=2d
 *   &crecer=6 (segundos: se ve abrir)  &viento=0.3  &seed=3  &opts={…}
 * El copihue (una enredadera) trepa por una repisa en vez de nacer en el suelo.
 */
import * as P from "../src";
import type { Species, WildFlower } from "../src";

const q = new URLSearchParams(location.search);
const tema = q.get("tema") === "latte" ? "latte" : "mocha";
document.documentElement.className = tema;
const renderer = q.get("renderer") as "2d" | "3d" | null;
const all = P as unknown as Record<string, WildFlower<Record<string, unknown>>>;
const una = q.get("especie");
const especies = una ? [una] : (q.get("especies") ?? "poppy,daisy,dandelion,bellflower,cornflower,clover").split(",");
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
const nombres = q.get("cerca") && !una && !q.get("especies") ? [...new Set(cerca.map(([s]) => s))] : especies;
document.getElementById("titulo")!.textContent = vista === "prado" ? `prado ${q.get("prado") ?? "wild"}` : `${nombres.join(" · ")} · ${vista}`;
const g = new P.Garden({ wind: { strength: +(q.get("viento") ?? 0) }, seed: 1, palette: tema, ...(renderer ? { renderer } : {}) });

/** Una celda con su suelo (un sólido) y un nombre; para el copihue, además una repisa a la que trepa. */
function cell(row: HTMLElement, name: string, climber = false): HTMLElement {
  const d = document.createElement("div");
  const s = document.createElement("div");
  s.className = "suelo"; s.dataset.solid = "";
  const t = document.createElement("span");
  t.className = "nombre"; t.textContent = name;
  d.append(s, t);
  row.appendChild(d);
  if (!climber) return s;
  const r = document.createElement("div");
  r.className = "repisa"; r.dataset.solid = "";
  d.appendChild(r);
  return r;
}

const climbs = (sp: string) => sp === "copihue";
/** Cuánto alto pide una planta (su vara, su inflorescencia y su flor), con aire. */
const tall = (sp: string, s: Species) => (climbs(sp) ? 330 * Math.min(1.6, escala / 2 + 0.5) : Math.max(160, s.reach * 0.9 + 40));

/** Planta una especie en una celda: en el suelo, o trepando por la repisa (el copihue). */
function put(row: HTMLElement, sp: string, o: Record<string, unknown>, name: string, s0: number): number {
  const s = all[sp](o);
  g.plant(s, climbs(sp)
    ? { on: cell(row, name, true), edge: "top", at: 0.35, seed: s0, growTime: crecer }
    : { on: cell(row, name), at: 0.5, seed: s0, growTime: crecer });
  return tall(sp, s);
}

// el reloj de flores llega a 1,12 al terminar de crecer: abrir antes o después deja cada etapa
const STAGES = [{ name: "botón", open: 1.3 }, { name: "abriendo", open: 1.065 }, { name: "abierta", open: 0.85 }, { name: "marchita", open: 0.05 }];

const top = document.getElementById("cerca")!, bed = document.getElementById("macizo")!;
if (vista === "prado") {
  // un prado largo sobre una franja de tierra
  top.style.setProperty("--n", "1");
  const ground = cell(top, `prado · ${q.get("prado") ?? "wild"}`);
  const m = P.wildMeadow({ mix: (q.get("prado") ?? "wild") as "wild", density: +(q.get("densidad") ?? 0.07), scale: +(q.get("escala") ?? 1), lod: q.get("lod") === "card" ? "card" : "auto", ...opts });
  g.plant(m, { on: ground, seed, growTime: crecer, span: [0, 1] });
  top.style.gridAutoRows = `${Math.round(m.reach + 40)}px`;
} else if (vista === "etapas") {
  top.style.setProperty("--n", String(STAGES.length));
  let h = 0;
  cerca.forEach(([sp, v], row) => STAGES.forEach((st, k) => {
    const o = { ...opts, variety: v, scale: escala, stems: +(q.get("varas") ?? 1), open: st.open, birth: Math.min(0.35, st.open - 0.3) };
    h = Math.max(h, put(top, sp, o, `${sp} ${v} · ${st.name}`, seed + row * 10));
  }));
  top.style.gridAutoRows = `${Math.round(h)}px`;
} else {
  if (vista !== "macizo") {
    top.style.setProperty("--n", String(cerca.length));
    let h = 0;
    cerca.forEach(([sp, v], k) => { h = Math.max(h, put(top, sp, { ...opts, variety: v, scale: escala, stems: +(q.get("varas") ?? 1) }, `${sp} · ${v}`, seed + k)); });
    top.style.gridAutoRows = `${Math.round(h)}px`;
  }
  if (vista !== "cerca") {
    // un macizo: una franja de tierra con plantas de todas las variedades, a distintas honduras
    const enSuelo = especies.filter((s) => !climbs(s));
    if (enSuelo.length) {
      bed.style.setProperty("--n", "1");
      const n = +(q.get("n") ?? 10);
      const ground = cell(bed, `macizo · ${enSuelo.join(", ")}`);
      let h = 0;
      for (let k = 0; k < n; k++) {
        const sp = enSuelo[k % enSuelo.length];
        const vs = all[sp].varieties;
        const s = all[sp]({ ...opts, variety: vs[(k * 7 + Math.floor(k / enSuelo.length)) % vs.length] });
        h = Math.max(h, tall(sp, s));
        const at = (k + 0.5) / n + (((k * 0.618) % 1) - 0.5) * 0.4 / n;
        g.plant(s, { on: ground, at, seed: seed + 50 + k, growTime: crecer, z: (s.depth ?? 18) + ((k * 37) % 3) * 20 });
      }
      bed.style.gridAutoRows = `${Math.round(h + 40)}px`;
    }
  }
}
(window as unknown as { garden: P.Garden }).garden = g;
