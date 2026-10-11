# f1-motor: informe (11-oct-2026, 02:55–03:55)

Pista 2 del encargo de flores: el motor. Rama `f1-motor`, puerto **5397** (el 5391 lo tiene un
`servir.py` de Nico desde hace 13 días, el del libro de Ratatouil; no lo toqué). Lo que pedía la
pista: genoma del pétalo y de la flor, geometría 3D con cuerpo, inflorescencias, el tiempo, el
dibujo con translucidez y textura, niveles de detalle, la migración de lo que ya florecía y la
sección de flores de `ARQUITECTURA-3D.md`. Todo eso está; lo que falta, al final.

## Lo que hay

**Una sola idea para todas las piezas.** Sépalo, pétalo, tépalo, lígula, estambre, pistilo, espata,
espádice, disco: todo es una *pieza*, una lámina con un meridiano (el ángulo con el eje de la flor a
lo largo: base, curva, reflejo en la punta), un ancho (la silueta del genoma, que va en el atlas),
una sección (taza, ondas) y una soldadura: hasta qué fracción del largo las piezas de un verticilo
cierran un tubo (el ancho pasa a ser un ángulo alrededor del eje). Con eso salen la corola libre, la
campana, el tubo de la dedalera, la lígula, el disco en domo, el espádice y la cápsula. Una pieza que
da la vuelta entera va en cuatro cuartos (con 4 tramos a lo ancho, una vuelta era un cuadrado).

**Los genomas** (`flowers/petal.ts`, `flowers/spec.ts`) son la fórmula floral con la forma de cada
pieza: por verticilo, cuántas, su pétalo, su color (un `Hue`: uno por paleta), dónde se inserta, sus
ángulos en botón / abierta / marchita, soldadura, giro, espiral áurea (lígulas, dobles con `rows`),
zigomorfía por pieza (`zygo`) y su destino al final (`drop`, `wither`, `curl`, `open`: los sépalos de
la amapola caen al abrir). El pétalo: silueta (aspecto, dónde es más ancho, uña, punta, escotadura,
dientes), cuerpo (taza, curva, reflejo, ondas, grosor, nunca cero), acabado (terciopelo, satín,
espejo, cera, papel, polvo), translucidez, dónde está el pigmento (`pigment`, la `s` de
flores-render.md §2: de ahí sale el envés y el color a contraluz) y el dibujo (uña de otro color,
mancha basal, venas que se parten, borde, puntos con halo, rayas, la antera en la punta).

**Las inflorescencias** (`flowers/inflorescence.ts`): solitaria, racimo, espiga, umbela, corimbo,
panícula y bola, con los parámetros de abajo y de arriba interpolados (Ijiri 2005), divergencia,
`secund` (todas hacia el lado que mira a quien mira) y el orden de apertura por posición (de abajo
arriba, de afuera adentro, al azar). Cada flor en su nodo al final de su pedicelo (se mueve con la
física); las que cuelgan miran entre su pedicelo y abajo (`droop`). La cabeza es una esfera de choque
(`headReach`, `setClearance`): una flor que no cabe entre los sólidos se achica o no se pone.

**El tiempo** (`flowers/phenology.ts`, igual en TS y GLSL): botón que crece desde que nace, apertura,
flor abierta, marchitez, caída; en el reloj de flores (`PlantView.bloom`: el de las hojas mientras
crece, de 0 a 1,12). En el botón las piezas van más cortas, más angostas, envueltas (más taza) y con
la punta cerrada; el reflejo y las ondas del borde llegan al abrir (Liang y Mahadevan: borde que crece
y apertura son lo mismo). El botón de la amapola **cuelga de un gancho del pedicelo** que se endereza
al abrir: la cabeza gira y se corre por el arco, y el arco se dibuja como un tubo. Con `bloomSpeed`
el reloj sigue después de crecer y cada flor vuelve a empezar (`period`).

**El dibujo 3D** (`render3d/flowers3d.ts`, `render3d/petalmat.ts`): una malla de instancias por
planta (más su sombra), fija en el marco de cada nodo; el vértice lee la pose de la textura de las
ramas y el reloj, así que **nada se toca por cuadro en la CPU** (como los racimos de b1). Arma el
meridiano en 8 pasos, la soldadura, la taza, las ondas y la normal desde las derivadas (primero la
saqué por diferencias, tres evaluaciones por vértice; con las derivadas, una). Luz: Lambert con el sol
de las plantas, envolvente, contraluz con el color que cruza el pigmento, la taza que se enciende por
dentro, terciopelo (Charlie), satín y cera, espejo (Schlick), arrugas de papel en relieve, el fondo de
un tubo más oscuro, la marchitez hacia un pardo de la paleta. El atlas por planta: cada verticilo de
cada genoma de adentro y de afuera, el disco de frente con sus flores en filotaxis de Vogel (abiertas
y cerradas: el anillo de las abiertas avanza de afuera adentro) y las tarjetas.

**Nivel de detalle.** Con la cámara ortográfica el tamaño en pantalla no cambia con la distancia, así
que se decide al crecer: una cabeza de 28 px de dispositivo o más va pieza por pieza; menos, una
**tarjeta**, la flor entera pintada (con la misma geometría en TS, de atrás hacia adelante y con una
luz sencilla) desde la inclinación más cercana a la suya (0°, 45°, 90°, 135°, 180°), abierta y en
botón, girada en la imagen hacia donde apunta su eje. Un prado de solo tarjetas usa un cuadro por flor.

**El 2D** dibuja las flores con genoma con esas mismas tarjetas y el mismo tiempo (`flowers/cards2d.ts`);
las de siempre y el estilo de tinta, como antes.

**Contra el DOM.** `penetration()` agrega `flowers`: las piezas de las flores cuya esfera toca un
sólido, con la cuenta del sombreador. Da 0 en la demo, el vivero, la landing, las suculentas, los
cactus, `guias.html` y el banco de flores (3D y 2D), y en las pruebas.

## Las cuatro de prueba (avisadas al hilo Plants)

| Flor | Arquetipo | Qué la hace esa especie | Commit |
|---|---|---|---|
| Amapola (`poppy`) | Pétalos libres | 2 sépalos verdes que envuelven el botón y caen al abrir; 4 pétalos de papel en dos pares cruzados, más anchos que largos, arrugados, con la mancha negra; estambres oscuros; la cápsula con su disco de rayos. El botón cuelga de su gancho y se endereza; un día después suelta los pétalos y queda la cápsula | `4bf596e` |
| Campanula (`bellflower`) | Campana | Cinco lóbulos soldados hasta 0,72, colgantes en un racimo laxo que abre de abajo arriba; botones en punta; se marchitan pegadas | `85e201d` |
| Margarita (`daisy`) | Compuesta | Brácteas de borde pardo, 21 lígulas en espiral áurea con la punta dentada, de cerradas a horizontales; disco en domo que abre de afuera hacia adentro | `e5660e6` |
| Dedalera (`foxglove`) | Racimo | 20–26 tubos hacia un lado que abren de abajo arriba (abajo caídas, al medio abiertas, arriba botones), con las manchas de halo blanco por dentro, a la vista | `4334a17` |

Se ven en `demo/flores.html` (el banco: una fila por especie, una columna por etapa; `&escala=3`
de cerca, `&etapa=k` una sola etapa, `&tema=latte`, `&renderer=2d`, `&crecer=6` para verlas abrir).
Capturas en `capturas/` (las cuatro en los dos temas).

## La migración

- **El prado** (`flowers()`): ahora es de cinco formas (cinco pétalos con brillo, estrella de seis,
  copa escotada, compuesta chica, campanita) en **manchas** a lo largo del borde (un ruido lento más
  azar: flores de una forma juntas, como un prado), con los colores de la paleta. Con `petals` sigue
  siendo la flor simple de antes. De lejos son tarjetas.
- **La orquídea**: tres sépalos, dos pétalos anchos y el labelo de otro color, de frente; abren de la
  base a la punta y las últimas quedan en botón.
- **El espatifilo**: la espata y el espádice son una flor del motor (antes, un tallo ancho y bolitas):
  la espata ovada detrás, el espádice crema delante; la vieja, verdosa. Cambié la prueba de
  `tallos.test.ts` que buscaba el tono de la espata en los tallos: ahora busca la flor con genoma.
- **El cerezo** (`tree({ blossoms })`): la flor del cerezo (cinco pétalos escotados, blanco rosado,
  sépalos magenta), de lejos en tarjeta. Los corimbos colgantes de 3–4 flores quedan para f2.
- **Todo lo demás que usa `b.flower`** (suculentas, enredaderas, las bayas del arbusto): el motor lo
  traduce a un genoma simple de sus pétalos y su color, que abre rápido y no se marchita. **Los cactus**
  siguen con sus flores de `body3d.ts`: no se tocaron y no se rompieron.

## Medidas (M2, GPU comprobada, `cpu.sh` con la sesión f1-motor, mocha, 1440 × 900)

La máquina estaba cargada (carga 2,8–3,6): las mismas páginas en `main` (el vite de Nico, 5281, solo
leído) dieron más que en la tabla de la integración. Lo que importa es la diferencia, medida
alternando:

| Página | `main` CPU p50 / p90 | `f1-motor` CPU p50 / p90 | GPU main / f1 | Penetración |
|---|---|---|---|---|
| Demo, quieta (p50 de dos tomas alternadas) | 4,1 y 4,1 | 4,2 y 3,8 | 4,59 / 4,69 | 0 |
| Demo, scroll 1.200 px | 4,9 / 9,2 | 5,0 / 9,5 | — | 0 |
| Vivero, scroll 3.000 px | 3,3 / 5,3 | 3,5 / 5,5 | 1,88 / 1,95 | 0 |
| Landing, scroll 2.500 px | 2,4 / 4,6 | 2,5 / 4,6 | 2,68 / 2,58 | 0 |
| Banco de flores (16 matas, 1.488 piezas) | — | 1,9 / 3,5 | 2,96 (1,72 sin flores) | 0 |
| Prado denso (235 tarjetas) | — | — | 1,88 (1,81 sin flores) | 0 |

Sin diferencia apreciable en la CPU (lo que se agrega por cuadro es un uniforme por planta). En la
GPU, 1.488 piezas en malla cuestan ~1,2 ms; 235 tarjetas, 0,07 ms. La demo con scroll pasa de 8 ms
en el p90 **también en main** con esta carga; en la integración (máquina tranquila) daba 5,5.

## Pruebas

`test/flores.test.ts` (la silueta, la escotadura, el tubo sin huecos, el botón cerrado y la flor
abierta, el alcance de la cabeza, el grosor, el tiempo y su ciclo, las cuatro especies delante de la
pared y fuera de los sólidos, la dedalera que abre de abajo arriba, la flor de siempre) y
`test/flores3d.test.ts` (el plan y el nivel de detalle, el prado en manchas, las instancias, **lo que
se empaca contra lo que desempaca el sombreador**, ninguna pieza en un sólido abierta o en botón, el
envés del pigmento, los colores por paleta). Toda la suite: 533 en verde; `npm run check` en verde.

## Lo que encontré en el camino

- **Sin atributo `normal`, three sombrea plano** (`flatShading` se activa solo en Lambert si la
  geometría no trae normales) y no declara `vNormal`: la malla de las piezas lleva una normal vacía.
- **Empacar dos números en un float**: `sectors + fuse` con fuse = 0,999 daba floor = 2 con el
  margen de 1e-3 que yo mismo puse: el disco salía como una pieza libre (un cuadrado). Ahora va
  `+ 0,99` y una prueba compara lo empacado con lo que el sombreador desempaca, en float32.
- **El cabeceo de la amapola** primero giraba por el camino más corto hacia abajo, que pasa por quien
  mira: de frente el botón quedaba delante de su propia vara. Ahora el gancho se dobla en el plano de
  la página.
- **El marco de una flor que mira arriba**: con lo dorsal «arriba en la página», en una flor que mira
  arriba lo dorsal quedaba de costado y la espata del espatifilo salía como una bandera de canto.
  Ahora lo dorsal de una flor vertical es la pared.

## Desvíos y dudas

- El puerto (5397 y no 5391), por el `servir.py` de Nico.
- El commit de la campanula lleva también el `droop` de la dedalera (estaban en el mismo archivo).
- Los colores en mocha salen más claros que el hex (la luz de las plantas devuelve ~1,3–1,9 veces el
  color de frente): la campanula de mocha es lavanda clara; la amapola, salmón (es la receta de
  flores-especies.md: «en mocha los rojos oscuros salen rosados»). Para las especies, a mirar.
- Las tarjetas se iluminan con una normal de domo y no con una horneada; bajo 28 px no se nota, pero
  un prado de lejos puede verse más plano que las flores de cerca.

## Lo que queda (para f2, f3 y la integración)

- Un pétalo que cae se desvanece en su lugar: no pasa a las hojas que caen (`physics/leaves.ts`).
- Nutación, cierre de noche, color que vira con la edad (hortensia, lupino), girasol que sigue al sol
  en el tiempo (`face: "sun"` es fijo), termonastia del tulipán.
- Inflorescencias de flores de 1–3 px (lavanda, trébol, milenrama): una tarjeta por inflorescencia
  (hoy es una flor por nodo).
- Corimbos colgantes del cerezo; el anthurium con su espata (`spatheFlower` sirve); los cactus con el
  motor (no hacía falta para que no se rompieran).
- El banco de flores (`demo/flores.html`) es mío; la sección de flores de la demo, el vivero y la
  landing son de la integración.
