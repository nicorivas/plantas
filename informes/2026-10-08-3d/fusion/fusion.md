# Fusión de la tanda B

Las cuatro pistas de la tanda B están en `main`, fusionadas el 11-oct-2026 entre las 00:25 y las
00:55. Las cuatro entraron y ninguna se revirtió. `npm test` da 494 pruebas en verde y 1 omitida
(la sonda de b1, que corre solo con `SONDA=1`). `npm run check` está en verde y `vite build`
compila la librería con three adentro (1.166 kB, 305 kB comprimido).

Medí en el M2 con la GPU real (`ANGLE Metal Renderer: Apple M2`), a 1440 × 900 y DPR 1, con la
máquina a carga 3–5. La penetración da 0 en todas las páginas pedidas, en los dos temas, quieta y
con scroll. Para que la demo con scroll diera 0 tuve que arreglar las hojas que caen entre las
letras del título (abajo). Leí 4 imágenes, todas hojas de contacto.

## Antes de fusionar

- Leí el informe y la revisión de cada rama. Las cuatro revisiones dicen «aceptable» o «cumple»
  y cada una arregló defectos propios antes de cerrar.
- Ningún worktree tenía cambios sin commitear, así que no hubo nada que commitear ni que
  descartar.
- En `main` hay archivos sin seguimiento que no son míos: `antes/`, `oak-antes.png` y
  `oak-despues.png`. No los toqué.

## Orden, conflictos y cómo los resolví

Las fusioné en el orden del encargo, con `git merge --no-ff`. Después de cada una corrí las
pruebas y el check.

| Rama | Commit | Conflictos | Pruebas |
|---|---|---|---|
| `b1-arboles` | `f444c8c` | Ninguno | 374 ✓ |
| `b3-guias` | `8b3d687` | `render3d/plant3d.ts` y `species/conifer.ts` | 406 ✓ |
| `b2-hojas` | `1ba1aaf` | Ninguno | 476 ✓ |
| `b4-volumenes` | `fa3c99f` | `src/index.ts` | 493 ✓ |

- **`plant3d.ts`**: era solo la lista de imports. Junté las dos: `clusterMesh` de b1, y
  `buildBlades` y `TubeData` de b3.
- **`conifer.ts`**: b1 reescribió la conífera y le agregó los ayudantes `perp` y `sideOf`. b3
  sacó el helecho a `fern.ts` y lo reexporta desde `conifer.ts`. Comprobé que b1 no había tocado
  el helecho (es idéntico al de la base), así que quedan la conífera de b1, sus ayudantes y la
  reexportación de b3. Saqué además los imports que quedaron sin uso (`segmentHitsAny`,
  `resolveLeaf`, `edgePoint`, `elastica`…), que ya sobraban en la rama de b3.
- **`index.ts`**: `resolvePot` (b4) junto a `ClusterOptions` y `willow` (b1).
- **Sin conflicto de texto, pero con roce**:
  - `garden.ts`: b1 mide las sondas de los racimos y b3 la lámina de las hojas que caen.
  - `leaves3d.ts` y `materials.ts`: b3 hizo la flor en taza y b2 el grosor de la hoja. Los
    racimos de b1 usan las uniformes de las hojas de su planta con una sola capa. Como los árboles
    no tienen grosor por omisión, `uThick` queda en 0 y no hay canto en sus racimos, que es lo que
    quiso el arreglo de la revisión de b2.
  - `renderer3d.ts`: b3 agregó la sombra y la máscara; b4 le pasa los sólidos a las partes.

  Las pruebas y lo que vi en el navegador no muestran choques.

## Lo que arreglé en la fusión

**Las hojas que caen se metían en las letras del título de la demo**, hasta 1,4 px con scroll y
0,16 quieta. Lo medía `penetration().falling`.

No venía de la fusión: en la vitrina de b3 (`b3-guias` sola, puerto 5383) la misma medida dio
0,82 px. Con `medir/caen.js`, que mide hoja por hoja, encontré tres causas, todas en
`physics/leaves.ts` (`FallingLeaves`):

1. *La poda de `clearBlade` era corta.* Saltaba las hojas a más de un largo de cualquier sólido.
   Pero las sondas del genoma llegan a 1,09–1,13 largos desde el centro, porque la punta pasa de 1
   con el pecíolo. Una hoja que bajaba junto a una letra metía la punta en ella sin que nadie la
   sacara. Ahora el radio es 1,5 largos + 1 px.
2. *La hoja que se suelta por el canto de una letra no pasaba por `clearBlade`.* El
   `release` + `continue` del tramo de las apoyadas la dejaba echada y con la lámina metida en la
   letra durante ese cuadro, y la hoja oscilaba entre apoyada y libre. Ahora pasa por
   `clearBlade` al soltarse.
3. *La lámina no cabía en el hueco entre dos letras* (6 px en el título). Sacar una sonda de una
   letra metía otra en la de al lado. Ahora `clearBlade` hace hasta tres pasadas. Si con eso no
   sale, la hoja se apoya arriba de la última letra que la empujó, como si hubiera caído sobre
   ella. En el hueco de una tarjeta que flota no se apoya, porque subirla a su cara de arriba
   sería un salto.

La prueba nueva está en `test/revision-b3.test.ts`: 150 hojas con viento sobre una fila de letras
separadas por 6 px, cuyas sondas llegan a 1,3 largos. Falla sin el arreglo (5,3 px) y pasa con él
(menos de 0,6). En el navegador, la demo con scroll dio 0 en cuatro corridas seguidas con
`caen.js` y 0 en las medidas de abajo.

## Medidas en `main`

Mediana / p90 de 4 s, cuadro a cuadro (`medir/medir.sh`, que usa
`revision-base/medir/muestra-scroll.js`). La penetración es el máximo, medido cada 4 cuadros, de
ramas, hojas y las que caen.

| Página | Tema | CPU (ms) | GPU (ms) | Llamadas | Penetración |
|---|---|---|---|---|---|
| Demo | mocha | 2,7 / 3,2 | 3,4 / 5,9 | 16 | 0 |
| Demo | latte | 3,0 / 5,3 | 3,4 / 5,4 | 16 | 0 |
| Demo, scroll 1.200 px | mocha | 4,5 / 8,5 | 4,1 / 7,2 | 42 | 0 |
| Demo, scroll 1.200 px | latte | 4,5 / 8,4 | 4,1 / 7,0 | 38 | 0 |
| Vivero | mocha | 1,5 / 3,2 | 1,6 / 1,7 | 108 | 0 |
| Vivero | latte | 1,4 / 3,4 | 1,6 / 1,8 | 108 | 0 |
| `flota.html` | mocha | 3,8 / 4,2 | 5,4 / 5,5 | 35 | 0 |
| `flota.html` | latte | 3,5 / 4,0 | 5,4 / 5,5 | 35 | 0 |
| `flota.html?caen=0.3&viento=0.8` | mocha | 3,6 / 6,3 | 4,6 / 5,2 | 35 | 0 |
| `guias.html?caen=0.2&viento=0.6` | latte | 3,3 / 5,7 | 2,1 / 2,5 | 37 | 0 |
| `comparar.html` (el jardín 3D) | mocha / latte | 1,7 / 1,9 | 8,8 / 9,0 | 26 | 0 |
| `cactus.html` | mocha / latte | 2,3–2,4 / 2,9–3,1 | 4,1 / 4,4 | 127 | 0 |
| `suculentas.html` | mocha / latte | 1,5–1,6 / 2,7–2,8 | 2,4 / 2,7 | 74 | 0 |
| `macetas.html` | mocha / latte | 1,8–2,2 / 2,6–3,5 | 2,3–2,4 / 2,7 | 117 | 0 |
| Gigante, scroll 2.500 px | mocha | 3,6 / 6,8 | 2,9 / 5,9 | 8 | 0 |
| Landing, scroll 2.500 px | mocha | 1,4 / 2,5 | 1,8 / 2,8 | 60 | **3,1** (abajo) |

- Después del arreglo medí las cuatro filas de la demo, `flota.html` y `guias.html` con hojas
  cayendo, el gigante y la landing. El resto lo medí antes del arreglo. El arreglo solo cambia las
  hojas que caen cerca de un sólido, y en esas páginas ya daba 0.
- **El p90 de la demo con scroll es 8,4–8,5 ms**, en el borde del presupuesto, como ya lo vieron
  la base (7,5–8,9) y las revisiones de b1 y b3. La mediana es 4,5.
- **La GPU de `comparar.html` (8,8 ms)** es la página con el 2D y el 3D a la vez. b1 midió 10 ms
  con los dos lienzos y lo atribuye al 2D a pantalla completa.

## Lo que vi

Las hojas de contacto están en `capturas/`: `main-mocha.jpg`, `main-latte.jpg` (demo, vivero,
`flota.html`, `comparar.html`, cactus, suculentas y macetas) y `main-otras.jpg` (`flota.html` y
`guias.html` con hojas cayendo, la landing y el gigante).

- **Todo se dibuja en 3D**, en los dos temas y sin errores de consola. `fallback` da 0: los
  cactus ya no van al 2D.
- **Demo**: el arce es una copa llena, con lado de sol y sombra en la pared. Las hojas se apoyan
  en las letras y la franja del pasto no tiene sombra debajo.
- **`flota.html`**: el árbol ahora es el de b1, con racimos. Crece por el hueco de la tarjeta de
  90 px y reaparece. La hiedra trepa por el hueco de la de 36 px, las guías del pothos cuelgan
  por detrás de la de 64 px y la penetración da 0. El árbol tapa más de la tarjeta que en la
  base; es lo que se espera del hueco.
- **`comparar.html`**: roble, arce, abedul y piñonero, con el 3D más lleno que el 2D en los dos
  temas.
- **El helecho de Boston ya tiene fondo.** La revisión de b2 lo vio plano, porque venía del
  `fern()` viejo de `conifer.ts`. Con el `fern.ts` de b3 lo heredó: en node tiene z de 15 a 65 y
  sus 634 hojas tienen orientación.
- **Cactus, suculentas y macetas**: cuerpos con luz y la boca de los maceteros a la vista.
  - En latte, bajo la jardinera (`trough`) de `macetas.html`, se ve una sombra que cae en la pared
    por debajo de la repisa. La revisión de b4 lo atribuyó a b3. Con b3 fusionado sigue ahí en
    esa jardinera, aunque en el resto de las repisas ya no se nota.

## Lo que queda (para la integración)

- **La landing con scroll: 3,1 px** (5,4 en una corrida con `medir/quien.js`). Es la hoja del
  pothos que cuelga de la barra, en una de cada tres o cuatro corridas y durante un cuadro. La
  revisión de b3 ya la había medido (2,3–5,9) y mostró que viene de la base: el nodo queda a 1 px
  de una letra y ningún giro saca la hoja. La landing es de la integración.
- **`ARQUITECTURA-3D.md` no está al día con b1, b2 ni b4.** Faltan:
  - de b1: los racimos (`skeleton.clusters`, `species/twigs.ts`, la malla de racimos);
  - de b2: `thickness`, `cup`, las capas, `faceViewer`, `limitTip` y `bladeCrossings`;
  - de b4: que los cactus ya no van al 2D, las terminaciones de los maceteros, `Frame3D.solids` y
    `fitFleshy` como ejemplo de dibujo que se ciñe.

  Las pistas lo dejaron a la integración. Tampoco puse en el documento el arreglo de arriba, que
  está en el comentario de `clearBlade`.
- **Hojas que nacen en 1 y no se abren nunca** (revisión de b3). b3 lo arregló en la hiedra, el
  pothos y el helecho. La conífera tiene 16 hojas así y los árboles cientos a medio abrir. Lo
  general sería que los dos dibujos abran toda hoja al llegar a 1 (`leaves3d.ts` y
  `render/canvas.ts`).
- **El doblado 3D cede ~0,6 de lo que cede el plano** (`physics/bend.ts`, lo encontró b4 y lo
  compensó en la Schlumbergera). No lo verifiqué. Puede afectar a toda especie que pasó del
  camino plano al 3D en esta tanda.
- Los pendientes de cada pista siguen valiendo:
  - el sauce ralo en latte, las plumas del arce y la corteza del olivo en franjas (b1);
  - los bordes quemados de la Monstera y la luz dentro de cada hoja (b2, tanda C);
  - las flores que casi no ganan en 3D (b3);
  - el 2D de las suculentas más espinudo y la GPU de `cactus.html` a DPR 2, que es 7 ms (b4).
- **El vite de Nico en el 5281 no estaba corriendo** cuando empecé ni cuando terminé. No lo
  levanté, porque el encargo dice que no se toca. Para ver `main`: `npm run dev` en el repo.

## Cómo se ve

Con `npm run dev` en `~/Life/nico/proyectos/plantas` (puerto 5281):
`http://localhost:5281/` (demo), `/#vivero`, `/flota.html`, `/comparar.html`, `/guias.html`,
`/cactus.html`, `/suculentas.html`, `/macetas.html`, `/gigante.html`, `/tienda.html` y
`/lab.html?especie=…`. Agrega `?renderer=2d` para el respaldo y `?tema=latte` donde aplique.

## Archivos

- Código: `src/physics/leaves.ts` (`clearBlade` y la suelta por el canto de una letra), y los
  conflictos en `src/species/conifer.ts`, `src/render3d/plant3d.ts` y `src/index.ts`.
- Pruebas: `test/revision-b3.test.ts` (una nueva).
- `informes/2026-10-08-3d/README.md`: las carpetas de b1, b2, b4 y la fusión.
- `capturas/` (660 kB) y `medir/` (`medir.sh`, `quien.js`, `caen.js`).
