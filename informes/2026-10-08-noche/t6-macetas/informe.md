# t6-macetas: informe

Rama `t6-macetas`. Toqué solo lo mío: `src/pot.ts`, `test/pots.test.ts`, la sección de
maceteros de `src/render/palette.ts`, una línea nueva en `src/index.ts`, la sección «Maceteros»
del README (más tres filas en «Lo medido» y una en «Archivos») y una página nueva mía,
`demo/macetas.html` + `demo/macetas.ts`. No toqué `species/`, `leaves/`, `plant.ts`,
`garden.ts`, `render/canvas.ts` ni `lab.ts`.

## Qué hice

**9 formas nuevas** (el encargo pedía al menos 6): `hex`, `fluted`, `urn`, `tall`, `bonsai`,
`kokedama`, `crate`, `selfwater` y `globe`.

**10 terminaciones nuevas** (pedía al menos 6): `reactive`, `speckled`, `concrete`,
`matteblack`, `terrazzo`, `copper`, `painted` (rayas o lunares, a la suerte), `dipped`, y dos que
pedían las formas: `moss` (la kokedama) y `glass` (la esfera, que en cualquier forma deja ver la
tierra por capas). Cualquier forma acepta cualquier terminación.

Se respetan las reglas de hoy: el borde de arriba de la caja es la tierra, el macetero es una
sola caja sólida y se pinta una vez como imagen (lo que se dibuja sobre la tierra, como la cúpula
de la esfera o la boca, entra en la imagen por `potExtent`, que ahora usa `g.cap`).

Cómo está armado, en `pot.ts`:

- `PotGeom` suma `mouth` (elipse, hexágono, rectángulo, cúpula o esfera), `cap` (cuánto se
  dibuja sobre la tierra), tres variantes de forma (`faceOn`, `square`, `lip`) y `more`, con el
  detalle de lo nuevo (chorros, manchas, fragmentos, rayas, lunares, el baño, el hilo…). Todo
  se decide una vez con el azar del macetero.
- `buildPot`: los perfiles nuevos en `halfAt`; la urna con un perfil por puntos con tangentes
  suaves (`profile`). Las formas de siempre gastan el azar en el mismo orden que antes: **las 6
  formas × 6 terminaciones salen idénticas a las de `base`** (geometría, colores y extensión,
  396 combinaciones con 11 semillas; lo comprobé con una prueba temporal contra el `pot.ts` de
  `base`, que no dejé en el repo porque importaba un archivo copiado).
- `paintPot` separa la boca en `mouth()`, el relieve bajo el esmalte en `shapeUnder()` (guirnalda
  de la urna, anillos de la jardinera alta), el material en `paintMaterial()`, lo que va encima
  en `shapeOver()` (tablas del cajón, visor del autorriego, aristas del hexágono), el volumen en
  `shade()` (caras planas del hexágono y de las cajas, canales cóncavos, negro mate a la mitad de
  contraste, segundo reflejo del cobre), el hilo en `twine()` y el vidrio en `paintGlass()`. El
  pie sin esmaltar quedó en `glazeFoot()`, compartido con la cerámica (mismo dibujo que antes).
- Colores: `potColors` suma `second`, `third`, `chips`, `water` y `dish`. Los tonos nuevos van
  como claves extra de `pots` en mocha y latte (`reactive`, `reactiveRun`, `chipRed`…), porque
  el tipo `Palette` vive en `species/types.ts`, que no es mío. `potTone(p, nombre)` los busca y,
  si la paleta no los trae (una propia, `monochrome`), los deriva de los seis de siempre.
- Colgadas, la kokedama y la esfera no llevan red de macramé ni plato: cuelgan de las tres
  cuerdas que ya dibuja `canvas.ts` (en la esfera se leen como una cuna).
- `POT_SHAPES` y `POT_FINISHES` exportados (línea propia en `index.ts`) para el vivero.

## Qué tomé de cada referencia

De `referencias/especies-y-maceteros.md`, parte 2:

| Qué | De dónde |
|---|---|
| Hexágono: tres franjas de 1/4, 1/2, 1/4 con una cara de frente, dos de 1/2 con una arista; base a 0,8 de la boca | tabla de formas, «Geometría» |
| Acanalado: los canales cóncavos con la luz al revés, más angostos hacia el borde (ancho ∝ coseno); el labio ondulado | Vitruvio IV.3–4 (vía la referencia) |
| Urna de Anduze: labio enrollado de 0,08 H, panza en el tercio de arriba, pie de 0,12 H y 0,45 W, guirnalda y medallón, bandas | authenticprovence.com |
| Jardinera alta 1,2–2 H/W, boca acanalada de Guhl/Eternit | 1stdibs (Guhl) |
| Bandeja de bonsái: alto 0,15–0,3 del ancho, dos pies de nube de perfil, labio afuera o canto redondo, sin esmaltar parda | bonsaiempire.com |
| Kokedama: bola de 1,0–1,3 veces la mata, hilo en direcciones cruzadas y por debajo, grumos de musgo en el borde, sobre plato bajo o colgada | dennis7dees.com, ourwayoflife.co.nz |
| Cajón: tablas de pallet de 4,5–6,6 veces su grosor, rendijas de 2–4 px, listones, clavos, sello | mecalux (EPAL) |
| Autorriego: maceta adentro, depósito abajo, visor del nivel, boca de llenado | patente US4171593 |
| Esfera de vidrio: contorno fino, reflejo en arco, la tierra vista por dentro con su línea | waitrosegarden.com |
| Reactivo: el quiebre (claro donde el esmalte es delgado: labio, aristas), chorros que paran antes del pie sin esmaltar, más gruesos y claros en la punta; colores del azul | digitalfire.com (reactive, breaking glaze) |
| Gres moteado: manganeso de 0,5–1 px parejo, alguno de 1,5, hierro que florece con halo | digitalfire.com (manganese, reduction speckle) |
| Concreto: poros de hasta 4 px, humedad, junta del molde | giatecscientific.com (ACI 347) |
| Negro mate: sin especular, menos contraste, filo más claro en el labio, no más oscuro que el fondo de mocha | digitalfire.com (matte glaze) |
| Terrazo: chips por tamiz NTMA (0,8–2,4 px estándar, 2,4–4,8 veneciano), 25–45 % de cobertura (usé 32 %), 3–6 lados; los cinco colores | ncterrazzo.com, tmsupply.com |
| Cobre: tenorita parda, verdín que chorrea desde el labio y se junta abajo, aristas cobrizas | ACS (Estatua de la Libertad) |
| Pintado: rayas a mano de 2–5 px desparejas, lunares en tresbolillo que se achican hacia la silueta | observación de la referencia |
| Sumergido: pie crudo, línea inclinada y ondulada, gotas de 2–6 px, un segundo baño con otro tono donde se superpone | seattlepotterysupply.com, LibreTexts |

Me aparté de la referencia en tres colores, mirando: el cobre de mocha (`#f5ac94`, rosado, se
leía como barro) pasó a `#b77a5f`, y el de latte a `#b8653f`; el reactivo de latte (`#2e5ec4`,
muy saturado sobre fondo claro) a `#5070ae`; el ocre del terrazo de mocha (`#f9cf9f`) a
`#e8c49c`. Y las motas de hierro del gres, que al principio salieron rosadas, toman el pardo del
barro de la paleta.

## Pruebas

`npm test`: **71 pruebas, todas verdes** (eran 65; ninguna existente cambió). `npm run check`
limpio. `npm run build` compila. Las seis nuevas, en `test/pots.test.ts`:

1. Cada forma nueva se apoya sobre su elemento (con plato o patas) y cuelga a `hang` px.
2. La silueta cabe en la caja, es finita y sale igual con la misma semilla (9 formas × 8 semillas).
3. **Todo lo que se pinta cabe en la imagen que reserva `potExtent`**: las 15 formas × 16
   terminaciones, apoyadas y colgadas, con un lienzo de mentira que anota cada punto con su
   transformación y respeta los recortes. Comprobé que atrapa errores: achicando a propósito la
   reserva de la esfera, falla.
4. Colores hex válidos en mocha, latte y `monochrome`; cada terminación nueva con su color; un
   `color` propio arrastra los tonos segundos.
5. En cada forma nueva la planta nace de la tierra y ningún nodo entra al macetero ni a la
   tarjeta, también tras 240 pasos de viento fuerte.
6. Una hoja que cae se apoya en el borde de arriba de cada forma nueva (a menos de 4 px), sin penetrar.

## Medidas (Chrome sin pantalla, `agent-browser`, 1440 × 900, mediana de 60 cuadros)

| Página | Cuadro (mediana / p90) | Penetración |
|---|---|---|
| `macetas.html` (15 formas, mocha) | 2,1–2,4 / 3,3–3,9 ms | 0 / 0 / 0 |
| `macetas.html?ver=terminaciones` (16, mocha y latte) | 1,6–2,3 / 3,1–3,4 ms | 0 / 0 / 0 |
| `macetas.html?…&colgar=1` (8 colgadas) | 1,1 / 2,4 ms | 0 / 0 / 0 |
| `lab.html` con seis formas nuevas | 0,8 / 1,9 ms | 0 / 0 / 0 |
| `index.html` (la demo, sin cambios míos) | 3,3 / 4,7 ms | 0 / 0 / 0 |
| `index.html#vivero` (37 plantas) | 1,1 / 2,4 ms | 0 / 0 / 0 |

(Penetración: ramas / hojas / caídas.) Lo nuevo no cuesta por cuadro: se pinta una vez. El
paquete pasa de 141,7 kB a 171,0 kB (de 44,0 a 51,7 kB comprimido): `pot.ts` creció de 555 a
1.305 líneas.

## Capturas (`capturas/`)

- Antes: `antes-lab-mocha.png` (las seis formas de siempre en el lab).
- Después: `despues-lab-mocha.png` (el mismo lab con seis formas nuevas),
  `despues-formas-mocha.png`, `despues-terminaciones-mocha.png`,
  `despues-terminaciones-latte.png`.
- Detalle ampliado (recortes ×3–4): `formas-detalle-v1.png`, `terminaciones-mocha-v1.png`
  (el cobre todavía con las manchas duras, antes del arreglo), `terminaciones-latte-v1.png`,
  `formas-latte-semilla2.png` (otras variantes: bandeja con labio, sumergido con segundo baño,
  jardinera redonda), `colgados-detalle.png`, `retoques-latte.png` (el musgo más fino y el
  reactivo de latte más suave).

## Para la integración

- El vivero (`demo/index.html`) todavía lista solo las 6 formas y 6 terminaciones, con sus
  tamaños en `TAM`. Los tamaños por omisión de las nuevas están en `DEFAULTS` de `pot.ts`;
  `POT_SHAPES` y `POT_FINISHES` sirven para los catálogos. Parejas que propone la referencia:
  bonsái en bandeja (cuando t1 tenga el bonsái), kokedama con helecho o cinta, esfera con una
  cinta joven o una pilea, reactivo o terrazo para sansevieria y ZZ, cobre para kentia y ave del
  paraíso, jardinera alta de concreto para el olivo.
- El README dice «65 pruebas» en «Lo medido»: no lo cambié para no chocar con las otras ramas.

## Pendiente

- Lo sólido es una caja: en la kokedama y la esfera (más anchas al medio que en la tierra) una
  hoja que cae y se apoya en una esquina de la caja queda unos px en el aire, fuera de la bola.
  Arreglarlo pide que un macetero aporte más de una caja, y eso toca `plant.ts` y `garden.ts`.
- La cúpula de la esfera se pinta detrás de la planta (el macetero va antes que la planta en
  `garden.ts`), así que lo que crece adentro se ve delante del vidrio. Con el vidrio casi
  transparente se lee bien, pero un frente de vidrio de verdad pediría pintar el macetero en
  dos capas.
- El estilo `ink` de `canvas.ts` dibuja el contorno con `half`: sirve para las formas nuevas,
  pero no dibuja la cúpula de la esfera ni la de la kokedama.
- No hay bonsái que plantar en la bandeja todavía (es de t1); en la página uso un árbol chico.
