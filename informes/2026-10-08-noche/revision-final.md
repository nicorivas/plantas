# Revisión final

8 de octubre de 2026, de 01:50 a 02:10. Repo `W/plantas`, rama `main`, sobre `6cbf440` (la
integración). Puerto 5312, sesión de navegador `revision-final`. Leí `ENCARGO.md` y
`integracion.md` antes de mirar. Commit de esta revisión: `40145e3`.

Medí con los scripts de la integración (`medir.js`, `scrollv.js`, `scroll.js`; copias en
`notas/revision-final/`), Chrome sin pantalla, DPR 1. Cuadro: mediana / p90 / máximo de
`stats().frameMs`. Penetración: ramas / hojas / caídas. Capturas en
`notas/revision-final/capturas/`; miré 17 imágenes, casi todas hojas de contacto.

## Los nueve pedidos

| # | Pedido | Veredicto | Evidencia |
|---|---|---|---|
| 1 | Troncos y ramas: más detalle, tamaños y ramaje realistas | **Cumplido, con matices** | 12 cortezas por especie (`render/bark.ts`): el abedul con lenticelas y marcas negras, el olivo retorcido y acanalado, el plátano a placas, la secuoya fibrosa con contrafuertes (`troncos-zoom.png`, `lab-arboles*.png`, `gigante-mocha-pagina.png`). Pie ensanchado, alometría del grosor y 12 árboles con nombre (roble, abedul, olivo, pino piñonero, ciprés, araucaria, quillay, peumo, plátano, haya, secuoya, fresno de montaña). El piñonero en sombrilla y la araucaria en pisos se reconocen de lejos. El matiz es que el roble, el quillay y la haya todavía se parecen: copas redondas con ramas largas y rectas en abanico. El olivo queda ralo. |
| 2 | Más colores de hoja según la planta | **Cumplido** | Herbario con 24 genomas nuevos (`herbario-mocha.png`): cada uno con su rango (verde oscuro del gomero y la ZZ, lima del pothos neón, glauco del eucalipto, plateado de la orbifolia), brotes rosados o bronce que se oscurecen con la edad, envés morado (maranta, begonia, alocasia). En el vivero y en la demo se ve en planta. |
| 3 | Venas de color contrastante | **Cumplido** | Mismo herbario: fitonia blanca y roja, maranta en espina de pescado roja, Alocasia «Frydek» y anthurium de nervio blanco, «Birkin» en rayas crema, caladio rosado de borde verde, begonia rex de nervio oscuro. Jerarquía de nervio central, secundarias y reticulado en las grandes. |
| 4 | Árboles gigantes, más de una pantalla | **Cumplido; el costo, al borde** | `gigante.html`: la secuoya mide 2.319 px a 1440 de ancho y 3.090 px a 390 (página de 2.528 y 4.238 px). Penetración 0 / 0 / 0 quieta y con scroll. El cuadro quieto arriba da 3,0 / 4,1 / 5,3 ms, pero con scroll da **4,9 / 7,8 / 13,6 ms** (n = 197 en 5 s): el p90 roza el tope de 8 ms. El fresno de montaña con scroll da 1,1 / 2,8 / 3,7. |
| 5 | Tallos con curvaturas hermosas | **Cumplido, discreto** | Curva elástica en pecíolos, frondas y varas (`species/elastica.ts`). Se ve sobre todo en las frondas de areca y kentia, en la vara de la orquídea y en las colgantes (`lab-interior-zoom.png`, `vivero-mocha.png`). Las erguidas siguen erguidas: la calathea y la Strelitzia, casi derechas. No hay ninguna curva que llame la atención por sí sola: es corrección, no espectáculo. |
| 6 | Cactus | **Cumplido** | 9 especies (saguaro, quisco, viejito, barril dorado, Mammillaria, Copiapoa, tuna, Euphorbia trigona, cactus de Navidad) con costillas, areolas, espinas y flores (`lab-cactus-latte.png`). En la demo, en el vivero y en la landing. Seis en terracota cuestan 0,2 / 0,3 ms. |
| 7 | Suculentas | **Cumplido** | 9 especies (echeveria, aloe, haworthia, cooperi, agave, jade, cola de burro, collar de perlas, Lithops) con la hoja carnosa, pruina y puntas rojizas (`lab-suculentas-zoom.png`). Las colgantes van del riel en la demo. A escala de catálogo son chicas: la echeveria y los Lithops se leen poco. |
| 8 | Más variedad de todo | **Cumplido** | Vivero con 65 plantas (eran 16), 15 formas de macetero (eran 6) y 16 terminaciones (eran 6), 60 genomas de hoja (`vivero-mocha.png`), 315 pruebas (eran 65). |
| 9 | Referencias como inspiración | **Cumplido** | `referencias/`: cuatro archivos de 299 a 311 líneas con 162 URLs y un `README.md` que dice qué tomó cada pista y qué quedó sin hacer. Las pistas citan forma y color en sus informes. |

## Lo medido en esta revisión

| Página | Cuadro (ms) | Penetración |
|---|---|---|
| demo, mocha, arriba | 3,4 / 4,9 / 7,9 (20 plantas, 8.575 nodos) | 0 / 0 / 0 |
| demo, latte, arriba | 3,4 / 4,3 / 7,3 | 0 / 0 / 0 |
| demo, scroll por toda la página | 3,0 / 4,8 / máx. 11,5 (p99 7,4) | 0 en el barrido |
| demo, la escena del abedul en la ventana, con y sin la corteza nueva | 4,2 / 4,9–6,1 con abedul; 4,1–4,7 / 6,0–7,3 con la de omisión | 0 / 0 / 0 |
| vivero, las 65, mocha, quieto | 2,4 / 3,4 / 5,1 (103 plantas) | 0 / 0 / 0 |
| vivero, scroll por toda la página | 3,0 / 4,8 / máx. 9,7 (p99 6,9) | 0 en el barrido |
| landing, mocha y latte | 1,6–1,7 / 2,1–2,4 / 2,6–4,3 | 0 / 0 / 0 |
| landing, scroll | 1,5 / 3,1 / máx. 10,8 (p99 4,5) | 0 en el barrido |
| gigante, secuoya, quieto / scroll | 3,0 / 4,1 / 5,3; scroll 4,9 / 7,8 / 13,6 | 0 / 0 / 0 |
| gigante, fresno, scroll | 1,1 / 2,8 / 3,7 | 0 / 0 / 0 |
| lab, roble, abedul, olivo, plátano | 4,2 / 5,0 / 8,2 | 0 / 0 / 0 |
| lab, piñonero, araucaria, quillay, haya | 4,4 / 6,1 / 10,3 | 0 / 0 / 0 |
| lab, seis cactus, latte | 0,2 / 0,3 / 4,4 | 0 / 0 / 0 |
| lab, seis suculentas en maceta | 1,3 / 1,5 / 3,6 | 0 / 0 / 0 |
| lab, seis de interior nuevas, latte | 1,2 / 1,5 / 2,7 | 0 / 0 / 0 |
| A 390 px: demo, vivero, gigante, landing | 0,9 / 1,2; 0,3 / 0,9; 0,3 / 0,6; 0,7 / 1,0 | 0 en todas; `scrollWidth` 390 en todas |

`npm test`: 315 de 315. `npm run check`: limpio. `npm run sitio` y `npm run tienda` compilan, y
`dist-sitio/gigante.html` lleva el texto corregido.

## Lo que se rompió de antes

No encontré nada roto. Revisé lo que Nico ya había corregido:

- **El puntero:** `pointerForce` y `BRANCH_POINTER` no cambiaron desde `base` (`git diff`).
- **Las matas:** las especies nuevas de follaje reparten sus brotes en la tierra (`shoots`,
  `width` en `species/foliage.ts`). En el vivero se ven en mata.
- **Los tallos doblados:** la calathea de la demo, del vivero y de la landing sigue casi
  derecha.
- **Las ramas que bordean una pared:** en el gigante las ramas llegan al borde de la columna
  de texto y caen o suben; no vi ninguna que corra pegada a la columna.
- La penetración dio 0 en todas las páginas, quietas y con scroll.

En la primera hoja de contacto del vivero, las celdas de maceteros de una ventana mostraban
otras plantas. Con 5 s de espera, y también a 0,5 s después de un scroll, se ven bien: lo
atribuyo a la captura de esa pasada y no lo pude reproducir.

## Lo que arreglé (commit `40145e3`)

1. **El árbol de «Arrastra el contenido» no mostraba la corteza nueva.** Es el segundo árbol
   que ve Nico, tiene hoja de abedul y llevaba la corteza de omisión (roble). Le puse
   `bark: "birch"`: tronco blanco con lenticelas y la base oscura. Se ve bien en los dos temas
   (`escena-abedul.png`), el cuadro no cambia (comparé las dos versiones, dos corridas cada
   una) y la penetración sigue en 0. El arce de la portada lo dejé como estaba.
2. **El texto del gigante mentía en el teléfono.** Decía «su copa queda aquí arriba», pero a
   390 px la copa empieza a 1.090 px, debajo del primer párrafo. Ahora dice «su copa queda en
   la parte de arriba de la página y su pie, a varias pantallas de distancia», que es cierto
   en los dos anchos. Lo había dejado anotado la integración.

## Lo que queda

- **El cuadro del gigante con scroll** (p90 7,8 ms, picos de 13 ms al pasar por la copa). Es
  lo único que roza el presupuesto. Lo siguiente sería dibujar en lote las hojas chicas de
  la copa o simplificar las que están lejos del centro de la ventana.
- **Picos sueltos de 10 a 12 ms** al hacer scroll por la demo, el vivero y la landing. Pasan
  cuando se pintan por primera vez los sprites de maceteros, cactus y corteza que entran en
  la ventana. El p99 queda bajo 7,5.
- **Roble, quillay y haya se parecen.** Tienen la misma copa redonda con ramas rectas en
  abanico. Para que el ramaje deje de verse como una sola especie falta repartir la luz por
  rama (Palubicki 2009): ramas de roble tortuosas y horizontales, haya de ramas finas que
  suben. El olivo queda ralo.
- **Las suculentas son chicas a escala de catálogo** (echeveria, Lithops) y la tuna de la demo
  es más cadena que abanico.
- **Las curvas son correctas pero discretas.** Si Nico quería ver tallos hermosos, falta una
  pieza que los luzca: una vara floral larga o una enredadera colgante en arco en la demo.
- **El lab y el herbario no siguen el tema del sistema:** el tema se elige con `&tema=latte`
  (es así por diseño, pero sorprende si se abren con el sistema en claro).
- Lo que dejó cada pista sigue en «Lo que falta» del `README.md` y no lo repito aquí.
- No publiqué nada. El original `~/Life/nico/proyectos/plantas` no se tocó.

Servidor de Vite (5312) y sesión de navegador `revision-final` cerrados al terminar.
