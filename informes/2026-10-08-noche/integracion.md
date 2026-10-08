# Integración

8 de octubre de 2026, de 01:20 a 01:55 más o menos. Repo `W/plantas`, rama `main`, sobre
`b2e8216` (la fusión 2). Puerto 5311, sesión de navegador `integracion`. Leí `fusion-1.md`,
`fusion-2.md` y el informe y la revisión de las seis pistas antes de tocar nada.

## Qué hice

**El vivero** (`demo/index.html`, vista `#vivero`):

- Catálogo de 65 plantas (eran 16): 19 de interior (las de siempre más las diez de t3), 11 de
  hoja de color (t2, con la fitonia roja como variante), 9 suculentas (t5), 9 cactus (t4), 14
  árboles (los diez con nombre de t1, el arce, el cerezo, el sauce y el abeto) y 3 de jardín.
- Filtro por familia (Todas, Interior, Hoja de color, Suculentas, Cactus, Árboles, Jardín). Al
  filtrar, las plantas de las celdas ocultas se arrancan, no solo se esconden.
- Los 15 maceteros (eran 6), más «Sin macetero» y uno nuevo, **«El suyo»**, que es el de
  omisión: cada planta en el macetero que le queda, con las parejas de
  `referencias/especies-y-maceteros.md` y de las hojas de contacto de t4 y t5 (fitonia en la
  esfera de vidrio, kentia en la urna de cobre, Sansevieria y ZZ en terrazo y reactivo,
  olivo en la jardinera alta de concreto, arce japonés y jade en la bandeja de bonsái, las
  suculentas y los cactus en barro o en cuenco). Los árboles grandes van directo sobre la mesa.
- Las 16 terminaciones (eran 6).
- Las que en la realidad cuelgan (cinta, pothos, hiedra, helecho de Boston, Tradescantia, cola
  de burro, collar de perlas, cactus de Navidad) se muestran colgadas en su celda, de un gancho
  arriba, y al elegirlas el escaparate las cuelga.
- La línea de código que muestra sale bien para todas (`saguaro({ height: 260, width: 40,
  arms: 3 })`, `pot: { shape: "hex", finish: "terrazzo" }`…).

**La demo**: dos secciones nuevas. «Cactus y suculentas»: cinco tarjetas que se arrastran
(saguaro, echeveria, tuna, aloe, Mammillaria, cada uno en su macetero) y un riel con una cola
de burro y un collar de perlas. «Un árbol de varias pantallas»: el enlace a `gigante.html`.

**La landing** (`demo/tienda.html`): la Sansevieria en hexagonal de terrazo reemplaza a la
pilea entre los seis productos; una sección nueva, «Suculentas y cactus» (echeveria, aloe,
Mammillaria, saguaro joven, con precio, como una tienda real), con su enlace en la barra; los
maceteros pasan a terracota, cilindro, hexagonal de terrazo con una fitonia y kokedama con una
cinta.

**`scripts/sitio.mjs`**: copia a la carpeta de publicación las páginas de `demo/` a las que la
página enlaza. `npm run sitio` deja `dist-sitio/gigante.html` junto a `sitio.html` y
`plantas.js`.

**Dos arreglos de costo en la librería**, los dos que dejaron anotados las pistas:

1. `leaves/build.ts`: una hoja de menos de 6 px de ancho (`NARROW_PX`) no lleva detalle aunque
   pase de 22 px de largo, salvo que tenga un dibujo (`pattern`) o un nervio de contraste de
   más de un píxel (`isDetailed`). Lo pidió la revisión de t3: los folíolos de palmera se
   dibujaban de a uno. Una palmera bajó de ~1,7 ms (medido por t3) a ~0,6 ms: cuatro palmeras
   en el lab, 2,4 ms de mediana, con 0 de 408 folíolos detallados por planta. La Sansevieria
   (bandas) y la cinta (franja crema) conservan el detalle; lo cubre una prueba.
2. `physics/leaves.ts` y `plant.ts`: las hojas a más de 160 px fuera de la ventana no aletean;
   siguen a su rama y pasan por `resolve`, así que siguen sin entrar en los divs. Lo pidieron
   t1, su revisión y la fusión 1 para el gigante.

**Documentación**: el `README.md` del proyecto (párrafo de entrada con lo que hay, fila de las
especies de interior en «Especies», los 60 genomas, la regla de las hojas angostas y de las
que no se ven, «Lo medido» con 315 pruebas, el paquete de 338 kB y las medidas de esta
integración, las páginas de la demo y la landing, cómo publicar con `gigante.html`,
«Archivos» y lo que dejó pendiente cada pista en «Lo que falta»), y `referencias/README.md`
(qué trae cada archivo, dónde terminó en el código y qué ideas quedaron sin hacer).

## Pruebas

`npm test`: **315 de 315** (eran 250). `npm run check`: limpio. `npm run sitio` y
`npm run tienda` compilan (paquete de 338,0 kB, 101,1 kB comprimido).

- `test/integracion.test.ts` (nuevo, 64 casos): las hojas fuera de la ventana no aletean con
  viento 1,2 (su giro queda en 0) y en la ventana sí; con una tarjeta que les baja encima,
  ninguna sonda entra aunque no se vean; las 61 funciones de especie que usa el vivero se
  exportan y crecen; hay 15 formas y 16 terminaciones.
- `test/leafgeom.test.ts`: **cambié una prueba existente.** Exigía `detailed === size >= 22`
  (con el umbral de 5 px para las carnosas); ahora agrega la regla de las hojas angostas, que
  es lo que cambió a propósito. Y un caso nuevo: folíolos de areca y kentia y hoja de sauce sin
  detalle; Monstera, Sansevieria y cinta con detalle.

## Medidas

Chrome sin pantalla (`agent-browser`), DPR 1, carga de la máquina 5–6. Mediana / p90 / máximo
de `stats().frameMs` en unos 3 s (`medir.js` de la fusión); el scroll es `scrollv.js`
(10 px por cuadro por toda la página, ida y vuelta, 8 s, penetración cada 20 cuadros) o
`scroll.js` (el del gigante, 18 px por cuadro, 5 s). Penetración: ramas / hojas / caídas.
Los ms son de una corrida por fila y valen como orden de magnitud.

| Página | Cuadro | Penetración |
|---|---|---|
| `index.html` (demo), mocha, 1440 | 3,4 / 4,7 / 8,6 ms (20 plantas, 8.575 nodos, 5.000 hojas) | 0 / 0 / 0 |
| demo, latte | 3,3 / 4,0 / 5,3 | 0 / 0 / 0 |
| demo compilada (`dist-sitio/index.html`), mocha | 3,3 / 4,0 / 7,1 | 0 / 0 / 0 |
| **vivero, las 65 plantas y los 17 maceteros, mocha, quieto** | 2,4–2,5 / 3,1–3,4 / 5,3–6,3 (103 plantas en el jardín) | 0 / 0 / 0 |
| vivero, mocha, scroll por toda la página (fuente y compilado) | 2,6–3,1 / 4,2–4,7 / 7,2–10,0 (p99 6,1–6,5) | 0 en todo el barrido |
| vivero, latte, quieto y con scroll (compilado) | 2,2 / 2,7 / 3,1; con scroll 3,0 / 5,1 / 9,9 (p99 7,3) | 0 / 0 / 0 |
| vivero solo cactus (47 plantas), latte | 0,6 / 1,0 / 2,5 | 0 / 0 / 0 |
| `tienda.html`, mocha y latte | 1,6 / 2,0–2,1 / 2,8–8,2 | 0 / 0 / 0, también barriendo de arriba abajo |
| `gigante.html`, secuoya, scroll (3 corridas) | 4,5–4,8 / 7,5–8,0 / 11–16 | 0 / 0 / 0 |
| `gigante.html` compilada, quieta arriba | 3,2 / 4,5 / 5,6 | 0 / 0 / 0 |
| lab, cuatro palmeras (kentia, areca) en urna y jardinera alta | 2,4 / 2,9 / 3,7–4,4 | 0 / 0 / 0 |
| A 390 px: demo (latte), vivero (latte, compilado, scroll), landing, gigante | 0,3 / 0,6; 0,3 / 0,4 (scroll 1,1 / 2,4 / 5,2); 0,9 / 1,2; 0,3 / 0,5 | 0 en todas; `scrollWidth` 390 en todas |

El máximo de 8–10 ms en el vivero con scroll son cuadros sueltos donde se pintan por primera
vez las imágenes de los maceteros y de los cactus que entran en la ventana; el p99 queda bajo
7,5.

**El gigante no mejoró en el número que importa.** Las hojas que no se ven dejan de aletear,
pero la copa de la secuoya ocupa la mitad de arriba de la página, que es donde está la
ventana casi siempre: medido quieto, el paso de las hojas cuesta 1,25 ms arriba, 1,41 al medio
y 0,85 abajo (sin la copa en la ventana). El p90 al hacer scroll sigue en 7,5–8 ms, como en las
fusiones. Lo caro al medio es dibujar las 6.000 hojas y la corteza, que ahí se ven todas.

Penetración: además de `penetration()` al final de cada medida, recorrí el vivero y la landing
de arriba abajo con `quien.js` (planta por planta, en qué sólido) en cada ventana: nada. En la
primera vuelta el vivero daba ramas 1,55 px y hojas 0,12 px: el cactus de Navidad colgado se
arqueaba hacia arriba y se metía en el gancho del que cuelga, y una cola de burro rozaba su
macetero. El gancho dejó de ser sólido (no hace falta para colgar) y lo colgado baja 28 px en
vez de 12; desde entonces, 0 en todos los barridos.

## Lo que vi (capturas en `notas/integracion/capturas/`)

Miré 14 imágenes; varias son hojas de contacto armadas con `hoja.sh` (scroll y pegado).

- `demo-secas-mocha.png`: la sección nueva. En la primera versión el riel quedaba sobre el
  saguaro y un brazo tocaba la cola de burro; lo corrí a la derecha, sobre el aloe y la
  Mammillaria. La tuna salía como una cadena recta con la semilla de la página: le fijé otra
  (`seed: 101`); sigue siendo más cadena que abanico (pendiente de t4).
- `vivero-catalogo-mocha*.png`: el catálogo entero. En la primera versión **las colgantes no
  aparecían**: su gancho usaba la clase `.riel`, que en la página tiene `margin-inline: 55% 4%`
  y lo dejaba de 0 px de ancho; quedaban colgadas en el borde derecho de la celda. Lo renombré
  `.gancho` (`vivero-colgantes.png`, `vivero-cerezo.png` para revisar la fila de los árboles).
- `vivero-suculentas-cactus-latte.png`: suculentas y cactus filtrados, en latte. El saguaro
  pasaba del techo de su celda: bajó a 0,52 de escala con `arms: 3` para que no pierda los
  brazos (bajo 150 px un saguaro no los tiene).
- `movil-390.png`, `movil-secas-latte.png`: la demo y el vivero a 390 px. El riel de la
  sección nueva tapaba el saguaro también en el teléfono; lo corrí sobre la columna de la
  echeveria.
- `tienda-secas-mocha-plantas-latte.png`: la landing con la sección nueva en mocha y los
  productos en latte (la Sansevieria en terrazo).
- `lab-palmeras.png`: las palmeras en lote se ven igual que antes a esa escala.
- `lab-opuntia.png`: seis tunas en terracota, para elegir la de la demo.

## Lo que queda

- **No publiqué nada.** `dist-sitio/` y `dist-tienda/` están listos. Para la página hay que
  publicar `sitio.html` con `plantas.js` y `gigante.html` adjuntos; no está probado que el
  enlace de vuelta de `gigante.html` (`./index.html`) funcione publicado.
- El p90 del gigante al hacer scroll por la copa (7,5–8 ms). Lo siguiente sería dibujar en lote
  más grueso las hojas chicas de la copa o bajar sus colores (la luz por altura de t2).
- El sauce del vivero se ve casi pelado a escala de catálogo (hojas de 1 px de ancho); no es
  nuevo.
- La primera vez que se elige «Todas» el vivero siembra 65 plantas en ~3 s (45 ms entre una
  y otra), como antes con 16.
- Lo pendiente de cada pista quedó resumido al final de «Lo que falta» del `README.md`.
- No toqué: los pecíolos de color de la roseta, la Tradescantia colgante, el contorno del gres
  moteado en tinta latte, el texto del gigante en el teléfono («su copa queda aquí arriba»).

Servidor de Vite (5311) y el servidor estático que usé para probar lo compilado, cerrados;
sesión de navegador `integracion` cerrada.
