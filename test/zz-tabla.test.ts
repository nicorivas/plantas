import { it } from "vitest";
// Una sonda, no una prueba: escribe la tabla de árboles legible (referencias/tabla-de-arboles.md)
// desde los datos (src/species/tree-table.ts). Corre con TABLA=<archivo>.
import { TREES, type Source, type TreeRecord } from "../src/species/tree-table";

const env = (globalThis as any).process.env.TABLA as string | undefined;
const MARCA: Record<Source["confidence"], string> = { measured: "●", source: "◐", genus: "◔", estimate: "○" };
const ES: Record<string, string> = {
  monopodial: "monopódico", sympodial: "simpódico", orthotropic: "ortótropas", plagiotropic: "plagiótropas", mixed: "mixtas",
  rhythmic: "rítmico", continuous: "continuo", terminal: "terminal", lateral: "lateral", excurrent: "excurrente", decurrent: "decurrente",
  round: "redonda", spreading: "extendida", weeping: "llorona", columnar: "columnar", conical: "cónica", umbrella: "sombrilla", flame: "llama",
};

it.skipIf(!env)("tabla", async () => {
  const fs = "node:fs";
  const { writeFileSync } = await import(/* @vite-ignore */ fs);
  const R = Object.values(TREES) as TreeRecord[];
  const m = (r: TreeRecord, k: keyof TreeRecord["sources"]) => MARCA[r.sources[k]?.confidence ?? "estimate"];
  const v = (x: unknown) => (x === undefined ? "—" : typeof x === "number" ? String(x).replace(".", ",") : ES[String(x)] ?? String(x));
  const out: string[] = [
    "# La tabla de árboles",
    "",
    "Generada desde `src/species/tree-table.ts` (con `TABLA=referencias/tabla-de-arboles.md npx vitest run test/zz-tabla.test.ts`): no se edita a mano.",
    "Cada valor lleva de dónde sale: ● medido en árboles reales, ◐ de la literatura para la especie, ◔ de la literatura para el género, ○ estimado a ojo.",
    "",
    "## Arquitectura (Hallé y Oldeman)",
    "",
    "| Árbol | Modelo | Tronco | Ejes | Crecimiento | Flor | Adulto | Ramas por piso |",
    "|---|---|---|---|---|---|---|---|",
    ...R.map((r) => {
      const a = r.architecture;
      return `| ${r.name} (*${r.latin}*) | ${a.model ?? "sin dato"} ${m(r, "model")} | ${v(a.trunk)} ${m(r, "trunk")} | ${v(a.axes)} ${m(r, "axes")} | ${v(a.growth)} ${m(r, "growth")} | ${v(a.flowering)} ${m(r, "flowering")} | ${v(a.adult)} ${m(r, "adult")} | ${a.tier} ${m(r, "tier")} |`;
    }),
    "",
    "## Forma (lo que mueve el generador)",
    "",
    "La del árbol que crece solo, en un parque, un jardín o un potrero: la que dibuja la librería.",
    "Fuste: fracción del alto sin ramas. Ángulos: de las ramas madre con el tronco, abajo y arriba. Caída y vuelta: cuánto bajan las ramas por su peso y cuánto vuelven las puntas hacia la luz. Esbeltez: alto sobre diámetro. Horquetas: en cuántas ramas gruesas se abre el tronco de un decurrente y su ángulo con la vertical. Reiteración: qué parte de la copa va en cúpulas propias de las ramas gruesas.",
    "",
    "| Árbol | Generador | Copa | Fuste | Ángulos | Niveles | Caída | Vuelta | Zigzag | Esbeltez | Leonardo | Horquetas | Reiteración |",
    "|---|---|---|---|---|---|---|---|---|---|---|---|---|",
    ...R.map((r) => {
      const f = r.form;
      const forks = f.forks === undefined ? "—" : `${f.forks}${f.forkAngle ? ` a ${f.forkAngle[0]}–${f.forkAngle[1]}°` : ""} ${m(r, "forks")}`;
      return `| ${r.name} | \`${r.generator}()\` | ${v(f.crown)} ${m(r, "crown")} | ${v(f.bole)} ${m(r, "bole")} | ${f.angles[0]}° / ${f.angles[1]}° ${m(r, "angles")} | ${f.scaffolds} ${m(r, "scaffolds")} | ${v(f.droop)} ${m(r, "droop")} | ${v(f.upturn)} ${m(r, "upturn")} | ${v(f.zigzag)} | ${v(f.slender)} ${m(r, "slender")} | ${v(f.leonardo)} | ${forks} | ${f.reiteration === undefined ? "—" : `${v(f.reiteration)} ${m(r, "reiteration")}`} |`;
    }),
    "",
    "## En bosque (`fromTable(id, \"forest\")`)",
    "",
    "El mismo árbol crecido en bosque o en arboleda: compite por luz, y su copa sale angosta y alta, de ramas que suben. Lo medido en árboles escaneados, que crecieron así, va aquí. Solo lo que cambia; lo demás, como el solitario.",
    "",
    ...R.filter((r) => r.forest).flatMap((r) => {
      const fm = r.forest!.form as Record<string, unknown>;
      const mk = (k: string) => MARCA[(r.forest!.sources as Record<string, Source | undefined>)[k]?.confidence ?? r.sources[k as keyof TreeRecord["sources"]]?.confidence ?? "estimate"];
      const val = (k: string, x: unknown) => (Array.isArray(x) ? `${x[0]}° / ${x[1]}°` : k === "divergence" ? `${x}°` : v(x));
      const look = r.forest!.look ? `; ancho ${(r.forest!.look as { width?: number }).width} px para ${r.look.height} de alto` : "";
      return [`- **${r.name}**: ${Object.entries(fm).map(([k, x]) => `${k} ${val(k, x)} ${mk(k)}`).join(", ")}${look}.`];
    }),
    "",
    "## Fuentes y notas",
    "",
    ...R.flatMap((r) => {
      const forest = Object.entries(r.forest?.sources ?? {})
        .filter(([, s]) => s && (s.confidence !== "estimate" || s.note))
        .map(([k, s]) => `- en bosque, \`${k}\` ${MARCA[s!.confidence]}${s!.ref ? ` ${s!.ref}` : ""}${s!.note ? ` — ${s!.note}` : ""}`);
      const lines = Object.entries(r.sources)
        .filter(([, s]) => s && (s.confidence !== "estimate" || s.note))
        .map(([k, s]) => `- \`${k}\` ${MARCA[s!.confidence]}${s!.ref ? ` ${s!.ref}` : ""}${s!.note ? ` — ${s!.note}` : ""}`);
      const est = Object.values(r.sources).filter((s) => s?.confidence === "estimate").length, all = Object.keys(r.sources).length;
      return [`**${r.name}** (*${r.latin}*): ${all - est} de ${all} valores con fuente.`, "", ...lines, ...forest, ""];
    }),
  ];
  writeFileSync(env, out.join("\n"));
});
