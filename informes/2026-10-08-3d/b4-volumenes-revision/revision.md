# Revisión de b4-volumenes (maceteros, cactus y suculentas en 3D)

Revisé la pista con ojos nuevos, buscando que no cumpliera. **Cumple en lo que pide su sección
del encargo, salvo un defecto que encontré y arreglé: el agave dibujaba hojas dentro de la
repisa** (hasta 11 px, con `penetration()` en 0). Además le agregué a la esfera de vidrio la
abertura, que en 3D no se veía. `npm test` (381, una nueva) y `npm run check` en verde.

Medí en el M2 con la GPU real (`ANGLE Metal Renderer: Apple M2`), a 1440 × 900 y DPR 1, con la
máquina a carga 4–8. Leí 16 imágenes, en hojas de contacto, en los dos temas.

## Punto por punto

| Lo que había que demostrar | Qué encontré |
|---|---|
| En 3D, claramente más real que en 2D | **Sí, en las tres familias.** Las suculentas son lo que más gana: la echeveria es una roseta de hojas gordas con la luz arriba a la izquierda y la pruina, donde el 2D es una estrella de hojas finas. El jade, la cola de burro, las perlas y la cooperi se leen como cuerpos. Los cactus ganan menos, pero ganan: costillas con luz, sombra en la pared y el barril dorado. Los maceteros muestran la boca con su tierra, el brillo del esmalte y del cobre, la kokedama redonda y el vidrio transparente |
| Lo que pide la sección | Las 15 formas y las 16 terminaciones, el vidrio con la tierra adentro, la kokedama, los colgantes con cuerdas; cactus con sección en estrella, areolas y espinas en instancias, brazos en azimut, paletas en ángulos y flores, por `registerPlantDrawer` (`fallback` 0); rosetas áureas, jade, cola de burro, perlas y Lithops. Faltaba la abertura de la esfera de vidrio (arreglo 2). Los dientes del aloe y del agave y las flores de las suculentas siguen como dice el informe |
| Penetración, quieta y con scroll | `penetration()` da 0 en todas las páginas, con scroll en la demo y la landing. **Pero eso no bastaba**: la física prueba cada hoja como una lámina recta, y el 3D le dibuja grosor y la curva del nervio. Medí lo dibujado (abajo) |
| Nada delante del contenido | **No cumplía en el agave.** Arreglo 1. El resto, limpio salvo dos cosas que vienen del 2D (abajo) |
| Presupuesto | Dentro (tabla abajo) |
| Páginas de antes | La demo, el vivero y la landing dibujan completas, sin respaldo 2D, con penetración 0 |
| Lo que Nico ya corrigió | No vi que volviera nada. Las suculentas son rosetas de un punto por naturaleza (no es la mata con todo saliendo de un punto que Nico corrigió). La Schlumbergera pasó de `bend` 0,22 a 0,35 para compensar el doblado 3D (ver informe); con viento se mece sin doblarse de más |

## Cómo medí lo que se dibuja delante del contenido

Dos herramientas nuevas, en `medir/`:

- `delante.sh nombre url`: captura la página, oculta el lienzo y vuelve a capturar; cuenta los
  píxeles que cambian dentro de cada sólido de la página (sin los maceteros, `glyph −2`, que dibuja
  el mismo lienzo). No depende del tiempo: la segunda captura no tiene plantas.
- `carnosas.js` (en `eval`): arma en la página las mismas mallas de las hojas carnosas que el
  sombreador y mide cuánto entran sus vértices en los sólidos.

## Lo que arreglé

1. **El agave dibujaba hojas dentro de la repisa** (`render3d/succulent3d.ts`). La física prueba
   la hoja como una lámina recta: sus sondas van en el plano de la punta y el ancho. El 3D le suma
   el grosor (la quilla abajo) y la curva del nervio, que en el agave baja la punta hasta 0,19 del
   largo. Una hoja casi horizontal sobre una repisa quedaba dentro: en
   `lab.html?especies=echeveria,aloe,agave,haworthia&viento=0` **10,8 px** con `carnosas.js` y
   48 px de hoja sobre la repisa con `delante.sh`; con `&seed=3`, 4,9 y 9,7 px en dos agaves. El 2D
   no lo hace (0 px). Es la regla de `ARQUITECTURA-3D.md` §1: el dibujo no agranda lo que la física
   probó.

   Ahora `fitFleshy` ciñe cada hoja a los sólidos que tiene cerca, en la CPU. Si el grosor o la
   curva entrarían en uno, los achata hacia el plano probado lo justo (`shape.w`, de 1 a 0, por
   bisección) y el sombreador lo aplica. Las demás hojas no cambian. Para eso el cuadro le pasa los
   sólidos a las partes: un campo opcional `solids` en `Frame3D` (`registry.ts`) y una línea en
   `renderer3d.ts` (archivos ajenos, con la edición mínima). Medido después: 0 en las dos páginas
   con `carnosas.js` y 0 px con `delante.sh`. La CPU no cambió (suculentas 1,7 / 2,7 ms; la demo
   tiene 4 suculentas y quedó igual). `capturas/agave-antes-despues.jpg`: la hoja que se hundía
   ahora queda apoyada en la repisa.
2. **La esfera de vidrio se leía cerrada** (`render3d/potmesh.ts`). La esfera no se deforma
   (`mouthTilt` da 0) y de frente el aro de la abertura queda de canto: no se veía. El 2D dibuja la
   abertura como una elipse. Le agregué ese labio, un aro visto un poco desde arriba, como en 2D.
   El vidrio bajó además de 0,07 a 0,04 de opacidad por cara: se suman las dos caras y en latte la
   esfera se veía lechosa. `capturas/vidrio-antes-despues.jpg`.
3. Una prueba nueva en `test/suculentas3d.test.ts`: una hoja de agave a 1 px sobre una repisa entra
   más de 5 px sin ceñir, menos de 0,2 ceñida, y un macetero no la achata.

## Medidas (después de los arreglos)

CPU = `frameMs`, GPU = consulta de tiempo; mediana / p90 de 4 s con
`revision-base/medir/muestra-scroll.js`, penetración cada 4 cuadros.

| Página | CPU | GPU | Llamadas | Penetración |
|---|---|---|---|---|
| `cactus.html` | 2,2 / 3,0 | 4,1 / 4,2 | 127 | 0 |
| `cactus.html&dpr=2` | — | 7,0 | 127 | 0 |
| `macetas.html?ver=terminaciones` | 1,9 / 3,2 | 2,1 / 2,3 | 105 | 0 |
| `suculentas.html` | 1,7 / 2,7 | 2,3 / 2,5 | 74 | 0 |
| `suculentas.html?colgar=1` | 2,1 / 2,8 | 2,2 / 2,4 | 47 | 0 |
| Demo, scroll 1.200 px (tres corridas) | 3,7–3,8 / 4,9–7,4 | 2,1–2,5 | 20–32 | 0 |
| Vivero | 1,5 / 3,0 | 1,6 / 1,7 | 108 | 0 |
| Landing, scroll 2.500 px | 1,4 / 2,1 | 1,5 / 1,7 | 58 | 0 |

El p90 de la demo varía con la carga de la máquina, como vio la revisión de la base; no depende de
esta pista. **`cactus.html` a DPR 2 pesa 7 ms de GPU** (medido con `&dpr=2`): el informe lo
estimaba en ~8 sin medirlo. Cabe en el cuadro, pero es la página más cara en GPU.

## Lo que no arreglé

- **Dos cosas de los cactus se dibujan sobre un sólido, igual que en 2D.** Las espinas de la base
  del quisco del suelo caen 1–3 px sobre la repisa (11 px de pantalla; en 2D, 15), y una flor de
  la Schlumbergera colgada toca el riel del que cuelga (32 px; en 2D, 46). No es una regresión: viene
  del dibujo 2D y el 3D lo copió. La salida es ceñir las espinas y las flores a los sólidos como
  hice con las hojas carnosas.
- **El 2D de las suculentas quedó más espinudo** que en `2d-final`: la echeveria en 2D es una
  estrella de hojas finas. El informe lo explica: el ancho de las sondas ya no se agranda. No se
  rompe, pero se ve peor. La salida está en `render/canvas.ts` (un ancho mínimo de dibujo para la
  hoja carnosa), que no es de esta pista, y cuidando que no tape contenido.
- **La tierra dentro del vidrio se ve de canto**: una franja, sin la elipse de arriba que tiene el
  2D. Pasa porque la esfera no se deforma. Es menor.
- **La sombra bajo las repisas cae sobre los nombres** en `cactus.html`, `macetas.html` y
  `suculentas.html`. Es de b3 («la sombra de una planta no caiga en la pared por debajo del sólido
  en que está apoyada»).
- **ARQUITECTURA-3D.md §3, §5 y §8** siguen diciendo que los cactus van al 2D. Le toca a la
  integración, como dice el informe. Ahora hay que agregar `Frame3D.solids` y que un dibujo que
  agranda la hoja más allá de sus sondas tiene que ceñirse (`fitFleshy` es el ejemplo).
- No verifiqué el hallazgo del informe sobre `physics/bend.ts` (el doblado 3D cede ~0,6 del plano).
  Es de la base o de la fusión.

## Archivos

- Código: `src/render3d/succulent3d.ts` (`fleshySection`, `fitFleshy`, el factor en el sombreador),
  `src/render3d/potmesh.ts` (`globeLip`, opacidad del vidrio); ajenos con edición mínima:
  `src/render3d/registry.ts` (`Frame3D.solids`, opcional) y `src/render3d/renderer3d.ts` (una
  línea: el cuadro pasa los sólidos).
- Pruebas: `test/suculentas3d.test.ts`.
- `capturas/` (80 kB) y `medir/` (`delante.sh`, `carnosas.js`).
