# El modelo 3D (tanda A, punto 2)

El esqueleto, el mundo, la colisión, el doblado, el árbol y el arbusto, las hojas colgadas y las
que caen pasaron a 3D. Las demás especies crecen en el plano de su base. El dibujo 2D dibuja la
proyección. `npm test` (338 pruebas: las 315 de antes, adaptadas donde medían en 2D, y 23
nuevas en `test/tres-d.test.ts`) y `npm run check` en verde; `npm run build` compila (366 kB,
110 kB comprimido; antes 338 y 101).

## Qué hice

| Pieza | Archivo | Qué |
|---|---|---|
| Geometría | `core/geom.ts`, `core/quat.ts` (nuevo) | `Box.back`: un sólido es un prisma desde su cara de atrás hasta quien mira. `penetration3`, `insideAny3`, `segmentHitsAny3`, `exit3`, `pushOut3`; la salida más corta puede ser hacia atrás, al hueco de una tarjeta que flota, sin pasar de la pared. Con `back` 0 todo da lo mismo que en 2D. Cuaterniones y vectores |
| El mundo | `dom.ts` | `data-depth` (el hueco detrás, en px) y `data-thickness` (o `cardThickness` del jardín, 4 px). `Tracked.back` y `front`, `Solid.back` |
| Esqueleto | `skeleton.ts` | `z` por nodo; por hoja, `tip` y `normal` de reposo (`leafPose`); `crown` (elipsoide de la copa) y `crownShell()`. `new SkeletonBuilder(z0)`: lo que no dice su z nace en ese plano |
| Doblado | `physics/bend.ts` | Dos grados por segmento, `theta` (alrededor de `u`) y `theta2` (de `v`); pose por nodo `q` (cuaternión desde el reposo); la colisión re-deduce el giro mínimo; la pared. Una planta en un plano usa el camino de 2D (un grado, ángulos que se suman) |
| Viento | `physics/wind.ts` | `out[2]`: algo de z |
| Hojas | `physics/leaves.ts` | Colgadas: orientación 3D (reposo × giro del nodo × torsión × aleteo), sondas en 3D (`probes()`), proyección 2D solo cuando el dibujo la pide (`project2D()`). Caídas: posición y orientación 3D, aleteo o tumbo en un plano que precesa, apoyo en la cara de arriba, paso por detrás de una tarjeta |
| Planta y jardín | `plant.ts`, `garden.ts` | `Placement.z`, `Species.depth`, `baseZ()`, `PlantView.zRange`, `PotView.z`; `penetration()` en 3D; el dibujo ordena las plantas de atrás hacia adelante |
| Árbol y arbusto | `species/tree.ts`, `architecture.ts`, `colonize.ts`, `light.ts`, `phyllotaxis.ts` (nuevo), `trees.ts` | Ver «Cómo crece el árbol» |
| Lo demás | `rosette`, `foliage`, `succulent`, `cactus`, `conifer`, `meadow`, `vine` | `new SkeletonBuilder(ctx.z)`: en el plano de su base. La enredadera, a 4 px |
| Dibujo 2D | `render/canvas.ts` | La proyección, en dos capas de z por planta con volumen; lo que pasa detrás de una tarjeta que flota se recorta (`clip` evenodd); hojas escorzadas (`fore`) |
| Páginas | `demo/flota.html` (nueva), `demo/lab.ts` | Una tarjeta que flota con un árbol que pasa por detrás, junto a una pegada a la pared, con la penetración en vivo. En el laboratorio, `&lado=1` dibuja cada planta de costado |

### Cómo crece el árbol

1. **Profundidad.** La copa mide en z `depth` (0,6) de su ancho, con tope de 180 px de medio
   fondo (`MAX_HALF_DEPTH`). Su centro, `cz`, se aparta de la pared lo que mide su fondo; el
   pie nace en `0,3·kz·R` (la receta de `arquitectura-3d.md` §4).
2. **Tronco.** El de siempre (busca la luz, anticipa, tope de giro), ahora a la profundidad
   que le toca a cada altura: se inclina hacia afuera, más abajo que arriba, como mucho ~12°.
   La luz y el espacio libre se miden a esa profundidad, así que una tarjeta que flota más
   adelante no lo empuja (en `flota.html`, el árbol de la izquierda sube derecho por detrás).
3. **Ramas madre.** Con su azimut real alrededor del tronco (137,5° entre niveles, verticilos
   repartidos parejo); el largo, el de la copa en ese azimut (más corta hacia la pared y hacia
   quien mira). Suben hacia la luz girando en 3D, y al topar se desvían en la página o
   alejándose de la pared, o se detienen.
4. **Copa.** Atractores en volumen (el sólido de revolución de `crownWidth` aplastado por
   `kz`), recortados por la pared, fuera de los prismas y de la sombra (la luz a su z). La
   colonización corre en 3D (rejilla en x, y y distancia en 3D), con un leve sesgo hacia quien
   mira y con inercia en las puntas que se alargan (sin ella, una rama madre que vino hacia
   quien mira y la ramita que seguía de costado hacían un codo que de frente se veía en ángulo
   recto). El suavizado y el peso (`sag`, con cuaterniones) también son 3D; lo que el peso
   metería en un sólido o detrás de la pared no se dobla.
5. **Hojas.** Alrededor de cada ramita por la filotaxis (137,5°, o 180° en el haya), con el
   pecíolo a 30–60° del eje; cada una se gira hacia la luz de la página (arriba y adelante,
   κ = 1: la dirección media del cuarto de esfera que deja la pared) con la inclinación de su
   especie (`leafAngles`, la beta de De Wit con los (μ, ν) de Chianucci 2018: haya 18°, roble
   27°, abedul 56°, el eucalipto colgando), más empinadas arriba. Un nodo de hojas chicas lleva
   2–3, uno de hojas grandes 1–2, y hay un tope de 11.000 por árbol.

## Decisiones, con su porqué

- **El modelo no da vuelta la y.** Las coordenadas de página de siempre más z hacia quien
  mira. Todo lo que ya calzaba con el DOM sigue calzando sin tocarlo (anclas, letras, puntero,
  scroll). El renderizador 3D hace y_three = −y_página al subir los datos (y refleja los
  cuaterniones, ver abajo).
- **`data-depth` como nombre.** El que proponía el encargo: corto, en la familia de
  `data-solid` y `data-letters`, y dice qué es (cuánto hueco). Constante `DEPTH_ATTR`. El
  grosor, `data-thickness`.
- **Un prisma con `back` 0 es lo de 2D.** Así toda la colisión vieja sigue valiendo (y sus
  pruebas pasan sin cambio): solo una tarjeta que flota agrega algo, una salida más.
- **Dos ejes para el doblado: `u` = lo que queda de z, `v` = t × u.** Para un tramo en el plano
  de la página, `u` es z y girar alrededor de él es el doblado de 2D: con viento en x, el
  primer grado hace exactamente lo de antes, y la normalización de `bend` vale para los dos.
  La pose de cada nodo es un cuaternión desde el reposo (q_i = q_padre · rot(θa·u + θb·v)):
  es lo que el renderizador sube a una textura. El tope de giro es sobre el giro entero.
- **Una planta en un plano se dobla en su plano.** Las especies levantadas no tienen
  profundidad propia; doblarlas en 3D costaba casi el doble (el pasto de 1.972 nodos, 0,49 ms
  contra 0,27) sin que se viera. Usan el camino de 2D, con la colisión de 2D (conservadora: una
  tarjeta que flota las frena como antes), y escriben igual su cuaternión (un giro en z).
- **Las sondas de las hojas, en 3D.** La hoja que se prueba es la que el renderizador 3D
  dibuja: su ancho real, no el ancho aparente con piso de 0,08 del dibujo 2D. Las pruebas que
  medían las hojas en 2D (cinco archivos) ahora miden con `LeafModel.probes()`, lo mismo que
  `penetration()`.
- **El aleteo sigue siendo un giro alrededor de z.** Es el que se ve de frente, el que saca a
  una hoja de un div y el que ya estaba afinado; la torsión sobre el nervio, como antes,
  cinemática. El torque toma la punta del paso anterior (un seno y un coseno menos por hoja).
- **La proyección 2D de las hojas, solo cuando se dibuja en 2D.** `angle`, `fore`, `ws` y
  `under` se calculan en `project2D()`, que llama el dibujo 2D: con el renderizador 3D no
  cuestan nada. Quien los lea desde afuera tiene que llamarla antes.
- **Las hojas que caen no integran las ecuaciones de Andersen.** Sus resultados (tabla 1:
  aleteo con `|vx|` ≈ 2,2·`vy` y subida en los extremos; tumbo a ~33° bajo la horizontal) son
  el objetivo de la velocidad, con el viento sumado. Es estable a cualquier paso, se puede
  afinar mirando, y `sway: 0` sigue diciendo «sin vaivén». Se ladean sobre el eje del plano:
  de frente y sin perspectiva, una hoja echada es un filo. Apoyadas, quedan algo inclinadas
  hacia quien mira por lo mismo (lo que el 2D hacía con un ancho de 0,28–0,53).
- **El fondo de la copa, con tope.** Proporcional a su ancho, pero en un gigante pasaba de
  700 px: la sombra sobre la página caería lejos (§4 de la referencia lo advierte) y los nodos
  se iban a 6.000.
- **Menos atractores y una distancia de consumo mayor que la que pide el mismo espaciado en
  3D.** El mismo espaciado en volumen pide decenas de veces más; con los de 2D y `kill` 1,4
  pasos, un árbol tenía 3 veces los nodos de 2D. En 3D una rama consume un tubo y no una
  franja: `kill` 3 pasos (`KILL_3D`), los atractores de 2D (`DEPTH_ATTRACTORS` 0). Quedan en
  ~1,6–2,1 veces los nodos de 2D. `tuneCrown()` los cambia para afinar.
- **El dibujo 2D en dos capas, no en tres.** Tres costaban ~0,45 ms más en la demo y no se
  notaba en el orden.

## Qué cambió en la API

Todo lo de antes sigue funcionando (`Garden`, `plant`, las especies con sus opciones, `pot`,
`penetration`, `stats`). Lo nuevo:

| Dónde | Qué |
|---|---|
| HTML | `data-depth="N"` (tarjeta que flota N px), `data-thickness="N"` |
| `GardenOptions` | `cardThickness` |
| `Placement` | `z`: profundidad de la base (desde la pared o desde la cara de atrás del ancla) |
| `tree()` | `depth` (kz), `leafAngles` ([μ, ν]), `phyllotaxis` (grados) |
| `bush()` | `depth`, `leafAngles` |
| `Species` | `depth?`: dónde prefiere nacer |
| `GrowContext` | `z` (obligatorio); `anchor.back` |
| `Skeleton` | `z`, `crown?`; `LeafSet.tip`, `LeafSet.normal` |
| `SkeletonBuilder` | `constructor(z0)`, `node(…, z)`, `move(i, x, y, z?)`, `z(i)`, `leaf()` devuelve el índice, `leafPose()` |
| `BendModel` | `z`, `pz`, `theta2`, `vel2`, `q`, `restT`, `axisU`, `axisV`, `planar`, `zMin`; `turn` es ahora un cálculo (el giro en z); `deviation(rx, ry, rz?)`; la fuerza deja z en `out[2]` |
| `LeafModel` | `tip`, `normal` (de este cuadro), `tip0`, `normal0`, `fore`, `rest()`, `probes()`, `project2D()` |
| `FallingLeaves` | `z`, `vz`, `tip`, `normal`, `fore`, `under`, `mode`, `psi`, `precess`, `chi`, `pitch`, `bank`; `spawn(…, z, vz, tip, normal)`; `FallParams.tumble`, `.depth` |
| `PlantView` / `PotView` | `zRange` / `z` |
| Exportado | `crownShell`, `LEAF_ANGLES`, `DIVERGENCE`, `DEFAULT_Z`, `DEPTH_ATTR`, `THICKNESS_ATTR`, y los tipos `Skeleton`, `LeafSet`, `Crown`, `PlantView`, `PotView`, `Tracked`, `Solid`, `Box`, `BendModel`, `LeafModel`, `FallingLeaves` |
| Geometría | `penetration3`, `insideAny3`, `segmentHitsAny3`, `exit3`, `pushOut3`, `PUSHED3` |

## Medidas

En el M2, Chrome de `agent-browser` a 1440 × 900, la máquina con carga 5–9 (otros agentes).
`tick` es la física de un paso y `draw` el dibujo 2D de un cuadro, medidos llamándolos 30 veces
seguidas; la columna de 2D es el tag `2d-final` servido en el mismo puerto, minutos antes, con
la misma carga.

| Página | 2D: tick / draw (nodos, hojas) | 3D: tick / draw (nodos, hojas) | 3D: cuadro, mediana / p90 | Penetración |
|---|---|---|---|---|
| Demo | 1,11 / 3,23 ms (8.545, 4.996) | 2,2–3,3 / 5,5–6,8 ms (10.312, 8.046) | 9,6 / 13,1 ms (latte; con carga 24, mocha dio 12,4 / 16,9) | 0 |
| Vivero | 0,50 / 0,55 (14.255, 10.339) | 0,55 / 0,53 (16.051, 15.041) | 1,5 / 2,0 | 0 |
| Landing | 0,40 / 1,43 (6.623, 2.082) | 0,76 / 1,71 (6.835, 2.853) | 2,6 / 3,0 | 0 |
| Gigante | 2,25 / 1,54 (1.195, 5.434) | 2,06 / 0,92 (1.624, 7.718) | 3,9 / 4,9; con scroll de ida y vuelta, 4,6 / 10,3 | 0, también con scroll |
| `flota.html` | — | 1,71 / 4,17 (1.991, 3.707) | 6,9 / 9,4 | 0 |
| Lab, 3 árboles | — | 1,21 / 2,85 (1.489, 2.959) | 5,3 / 9,0 | 0 |

- **La demo pasa del presupuesto en 2D.** La física subió de 1,1 a 2,2–3,3 ms y el dibujo de
  3,2 a 5,5–6,8. Lo explica casi entero el arce de la portada (500 × 600 px): 2.335 nodos y 3.096 hojas
  contra 1.083 y 1.396 en 2D; dibujar sus hojas lobuladas cuesta 3,8 ms (1,5 µs cada una, lo
  mismo que antes por hoja) y su física 1,4 ms. Los cuadros de 14 ms de mediana son, además,
  los pasos de física que el bucle repite para alcanzar cuando un cuadro se atrasa. Con el
  renderizador 3D el dibujo 2D sale de la cuenta; la física de la demo queda en ~3,3 ms.
- **Física por pieza** (demo): un nodo en 3D ~0,22 µs por paso (dos osciladores, el cuaternión
  con Taylor, la colisión); una hoja colgada ~0,29 µs (antes de compartir el viento por nodo y
  sacar la proyección 2D, 0,5). El pasto, en el camino plano, 0,27 ms por 1.972 nodos.
- **Nodos y hojas de los árboles** (`growIn` en la escena de pruebas, semilla 7; entre
  paréntesis, `2d-final`): arce de la demo 2.321 nodos / 3.222 hojas (1.083 / 1.396); abedul de
  la demo 1.144 / 2.147 (652 / 917); árbol de la landing 569 / 941 (391 / 623); roble 1.056 /
  2.061 (667 / 930); arbusto 224 / 450 (187 / 320). Un árbol cónico de 2.400 px: 3.909 nodos,
  8,95 veces el de 300 px (la prueba pide menos de 12).
- **Lo que prueba `tres-d.test.ts`**: los prismas y las salidas (también hacia atrás y la
  pared); los cuaterniones y los ejes; una planta en un plano se queda en él con viento en z;
  con viento en z una vara 3D gira entre 0,8 y 1,05 veces `bend` hacia quien mira con el
  largo exacto; con viento en x, lo de 2D y vuelta al reposo (desvío < 0,05 px); 1.200 pasos de
  fuerzas al azar en las tres direcciones sin valores raros, nada detrás de la pared y
  cuaterniones unitarios; una tarjeta que flota y baja sobre la copa, 0 px; el árbol tiene
  fondo, delante de la pared, con el pie más cerca que la copa, y el 20 % de sus tramos se ve
  a menos de 0,85 de su largo; las hojas, unitarias, perpendiculares y hacia la luz (media >
  0,45 contra (0, −1, 1)/√2); el abedul más apartado de la luz que el haya; un árbol bajo una
  tarjeta que flota a 110 px crece por el hueco (más de 5 nodos detrás de ella, 0 dentro); la
  copa y `crownShell`; el arbusto con fondo; las especies levantadas en su plano; la beta de De
  Wit da la media de la especie (±2°); las hojas que caen pasan por detrás de una tarjeta que
  flota y se apoyan en una de adelante, dan vueltas en 3D y no se van hacia quien mira.

## Lo que dejo para el renderizador 3D

Coordenadas: modelo en página (x →, y ↓, z hacia quien mira, pared z = 0). Para three.js con y
hacia arriba: posición (x, −y, z); un cuaternión del modelo (qx, qy, qz, qw) se refleja a
(−qx, qy, −qz, qw); un vector (dirección, normal), (vx, −vy, vz). La cámara, ortográfica y de
frente: lo de (x, y) calza con el DOM a cualquier z.

| Dato | Dónde | Notas |
|---|---|---|
| Pose de cada nodo | `view.bend.x/y/z` (ahora) y `view.bend.q` (cuaternión, de a 4, que lleva un vector del reposo a ahora) | Para una textura de datos: dos texeles RGBA32F por nodo, (x, y, z, radio) y q. El reposo está en `view.sk.x/y/z`; la malla de las ramas se arma en reposo, y en el sombreador cada vértice es `pos_nodo + q · (vértice_reposo − nodo_reposo)` (mezclando el del nodo y el de su padre a lo largo del tramo). Una planta que se movió con su ancla: los nodos clavados (`bend.pinned`) se mueven solos y todo lo demás cuelga de ellos |
| Grosor y tramos | `sk.radius`, `sk.parent` (el padre tiene índice menor), `sk.tone`, `sk.birth` | `birth` contra `view.progress` para crecer; el tronco engorda con `growth()` de `render/canvas.ts` |
| Orientación de cada hoja | `view.leaves.tip`, `view.leaves.normal` (de este cuadro, de a 3; unitarios y perpendiculares), `view.leaves.flip` | El eje del ancho es `flip · (normal × tip)`: con él el contorno de `geoms[i]` (en unidades de largo, x a lo largo del nervio e y a lo ancho) queda donde la física lo probó. Base en el nodo `set.node[i]`, largo `set.length[i]`, escala del ancho `set.width[i]`, verde `colors[i]`, `attached[i]`, `bornAt[i]` (volver a crecer). `normal` mira desde el haz: si mira hacia la pared se ve el envés |
| La copa | `sk.crown` (centro y semiejes en reposo) y `crownShell(c, x, y, z, out)` | Devuelve el radio normalizado (0 centro, 1 cáscara) y la normal de la cáscara: para las normales esféricas y el oscurecimiento del interior. Restar antes lo que se movió la raíz (`bend.x[0] − sk.x[0]`, …). Solo árbol y arbusto la traen |
| Profundidad de una planta | `view.zRange` | Para ordenar o para elegir la cámara de sombras |
| Macetero | `potView().z` (eje), `.box`, `.hangFrom` | Cuerpo de revolución de radio `box.w/2` alrededor de (centro de `box`, z) |
| Hojas que caen | `garden.falling`: `x, y, z` (centro), `tip`, `normal`, `flip`, `len`, `geom`, `color`, `alpha`, `dry`, `isDead()`, `count` | La base de la hoja está en centro − tip · len/2 |
| Tarjetas que flotan | `world.tracked` → `back`, `front`; `world.solids` → `back` | Ocluir con `back`: un prisma de profundidad de su caja desde `back` hacia la cámara (solo escribe profundidad). La sombra cae en la pared (z = 0) y en la cara de adelante de cada tarjeta que flota (`front`) |
| Proyección 2D | `leaves.project2D()` → `angle`, `fore`, `ws`, `under` | No hace falta en 3D; si se usa, llamarla antes |

## Lo que no hice o quedó a medias

- **Las especies levantadas no pasan por detrás de una tarjeta que flota.** Crecen con la
  colisión de 2D (la tarjeta las frena entera). Una enredadera que ciña un canto y cruce por el
  hueco es de la tanda B, como el resto de la profundidad propia (rosetas en espiral, abanicos,
  palmeras, pasto en macollos, cactus en estrella y brazos repartidos en azimut).
- **El haya no tiene laterales dísticas en un plano horizontal** (el `$` de Honda): lleva sus
  hojas a 180° a lo largo de cada ramita, nada más. Los verticilos de la araucaria salen
  repartidos en 3D, pero sus ramitas no son un peine. Árboles y coníferas, tanda B.
- **El eucalipto «colgando»** usa una inclinación de ~80° contada desde la luz de la página,
  que no es exactamente vertical.
- **La demo en 2D pasa del presupuesto** (ver medidas). Si el 2D tiene que quedar bajo 8 ms en
  la demo, lo directo es menos hojas en el arce (por ejemplo, una por nodo en las grandes).
- **No medí la GPU** ni nada con WebGL: el renderizador es del siguiente agente. La sesión
  `modelo` de `agent-browser` no arrancó con `--args` la primera vez (el demonio falló y la
  sesión se abrió en el segundo intento, sin esas opciones): las medidas de arriba son de CPU y
  dibujo 2D, que no usan la GPU.
- **El gigante** se ve más ralo que en 2D en `gigante.html` (agujas con tope, copa en volumen):
  es de la pista de árboles.
- **Los maceteros siguen siendo prismas pegados al fondo** (`back` del ancla): nada pasa por
  detrás de un macetero.

## Para mirar

- `demo/flota.html` (`?tema=latte`, `&caen=0.2`): el árbol de la izquierda sube por detrás de
  la tarjeta que flota; el de la derecha la rodea.
- `demo/lab.html?especies=oak,stonePine,birch&lado=1`: las copas de costado.
- `capturas/`: `flota-mocha.jpg`, `flota-latte.jpg`, `arboles-de-costado.jpg`,
  `arboles-latte.jpg`, `arce-hojas-que-caen.jpg`.
