/* Banco de flores: cada especie de flor en sus etapas (botón, abriendo, abierta, marchita), y en
 * grande, para mirar el motor de flores de cerca.
 *   flores.html?especies=poppy,daisy            una fila por especie, una columna por etapa
 *   &escala=2.5                                  flores y varas más grandes (de cerca)
 *   &etapas=0                                    todas abiertas (una columna por semilla)
 *   &tema=latte  &renderer=2d  &crecer=6         (crecer: segundos; se ve abrir)
 */
import * as P from "../src";
import type { Species } from "../src";

const q = new URLSearchParams(location.search);
const especies = (q.get("especies") ?? "poppy,bellflower,daisy,foxglove").split(",");
const escala = +(q.get("escala") ?? 1);
// &etapa=k: una sola etapa (0 botón … 3 marchita), una columna por semilla
const sola = q.get("etapa");
const etapas = q.get("etapas") !== "0" && sola === null;
const n = +(q.get("n") ?? 4);
const tema = q.get("tema") === "latte" ? "latte" : "mocha";
document.documentElement.className = tema;
const renderer = q.get("renderer") as "2d" | "3d" | null;
const opts = JSON.parse(q.get("opts") ?? "{}");
// el reloj de flores llega a 1,12 al terminar de crecer: abrir antes o después deja cada etapa
const STAGES = [{ name: "botón", open: 1.3 }, { name: "abriendo", open: 1.065 }, { name: "abierta", open: 0.85 }, { name: "marchita", open: 0.05 }];
const cols = etapas ? STAGES.length : n;
const banco = document.getElementById("banco")!;
banco.style.setProperty("--n", String(cols));
// cada fila, del alto de la planta más alta (vara e inflorescencia) con algo de aire
const alto = Math.max(...especies.map((sp) => { const d = defaults(sp); return (d.height + (d.inf?.length ?? 0)) * escala + d.size * escala * 2 + 60; }));
banco.style.setProperty("--alto", `${Math.round(Math.max(200, alto))}px`);
document.getElementById("titulo")!.textContent = `${especies.join(" · ")} · escala ${escala}`;
const all = P as unknown as Record<string, (o: unknown) => Species>;
const g = new P.Garden({ wind: { strength: +(q.get("viento") ?? 0) }, seed: 1, palette: tema, ...(renderer ? { renderer } : {}) });
especies.forEach((sp, row) => {
  for (let k = 0; k < cols; k++) {
    const d = document.createElement("div");
    const suelo = document.createElement("div");
    suelo.className = "suelo"; suelo.dataset.solid = "";
    const name = document.createElement("span");
    name.className = "nombre"; name.textContent = etapas ? `${sp} · ${STAGES[k].name}` : `${sp} · ${k + 1}`;
    d.append(suelo, name);
    banco.appendChild(d);
    const make = all[sp];
    const o: Record<string, unknown> = { ...opts };
    if (escala !== 1) { o.size = ((opts.size as number) ?? defaults(sp).size) * escala; o.height = ((opts.height as number) ?? defaults(sp).height) * escala; o.leafSize = ((opts.leafSize as number) ?? defaults(sp).leaf) * escala; o.thickness = (defaults(sp).thick) * Math.sqrt(escala); }
    const st = etapas ? STAGES[k] : sola !== null ? STAGES[+sola] : null;
    if (st) { o.open = st.open; o.birth = Math.min(0.35, st.open - 0.3); }
    if (escala !== 1 && defaults(sp).inf) o.inflorescence = scaleInf(defaults(sp).inf!, escala);
    g.plant(make(o), { on: suelo, at: 0.5, seed: +(q.get("seed") ?? 100) + row * 10 + (etapas ? 0 : k), growTime: +(q.get("crecer") ?? 0) });
  }
});
(window as unknown as { garden: P.Garden }).garden = g;

function defaults(sp: string): { size: number; height: number; leaf: number; thick: number; inf?: P.InflorescenceSpec } {
  switch (sp) {
    case "poppy": return { size: 14, height: 95, leaf: 26, thick: 1.1 };
    case "bellflower": return { size: 9, height: 80, leaf: 16, thick: 0.9, inf: { kind: "raceme", count: [3, 5], length: 26, pedicel: [11, 7], angle: [0.75, 0.5], size: [1, 0.85], order: "up", span: 0.3, rise: 0.2 } };
    case "daisy": return { size: 10, height: 75, leaf: 18, thick: 1.1 };
    case "foxglove": return { size: 11, height: 70, leaf: 38, thick: 2.2, inf: { kind: "raceme", count: [20, 26], length: 120, pedicel: [6, 3], angle: [1.05, 0.7], size: [1, 0.72], secund: 0.75, order: "up", span: 0.6, rise: 0.5 } };
    default: return { size: 10, height: 80, leaf: 20, thick: 1.2 };
  }
}

function scaleInf(I: P.InflorescenceSpec, s: number): P.InflorescenceSpec {
  return { ...I, length: (I.length ?? 0) * s, pedicel: I.pedicel ? [I.pedicel[0] * s, I.pedicel[1] * s] : undefined };
}
