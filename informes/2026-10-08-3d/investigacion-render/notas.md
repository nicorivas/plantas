# Notas de la investigación de render

Investigador de la tanda A, punto 1, tema de render. Entregable: `referencias/render-3d.md`
(300 líneas, diez secciones y «Qué tomar para plantas»). No toqué código ni hice commits.

## Cómo se verificó

- **three.js**: todo lo que se afirma de la librería se leyó en `node_modules/three` (0.186.1)
  del worktree, con archivo y línea. Lo más útil que salió de ahí: `PCFSoftShadowMap` ya no
  existe en r186 (cae a PCF con disco de Vogel); la sombra no hereda el `onBeforeCompile` del
  material (hace falta `customDepthMaterial`); `ShadowMaterial` trae `fog = true`; con
  `alphaToCoverage` three no define `OPAQUE` y escribe alfa fraccionario en el lienzo; la luz de
  Lambert va dividida por π, así que la calibración de intensidades es una cuenta, no un tanteo.
- **EZ-Tree**: código clonado (commit dcf309b), leído `src/lib/tree.js` y `src/app/grass.js`.
- **Ghost of Tsushima** y **Horizon Zero Dawn**: transcripciones automáticas de las charlas de GDC
  en YouTube, bajadas con la skill `youtube-transcript`. Las citas pueden traer errores de la
  transcripción («birds» por «verts» en Ghost of Tsushima: por eso esa va parafraseada). El minuto
  de HZD es aproximado (proporción de la transcripción).
- **GPU Gems 3, cap. 16 (Crysis)**: la página de NVIDIA; el código citado es el de los listados.
- **Castaño (The Witness)** y **Golus**: el post de Medium da 403; se leyó la copia de
  web.archive.org (2024) con curl. La URL citada es la original.
- **Barré-Brisebois y Bouchard**: no se pudo abrir el material de la charla (el sitio de Frostbite
  da 404 y el blog del autor solo enlaza diapositivas); la fórmula viene de la reproducción de
  Alan Zucconi, que la atribuye a la charla.
- **Reeves y Blau 1985**: solo el resumen y una descripción secundaria del sombreado; no leí el
  paper completo. Lo que se toma de ahí es la idea (oscurecer por profundidad), no números.
- **Wang et al. 2008 y PCSS de Fernando**: PDF bajado y leído (tabla I y la fórmula de penumbra).
- **SpeedTree**: el manual vive ahora en docs.unity3d.com; las páginas de propiedades citadas sí
  traen el texto. La de iluminación ambiente es solo un índice.

## Lo que queda por medir (todo marcado como derivación en la referencia)

- Las intensidades de partida (sol 2,4, hemisferio 1,6) y los colores de luz, en mocha y latte.
- Si el alfa a cobertura compone bien sobre el lienzo transparente con `premultipliedAlpha` en el
  material, o deja un filo claro u oscuro en el borde de las hojas.
- El radio angular de 8–12° para la penumbra: si la sombra uniforme de PCF basta.
- El costo de subir la pose (288 KB por cuadro para 9.000 nodos) y del aleteo en la GPU.
