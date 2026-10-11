# Integración de la tanda B

Trabajé en `main` el 11-oct-2026, de 00:50 a 01:40, sobre la fusión de las cuatro pistas
(`11a3f8c`). Medí en el M2 con la GPU real (`ANGLE Metal Renderer: Apple M2`), DPR 1, con la
máquina a carga 3–4. Usé una sola sesión de navegador (`integracion`), la dejé en `about:blank`
después de cada medida y corrí vite y las pruebas con `nice -n 10`. Leí 6 imágenes, todas hojas de
contacto.

**Cómo quedó.** La demo, el vivero (las 65 plantas y los 17 maceteros, todo en 3D, `fallback` 0),
la landing, el gigante, `flota.html` y `comparar.html` están dentro del presupuesto en los dos temas
y a 390 px de ancho, sin scroll lateral, con penetración 0 quietas y con scroll. `npm test` da 497
pruebas en verde y 1 omitida (la sonda de b1), `npm run check` está en verde, y `npm run sitio` y
`npm run tienda` compilan con three.js adentro (1.168 kB, 306 kB comprimido). No publiqué nada.

## Lo que arreglé

1. **La landing con scroll daba 3,1 a 5,5 px de penetración** (la vio la fusión; yo, 5,46 px en latte
   en la primera corrida). Era una hoja del pothos que cuelga de la barra, cuyo nodo queda a 1 px de
   una letra del título: ningún giro en la página la sacaba, y voltearla en z no sirve contra una
   letra (su prisma llega a la pared). Ahora una hoja acorralada sin salida **se encoge** lo justo
   para no entrar (`LeafModel.shown`, por bisección del largo), al instante, y vuelve a abrirse de a
   poco (~0,5 s) cuando hay lugar. Los dos dibujos multiplican su largo por `shown` y
   `penetration()` mide con él. Es una red general: vale para cualquier especie y cualquier sólido.
   Después: 0 en cuatro corridas seguidas con scroll, en los dos temas.
2. **Las hojas tardías no se abrían nunca.** Los dos dibujos abren una hoja en los 0,12 de
   crecimiento que siguen a su nacimiento, con `progress`, que se detiene en 1. La conífera de la
   demo tenía 192 hojas nacidas en 1 (invisibles) y el abedul 75, más cientos a medio abrir (la fusión
   y la revisión de b3 lo dejaron pendiente). Ahora cada planta tiene un reloj de las hojas
   (`PlantView.opening`) que sigue 0,12 más después de crecer, en 0,4 de `growTime`. Lo usan el
   dibujo 2D, las hojas y las carnosas del 3D, los racimos (en el sombreador, `uOpening`) y sus
   sondas. Las hojas de los racimos de árboles como el abedul y la conífera ahora terminan de salir.
3. **El vivero con scroll tenía cuadros de 10 a 21 ms** (p99 18; la demo con scroll, p90 8,4–8,7, en
   el borde del presupuesto). Desarmado: todo era `render()` la primera vez que se veía una planta,
   con texturas y programas nuevos. Ahora el jardín le pasa al renderizador las plantas vivas que no
   se ven, de la más cercana a la más lejana (`Frame.warm`), y en un cuadro cuyo dibujo tardó menos de
   4 ms se arma una escondida, se suben sus texturas (`initTexture`) y se compilan sus programas en
   paralelo (`compileAsync`). El vivero con scroll pasó a p99 7,3 (quedan cuadros de 7 a 9 ms: los
   programas de la pasada de sombras, que `compileAsync` no ve) y la demo con scroll a p90 5,4–6,2.
4. **`flota.html` no se podía leer en un teléfono**: las tarjetas en columnas de 22 vw se encimaban
   con el texto de arriba, y el macetero del pothos tapaba sus últimas líneas también a 1440. Ahora la
   escena se arma debajo del texto (mide dónde termina), y bajo 700 px va en dos columnas (la hiedra
   y sus tarjetas a la izquierda, el pothos y el árbol a la derecha) en una escena más alta que la
   ventana. La hiedra trepa todo lo alto y el árbol cabe en su lado.
5. **La landing a 390 px**: el pothos de la barra tapaba el final del antetítulo («… en su
   macetero»). Bajo 560 px el antetítulo se corta al 60 % del ancho.
6. **La demo muestra el 3D**: una sección nueva, «En 3D: por detrás de lo que flota», con enlaces a
   `flota.html` y `comparar.html`, y el pie dice que el lienzo es WebGL y cómo ver el 2D.
   `scripts/sitio.mjs` copia además las hojas de estilo locales que usan las páginas enlazadas
   (`style.css`), así que `dist-sitio/` trae todo lo que la página necesita.

Pruebas nuevas, en `test/integracion3d.test.ts` (3): el reloj de las hojas; en el abedul y la
conífera, con el reloj al final, ninguna hoja a medio abrir (y con `progress` sí las hay); y una hoja
en una muesca de 3 px entre dos letras con otra encima, que se encoge, no entra quieta ni con viento
(< 0,6 px) y vuelve a abrirse entera sin las letras. La última falla sin el arreglo.

## Medidas

Mediana / p90 de 4 s cuadro a cuadro, con `medir/medir.sh` (penetración cada 4 cuadros). Los mismos
números van al `README.md` del proyecto.

| Página (1440 × 900) | CPU mocha | CPU latte | GPU | Llamadas | Penetración |
|---|---|---|---|---|---|
| Demo, quieta | 2,9 / 3,6 | 2,9 / 3,5 | 2,9 / 5,1 | 16 | 0 |
| Demo, scroll 1.200 px | 4,4 / 5,5 | 4,4 / 5,5 | 4,2–4,5 / 7,3 | 36–38 | 0 |
| Vivero, quieto | 1,5 / 3,3 | 1,4 / 3,3 | 1,7 / 1,8 | 108 | 0 |
| Vivero, scroll 3.000 px | 2,4 / 5,3 | 2,3 / 4,8 | 2,0 / 3,3–3,8 | 146–150 | 0 |
| Landing, scroll 2.500 px | 1,4 / 2,0 | 1,4 / 2,0 | 1,8 / 2,7 | 60 | 0 |
| Gigante, scroll 2.500 px | 3,6 / 4,2 | 3,7 / 4,2 | 2,7–3,0 / 6,4 | 8 | 0 |
| `flota.html` | 3,8 / 4,1 | 3,7 / 4,2 | 5,4 / 5,7 | 35 | 0 |
| `comparar.html` (jardín 3D) | 1,7 / 1,9 | 1,7 / 1,9 | 9,1 / 9,3 | 26 | 0 |

| Página (390 × 844, scroll) | CPU mocha | CPU latte | GPU | Penetración |
|---|---|---|---|---|
| Demo, 1.500 px | 1,5 / 2,0 | 1,6 / 2,5 | 1,3–1,4 / 1,8 | 0 |
| Vivero, 4.000 px | 1,1 / 2,6 | 1,1 / 2,3 | 0,7 / 0,9 | 0 |
| Landing, 4.000 px | 0,8 / 1,1 | 0,7 / 1,2 | 0,8 / 1,2 | 0 |
| Gigante, 2.500 px | 1,6 / 2,7 | 1,7 / 2,7 | 1,4 / 2,4 | 0 |
| `flota.html`, 900 px | 4,0 / 4,5 | 4,0 / 4,5 | 3,2 / 3,4 | 0 |
| `comparar.html`, 600 px | 0,8 / 1,1 | 0,7 / 1,0 | 1,2 / 1,5 | 0 |

- En ninguna, a 390 px, el documento es más ancho que la ventana.
- **La CPU sin medir la penetración** (`medir/cpu.sh`, mocha, con scroll): demo 5,1 / 6,2, vivero
  3,5 / 4,5 (p99 7,3), landing 2,8 / 4,0, gigante 4,4 / 5,1. `penetration()` tarda de 1 a 30 ms y el
  cuadro siguiente paga dos pasos de física, así que `medir.sh` sube el p99. Con `cpu.sh` las
  medianas me dieron más altas que con `medir.sh`, en la misma página y con la misma carga; no
  encontré por qué. Las dos quedan bajo 8 ms en el p90.
- **Antes de los arreglos** (la misma sesión, al empezar): la demo con scroll 4,4 / 8,7 (mocha) y
  4,6 / 7,1 (latte); el vivero con scroll 2,5 / 8,9, p99 30 (con `cpu.sh`, cuadros de 10 a 21 ms en
  `render()`); la landing con scroll en latte, 5,46 px de penetración.
- **`comparar.html`**: la GPU de 9 ms es de la página con los dos jardines. La consulta de tiempo
  cuenta también el lienzo 2D a pantalla completa (solo el 3D con los cuatro árboles da 6,9). El
  jardín 2D de la misma página cuesta 5,6 / 6,1 de CPU; los dos juntos, ~7,3 por cuadro.
- **El respaldo 2D** (`?renderer=2d`, mocha): demo con scroll 6,9 / 9,9 (se pasa: el 2D dibuja en la
  CPU las 8.758 hojas), vivero 2,3 / 4,1, landing 1,8 / 2,7, `flota.html` 6,3 / 6,9, gigante 4,5 /
  6,9. Penetración 0 y sin errores de consola.
- **Lo compilado**: `dist-sitio/index.html` (demo con scroll 3,7 / 7,4, vivero 1,5 / 3,3),
  `dist-sitio/gigante.html` (3,7 / 4,2) y `dist-tienda/index.html` (1,5 / 2,0) dibujan en 3D con
  penetración 0, y `demo/minimo.html` con `dist/plantas.js` también (3 plantas, 2,2 ms).

## Lo que vi

Hojas de contacto en `capturas/` (1,3 MB):

- `paginas-mocha.jpg`, `paginas-latte.jpg`: demo, vivero, landing, gigante, `flota.html` y
  `comparar.html` a 1440.
- `telefono-390.jpg`: las mismas a 390, mocha arriba y latte abajo, con los arreglos 4 y 5.
- `vivero-catalogo.jpg`: el catálogo del vivero bajando, en los dos temas.
- `demo-escena-y-3d.jpg`: la escena del abedul, el arbusto y la conífera en mocha y latte, y la
  sección nueva.

Todo se dibuja en 3D, en los dos temas. El arce de la portada es una masa con lado de sol y sombra
en la pared; el abedul, la conífera y el arbusto de la escena tienen copa y sombra. En el vivero se
leen todas las familias: la Monstera y el banano con hojas gruesas, los cactus con costillas, las
suculentas con cuerpo, los maceteros con su boca y su terminación. Lo flojo a esa escala: el ciprés
es un palo con bultos, la cola de burro y los Lithops se ven chicos en su celda, y el pasto azul en
el cuenco casi no se ve. La hiedra de `flota.html` llena el lado izquierdo y se lee como hiedra en
latte; en mocha es más contrastada.

## Los documentos

- `README.md` del proyecto: el 3D como camino principal (arriba, en «En 3D: el modelo» y «En 3D: el
  dibujo», con filas nuevas para las copas, los cactus y las suculentas), lo que queda del 2D (un
  párrafo propio), las medidas del 3D antes de las del 2D, la decisión del 3D, cómo correr
  `flota.html` y `guias.html`, cómo publicar con los archivos nuevos, los archivos de `render3d/`,
  `twigs.ts`, `fern.ts`, `look3d.ts` y la prueba nueva, y «Lo que falta» del 3D.
- `ARQUITECTURA-3D.md`: lo que las pistas dejaron a la integración. Los racimos (`skeleton.clusters`,
  `twigs.ts`, la malla de racimos), el grosor, la taza y las capas, `faceViewer`, `limitTip` y
  `bladeCrossings`, la tabla `GENOME_LOOK3D`, los cactus y las suculentas como dibujos registrados (ya
  no van al 2D), la piel y la boca de los maceteros, `Frame3D.solids` y `fitFleshy` como la regla
  para un dibujo que agranda la hoja. Además, lo nuevo de la integración: el reloj de las hojas, la
  hoja que se encoge, armar de antemano. «Lo que todavía no está» quedó al día.
- `informes/2026-10-08-3d/README.md`: esta carpeta, y dónde quedó el paso a 3D.

## Lo que queda

- **La revisión final de la tanda B**, con ojos nuevos: si el 3D cerró las tres causas del
  diagnóstico (ramas en un plano, hojas de frente, follaje sin masa).
- **Publicar** la página y la landing en 3D: compilan y funcionan en local; no publiqué. No sé si la
  página publicada tendrá WebGL2 (sin él cae sola al 2D).
- **Los programas de sombras** no se compilan al armar de antemano (`compileAsync` mira
  `object.material`, no `customDepthMaterial`): quedan cuadros de 7 a 9 ms la primera vez que
  aparece una especie nueva en el vivero.
- **El 2D de la demo con scroll** se pasa del presupuesto (p90 9,9). Es el respaldo.
- **La jardinera de `macetas.html` en latte** deja sombra en la pared bajo su repisa (lo vio la
  fusión). No era de las páginas de la integración y no lo miré.
- **El doblado 3D cede ~0,6 del plano** (b4): sigue sin verificar.
- Lo de cada pista que no era de la integración: el sauce en latte, el arce de cerca, la corteza del
  olivo, el ciprés sin punta, las agujas turquesa (b1); los bordes quemados de la Monstera (b2); las
  flores que casi no ganan en 3D (b3); la GPU de `cactus.html` a DPR 2, las espinas sobre su repisa y
  el 2D espinudo de las suculentas (b4); y la suavidad, que es la tanda C.
- No probé el puntero a mano ni medí a DPR 2.
- En `main` siguen sin seguimiento `antes/`, `oak-antes.png` y `oak-despues.png`, que no son míos. No
  los toqué.

## Archivos

- Código: `src/physics/leaves.ts` (`shown`, `unfold`, `shrink`), `src/plant.ts` (`opening`,
  `openingAt`, `OPEN_END`), `src/render/canvas.ts`, `src/render3d/leaves3d.ts`,
  `src/render3d/succulent3d.ts`, `src/render3d/clusters.ts`, `src/render3d/materials.ts`,
  `src/render3d/plant3d.ts`, `src/species/twigs.ts` (el reloj y `shown`),
  `src/render3d/renderer3d.ts` (`warm`, `warmOne`, `preload`) y `src/garden.ts` (la lista `warm`).
- Páginas: `demo/index.html` (la sección del 3D), `demo/flota.html` (la escena bajo el texto y en
  dos columnas), `demo/tienda.html` (el antetítulo a 390), `scripts/sitio.mjs` (las hojas de estilo).
- Pruebas: `test/integracion3d.test.ts` (nueva), `test/render3d.test.ts` (la vista lleva `opening`).
- `medir/`: `medir.sh` (con ancho, y anota el ancho del documento, `fallback` y las plantas),
  `cpu.sh` y `cpu.js` (la CPU sin la penetración, y en qué se van los cuadros caros).
