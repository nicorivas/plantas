# t4-cactus: informe

Pedido 6 de Nico, «Agrega cactus». Rama `t4-cactus`, que arrancó de `main` después de las
fusiones de t1, t2 y t6.

## Qué hice

- **`src/render/body.ts` (nuevo)**: el cuerpo de un cactus. Cada parte (tallo, brazo, paleta o
  eslabón) se pinta una vez en una imagen con todo su detalle y en cada cuadro solo se estampa,
  girada con la cuerda de su eje y escalada desde su base mientras crece.
  - Costillas: la costilla k va en θ = 2πk/N + φ0 + torsión·s, con la cresta a R·sin θ y el
    valle a R·(1 − d). Las caras entre cresta y valle se pintan en 5 tonos planos según la normal,
    con luz de arriba a la izquierda, y de atrás hacia adelante (6 capas de profundidad, un
    relleno por tono en cada capa). La pendiente dw/ds inclina la normal, así que la cúpula
    tiene el techo iluminado. La silueta festoneada sale sola de las crestas del borde. Los
    valles llevan un surco oscuro.
  - Areolas en las crestas, desfasadas medio paso entre costillas vecinas, más juntas en la
    corona. Las espinas son direcciones 3D (a lo largo, alrededor, hacia afuera) proyectadas:
    al frente la central se ve de punta, en el borde salen a largo completo. Son nuevas arriba
    (doradas o rojizas) y grises abajo. Encima va la lana, y un mechón en el ápice.
  - Mammillaria: no tiene costillas. Lleva tubérculos en espiral áurea con densidad pareja
    (Δs = paso²/2πR), cada uno con luz y sombra.
  - Lo propio de cada especie: el pelo del viejito, que la base pierde; la V clara, los tramos
    estrangulados y las hojitas en gota de la trigona; las flores (tubo y tépalos en abanico) y
    los frutos.
  - Paletas y eslabones: planos de corte elíptico girados ψ, así que el ancho aparente va con
    |cos ψ| y nunca baja del grosor. Las paletas tienen areolas en quincunce con lana parda y
    gloquidios, espinas en algunas, tunas y flores en el canto, hojitas en las nuevas y se
    ponen leñosas cuando son viejas. Los eslabones son oblongos, con la base angosta, la punta
    truncada con dos dientes y otro diente por lado.
  - El estilo a tinta dibuja solo el contorno, y lo de adelante borra lo de atrás.
  - Pintar una parte cuesta de 1 a 5 ms. Cada cuadro pinta partes hasta gastar 3 ms y las que
    faltan salen en los cuadros siguientes, mientras crecen.
- **`src/species/cactus.ts` (nuevo)**: `cactus()` con cinco formas: `column`, `globe`, `pads`,
  `candelabra` y `hanging`. Sobre ella, nueve presets con nombre: `saguaro`, `quisco`, `oldMan`,
  `barrel`, `mammillaria`, `copiapoa`, `opuntia`, `trigona` (y `tone: "rubra"`) y
  `schlumbergera`. Hay colores por especie para mocha y latte, y los deduce para una paleta
  propia.
  - El esqueleto lleva en `sk.body` el medio ancho y el radio de choque de cada nodo, y las
    partes.
  - Los brazos salen de lado, hacen el codo y suben paralelos. Uno que no cabe (inflado por su
    radio) no nace, uno no pisa a otro, y un tallo que topa se queda más bajo con su cúpula.
  - Las paletas y los eslabones nacen del canto de la anterior y se reparten en mata. Si las
    hijas no caben, otra paleta echa una más.
- **Rigidez**: `bend` vale 0,025 rad en los columnares, 0,08 en las paletas y 0,22 en la
  Schlumbergera, donde cede la unión: el segmento de unión es delgado y tiene la dirección de
  la hija. Un segmento de largo cero no tenía dirección y el viento no lo movía; lo encontré
  midiendo.
- **Demo**: `demo/cactus.html` es una hoja de contacto con los nueve en maceta, cinco en el
  suelo y una nota sobre el saguaro. Parámetros: `&tema=latte`, `&semilla`, `&flores=0`,
  `&estilo=ink`, `&crecer=4` y `&dpr=2`.
- **README**: sección «Cactus», filas en «Especies», «Lo medido» y «Archivos», y el conteo de
  pruebas.

### Lo que toqué fuera de mis archivos (poco, para que la fusión sea fácil)

| Archivo | Cambio |
|---|---|
| `src/skeleton.ts` | `body?: BodyData` opcional en `Skeleton` (un import de tipo) |
| `src/species/types.ts` | `body?: BodyLook` opcional en `Look` |
| `src/render/canvas.ts` | En `plant()`, si hay `look.body` y `sk.body`, se llama a `drawBodies` en vez de `branches` (3 líneas) |
| `src/physics/bend.ts` | Con `sk.body`, el radio de choque es el del cuerpo y no el tope de 3 px. Lo que está a menos de un radio de su ancla no choca (la base de un globo nace apoyada) |
| `src/plant.ts` | **No estaba en mi lista.** En `measureBounds` sumo el ancho del cuerpo al margen (3 líneas). Sin eso, un cactus se recortaba en el borde de la ventana y su zona de sólidos quedaba corta |
| `src/index.ts` | Una línea de exportación |

No cambié ninguna prueba existente.

## Qué tomé de cada referencia

`referencias/cactus-y-suculentas.md`, casi todo:

- **§1, la geometría**: costillas por sin θ con cresta y valle, 3 a 5 tonos por la normal,
  silueta festoneada, areolas desfasadas medio paso, espinas largas en el borde y de punta al
  frente, la corona con areolas más juntas y espinas nuevas de otro color, flores cerca de la
  corona y todo cacheado en un sprite por parte. La espaciación de los tubérculos sigue la
  filotaxis en cilindro (ABOP, cap. 4): ángulo áureo con densidad pareja. No implementé la
  búsqueda binaria de Fowler 1992; queda pendiente.
- **§2, los columnares**:
  - Saguaro: brazos en Y y no en T, que salen casi horizontales y hacen un codo de 1 a 1,5
    diámetros; el brazo mide 0,74 del tallo. Un saguaro chico no tiene brazos, porque el
    primero sale hacia los 3 m: con `height < 150` no hay. Un brazo caído por la helada, de
    vez en cuando. Espinas grises a negruzcas y flores blancas en las puntas.
  - Quisco: brazos bajos que suben casi pegados. La espina central mide 0,45 del diámetro y
    pasa de amarilla a gris.
  - Viejito: pelo de 0,3 a 0,5 del diámetro que cae hacia abajo y a los lados, la base pelada
    y centrales amarillas que asoman.
- **§3, los demás**:
  - Barril: 23 costillas, espinas doradas, corona de lana amarilla y un anillo de flores
    amarillas.
  - Mammillaria: mata de cabezas de tamaños distintos, las hijas más chicas y pegadas a la
    madre, pelo blanco y corona de flores púrpura rojiza (M. hahniana).
  - Copiapoa: cuerpo gris tiza con espinas negras y flores amarillas.
  - Opuntia: paleta obovada de aspecto 0,62, hijas en el canto de arriba a 0,68–0,88 del
    tamaño de la madre, areolas en quincunce con gloquidios, tunas y flores amarillas en el
    canto, y hojitas en las paletas nuevas.
  - E. trigona: 3 costillas aladas (d = 0,45), tramos estrangulados, la V clara, dientes con
    un par de espinas pardo rojizas, hojas en gota solo en los tramos de arriba, y la `rubra`
    granate.
  - Schlumbergera: eslabones de 4–5 × 3–3,5 cm (aspecto 0,72), dos dientes en la punta
    truncada, 1 o 2 hijos por eslabón y flores en las puntas. El doblado va en la unión y no
    en el segmento.
- **§5, los colores**: los hex de mocha y latte de la tabla para el saguaro, el quisco, el
  barril, la Opuntia, la Copiapoa, la trigona y su V, la `rubra`, la Schlumbergera y su flor,
  las espinas nueva y vieja, la lana, el gloquidio, la flor blanca, la roja y la amarilla. Lo
  que no estaba en la tabla lo saqué con la misma receta `mix` y está anotado en el código: el
  verde de la Mammillaria, la flor de M. hahniana, la lana parda de la Opuntia y la madera.
  Seguí la nota de que en latte el blanco se pierde: la lana va gris rosada y la flor blanca,
  crema.
- **§6, Infinigen**: hondura de costilla del 10 al 20 % y torsión de las costillas. Los brazos
  nacen entre 0,35 y 0,65 del alto, a 0–25° sobre la horizontal y con tirón hacia arriba, y
  las paletas dan 1 o 2 hijas. Para el globo usé una superelipse con la base al 0,55 del ancho
  máximo en vez de su perfil por puntos (es más simple y queda parecido).
- **§7**: seguí el orden de prioridades: `body.ts`, especies, rigidez en `bend.ts`, colisión
  con el radio del cuerpo y los defectos con fuente (el brazo de la helada, las espinas grises
  abajo y doradas arriba).

## Medidas

| Qué | Resultado |
|---|---|
| `npm test` | 172 pruebas en verde (146 antes; 26 nuevas en `test/cactus.test.ts`) |
| `npm run check` | sin errores |
| `cactus.html`, 14 cactus en mocha | penetración 0 en ramas, hojas y caídas; mediana de 0,6 ms por cuadro y p90 de 1,5 ms |
| `cactus.html`, latte | penetración 0; mediana 0,6 ms y p90 1,5 ms (con `viento=1`: mediana 1,2 ms y p90 3,1 ms) |
| `cactus.html`, tinta | penetración 0; mediana 0,7 ms |
| `lab.html` con saguaro, opuntia, mammillaria y schlumbergera en maceta, `viento=1` | penetración 0; mediana 0,4 ms y p90 0,9 ms |
| Volver a crecer los 14 a la vez (`garden.regrow()`) | Antes de repartir el pintado, un cuadro de 63 a 92 ms. Ahora son unos 10 cuadros de 6 a 11 ms y después vuelve a ~1 ms. Es el costo de pintar las imágenes una vez, no un costo por cuadro |
| La demo (`index.html`) con y sin mis cambios, alternando y en la misma máquina | 6,3 y 6,5 ms con los cambios, 6,2 y 6,4 sin ellos (la máquina estaba cargada con las otras pistas; el README dice 4–5 ms en reposo); penetración 0. No hay regresión |
| Viento unitario sostenido durante 5 s | saguaro de 240 px: 2,2 px; árbol del mismo alto: 10,8 px; Schlumbergera colgada: 7 px |

Lo que cubren las pruebas nuevas:

- Esqueleto válido, partes encadenadas y determinismo con la semilla, en los 10 cactus.
- Ni el eje ni el cuerpo entran en una tarjeta: los nodos se inflan por su radio y los tramos
  redondos por su medio ancho, en 6 posiciones.
- Una nota al lado del saguaro: sin ella algún brazo ocupa ese lugar; con ella nada entra y el
  tallo sigue entero.
- Brazos con codo que suben, o que cuelgan si los dañó la helada (pocos).
- En maceta: nacen de la tierra, nada entra al macetero y siguen a la tarjeta.
- Rigidez comparada con un árbol.
- Caja que barre con viento fuerte durante 1.800 pasos: penetración 0.
- Colores hex válidos en mocha, latte y una paleta propia, con al menos 7 cuerpos distintos.

## Capturas (`capturas/`)

- **Antes**: `antes-lab-macetas.png`. Hoy no hay cactus; es lo que se puede poner en maceta.
- **Después**: `despues-mocha.png` y `despues-latte.png` (la hoja de contacto entera) y
  `despues-lab.png` (el lab con 4 cactus en maceta).
- **Detalle a 2x**: `z10.png` (saguaro, quisco y opuntia en el suelo), `z67.png` (saguaro,
  barril y mammillaria), `z89.png` (Schlumbergera, trigona, opuntia y rubra) y `saguaros-c.png`
  (6 saguaros, dos con el brazo de la helada).
- **Tinta y crecimiento**: `ink-crece.png`. Es anterior a que lo de adelante borre lo de atrás
  en tinta.
- El resto (`v*.png`, `z1`–`z9`) son las iteraciones.

## Pendiente

- **Costillas que se agregan** (§6, la dislocación en Y de un columnar que engorda) y la
  **Copiapoa de vivero**, sin cera y parda verdosa. No las hice.
- **Fowler 1992**: los tubérculos van en espiral áurea con densidad pareja, no con la búsqueda
  binaria que evita solapes. En una Mammillaria muy chica se solapan un poco.
- **Brazos de frente**: van todos detrás del tallo. Uno que viniera hacia quien mira, saliendo
  de la cara, necesita dibujar el arranque sobre el tallo, y no lo hice.
- **La Schlumbergera se abre mucho a los lados**: con 40 eslabones en `demo/cactus.html` una
  guía sale de la ventana por la derecha (es la última celda). Las guías largas son reales,
  pero en una página angosta conviene `segments` más bajo.
- **Integración**: falta llevar los cactus al vivero, a la demo y a `tienda.html`. Es de la pista
  de integración. Los catálogos pueden usar `saguaro({ height: 130, width: 26 })` y los demás
  presets como están en `demo/cactus.ts`.
- **Costo de volver a crecer**: pintar las imágenes de 14 cactus cuesta ~60 ms en total,
  repartidos en unos 10 cuadros. Si una página tiene decenas, se puede bajar: menos espinas al
  frente (la referencia sugiere dibujar a largo completo solo las del borde) o imágenes a 1x.
