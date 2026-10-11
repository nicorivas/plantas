# Integración de las flores (11-oct-2026, 06:13–07:00)

La pista 4 del encargo, sobre `main` después de las dos fusiones de especies (`b9305cb`): las flores
entran al vivero, a la demo y a la landing; el `README.md` y `ARQUITECTURA-3D.md` quedan al día. No se
publicó nada. Vite propio en el 5395 (`nice -n 10`, desde `main`; el de Nico en el 5281 no lo toqué,
aunque sirve la misma carpeta y vio los cambios al guardarlos) y una sola sesión `integracion-flores`
con la GPU comprobada («ANGLE Metal Renderer: Apple M2»), about:blank después de cada medida, cerrada
al terminar con el vite. Carga del laptop entre 3,5 y 4,1 todo el rato.

## Lo que hice

**El vivero** (`demo/index.html#vivero`). Una familia «Flores» con 31 entradas: las 29 especies del
motor y dos prados (`wildMeadow` silvestre y el desierto florido, los dos con `bloomSpeed`, así que
siguen floreciendo). El vivero pasa de 65 a 95 plantas (salió la entrada «Flores silvestres» de
`flowers()`, que reemplazan los prados; `flowers()` sigue en la librería y en la portada de la demo).
- En maceta las que se venden así (tulipán, lavanda, clavel y campanula en terracota, rosa en urna,
  hortensia en canasto, cala en negro mate, crisantemo en cilindro, agapanto en jardinera alta de
  concreto, trébol y añañuca en cuenco, capachito en terracota); las de macizo, directo sobre la mesa;
  el copihue, colgado de un canasto.
- **Variedades**: al elegir una flor aparecen botones con sus variedades de color (salen de
  `.varieties` de la especie, con nombres en castellano: «roja», «'Peace'», «mosqueta», «topa-topa»…).
  La variedad va a la vitrina, al catálogo de maceteros, al nombre («variedad 'Peace'») y a la línea
  de código (`rose({ variety: "peace" })`), y se recuerda con lo demás.
- Cada flor se escala con `scale` (la mata entera, no la vara) y trae su `mini`, la escala en la celda
  del catálogo para que quepa (el chagual, 0,3; el trébol, 1). **En la vitrina se agranda** hasta
  llenar su alto (entre 1 y 1,8 veces, por el alcance de la especie): a escala 1 una dedalera ocupaba
  un cuarto de la vitrina y la flor no se leía.
- La línea de código ya no escribe `foxglove({  })` cuando no hay opciones.

**La demo**: una sección «Flores» entre los cactus y el árbol gigante. Un macizo de 13 especies de
jardín, cada una en una variedad distinta (dedalera, lupino bicolor, rosa roja, girasol, dalia 'Café au
Lait', lavanda 'Hidcote', agapanto, tulipán flameado, cosmos, lirio atigrado, iris, hortensia azul,
margarita Shasta) a tres honduras, delante de un desierto florido que sigue floreciendo, sobre el
suelo de una escena. Una tarjeta que se arrastra está puesta sobre el macizo: las varas crecen
alrededor de ella; al moverla se apartan y al soltarla las matas vuelven a crecer y se las ve abrir.
El copihue trepa por otra tarjeta, fija. A 390 px van la mitad de las especies, a 0,8. El enlace «Las
flores del vivero» abre el vivero en la familia de flores. En «Estira el borde», el prado de
`flowers()` pasó a `wildMeadow` (a 0,62, con `bloomSpeed`), que se reparte por el borde nuevo.

**La landing** (`demo/tienda.html`): una sección «Flores para el balcón» (tulipán flameado, lavanda,
hortensia azul en canasto y un capachito con puntos, «nativo de Chile»), con su enlace en la barra; el
prado de la franja de envío pasó a `wildMeadow` (a 0,9, con `bloomSpeed`).

**En la librería, dos cosas:**
- `wildMeadow({ bloomSpeed })` no les daba período a sus genomas: el prado florecía una vez y quedaba
  seco. Saqué el cálculo del período de `flowering()` a una función, `cycling()` (`species/blooms.ts`),
  y la usan los dos. Prueba nueva en `integracion.test.ts`.
- **El API doble que dejaron las dos pistas**, juntado: `wildSpecies`/`scaleWild` (f3) eran
  `gardenSpecies`/`scaleFlowering` (f2) con otro nombre, y `repaint` era `recolor`. Quedan los de f2;
  los de f3 son alias que se siguen exportando. Antes de tocar, saqué una huella (sha1 del esqueleto,
  las hojas, las flores y el aspecto en mocha y latte) de las 239 combinaciones de especie, variedad y
  escala 1 y 2; después del cambio, las 239 son idénticas.

**Pruebas**: `integracion.test.ts` lista también las 30 funciones de la familia de flores (que se
exportan y crecen), hace crecer cada variedad de cada flor (130) y prueba que un prado con
`bloomSpeed` vuelve a empezar cada flor y uno sin él no.

**Documentos**: `README.md` (las flores arriba, la tabla de especies con las 29 y el prado, las flores
en «En 3D: el dibujo», las medidas, las páginas de flores en «Cómo correr», la sección de flores de la
demo, el vivero con su familia y sus variedades, la landing, los archivos y lo que falta) y la §9 de
`ARQUITECTURA-3D.md` (los archivos de las especies, «En las páginas» y lo que falta).

## Pruebas y check

- `nice -n 10 npx vitest run --maxWorkers=2`: **677 pasan, 1 omitida** (29 archivos; la omitida es
  `zz-sonda.test.ts`). Antes, 645.
- `nice -n 10 npm run check`: sin errores.
- `npm run sitio` y `npm run tienda` compilan (`dist/plantas.js` 1.321 kB, 348 kB comprimido; con el
  3D eran 1.168 y 306). Serví `dist-sitio/` y `dist-tienda/` tal cual: demo con scroll 3,5 / 7,6, vivero
  de flores 2,1 / 3,4, landing 1,4 / 2,4; penetración 0, ningún error.

## Medido

Con `integracion/medir/medir.sh` (4 s, mediana / p90 de `frameMs`; la penetración, el máximo cada 4
cuadros de ramas, hojas, las que caen **y las flores**, que el `muestra-scroll.js` de la tanda 3D no
miraba; `PEN=false` mide solo la CPU). 1440 × 900 salvo que se diga.

| Página | CPU mocha · latte | GPU | Penetración (ramas, hojas, caen, flores) |
|---|---|---|---|
| Demo quieta (35 plantas, 14.007 nodos) | 3,1 / 5,8 · 3,0 / 5,6 | 3,5 / 4,7 | 0, 0, 0, 0 |
| Demo, scroll por toda la página (varias corridas) | 3,3–4,1 / 7,5–8,1 | 4,1–4,3 / 6,6–7,1 | 0, 0, 0, 0 |
| Demo, la tarjeta arrastrada 6 s sobre el macizo y 3 s quieta | 2,4 / 4,3 · 2,4 / 4,2 | — | 0, 0, 0, 0 |
| Demo, «Estira el borde» estirado y achicado 5 s | — | — | 0, 0, 0, 0 |
| Vivero, todas (148 plantas en el jardín), scroll 3.000 px | 2,7 / 6,2 · 2,7 / 6,1 | 2,4 / 4,1–4,6 | 0, 0, 0, 0 |
| Vivero, familia flores, scroll 1.500 px | 2,0 / 2,5 · 2,1 / 2,5 | 1,7–1,8 / 2,2 | 0, 0, 0, 0 |
| Landing, scroll 2.500 px | 1,3 / 1,9 · 1,4 / 1,8 | 2,0 / 3,0 | ver abajo |
| A 390 px: demo / vivero de flores / landing, con scroll | 1,3 / 2,3 · 1,2 / 2,4 — 1,2 / 2,1 · 1,2 / 1,8 — 0,8 / 1,4 · 0,8 / 1,4 | ≤ 2 | 0 en todas; sin scroll lateral |
| 2D: demo con scroll / vivero de flores / landing | 6,6 / 12,9 — 2,6 / 3,2 — 2,2 / 3,3 | — | 0 |
| `silvestres.html` (mocha) y `jardin.html` (latte), después de juntar el API | 2,2 / 3,8 y 2,3 / 3,0 | — | 0 |

**El presupuesto en la demo.** La demo con scroll da p90 de 7,5 a 8,1: roza los 8 ms. Medí por franjas
de scroll (cuadros agrupados cada 400 px): la portada (el arce) y la escena del abedul dan 5–6 ms de
mediana y 9–12 de p90 **también en el estado de antes de las flores** (un vite en el 5396 desde el
worktree de f3), y la franja de la sección de flores, 4,0–4,2 / 6,6. Alternando las dos versiones, solo
CPU: 3,7–4,1 / 7,8–8,1 ahora contra 3,2–3,6 / 6,2–6,6 antes; la página tiene 3.500 nodos más (14.007
contra 10.528). La primera versión de la sección tenía el prado con su pasto (3.114 nodos, 15.862 en la
página): se lo saqué (`grass: false`; el macizo ya tiene hojas) y quedó en 1.259. Lo que más pesa del
macizo es la lavanda (685 nodos: una flor por nodo en la espiga) y el lupino (528).

**La landing.** En 2 de 15 corridas el pothos que cuelga de la barra dio hojas a 0,27 y 0,015 px de un
sólido; en las otras 13, 0. En 8 corridas del estado de antes (mismo método), 0. Esa planta y su lugar
no cambiaron; lo que cambió en la página es una sección más abajo y un enlace en la barra. Busqué la
planta con una medida por planta (`penetration()` con una sola planta a la vez) y no lo pude
reproducir. Lo dejo dicho: no sé si es nuevo.

**Lo que no puse en la demo.** El copihue iba en una tarjeta que se arrastra («trepa por su tarjeta y
se va con ella»): mientras la tarjeta se movía, sus hojas entraban **hasta 19 px** en ella (0 quieta).
Es la física de la enredadera con su ancla moviéndose rápido, no el motor de flores, y no la arreglé:
la tarjeta del copihue quedó fija. Vale para cualquier `vine()` sobre algo que se arrastra.

Lo que vi (capturas en `integracion/capturas/`): el macizo se lee como un macizo de jardín en los dos
temas, cada especie distinta (la dedalera y el lupino en racimo, el agapanto en umbela, la hortensia en
bola, el girasol, las rosas rojas), y crece alrededor de la tarjeta; el desierto florido detrás, bajo;
el copihue con sus campanas rojas colgando del borde de su tarjeta. A 390 px el macizo queda en siete
especies sin desbordar. El vivero muestra la familia en su rejilla y la vitrina con la flor grande y
sus variedades; la landing, cuatro macetas de flores que se leen como tales y un prado en la franja. En
2D la sección se dibuja (las flores en tarjeta).

- `capturas/demo-mocha-estirar-2d.jpg`: la sección de flores en mocha, «Estira el borde» con el prado
  nuevo, y la sección en 2D.
- `capturas/demo-latte-y-390.jpg`: la sección en latte, a 390 px, y el vivero a 390 px.
- `capturas/vivero-flores.jpg`: el vivero en mocha (la rosa 'Peace' en urna, con sus variedades) y en
  latte (la dedalera, la rejilla de la familia).
- `capturas/landing.jpg`: «Flores para el balcón» en mocha y la franja de envío en latte.

## Lo que queda

Para la revisión final y para Nico (lo de las pistas, que no toqué, está en `README.md` «Lo que falta»
y en la §9 de `ARQUITECTURA-3D.md`):

- **La revisión final con ojos nuevos** contra los tres pedidos (cómo crecen, cómo se ven, variedad):
  no la hice; esto es la integración.
- **La enredadera sobre lo que se mueve** (el copihue, 19 px mientras se arrastra).
- **La demo con scroll roza los 8 ms en el p90** con la máquina a carga 4, por la portada y la escena
  del árbol; la sección de flores suma ~0,5 ms de mediana cuando está a la vista. Si hace falta aire, lo
  primero es la lavanda (una tarjeta por espiga en vez de una flor por nodo).
- **El pothos de la landing** (0,27 px en 2 de 15 corridas, sin reproducir).
- **De criterio**: las flores de la vitrina se agrandan hasta 1,8 veces (la línea de código muestra la
  planta a escala 1); los rojos en mocha y el tamaño de las cabezas, como dijeron las pistas.
- Publicar: `npm run sitio` y `npm run tienda` están listos; no se publicó nada.
