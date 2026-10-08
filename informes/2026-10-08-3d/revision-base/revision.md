# Revisión de la base 3D (tanda A, punto 4)

Revisé la base con ojos nuevos, buscando que no cumpliera. **La base no cumplía en lo principal:
el roble en 3D no se veía claramente más real que en 2D.** La copa era confeti y la luz, plana.
Era sobre todo un problema de cantidad de hoja; el renderizador estaba bien. Lo arreglé para el
roble, que es el árbol de `comparar.html`, y separé el sol que sombrea del que da la sombra. Para
el resto de los árboles queda escrito. Además encontré y arreglé cuatro defectos: la sombra caía
sobre el texto, las plantas se rearmaban al volver con el scroll, había un cuadro de desfase con el
scroll a 120 Hz y la sombra de lo que estaba recién afuera de la ventana desaparecía de golpe.
`ARQUITECTURA-3D.md` no alcanzaba para portar una especie sin adivinar: le agregué la lista de
pasos. `npm test` (364, dos nuevas) y `npm run check` en verde; `npm run build` compila (1.052 kB,
269 kB comprimido).

Medí en el M2 con la GPU real (`ANGLE Metal Renderer: Apple M2`), 1440 × 900 a DPR 1 salvo donde
dice, con la máquina a carga 5–8 por otros agentes. Leí 15 imágenes, en hojas de contacto.

## Punto por punto

| Lo que había que demostrar | Qué encontré | Ahora |
|---|---|---|
| El árbol en 3D, claramente más real que en 2D | **No cumplía.** En `comparar.html` el roble de 3D cubría el 30 % de la elipse de su copa, contra el 35 % del 2D. Las hojas (`leafSize` 10, de 6 a 10 px) iban ensartadas en ramitas largas y el tronco y las ramas se veían a través de toda la copa, en los dos renderizadores. La luz casi no modelaba: con el sol casi de frente (z = 0,84), el cuadrante de arriba a la izquierda de la copa medía 144 de luminancia y el de abajo a la derecha 115. La sombra en la pared y el tronco redondo eran lo único que lo separaba del 2D | El roble cubre el 48 % (mocha) y el 44 % (latte), y la copa es una masa con luz: 150 contra 111 en mocha, 168 contra 138 en latte. Se lee el lado del sol, el interior más oscuro, cada hoja en otro ángulo, y la sombra. El 2D del mismo roble queda plano y parejo. `capturas/roble-2d-3d-antes-despues.jpg` |
| El follaje como masa con luz | Lo mismo: sin masa, la luz no tiene qué modelar. Además el sol era uno solo y casi de frente, para que la sombra cayera cerca | Dos soles (abajo, arreglo 5) |
| Nada delante del contenido | `penetration()` dio 0 en todas las páginas. La medí cada 4 cuadros, quieta y con scroll de ida y vuelta (`medir/muestra-scroll.js`), y no solo al final, como medía `render/medir/muestra.js`. Pero **la sombra de las plantas caía sobre los sólidos**: sobre el título de la demo, sobre el suelo y sobre cualquier tarjeta pegada a la pared. Eso ensucia el texto y dice que la planta está delante del contenido | Arreglado (arreglo 2). `capturas/sombra-sobre-el-titulo-antes-despues.jpg` |
| El paso por detrás de una tarjeta | **Funciona.** En `flota.html`, 46 nodos del árbol de la izquierda están detrás de la tarjeta (z < 90) y 0 dentro. Una rama entra por la esquina de abajo a la izquierda y sale por arriba, y lo de detrás no se ve. No hay hojas detrás: la tarjeta le hace sombra al árbol y la colonización no pone hojas ahí, lo que es razonable. No vi cortes raros. Es poco (una rama), pero demuestra el mecanismo | Sin cambios. `capturas/flota-paso-por-detras.jpg` (a la derecha, el esqueleto con lo de detrás en rojo) |
| `penetration()` en 0, quieta y con scroll | 0 en la demo, el vivero, la landing con scroll, el gigante con scroll, `flota.html`, `comparar.html`, los maceteros, los cactus, las suculentas, el lab y el mínimo | Igual |
| El presupuesto (~8 ms de CPU) | Dentro, salvo la demo con scroll, que queda en el borde (ver «Medidas») | Igual, en el borde |
| Páginas de antes, con 3D y con `renderer=2d` | Todas cargan sin errores de consola y se ven completas en los dos renderizadores: demo, vivero, landing, gigante, flota, comparar, maceteros, cactus (con respaldo 2D), suculentas, lab, mínimo y herbario | Igual |
| Lo que Nico ya corrigió | No vi que volviera nada: la calathea sigue casi derecha, las matas en maceta reparten sus brotes y las ramas no bordean paredes en ángulo recto (en `flota.html` rodean la tarjeta pegada). **No probé el puntero a mano**; la física del puntero no cambió | — |
| `ARQUITECTURA-3D.md` alcanza para portar | **No alcanzaba.** Decía qué emite una especie, pero no cómo chocar al crecer en 3D (las funciones de 2D tratan una tarjeta que flota como si llegara a la pared), ni que la física elige sola el camino de 2D o de 3D (y cuánto cuesta), de dónde sale `ctx.z`, con qué funciones se orienta una hoja, que un tubo grueso puede entrar en un sólido sin que nadie lo vea, ni cuánta hoja hace falta para que el 3D luzca | Agregué «Portar una especie, paso a paso» (§3), los dos soles y `withSun` (§1 y §6), la máscara de la sombra (§6), `keep` (§2) y lo que falta (§8) |

## Lo que arreglé

1. **Las plantas fuera de la ventana se desarmaban y se rearmaban** (`renderer3d.ts`,
   `garden.ts`). El renderizador desarmaba toda parte sin usar en 180 cuadros. Una planta que salía
   de la ventana por más de 3 s se desarmaba, y al volver con el scroll se armaba de nuevo (atlas,
   corteza, mallas): el primer cuadro de vuelta tardaba 14–16 ms en la demo, y eso es un cuadro
   perdido. Ahora el jardín le pasa en `Frame.keep` los esqueletos y maceteros de todas las plantas
   vivas, y solo se desarma lo que ya no es de nadie (una planta que volvió a crecer). Medido: al
   volver después de 4,5 s fuera, 0,5–5,8 ms.
2. **La sombra caía sobre el contenido** (`renderer3d.ts`, `maskQuads`). Cada sólido pegado a la
   pared (cada letra de `data-letters` incluida; no los maceteros) pone un rectángulo medio px
   delante de la pared que solo escribe profundidad. Es una sola malla para todos, y ahí la pared no
   dibuja sombra. Ninguna planta puede estar en ese lugar, porque sería penetración, así que no tapa
   nada que se deba ver. Lo que no es sólido (un párrafo sin `data-solid`) sí recibe sombra: eso lo
   decide quien hace la página.
3. **La sombra de una planta recién salida de la ventana desaparecía** (`garden.ts`). El 3D
   dibujaba solo lo que estaba a menos de 40 px de la ventana, pero una copa a 300 px de la pared
   corre su sombra ~160 px. Ahora el margen es de 200 px.
4. **Desfase con el scroll en pantallas de 120 Hz** (`dom.ts` `syncScroll`, `garden.ts`). La
   física avanza en pasos de 1/60 s y la cámara tomaba el scroll del último paso. A 120 Hz, la mitad
   de los cuadros se dibujaba con el scroll del cuadro anterior, y la planta se desfasaba de la
   página al hacer scroll. El encargo pide «sin retraso visible». Ahora, en un cuadro sin paso de
   física se relee el scroll. Lo probé forzando un cuadro sin paso: la cámara queda en el scroll de
   ese cuadro. Venía del 2D y vale para los dos renderizadores. No lo pude ver a 120 Hz: el
   navegador de prueba va a 60.
5. **Dos soles: uno que sombrea y uno que da la sombra** (`light.ts` `toSun`/`toShadow`,
   `materials.ts` `SUN_DIR` y `withSun`, `builtin.ts`). Con un solo sol, o la copa sale plana (de
   frente) o la sombra se va lejos (de costado); `referencias/render-3d.md` §1 lo advertía. El
   `DirectionalLight` de three sigue en la dirección de la sombra (−0,30; −0,45; 0,84) y trae su
   color ya multiplicado por el mapa de sombras. Las ramas, las hojas, las hojas que caen y los
   maceteros calculan n·L con (−0,50; −0,62; 0,60). En una esfera, el lado de arriba a la izquierda
   pasa a recibir 3,3 veces lo del lado de abajo a la derecha en mocha y 2,3 en latte. Subí el sol
   (3,3 → 3,7 en mocha, 2,9 → 3,2 en latte) para que una hoja de frente no se oscureciera. No cuesta
   nada: es una uniforme. **Un dibujo nuevo que use `MeshLambertMaterial` tiene que pasarlo por
   `withSun()`.** Si no, lo sombrea el otro sol y queda más plano que la planta.
6. **El roble, con masa** (`trees.ts`: `leafSize` 10 → 18). Probé 14, 16, 18 y 20: la copa cubre el
   37, 42, 48 y 53 %. Con 18 se lee como una copa y las hojas siguen viéndose como hojas de roble.
   Como el tamaño pasa de 12, el nodo lleva 1–2 hojas en vez de 2–3: 1.994 hojas contra 2.638, y la
   CPU no sube. El 2D del mismo roble también se llena; la comparación sigue siendo justa, y en ella
   el 3D es claramente más real.
7. **`ARQUITECTURA-3D.md` y `README.md`**: lo de arriba.

Pruebas nuevas en `test/render3d.test.ts`: el sol que sombrea viene más de costado que el de la
sombra, la sombra de una copa a 300 px cae a menos de 200 px y la esfera tiene más contraste que con
el sol de frente; `maskQuads` da un cuadro por sólido pegado a la pared, ninguno por una tarjeta que
flota ni por un macetero, a medio px y sin escribir de más.

## Medidas

CPU = `frameMs` (física + armar + enviar), mediana y p90 de 4 s cuadro a cuadro. GPU = consulta de
tiempo. Scroll = ida y vuelta hasta N px mientras se mide. La penetración, cada 4 cuadros. Todo con
los arreglos.

| Página | 3D: CPU | 3D: GPU | 2D: CPU | Penetración |
|---|---|---|---|---|
| Demo | 2,9 / 4,9 | 2,3 / 2,8 | 6,4 / 8,7 | 0 |
| Demo, scroll 1.200 px | 4,0–4,3 / 7,5–8,9 (tres corridas) | 2,1–2,5 / 2,6–3,0 | — | 0 |
| Vivero | 1,5 / 3,0 | 1,6 / 1,7 | — | 0 |
| Landing, scroll 2.500 px | 1,2 / 2,0 | 1,5 / 1,9 | 1,7 / 3,2 | 0 |
| Gigante, scroll 2.500 px | 3,1 / 5,8 | 1,7 / 2,6 | 4,5 / 8,8 | 0 |
| `flota.html` | 2,0 / 2,5 | 2,2 / 3,3 | 5,5 / 7,1 | 0 |
| `comparar.html` (el roble) | 1,0 / 1,8 | 4,1 / 4,2 | — | 0 |

- **La demo con scroll está en el borde.** Lo que cuesta es la física: 3,2 ms por paso con scroll
  (`tick`; el dibujo 3D, 0,7). El p90 lo hacen los cuadros que dan dos pasos para alcanzar a uno que
  se atrasó, y eso depende de la carga de la máquina: en tres corridas, el p90 fue 7,5, 8,3 y 8,9.
  No es una regresión de la base.
- **A DPR 2** (la pantalla del laptop; aquí, 1280 × 720 y 1440 × 900 a 2×), la CPU no cambia y la
  GPU se duplica: demo 4,5 / 8,4, vivero 3,9 / 8,5, landing 3,8 / 5,7, gigante 4,2 / 6,1, flota
  5,4 / 5,8 y `comparar.html` 8,5. En `comparar.html` desarmé la GPU a DPR 2: 3,2 ms son fijos,
  con la escena vacía (limpiar y resolver un lienzo MSAA de 2880 × 1800); la pared con su sombra
  suma 1,0, las ramas 2,0 y las hojas 2,1. No hay presupuesto de GPU en el encargo, y todo cabe en
  un cuadro de 16,7 ms, pero en un laptop con otras cosas abiertas pesa.
- **El 2D pasa del presupuesto** en la demo (p90 8,7) y en el gigante con scroll (8,8). Ya lo dijo
  el modelo y es el respaldo; no lo toqué.
- **Tubos dentro de sólidos** (`medir/tubos-en-solidos.js`): la colisión de un nodo usa
  `min(radio, 3) + 0,5`, y `penetration()` mide solo el eje de la rama. En el gigante, el tronco de
  r = 49 px entra 6 px en un sólido. En la demo, la landing y `flota.html`, 0. Viene del 2D.

## Lo que queda

- **La masa del follaje en las otras especies.** Solo recalibré el roble. El abedul (8), el quillay
  (8), el peumo (9), el haya (9) y `tree()` sin preset (`H/34`, el de `flota.html`) siguen ralos, y
  en 3D eso le quita casi todo lo que el renderizador aporta. Es lo primero de la pista de árboles
  (abajo).
- **La sombra bajo un sólido.** Una hoja apoyada sobre el suelo de la demo, o una copa sobre él, da
  sombra en la pared por debajo del suelo. Con prismas que van hasta quien mira, la sombra «física»
  sería la del sólido entero, y los sólidos no dan sombra: cualquier regla es una convención. Elegí
  no inventar una. Si molesta, la salida barata es que cada sólido no-letra tape también una franja
  bajo él, del alto de la sombra de lo más adelante.
- **La tarjeta que flota recibe sombra sobre su texto**, en su cara de adelante. Es lo que pide el
  encargo («su cara de delante, para recibir sombras») y se ve discreta (0,15 en latte), pero es
  sombra sobre texto. Si molesta, la cara de adelante podría recibir solo fuera del texto o con la
  mitad de opacidad.
- **El costo de GPU a DPR 2**: ceñir la pared a donde pueden caer sombras (la caja de las plantas
  corrida por la sombra) ahorra hasta ~1 ms. Acotar el DPR del lienzo 3D a 1,5 ahorra casi la mitad
  del costo fijo, al precio de nitidez.
- **Lo que no probé**: el puntero a mano, perder el contexto WebGL (no se recupera, ya documentado),
  cambiar el tamaño de la ventana con el jardín corriendo y el tema en vivo más allá de leer el código
  (al cambiar de tema el jardín vuelve a crecer, y eso arma todo de nuevo).
- La pestaña del navegador se cayó una vez («Target crashed») después de muchas recargas seguidas
  con la GPU. Reabrí la sesión y no volvió a pasar. Puede ser del navegador de prueba o de la carga;
  no tengo evidencia de que sea de la librería.

## Lo que tiene que saber la tanda B

1. **El 3D solo luce con masa.** Antes de afinar la forma de una especie, que su follaje sea una
   masa. La medida: `medir/copa.py captura.png cx cy rx ry` da qué fracción de la elipse de la copa
   está cubierta (el roble llegó a 44–48 %), y `medir/cuadrantes.py` da la luz por cuadrante (arriba
   a la izquierda contra abajo a la derecha: ~1,35 en mocha). Hay dos palancas: hojas más grandes
   (gratis en CPU, porque pasando 12 de `leafSize` el nodo lleva menos hojas) o más hojas por nodo
   (0,29 µs de física por hoja y paso). La realista, con hojas a escala de roble (2–3 px), son
   racimos de hojas por instancia. Eso pide sondas de colisión por racimo y es más grande.
2. **Un `MeshLambertMaterial` nuevo (un cuerpo de cactus, un macetero con terminación) va por
   `withSun()`.** Si el vértice se mueve en el sombreador, además lleva `customDepthMaterial`.
3. **Para pasar por detrás de una tarjeta hay que chocar en 3D al crecer** (`segmentHitsAny3`,
   `exit3`…). Las funciones de 2D cierran el hueco. Y una planta con cualquier z propio paga el
   doblado de dos grados en todos sus nodos.
4. **Un tallo grueso cerca del contenido** puede entrar hasta `radio − 3,5` px en un sólido sin que
   `penetration()` lo vea. El gigante lo hace.
5. **Mirar en los dos temas y medir con scroll**: `medir/muestra-scroll.js` (con
   `window.__scroll = N` antes) mide la penetración cuadro a cuadro, no solo al final.
6. **No volver a dar un solo sol de frente** a nada: la sombra va por `toShadow` y el sombreado por
   `toSun`.

## Archivos

- Código: `src/render3d/renderer3d.ts`, `light.ts`, `materials.ts`, `builtin.ts`; `src/garden.ts`,
  `src/dom.ts`; `src/species/trees.ts` (el roble).
- Pruebas: `test/render3d.test.ts`.
- Documentos: `ARQUITECTURA-3D.md` (§1, §2, §3 «Portar una especie, paso a paso», §6, §8),
  `README.md` (luz y sombras), `informes/2026-10-08-3d/README.md`.
- `capturas/` (500 kB): `roble-2d-3d-antes-despues.jpg` (2D, 3D antes y 3D después, en los dos
  temas), `sombra-sobre-el-titulo-antes-despues.jpg`, `flota-paso-por-detras.jpg` y
  `paginas-despues.jpg` (demo, flota y landing).
- `medir/`: `muestra-scroll.js`, `copa.py`, `cuadrantes.py`, `tubos-en-solidos.js`.
