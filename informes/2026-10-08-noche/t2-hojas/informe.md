# t2-hojas: informe

Rama `t2-hojas`. Esta pista cubre los pedidos 2 (color de hoja por planta), 3 (venas de otro
color que la lámina) y parte del 8 (más variedad de hojas). Las pruebas pasan, 110 de 110
(antes eran 65). `npm run check` y `npm run build` pasan sin errores.

## Qué hice

1. **Tonos de hoja con nombre por paleta** (`render/palette.ts`, sección `t2`). Cada tono
   (`LeafTone`) tiene un nombre: `deep`, `dark`, `glossy`, `teal`, `medium`, `glaucous`,
   `lime`, `chartreuse`, `grayGreen`, `pinkBlade`, `burgundy`, `silver`, `silverGreen`,
   `orbifolia`, `white`, `ivory`, `cream`, `pink`, `rose`, `red`, `crimson`, `veinDark`,
   `limeHalo`, `creamHalo`, `flame`, `blotch`, `edge`, `rosyEdge`, `green`, `purple`, `bronze`,
   `redYoung`, `paleYoung` y `yellow`. Hay una receta para mocha y otra para latte. Para
   cualquier otra paleta, `leafTone(p, nombre)` saca el tono de los colores de esa paleta, y
   `monochrome` da su tinta. No toqué `species/types.ts`: las tablas se buscan por el nombre
   de la paleta.
2. **Color en el genoma** (`leaves/spec.ts`). `color: { blade, vein, midrib, halo, pattern,
   pattern2, margin, under, young, petiole }`, más `edge`, el ancho de la banda del borde. En
   `plant.ts`, `dressLeaves` usa el tono de `blade` cuando la especie no pidió colores propios
   (`look.leaves === palette.leaves`; el otoño y `colors.leaves` siguen mandando). Ese tono se
   corre un poco por planta y se acompaña de tres vecinos (`speciesGreens`). `leafColor`
   mezcla el brote hacia `young`, y un parámetro `lift` aclara las hojas altas y oscurece las
   bajas. `dressLeaves` recibe un argumento opcional nuevo (`light`, con la posición de los
   nodos), y `Plant.grow` se lo pasa.
3. **Venas con jerarquía** (`leaves/build.ts`, `leaves/draw.ts`).
   - Órdenes. `LeafGeom` tiene ahora `veins1` (primarias de las palmeadas de perfil y de las
     acródromas), `veins` (2.º orden, más arcos y vena marginal) y `veins3` (reticulado).
   - Anchos. El nervio central mide `L·width`, las primarias 0,8 de eso, las secundarias
     0,55 (como antes) y el reticulado 0,28, o 0,4 si va en color. Nunca menos de 0,5 px.
   - Opciones de `veins`. `colored` dice hasta qué orden llega el color. Las demás son
     `reticulate` (1: venas percurrentes de 3.er orden con un quiebre; 2: además el 4.º en
     hojas de 90 px o más), `loops` (arcos broquidódromos), `marginal`, `spread`, `laterals`,
     `halo` y `feather`.
   - Patrones nuevos. `palmate` ahora también funciona en hojas de perfil (begonia,
     anthurium), y hay uno nuevo, `acrodromous` (peperomia).
   - En el envés las venas pierden el color (`underVein`).
   - Todo se pinta una sola vez, en el sprite de la hoja grande: el costo por cuadro no cambia.
4. **Dibujos de especie** (`build.ts`, función `decor`). Se pintan antes que el daño.
   - `pinstripe`: Birkin. Alrededor de 1 hoja de cada 10 sale toda verde (quimera que
     revierte) y unas pocas salen muy rayadas.
   - `pairs`: Calathea ornata, rosados en las hojas jóvenes y blancos en las viejas.
   - `bands`: orbifolia.
   - `blaze`: maranta. Llama clara en espina de pescado y manchas oscuras por intervalo.
   - `zones`: begonia y coleus. Centro de otro color que sigue el contorno, y manchas plata.
   - `stripes`: Tradescantia.
   - Además: `color.margin`, una banda en el borde, y el halo de las venas, con plumas
     opcionales.
5. **19 genomas nuevos**, en un bloque `// — t2 —` al final de `LEAVES`:
   - de contraste: `fittonia`, `fittoniaRed`, `maranta`, `alocasiaFrydek`, `anthurium`,
     `gloriosum`, `birkin`, `caladium`, `begoniaRex`, `coleus`, `tradescantia`, `peperomia`,
     `calatheaOrnata`, `calatheaOrbifolia` y `syngonium`;
   - de color propio: `rubber` (Ficus elastica), `zamioculcas`, `eucalyptus` y `pothosNeon`.

   Agregué tres siluetas: `cordateDeep`, `truncate` y `deltoid`.
6. **Color para genomas que ya existían**:
   - `monstera`: `glossy`, con brote pálido;
   - `alocasia`: pasa a ser la «Polly» de verdad, verde azulado con venas blancas y vena
     marginal;
   - `fiddle`: oscura, con venas pálidas;
   - `ivy`: oscura, con venas plata verdosa;
   - `banana`: verde medio.

   Los árboles (`elliptic`, `maple`, `birch` y los demás) siguen con los cuatro verdes de la
   paleta, porque la mezcla les da profundidad a sus copas.
7. **10 presets** al final de `species/rosette.ts`, exportados en `index.ts` en una línea
   propia: `fittonia`, `maranta`, `anthurium`, `caladium`, `begonia`, `birkin`, `peperomia`,
   `coleus`, `syngonium` y `tradescantia`. Con `leaf` salen las variantes, por ejemplo
   `fittonia({ leaf: "fittoniaRed" })`, `calathea({ leaf: "calatheaOrnata" })`,
   `alocasia({ leaf: "alocasiaFrydek" })` o `rosette({ leaf: "gloriosum", … })`. También
   exporté los tipos `LeafColors`, `LeafPattern`, `LeafTone` y `Veins`, y la función `leafTone`.
8. **Lote de hojas chicas** (`render/canvas.ts`, solo dentro de `leaves()`, tres líneas). El
   pecíolo usa `sh0.petiole` (el mismo color que antes) y el nervio central usa `sh0.midrib`.
   Si el genoma tiene `color.vein`, el nervio aparece desde los 9 px (antes desde los 13) y con
   0,7 px de ancho.
9. **Herbario** (`demo/hojas.ts`). Usa el color de cada genoma y, en la columna de tamaño de
   árbol, dibuja el nervio de contraste. Muestra los 42 genomas.
10. **README**. Documenté la fila de especies, la sección «Color y nervaduras», la lista de
    genomas, «Lo medido» y «Archivos».

## Qué tomé de cada referencia

Casi todo sale de `referencias/hojas-y-nervaduras.md`.

**Recetas Catppuccin (tabla de la referencia):**
- Fittonia blanca y roja: lámina `mix(M.green,M.base,.62)` y venas
  `mix(M.text,M.green,.15)` / `mix(M.red,M.pink,.3)`. El brote rojo (#b81f2c, patente
  'Forest Flame') pasa a `redYoung`; el brote claro (#c8cf9b, 'White Star') pasa a
  `paleYoung`.
- Alocasia Polly y Frydek: lámina `teal` / `deep`, vena blanca, halo `limeHalo` (#72b15d en la
  foto) y envés burdeo.
- Anthurium clarinervium: lámina `mix(M.green,M.base,.72)` y vena `mix(M.text,M.yellow,.25)`
  (es `ivory`), sin `glossy` porque es de terciopelo.
- Caladium: lámina rosa y venas `mix(M.red,M.maroon,.5)`. En mocha la oscurecí un 28 %
  (`crimson`), porque con la receta tal cual el contraste quedaba bajo 1,5. El margen verde
  sale de 143A.
- Begonia 'Painter's Palette': centro burdeo `mix(mix(M.maroon,M.mauve,.5),M.base,.45)`,
  manchas plata `mix(M.text,M.overlay1,.35)` y venas casi negras.
- Calathea ornata y orbifolia, Peperomia, Tradescantia, Coleus y Syngonium: los pares de
  colores de la tabla. La orbifolia queda más apagada que en la receta (la mezclé un 30 % con
  verde), porque la receta se veía demasiado dura en plano.

**Jerarquía de venas:**
- Secundarias a la mitad del ancho del nervio: ley de Murray con n = 2 (Runions et al. 2005).
- El reticulado barato (percurrentes con un quiebre y un 4.º orden que parte la celda) es la
  propuesta de la referencia.
- Cuántas percurrentes van entre dos secundarias depende de la distancia entre ellas, así que
  las aréolas quedan casi cuadradas: 2 a 4 por intervalo en la fitonia, como en la foto.

**Formas y cuentas:**
- Fittonia: aspecto 0,62 y 6 pares de secundarias (foto: 6–7).
- Maranta: aspecto 0,58, 9 laterales (escaneo: 8–9) y ápice truncado.
- Frydek: aspecto 0,5 y 5 primarias (foto: 4–6).
- Clarinervium: aspecto 0,7 con lóbulos hondos y venas anchas, al 2,6 % del largo (foto: 2–3 %).
- Caladium: aspecto 0,64, peltada, con 8 venas por lado (la patente da 16).
- Begonia: aspecto 0,68 y oblicua (`asymmetry` 0,22).
- Coleus: aspecto 0,75 y deltoide.
- Tradescantia: aspecto 0,36.
- Peperomia: aspecto 0,76, peltada, con 10 venas acródromas (foto: 9–11).
- Syngonium: sagitada.

**El color dentro de una planta:**
- Brotes rojos, bronce o claros, mezclados hacia el verde con la edad.
- Las hojas viejas, más oscuras y a veces amarillas, como ya hacía la librería.
- Haz y envés: en el envés las venas pierden el color (patentes de Fittonia y Coleus).
- Sol y sombra: las hojas de arriba de la planta salen más claras.

**Lo que no salió de esa referencia:** los cuatro genomas de color sólido (ficus, ZZ,
eucalipto y pothos neón). Elegí sus tonos por la descripción del encargo («verde oscuro
brillante», «glauco», «lima») y los ajusté mirando el herbario.

## Medidas

Navegador sin pantalla, máquina compartida con las otras pistas, así que las medidas tienen
ruido.

| Página | Antes (base) | Después |
|---|---|---|
| Demo `index.html`, mediana de 25 muestras de `frameMs`, tres corridas alternadas | 5,3 · 3,8 · 4,0 ms | 4,7 · 4,7 · 4,4 ms |
| Demo, primera corrida suelta | 4,4 ms (p90 5,6) | 6,2 y 5,3 ms (p90 8,5 y 8,3) |
| Vivero `#vivero` | 2,1 ms (p90 3,5) | 2,5 ms (p90 4,0) |
| Lab, 4 rosetas en maceta | 0,5 ms | 0,4 ms |
| Lab, 6 especies nuevas en latte, recién crecidas (pintando sprites) | — | 1,3 ms |

- La demo cuesta entre 0,3 y 0,5 ms más por cuadro en la mediana, dentro del ruido y lejos de
  los 8 ms. La causa más probable es que la luz por altura multiplica un poco los colores de
  las hojas chicas, que se rellenan uno por color: un arce pasa de 296 a 326 colores, un
  abedul de 252 a 290. El dibujo de las hojas grandes no cambia, porque está en sprites.
- **Penetración: 0 en todo lo medido** (ramas, hojas y hojas cayendo), en la demo, el vivero
  y los dos labs.
- En las pruebas, ninguna hoja colgada de anthurium, begonia, maranta, fitonia u ornata entra
  en una tarjeta que baja sobre ella: 0 px. Las 8 especies nuevas crecen sin meter ninguna
  rama en el suelo.
- Paquete: 141 kB / 44 kB comprimido según el README, y ahora 166,6 kB / 49,9 kB.

## Capturas

Están en `notas/t2-hojas/capturas/`.

- **Antes**: `antes-herbario.png` (8 genomas de interior en mocha) y `antes-lab.png`
  (Monstera, alocasia, calathea y ficus lira en terracota).
- **Después, comparables con las de antes**: `despues-herbario-existentes.png` y
  `despues-lab.png`. La alocasia pasa a ser una Polly verde azulado con venas blancas, y la
  Monstera, la calathea y el ficus dejan de tener el mismo verde.
- **Después, lo nuevo**:
  - `it2-mocha.png` y `it2-latte.png`: herbario de los genomas nuevos y los recoloreados;
  - `despues-herbario-latte.png`: fitonias, maranta, Frydek, anthurium, gloriosum, Birkin,
    caladio y Tradescantia en latte;
  - `despues-herbario-todo.png`: los 42 genomas, página completa;
  - `lab-1.png`: fitonia, maranta, anthurium y caladio en mocha;
  - `lab-2-latte.png`: begonia, Birkin, peperomia, coleus, syngonium y Tradescantia en latte;
  - `despues-vivero.png`: el vivero.
- **Iteraciones**: `it1-a.png` e `it1-b.png`. Ahí se ve lo que corregí: las bandas de la
  peperomia tapaban toda la lámina, la begonia tenía dos manchas enormes, los pares de la
  ornata no se veían, la orbifolia era demasiado dura y el coleus salía lavado.

## Pruebas nuevas

Son 45 casos más que al empezar la noche: 26 están en `test/hojas-color.test.ts` y los otros
19 salen solos de la prueba de geometría que ya existía, que recorre todos los `LEAVES`. No
cambié ninguna prueba existente.

- Hay 8 genomas nuevos o más, y cada uno tiene color o dibujo.
- Las 15 especies de contraste dan 15 firmas distintas, en mocha y en latte, con al menos 8
  láminas distintas.
- La vena de contraste se distingue de su lámina en las dos paletas: por luz (≥ 1,5) o por
  tono (≥ 60°).
- El brote rojo de la fitonia roja está más cerca de su tono que la hoja vieja.
- `monochrome` sigue siendo de un color en todo lo que sale de un tono.
- `speciesGreens` da 4 verdes cerca del tono.
- `colors.leaves` manda sobre el color del genoma.
- La fitonia grande tiene reticulado, arcos y vena marginal; la chica, solo el nervio.
- El anthurium tiene 6 primarias y la peperomia 10.
- El dibujo de la begonia es determinista con la semilla.
- Cada patrón deja su marca.
- Las 8 especies nuevas crecen sin meter ramas en el suelo.
- Ninguna parte de las hojas de 5 genomas entra en una tarjeta que baja sobre ellas.
- La geometría de los 19 genomas nuevos (contorno simple, giro constante) la cubre sola la
  prueba que ya existía en `leafgeom.test.ts`, que recorre todos los `LEAVES`.

## Pendiente y avisos para la fusión

- **Las hojas peltadas (peperomia y pilea) quedan fuera de la prueba de hojas colgadas.** El
  arnés de prueba no aplica la holgura (`setClearance`) que pone `Plant.grow` a los nodos con
  hojas que se extienden detrás del nodo. La pilea, que no toqué, ya entraba 2,6 px en esa
  prueba, y la peperomia entra 0,1 px. En el lab, con `Plant` de verdad, la peperomia da 0.
  Probarlas bien pide un arnés que use `Plant`.
- **`render/canvas.ts`**. Cambié tres líneas dentro de `leaves()` (colores del pecíolo y del
  nervio, umbral del nervio). Es el archivo de t1 (ramas) y de t4. Al fusionar hay que
  conservar esas líneas.
- **`demo/hojas.ts`** no estaba en mi tabla de archivos, pero el encargo pide que el herbario
  muestre los genomas nuevos. El cambio es chico.
- **Nombres de genoma**. Si t3 creó su propio genoma para Ficus elastica o Zamioculcas, se
  pisa con mis `rubber` y `zamioculcas`. Conviene quedarse con uno solo.
- **Pecíolos rojos o morados en las rosetas.** La peperomia tiene pecíolo rojo y la
  Tradescantia tallos morados, pero los pecíolos de una roseta son nodos del esqueleto y toman
  `look.stems`. El tono `petiole` solo pinta el pecíolo propio de la hoja. Para resolverlo, la
  especie tendría que poder pedir un tono para sus tallos (`look`), y eso es `species/`.
- **Lo que no hice**:
  - Aglaonema.
  - Las otras variedades de coleus en anillos ('Kakegawa').
  - El caladio blanco entre las venas al sol y rosa translúcido a la sombra.
  - La Birkin solo revierte a toda verde; no a blanca ni a cobriza.
  - Las rayas de la ornata no se curvan con las secundarias.
  - La forma del anthurium se ve más en flecha que en corazón ancho.
- **El lab no tiene parámetro de tema.** Para verlo en latte cambié la paleta desde la consola
  (`garden.palette = latte; garden.regrow()`). Si alguien agrega `&tema=latte` al lab, sirve
  para todas las pistas.
- El paquete creció 25 kB sin comprimir (6 kB comprimido).
