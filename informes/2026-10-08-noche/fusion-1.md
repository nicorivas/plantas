# Fusión 1: t1-troncos, t2-hojas, t6-macetas

8 de octubre de 2026, de 00:05 a 00:20 más o menos. Repo `W/plantas`, rama `main`.

## Qué quedó en main

| Commit | Qué |
|---|---|
| `7b8a912` | `referencias/`: los cuatro archivos de los investigadores (arboles-y-tallos, hojas-y-nervaduras, cactus-y-suculentas, especies-y-maceteros), que estaban sin commitear |
| `12f212d` | fusión de t1-troncos (`--no-ff`), sin conflictos |
| `b4ce06a` | fusión de t2-hojas, con conflictos en `demo/lab.ts` y `README.md` |
| `60179bb` | fusión de t6-macetas, con conflicto en `README.md` |

Ninguna de las tres ramas tenía cambios sin commitear en su worktree. Las tres entraron y
ninguna fallida.

## Conflictos y cómo los resolví

- **`demo/lab.ts`**: t1 y t2 agregaron cada uno `&tema=latte` al lab. Quedó la versión de t2
  (pasa `palette: "latte" | "mocha"` como texto, que `Garden` ya acepta, y siempre pone la clase
  del tema en `<html>`). Hacen lo mismo; no se perdió nada de t1.
- **`README.md`, «Lo medido»**: el número de pruebas. Lo dejé en el total real después de cada
  fusión (90 → 139 → 146).
- **`README.md`, «Archivos»**: la fila de `src/species/` quedó con los archivos nuevos de t1
  (`architecture.ts`, `trees.ts`) y le agregué la lista de presets de t2 al final de
  `rosette.ts`. La fila de `src/render/` junta las dos intenciones: ramas curvas y `bark.ts` (t1),
  tonos de hoja por nombre con `leafTone` (t2). La de `src/leaves/` quedó con la redacción de t2
  (colores, nervaduras por orden, dibujo de la especie). La fila nueva de t6,
  `demo/macetas.html`, la puse junto a la de `demo/`.
- **Automáticas, revisadas a mano**:
  - `src/render/canvas.ts`: las tres líneas de t2 en `leaves()` (pecíolo con `sh0.petiole`,
    nervio con `sh0.midrib`, umbral de 9 px si hay `color.vein`) conviven con el recorte de lo
    que no se ve y el dibujo de corteza de t1.
  - `src/render/palette.ts`: los bloques de t1 (cortezas), t2 (tonos de hoja) y t6 (maceteros)
    entraron sin tocarse.
  - `src/index.ts`: las líneas de exportación de las tres pistas, cada una en la suya.

## Pruebas

| Después de | `npm test` | `npm run check` |
|---|---|---|
| t1-troncos | 90 de 90 | limpio |
| t2-hojas | 139 de 139 | limpio |
| t6-macetas | 146 de 146 | limpio |

`npm run build` compila: 233 kB, 69 kB comprimido (el README todavía dice 141 kB; eso le
corresponde a la integración). `npm run sitio` y `npm run tienda` compilan.

## Medidas en el navegador

Chrome sin pantalla, `agent-browser --session fusion-1`, 1440 × 900. Para el cuadro tomé la
mediana, el p90 y el máximo de unos 3 s (`medir.js` de t1); en el gigante, 5 s de scroll de ida
y vuelta (`scroll.js` de t1). La carga de la máquina estaba entre 4 y 6. La penetración se mide
como ramas / hojas / caídas.

| Página | Cuadro (mediana / p90 / máx.) | Penetración |
|---|---|---|
| `index.html` (demo), latte | 3,5 / 4,7 / 9,3 ms (8.795 nodos, 4.541 hojas) | 0 / 0 / 0 |
| `index.html` (demo), mocha | 3,4 / 4,6 / 6,6 ms | 0 / 0 / 0 |
| `index.html#vivero`, latte | 1,9 / 2,4 / 4,4 ms (37 plantas) | 0 / 0 / 0 |
| `index.html#vivero`, mocha | 1,8 / 2,3 / 2,8 ms | 0 / 0 / 0 |
| `tienda.html` | 1,7 / 2,4 / 5,9 ms | 0 / 0 / 0 |
| lab `oak,birch,fittonia,begonia` en `kokedama,urn,hex,globe` (mocha) | 2,2 / 2,7 / 5,1 ms | 0 / 0 / 0 |
| lab `quillay,caladium,maranta,birkin` en `bonsai,fluted,tall,crate`, `tema=latte` | 1,2 / 1,6 / 2,6 ms | 0 / 0 / 0 |
| `macetas.html` (15 formas) | 2,2 / 3,7 / 6,0 ms | 0 / 0 / 0 |
| `gigante.html`, secuoya, scroll (3 corridas) | 4,5–5,5 / 7,5–8,6 / 9,9–18,2 ms (1.354 nodos, 6.182 hojas) | 0 / 0 / 0 |

**El gigante es lo único que roza el presupuesto.** Lo comparé con la rama t1 sola, servida
aparte (puerto 5318), con alternancia y bajo la misma carga:

- t1 sola: mediana de 4,5 a 4,8 ms, p90 de 6,8 a 7,1 ms;
- `main` fusionado: mediana de 5,0 a 5,3 ms, p90 de 6,8 a 8,4 ms.

La fusión le suma unos 0,5 ms. La causa más probable es la luz por altura de t2 (`lift` en
`leafColor`): sube los colores distintos de las hojas del gigante de 529 a 584, y las hojas
chicas se rellenan una vez por color. A eso se suma el aleteo de las 6.182 hojas, también de las
que no se ven, que ya estaba anotado por t1 (`physics/leaves.ts`). La mediana está bien. El p90
llega a los 8 ms. Lo dejo para la integración: recortar la física fuera de la ventana o
cuantizar más grueso el `lift` en las plantas de muchas hojas.

## Lo que vi (capturas en `notas/fusion-1/capturas/`)

- `demo.png` (latte) y `demo-mocha.png`: la demo como antes. El arce tiene corteza y ramas
  curvas, pero el peine residual de laterales paralelas que anotaron t1 y su revisión todavía
  se ve en la copa.
- `vivero.png` y `tienda.png`: sin cambios visibles de forma. Todavía usan solo los maceteros y
  las especies de siempre (es trabajo de la integración). Los verdes por especie de t2 se notan
  en la Monstera y la alocasia Polly.
- `lab-mixto.png`: el roble y el abedul (con sus lenticelas negras) en kokedama y urna
  reactiva; la fitonia en terrazo hexagonal; la begonia en la esfera de vidrio. Las tres pistas
  conviven: corteza, nervaduras y maceteros nuevos en la misma página.
- `lab-latte.png`: el quillay en la bandeja de bonsái, el caladio en el acanalado, la maranta en
  la jardinera alta de concreto y la Birkin en el cajón. Una hoja de la Birkin sale amarillo
  oliva: es la transición del brote que la revisión de t2 dejó anotada como «algo viva en
  latte».
- `gigante-arriba.png` y `gigante-pie.png`: la secuoya esquiva la nota «Hyperion» y el texto.
- `macetas.png`, `herbario-latte.png`: las páginas de t6 y t2 cargan bien en `main`.

## Para la ola siguiente y la integración

- Worktrees nuevos, creados desde `main` en `60179bb`, cada uno con su `node_modules` y su
  carpeta `notas/<rama>/capturas`: `ramas/t3-tallos`, `ramas/t4-cactus` y `ramas/t5-suculentas`.
- **El puerto 5310 lo tiene tomado en IPv4 otro proceso que no es del taller** (un `Python app.py`,
  pid 13412). Vite levantó igual en IPv6 con `--strictPort`. Por eso usé `http://[::1]:5310/`:
  `localhost:5310` puede caer en el otro proceso. No lo maté porque no es mío. Las pistas con
  otro puerto pueden comprobarlo con `lsof -i :<puerto>`.
- t3 debe saber que t2 ya creó `rubber` (Ficus elastica) y `zamioculcas` como genomas en
  `leaves/spec.ts`: hay que usar esos y no crear otros.
- Cosas que siguen pendientes y le tocan a t3 o a la integración: los pecíolos de color de la
  roseta (`look` no lee `color.petiole`; peperomia roja, Tradescantia morada); la Tradescantia
  como planta colgante; llevar los árboles con nombre, las cortezas y los maceteros nuevos al
  vivero, a la demo y a la landing; publicar `gigante.html` en `scripts/sitio.mjs`; el peso del
  paquete y la fila «23 genomas» del README.
- Lo sólido de la kokedama y la esfera sigue siendo una caja, y la penetración no mide la
  corteza (el pie de los gigantes). Ya está en las notas de t1 y t6.

Servidor de Vite (5310 en IPv6 y 5318) y sesión de navegador `fusion-1` cerrados.
