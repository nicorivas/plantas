# t1-troncos: informe

Pedidos 1 (troncos y ramas con más detalle, tamaños y ramaje realistas), 4 (árboles gigantes)
y parte del 8 (más troncos y especies). Rama `t1-troncos`, un commit.

## Qué hice

**Arquitectura del árbol** (`src/species/architecture.ts`, nuevo; `tree.ts`). Antes, `tree()`
subía un tronco y sembraba luz en una elipse encima: todas las ramas salían del mismo punto
(captura `antes-lab-tree.png`, una paleta de piruleta). Ahora:

1. El tronco sigue yendo a la luz como antes (lo que Nico corrigió del alero se mantiene; las
   pruebas del tronco bajo la nota siguen verdes), con más aire a los divs según su grosor.
2. Fuste limpio hasta `bole`, y ramas madre a lo largo del tronco con ángulo que se cierra con
   la altura, azimut en espiral de 137,5° (o pisos, `whorl`), proyectadas de perfil. En las
   frondosas el tronco se abre en dos o tres horquetas (decurrente); en las coníferas llega a
   la punta (excurrente).
3. La colonización llena la copa desde ese esqueleto, con atractores algo más densos en la
   cáscara y **laterales espaciadas** (`spaced` en `colonize.ts`: un nodo no echa lateral si
   uno de sus dos vecinos de cada lado ya echó una). Sin esto la copa era un peine de
   ramitas paralelas (`v1`/`v2`).
4. Pasada de peso y luz (`sag`): cada segmento gira hacia abajo según su horizontalidad y lo
   que cuelga de él, y las puntas hacia arriba; las bajas caen más; cada rama con su azar. Si
   el giro metería un nodo en un div, bajo el suelo o un segmento a través de una caja, se
   deshace el giro de ese camino hasta el tronco (en el peor caso queda la forma con que
   creció, que ya era libre). Zigzag simpodial en ramitas.
5. Alometría: diámetro de la base `= H/slender`, escalando todos los radios de Leonardo por
   un factor (Leonardo es homogéneo: se conserva exacto). Paso de crecimiento que crece con
   el alto pasados 600 px.
6. Tonos de tallo por grosor y altura: pie, tronco, ramas, tronco alto, ramitas y brotes verdes.

**Corteza** (`src/render/bark.ts`, nuevo; dibujo en `render/canvas.ts`). Ocho familias, 15
cortezas con nombre, colores por especie en Mocha y Latte (`barks` en `palette.ts`, bloque
`— t1: cortezas —`). Marcas repartidas por el ángulo alrededor del eje y proyectadas (se
comprimen cerca del borde: da volumen sin degradado), franja de sombra y filo de luz
translúcidos, collares en uniones gruesas, nudos, pie con ensanche y contrafuertes que sigue
el eje del tronco. Se construye una vez por esqueleto y paleta, determinista con la semilla
(`Skeleton.seed`, que pone el árbol), agrupada en tramos de 6 segmentos; en cada cuadro solo
`addPath` con la transformación de cada tramo, y si nada grueso se movió se reusan los Path2D
del cuadro anterior. Primera versión, por segmento: 1,3 ms por cuadro con 4 árboles; con
tramos y caché: 0,02 a 0,09 ms.

**Dibujo de ramas** (`canvas.ts`). Curvas de mitad a mitad de segmento con el nodo como
control (las ramas ya no se quiebran en cada nodo; vale para todas las especies). Anchos
gruesos cuantizados en pasos de 3 % (antes el tope era 64 px). Recorte de lo que no está en
la ventana: ramas, corteza y hojas. La base de un tronco con corteza no dibuja el remate
redondo bajo el suelo (lo tapa el pie).

**Árboles con nombre** (`src/species/trees.ts`, exportados en `index.ts`): `oak`, `birch`,
`olive`, `stonePine`, `cypress`, `araucaria`, `quillay`, `peumo`, `planeTree`, `beech`, y los
gigantes `sequoia` y `mountainAsh`. Hojas que faltaban como `LeafSpec` en el preset (olivo,
quillay, peumo, plátano, ciprés, eucalipto), sin tocar `leaves/`. Opciones nuevas de `tree()`,
todas opcionales: `bark`, `slender`, `leonardo`, `bole`, `excurrent`, `angles`, `scaffolds`,
`whorl`, `droop`, `upturn`, `zigzag`, `gnarl`, `pendulous`, `clothed`, `needles`, `tuft`, y las
copas `conical`, `flame` y `umbrella`. `foliate` acepta `tuft` (agujas en abanico).

**`demo/gigante.html`**: artículo de varias pantallas sobre árboles gigantes (datos de la
referencia, con fuentes), una secuoya de ~2.400 px que nace del pie de la página y esquiva
párrafos y tres notas al margen; botón para cambiarla por un fresno de montaña, botón de tema,
y la medida en vivo abajo a la derecha. **`demo/lab.ts`**: `&tema=latte`.

## Qué tomé de cada referencia

De `referencias/arboles-y-tallos.md`:
- §1 alometría: esbeltez por especie (roble 28 y sauce 17 de Weber y Penn; piñonero 33,
  araucaria 23, secuoya costera 24; abedul 38, olivo 9 —la referencia estima 15–20 de joven;
  tomé uno viejo—), Δ entre 1,8 y 2,3, escalado homogéneo de Leonardo.
- §2 base: `Flare` de Weber y Penn tal cual (`1 + F·(100^y − 1)/100`, el octavo de abajo),
  lóbulos impares, contrafuertes cóncavos más altos del lado contrario a la inclinación, collar
  de rama (1,2–1,4 veces, cresta oscura), nudos.
- §3 corteza: las cuatro familias pedidas más fibras, hélice y tiras; escalas en diámetros y
  los hex de Mocha y Latte de la tabla (abedul, roble, pino, piñonero, plátano, eucalipto,
  olivo, haya, ficus, araucaria, secuoya, alerce, quillay, peumo). El ciprés lo agregué yo
  (gris pardo fibroso), sin hex en la referencia.
- §4 arquitectura: excurrente/decurrente, `BaseSize`, ángulos de ramas madre que se cierran
  con la altura (tabla del apéndice de Weber y Penn), divergencia 137,5°/140°, verticilos de 5
  de la araucaria (Massart), atractores más densos en la cáscara (Runions), zigzag simpodial.
- §5 gigantes: secuoya costera (cono angosto, ramas que bajan con la punta arriba, fuste
  limpio, base con contrafuertes) y *E. regnans* (fuste limpio, copa chica, media áspera
  abajo). Los datos del artículo (Hyperion 115,85 m, General Sherman, Centurion, alerce de
  3.622 años, araucaria) salen de esa tabla.
- §6 curvatura: la S de peso más tropismo (Jirasek 2000) en la pasada `sag`.
- No tomé: memoria de tubos de ramas caídas, troncos reiterados de la secuoya, reiteración.

## Medidas

Chrome sin pantalla del laptop, mediana de ~3 s de cuadros (`stats().frameMs`). La máquina
corría otras pistas a la vez: los números varían ±1 ms entre corridas.

| Página | Antes (base) | Después | Penetración |
|---|---|---|---|
| `lab.html?especie=tree&n=4` | 2,4 ms (1.325 nodos, 1.590 hojas) | 2,6 ms (1.259 nodos, 1.756 hojas) | 0 / 0 / 0 |
| `index.html` (demo) | 4,2 ms (8.769 nodos) | 4,3 ms, p90 7,4 (8.605 nodos) | 0 / 0 / 0 |
| lab `oak,birch,olive,stonePine` | — | 4,4 ms | 0 / 0 / 0 |
| lab `cypress,araucaria,quillay,peumo` | — | 4,3 ms | 0 / 0 / 0 |
| lab `planeTree,beech,oak,birch` latte | — | 4,9 ms | 0 / 0 / 0 |
| `gigante.html`, secuoya, scroll continuo | — | 4,6 ms, p90 7,3, máx 10,1 (1.154 nodos, 5.194 hojas) | 0 / 0 / 0 |
| `gigante.html`, fresno, scroll continuo | — | 1,5 ms, p90 3,4 | 0 / 0 / 0 |

Perfil de la secuoya arriba de la página: física 1,6–1,9 ms (casi todo el aleteo de 5.200
hojas, también las que no se ven) y dibujo 1,8 ms; abajo, dibujo 0,15 ms.

Pruebas: 65 → 89, todas verdes; `npm run check` limpio; `npm run build` compila (176 kB, 55
comprimido). Nuevas en `test/trees.test.ts`: alometría (4 altos, ±10 %), Leonardo con el
escalado y Δ = 2, ramitas finas, fuste limpio, excurrente contra decurrente, los 10 árboles
con nombre sin penetración ni segmentos que crucen tarjetas, los dos gigantes (nodos entre
300 y 6.000, hojas bajo 12.000, nada en las notas), escala de nodos con el alto, corteza
determinista con la semilla, cada familia con marcas solo en lo grueso, polígonos finitos.

**Prueba existente que cambió de resultado, no de código:** «un golpe se nota y vuelve»
(`bend.test.ts`) falló con 4,47 s de reposo del árbol (tope 4 s): el tronco más grueso amplía
el rango de radios y el modo del tronco quedaba más lento. No cambié la prueba; subí en
`tree()` `swayTrunk` de 1,3 a 1,6 y `damping` de 0,22 a 0,25. Ahora: 16 px y 3,6 s (antes
19 px y 2,7 s). Queda cerca del tope.

## Capturas (`capturas/`)

- Antes: `antes-lab-tree.png`, `antes-demo.png`.
- Después: `despues-lab-tree.png`, `despues-presets-a.png` (roble, abedul, olivo, piñonero),
  `despues-presets-b.png` (ciprés, araucaria, quillay, peumo), `despues-presets-latte.png`
  (plátano, haya, roble, abedul en Latte), `despues-demo.png`, `despues-gigante-copa.png`,
  `despues-gigante-pie.png`.
- Iteraciones `v1` a `v15`: el peine de colonización (`v1`, `v2`), las laterales espaciadas
  (`v3`), el pie roto del gigante (`v7`) y arreglado.

## Pendiente

- **Peine residual**: en copas anchas (el arce de la demo, 500 × 600) quedan algunas ramas
  laterales largas y casi paralelas hacia la cáscara (`v15-arce.png`, árbol derecho). Lo
  bajaron las laterales espaciadas, el azar por rama y más hojas a lo largo, pero no
  desapareció. Lo de fondo sería repartir la luz por rama (Palubicki 2009) en vez de por
  atractor.
- **Olivo** sigue pobre: ramas gruesas que asoman y poca masa de hoja (la copa de un olivo
  real es una masa gris verde densa). El ciprés quedó como columna, pero ralo de cerca.
- **Secuoya**: se lee como conífera y esquiva las notas, pero el follaje son cepillos sueltos,
  no la masa oscura de una secuoya; las ramitas siguen algo gruesas (Δ 1,85 con pocas puntas).
- **Física de hojas fuera de la ventana**: el aleteo corre para todas las hojas del gigante
  (1,6–1,9 ms). Recortarlo pide tocar `physics/leaves.ts`, que no es de esta pista.
- La demo y el vivero siguen usando `tree()` con la corteza por omisión (`oak`); llevar los
  árboles con nombre y cortezas (`birch` al árbol de hoja de abedul de la demo) es de la
  integración. `scripts/sitio.mjs` no publica `gigante.html` todavía.
- No hice: memoria de tubos (ramas caídas que siguen contando en el grosor), troncos
  reiterados, ramas desprendidas con muñón.
- Conflictos probables en la fusión: `render/canvas.ts` (t4 también dibuja ahí), `palette.ts`
  (bloque propio al final), `species/types.ts` (campos opcionales nuevos en `Look` y
  `Palette`), `demo/lab.ts` (una línea de tema), `index.ts` (dos líneas propias).
