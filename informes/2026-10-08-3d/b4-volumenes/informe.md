# b4-volumenes: maceteros, cactus y suculentas en 3D

Las tres familias quedaron en 3D. Antes, en la base, los cactus iban enteros al respaldo 2D:
`fallback` daba 14 en `cactus.html`. Los maceteros eran cuerpos de revolución de un color, sin
boca. Las suculentas eran tarjetas planas con el dibujo 2D encima. Ahora:

- **Cactus**: cuerpo con costillas en estrella, areolas, lana, espinas y pelo por instancias.
  Los brazos salen en azimut, las hijas de una mata quedan delante y detrás, las paletas de tuna
  tienen distintos ángulos y las flores abren en embudo.
- **Maceteros**: las 15 formas con sus 16 terminaciones (la piel del 2D con luz real). La boca y
  la tierra se ven, los esmaltes y el cobre brillan, el acanalado tiene canales de verdad, la
  kokedama es una bola entera, el vidrio es transparente con las capas adentro y el colgado lleva
  red, nudo y borla.
- **Suculentas**: hojas carnosas con grosor y rosetas que son un volumen en ángulo áureo. El jade
  tiene pares decusados, las colas y las perlas giran alrededor del hilo y los Lithops tienen
  fondo.

`penetration()` da 0 en todas las páginas, quieta y con scroll. `npm test` pasa (380 pruebas, 16
nuevas en tres archivos) y `npm run check` también. Hice tres avisos a Plants, uno por familia.
Hay tres commits, uno por familia, sobre lo que había dejado la pausa del 8-oct.

Medí en el M2 con la GPU real (`ANGLE Metal Renderer: Apple M2`), a 1440 × 900 y DPR 1, mientras
corrían los vite de las vitrinas b1–b3 (carga de la máquina 6–7). Leí 17 imágenes, todas en hojas
de contacto.

## Lo que había de la pausa y qué conservé

El intento anterior dejó un commit (`45c588a`, «en curso, pausado…») con `body3d.ts`,
`bodies.ts`, `rigid.ts`, el registro en `builtin.ts` y los cambios de `cactus.ts`. No estaba
probado. Compilaba, tenía 3 pruebas en rojo y en el navegador ya dibujaba cactus creíbles. **Lo
conservé entero.** El plan de `plan.md` era bueno y lo seguí en el orden que proponía. Sobre ese
trabajo corregí cinco cosas:

1. **Costaba demasiada GPU**: 5,9 ms en `cactus.html`, contra 1,7 de la base con respaldo 2D.
   Cada esfera de lana tenía 120 triángulos (10 × 7 segmentos) y el cuerpo llevaba un anillo
   cada 1,5 px con hasta 168 vértices alrededor. Con la escena desarmada por partes vi que la
   pasada de sombras sola pesaba 1,9 ms. Hice tres cambios:
   - Los anillos van cada `ancho/5` px (entre 1,5 y 4; en la trigona, seis por segmento).
   - Cada costilla lleva de 4 a 6 vértices alrededor, y nunca más de uno cada 0,8 px de perímetro.
   - Las esferas bajan a 8 × 5 segmentos. Las de menos de 2 px son «puntos» de 6 × 3 que no dan
     sombra, porque una sombra de 1 px no se ve en la pared.

   Así la GPU quedó en 4,1 ms.
2. **Las espinas se veían grises.** La cinta quedaba de espaldas a la cámara. Como tiene dos
   caras, three le daba vuelta la normal y la dejaba sin sol. Ahora el ancho va en `z × eje` y la
   cara mira a quien mira. Además la normal se inclina hacia el sol (una espina es fina y deja
   pasar luz), el ancho mínimo es 0,7 px y la punta se afina menos. Con eso el viejito volvió a
   ser blanco y el barril dorado.
3. **La unión de las paletas** estaba a la profundidad de la hija. Así apuntaba hacia quien mira,
   y una unión así no se puede mecer de lado (el viento la gira sobre y). Ahora la unión queda a
   la profundidad de la madre y el salto en z lo hace la paleta. Esto además la pega a la madre.
4. **La Schlumbergera quedó rígida.** Encontré algo que no es de mi pista: para la misma cadena,
   el doblado 3D de `physics/bend.ts` cede ~0,6 de lo que cede el camino plano. Una cadena plana
   se desvió 7,0 px y la misma con z un poco distinto, 4,2. Lo compensé en la especie
   (`bend` 0,22 → 0,35) y dejo el hallazgo para la base o la fusión.
5. **Las pruebas.** Actualicé la del registro (el cactus ya tiene dibujo) y la de los brazos (la
   distancia del brazo al tallo se mide en x y z, porque el brazo sale en azimut).

## Decisiones y su porqué

**Cactus.** Cada parte es rígida, como en 2D: un tallo, un brazo, una paleta o un eslabón se
arman una vez y en cada cuadro solo giran con la cuerda de su eje y crecen desde su base, con una
textura de partes que lee el sombreador. Así la malla no se reconstruye nunca y la CPU de
`cactus.html` sigue en 2,2 ms. La sección es la estrella de `arquitectura-3d.md` §8. Los valles
llevan oclusión pintada por vértice: ahí la luz entra menos.

**Maceteros: la piel es el dibujo del 2D.** Agregué a `pot.ts` la función `paintPotSkin`, que es
`paintPot` sin las franjas de luz y sin la boca. La piel se proyecta de frente sobre el cuerpo de
revolución (u, v son la x y la y del vértice en el dibujo), así que las 16 terminaciones
(esmalte reactivo, moteado, terrazo, cobre con pátina, tablas, mimbre, concreto…) salen idénticas
a las del 2D sin repetir ni una línea de su dibujo, y la luz la pone la escena. Lo de atrás repite
lo de adelante, pero no se ve.

**La boca a la vista.** La cámara mira de frente, así que una boca horizontal se ve de canto: era
el «sin boca» de la base. El 2D la dibuja como una elipse, como si se mirara un poco desde arriba.
Aquí deformo el macetero de la misma manera: `y' = y + k·z·(1 − y/H)`, con `k = ry/radio`. Lo de
adelante baja, lo de atrás sube y el fondo queda apoyado en su repisa. No inclino el macetero
porque eso movía el fondo hacia la pared y sacaba el pie de la repisa. Las normales van con la
inversa transpuesta.

La tierra está apenas bajo el borde y se inclina hacia atrás 0,6 de lo mismo. La razón: una planta
nace en y = 0 a cualquier profundidad, y sobre una tierra plana las de adelante se verían flotando
hasta 1,3·ry px. Con la inclinación su elipse se ve más angosta que la del borde y nada flota más
de ~0,4·ry.

**El brillo** es un Blinn hacia la cámara (la vista es +z porque es ortográfica), sumado a Lambert
con `withSun`, en los esmaltes (0,4–0,5), el cobre (0,7, del color de la piel, como metal) y un
poco en la piedra. **El vidrio** es una cáscara aparte, transparente y sin escribir profundidad:
casi invisible de frente (7 %) y más opaco en el canto (Fresnel). No da sombra. Adentro lleva la
tierra por capas, con la piel de `paintGlassInside` (separé esa parte de `paintGlass`). **El
acanalado** lleva 22 canales en la geometría, con su normal, porque en 2D los canales eran solo
franjas de luz. **La kokedama** es una bola entera: la cúpula del 2D cierra arriba.

**Suculentas: la pose de verdad y el grosor en la malla.** La especie ya calculaba la dirección 3D
de cada hoja (azimut n·137,5° y elevación) y la proyectaba. Ahora la da con `leafPose` y el largo
real, y la física hace el resto (la orientación de cada cuadro sale de `LeafModel`). Detalles:

- Una hoja que pasaría detrás de la pared se abre hacia el costado (`keepFront`).
- Los hijuelos nacen a su profundidad.
- Las especies declaran `depth` para que la roseta quepa delante de la pared.

La hoja (`succulent3d.ts`) es una malla por instancias: la silueta del genoma (`profile` y
`aspect`) a lo largo, una sección con la cara de arriba casi plana (una canaleta leve) y la quilla
abajo, y un grosor de `thick` veces el ancho. Las de grosor ≥ 0,7 son redondas (perla, cola de
burro, Lithops). Los acentos van en el sombreador según la posición en la hoja:

- pruina, más densa abajo y en la base;
- punta roja, más en las viejas;
- borde rojo del jade;
- ventana en la punta (cooperi), en media luna (perla) o arriba (Lithops);
- bandas blancas en la quilla de la Haworthia;
- manchas del aloe.

Los tallos, la vara floral y las flores siguen con el dibujo de omisión, al que le paso la planta
sin hojas. Así el cuerpo carnoso no duplica nada y no toqué `plant3d.ts`.

**El 2D de las suculentas con pose.** El dibujo 2D proyecta la pose, así que una hoja de canto se
ve como un hilo. Antes la especie agrandaba el ancho de esas hojas para que se viera su grosor.
Probé a mantenerlo (`fit2D`), pero el ancho también es el de las sondas de la física: con hasta
6 veces el ancho, una tarjeta que baja sobre la echeveria o el agave dejaba hojas entrando hasta
14 px, y con 1,3 veces todavía 0,2 px en dos semillas. Con 1 (nunca más ancho que el genoma) la
prueba pasa en todas las semillas. Queda así: **en 2D las rosetas se ven más espinudas que antes**
(es el respaldo; el 3D no usa ese ancho porque dibuja el grosor). De paso vi que el aloe y la
cooperi ya fallaban esa prueba en el 2D original, con 5 y 1 px, en todas las semillas que probé.
La prueba solo cubre echeveria y agave.

## Qué tomé de cada referencia

- `arquitectura-3d.md` §8: la sección en estrella `r(θ) = R·(1 − d·(1 − |cos(Nθ/2)|^q))`, `q` según
  la hondura de las costillas, la torsión y los brazos en azimut (los que vienen hacia quien mira
  se ven cortos).
- `arquitectura-3d.md` §6 y `cactus-y-suculentas.md` §4: la roseta en espiral áurea deja de
  proyectarse y pasa a ser la geometría. Cara de arriba plana, quilla abajo y el canto que agarra
  la luz. Las de atrás muestran la cara, las de adelante la quilla y las de los costados el canto,
  y eso ahora lo hace la luz.
- `cactus-y-suculentas.md` §5: los tonos de la pruina, la punta, el borde del jade y las ventanas,
  los mismos del 2D (`fleshTone`).
- `especies-y-maceteros.md` y el 2D de `pot.ts`: las terminaciones son las del 2D. No inventé
  ninguna; solo saqué la luz pintada.
- `render-3d.md` §1 y `ARQUITECTURA-3D.md` §6: todo Lambert pasa por `withSun` y lo que se mueve en
  el sombreador lleva su `customDepthMaterial` (cuerpo, esferas, pétalos y hojas carnosas).

## Medidas

CPU = `frameMs`; GPU = consulta de tiempo. Mediana / p90 de 4 s cuadro a cuadro
(`revision-base/medir/muestra-scroll.js`). La penetración se midió cada 4 cuadros.

| Página | Antes (base): CPU · GPU · llamadas | Ahora: CPU · GPU · llamadas | Penetración |
|---|---|---|---|
| `cactus.html` | 0,8 · 1,7 · 31 (14 plantas en respaldo 2D) | 2,2 / 3,1 · 4,1 / 4,4 · 127 (0 en respaldo) | 0 |
| `cactus.html`, el intento pausado | — | 1,1 · 5,9 · 122 | 0 |
| `macetas.html?ver=terminaciones` | 2,1 · 1,8 · 112 (formas) | 1,8 / 3,3 · 2,1 / 2,4 · 104 | 0 |
| `suculentas.html` | 1,1 · 1,8 · 70 | 1,7 / 2,9 · 2,4 / 2,6 · 74 | 0 |
| `suculentas.html?colgar=1` | — | 1,9 / 3,3 · 2,3 / 2,5 · 46 | 0 |
| Demo, scroll 1.200 px | (revisión: 4,0–4,3 / 7,5–8,9 · 2,1–2,5) | 3,6 / 6,7 · 2,5 / 2,6 | 0 |
| Vivero | (revisión: 1,5 / 3,0 · 1,6) | 1,5 / 3,3 · 1,6 / 1,7 · 108 | 0 |
| Landing, scroll 2.500 px | (revisión: 1,2 / 2,0 · 1,5) | 1,3 / 2,6 · 1,5 / 1,7 · 58 | 0 |

- En el «antes» de los cactus la CPU no incluye el dibujo 2D del respaldo en su lienzo. Hoy la
  página entera dibuja en 3D.
- **El costo de `cactus.html` es la GPU**: 14 cactus, muchos grandes y con miles de espinas.
  Desarmado por partes: cuerpo 1,3 ms, esferas 0,5, espinas 0,4, sombras ~1,6. Todo cabe en el
  cuadro. Hay un pendiente para bajarlo si hace falta.
- **No medí a DPR 2**: el navegador de prueba no tomó la escala del viewport. La revisión de la
  base vio que la GPU se duplica a DPR 2, y en `cactus.html` eso serían ~8 ms.

## Antes y después

- `capturas/cactus-antes-despues.jpg`: el suelo de `cactus.html` antes (respaldo 2D) y después, en
  mocha y latte, y de cerca quisco, viejito, barril y mammillaria en 2D y 3D (latte).
- `capturas/macetas-antes-despues.jpg`: las 15 formas antes y después en los dos temas, y de cerca
  terracota, acanalado, urna reactiva, esfera de vidrio y kokedama en 2D y 3D.
- `capturas/suculentas-antes-despues.jpg`: la página antes y después; de cerca echeveria, aloe,
  cooperi y agave (2D antes contra 3D), y jade, cola de burro, perlas y Lithops.

## Archivos

- **Míos**:
  - `src/render3d/body3d.ts` (el armado puro del cactus) y `bodies.ts` (el dibujo): del intento
    pausado, con los arreglos.
  - `src/render3d/rigid.ts`: las partes rígidas y sus materiales.
  - `src/render3d/pots3d.ts`: la silueta, la piel, la boca, la cáscara de vidrio y los canales.
  - `src/render3d/potmesh.ts` (nuevo): el dibujo del macetero.
  - `src/render3d/succulent3d.ts` (nuevo).
  - `src/pot.ts`: `paintPotSkin`, `paintSoilTop` y `paintGlassInside`.
  - `src/species/cactus.ts` y `src/species/succulent.ts`.
  - `demo/macetas.ts`: `&escala=N` para mirar de cerca.
- **Ajenos, con la edición mínima**:
  - `src/render3d/builtin.ts`: registra el cactus y las suculentas, y el macetero ahora viene de
    `potmesh.ts`.
  - `src/index.ts`: una línea, `resolvePot`.
- **Pruebas nuevas**: `test/cuerpos3d.test.ts`, `test/macetas3d.test.ts` y
  `test/suculentas3d.test.ts`. Ajusté `test/cactus.test.ts` y `test/render3d.test.ts` (una
  prueba cada uno).
- Sin tocar: `plant3d.ts`, `leaves3d.ts`, `materials.ts`, `renderer3d.ts`, `bend.ts`.
  `ARQUITECTURA-3D.md` §5 y §8 todavía dicen que los cactus van al 2D y que las terminaciones
  faltan. Es de la integración ponerlo al día; lo que hay que decir está aquí arriba.

## Pendientes

- **El doblado 3D cede menos que el plano** (`physics/bend.ts`): ~0,6 para la misma cadena. Lo
  compensé en la Schlumbergera; puede afectar a cualquier especie que pase del camino plano al 3D.
  Es de la base o de la fusión.
- **El 2D de las suculentas** quedó más espinudo, por lo de arriba. Si importa, la salida es que
  el dibujo 2D de una hoja carnosa tenga un ancho mínimo propio, por su grosor, sin tocar las
  sondas. Eso es de `render/canvas.ts` o de `physics/leaves.ts` (`project`).
- **La GPU de `cactus.html`** (4,1 ms a DPR 1). Si hace falta bajarla: espinas como líneas en vez
  de cintas en los cactus chicos, sombras solo del cuerpo, o menos areolas visibles en los de
  lejos.
- **La sombra del macetero colgado** cae ancha en la pared (la jardinera colgada se ve con una
  mancha grande). Es la luz de la base (`toShadow`), no el macetero.
- **Los dientes del aloe y del agave, la espina terminal y la huella del agave** no están en 3D:
  sus hojas se leen sin ellos a este tamaño.
- **Las flores de las suculentas** (la vara de la echeveria, la margarita de los Lithops) siguen
  como tarjetas del dibujo de omisión.
- **La tanda C**: el borde de las hojas carnosas y de las espinas tiene dientes a DPR 1 y no lo
  miré a DPR 2.
- **Para ver los enlaces de los avisos** hay que levantar el vite de esta rama, porque lo cerré al
  terminar, como pide el encargo:
  `cd …/taller3d/b4-volumenes && nice -n 10 npx vite demo --port 5364 --strictPort`.
