import { defineConfig, type Plugin } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// `npm run app` arma la página de demo/ en un solo HTML, con la librería y su módulo adentro:
// dist-app/vivero.html, la app que telar muestra en un iframe srcdoc (sandbox=allow-scripts),
// sin red ni rutas relativas. ./plantas.js es demo/plantas.js, que reexporta la fuente.
//
// Lo que cambia solo en este archivo: abre en el vivero (la app es «el Vivero de plantas»; la pestaña
// Demo sigue arriba); en un srcdoc, href="#vivero" se resuelve contra la página de afuera y saca al
// marco de la app, así que los enlaces a #… cambian solo el hash; y las otras páginas de la demo
// (gigante, flota, comparar) no viajan en el archivo, así que se ocultan las secciones que solo
// llevan a ellas.
const marco: Plugin = {
  name: "plantas:marco",
  transformIndexHtml: () => [
    {
      tag: "script",
      injectTo: "head",
      children: `if (!location.hash) { try { history.replaceState(null, "", "#vivero"); } catch { location.hash = "vivero"; } }
addEventListener("click", (e) => { const a = e.target.closest?.('a[href^="#"]'); if (a && !e.defaultPrevented) { e.preventDefault(); location.hash = a.getAttribute("href"); } });`,
    },
    { tag: "style", injectTo: "head", children: `.seccion:has(a[href$=".html"]) { display: none; }` },
  ],
};

export default defineConfig({
  root: "demo",
  base: "./",
  plugins: [marco, viteSingleFile()],
  build: {
    outDir: "../dist-app",
    emptyOutDir: true,
  },
});
