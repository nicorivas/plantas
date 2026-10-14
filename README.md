# plantas

Librería en TypeScript que hace crecer plantas sobre una página web y las hace convivir con
su contenido. Un árbol crece en el espacio que los divs le dejan y rodea un titular. Una
enredadera trepa por el borde de una tarjeta. Las hojas chocan con los elementos, y las que
caen se apoyan encima de un div, o de cada letra de un titular, y se van con él si se mueve.
Si el layout cambia, las plantas vuelven a crecer con otra forma. Cada hoja es única: sale
de un genoma (una Monstera, un arce, un banano), con su propia asimetría, su edad y su daño.
Las plantas de interior pueden ir en maceteros, apoyados sobre un elemento o colgando de él.

**Desde el 11 de octubre de 2026 la librería dibuja en 3D** (three.js, WebGL2): las plantas son
volúmenes con luz de la paleta y dan sombra en la página, las copas de los árboles son masas de
racimos, cada hoja tiene su orientación y su grosor, los cactus y las suculentas son cuerpos, y una
tarjeta que flota delante de la pared (`data-depth`) deja pasar ramas, enredaderas y hojas por
detrás. El 2D de antes sigue como respaldo (`renderer: "2d"`, o sin WebGL2) y dibuja la proyección
del mismo modelo 3D. Cómo se hizo, en `informes/2026-10-08-3d/` (empezar por su `README.md`); los
contratos para portar una especie, en `ARQUITECTURA-3D.md`. El estado 2D quedó en el tag
`2d-final`.

Hay 94 especies con nombre: árboles con su corteza y su arquitectura (un roble, un abedul, un
quillay, y gigantes de más de una pantalla de alto), plantas de interior con tallos que se
arquean, hojas de color con las venas en contraste, cactus con costillas y espinas,
suculentas de hoja carnosa y 29 flores con sus variedades; 15 formas de macetero y 16 terminaciones. Lo que se hizo la noche
del 7 al 8 de octubre de 2026 está en `informes/2026-10-08-noche/` (empezar por
`revision-final.md`) y de dónde salió cada forma, en `referencias/` (ver su `README.md`).

**Desde el 11 de octubre de 2026 las flores son flores** (`informes/2026-10-flores/`, empezar por su
`README.md`): cada una tiene sus partes (pedúnculo, sépalos, pétalos con cuerpo y su dibujo, estambres,
pistilo, el disco de las compuestas en filotaxis áurea), va en su inflorescencia (solitaria, racimo,
espiga, umbela, corimbo, panícula, capítulo, espádice, bola) que abre en su orden, y tiene tiempo:
botón, apertura, flor, marchitez y caída. Son 29 especies con 130 variedades de color: 17 de jardín y
de florista (rosa, tulipán, girasol, dalia, peonía, hortensia, lavanda, dedalera…), 6 silvestres
(amapola, margarita, diente de león…), 6 chilenas (copihue, alstroemeria, añañuca, capachito,
chagual, azulillo) y prados mezclados que siguen floreciendo. Cómo se declara una, en
`ARQUITECTURA-3D.md` §9.

**[La página](https://claude.ai/artifact/AfY2WQSk5nZArmBAYbfXWT)** muestra cómo reaccionan al HTML
(se arrastra, se estira y se escribe sobre él) y tiene un vivero para elegir planta y macetero
(ver «La página publicada» abajo). **[Hoja Ancha](https://claude.ai/artifact/1UofcVYGVignAta5dPLkKH)**
es la landing de una tienda de plantas inventada, decorada con la librería: un ejemplo de uso
real (ver «La landing de ejemplo» abajo).

Empezó el 2026-10-06. Sale del prototipo `planta.js` de [`../shaders/prototipos/`](../shaders/prototipos/README.md),
del que toma el crecimiento y la colisión. El doblado se rehízo, porque el del prototipo no
volvía al reposo (ver «Origen» abajo).

## Uso

```ts
import { Garden, tree, vine, grass } from "plantas";

const g = new Garden({ solids: ".card, footer", letters: "h1" });
g.plant(tree({ height: 380, autumn: true, shed: 0.05 }), { on: "footer", at: 0.3 });
g.plant(grass(), { on: "footer" });
g.plant(vine(), { on: ".card", edge: "top", at: 0.1 });
```

`solids` son los elementos que las plantas esquivan y contra los que chocan las hojas. Por
omisión son los que tengan el atributo `data-solid`. `letters` son los elementos cuyo texto
choca letra por letra, y por omisión los que tengan `data-letters`. Cada planta nace en el
borde de un elemento (`on`): en qué borde (`edge`, por omisión arriba), en qué punto de ese
borde (`at`, de 0 a 1) y hacia dónde crece (`grow`, por omisión hacia afuera del borde).

El jardín pone un solo `<canvas>` (WebGL2) fijo sobre la ventana, transparente y con
`pointer-events: none`: la página sigue funcionando debajo y el texto sigue siendo texto. Un sólido con `data-depth`
flota delante de la pared y deja pasar las plantas por detrás (ver «En 3D: el modelo»).

**El lienzo va con la página (desde el 12-oct).** Nico lo notó en la demo: al hacer scroll las plantas
iban más lento que el DOM y después se ajustaban. El navegador mueve la página en otro hilo, sin
esperar a que se dibuje el cuadro; el lienzo, fijo en la ventana y dibujado con el scroll de cada
cuadro, quedaba un cuadro atrás (con el hilo principal bloqueado se ve entero: el DOM baja 250 px y
las plantas se quedan arriba hasta el cuadro siguiente). Ahora el lienzo dibuja la ventana y 240 px
arriba y abajo (un tercio de la ventana si es baja), y una animación ligada al scroll
(`ScrollTimeline`) lo corre en el mismo hilo que mueve la página; cada cuadro lo vuelve a poner
donde empieza lo que dibujó (`src/render/scroll-link.ts`). Probado así, bloqueando el hilo principal
y grabando los cuadros del compositor: el DOM y las plantas bajan juntos. Las vistas y los recuadros
de costado y desde arriba se dibujan en un lienzo propio, el primer hijo de su elemento (que pasa a
`relative` si no estaba posicionado): la vitrina del vivero es sticky, y así va con ella. Las plantas
de abajo y de la derecha de lo que se dibuja no se dibujan aunque estén cerca, porque el sol está
arriba a la izquierda y su sombra cae más allá. Cuesta lo mismo que antes, ±0,3 ms de CPU y ~0,5 ms
de GPU por cuadro, con scroll, en la demo y en el vivero. Probado en Chrome; en Safari, sin probar.
En un navegador sin `ScrollTimeline` queda como antes.

## En 3D: el modelo

Desde el 8 de octubre de 2026 el modelo es 3D (el estado 2D quedó en el tag `2d-final`; el
detalle, en `informes/2026-10-08-3d/modelo/informe.md`). Lo que sigue vale para cualquier
renderizador; el 3D (three.js) se escribe aparte.

| Qué | Cómo |
|---|---|
| Ejes | Las coordenadas de página de siempre (1 unidad = 1 px CSS, x a la derecha, y hacia abajo) más z hacia quien mira. La pared es z = 0 y nada vive detrás de ella. La cámara es ortográfica y de frente: (x, y, z) se ve en (x, y). El renderizador 3D da vuelta la y (y_three = −y) |
| Sólidos | Un sólido es un prisma: su caja en (x, y) y, en z, desde su cara de atrás hasta quien mira. Ninguna parte de una planta puede quedar delante del contenido: eso es penetración, y `penetration()` la mide en 3D. Un macetero no es contenido sino un cuerpo: su prisma tiene fondo (`front`: su diámetro alrededor de su eje), y por delante y por detrás de él puede colgar una hoja (desde el 11-oct-2026; antes era un prisma hasta quien mira y lo que colgaba solo podía caer por los costados) |
| Tarjetas que flotan | `data-depth="60"` en un sólido: flota 60 px delante de la pared y por el hueco de atrás pueden pasar ramas, hojas y hojas que caen (donde la tarjeta las tapa, no se ven). Su cara de adelante, la que recibe sombras, está en `depth + grosor` (`data-thickness`, o `cardThickness` del jardín; 4 px). `demo/flota.html` lo muestra |
| Dónde nace | Cada planta nace a una profundidad (`z` en la ubicación): un macetero se apoya con su fondo contra la pared (su eje queda a medio ancho); un árbol, bajo el centro de su copa (apartado de la pared lo que mide su fondo); una enredadera, pegada (4 px); lo demás, a 16 px (`DEFAULT_Z`). En una tarjeta que flota, todo se cuenta desde su cara de atrás. Con `z: "free"`, la planta queda de pie en medio de la mesa y no contra el muro: crece una vez lejos de la pared, se mide cuánto se va hacia atrás y la base (o el eje del macetero) queda eso más 6 px adelante; es lo que usa la vitrina del vivero |
| Árbol y arbusto | Crecen en volumen: el pie nace bajo el centro de la copa y el tronco sube derecho (en un macetero, que fija el pie más atrás, se inclina hacia afuera como mucho ~12° y la pared recorta la copa), las ramas madre salen con su azimut real alrededor de él, hacia todos lados, los atractores llenan una copa casi redonda vista desde arriba (`depth`: 0,9 de su ancho, con tope de 240 px de medio fondo; antes era 0,6 y el pie junto a la pared, y la copa crecía solo hacia quien mira: `informes/2026-10-11-arboles/`), la colonización y el peso trabajan en 3D, y una rama puede pasar por el hueco de una tarjeta que flota. La luz, la arquitectura, la alometría y las cortezas son las de antes |
| Hojas | Cada hoja tiene orientación: hacia dónde apunta la punta y hacia dónde mira el haz. Salen alrededor de su ramita por la filotaxis (137,5°, o 180° en el haya) y se giran hacia la luz de una página, que viene de arriba y de adelante (la pared tapa la mitad del cielo), con la inclinación de su especie (`leafAngles`: la beta de De Wit con los datos de Chianucci 2018; `LEAF_ANGLES`). En las de follaje (`rosette()`, `foliage`), la luz es sobre todo de arriba (`[u, 0,6]`; antes `[u/2, 1]`, de frente) y la punta puede apuntar hasta 0,75 en z (unos 49°; antes 0,45): con las dos cosas las láminas quedaban en el plano de la página y la mata se veía prensada |
| Matas | Los brotes de una mata (rosetas, follaje, flores, helechos, palmeras, hijuelos de suculentas y cactus) se reparten en un disco de la tierra (Vogel: el brote k a √(k/n) del centro y 137,5° del anterior) y se abren hacia afuera, a todos lados; antes iban en una fila a lo ancho con un poco de fondo. Los abanicos dísticos (calathea, maranta) son de cada brote; uno solo (la ave del paraíso, la orquídea), de frente o de tres cuartos. Las paletas de la tuna y los eslabones del cactus de Navidad crecen en el plano de su madre, girado; las horquetas del jade, cada una en el plano perpendicular a la anterior. Medido en `test/zz-fondo.test.ts`: de pie, el fondo de cada planta del vivero va de 0,7 a 1,3 de su ancho (antes, de 0,1 a 0,7 en las de follaje, flores, enredaderas y cactus de paletas) |
| El resto | Desde la tanda B cada familia tiene su profundidad propia: las rosetas y el follaje reparten sus brotes a lo hondo de la tierra y giran cada lámina hacia la luz y hacia quien mira; el pasto va en macollos con fondo; la hiedra y el pothos se separan de lo que abrazan y pasan por el hueco de una tarjeta que flota; el helecho gira sus frondas alrededor de la corona; los cactus sacan sus brazos en azimut; las suculentas son rosetas en espiral áurea de verdad. Lo que sigue en un plano (`depth: 0` en el pasto y el helecho, las hojas de las flores) se dobla en él al costo de 2D |
| Doblado | Dos grados de libertad por segmento, alrededor de dos ejes perpendiculares a él; la misma flexibilidad normalizada, así que `bend` se sigue leyendo en radianes. El viento sopla sobre todo en x, con algo de z. La pose de cada nodo es su posición y un cuaternión desde el reposo |
| Hojas que caen | Aletean de lado a lado o dan tumbos sobre su eje largo, en un plano vertical que gira lento (Andersen y otros 2005), pasan por detrás de una tarjeta que flota y se apoyan en la cara de arriba de un sólido, algo inclinadas hacia quien mira |
| Dibujo 2D | Dibuja la proyección, de atrás hacia adelante: las plantas por la profundidad de su base y, dentro de una con volumen, en dos capas; lo que pasa detrás de una tarjeta que flota se recorta donde ella está. Las hojas se escorzan |

```ts
new Garden({ cardThickness: 4 });
g.plant(tree({ depth: 0.5, leafAngles: LEAF_ANGLES.birch }), { on: "footer", at: 0.3 });
g.plant(calathea(), { on: ".card", pot: "terracotta", z: 40 });   // el macetero, 40 px más adelante
```

## En 3D: el dibujo

Desde la misma fecha el jardín dibuja en 3D con three.js si hay WebGL2 (`new Garden({ renderer:
"2d" | "3d" })`; el estilo `ink` va siempre en 2D). Los contratos para portar especies, cuerpos y
maceteros están en `ARQUITECTURA-3D.md`; el detalle, en `informes/2026-10-08-3d/render/informe.md`.

| Qué | Cómo |
|---|---|
| Lienzo | Uno, WebGL2, fijo y transparente sobre la página, sin puntero. Cámara ortográfica de frente, alineada a la página y movida con el scroll en el mismo cuadro. Las plantas que todavía no se ven se arman de antemano en los cuadros holgados (texturas y programas incluidos), para que entrar con el scroll no cueste un cuadro |
| Luz | Un sol de arriba a la izquierda y de costado para el sombreado y otro más de frente para la sombra (que caiga cerca), más cielo y suelo, con colores de la paleta (mocha, latte). El lado del sol de la copa más claro, el interior y el fondo más oscuros, las hojas translúcidas a contraluz |
| Sombras | La planta da sombra en la pared y en la cara de adelante de las tarjetas que flotan, nunca sobre un sólido pegado a la pared (su texto queda limpio) ni en la franja de pared bajo el sólido en que se apoya (el pasto o una hoja caída sobre un suelo delgado no manchan debajo); una tarjeta que flota da sombra en la pared y tapa lo que pasa detrás de ella. `new Garden({ shadow: 0.5 })` la deja a la mitad; `shadow: 0` la apaga y se ahorra su pasada |
| Ramas | Tubos con el grosor de cada nodo que siguen la física (la pose de cada nodo va a una textura), con la corteza de cada especie como textura y relieve, y el pie ensanchado |
| Hojas | Las del genoma, pintadas una vez a un atlas por planta (de haz y de envés) y dibujadas con instancias: dobladas por el nervio, curvadas, cada una con la orientación que le da la física; las agujas, como cintas. Las de las plantas de interior tienen grosor (de canto se ven como una banda con su canto, no como una línea), una sección en taza o en lomo y el aspecto de su genoma (brillo, terciopelo, cera); los pecíolos, el grosor de su hoja |
| Flores | Pieza por pieza: cada pétalo, sépalo, estambre o florecita es una instancia sobre un cuadro de dos capas (con grosor) que el sombreador arma en taza, con curva, reflejo, ondas y soldadura en tubo o campana, y que abre, se marchita y cae con el reloj de la planta sin tocar la CPU. Pétalos translúcidos a contraluz, con su acabado (terciopelo de la rosa, satín del tulipán, papel de la amapola, cera del copihue) y su dibujo (uña, mancha, venas, guías, borde de otro color, puntos). Una flor que se ve de menos de 28 px de dispositivo es una tarjeta (la flor pintada desde su inclinación): un prado de miles cuesta poco (`ARQUITECTURA-3D.md` §9) |
| Copas | En los árboles, el arbusto y la conífera, racimos de 5 a 24 hojas al final de las ramitas que viajan con su rama (no se simulan): la copa se lee como una masa con un lado de sol y un interior oscuro. `clusters: { fullness }` dice cuánta hoja lleva (5 cubre ~70 % de la elipse de la copa); `clusters: false` los saca |
| Cactus y suculentas | Cuerpos: sección en estrella con costillas, areolas, lana y espinas por instancias, brazos y paletas en azimut, flores en embudo; las suculentas, hojas carnosas en malla con la cara de arriba, la quilla y el grosor de su especie, la pruina y las puntas rojas en el sombreador |
| Hojas que caen | Con la orientación de la física, girando en 3D, secándose al apoyarse |
| Maceteros | Cuerpos de revolución con la silueta de 2D, su borde, el plato y las patas, con la piel del dibujo 2D (las 16 terminaciones) y la luz de la escena; la boca y la tierra a la vista, brillo en los esmaltes y el cobre, la esfera de vidrio transparente con la tierra adentro, la red del macetero colgado |
| Respaldo | Lo que el 3D no sepa dibujar (un dibujo registrado por quien usa la librería que no acepta una planta) se dibuja en 2D, en un lienzo encima; ninguna especie de la librería va por ahí. `stats()` agrega `renderer`, `gpuMs`, `drawCalls`, `fallback` y `clusterLeaves` |

Todas las páginas de `demo/` aceptan `?renderer=2d|3d`. `demo/comparar.html` muestra roble, arce,
abedul y piñonero en 2D y en 3D lado a lado, y `demo/flota.html` las tarjetas que flotan.

**Lo que queda del 2D.** El dibujo en Canvas2D (`src/render/`) es el respaldo: se usa con `renderer:
"2d"`, con `style: "ink"` o si no hay WebGL2. Dibuja la proyección del mismo esqueleto 3D, de atrás
hacia adelante, y recorta lo que pasa detrás de una tarjeta que flota. No dibuja los racimos de los
árboles (sus copas se ven más ralas que en 3D), y las suculentas se ven más espinudas que en
`2d-final` (el ancho de sus hojas ya no se agranda, porque tapaba contenido). Que no se rompa, pero el
esfuerzo de calidad va al 3D. Las secciones de abajo sobre cómo se dibuja cada cosa (corteza,
cactus, maceteros, hojas) describen el dibujo 2D; lo que el 3D reusa de ellas (el genoma de cada
hoja, la piel de cada macetero, la corteza de cada especie) se pinta una vez a una textura.

## Especies

| Función | Qué hace | Opciones principales |
|---|---|---|
| `tree()` | Árbol: fuste limpio, ramas madre y colonización que llena la copa, en volumen; corteza por especie. Copa `round`, `spreading`, `weeping` (sauce), `columnar`, `conical`, `flame` o `umbrella` (ver «Árboles») | `height`, `width`, `crown`, `bark`, `slender`, `bole`, `angles`, `droop`, `upturn`, `leafSize`, `blossoms`, `autumn`, `shed`, `regrow`, `depth`, `leafAngles`, `phyllotaxis`, `clusters` |
| `oak()`, `birch()`, `olive()`, `stonePine()`, `cypress()`, `araucaria()`, `quillay()`, `peumo()`, `planeTree()`, `beech()`, `willow()` | Árboles con nombre: `tree()` con la arquitectura, la esbeltez, la corteza, la hoja y los racimos de cada especie (el sauce, con cortinas de ramitas que cuelgan a plomo) | las de `tree()` |
| `sequoia()`, `mountainAsh()` | Gigantes de 2.400 px: secuoya costera y fresno de montaña (eucalipto) | las de `tree()` |
| `bush()` | Arbusto de varios tallos, medio elipsoide | `height`, `width`, `stems`, `berries`, `depth`, `leafAngles` |
| `conifer()` | Abeto: verticilos de cuatro o cinco ramas en 3D, ramillas en espina de pescado, agujas en pinceles | `height`, `width`, `droop`, `needleLength`, `clusters` |
| `fern()` | Helecho: frondas que se arquean, con pinnas. En 3D cada fronda se gira alrededor de la corona (unas vienen, otras se van) y sus pinnas se abren en la lámina, de cara a la luz (`species/fern.ts`) | `height`, `fronds`, `spread`, `curl`, `depth` (0: en un plano) |
| `grass()` | Pasto a lo largo de un borde, en macollos (abanicos de 2 a 6 hojas, cada uno con otro azimut) repartidos en una franja de fondo; en 3D, hojas como cintas dobladas en V (`render3d/grass3d.ts`) | `height`, `density`, `lean`, `tuft`, `depth` (0: en un plano) |
| `flowers()` | Un prado a lo largo de un borde, con pasto opcional: cinco formas de flor (cinco pétalos con brillo, estrella, copa escotada, compuesta, campanita) en manchas; con `petals`, la flor simple de antes | `height`, `density`, `size`, `petals`, `forms`, `grass` |
| `flowering()` | Una mata con flores del motor de flores (`flowers/`, ver `ARQUITECTURA-3D.md` §9): brotes repartidos, roseta basal, varas que ceden a su peso, hojas en la vara y en la punta una inflorescencia (solitaria, racimo, espiga, umbela, corimbo, panícula, bola) de flores con genoma, que abren, se marchitan y caen | `flower`, `inflorescence`, `stems`, `height`, `size`, `open`, `leaf`, `basal`, `stemLeaves`, `bloomSpeed` |
| `tulip()`, `rose()`, `sunflower()`, `dahlia()`, `peony()`, `cosmos()`, `chrysanthemum()`, `carnation()`, `calla()`, `iris()`, `lily()`, `agapanthus()`, `hydrangea()`, `lavender()`, `foxglove()`, `lupine()`, `snapdragon()` | Las de jardín y de florista (`species/garden.ts`), cada una con su porte, su genoma y sus variedades de color (`rose.varieties`: roja, rosada, amarilla, blanca, 'Peace', mosqueta). Se ven en `demo/jardin.html` | las de `flowering()`, `variety`, `scale` (todo más grande o más chico); la hortensia, `ph` |
| `poppy()`, `daisy()`, `dandelion()`, `bellflower()`, `cornflower()`, `clover()` | Las silvestres (`species/wild.ts`): amapola de papel con el botón colgante, margarita, diente de león con sus relojes entre las flores, campanula, aciano, trébol. En `demo/silvestres.html` | las de `flowering()`, `variety`, `scale` |
| `alstroemeria()`, `ananuca()`, `calceolaria()`, `chagual()`, `pasithea()`, `copihue()` | Las chilenas: alstroemeria (lirio del campo), añañuca, capachito (topa-topa, la bolsa con puntos), chagual (la panícula gigante con la punta estéril de cada rama), azulillo y el copihue, una enredadera de hojas coriáceas con campanas cerosas colgantes (las de `vine()`) | las de `flowering()` (el copihue, las de `vine()`), `variety`, `scale` |
| `wildMeadow()` | Un prado mezclado a lo largo de un borde: muchas especies en manchas, cada una con su altura, su flor y su inflorescencia, con pasto. `mix: "wild"` (amapolas, acianos, margaritas, milenrama, botón de oro, campanulas, tréboles, dientes de león) o `"chilean"` (el desierto florido: añañucas, azulillos, alstroemerias, capachitos), o una lista propia (`MEADOWS`). Con `bloomSpeed` sigue floreciendo: unas flores se van y otras abren | `mix`, `density`, `scale`, `grass`, `depth`, `lod`, `bloomSpeed` |
| `vine()` | Enredadera que abraza el perímetro de un elemento (en un macetero no: sus guías salen de la tierra hacia todos lados, pasan sobre el borde y cuelgan por fuera, por delante, por detrás y por los costados), con guías que cuelgan del borde de abajo y, con `drape`, de los costados, y zarcillos. Se detiene donde el borde se apoya en otra cosa. Con `climb` trepa por la pared desde el borde (la hiedra con sus raíces): pasa por detrás de lo que flota y rodea lo demás. Si la tarjeta flota la teje por el hueco de atrás (`weave`), y sus guías que caen tras una tarjeta que flota pasan por el hueco y salen por abajo | `length`, `direction`, `strands`, `drape`, `strandLength`, `tendrils`, `climb`, `weave`, `depth` |
| `monstera()` | Costilla de Adán: hojas viejas afuera, cortadas y agujereadas; las nuevas al centro, enteras; la más nueva, enrollada | `count`, `height`, `size`, `maturity`, `unfurl` |
| `alocasia()` | Pecíolos erguidos, hojas en flecha de nervios blancos que cuelgan con la punta hacia abajo | `count`, `height`, `size` |
| `calathea()` | Hojas dibujadas, de envés morado | `count`, `height`, `size` |
| `banana()` | Pseudotallo verde y hojas enormes que se arquean y se rasgan | `stem`, `size`, `count` |
| `pilea()` | Monedas peltadas sobre pecíolos finos | `count`, `size` |
| `fiddleLeaf()` | Ficus lira: un tallo con hojas grandes y onduladas a lo largo | `stem`, `count`, `size` |
| `fittonia()`, `maranta()`, `anthurium()`, `caladium()`, `begonia()`, `birkin()`, `peperomia()`, `coleus()`, `syngonium()`, `tradescantia()` | Plantas de hoja de color: venas blancas, rojas o plata, rayas, bandas y zonas (ver «Color y nervaduras») | las de `rosette()` |
| `echeveria()`, `aloe()`, `haworthia()`, `cooperi()`, `agave()` | Suculentas en roseta: la roseta 3D proyectada de perfil, de hojas carnosas (ver «Suculentas»). Con hijuelos el aloe, la haworthia y el agave; vara floral la echeveria | `size`, `count`, `pups`, `flower`, `marginata` (agave) |
| `jade()` | Crassula ovata: arbolito de tronco grueso, hojas carnosas de borde rojo en pares decusados solo en las puntas | `height`, `width`, `leafSize`, `flowers` |
| `burrosTail()`, `pearls()` | Cola de burro y collar de perlas: colas que pasan sobre el borde del macetero y cuelgan derecho, en un macetero hacia todos lados (contra la pared, las de atrás se giran al costado) | `strands`, `length`, `leafSize` |
| `lithops()` | Piedras vivas: pares de hojas truncadas, con la ventana arriba y una margarita a veces | `count`, `size`, `flower` |
| `sansevieria()`, `spiderPlant()`, `areca()`, `kentia()`, `zamioculcas()`, `strelitzia()`, `rubberPlant()`, `peaceLily()`, `orchid()`, `bostonFern()` | Especies de interior: Sansevieria, cinta con estolones, palmeras, zamioculca, ave del paraíso, gomero, espatifilo, orquídea y helecho de Boston (ver «Tallos y especies de interior») | las de `rosette()` o propias (`height`, `size`, `runners`, `leaflets`…) |
| `rosette()` | La especie de la que salen las anteriores: una mata de brotes repartidos en la tierra, con tallos casi derechos; las hojas viejas afuera y abajo, las nuevas al centro y arriba. O un tallo con hojas a lo largo | `leaf`, `shoots`, `clump`, `spread`, `droop`, `hang`, `arch`, `youngSize`, `stem`, `along` |
| `saguaro()`, `quisco()`, `oldMan()`, `barrel()`, `mammillaria()`, `copiapoa()`, `opuntia()`, `trigona()`, `schlumbergera()` | Cactus: volúmenes con costillas, areolas y espinas, no ramas con hojas (ver «Cactus») | las de `cactus()` |
| `cactus()` | La especie de la que salen los cactus: columna con brazos, globo o mata de globos, paletas, candelabro o colgante | `form`, `height`, `width`, `ribs`, `depth`, `twist`, `arms`, `armsAt`, `heads`, `segments`, `segment`, `flowers`, `fruits`, `tone`, `style`, `colors` |

Todas aceptan `colors` para cambiar colores, `bend` para cambiar cómo se doblan,
`leafMotion` para cómo aletean sus hojas y `leaf` para el genoma de sus hojas. Una especie
nueva es un objeto con un método `grow(ctx)` que devuelve un esqueleto (`SkeletonBuilder`).
La física y el dibujo no saben qué especie están moviendo.

## Árboles

Un árbol hecho solo por colonización del espacio parece una nube: todas las ramas salen del
mismo punto. `tree()` arma primero la arquitectura (Weber y Penn 1995, Hallé y Oldeman) y la
colonización solo llena la copa desde ella. Los números salen de `referencias/arboles-y-tallos.md`.

| Qué | Cómo |
|---|---|
| Fuste limpio | Ninguna rama bajo `bole` (fracción del alto: 0,2 en el roble, 0,58 en el piñonero). La colonización no ramifica desde ahí |
| Ramas madre | Salen del tronco con un ángulo que se cierra con la altura (`angles`, en grados: 70° abajo y 40° arriba en el roble) y un azimut que gira 137,5° (`whorl: 5` en la araucaria, en pisos). Se ven de perfil: la que apunta hacia quien mira se ve corta y empinada |
| Excurrente o decurrente | En las coníferas el tronco llega a la punta (`excurrent`); en las frondosas se abre en dos o tres horquetas (`forks`, a `forkAngle` de la vertical, donde termina el tronco: `trunkTop`) |
| Reiteración | Un árbol templado adulto repite su modelo desde las ramas gruesas: cada horqueta, y cada rama madre larga, arma su propia cúpula (`reiteration`: la parte de la copa que va a las cúpulas; 0 por omisión). Las horquetas que reiteran apuntan al borde de la copa y se quedan a dos tercios, así que las cúpulas juntas dibujan una copa redonda de bultos. Es lo que hace el roble solitario: tronco corto y grueso que se abre bajo en cuatro, y una copa de copas más ancha que alta |
| Peso y luz | Después de crecer, cada rama baja según cuán horizontal está y cuánto cuelga de ella (`droop`), y las puntas vuelven hacia arriba (`upturn`, negativo para que cuelguen). El roble solitario hace la S, con las bajas caídas; en el roble y la haya de bosque, calibrados con árboles escaneados (ver «La tabla de árboles»), las ramas caen menos y las puntas suben más. Las bajas caen más; cada rama con su azar (±50 %). Lo que el peso metería en un div no se dobla |
| Ramitas | Laterales espaciadas (dos nodos de aire a cada lado) y zigzag simpodial (`zigzag`). La luz de la copa es más densa en la cáscara, pero el interior no queda vacío, y cada rama ve la luz a 6,5 pasos (`influence`) y la consume a 1,4 (`kill`): con el interior vacío y una vista corta, las laterales cruzaban derechas hasta la cáscara, paralelas, como un peine |
| Grosor | Alometría: el diámetro de la base es `H / slender` (esbeltez; 16 el roble solitario, 33 el de arboleda, 38 el abedul, 9 un olivo viejo, 24 la secuoya). Los radios de Leonardo se escalan por un solo factor, así que la regla se conserva con su exponente (`leonardo`, 1,8 a 2,3) |
| Gigantes | Pasados los 600 px, lo que una rama sube al crecer se mide en fracción del árbol, no en px (si no, un roble de 6 m paraba sus ramas gruesas en V). El paso de crecimiento crece con el alto (`8 · (H/600)^0,42` px), así que una secuoya de 2.400 px tiene unos 1.200 nodos y no diez veces los de un árbol de jardín. Lo que queda fuera de la ventana no se dibuja (ramas, corteza ni hojas) |
| Color | Seis tonos de tallo por grosor y altura: el pie, el tronco, las ramas, el tronco alto (el rojizo del pino), las ramitas y los brotes verdes |

**Corteza** (`bark`, `src/render/bark.ts`). Ocho familias: fisuras (roble, quillay), fibras
(secuoya, alerce, ciprés), placas con grietas negras (pino, piñonero, araucaria), parches
(plátano), lenticelas (abedul, ficus), lisa (haya, peumo), surcos en hélice con huecos (olivo) y
tiras con una media áspera abajo (eucalipto). Las marcas se reparten por el ángulo alrededor
del eje y se proyectan, así que cerca del borde se juntan y se angostan; son anchas abajo y no
hay en las ramitas. Encima, una franja de sombra y un filo de luz translúcidos, collares donde
sale una rama gruesa, algún nudo, y el pie: el ensanche de raíces de Weber y Penn y, en la
secuoya y el ficus, contrafuertes más altos del lado contrario a la inclinación. Los colores de
cada especie están en la paleta (`barks`), en Mocha y Latte. Se construye una vez por planta,
en el marco de tramos de seis segmentos, y en cada cuadro solo se estampa con la
transformación de cada tramo; si nada grueso se movió, se repinta lo del cuadro anterior.
Todos los polígonos de una capa giran en el mismo sentido (si no, al solaparse se anulan y
dejan huecos), y el trazo y la corteza de un árbol se recortan en la línea del suelo: el
remate redondo de un tronco grueso no asoma sobre el div de abajo.

**La tabla de árboles** (`src/species/tree-table.ts`; legible en `referencias/tabla-de-arboles.md`).
Cada árbol con nombre es un registro de la tabla, y `trees.ts` lo arma de ahí (`fromTable`). El
registro tiene la arquitectura botánica (el modelo de Hallé y Oldeman: tronco monopódico o
simpódico, ejes ortótropos o plagiótropos, crecimiento rítmico o continuo, flor terminal o lateral,
y la forma adulta, excurrente o decurrente), la forma que mueve el generador (copa, fuste, ángulos,
niveles, giro, caída y vuelta, esbeltez, Leonardo) y lo que es del dibujo (corteza, hoja, racimos).
Cada valor dice de dónde sale: medido en árboles reales, de la literatura para la especie o para el
género, o estimado a ojo, con la cita. Los modelos salen de Hallé, Oldeman y Tomlinson 1978, cuyas
listas por modelo se leyeron en el original. De la arquitectura, el generador solo usa la forma
adulta (excurrente) y las ramas por piso; lo demás documenta. Un árbol templado sigue su modelo
solo de joven: de adulto lo reitera.

La forma depende de dónde creció el árbol. `form` es la del que crece solo, en un parque o un potrero,
y es la que dibuja la librería. `forest`, si está, es la del mismo árbol en bosque: compite por luz, y
sale angosto, alto y de ramas que suben. `fromTable("oak", "forest")` lo arma (`lab.html?especie=oak&habito=forest`).
Los árboles escaneados crecieron en bosque, así que lo medido va ahí: el roble y la haya de bosque
están calibrados contra ellos, con su ancho y su esbeltez reales. Al principio se calibró con ellos el
roble que dibuja la librería, y salió una pelota en un palo
(`informes/2026-10-11-tabla-de-arboles/informe.md`, parte 3).

`demo/gigante.html` es un artículo largo con una secuoya (o un fresno de montaña) de 2.400 px
que crece a su lado y esquiva los párrafos y las notas al margen.

## Cactus

```ts
g.plant(saguaro({ height: 300, arms: 3, flowers: 4 }), { on: "footer", at: 0.7 });
g.plant(mammillaria(), { on: ".card", pot: { shape: "bowl", width: 90, height: 30 } });
g.plant(schlumbergera(), { on: ".riel", edge: "bottom", pot: { shape: "terracotta", hang: 60 } });
```

Un cactus no es una rama con hojas: es un volumen. El esqueleto es el eje de cada parte (un
tallo, un brazo, una paleta, un eslabón) y lleva aparte el medio ancho del cuerpo en cada nodo
(`sk.body`). Con eso el dibujo pinta el volumen (`src/render/body.ts`) y la física choca con el
cuerpo y no con el eje. Los números salen de `referencias/cactus-y-suculentas.md`.

| Qué | Cómo |
|---|---|
| Costillas | Costilla k en θ = 2πk/N + φ0 (más `twist` por px de alto): la cresta a R·sin θ, el valle a R·(1 − d). Las caras entre cresta y valle se pintan de atrás hacia adelante en cinco tonos planos, por la normal contra una luz de arriba a la izquierda (con histéresis a lo largo de cada cara: el vaivén del eje no la parte en bloques); la pendiente del ancho inclina la normal, así que la cúpula tiene el techo iluminado. La silueta sale sola de las crestas que pasan por el borde. Un surco más oscuro marca cada valle. Con `ribs: 0`, un cuerpo liso |
| Areolas y espinas | Sobre las crestas, desfasadas medio paso entre costillas vecinas (la espiral vista de frente), más juntas en la corona. Cada espina es una dirección en 3D (a lo largo, alrededor, hacia afuera) proyectada: en las crestas de frente la central se ve de punta y las radiales son una estrella chata; en las del borde salen de lado a largo completo, y la silueta es donde se leen. Nuevas arriba (doradas, rojizas), grises abajo. La lana encima, y un mechón en el ápice |
| Tubérculos | En la Mammillaria no hay costillas: areolas en espiral de ángulo áureo, espaciadas para que la densidad sea pareja (Δs = paso² / 2πR), cada una sobre un cono corto con su luz y su sombra |
| Brazos | Salen del tallo casi horizontales, hacen un codo de radio 1 a 1,5 diámetros y suben paralelos (la Y del saguaro, no la T); más delgados que el tallo y, en general, más bajos. Van detrás del tallo, un poco más oscuros. En el quisco nacen bajos y suben pegados; en la trigona, el candelabro apretado. De vez en cuando, en un saguaro grande, uno caído por la helada |
| Paletas y eslabones | Planos de corte elíptico, girados hacia el costado: de frente se ven anchos, de canto un huso (el ancho aparente va con abs(cos ψ), nunca menos que el grosor). Cada uno nace del canto del anterior; la unión es delgada y es lo que cede. Las paletas de una misma tuna son parejas (0,8 a 1 del largo de la base, apenas menores arriba) y suben en abanico, con areolas en quincunce, gloquidios y tunas en el canto; las viejas se ponen leñosas, las nuevas traen hojitas. Los eslabones de la Schlumbergera se arquean por su peso y cuelgan del macetero, con dos dientes en la punta truncada y la flor al final |
| Lo propio | El pelo blanco del viejito, que la base pierde; la V clara y las hojitas en gota de los tramos de arriba de la trigona (la `rubra`, granate); la Copiapoa gris tiza con espinas negras; la corona de flores de la Mammillaria y el anillo amarillo del barril |
| Esquivar | Un brazo que no cabe (inflado por su radio) no nace, y un tallo que topa con algo se queda más bajo, con su cúpula: un cactus no se tuerce buscando la luz. Un brazo tampoco pisa a otro. Sobre la tierra se apoyan; lo que cuelga junto al macetero no lo toca con su cuerpo. Nada crece hacia afuera de la página con su cuerpo ni con la flor de la punta |
| Rigidez | Un columnar gira 0,025 rad con viento sostenido (`bend`), las paletas 0,08 y la Schlumbergera 0,22, y en ellas cede la unión. La física choca con el radio del cuerpo de cada nodo (`body.clear`), no con el tope de 3 px de las ramas; lo que está a menos de un radio de su ancla nace apoyado en ella y no choca |
| Dibujo | Cada parte se pinta una vez en una imagen, con todo su detalle, y en cada cuadro se estampa girada con la cuerda de su eje (y escalada desde su base mientras crece). Lo que no se ve no se estampa. A tinta, el contorno, y lo de adelante tapa lo de atrás |
| Color | Por especie, con las recetas Catppuccin de la referencia (§5) en mocha y latte; en una paleta propia se deducen de sus colores. `colors` cambia cualquiera (`body`, `spineNew`, `spineOld`, `wool`, `flowers`, `fruit`…) y `tone` toma el de otra especie |

`demo/cactus.html` es la hoja de contacto: arriba los nueve en maceta, abajo en el suelo, con
una nota sobre el saguaro (`&tema=latte`, `&semilla=2`, `&flores=0`, `&estilo=ink`, `&crecer=4`,
`&dpr=2` para mirar el detalle aunque la pantalla no lo tenga).

## Maceteros

```ts
g.plant(monstera(), { on: ".card", pot: { shape: "cone", width: 84, height: 62 } });
g.plant(calathea(), { on: ".card", pot: "terracotta" });
g.plant(vine({ leaf: "pothos", drape: 0.5 }), { on: ".card", edge: "bottom", pot: { shape: "terracotta", hang: 50 } });
```

Con `pot`, la planta crece de la tierra del macetero. En el borde de arriba del elemento,
el macetero se apoya; en el de abajo, cuelga de tres cuerdas a `hang` px. Para la planta es un
div más: su borde de arriba es la tierra, así que cualquier especie crece en él sin saber que
es un macetero (salvo lo que cuelga: con `ctx.pot`, la enredadera, la cola de burro y el collar
de perlas sacan sus guías hacia todos lados y las dejan caer por fuera de él, `species/trail.ts`).
Para todo lo demás es un cuerpo con fondo: las hojas chocan con él (con su diámetro en z), las que
caen se apoyan en su borde, y si el elemento se mueve, el macetero, la planta y las hojas apoyadas
se van con él.

| Forma | Qué es | Por omisión |
|---|---|---|
| `terracotta` | Maceta de barro: boca con banda, cuerpo que se angosta, plato | 62 × 56 px, barro, con plato |
| `cylinder` | Cilindro de cerámica, de esquinas suaves | 58 × 60, cerámica |
| `cone` | Cono facetado sobre tres patas de madera | 74 × 56, oscuro, patas de 16 px |
| `bowl` | Cuenco bajo de piedra | 70 × 30, piedra |
| `trough` | Jardinera larga de tablas, para pasto y flores | 170 × 34, madera, con pies |
| `basket` | Canasto tejido | 64 × 52, mimbre |
| `hex` | Prisma hexagonal facetado que se angosta: con una cara de frente (tres caras: luz, medio, sombra) o con una arista (dos); la boca es un hexágono | 62 × 54, terrazo |
| `fluted` | Acanalado: once canales a la vista, cóncavos (luz y sombra al revés que el cuerpo), más angostos hacia la silueta; el labio ondula | 60 × 58, gres moteado |
| `urn` | Urna con pie, el vaso de Anduze: labio enrollado, panza en el tercio de arriba, cintura y pie de 0,45 del ancho; guirnalda en relieve con rosetas, un medallón y dos bandas | 66 × 76, esmalte reactivo |
| `tall` | Jardinera alta, de 1,2 a 2 veces su ancho: redonda con la boca acanalada (el fibrocemento de Willy Guhl) o cuadrada | 46 × 88, concreto |
| `bonsai` | Bandeja de bonsái sobre dos pies de nube: con labio hacia afuera o de canto redondo; sin esmaltar, de gres pardo | 104 × 20, pies de 3 px |
| `kokedama` | Bola de musgo atada con hilo, un poco aplastada arriba, sobre un plato de pizarra (colgada, sin plato) | 50 × 38, musgo |
| `crate` | Cajón de tablas horizontales de pallet, con rendijas que dejan ver la tierra, listones en las esquinas, clavos y un sello quemado | 126 × 44, madera |
| `selfwater` | Autorriego: el macetero liso con la maceta de adentro asomando, la junta del depósito, un visor con el nivel del agua y su flotador, y la boca de llenado | 58 × 62, negro mate |
| `globe` | Esfera de vidrio: la tierra al nivel del ecuador, vista por dentro en capas (grava, carbón, tierra), la cúpula de arriba con su abertura y sus reflejos; colgada, de tres cuerdas | 58 × 22 (la cúpula se dibuja encima), vidrio |

Opciones: `width`, `height`, `finish` (`clay`, `ceramic`, `dark`, `stone`, `wicker`, `wood`,
`reactive`, `speckled`, `concrete`, `matteblack`, `terrazzo`, `copper`, `painted`, `dipped`,
`moss`, `glass`), `color`, `saucer`, `legs`, `hang`, `tag`. Cualquier forma acepta cualquier
terminación (un cajón pintado, una urna de cobre). `POT_SHAPES` y `POT_FINISHES` traen la lista
para armar catálogos. Se dibujan con la misma gramática que las hojas: color
plano, en franjas que siguen la curva del cuerpo (la izquierda iluminada, la derecha en sombra).
La boca se ve un poco desde arriba: el espesor del borde, la pared de adentro y la tierra
hundida, con grumos y perlita. Cada material tiene lo suyo, decidido con el azar de cada
macetero:

| Material | Detalle |
|---|---|
| Barro | anillos del torno, la base húmeda más oscura, velos de sal, a veces musgo, granos de la arcilla, una desportilladura |
| Cerámica | esmalte brillante, el pie sin esmaltar con chorreaduras, a veces moteado o una franja de color |
| Oscura | facetas, a veces una línea de bronce, rayones; en el cono, patas de madera con travesaño y punteras de bronce |
| Piedra | motas claras y oscuras, poros |
| Mimbre | tejido que pasa por encima y por debajo, borde trenzado en espiga |
| Madera | tablas con juntas, veta y clavos, y pies |
| Esmalte reactivo | se junta abajo, más intenso; se adelgaza en el labio y en las aristas y deja ver el barro (el «quiebre»); chorros que bajan desde la boca, más anchos y claros en la punta, y se frenan antes del pie sin esmaltar |
| Gres moteado | crema mate con motas de manganeso de 0,5 a 1 px repartidas parejo y alguna de 1,5; motas de hierro que florecen con un halo; el pie sin esmaltar |
| Concreto | gris con poros de aire (hasta 4 px, con la luz en el labio de abajo), granos, manchas, humedad abajo, la junta del molde y el borde gastado |
| Negro mate | sin brillo: las franjas de luz y sombra a la mitad del contraste, un filo más claro en la boca, algún rayón |
| Terrazo | fragmentos de piedra (rojo Verona, verde Alpi, negro, ocre, gris) en una matriz clara, un tercio de la superficie, de 1 a 4,8 px y de 3 a 6 lados; cerca de la silueta se ven de canto |
| Cobre | metal pardo con manchas de tenorita, reflejos en bandas, verdín que chorrea desde el labio y se junta en el pie a manchones, el borde que se toca cobrizo y un segundo reflejo del lado de la sombra |
| Pintado | sobre cerámica crema: rayas a mano de grosor desparejo, o lunares en tresbolillo que se ven de canto hacia la silueta (en una cara plana, como el cajón, van derechos y sin escorzo) |
| Sumergido | el pie en barro crudo, una línea de esmalte inclinada y ondulada con gotas; a veces un segundo baño en la boca, y donde se superponen, otro tono |
| Musgo | matas más claras y más oscuras, grumos que asoman por la silueta; en la kokedama, el hilo cruzado en círculos máximos, solo la mitad de adelante |
| Vidrio | apenas teñido, con la tierra por capas a la vista, reflejos y el canto; en la boca, solo el borde |

A veces una etiqueta clavada en la tierra (`tag`). Colgado, va en un macramé: argolla, nudo de
reunión, cuerdas con nudos, una red en rombo alrededor de la maceta y una borla abajo. Con todo
ese detalle, cada macetero se pinta una vez en una imagen y se estampa en cada cuadro.

Las formas y terminaciones nuevas salen de `referencias/especies-y-maceteros.md` (proporciones,
colores en hex que conviven con Catppuccin, y de dónde sale cada cosa). Sus tonos van en
`pots` de cada paleta, con un nombre por tono (`reactive`, `reactiveRun`, `chipRed`…); en una
paleta propia que no los traiga se derivan de los seis de siempre. `demo/macetas.html` es una
hoja de contacto: todas las formas (`?ver=terminaciones` para las terminaciones,
`?m=hex:copper,urn` para una lista propia, `&tema=latte`, `&colgar=1`, `&semilla=2`).

## Hojas

Cada hoja se construye una vez, al crecer la planta, con su propio azar: ninguna se repite.
Sale de un **genoma** (`src/leaves/spec.ts`) que describe la hoja como la botánica: silueta
(base cuneada, redondeada, acorazonada o sagitada; ápice agudo o acuminado), margen (entero,
aserrado, doblemente aserrado, dentado, crenado, ondulado o lobulado), nervadura (pinnada,
palmeada, paralela o radial) y lo que la especie tenga de propio.

```ts
tree({ leaf: "maple", autumn: true })      // arce
tree({ crown: "weeping", leaf: "willow" })  // sauce
vine({ leaf: "pothos" })                    // pothos jaspeado
tree({ leaf: leafSpec("oak", { defects: 1.5 }) })  // un roble maltratado
```

Genomas incluidos: `elliptic`, `ovate`, `obovate`, `lanceolate`, `cordate`, `orbicular`,
`birch`, `serrate`, `willow`, `oak`, `maple`, `ivy`, `ginkgo`, `pothos`, `philodendron`,
`monstera`, `alocasia`, `calathea`, `banana`, `fiddle`, `pilea`, `pinna` (helecho), `strap`
(pasto, dracena) y `needle` (agujas). De color y nervaduras de contraste: `fittonia`,
`fittoniaRed`, `maranta`, `alocasiaFrydek`, `anthurium` (clarinervium), `gloriosum`, `birkin`,
`caladium`, `begoniaRex`, `coleus`, `tradescantia`, `peperomia` (sandía), `calatheaOrnata`,
`calatheaOrbifolia` y `syngonium`; de color propio, `rubber` (Ficus elastica), `zamioculcas`,
`eucalyptus` y `pothosNeon`. De las especies de interior: `sansevieria`, `chlorophytum`, `areca`,
`kentia`, `strelitzia`, `spathiphyllum`, `phalaenopsis` y `nephrolepis`. Carnosas (ver «Suculentas»): `echeveria`, `aloe`, `haworthia`, `cooperi`,
`agave`, `jade`, `sedum`, `pearl` y `lithops`. En total, 60 en `LEAVES`; los árboles con
nombre traen además las suyas como `LeafSpec` en el preset (olivo, quillay, peumo, plátano,
ciprés, eucalipto). Un genoma propio es un objeto `LeafSpec`.

### Color y nervaduras

Cada especie tiene su color, no el verde de la paleta: el genoma lo pide por nombre
(`color: { blade: "deep", vein: "white", halo: "limeHalo" }`) y la paleta lo resuelve
(`leafTone`), así que mocha y latte siguen cada una su gramática y una paleta propia lo saca
de sus colores. Si la especie pide `colors.leaves`, o es otoño, mandan esos. Los tonos salen
de `referencias/hojas-y-nervaduras.md`: patentes de plantas en códigos RHS, fotos medidas y
recetas Catppuccin que conservan el contraste vena/lámina de cada especie.

| Qué | Cómo |
|---|---|
| Color de la planta | El tono del genoma, corrido un poco por planta (dos fitonias no son idénticas), y tres vecinos más claros y oscuros para la profundidad. Monstera brillante, alocasia Polly verde azulado, ficus lira y hiedra oscuros, banano medio, eucalipto glauco, pothos neón lima, caladio rosado |
| Dentro de la planta | El brote sale de su color (`young`: rojo en la fitonia roja, bronce en el anthurium y el ficus, pálido en la Birkin) y se pone verde al crecer; las viejas, más oscuras y alguna amarilla; las hojas de arriba, más claras que las de abajo |
| Jerarquía de las venas | Nervio central (1.er orden), primarias de las palmeadas y acródromas, secundarias a la mitad de ancho (Murray con n = 2), y el reticulado de 3.º y 4.º orden en las hojas detalladas que lo piden (`reticulate`). `loops`: arcos antes del margen; `marginal`: una vena por el borde |
| Venas de contraste | `color.vein` (y `midrib` si el nervio es de otro color); `colored` dice hasta qué orden llega. Halo junto a la vena (`halo`, con plumas en la Frydek y el clarinervium). En el envés las venas pierden el color. Las venas de contraste tienen un ancho mínimo en px (nervio 1,1, secundarias 0,75, reticulado 0,6) y el reticulado de color empieza en hojas de 24 px: sin eso, la red blanca de una fitonia en maceta (hojas de 25 a 35 px) quedaba bajo el píxel y se veía gris. En las hojas chicas, el nervio central va en el color de contraste |
| Dibujos | `pinstripe` (Birkin, rayas crema, alguna hoja toda verde), `pairs` (Calathea ornata, pares rosados que se ponen blancos), `bands` (orbifolia, plata ancha entre las secundarias), `blaze` (maranta, llama clara con borde en espina de pescado y manchas oscuras), `zones` (begonia y coleus, el centro de otro color y manchas plata), `stripes` (Tradescantia, dos franjas plata). `color.margin` pinta una banda en el borde |

Todo el dibujo de la especie va en la imagen de la hoja grande, que se pinta una vez: no
cuesta nada por cuadro.

Lo que hace que cada hoja sea distinta y parezca real:

| Qué | Cómo |
|---|---|
| Asimetría | Las dos mitades se construyen por separado, cada una con su azar: ancho, silueta y lóbulos distintos |
| Edad | Las jóvenes son más chicas, más claras y amarillentas; las viejas, más oscuras y con más daño. En una roseta, las viejas están afuera y abajo |
| Madurez | En la Monstera decide los cortes y los agujeros: la juvenil es un corazón entero, la adulta tiene ranuras hasta cerca del nervio y una fila de agujeros. Las ranuras van entre las nervaduras, con la boca ancha y la punta de cada tira redondeada |
| Defectos | Mordidas de insecto en el borde, agujeros con el borde seco, puntas secas con un halo amarillo, bordes quemados, manchas y, en algunas viejas, amarilleo. Más cuanto más vieja y cuanto más alto `defects` en el genoma |
| Rasgaduras | En el banano, cortes finos a lo largo de las nervaduras paralelas; algunos se abren y las tiras se separan |
| Dibujo propio | Jaspeado de crema en el pothos, plumas oscuras en la calathea, nervios blancos en la alocasia, envés morado |
| Luz | La mitad que mira hacia arriba se aclara, como en una hoja doblada por el nervio. Las brillantes (pothos, alocasia, ficus) se aclaran más |
| Giro | Cada hoja tiene su giro en torno al nervio, y el viento la tuerce: a ratos se ve de canto y a ratos el envés, más claro. Las que caen dan vueltas mientras bajan |
| Curvatura | El nervio se curva un poco en cada hoja; en las grandes que cuelgan (banano, Monstera), hacia el suelo |
| Peso | La frecuencia del aleteo va con la raíz del largo: una hoja de Monstera se mece lento, una de abedul tiembla |
| Hojas caídas | Conservan su forma y su color, y una vez apoyadas se van poniendo café |

Para que miles de hojas quepan en un cuadro hay dos niveles de dibujo. Las chicas (menos de
22 px) se simplifican con una tolerancia de un cuarto de píxel y se dibujan en lote, un
relleno por color. Las grandes se pintan una vez en una imagen propia, recortadas a su
silueta, con todo su detalle, y en cada cuadro solo se estampan giradas y escaladas. Una hoja
larga pero de menos de 6 px de ancho (`NARROW_PX`: un folíolo de palmera, una hoja de sauce)
va en lote, porque su detalle no se ve; salvo que lo propio de la especie viva en el detalle:
un dibujo (las bandas de la Sansevieria) o un nervio de contraste de más de un píxel (la
franja crema de la cinta). Con eso una palmera bajó de ~1,7 a ~0,6 ms por cuadro. Las hojas
que quedan a más de 160 px fuera de la ventana no aletean: siguen a su rama y siguen sin
entrar en los divs.

`demo/hojas.html` es un herbario: cada genoma en ocho hojas, de la más joven a la más vieja,
más el envés y la misma hoja a tamaño de árbol. Sirve para afinar un genoma mirándolo.

## Tallos y especies de interior

Un tallo real no es un arco de círculo. Pecíolos, varas florales, frondas, hojas de pasto y
guías salen de una sola curva (`src/species/elastica.ts`), con tres cosas tomadas de
`referencias/arboles-y-tallos.md` §6:

| Qué | Cómo |
|---|---|
| Se endereza | Gravitropismo con propiocepción (Bastien y otros, PNAS 2013): la inclinación de la base se pierde como `A0·e^(−s/Lc)`. Con `settle` (Lc sobre el largo) corto hay un codo abajo y el resto sube derecho (alocasia, anthurium, caladio); largo, un arco amplio; sin valor, no se endereza (calathea, que sigue casi derecha; la Monstera y el espatifilo, que con `settle` abrían los pecíolos en V, como rayos rectos) |
| Cede a su peso | La curvatura es `M/EI`: el peso de lo que cuelga por su brazo horizontal, con `EI ∝ r⁴` y el peso ∝ r². Un tallo vertical no se dobla; uno inclinado, sí, y más si lleva carga en la punta (`load`: la lámina, la flor, la plantita). `sag` es lo que bajaría la punta de un tallo horizontal; en `rosette()` es `droop` × 3, porque un pecíolo de 20–40° carga la mitad de brazo o menos: así las rosetas de siempre conservan el arco que tenían |
| La punta vuelve a la luz | `lift` endereza el último tramo: el peso baja el tallo y el tropismo levanta la punta, y sale la S (Jirasek, Prusinkiewicz y Moulia 2000) |
| Variedad | Cada brote con su azar, ±30 % en inclinación, enderezamiento y peso (`varied`) |
| Se apoya | Un tallo que cae sobre el borde del macetero gira lo mínimo para pasar por encima y vuelve a caer (`clearTurn`): así cuelgan los estolones de la cinta, las frondas del helecho de Boston y las raíces de la orquídea. Además del margen, mira que el tramo no corte la esquina de la caja (lo que corre por la tierra la cortaba). En un macetero (`ctx.pot`) lo hace en 3D, en el plano de su azimut: se levanta en ese plano hasta pasar y vuelve a caer. Las demás especies se siguen cortando donde topan |

Dónde se usa: los pecíolos de `rosette()` (opciones `settle`, `load`, `lift`, `vary`); las
hojas de `grass()` (la base derecha y la punta que cae, ∝ largo³: el pasto de 26 px casi no se
dobla y el de 110 px se arquea como una fuente; `droop`); las varas de `flowers()` (una S suave,
y algunas cabecean como el botón de la amapola: `nod`); las frondas de `fern()` (las del centro
erguidas, las de afuera arqueadas, y báculos que se desenrollan de la base a la punta:
`croziers`); las guías de `vine()` (salen del borde, cuelgan y levantan la punta); y las ramas
de `conifer()` (bajan por el peso y suben la punta en el último tercio: `upturn`).

Especies nuevas, en `src/species/foliage.ts`, con sus genomas al final de `LEAVES`. Formas,
cuentas y colores de `referencias/especies-y-maceteros.md`:

| Función | Qué hace | Opciones |
|---|---|---|
| `sansevieria()` | Espadas rígidas con bandas gris azuladas, en varias rosetas; casi no se mueven | `rosettes`, `leaves`, `height`, `variety: "laurentii"` (margen amarillo) |
| `spiderPlant()` | Cinta: hojas con franja crema que se arquean hasta el borde, estolones que caen con plantitas y raicillas | `count`, `size`, `runners`, `runnerLength`, `variety: "variegatum"` |
| `areca()`, `kentia()` (`palm()`) | Palmeras: tallos anillados (areca, de pecíolo amarillo), pecíolos empinados y raquis que se arquean, folíolos en V o colgantes (kentia), la fronda nueva como una lanza. Más altas que anchas: el tallo es un tercio del alto | `stems`, `fronds`, `height`, `leaflets` (16 por lado: cada folíolo se dibuja con detalle) |
| `zamioculcas()` | Varas erguidas hinchadas y moteadas en la base, folíolos de a pares; las nuevas, cerradas | `count`, `height`, `pairs`, `variety: "raven"` |
| `strelitzia()` | Ave del paraíso: abanico de hojas gris verdosas y la flor en pico, con la cresta naranja y la flecha azul | las de `rosette()`, `flowers` |
| `rubberPlant()` | Gomero: tallo leñoso, hojas coriáceas casi horizontales y la estípula roja en la punta | las de `rosette()`, `variety: "burgundy"` |
| `peaceLily()` | Espatifilo: mata de hojas brillantes y varas más altas con espata blanca (verdosa la vieja) y espádice | las de `rosette()`, `flowers` |
| `orchid()` | Phalaenopsis: hojas carnosas en dos filas, vara que se arquea con flores y botones, raíces aéreas plateadas | `leaves`, `size`, `spikes`, `height`, `flowers`, `color`, `roots` |
| `bostonFern()` | Helecho de Boston: 18 frondas angostas en cuatro coronas repartidas en la tierra, que cuelgan bajo el borde (puntas a 107–157° de la vertical), báculos y estolones | las de `fern()` (y las nuevas `shoots`, `drape`, `runners`, `leaf`, `pinna`, `lift`, `croziers`) |

Lo que no es hoja (la espata, el pico de la Strelitzia, la estípula, las raíces) se arma con
nodos de tallo de otro tono y de grosor variable, y el espádice con flores sin pétalos para
que quede encima: se dibuja en lote con las ramas y no cuesta nada aparte. `growRosette()` hace
crecer una roseta dentro de un esqueleto ajeno, para las especies que son una roseta con algo más.

| Medido | Resultado |
|---|---|
| La curva (`test/tallos.test.ts`) | el enderezamiento sigue `A0·e^(−s/Lc)` a 1e-6; un tallo vertical no cede; la caída crece con `sag`; con `sag` chico un tallo horizontal baja `sag` (±20 %); con `lift` la curvatura cambia de signo (la S) |
| Pasto de 110 px contra el de 26 | la punta gira más del doble |
| Las 10 especies nuevas en un macetero | brotes en la tierra, ningún nodo ni tramo dentro de un div, deterministas; con viento fuerte 240 pasos, ningún nodo en el macetero ni en la tarjeta |
| Sansevieria, cinta, helecho de Boston | las hojas de la Sansevieria a menos de 43° de la vertical; la cinta y el helecho, con más de 5 nodos 15 px bajo el borde |
| La calathea en macetero | sigue girando menos de 0,3 rad de la raíz a la hoja |
| Lab con 5 especies nuevas por hoja (mocha y latte), Chrome sin pantalla en una máquina compartida | penetración 0; 3,9 y 5,6 ms por cuadro (mediana) |
| Demo, alternando con `main` en la misma máquina compartida | 6,6 y 7,7 ms contra 8,2 de `main`: sin diferencia que se vea (la máquina estaba cargada) |
| Revisión: demo alternando con `main`, 120 cuadros | mediana 5,4–5,7 ms (p90 7,6) contra 6,1–6,3 (p90 8,2–8,9) de `main`; 8.019 nodos contra 8.795 |
| Revisión: palmeras en macetero (alto/ancho, con `height` 250 y 230) | kentia de 486 × 125 a 365 × 169 px; areca de 349 × 149 a 334 × 184 |
| Revisión: lo que se apoya en el borde, 40 semillas × 2 macetas | ningún tramo corta la esquina del macetero (antes, 48 en el helecho de Boston) |
| Revisión: costo por planta (3 iguales en el lab, 120 cuadros, máquina con carga 15) | kentia y areca ~1,7 ms, helecho de Boston ~1,5 ms (antes ~2), árbol ~1,15 ms; las 10 nuevas juntas, 6,4 ms de mediana. Los folíolos de palmera pasan de 22 px y se dibujan uno a uno con detalle: una página con varias palmeras se pasa del presupuesto |

## Suculentas

Una roseta suculenta es 3D, y la librería dibuja de perfil (`referencias/cactus-y-suculentas.md`
§4). `src/species/succulent.ts` la arma en 3D y la proyecta: la hoja n va en el azimut
n·137,5° y con una elevación que sube de afuera (7° en la echeveria) hacia adentro (74°); su
largo y su ancho aparentes salen de proyectar el largo, el ancho y el grosor de la hoja, así
que las de los costados se ven largas y las de adelante y atrás, cortas y anchas. Se agregan
al esqueleto de atrás hacia adelante (por z), y las carnosas se dibujan siempre de a una, en
ese orden. Casi no se mueven con el viento. En las rosetas de hojas erguidas (aloe, haworthia, cooperi) las de
afuera salen a 1,5 px de la tierra y no a 4: más arriba, el eje asomaba bajo ellas como un palito.
Una hoja carnosa no se muerde ni se agujerea (es un cuerpo, no una lámina): de los defectos
genéricos guarda la punta seca y las quemaduras.

**La hoja carnosa** (`fleshy` en el genoma, `src/leaves/fleshy.ts`). Cada hoja sabe qué cara
muestra (en una carnosa, `maturity` es eso: 0 la quilla, 1 la cara de arriba), porque la
normal de la hoja mira hacia quien mira o no: las de atrás muestran la cara de arriba, las de
adelante la quilla, las de los costados el canto. Se pinta una vez en la imagen de la hoja:

| Qué | Cómo |
|---|---|
| Grosor | El cuerpo en el tono de la quilla, la sombra junto al borde de abajo, la cara de arriba más clara, y entre las dos el canto, una línea de luz. Cuánto canto se ve depende de `thick` (grosor sobre ancho: 0,45 en la Echeveria, de la patente) |
| Pruina | Los tonos corridos hacia un velo azulado (`bloom`), más en la quilla y en la base; a veces la huella de un dedo, donde quedó el verde |
| Punta roja | Dos o tres pasos en el último 7 a 30 % de la hoja, que bajan por los bordes; más en las hojas viejas, que en la roseta son las de afuera (`blush`) |
| Borde | Una banda de color en el margen: el rojo del jade, el amarillo del agave `marginata` (`rim`) |
| Ventanas | En la punta, translúcida y con estrías (Haworthia cooperi); en media luna (perla); arriba, oscura con puntos y líneas rojas (Lithops) |
| Dientes y espina | Cada diente del margen se rellena de otro color: pálidos en el aloe, pardos en el agave, que además lleva la espina terminal y la huella de la hoja vecina impresa en el limbo |
| Manchas y bandas | Manchas claras alargadas a lo ancho (aloe; más en las jóvenes); filas de tubérculos blancos que casi se tocan (Haworthia) |

Los colores son los de la tabla §5 de la referencia, en mocha y latte, en `fleshy.ts`
(`fleshTone`); una paleta propia los saca de sus verdes, sus flores y su crema. Las carnosas
llevan su detalle desde 5 px (`FLESH_PX`) y no 22: una suculenta tiene hojas chicas, y su grosor
es lo que la hace suculenta. Una hoja casi vertical que se mece no cambia de lado su cara a
cada vaivén: cambia solo si se inclina claramente al otro lado.

| Especie | De la referencia |
|---|---|
| `echeveria` | Hoja de 4,2 × 1,6 × 0,7 cm (patente USPP34476): ancho/largo 0,38 y grosor/ancho 0,45; 36 hojas (las ~90 reales no se distinguen); vara rosada con flores rosadas de punta amarilla |
| `aloe` | Hojas de 25–50 × 4,5–7 cm, erguidas a abiertas; dientes pálidos y firmes; manchas blancas, más en las jóvenes; hijuelos en abanico de dos filas, como el aloe joven |
| `haworthia`, `cooperi` | H. attenuata: angosta, bandas de tubérculos blancos, en mata; H. cooperi: regordeta, con la punta translúcida y estriada |
| `agave` | Hojas triangulares, rígidas y glaucas (ancho/largo 0,17: 15 cm sobre 0,9 m; más angostas se leían como pasto), dientes pardos sobre el margen, espina terminal (5 % del largo), la huella de la vecina; `marginata`, de margen amarillo |
| `jade` | Tronco y ramas gruesos (H/13 de radio en la base), cuatro órdenes de horquetas (una copa de 16 a 30 puntas), hojas obovadas en cuña con el borde rojo, en pares que giran 90° en los cuatro últimos nodos de cada punta (un par de costado se ve entero; uno de frente, una hoja corta adelante y otra atrás), un par cada ~0,4 del largo de la hoja a cualquier tamaño; tronco pardo grisáceo con la piel lisa y los anillos claros de las hojas caídas (la corteza `smooth` de `render/bark.ts`), que se vuelve verde hacia las puntas |
| `burrosTail`, `pearls` | Hojas en huso en espiral apretada que arman una trenza; perlas cada ~1,2 veces su diámetro sobre un hilo fino, con su media luna. Las dos cuelgan derecho, sin la S de una guía de pothos |
| `lithops` | Un par de hojas casi enterradas, más anchas que altas, con la fisura al medio, que salen anchas de la tierra (sin tallo que asome); colonias de colores distintos; margarita amarilla o blanca desde la fisura, de 0,8 a 1,1 veces el ancho del par, con el centro claro |

`demo/suculentas.html` es la hoja de contacto: las diez, cada una en el macetero que le queda
(el barro con plato, el cuenco bajo para las rosetas chicas y los Lithops); `?colgar=1` las
colgantes en macramé; `&tema=latte`.

## Cómo responde al DOM

| Qué | Cómo |
|---|---|
| Crecer hacia la luz | Cada punto ve una fracción del cielo: un abanico de rayos hacia arriba, ±77°, y cuántos llegan sin chocar con un div. Bajo una tarjeta hay sombra antes de tocarla. El tronco elige primero adónde ir: el punto con luz, a la altura de su copa, que menos se aparta de la vertical. Crece hacia allá anticipando los obstáculos, con un tope de giro por paso, así que se inclina temprano y en curva amplia hacia el lado abierto, y al llegar sigue hacia arriba. La copa va donde él llegó, no encima de la base, y no se siembra en la sombra |
| Copa alrededor del contenido | Colonización del espacio: se siembra luz donde no hay divs (con aire alrededor de cada uno) y las ramas van hacia ella. Una rama que topa con un div se desvía un poco o se detiene; no bordea la tarjeta pegada |
| Ramas que no atraviesan divs | Al reconstruir la forma en cada cuadro, un nodo que cae dentro de un div sale por el camino más corto que lo deja fuera de todas las cajas a la vez |
| Hojas colgadas que chocan | Si alguna sonda de la hoja (la punta, el medio, lo más ancho de cada lado y, en las grandes, puntos repartidos por todo el contorno) entra en un div, la hoja gira lo mínimo hasta quedar apoyada en el borde. Un nodo que lleva una hoja se mantiene lejos de los divs lo que la hoja se extiende hacia atrás (si está clavado, se aleja el clavo), para que siempre haya un giro que la saque. Una enredadera no entra donde no caben sus hojas |
| Hojas que caen y se apoyan | Aterrizan encima de un div o de una letra y quedan en coordenadas de ese elemento: si se mueve, se van con él; si desaparece, vuelven a caer. El viento las arrastra y el puntero las levanta |
| Letras | Se mide la caja de **tinta** de cada carácter: un `Range` da la caja de la línea, y `measureText` con la misma fuente da dónde empieza y termina el trazo. Una hoja queda más alta sobre la «l» que sobre la «a». Si el texto cambia (un titular editable), se vuelve a medir |
| Layout que cambia | Cada planta guarda una firma de las cajas cercanas, relativas a su ancla. Si cambia y se queda quieta 0,4 s, la planta vuelve a crecer, y la forma vieja se desvanece en 0,6 s. Si la sección entera se mueve, la planta solo la sigue |
| Anclas que se mueven | Los nodos clavados (la base de un árbol, el tallo de la enredadera, cada hoja de pasto) se guardan en proporción del borde, así que siguen al elemento aunque cambie de tamaño |
| Puntero | Empuja lo que roza en la dirección en que se mueve, como un roce: la fuerza se desvanece hacia el borde de su radio, tiene tope y sigue a la mano suavizada. No es un obstáculo (lo fue, y una rama que tocaba saltaba 256 px en un cuadro). `pointer: 2` lo duplica, `pointer: false` lo apaga. Un clic sacude la planta y suelta hojas |
| Scroll | Agita un poco el viento. Se apaga con `scrollWind: 0` |

Las cajas se releen en cada cuadro con `getBoundingClientRect`. Es barato con decenas de
elementos y es lo único que atrapa todo, porque ningún observador avisa de un `transform` o
de una transición de CSS.

## El jardín

```ts
new Garden({
  solids, letters,              // qué choca
  palette: "mocha" | "latte" | paleta propia,
  style: "flat" | "ink",        // relleno plano o solo contorno
  wind: { strength, direction, gust, travel, scale },
  zIndex: 5, pointer: 1, shake: true, scrollWind: 0.0012, floor: false, cardThickness: 4,
  seed: 1, respectReducedMotion: true, autostart: true,
});
```

| Método | Qué hace |
|---|---|
| `plant(especie, ubicación)` | Planta. Crece en el cuadro siguiente, con una animación de `growTime` segundos |
| `remove(planta)` | Saca una planta |
| `regrow(planta?)` | Vuelve a crecer una o todas (por ejemplo, después de cambiar de paleta) |
| `shed(x, y, radio, p)` | Suelta hojas cerca de un punto de la página |
| `shake(x, y)` | Sacude las plantas que están en ese punto y les suelta algunas hojas, como un clic. Con `shake: false`, el jardín no lo hace solo |
| `clearFalling()` | Quita todas las hojas sueltas |
| `gust(fuerza)` | Una ráfaga que dura un momento |
| `advance(pasos)` | Avanza el mundo sin esperar al navegador. Sirve para probar: Chrome suspende `requestAnimationFrame` en una pestaña de fondo |
| `stats()` | Plantas, nodos, hojas, hojas cayendo y apoyadas, y milisegundos por cuadro |
| `penetration()` | Cuánto se mete cada cosa en los sólidos (en 3D, en el prisma de cada uno), ahora. Debería dar cero |
| `sideView(elemento, planta)` | Dibuja `planta` vista de costado dentro de `elemento` (la pared a la izquierda, quien mira a la derecha), escalada para caber: de frente no se ve su fondo. Se dibuja en un lienzo que es el primer hijo del elemento (como las vistas y `topView`). Solo en 3D; `null` la quita |
| `view(elemento, opciones)` | Una vista: el elemento pasa a ser una ventana con zoom a un escenario propio, donde crecen las plantas que se plantan en ella (`plant(especie, { on: vista })`, o colgadas de `vista.hook()`) a la escala de la página. Lo que no cabe se sale de la vista y no se ve: la escala se mantiene sin achicar la planta ni agrandar el elemento. Opciones: `scale` (el zoom: px de pantalla por px de planta; `vista.setScale(k)` lo cambia), `floor` (a cuántos px del borde de abajo queda el piso), `contain` (los bordes del elemento son paredes y la planta choca con ellos, como con un div), `drag` (se mueve arrastrando dentro del elemento, hasta ver entera la planta y sin bajar del piso; doble clic la centra; `vista.panBy(dx, dy)` y `vista.resetPan()` desde el código), `wheel` (la rueda y el pellizco, del trackpad o con dos dedos, acercan y alejan de forma continua alrededor del puntero, entre `minScale` y `maxScale`, por omisión 0,05 y 16; `vista.zoomAt(k, x, y)` desde el código) y `onChange` (se llama cuando se mueve o cambia de zoom, para mover lo que la página dibuja encima; `vista.toScreen(x, y)` da dónde queda un punto del escenario). Solo en 3D (`src/view.ts`) |
| `topView(elemento, planta)` | Dibuja `planta` vista desde arriba dentro de `elemento`, en lugar de su vista de frente (la pared arriba, quien mira abajo), a la escala de la página si cabe. Solo en 3D; `null` vuelve a la de frente |
| `turn(planta, ángulo)` | Gira la planta sobre su eje vertical (el de su macetero o el de su base), en radianes; positivo, lo de adelante va a la derecha. Como un plato giratorio: gira el dibujo 3D, con su luz y su sombra; la física y el macetero no |
| `destroy()` | Quita el lienzo y los oyentes |

Con `prefers-reduced-motion` el viento baja a un tercio, nada cae y las plantas aparecen
crecidas.

## Lo medido

Todo sale de `npm test` (677 pruebas en 28 archivos de `test/`, más una sonda que corre solo con
`SONDA=1`) y de las páginas, que muestran la penetración medida en vivo.

### Con las flores (integración de las flores, 11-oct-2026)

En el M2 con la GPU real, DPR 1, la máquina a carga 3,5–4 (más que en la tabla de abajo, que se midió
tranquila). Mediana / p90 de 4 s; la penetración es el máximo, cada 4 cuadros, de ramas, hojas, las
que caen y **las flores** (`informes/2026-10-flores/integracion/medir/medir.sh`).

| Página (1440 × 900) | CPU, mocha · latte (ms) | GPU (ms) | Penetración |
|---|---|---|---|
| Demo, quieta (35 plantas, 14.000 nodos) | 3,1 / 5,8 · 3,0 / 5,6 | 3,5 / 4,7 | 0 |
| Demo, scroll por toda la página | 3,3–4,1 / 7,6–8,1 | 4,1 / 6,6 | 0 |
| Demo, la sección de flores en la ventana | 4,0–4,2 / 6,6 | — | 0 |
| Demo, una tarjeta que se arrastra 6 s sobre el macizo | 2,4 / 4,3 | — | 0 |
| Vivero, todas (95 plantas y 17 maceteros), scroll 3.000 px | 2,7 / 6,2 · 2,7 / 6,1 | 2,4 / 4,1 | 0 |
| Vivero, la familia flores | 2,0 / 2,5 · 2,1 / 2,5 | 1,8 / 2,2 | 0 |
| Landing, scroll 2.500 px | 1,3 / 1,9 · 1,4 / 1,8 | 2,0 / 3,0 | 0 (ver abajo) |

- **La demo con scroll roza los 8 ms en el p90**, pero lo caro no son las flores: por franjas de
  scroll, la portada y la escena del árbol dan 5–6 ms de mediana y 9–12 de p90 con esta carga (igual
  en `main` antes de las flores), y la sección de flores 4 / 6,6. Alternando con el estado de antes en
  la misma máquina: 3,7–4,1 / 7,8–8,1 contra 3,2–3,6 / 6,2–6,6 (la página tiene 3.500 nodos más).
- **A 390 px**, en los dos temas: demo 1,2–1,3 / 2,3–2,4, vivero de flores 1,2 / 1,8–2,1, landing 0,8 /
  1,4; sin scroll lateral; penetración 0.
- **El respaldo 2D**: demo con scroll 6,6 / 12,9 (ya estaba fuera de presupuesto: dibuja en la CPU),
  vivero de flores 2,6 / 3,2, landing 2,2 / 3,3; penetración 0.
- **La landing**: en 2 de 15 corridas el pothos que cuelga de la barra (una planta de antes, que no
  cambió) dio hojas a 0,27 y 0,015 px de un sólido; en las otras 13, 0, y en 8 corridas del estado de
  antes, 0. No lo pude reproducir.
- **El paquete** con el motor de flores: `dist/plantas.js` de 1.321 kB, 348 kB comprimido. `npm run
  sitio` y `npm run tienda` compilan y sus páginas, servidas tal cual, dan penetración 0 y ningún error.

### En 3D (integración de la tanda B, 11-oct-2026)

En el M2 con la GPU real (`ANGLE Metal Renderer: Apple M2`), DPR 1, la máquina a carga 3–4.
Mediana / p90 de 4 s cuadro a cuadro; la penetración es el máximo, medido cada 4 cuadros, de ramas,
hojas y las que caen (`informes/2026-10-08-3d/integracion/medir/medir.sh`). El presupuesto es ~8 ms
de CPU por cuadro.

| Página (1440 × 900) | CPU, mocha / latte (ms) | GPU (ms) | Penetración |
|---|---|---|---|
| Demo, quieta | 2,9 / 3,6 · 2,9 / 3,5 | 2,9 / 5,1 | 0 |
| Demo, scroll 1.200 px | 4,4 / 5,5 · 4,4 / 5,5 | 4,2–4,5 / 7,3 | 0 |
| Vivero (65 plantas y 17 maceteros), quieto | 1,5 / 3,3 · 1,4 / 3,3 | 1,7 / 1,8 | 0 |
| Vivero, scroll 3.000 px | 2,4 / 5,3 · 2,3 / 4,8 (p99 7,5) | 2,0 / 3,3–3,8 | 0 |
| Landing, scroll 2.500 px | 1,4 / 2,0 · 1,4 / 2,0 | 1,8 / 2,7 | 0 |
| Gigante (secuoya), scroll 2.500 px | 3,6 / 4,2 · 3,7 / 4,2 | 2,7–3,0 / 6,4 | 0 |
| `flota.html` | 3,8 / 4,1 · 3,7 / 4,2 | 5,4 / 5,7 | 0 |
| `comparar.html` (el jardín 3D; el 2D, aparte, 5,6 / 6,1) | 1,7 / 1,9 · 1,7 / 1,9 | 9,1 / 9,3 | 0 |

- **A 390 px de ancho**, en los dos temas, ninguna página tiene scroll lateral y todas dan
  penetración 0 con scroll: demo 1,5 / 2,5, vivero 1,1 / 2,6, landing 0,8 / 1,2, gigante 1,7 / 2,7,
  `flota.html` 4,0 / 4,5, `comparar.html` 0,8 / 1,1 ms de CPU.
- **Sin llamar a `penetration()` entre cuadros** (`medir/cpu.sh`: la medida tarda de 1 a 30 ms y el
  cuadro siguiente paga dos pasos de física), con scroll y en mocha: demo 5,1 / 6,2, vivero 3,5 /
  4,5 (p99 7,3), landing 2,8 / 4,0, gigante 4,4 / 5,1. La demo con scroll pasaba de 8 ms en el p90
  (8,4–8,7) y el vivero con scroll tenía cuadros de 10 a 21 ms (p99 18): eran las plantas que se
  armaban al entrar en la ventana. Ahora se arman antes.
- **A DPR 2** (la pantalla de Nico; revisión final): la CPU no cambia y la GPU sube de 1,2 a 2,4
  veces. Mediana / p90: demo con scroll 5,4 / 10,1 (mocha), landing 4,3 / 8,3, gigante 4,6 / 8,7,
  `flota.html` 6,3 / 9,4, vivero 4,5 / 7,5, cactus 7,1 / 7,4, `comparar.html` 10,5 / 12,7. Con
  `agent-browser` hay que medir sin capturar antes: `screenshot` devuelve el DPR a 1
  (`informes/2026-10-08-3d/revision-final/medir/medir.sh`).
- **La GPU de `comparar.html`** (9 ms) es la página con dos jardines y un lienzo 2D a pantalla
  completa encima del 3D; la consulta de tiempo cuenta también lo del 2D. Solo el 3D con los cuatro
  árboles da 6,9.
- **El respaldo 2D** (`?renderer=2d`): demo con scroll 6,9 / 9,9 (fuera de presupuesto: dibuja en la
  CPU), vivero 2,3 / 4,1, landing 1,8 / 2,7, `flota.html` 6,3 / 6,9, gigante 4,5 / 6,9; penetración 0.
- **Lo que el 3D cambió en las copas** (b1-arboles, `comparar.html`): el roble cubre el 70 % de la
  elipse de su copa en 3D y el 54 % en 2D (mocha; latte 68 contra 44), y el lado del sol es 1,5 veces
  más claro que el de la sombra (1,1 en 2D). El arce, 69 contra 50; el abedul, 50 contra 28; el
  piñonero, 58 contra 36.
- **Las hojas de canto** (b2-hojas, en node): en la Monstera, la alocasia, el anthurium, el ficus lira,
  la calathea y el banano, ninguna lámina de canto (antes, del 1 al 20 % del área).
- **El paquete** (`npm run build`): `dist/plantas.js` de 1.168 kB, 306 kB comprimido, con three.js
  adentro. `npm run sitio` y `npm run tienda` lo copian junto a la página; `minimo.html` lo usa tal
  cual y dibuja en 3D.

### En 2D (hasta el tag `2d-final`)

Las medidas de antes del 3D, con el dibujo en Canvas2D. Las de penetración y de física siguen
valiendo (las pruebas siguen ahí); las de milisegundos son del 2D en un Chrome sin GPU.

| Qué | Resultado |
|---|---|
| Penetración de ramas en divs, con viento fuerte y una caja que barre la planta durante 1.800 pasos | 0 px (árbol, pasto y conífera) |
| Penetración de hojas sueltas, cayendo con viento sobre seis letras pegadas de alturas distintas | 0 px, en 8 semillas |
| Penetración de hojas colgadas (todas sus sondas), con una tarjeta que baja sobre la copa | 0 px, con hojas elípticas, de arce y de Monstera |
| Una calathea en macetero | más de 8 brotes repartidos en más de la mitad del ancho de la tierra; ningún tallo gira más de 0,3 rad de la raíz a la hoja; la hoja más vieja queda más abajo que la más nueva |
| El vivero: 24 plantas a la vez, en seis combinaciones de planta y macetero | penetración cero en ramas, hojas y hojas sueltas |
| Maceteros: una Monstera y un pothos en macetero sobre una tarjeta que se mueve | la planta nace de la tierra, ningún nodo entra al macetero ni a la tarjeta, todo se va con la tarjeta; una hoja que cae se apoya en el borde del macetero, viaja con él y vuelve a caer si el viento la saca |
| Maceteros nuevos: las 9 formas, cada una con una planta, con viento fuerte 240 pasos; una hoja que cae sobre cada una | la planta nace de la tierra y ningún nodo entra al macetero ni a la tarjeta; la hoja se apoya a menos de 4 px del borde de arriba |
| Las 15 formas × 16 terminaciones, apoyadas y colgadas, pintadas en un lienzo que anota cada punto | todo lo dibujado cabe en la imagen que reserva `potExtent`; las 6 formas de antes, con sus 6 terminaciones, salen idénticas a las de antes con la misma semilla |
| `demo/macetas.html` (15 o 16 plantas en maceta, en mocha y latte, y 8 colgadas), Chrome sin pantalla | penetración cero; entre 1,1 y 2,1 ms por cuadro (mediana) |
| Geometría de las hojas: los 59 genomas con lámina (eran 23 antes de la noche del 7 de octubre), 10 semillas, varias edades y madureces | contorno sin cruces, siempre con el mismo giro, agujeros adentro y al revés |
| Geometría de los 19 genomas nuevos (la misma prueba de arriba) | contorno sin cruces, siempre con el mismo giro |
| Color por especie: 15 genomas de contraste, en mocha y en latte | 15 firmas distintas (lámina, vena, halo y dibujo); al menos 8 láminas distintas; cada vena de contraste contrasta con su lámina por luz (≥ 1,5) o por tono (≥ 60°) |
| Venas de una fitonia de 120 px y de 16 px | la grande, más de 20 venas de reticulado, 12 secundarias, 10 arcos y 2 marginales; la chica, solo el nervio |
| Hojas colgadas de anthurium, begonia, maranta, fitonia y ornata bajo una tarjeta que baja | 0 px |
| Demo con los colores nuevos (alternando con la base, tres veces, en una máquina compartida) | mediana de 4,4 a 4,7 ms por cuadro, contra 3,8 a 5,3 ms antes; penetración 0 |
| Monstera juvenil contra adulta (30 hojas cada una) | la juvenil, sin agujeros; la adulta, más de un agujero por hoja y 1,5 veces más contorno por los cortes |
| Daño según la edad (60 hojas de 60 px) | las de edad 0 casi sin daño; las viejas, más de un defecto por hoja más |
| Respuesta a un golpe (pico, vuelta al 5% del pico, residuo) | árbol 19 px y 3,3 s (con el tronco más grueso, su vaivén es más lento que los 2,7 s de antes); sauce 24 px y 1,7 s; conífera 6 px y 3,6 s; arbusto 30 px y 1,4 s; helecho 15 px y 1,8 s. Residuo bajo 0,05 px en todos |
| Viento unitario sostenido sobre una vara | la punta gira entre 0,85 y 1,0 veces `bend`, como dice el parámetro |
| Bombardeo de impulsos al azar, 2.400 pasos | sin valores no finitos, la base no se mueve |
| Un árbol bajo una nota ancha, con la base al centro y a cada lado, copa redonda y de sauce | el tronco pasa a más de 15 px de la nota (a más de 30 en la práctica), gira menos de 0,15 rad entre dos tramos y nunca vuelve a ponerse sobre ella; su punta termina al sol |
| El puntero cruzando la copa de un árbol a 1.200 px/s | se mece 8 px; ninguna rama salta más de 0,8 px ni ninguna hoja gira más de 7° en un cuadro (antes del cambio: 186 px, 256 px y 106°) |
| Regla de Leonardo (r_padre^2,3 = Σ r_hijo^2,3) | error relativo bajo 1e-5 (float32) |
| Enredadera tras ensanchar la tarjeta 120 px | todos los nodos clavados fuera de la caja y a menos de 12 px de su borde |
| Demo completa (16 plantas, 9.000 nodos, 4.300 hojas, entre ellas 60 grandes con todo el detalle) en un M2, en el Chrome sin pantalla (sin GPU) | entre 4,1 y 5,3 ms por cuadro (mediana): física de 1,4 a 1,7 ms y dibujo de 2,7 a 3,6 ms |
| Paquete | 338 kB, 101 kB comprimido, sin dependencias (141 y 44 antes de la noche del 7 de octubre; 176 y 55 después de la corteza y los árboles con nombre). Con three.js adentro, 1.168 y 306 |
| Árboles: diámetro de la base contra `H / slender`, con altos de 320 a 2.400 px | dentro del 10 % (es exacto por construcción) |
| Doce árboles con nombre en la escena de pruebas | ningún nodo dentro de un div ni segmento que lo atraviese |
| Secuoya y fresno de montaña de 2.400 px, con notas al lado | entre 300 y 6.000 nodos (unos 1.200), menos de 12.000 hojas, ningún nodo en las notas |
| `demo/gigante.html` haciendo scroll de arriba abajo, sin GPU | 4,6 ms por cuadro (mediana), 7,3 el p90; penetración 0 |
| Cactus: los nueve con nombre y un globo liso, crecidos sobre la escena de pruebas en seis puntos | ningún nodo dentro de una tarjeta inflada por el radio de su cuerpo; ningún tramo de un cuerpo redondo la atraviesa (inflado por su medio ancho) |
| Cada cactus en cada uno de los 15 maceteros | crece (un barril en la bandeja de bonsái no crecía: su base quedaba justo a un radio de la tarjeta); ningún nodo en el macetero ni en la tarjeta |
| Cactus en un macetero sobre una tarjeta que se mueve | nacen de la tierra; ningún nodo en el macetero ni en la tarjeta; lo que cuelga junto al macetero no lo toca con su cuerpo; se van con la tarjeta |
| Una nota al lado de un saguaro de 320 px, 6 semillas | sin la nota, algún brazo ocupa ese lugar; con ella, nada entra y el tallo sigue entero |
| Viento sostenido unitario, 5 s | un saguaro de 240 px se mueve 2,2 px y un árbol del mismo alto 10,8 (la prueba pide menos de un tercio); la Schlumbergera colgada de un macetero, 7 px |
| Viento fuerte y una caja que barre, 1.800 pasos, los diez cactus | penetración 0 |
| `demo/cactus.html` (14 cactus, en maceta y en el suelo, mocha, latte y tinta), Chrome sin pantalla, máquina compartida | 0,6 a 1,2 ms por cuadro (mediana), 1,5 a 3,1 el p90; penetración 0. Volver a crecer los 14 a la vez reparte el pintado de las imágenes en unos 10 cuadros de 5 a 8 ms (una parte grande, como el tallo de un saguaro de 300 px, cuesta sola 4 a 5 ms). La demo, alternando con y sin los cambios de los cactus: 6,3–6,5 y 6,2–6,4 ms (la máquina estaba ocupada con otras pistas) |
| Suculentas: las nueve especies en un macetero sobre una tarjeta, con viento fuerte 240 pasos | nacen de la tierra; ningún nodo ni sonda de hoja entra al macetero ni a la tarjeta |
| Una tarjeta que baja sobre una echeveria y un agave hasta 12 px sobre el eje | las hojas se acuestan: 0 px |
| Colgantes en un macetero colgado | cuelgan a los dos lados y más abajo que el macetero; 0 px |
| La roseta proyectada | las hojas de afuera, abiertas (más de 1 rad de la vertical en promedio), las del centro erguidas (menos de 0,6); las que muestran la cara de arriba se pintan antes que las que muestran la quilla |
| `demo/suculentas.html` (10 plantas, 579 hojas carnosas), Chrome sin pantalla, máquina cargada | 2,8 a 3,9 ms por cuadro (mediana); con viento 1,5, 4,3; colgadas (5 plantas, 577 hojas), 3,7 a 3,9; penetración 0 (máximo de 240 cuadros por planta, tres semillas) |
| Integración: las 61 funciones de especie que usa el vivero (`test/integracion.test.ts`) | todas se exportan y crecen; hay 15 formas y 16 terminaciones de macetero |
| Integración: hojas fuera de la ventana, con viento 1,2 durante 120 pasos; y con una tarjeta que les baja encima | no aletean (su giro queda en 0); ninguna sonda entra en la tarjeta |
| Integración: un folíolo de palmera, una hoja de sauce, una Sansevieria, una cinta | los dos primeros van en lote; la Sansevieria y la cinta conservan el detalle |
| Integración, Chrome sin pantalla, 1440 × 900, máquina con carga 5–6 (mediana / p90 / máximo de 3 s) | demo, mocha: 3,4 / 4,7 / 8,6 ms (20 plantas, 8.575 nodos, 5.000 hojas); latte: 3,3 / 4,0 / 5,3. Vivero con las 65 plantas y los 17 maceteros: 2,4–2,5 / 3,2–3,4 / 5,3–8,1 quieto, y 2,6–2,8 / 4,2–4,4 / 7,2–10 haciendo scroll por toda la página. Landing: 1,6 / 2,0–2,1 / 2,8–8,2. Cuatro palmeras en el lab: 2,4 / 2,9. Penetración 0 en todas, también barriendo el vivero y la landing de arriba abajo |
| Integración, a 390 px de ancho | demo 0,3 / 0,6 ms, vivero 0,3 / 0,4, landing 0,9 / 1,2; sin scroll lateral; penetración 0 |
| Integración: `gigante.html`, secuoya, scroll de ida y vuelta (3 corridas) | 4,5–4,8 / 7,5–8,0 / 11–16 ms; penetración 0. Las hojas que no se ven dejan de aletear, pero la copa de la secuoya ocupa casi toda la altura que se ve al subir: el paso de las hojas bajó de ~1,4 a 0,85 ms solo con la copa fuera de la ventana. El p90 sigue rozando los 8 ms |
| Cuatro jades de 240 px en el lab | 5,6 ms por cuadro (mediana), 688 hojas: el entrenudo crece con la hoja, así que un jade grande tiene las mismas hojas que uno chico |

## Decisiones

- **3D con las coordenadas de página.** El modelo no da vuelta la y: suma z hacia quien mira,
  y lo sólido es un prisma desde su cara de atrás hasta la cámara. Así todo lo que ya calzaba
  con el DOM sigue calzando, y en un sólido pegado a la pared la colisión es la de 2D.
- **Un lienzo fijo, coordenadas de página.** El mundo está en píxeles CSS de página
  (`getBoundingClientRect` más el scroll). El scroll no mueve nada en el mundo: el lienzo solo
  se traslada al dibujar (y, donde se puede, el navegador lo corre con la página entre un cuadro y
  otro: arriba). La colisión no rasteriza nada, así que el calce con un div es
  exacto por construcción. Es la familia de «partículas» del hallazgo de shaders, no la de
  «campo». Lo único que se rasteriza es el dibujo de las hojas grandes, para no repintarlas
  en cada cuadro; la colisión sigue usando su geometría.
- **El doblado integra ángulos, no posiciones.** Cada segmento tiene dos grados de libertad
  (uno en una planta que está en un plano), y las posiciones se reconstruyen de raíz a puntas
  con cuaterniones: el largo es exacto, el reposo es θ = 0 y un oscilador lineal no bombea
  energía.
- **`bend` se lee en radianes.** La flexibilidad de cada segmento sale de su grosor y se
  normaliza para que la suma por el camino más largo valga `bend`. Una planta de cien
  segmentos no puede enrollarse.
- **Colonización del espacio y no L-systems** para árboles y arbustos, porque un L-system
  dibuja la misma forma esté donde esté. Coníferas, helechos, pasto y enredaderas se arman por
  regla y se cortan donde topan con un div.
- **El tronco sigue la luz, no un destino fijo.** La primera versión sembraba la copa encima
  de la base, y un árbol nacido bajo una nota subía hasta topar, la bordeaba en ángulo recto y
  volvía a ponerse encima. Un árbol no sabe dónde estaba su base: se aleja de la sombra antes
  de llegar a ella y sigue hacia arriba desde donde sale.
- **API en inglés, comentarios y documentación en español.** La API es lo que toca quien la
  integra; los comentarios explican el porqué, como en los prototipos. Se puede revisar si
  esto se publica.
- **3D con three.js, decidido por Nico el 8-oct-2026**, porque la distancia de realismo que quedaba
  venía de ser 2D: ramas en un plano, hojas siempre de frente, follaje sin masa. Luz real con la
  paleta (no fotorrealismo de texturas), plantas que pasan por detrás de las tarjetas que flotan, y
  el 2D como respaldo. El 9-oct: «me gusta más el 3D y creo que será más fácil mantenerlo».
- **Estética de Nico por omisión:** Catppuccin apagado (Mocha oscura, Latte clara). En 2D, color
  plano; en 3D, la luz y la sombra salen de los colores de la paleta.

## Origen: lo que se tomó del prototipo y lo que se cambió

`../shaders/prototipos/planta.js` crecía por colonización del espacio, calculaba el grosor por
la regla de Leonardo y chocaba con penetración cero. Eso se portó. Su doblado no funcionaba, y
su propio verificador (`node verificar-planta.js`) falla cuatro comprobaciones: un golpe la
desplaza 2.287 px, no vuelve al reposo (residuo de 1.040 px) y la criba de movimiento no
encuentra ningún punto vivo. La causa es que convertía la fuerza en torque dividido por una
inercia, y nada acotaba la suma de las deflexiones a lo largo de una cadena de cien segmentos.
Acá cada segmento tiende a un ángulo de equilibrio con la flexibilidad normalizada, y el mismo
golpe da 19 px y vuelve en 2,7 s.

Lo que se agregó: especies que no existían (conífera, helecho, pasto, flores, enredadera,
sauce, arbusto), el desvío de ramas bloqueadas, hojas colgadas y sueltas, letras por caja de
tinta, anclas proporcionales, crecimiento adaptativo al layout, el jardín y el dibujo.

## Cómo correr

```
npm install
npm run dev      # la página en http://localhost:5281 (demo y vivero), y lab.html, hojas.html
npm test         # las pruebas
npm run check    # tipos
npm run build    # dist/plantas.js y los .d.ts
npm run sitio    # compila y prepara dist-sitio/ para publicar la página
npm run tienda   # compila y prepara dist-tienda/ para publicar la landing
npm run app      # la página en un solo HTML, dist-app/vivero.html: la app de telar
```

- `demo/index.html` es la página: la demo y el vivero (abajo). `demo/tienda.html` es la landing. Es la fuente única: en
  desarrollo importa `./plantas.js`, que es `demo/plantas.js` y reexporta la fuente; al
  publicar, ese nombre es el paquete compilado.
- `demo/lab.html?especie=tree&n=3&opts={"crown":"weeping"}` muestra una especie con varias
  semillas lado a lado, para afinar parámetros mirando (`&lado=1` agrega cada planta vista de
  costado: su profundidad, con la pared a la izquierda). Con `?especies=monstera,banana,alocasia`
  pone especies distintas lado a lado, y con `?macetas=cone,bowl` las pone en maceteros.
  `&tema=latte` lo muestra en la paleta clara.
- Toda página acepta `?renderer=2d|3d`; `demo/comparar.html?especie=oak&tema=latte` pone el mismo
  árbol en los dos lado a lado (por omisión, roble, arce, abedul y piñonero).
- `demo/flota.html` son las tarjetas que flotan (`?caen=0.3`, `?sombra=0.5`, `?tema=latte`), y
  `demo/guias.html` las enredaderas, el pasto, las flores y el helecho (`?solo=hiedra|pothos|pasto|flores|helecho`).
- `demo/hojas.html` es el herbario (`?solo=monstera,maple&size=140&tema=latte`).
- Flores: `demo/jardin.html` (las de jardín: `?especie=rose` sus variedades de cerca y un macizo,
  `&vista=etapas` botón, abriendo, abierta y marchita), `demo/silvestres.html` (silvestres y chilenas,
  `&vista=prado&prado=chilean` un prado) y `demo/flores.html` (el banco del motor). Aceptan `&tema=latte`,
  `&renderer=2d` y `&crecer=6` (se ve abrir).
- Hojas de contacto: `demo/macetas.html` (maceteros), `demo/cactus.html`, `demo/suculentas.html`.
  `demo/gigante.html` es el artículo largo con la secuoya de 2.400 px.
- `demo/minimo.html` usa el paquete compilado (`dist/`), como lo usaría cualquiera. Se sirve
  con `python3 -m http.server` desde esta carpeta, después de `npm run build`. Existe porque
  una prueba que no usa el mismo camino de carga que el producto no prueba el producto.
- `npm run app` arma `demo/index.html` en un solo archivo, `dist-app/vivero.html` (1.140 kB, 348 kB
  comprimido), con la librería y el módulo de la página adentro (`vite.app.config.ts`, con
  `vite-plugin-singlefile`). Es la app «Vivero de Plantas» de la barra de telar en VS Code, que la
  muestra en un iframe `srcdoc` con `sandbox="allow-scripts"`: sin red, sin rutas relativas y con
  `localStorage` que lanza. Abre en el vivero (la pestaña Demo sigue arriba). Para ese marco, los enlaces a `#demo` y `#vivero` cambian solo el hash (en
  un `srcdoc` se resolverían contra la página de afuera y sacarían al marco de la app), y se ocultan
  las dos secciones que solo llevan a otras páginas (gigante, flota, comparar), que no viajan en el
  archivo. Sin red, las fuentes de Google no cargan y queda la de respaldo. Probado el 14-oct en
  Chrome sin red, abierto con `file://` y dentro de un iframe así: arranca en 3D y el vivero se abre.

## La página publicada

https://claude.ai/artifact/AfY2WQSk5nZArmBAYbfXWT (privada: se comparte desde su menú). Dos
vistas sobre un solo jardín: la demo, por omisión, y el vivero, en `#vivero`.

**La demo muestra cómo las plantas reaccionan al HTML**, tocándolo:

| Sección | Qué se toca | Qué hacen las plantas |
|---|---|---|
| Portada | El titular es editable | Cada letra es un sólido: las hojas del arce caen y se apoyan en las letras que uno escribe |
| Arrastra el contenido | Dos tarjetas que se arrastran, y cajas que se agregan y se quitan | Mientras una tarjeta pasa, las ramas se apartan; al soltarla, el árbol vuelve a crecer hacia donde queda luz. Las hojas apoyadas viajan con la tarjeta. La penetración medida se muestra en vivo |
| Estira el borde | Tarjetas que se agrandan desde la esquina (también con el dedo) | La hiedra sigue abrazando el borde nuevo; el prado silvestre (`wildMeadow`) se reparte por el borde nuevo y sigue floreciendo |
| En maceta | Tarjetas con maceteros que se arrastran, y un pothos colgado de un riel | El macetero, la planta y las hojas apoyadas se van con la tarjeta; una tarjeta que tapa a otra planta le quita la luz |
| Cactus y suculentas | Cinco tarjetas que se arrastran (saguaro, echeveria, tuna, aloe, Mammillaria, cada uno en su macetero) y un riel con una cola de burro y un collar de perlas | Casi no se mueven con el viento; los brazos del saguaro no nacen donde no caben |
| Flores | Un macizo de 13 especies de jardín (dedalera, lupino, rosa, girasol, dalia, lavanda, agapanto, tulipán, cosmos, lirio, iris, hortensia, margarita) delante de un desierto florido, y una tarjeta que se arrastra sobre él; el copihue trepa por otra tarjeta, fija | Las varas crecen alrededor de la tarjeta y, al moverla, se apartan; al soltarla, las matas vuelven a crecer en el lugar que queda y se las ve abrir. El prado de atrás sigue floreciendo (`bloomSpeed`). En una pantalla angosta, la mitad de las especies |
| Un árbol de varias pantallas | Un enlace a `gigante.html` | La secuoya crece junto a un artículo largo y esquiva sus párrafos |
| En 3D: por detrás de lo que flota | Enlaces a `flota.html` y `comparar.html` | La hiedra y el pothos pasan por el hueco de las tarjetas que flotan; el mismo árbol en 2D y en 3D |

Un clic sacude las plantas, salvo cuando empieza un arrastre o se escribe (la página usa
`shake: false` y llama a `g.shake(x, y)` ella misma).

**El vivero** es un escaparate con la planta elegida en su macetero y dos catálogos vivos: las
95 plantas, que se filtran por familia (interior, hoja de color, suculentas, cactus, árboles,
flores, jardín), cada una en el macetero elegido, y los 15 maceteros (más «el suyo» y «sin macetero»),
cada uno con la planta elegida. Por omisión cada planta va en el macetero que le queda (el de
`referencias/especies-y-maceteros.md`: la fitonia en la esfera de vidrio, la kentia en la urna
de cobre, el arce japonés en la bandeja de bonsái), y las que en la realidad cuelgan (la cinta,
el pothos, las colas de las suculentas, el cactus de Navidad, el copihue) se muestran colgadas. Se elige
la terminación (16), se pide «otra» (otro ejemplar de la misma planta) y se cuelga. La familia
**flores** trae las 29 especies del motor de flores y dos prados (el silvestre y el desierto florido,
que siguen floreciendo): en maceta las que se venden así (el tulipán y la lavanda en terracota, la
rosa en urna, la hortensia en canasto, la cala en negro mate), las de macizo sobre la mesa; al elegir
una aparecen sus **variedades de color**, y en la vitrina se agranda hasta llenarla (una flor de 12 px
no se lee). El enlace «Las flores del vivero» de la demo abre el vivero en esa familia. Muestra la línea de código para llevar esa planta a una página y recuerda
la elección en ese navegador. Las dos vistas siguen el tema claro u oscuro de quien mira.

**A escala (desde el 11-oct, por ahora el roble y la Monstera).** Pedido de Nico: que la escala
del vivero sea consistente y real, y que se pueda elegir el tamaño. Las plantas que traen tamaños
reales (`REAL` en `demo/index.html`) van en la vitrina a una sola escala, **1 px = 0,5 cm**, como en
un vivero de verdad: el roble de 1, 3 o 6 m (copa de 0,55, 2,4 y 5,6 m, el de 1 m todavía con líder; la hoja, siempre de 10 cm) y
la Monstera de 40 cm, 85 cm o 1,45 m (lámina de 20, 35 y 55 cm, juvenil casi sin cortes; maceta de
15, 25 y 35 cm). Cada tamaño se escribe en cm y de ahí salen los px de la especie y de la maceta.
Al principio la vitrina crecía hacia arriba si la planta no cabía y ocupaba todo el ancho si era
ancha, y el tamaño que no cabía en la pantalla se deshabilitaba; desde la noche del 11-oct es una
vista de alto fijo con zoom (abajo). Una regla a la izquierda marca cada 10 cm. Las demás plantas
siguen con su tamaño de antes, sin regla, y los catálogos no cambian. El
roble de 6 m pesa: el vivero con él, con scroll y el laptop cargado, da 4,4 / 9,4 ms de CPU (mediana
/ p90) con 15.300 hojas; el solitario, desde la tarde del 11-oct, 5,6 / 9,3 ms con 19.400 (carga 4,4).

**De pie y de costado (desde el 11-oct, tarde).** En la vitrina cada planta va de pie en medio de la
mesa (`z: "free"`), no con el macetero contra el fondo, y bajo ella un recuadro la muestra de
costado (`sideView`): la pared a la izquierda, quien mira a la derecha. Lo pidió Nico: «me da la
sensación de que el vivero sigue imponiendo árboles y plantas en un plano». Diagnóstico y medidas,
en `informes/2026-10-11-arboles/diagnostico.md`. Los botones «↶ Girar» y «Girar ↷» giran la
planta 45° sobre su eje (`turn`, animado en 0,6 s; con la luz y la sombra de la escena, como en un
plato giratorio), «Desde arriba» la muestra en la vitrina vista desde arriba (`topView`, sin la
regla) y «De frente» vuelve. En 2D no aparecen.

**Zoom continuo y giro solo (desde el 12-oct).** Pedido de Nico: zoom con la rueda y continuo, un
solo botón desplegable para los niveles, y que la planta gire sola despacio. La rueda, el pellizco
del trackpad y, en el teléfono, dos dedos acercan y alejan entre ×⅛ y ×8 alrededor del puntero
(`wheel` de la vista; lo que está bajo él se queda ahí, y si la planta cabe entera vuelve al centro).
El botón «Zoom ×¼» despliega ×4, ×2, ×1, ×½ y ×¼ (en las plantas a escala, con lo que mide un px en
cada uno) y muestra el zoom de ahora aunque no sea uno de ellos («×0,61»). La planta gira sola una
vuelta por minuto, con su luz y su sombra («Girar sola»; no si el sistema pide menos movimiento): es
la planta la que gira, no la cámara, porque la pared es la página. Los botones de girar y «De
frente» la detienen. Girando, el vivero con el roble de 6 m cuesta lo mismo que quieto: 6,3 / 11,6
ms de CPU (mediana / p90) contra 6,2 / 11,5, con el laptop cargado.

**La vitrina es una vista (desde el 11-oct, noche).** Pedido de Nico: que la vista previa quede
del mismo tamaño y más alta, con niveles de zoom arriba, y que si el árbol no cabe se salga de la
vista, para mantener la escala sin agrandar el contenedor. La vitrina tiene un alto fijo (entre 480
y 720 px según la ventana; 520 en el teléfono) y es una vista (`g.view`): la planta crece a su escala
en un escenario propio y se ve con zoom ×4, ×2, ×1, ×½ o ×¼ (a ×1, 1 px es medio centímetro en las
plantas a escala; desde el 12-oct, continuo: arriba). La regla sigue el zoom. Las flores ya no se agrandan en la vitrina: para verlas de
cerca está el zoom. «Contener» hace que la planta choque con los bordes de la vitrina, como antes.
Las colgadas cuelgan de un gancho arriba de la vista, que sigue al borde con el zoom. Los tamaños
reales ya no se deshabilitan en el teléfono: lo que no cabe se sale. Arrastrando dentro de la
vitrina se mueve la vista (hasta ver la planta entera, sin bajar del piso; doble clic la centra), y
la mesa, la viga y las marcas de la regla se mueven con ella; al elegir otra planta vuelve al centro,
y desde arriba no se arrastra. En 2D la planta crece sobre la mesa, como antes, sin zoom. Los
catálogos no cambian.

Hasta donde dicen los informes, la página publicada es anterior al 3D y a las flores: no se volvió a publicar. Para volver a publicarla: `npm
run sitio`, y publicar `dist-sitio/sitio.html` en el mismo enlace con `dist-sitio/plantas.js`,
`gigante.html`, `flota.html`, `comparar.html` y `style.css` como archivos adjuntos (el script copia
las páginas de `demo/` a las que la página enlaza, y las hojas de estilo que ellas usan). Sin probar
publicado: el enlace de vuelta de `gigante.html` apunta a `./index.html`, y no se sabe si la página
publicada tiene WebGL2 (sin él, cae sola al 2D). `dist-sitio/index.html` es la misma página
completa, para verla en local con la librería compilada (`python3 -m http.server -d dist-sitio`).

## La landing de ejemplo

https://claude.ai/artifact/1UofcVYGVignAta5dPLkKH (privada: se comparte desde su menú). Es la
landing de «Hoja Ancha», una tienda de plantas que no existe (lo dice una franja arriba): sirve
para ver la librería decorando una página real y no una demo. Fuente: `demo/tienda.html`.

| Sección | Qué hace la librería |
|---|---|
| Barra | Un pothos cuelga de su borde de abajo en un macetero con macramé; sus guías se apoyan en las letras del titular |
| Portada | Una repisa (`data-solid`) con una Monstera y un ficus; el viento sopla a la izquierda y las hojas que suelta el ficus caen sobre el titular |
| Plantas | Seis tarjetas de producto (Monstera, calathea, Sansevieria en hexagonal de terrazo, alocasia, ficus lira y pothos), cada planta en su macetero sobre una base; al pasar el puntero la tarjeta sube y la planta con ella. El pothos cuelga de un riel. «Agregar» sacude la planta y avisa que nada se cobra |
| Suculentas y cactus | Echeveria en cuenco de piedra, aloe en terracota, Mammillaria en gres moteado y un saguaro joven (sin brazos todavía, como uno real de esa altura) |
| Flores para el balcón | Un tulipán flameado y una lavanda en terracota, una hortensia azul en canasto y un capachito con puntos (nativo de Chile), más chicos que en un jardín para que quepan sobre su base |
| Maceteros | Cuatro maceteros, cada uno con una planta joven: terracota con un helecho, cilindro esmaltado con una alocasia, hexagonal de terrazo con una fitonia y una kokedama con una cinta |
| Cuidados | Una hiedra abraza el bloque |
| Envío y pie | Un prado silvestre que sigue floreciendo sobre la franja; pasto y un arbusto en el pie |

Sigue el tema de quien mira. En pantallas angostas el pothos cuelga a la derecha, y bajo 560 px el
antetítulo se corta antes de llegar a él. Como la página, la publicada es anterior al 3D. Para
volver a publicarla: `npm run tienda`, y publicar `dist-tienda/tienda.html` en el mismo enlace con
`dist-tienda/plantas.js` adjunto. La barra enlaza también a las flores.

## Archivos

| Archivo | Qué es |
|---|---|
| `src/garden.ts` | El jardín: lienzo, bucle, puntero, viento, API pública (`plant`, `remove`, `regrow`, `shake`, `shed`, `gust`, `clearFalling`, `stats`, `penetration`, `view`, `sideView`, `topView`, `turn`) |
| `src/view.ts` | Las vistas: un elemento como ventana con zoom a un escenario propio (piso, ganchos para colgar y, con `contain`, paredes), lejos del contenido de la página |
| `src/plant.ts` | Una planta viva: ancla, crecimiento, firma del layout, paso de física |
| `src/dom.ts` | El DOM como cajas: elementos sólidos, letras por caja de tinta, scroll |
| `src/skeleton.ts` | El esqueleto que producen las especies, y la regla de Leonardo |
| `src/physics/bend.ts` | El doblado por ángulos, con la colisión adentro |
| `src/physics/leaves.ts` | Hojas colgadas y hojas que caen: aleteo (no las que quedan fuera de la ventana), giro sobre el nervio, colisión por sondas |
| `src/pot.ts` | Los maceteros: formas, caja, detalle por material, colores y la pintura de cada uno |
| `src/leaves/` | Las hojas: `spec.ts` (los genomas y sus colores), `build.ts` (de un genoma, una hoja única: silueta, margen, cortes, daño, nervaduras por orden y el dibujo de la especie), `draw.ts` (el dibujo en lote y el detallado) y `fleshy.ts` (la hoja carnosa: caras, canto, pruina, puntas, ventanas, dientes, y los tonos de las suculentas) |
| `src/physics/wind.ts` | El viento: ráfagas que viajan por la página |
| `src/species/` | Una especie por archivo: `tree.ts` (árbol, arbusto, sauce, y el tronco que busca la luz), `architecture.ts` (fuste, ramas madre, peso y tonos de un árbol), `trees.ts` (los árboles con nombre), `conifer.ts` (conífera, helecho), `meadow.ts` (pasto, flores), `vine.ts`, `rosette.ts` (Monstera, alocasia, calathea, banano, pilea, ficus lira, y al final las de nervadura de contraste: fitonia, maranta, anthurium, caladio, begonia, Birkin, peperomia, coleus, syngonium, Tradescantia), `foliage.ts` (Sansevieria, cinta, palmeras, zamioculca, Strelitzia, gomero, espatifilo, orquídea, helecho de Boston), `elastica.ts` (la curva de tallos y pecíolos), `succulent.ts` (la roseta proyectada, el jade, las colgantes y los Lithops), `colonize.ts` (la colonización) y `light.ts` (la luz y el espacio libre) |
| `src/render3d/` | El dibujo 3D (three.js): `renderer3d.ts` (lienzo, cámara, luz, sombras, tarjetas que flotan, armar de antemano, respaldo 2D), `registry.ts` (cómo se registra un dibujo), `builtin.ts` (los registrados), `plant3d.ts` (las mallas de una planta), `tubes.ts` (ramas), `leaves3d.ts` (hojas y flores como instancias), `clusters.ts` (los racimos de los árboles), `grass3d.ts` (hojas de pasto como cintas), `atlas.ts`, `materials.ts` (los sombreadores), `pose.ts`, `light.ts`, `bark3d.ts`, `pots3d.ts` y `potmesh.ts` (maceteros con su piel), `body3d.ts`, `bodies.ts` y `rigid.ts` (el cuerpo de los cactus), `succulent3d.ts` (las hojas carnosas). Ver `ARQUITECTURA-3D.md` |
| `src/flowers/` | El motor de flores: `petal.ts` (el genoma del pétalo), `spec.ts` (el de la flor y sus verticilos), `colors.ts`, `geometry.ts` (la forma de cada pieza, la misma cuenta que el sombreador), `phenology.ts` (el reloj: botón, apertura, flor, marchitez), `inflorescence.ts`, `paint.ts` y `cards2d.ts` (el dibujo en lienzo y las tarjetas), `probes.ts` (la penetración de las flores), `catalog.ts` (las del motor), `garden.ts` y `wild.ts` (los genomas de las de jardín, las silvestres y las chilenas, con sus variedades). Ver `ARQUITECTURA-3D.md` §9 |
| `src/species/blooms.ts`, `garden.ts`, `wild.ts` | `flowering()` (la mata con flores) y `cycling()`; las 17 de jardín; las silvestres, las chilenas, el copihue y `wildMeadow()` |
| `src/render3d/flowers3d.ts`, `petalmat.ts` | Las flores en 3D: el plan (pieza o tarjeta), el atlas, las instancias y el material de los pétalos |
| `demo/jardin.html`, `demo/silvestres.html`, `demo/flores.html` | Las flores de jardín, las silvestres y chilenas (y los prados), y el banco del motor |
| `src/species/twigs.ts` | Los racimos de hojas de los árboles: cómo se arman, su esfera de colisión y sus sondas |
| `src/species/fern.ts` | El helecho, en 3D (salió de `conifer.ts`) |
| `src/leaves/look3d.ts` | El aspecto 3D de cada genoma: brillo, terciopelo, cera, grosor, taza |
| `ARQUITECTURA-3D.md` | Los contratos del 3D para portar especies, cuerpos y maceteros |
| `demo/comparar.html` | El mismo árbol en 2D y en 3D, lado a lado |
| `src/render/` | El dibujo en canvas, agrupado por color y grosor (ramas curvas de mitad a mitad de segmento), las paletas (con los tonos de hoja por nombre, `leafTone`) y `bark.ts` (la corteza) |
| `src/core/` | Geometría y colisión (en 2D y contra prismas en 3D), cuaterniones (`quat.ts`), azar con semilla, ruido, rejilla espacial, color |
| `src/species/phyllotaxis.ts` | Filotaxis, la inclinación de las hojas por especie y cómo se orienta cada una hacia la luz |
| `demo/flota.html` | Tarjetas que flotan (`data-depth`): una hiedra que trepa por la pared y pasa por detrás de una, un pothos cuyas guías cuelgan por detrás de otra y un árbol que crece por el hueco de la tercera, junto a una pegada a la pared que la hiedra rodea |
| `demo/guias.html` | Enredaderas, pasto, flores y helechos en 3D: la hiedra que teje una tarjeta que flota, el pothos colgado, la pradera; `?solo=hiedra\|pothos\|pasto\|flores\|helecho` muestra una sola |
| `test/` | Las pruebas (vitest) |
| `demo/` | La página (demo y vivero), la landing de ejemplo (`tienda.html`), el laboratorio, el herbario y el uso mínimo |
| `demo/gigante.html` | Un artículo largo con un árbol gigante (secuoya o fresno de montaña) que crece a su lado |
| `demo/macetas.html` | Hoja de contacto de maceteros: todas las formas y terminaciones, en los dos temas |
| `src/species/cactus.ts` | Los cactus: `cactus()` (columna, globo, paletas, candelabro, colgante), los nueve con nombre y sus colores por especie |
| `src/render/scroll-link.ts` | El lienzo va con la página: el tramo que dibuja (la ventana y un margen) y la animación ligada al scroll que lo corre en el hilo que mueve la página |
| `src/render/body.ts` | El cuerpo de un cactus: costillas, areolas, espinas, lana, pelo, flores y frutos, pintados una vez por parte y estampados en cada cuadro |
| `demo/cactus.html` | Hoja de contacto de cactus: en maceta y en el suelo, en los dos temas |
| `demo/suculentas.html` | Hoja de contacto de suculentas, apoyadas y colgadas, en los dos temas |
| `vite.app.config.ts` | `npm run app`: la página en un solo HTML para telar, que abre en el vivero, con los dos arreglos para su iframe |
| `scripts/sitio.mjs` | Prepara una página de `demo/` para publicarla (por omisión, `index.html`), con las páginas de `demo/` que enlaza |
| `referencias/` | Lo que se investigó para la noche del 7 de octubre: árboles y tallos, hojas y nervaduras, cactus y suculentas, especies y maceteros; con fuentes y parámetros. Su `README.md` dice qué se tomó de cada una |
| `test/integracion.test.ts` | Las hojas fuera de la ventana y el catálogo del vivero |
| `test/integracion3d.test.ts` | El reloj con que se abren las hojas y la hoja acorralada que se encoge |
| `test/revision-final.test.ts` | El doblado 3D cede lo mismo que el plano; la repisa tapa la sombra de un macetero con patas o con plato |
| `informes/` | Lo que escribieron los agentes en las tandas largas: la noche del 7 al 8 de octubre (`2026-10-08-noche/`, con la revisión final contra los nueve pedidos) el paso a 3D (`2026-10-08-3d/`: el encargo, la base, las cuatro pistas de especies con sus revisiones, la fusión, la integración y la revisión final) y las flores (`2026-10-flores/`: el encargo, el motor, las de jardín, las silvestres y chilenas, sus revisiones, las fusiones y la integración) |

## Lo que falta

Del 3D (el detalle, en `informes/2026-10-08-3d/integracion/integracion.md` y en los informes de
cada pista):

- **Publicar el 3D.** `npm run sitio` y `npm run tienda` compilan con three.js adentro y funcionan en
  local, pero no se publicó nada.
- **La suavidad (tanda C).** Bordes de hojas chicas que parpadean y se ven peludos (el alfa del atlas
  a 8–12 px), el lado del sol que blanquea los naranjos del arce de otoño, la luz dentro de cada hoja
  (el brillo de la Monstera casi no se ve), sombras de borde igual de suave a cualquier distancia,
  el viento en la CPU y no en el sombreador.
- **Árboles.** El sauce en latte se ve ralo, con las ramas de armazón a la vista; el arce, de cerca,
  más ruidoso que el 2D (plumas y guirnaldas); la corteza del olivo en franjas de poste de barbería;
  el ciprés sin su punta de llama; las agujas turquesa en latte. Las hojas de los racimos no
  responden al puntero ni caen.
- **Hojas.** Los bordes quemados café de la Monstera (del genoma, también en 2D) se leen como cintas en
  escorzo; el grosor agranda el dibujo hasta 1,6 px respecto de lo que la física probó.
- **Flores** (el detalle, en `informes/2026-10-flores/integracion.md` y los informes de cada pista).
  Del motor: la boca de dragón se ve abierta; el capachito es una bola con capucha, no un zapatito; un
  pétalo que cae se desvanece en su sitio (no pasa a las hojas que caen); no hay nutación, ni cierre de
  noche, ni girasol que siga al sol en el tiempo, ni color que vire con la edad. Hojas: la rosa, la dalia
  y la peonía con folíolos sueltos (no hoja compuesta), la cala sin hoja sagitada, el trébol y el diente
  de león del prado con hojas de pasto. En 2D, los estambres y el pistilo de las flores grandes (lirio,
  dalia) salen como cuadros claros. Una enredadera sobre una tarjeta que se mueve rápido mete sus hojas
  en ella mientras se mueve (el copihue, hasta 19 px): por eso su tarjeta de la demo es fija. De
  criterio, para Nico: los rojos en mocha (amapola, añañuca, copihue, rosa) y las cabezas agrandadas
  respecto de la planta para que se lean en la página. De la revisión final
  (`informes/2026-10-flores/revision-final/revision.md`): **el cerezo no se ve en flor** (sus flores,
  ahora en corimbos, quedan bajo una copa de hojas adultas: un cerezo florece antes que la hoja); el
  anthurium de flor (*A. andraeanum*, espata y espádice) no está; los cactus siguen con sus flores de
  antes; el centro de la rosa se ve hundido.
- **Cactus y suculentas.** La GPU de `cactus.html` a DPR 2 es 7 ms; las espinas de la base y alguna
  flor se dibujan 1 a 3 px sobre su sólido (como en 2D); faltan los dientes del aloe y del agave; las
  suculentas en 2D se ven más espinudas que en `2d-final`.
- **Sombras.** La del macetero colgado cae ancha. (La jardinera de `macetas.html` en latte dejaba una
  sombra en la pared bajo su repisa: su pie no contaba las patas ni el plato; arreglado en la
  revisión final.)
- **Física.** Lo que b4 dejó escrito, que el doblado 3D cedía ~0,6 de lo que cede el plano, no se
  sostiene: con la misma cadena (recta, en arco, en zigzag, con ramitas, inclinada) y con la
  Schlumbergera aplanada, los dos caminos ceden lo mismo (revisión final, `test/revision-final.test.ts`).
- Perder el contexto WebGL no se recupera; los programas de sombras se compilan la primera vez que
  se ven (cuadros de 7 a 9 ms en el vivero).

De antes del 3D:

- **Contenedores con scroll propio.** El lienzo cubre la ventana: una planta dentro de un div
  con `overflow: auto` se dibuja fuera de su recorte.
- **Elementos rotados.** `getBoundingClientRect` de un elemento rotado da su caja envolvente,
  más grande que el elemento. Los bordes redondeados también se tratan como rectángulos.
- **Muchos sólidos.** La colisión recorre todas las cajas cercanas a cada planta. Con cientos
  de letras habría que agregar una rejilla espacial también en tiempo de ejecución.
- **Hojas sobre hojas.** Las hojas caídas se apilan una encima de otra sin chocar entre sí, y
  las colgadas de una misma planta se atraviesan entre ellas.
- **Hojas compuestas.** Una palmera o un rosal (hojas hechas de folíolos) se arman como ramas
  con hojas, no como una hoja (así están hechas la areca y la kentia).
- **Memoria de las hojas grandes.** Cada hoja grande guarda hasta cuatro imágenes (luz de un
  lado o del otro, haz o envés). Con cientos de hojas de más de 100 px eso suma decenas de MB.
- **Publicarlo.** Vive dentro del repositorio de vida. Si se publica en npm, conviene sacarlo a
  un repositorio propio, como `telar`, y decidir el nombre.

Lo que dejó pendiente la noche del 7 de octubre (el detalle, en las notas de cada pista):

- **Árboles.** La copa todavía tiene algo de peine en el roble: la pasada de peso dobla igual
  a las hermanas; lo de fondo es repartir la luz por rama (Palubicki 2009). El olivo queda
  espinoso y ralo; la secuoya y la araucaria, con el follaje en cepillos sueltos. Costuras de
  corteza donde el tronco se curva (tramos de seis segmentos). La penetración no mide la
  corteza (el pie y las aletas de un gigante). En `gigante.html` el p90 roza los 8 ms al
  pasar por la copa: dibujar las 6.000 hojas cuesta, y ahí todas se ven.
- **Hojas.** La Tradescantia es una roseta, no una planta colgante de tallos morados; los
  pecíolos de una roseta no toman el color del genoma (`look` no lee `color.petiole`: la
  peperomia sin su pecíolo rojo). Faltan la Aglaonema y los coleus en anillos; el anthurium se
  ve más en flecha que en corazón.
- **Tallos.** La espata y el pico de la Strelitzia son trazos, sin concavidad; las flores de la
  orquídea y de la echeveria son las genéricas de cinco pétalos; el helecho de Boston queda
  algo asimétrico con algunas semillas.
- **Cactus.** Los brazos van siempre detrás del tallo (ninguno viene hacia quien mira); la
  tuna en maceta sale a veces como una cadena; faltan las costillas que se agregan al
  engordar y la búsqueda de Fowler para los tubérculos. Pintar la imagen de un tallo grande
  cuesta 4–5 ms de una vez.
- **Suculentas.** Las colgantes cuelgan solo a los costados: pasar por delante del macetero
  pide profundidad en la colisión. Falta la Kalanchoe tomentosa.
- **Maceteros.** Lo sólido es una caja: en la kokedama y la esfera una hoja que cae puede
  quedar unos px en el aire, y la cúpula de la esfera se pinta detrás de la planta. A tinta
  no se dibujan las cúpulas, y el contorno del gres moteado casi no se ve en latte.
