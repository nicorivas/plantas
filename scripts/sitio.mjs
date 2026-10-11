// Prepara una página publicable a partir de su fuente en demo/, que es la única.
//
//   node scripts/sitio.mjs [fuente] [carpeta] [nombre]
//   por omisión: demo/index.html → dist-sitio/sitio.html
//
//   <carpeta>/<nombre>   lo que se publica: sin <!doctype>, <html>, <head> ni <body>
//                        (la publicación pone el esqueleto), con el <title> arriba
//   <carpeta>/plantas.js la librería compilada, que la página importa como ./plantas.js
//   <carpeta>/index.html la página completa, para verla en local con la librería compilada
//   <carpeta>/<otra>.html las páginas de demo/ a las que la fuente enlaza (href="gigante.html"),
//                        completas: se publican como archivos adjuntos, junto a plantas.js
//
// En desarrollo (npm run dev), ./plantas.js es demo/plantas.js, que reexporta la fuente.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";

const [fuente = "demo/index.html", carpeta = "dist-sitio", nombre = "sitio.html"] = process.argv.slice(2);
const src = readFileSync(fuente, "utf8");
const head = src.match(/<head>([\s\S]*?)<\/head>/)?.[1];
const body = src.match(/<body>([\s\S]*?)<\/body>/)?.[1];
if (!head || !body) throw new Error(`${fuente} no tiene <head> o <body>`);
const kept = head
  .replace(/<meta charset[^>]*>\s*/, "")
  .replace(/<meta name="viewport"[^>]*>\s*/, "")
  .trim();
mkdirSync(carpeta, { recursive: true });
writeFileSync(`${carpeta}/${nombre}`, kept + "\n" + body.trim() + "\n");
copyFileSync("dist/plantas.js", `${carpeta}/plantas.js`);
writeFileSync(`${carpeta}/index.html`, src);
// las páginas hermanas que la página enlaza viajan con ella (el árbol gigante desde la demo)
const hermanas = new Set([...body.matchAll(/href="(?:\.\/)?([\w-]+\.html)"/g)].map((m) => m[1]));
for (const h of hermanas) {
  const ruta = join(dirname(fuente), h);
  if (h === basename(fuente) || h === "index.html" || !existsSync(ruta)) continue;
  copyFileSync(ruta, `${carpeta}/${h}`);
  console.log(`  + ${h}`);
  // y las hojas de estilo locales que usa (flota.html y comparar.html, style.css)
  for (const [, css] of readFileSync(ruta, "utf8").matchAll(/href="(?:\.\/)?([\w-]+\.css)"/g)) {
    if (existsSync(`${carpeta}/${css}`) || !existsSync(join(dirname(fuente), css))) continue;
    copyFileSync(join(dirname(fuente), css), `${carpeta}/${css}`);
    console.log(`  + ${css}`);
  }
}
console.log(`${carpeta} listo`);
