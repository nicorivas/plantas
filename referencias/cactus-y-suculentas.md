# Cactus y suculentas: referencias para implementar

Material para las pistas t4-cactus y t5-suculentas. Cada especie trae lo que se puede volver
parámetro (proporciones, cuentas, ángulos, colores y cómo varían dentro de una misma planta),
con la URL de donde sale cada dato. Lo que no tiene URL es derivación mía y lo digo. Las
medidas reales van en cm; la librería dibuja en px, así que lo útil son las **proporciones**
(alto/diámetro, espina/diámetro, areolas por alto). Los colores salen de mezclar las paletas
de `src/render/palette.ts` con el mismo `mix` de `src/core/color.ts` (mocha · latte); la
receta está al lado para poder escribirla con los tokens.

Ya existe (README): `rosette()`, márgenes `dentate`/`serrate`, `strap`, hojas grandes cacheadas y
maceteros en franjas de luz. Lo nuevo son los cuerpos de cactus y la hoja carnosa.

## 1. Geometría común: un cuerpo con costillas, visto de perfil

**Filotaxis en un cilindro.** Las areolas (y los tubérculos de Mammillaria) siguen el modelo
cilíndrico: `φ = n·α, r = const, H = h·n`, con α = 137,5° (ec. 4.2 de *The Algorithmic Beauty
of Plants*, cap. 4). En el disco del ápice vale Vogel: `φ = n·137,5°, r = c·√n` (ec. 4.1). Las
espirales visibles (parastichias) van en pares de Fibonacci consecutivos (8:13, 13:21…), y el
alto entre vueltas `h` sale de los dos números (ec. 4.7–4.9).
Fuente: https://algorithmicbotany.org/papers/abop/abop-ch4.pdf

**Cuerpos que no son cilindros (globosos, cónicos).** Fowler, Prusinkiewicz y Battjes (SIGGRAPH
1992) ponen los órganos en una superficie de revolución cualquiera: ángulo fijo `φ_{n+1} = (n+1)·137,5°`
y el alto `t_{n+1}` = el menor `t` del perfil donde la nueva esfera no choca con ninguna anterior
(`‖P_i − P_{n+1}‖ ≥ r_i + r_{n+1}`), por búsqueda binaria. Empieza en un anillo en la base y sube
hasta que no cabe nada más cerca del ápice. Con radios que bajan hacia la punta, limitar cuánto
puede bajar `t` entre dos seguidos (un radio) para que uno chico no se meta en un hueco de abajo.
Lo aplicaron a *Mammillaria geminispina* y *M. spinosissima*: la misma regla pone las areolas,
las espinas de cada areola y los pétalos de cada flor. Es el método justo para el globoso.
Fuente: https://www.algorithmicbotany.org/papers/phyllo.sig92.pdf

**Del cuerpo 3D al dibujo plano (derivación mía, para `render/`).** La librería dibuja de perfil,
así que el cuerpo es una silueta más bandas:

- Costilla k de N, en el ángulo `θ_k = 2πk/N + φ0` (φ0 al azar por planta). Su cresta cae en
  `x = R(y)·sin θ_k` y se ve si `cos θ_k > 0`. El valle entre dos crestas, en `θ_k + π/N`, a radio
  `R·(1 − d)`, con `d` la hondura relativa (Cereus: ≤1 cm en 5–10 cm de radio, d ≈ 0,1–0,2).
- Entre cresta y valle, una cara plana. Su tono sale de la normal contra una luz de arriba a la
  izquierda: 3 a 5 tonos cuantizados, como las franjas de los maceteros. Las costillas se
  apretujan hacia los bordes (seno), y eso solo ya da el volumen.
- La silueta: el contorno no es liso. En los bordes, la cresta que pasa por `θ ≈ ±90°` la
  festonea un poco: amplitud `R·d·|sin(Nθ/2)|` aproximada, que cambia cuando el tallo gira.
- Areolas: puntos sobre cada cresta visible, con el espaciado vertical de la especie y un
  desfase de medio paso entre costillas vecinas (eso es la espiral vista de frente).
- Espinas: en las crestas que miran al frente, la central se acorta (se ve casi de punta: un
  punto o un trazo de 20–30 %); las radiales, una estrella chata. En las crestas del borde, todo
  sale de lado a largo completo: la silueta es donde las espinas se leen. Dibujar solo las de
  `|sin θ| > 0,6` a largo completo ahorra trazos y es lo que el ojo mira.
- La corona: areolas más juntas, más lana y espinas nuevas de color más vivo (amarillo, rojizo)
  que se vuelven grises abajo. Las flores salen de la corona o cerca de ella.

Todo esto se pinta una vez en un sprite (como las hojas grandes) por segmento de cuerpo, y en
cada cuadro se estampa girado con el ángulo del segmento: los cactus casi no se doblan.

**Escala.** A tamaño de pantalla, las espinas reales son de 1–3 px y se pierden. Conviene
exagerarlas ×1,5–2 en largo y dibujarlas de 1 px, o reducirlas a una franja de pelusa en la
silueta. La espina de un quisco (hasta la mitad del diámetro) sí se ve a escala; la de un
saguaro (un 7 % del diámetro) no.

## 2. Cactus columnares

| Parámetro | Saguaro (*Carnegiea gigantea*) | Quisco (*Leucostele/Echinopsis chiloensis*) | *Cereus repandus* | Viejito (*Cephalocereus senilis*) |
|---|---|---|---|---|
| Alto | 3–16 m | 1–6 m (hasta 8) | hasta 10 m | 5–15 m |
| Diámetro del tallo | hasta 75 cm | 10–25 cm | 10–20 cm | hasta 30 cm |
| Alto / diámetro (cuenta mía con las filas de arriba) | ~15–25 | ~15–40 | ~30–60 | ~17–50 |
| Costillas | 12–30 | 11–17, bajas y anchas | 9–10, redondeadas, ≤1 cm de alto | 20–30, bajas, algo muescadas |
| Areolas | 6–8 mm, cada ~2,5 cm; casi juntas en el ápice | — | muy separadas | 7×5 mm, cada 12–14 mm |
| Espinas por areola | 15–30, de 2,5–3,8 cm, grises a negruzcas | 8–12 radiales de 1–2 cm + 1 central de 4–7 cm (hasta 20) | variables, a veces ninguna; hasta 5 cm, grises | 20–30 pelos blancos de 6–14 cm + 1–5 centrales amarillas de 1–5 cm |
| Color del cuerpo | verde apagado | verde | gris verdoso a azulado | verde, tapado por el pelo |
| Ramificación | brazos desde que mide ~3 m; 0 a 50+ (récord 78) | candelabro: brazos que salen bajos y suben paralelos al tallo | arbóreo, con tronco | casi nunca ramifica; matas de columnas desde la base |
| Flor | blanca, cerosa, 8–12 cm, cerca de las puntas | blanca, embudo, hasta 14 cm, de día | crema, nocturna | rosada amarillenta, 5–9 cm, nocturna, en un seudocefalio lateral desde ~6 m |
| Fruto | rojo rubí, 6–9 cm, ovoide | verde, esférico, 3–5 cm | rojo violáceo a amarillo | rosado rojizo con pelo |

Fuentes: saguaro https://en.wikipedia.org/wiki/Saguaro y https://www.delta-intkey.com/cactus/www/carnegia.htm
(espinas, flores «near the stem tips»); la areola cada 2,5 cm es de Flora of North America
(http://floranorthamerica.org/Carnegiea_gigantea, vista por el buscador: la página no deja bajarla).
Quisco https://en.wikipedia.org/wiki/Leucostele_chiloensis · Cereus https://en.wikipedia.org/wiki/Cereus_repandus ·
viejito https://llifle.info/Encyclopedia/CACTI/Family/Cactaceae/6894/Cactus_senilis y https://en.wikipedia.org/wiki/Cephalocereus_senilis

**Saguaro: los brazos.** Aparecen por altura, no por edad: el primero cuando el tallo mide unos
3 m (10 pies), y algunos nunca echan. Se curvan hacia arriba como una Y, no como una T, porque
un brazo guarda 110–150 l de agua y pesa ~110 kg; la helada daña las costillas leñosas y los
deja caídos. https://cronkitenews.azpbs.org/2019/01/28/science-of-saguaros/
Para la librería: el brazo sale casi horizontal (60–90° del tallo), hace un codo de radio
~1–1,5 diámetros y sigue vertical, paralelo al tronco. Un poco más delgado que el tronco
(0,6–0,85 de su diámetro: estimación mía, sin fuente). Puntas en cúpula, con la lana de la
corona. Un brazo caído por helada, de vez en cuando, es el defecto realista.

**Saguaro: ritmo de crecimiento** (Wikipedia): 15 cm a los 9 años, 1,5 m
a los 27, 3 m a los 41, 6 m a los 83, 9 m a los 131. Sirve para `maturity`: un saguaro en
macetero es una columna sin brazos y de punta roma; los brazos son de los grandes.

**Quisco: lo propio.** Tallos más delgados que el saguaro y muy espinosos: la central llega a
la mitad del diámetro, amarilla de nueva y gris de vieja. Las ramas nacen bajas y suben casi
pegadas: un manojo de columnas. Detalle chileno: el quintral del quisco (*Tristerix aphyllus*),
un parásito sin hojas del que solo se ven las flores y frutos, que rompen la piel del cactus
(https://en.wikipedia.org/wiki/Tristerix_aphyllus): racimos de flores tubulares naranjas a
rojas y frutos pálidos (https://opuntiads.com/oblog/tristerix-aphyllus-cactus-mistletoe/).

**Viejito: el pelo.** Son las espinas radiales vueltas pelo. Blanco plateado en el joven; con
la edad la base lo pierde y queda verde grisácea. En el dibujo: trazos largos y blandos (6–14
cm sobre un tallo de 30: ~0,3–0,5 del diámetro) que caen hacia abajo y a los lados y tapan el
cuerpo; las centrales amarillas asoman por entre el pelo.

## 3. Globosos, de paletas, candelabro y colgante

| Parámetro | Barril dorado (*Echinocactus/Kroenleinia grusonii*) | *Mammillaria* (*hahniana*, *bocasana*) | *Copiapoa cinerea* |
|---|---|---|---|
| Forma | globo que se vuelve barril; casi siempre solitario | semiesférica; hijuelos que forman montículos de hasta 100 cabezas | globosa a columnar corta; solitaria o pocos hijuelos |
| Tamaño | hasta 1 m de alto, 40–80 cm de diámetro | 1–20 cm de diámetro; *hahniana* 12 cm, hasta 25 cm de alto | hasta 1,2 m, 10–20 cm de diámetro |
| Superficie | 21–35 costillas marcadas; el joven es de tubérculos sin costillas | sin costillas: tubérculos en espiral (pares de Fibonacci) | 12–30 costillas anchas y romas |
| Espinas | 8–10 radiales >3 cm + 3–5 centrales ~5 cm, amarillas | blancas y finas, como pelo; *bocasana* con central en gancho | 1–2 centrales negras, 0–7 radiales |
| Lana | areola amarilla de joven → blanquecina → gris; corona lanuda | pelo blanco en las axilas | corona de lana; el cuerpo, tiza blanca (cera) sobre piel parda |
| Flor | amarilla, 4–6 cm, en anillo en la corona; solo adultos | anillo alrededor del ápice, desde las axilas; 7–40 mm; *hahniana* púrpura rojiza, *bocasana* crema | amarilla, 1,5–2,5 cm, a veces con tinte rojizo, arriba |
| Fruto | — | baya roja en maza | — |

Fuentes: https://en.wikipedia.org/wiki/Echinocactus_grusonii · https://en.wikipedia.org/wiki/Mammillaria ·
https://en.wikipedia.org/wiki/Mammillaria_hahniana · https://en.wikipedia.org/wiki/Mammillaria_bocasana ·
https://llifle.com/Encyclopedia/CACTI/Family/Cactaceae/1380/Copiapoa_cinerea. En *Mammillaria* domina
el patrón principal de Fibonacci (Gola 1997; resumen leído por el buscador, la página da error: https://pbsociety.org.pl/journals/index.php/asbp/article/view/882);
una *M. luethyi* contada da 10:16 (https://cactus-art.biz/note-book/Dictionary/Dictionary_P/dictionary_parastich.htm).

- **Barril de perfil:** el ancho máximo a 0,4–0,6 del alto (Infinigen, §6), la corona hundida (un ombligo de
  lana amarilla), y con 30 costillas el dibujo es una fila densa de crestas. Las espinas de las
  crestas del borde forman la silueta dorada: es lo que lo hace reconocible.
- **Mammillaria de perfil:** tubérculos como conos cortos en las dos espirales (8:13 o 13:21); en
  la silueta, un borde dentado fino. Con pelo blanco (*hahniana*, *bocasana*) el cuerpo es una
  bola de pelusa blanca con el verde asomando. Las flores, una corona de 8–15 puntos de color
  alrededor del ápice (estimación mía). En grupo: 3–12 cabezas de tamaños distintos, las hijas
  más chicas y apretadas a la madre.
- **Copiapoa:** el cuerpo gris tiza con espinas negras es el mayor contraste de la familia, y en
  mocha resalta mucho; en cultivo pierde la cera y se ve pardo verdoso (variante «de vivero»).

**Paletas (*Opuntia ficus-indica*).** Arbusto hasta 5 m, con tronco leñoso con los años. Paleta
obovada a ancha, 25–50 × 10–20 cm (hasta 40) y 2–3,2 cm de grueso: aspecto ancho/largo 0,4–0,8,
canto/largo 0,05–0,1. 30–75 areolas por cara, cada 2–5 cm, con lana parda y gloquidios amarillos
de hasta 3 mm, que faltan en las paletas viejas; espinas de 0 a 9, blancas a amarillo pálido, de
0,4–4 cm. Flor amarilla o anaranjada de 7–10 cm y fruto (tuna) en barril de 5–9 cm, amarillo,
naranja o rojo, ambos en el canto de arriba de la paleta.
https://vicflora.rbg.vic.gov.au/flora/taxon/5d813169-20fd-410f-99a8-0b307cdb51ea · las paletas
de 1–2 años son las que florecen: https://en.wikipedia.org/wiki/Opuntia_ficus-indica. Las paletas
en desarrollo traen hojitas cónicas, cortas, carnosas y verdes; las maduras no tienen hojas
(*O. engelmannii*: https://www.asu.edu/lib/camartin/plants/Plant%20html%20files/opuntiaengelmannii.html).
Para el dibujo: cada paleta nace de una areola del canto superior de la madre (1–2 hijas en
Infinigen, §6), inclinada y con un giro propio. Una paleta que gira se ve como elipse que se angosta hasta
un huso de canto: el ancho aparente es `w·|cos ψ|` con ψ su giro, nunca menos que el grosor. Las
areolas, en quincunce (filas en diagonal), como puntos de lana con un mechón amarillo encima.

**Candelabro (*Euphorbia trigona*, no es cactus).** 1,5–3 m, tallos estrictamente erectos y
apretados, de 3 o 4 ángulos y 4–6 cm de diámetro, apenas estrangulados en tramos de 10–25 cm;
leñosos en la base. Verde oscuro con dibujos claros en V a lo largo. Los cantos son algo alados,
con dientes cada 1 cm; en cada diente, un par de espinas de 5–6 mm, pardo rojizas que se oscurecen,
y entre ellas una hoja en gota de 7–9 mm (caduca) a 3–5 cm (más persistente) en lo nuevo. Nunca se
ha visto florecer. `Royal Red`/`Rubra`: tallos y hojas granates.
https://llifle.info/Encyclopedia/SUCCULENTS/Family/Euphorbiaceae/27172/Euphorbia_trigona ·
https://en.wikipedia.org/wiki/Euphorbia_trigona
Para el dibujo: de perfil, un tallo de 3 ángulos muestra una arista al centro y dos de borde (o
dos caras planas), con la V clara apuntando hacia arriba en cada tramo; la silueta es un serrucho
fino por los dientes. Hojas solo en los 2–3 tramos de arriba de cada rama.

**Colgante (*Schlumbergera*, cactus de Navidad).** Cadenas de segmentos planos (cladodios) de un
núcleo con dos alas, ovalados, 4–5 × 3–3,5 cm; punta truncada con 2 dientes salientes de 8–9 mm
y el borde con pocos dientes de 6–7 mm (grupo *truncata*, agudos) o crenados (*buckleyi*). Cada
segmento da 1 o 2 segmentos nuevos. Flores de 20–30 tépalos, en la punta de los segmentos
terminales, de a una o dos: en *truncata* zigomorfas y más o menos horizontales; en *buckleyi*
regulares y colgando; 8–10 cm de diámetro y 7 de alto. Blancas, rosadas, amarillas, naranjas,
rojas o púrpuras. https://en.wikipedia.org/wiki/Schlumbergera · medidas de la patente de una
variedad: https://patents.google.com/patent/USPP23930
Para el dibujo: arcos que caen del macetero, como las guías de la enredadera pero rígidos por
tramos y articulados en las uniones angostas (el doblado va en la unión, no en el segmento).

## 4. Suculentas

**La roseta de perfil (derivación mía).** Una roseta suculenta es 3D: la hoja n va en el azimut
`φ = n·137,5°` y con una elevación `e` que sube de afuera hacia adentro (externas casi
horizontales, 5–20°; internas casi verticales, 60–80°). Su dirección en pantalla es
`(cos e · sin φ, −sin e)` y su profundidad `z = cos e · cos φ`. Se dibujan de atrás hacia
adelante (z creciente): las de atrás más oscuras y tapadas, las del frente, las que se leen. El
largo aparente se acorta con `|sin φ|`, así que las de frente y de atrás se ven cortas y gruesas
(se ve su cara de arriba o su quilla) y las de los lados, largas. Es lo que da el «alcachofa».

**La hoja carnosa de perfil.** Gruesa: en Echeveria, grosor/largo ≈ 0,17 y ancho/largo ≈ 0,38
(patente abajo). Cara de arriba plana o cóncava y más clara; cara de abajo convexa, con quilla, y
más oscura; el margen entre las dos, una línea de luz. La punta mucronada y algo levantada (~30°).

| Especie | Forma y medidas | Color y dibujo | Fuente |
|---|---|---|---|
| *Echeveria* (híbrido tipo `elegans`) | roseta de 11 cm de diámetro y 7,5 de alto con ~90 hojas; hoja oblanceolada de 4,2 × 1,6 × 0,7 cm, cóncava, punta mucronada vuelta hacia arriba 30°. *E. elegans*: 5–10 cm de alto, hijuelos, vara floral rosada de 25 cm con flores rosadas de punta amarilla | cera (pruina) gris verdosa que la vuelve azul grisácea mate; hojas jóvenes verde amarillento con la punta rojo grisáceo; adultas verdes con el margen teñido de púrpura. Al sol, más rojo, como el jade y la *Haworthia cooperi* de la misma tabla | https://patents.google.com/patent/USPP34476P2/en (medidas y colores en RHS) · https://en.wikipedia.org/wiki/Echeveria_elegans |
| *Aloe vera* | sin tallo, en mata de hijuelos; más de 10 hojas lanceoladas de 25–50 × 4,5–7 cm, erguidas a abiertas; vara de hasta 1 m con flores tubulares de 2,8–3 cm | verde pálido a gris, cerosa, con pocas manchas blancas en las dos caras (muchas en el joven, que además es un abanico de dos filas); dientes firmes y pálidos de 1,5–3 mm cada 10–20 mm; flor amarilla o naranja pálido | https://hortflora.rbg.vic.gov.au/taxon/adab08fe-5340-11e7-b82b-005056b0018f · https://en.wikipedia.org/wiki/Aloe_vera · https://laidbackgardener.blog/2015/12/20/save-money-grow-your-own-aloe/ (abanico juvenil) |
| *Haworthiopsis attenuata* / *fasciata* | roseta de 6–12 cm, hojas angostas que se afinan, erguidas; hace matas | verde oscuro con **bandas transversales de tubérculos blancos**: en las dos caras (*attenuata*) o solo abajo (*fasciata*, arriba lisa) | https://en.wikipedia.org/wiki/Haworthiopsis_attenuata |
| *Haworthia cooperi* | matas de rosetas chicas de hojas cortas y regordetas, a veces con una cerda en la punta | verde claro o azul verdoso (rojizo al sol); **puntas transparentes con estrías**: en la naturaleza solo esas ventanas quedan fuera de la arena | https://en.wikipedia.org/wiki/Haworthia_cooperi |
| *Agave americana* | roseta de 1,8–3 m; hojas de 0,9–2 m × 15 cm, triangulares en corte, rígidas; muere tras una vara de 8–9 m | gris verde glauca; dientes gris pardo de hasta 5 mm sobre lomitos cada ~4 cm; espina terminal pardo oscuro de 2,5 cm (hasta 6). Huellas de las hojas vecinas impresas en cada hoja. Cultivares: `Marginata` (margen amarillo), `Mediopicta` (franja crema al centro) | https://en.wikipedia.org/wiki/Agave_americana · https://www.nzflora.info/factsheet/taxon/Agave-americana.html |
| *Crassula ovata* (jade) | arbusto de hasta 2,5 m, tronco de hasta 9 cm, muy ramificado arriba; hojas en pares opuestos, obovadas en cuña, 3–9 × 1,8–4 cm | verde jade o amarillento; **borde rojo** con mucho sol; flores estrelladas blancas o rosadas (pétalo 7 mm) en ramilletes de 5 cm | https://en.wikipedia.org/wiki/Crassula_ovata |
| *Sedum morganianum* (cola de burro) | tallos colgantes de 60–90 cm (hasta 1,2 m); hojas de ~2 × 0,8 cm, en huso curvo, en espiral apretada que arma una «trenza»; se desprenden con nada | verde azulado glauco, con cera visible; flores rosadas a rojas en la punta, solo en tallos de más de 25 cm | https://en.wikipedia.org/wiki/Sedum_morganianum · https://plants.ces.ncsu.edu/plants/sedum-morganianum/common-name/donkeys-tail/ |
| *Senecio/Curio rowleyanus* (collar de perlas) | guías de 60–90 cm; hojas esféricas de ~6 mm, con una puntita | verde; **una ventana translúcida en media luna** en la cara de arriba; flores blancas en cabezuela de 13 mm, con estambres de color | https://en.wikipedia.org/wiki/Curio_rowleyanus |
| *Kalanchoe tomentosa* (panda) | 0,4–1 m (30–50 cm en interior); hojas ovaladas de hasta 9 cm, en roseta suelta | **fieltro blanco plateado**; margen con puntos pardo rojizos o un borde chocolate; las jóvenes más blancas | https://en.wikipedia.org/wiki/Kalanchoe_tomentosa |
| *Kalanchoe daigremontiana* | hasta 1 m, hojas opuestas triangulares de hasta 20 × 5 cm; las de arriba doblan el tallo | verde arriba, manchas púrpura abajo; **plantitas en las muescas del margen** | https://en.wikipedia.org/wiki/Kalanchoe_daigremontiana |
| *Lithops* | un par de hojas casi fundidas con una fisura, 1,3–2,5 cm de alto y 2,5–7,5 de ancho, casi enterradas; cada año un par nuevo sale de la fisura y el viejo se seca | cara de arriba crema, gris o parda con ventana translúcida más oscura, puntos y líneas rojas; flor de margarita amarilla, naranja pálido o blanca, de 1,3–4 cm y 7–20 pétalos, desde la fisura | https://en.wikipedia.org/wiki/Lithops · https://plants.ces.ncsu.edu/plants/lithops |

Notas para dibujar:

- **Echeveria:** 30–60 hojas bastan a tamaño de pantalla (las ~90 reales no se distinguen). La
  pruina es un velo claro y azulado sobre todo el cuerpo, más denso en la cara de abajo y en la
  base; donde el dedo la frotó (un defecto) queda una mancha verde más oscura. Las puntas
  rosadas: un degradé de 2–3 pasos en el último 15–25 % de la hoja, más fuerte en las externas.
- **Aloe y Agave:** hojas largas en `strap`/lanceolada, pero gruesas y con dientes de color
  distinto del limbo (pálidos en el aloe, pardos en el agave). En el agave, la huella de la
  hoja vecina es una silueta más clara repetida en el limbo: un detalle barato y muy real.
- **Haworthia:** las bandas blancas son filas de puntos alineados de a 3–6 a lo ancho, cada
  ~5–8 % del largo (estimación mía, sin fuente). La ventana de *cooperi*: la punta en un tono claro
  translúcido con 3–5 estrías oscuras a lo largo.
- **Jade:** tronco y ramas gruesos y cortos (más que la regla de Leonardo), corteza que pasa de
  verde a pardo grisáceo con anillos donde cayeron hojas; las hojas solo en las puntas, en pares
  que giran 90° de un par al siguiente (decusadas; la fuente dice solo «pares opuestos»).
- **Colgantes:** el sedum es una cuerda gruesa de hojas en espiral (de perfil, hojas que salen
  alternadas a cada lado con el largo acortado por `|sin φ|`); el senecio, cuentas separadas
  ~1–2 cm en un hilo fino (estimación mía, sin fuente), cada una con su media luna.
  Las dos cuelgan derecho por su peso: casi sin S, a diferencia de una guía de pothos.

## 5. Colores propuestos (mocha · latte)

Traducen los colores que describen las fuentes de arriba (no son fotos medidas) a las paletas con
`mix` (`g` green, `t` teal, `y` yellow, `o0` overlay0, `b` base). Cada planta los mueve con `shift`.

| Qué | mocha | latte | Receta (mocha) |
|---|---|---|---|
| Saguaro | `#6f8c78` | `#5f945c` | `mix(mix(g, o0, .35), b, .3)` |
| Quisco | `#7f9878` | `#63913f` | `mix(mix(g, y, .25), b, .38)` |
| *Cereus* azulado | `#7196a2` | `#588da9` | `mix(mix(t, lavender, .3), b, .35)` |
| Barril, *Opuntia* | `#7aa47c` · `#6d947d` | `#52a83f` · `#3f9357` | `mix(g, b, .32)` · `mix(mix(g, t, .3), b, .4)` |
| Espina nueva dorada · vieja gris | `#f9dba9` · `#91929f` | `#e58619` · `#7d7475` | `mix(y, peach, .15)` · `mix(overlay1, y, .15)` |
| Lana, pelo del viejito | `#d9d9ed` | `#b3aab4` | `mix(text, rosewater, .3)`; en latte el blanco se pierde en el fondo: va gris rosado |
| *Copiapoa* tiza · espina negra | `#9a97a5` · `#353747` | `#bbb1b9` · `#313344` | en mocha la espina negra pura (`#1f1f2b`) desaparece contra el fondo |
| Gloquidio | `#c8baa1` | `#b78341` | `mix(y, o0, .35)` |
| *E. trigona*: verde · V clara · `Rubra` | `#5b7762` · `#9fbc8d` · `#8f6673` | `#448441` · `#9cb96f` · `#b8485a` | `mix(g, b, .55)` · `mix(mix(g, y, .3), b, .2)` · `mix(maroon, b, .45)` |
| *Schlumbergera* · su flor | `#709473` · `#f4a9cb` | `#49a435` · `#e04d91` | `mix(g, b, .4)` · `mix(pink, red, .45)` |
| Flor blanca · roja (fruto, quintral) · amarilla | `#e1dbe8` · `#f191a9` · `#f9ddab` | `#fbf7f0` (con contorno `#c0c4cf`) · `#d81f41` · `#e18c1c` | `mix(rosewater, text, .5)` · `mix(red, maroon, .3)` · `mix(y, peach, .1)` |
| *Echeveria* · velo de pruina · punta rosada | `#7fa7b6` · `#c1caf9` · `#efbbc0` | `#79a5be` · `#d0d7f7` · `#e16469` | `mix(mix(t, lavender, .35), b, .25)` · `mix(lavender, text, .5)` · `mix(flamingo, maroon, .4)` |
| Jade · borde rojo | `#70987a` · `#ef96aa` | `#3c9641` · `#dc2a46` | `mix(mix(g, t, .15), b, .38)` · `mix(red, maroon, .5)` |
| Aloe · mancha o banda blanca | `#789583` · `#c7d8e8` | `#629660` · `#dee9e1` | `mix(mix(g, overlay1, .4), b, .25)` · `mix(text, g, .15)` |
| *Haworthia* · ventana | `#557165` · `#a9e0c9` | `#3e7d58` · `#97c9b3` | `mix(mix(g, t, .3), b, .58)` · `mix(mix(t, g, .5), text, .25)` |
| Agave · diente y espina | `#75999f` · `#816156` | `#5c929e` · `#9c583f` | `mix(mix(t, overlay1, .45), b, .2)` · `mix(peach, b, .55)` |
| Sedum · perla · media luna de la perla | `#78a88f` · `#7da87f` · `#52695a` | `#55ab7b` · `#55aa43` · `#457c47` | `mix(mix(g, t, .45), b, .3)` · `mix(g, b, .3)` · `mix(g, b, .62)` |
| *K. tomentosa* · borde pardo | `#99a7b3` · `#ac8e86` | `#a1b0ae` · `#935743` | `mix(mix(overlay1, g, .2), text, .25)` · `mix(peach, o0, .55)` |
| *Lithops* · ventana | `#8c797b` · `#5a666c` | `#c59988` · `#768d83` | `mix(mix(peach, overlay1, .6), b, .25)` · `mix(mix(o0, g, .25), b, .35)` |

## 6. Cómo lo hacen otros generadores

- **Infinigen** (Princeton, CVPR 2023; https://github.com/princeton-vl/infinigen, carpeta
  `src/infinigen/assets/objects/cactus/`). Corte en estrella: un círculo de `3·N` vértices con
  uno de cada dos empujado ×1,1–1,25 (hondura de costilla ~10–20 % del radio): 9–16 crestas en
  el globoso (N = 6–11), 7–10 en el columnar (N = 5–7). Las costillas giran al subir: torsión
  total de ±0,2 vueltas. Perfil del globoso (alto 0→1 contra radio): `(0, .2–.4) (.4–.6, .5–.8) (.8–.85,
  .4–.6) (1, .05)`. Columnar: un tronco y 2–3 brazos separados al menos 60° en azimut, que nacen
  entre 0,2 y 0,6 del alto del tronco a 72–90° de él y con un tirón fuerte hacia arriba (la Y del
  saguaro). Paletas: cada una da 1–2 hijas a −(60–90)°, ±11° o +(60–90)° de la vertical, a
  0,5–0,75 de su tamaño; grosor 0,2–0,25 del ancho (la real es 0,05–0,1). Espinas en crestas y corona,
  separadas por una distancia mínima, cada areola un manojo de 4 con escala 0,5–1.
- **Costillas que se agregan.** Cuando un columnar engorda, aparece una costilla nueva entre dos:
  se ve como una dislocación en un cristal, una cresta que nace en Y. En los crestados hay
  muchas, y el ápice se vuelve una línea que se pliega en abanico (Fathauer, Bridges 2022,
  https://archive.bridgesmathart.org/2022/bridges2022-111.pdf). Una dislocación ocasional en
  un tallo grueso es un defecto realista y barato.

## 7. Qué tomar para plantas (por prioridad)

**Cactus (t4)**

1. `src/render/body.ts` (nuevo), la base de todo: el sprite de un segmento según §1 (costillas
   con `sin θ`, 3–5 tonos por la normal, silueta festoneada, areolas desfasadas, espinas largas
   solo en el borde), cacheado por segmento y rehecho al crecer.
2. `src/species/cactus.ts`, en este orden: `saguaro` (brazos en Y solo si el tallo pasa ~0,4 de
   su alto final, 0–4 brazos, codo de 1–1,5 diámetros), `barrel` (perfil de Infinigen, 21–35
   costillas, corona hundida de lana, anillo de flores amarillas), `opuntia` (paletas encadenadas
   con escorzo `|cos ψ|`, gloquidios en quincunce, tunas en el canto), `quisco` (brazos bajos y
   paralelos, central larga), `mammillaria` (grupo de cabezas, tubérculos por Fowler 1992 o
   Vogel, pelo blanco, corona de flores), `trigona`, `oldMan` y `schlumbergera` (colgante).
3. `src/physics/bend.ts`: un columnar casi no se mueve (`bend` ≈ 0,03–0,08 rad: estimación mía,
   medir con la prueba de golpe); en *Schlumbergera* y *Opuntia* cede la unión, no el segmento.
4. Colisión: un brazo es una rama gruesa; su nodo queda a un radio de cuerpo de los divs.
5. Defectos con fuente: una costilla que se dislocó (§6), un brazo caído por helada (§2), la
   *Copiapoa* sin cera, espinas grises abajo y doradas arriba.

**Suculentas (t5)**

1. La hoja carnosa en `src/leaves/`: genoma con grosor y quilla (dos caras y borde de luz,
   §4), `bloom` (velo de pruina 0–1), `blush` (punta roja, más en las hojas externas), ventana
   translúcida (punta o media luna), dientes de otro color, manchas (aloe) y bandas de
   tubérculos (Haworthia). Cacheada como las hojas grandes.
2. `src/species/succulent.ts`: la roseta 3D proyectada de §4 (pintor por `z`) para `echeveria`,
   `aloe`, `haworthia` y `agave`; `jade` con tronco grueso y pares decusados en las puntas;
   `burrosTail` y `pearls` que cuelgan casi derecho del macetero; `kalanchoe` (panda, de fieltro)
   y `lithops` si alcanza.
3. Colores: la tabla de §5 como `colors` de cada especie, sin tocar `render/palette.ts`, que es
   de otras pistas. En latte, lo blanco (lana, pelo, flor) necesita gris o contorno.
4. Maceteros: el de barro con plato es el clásico para los dos; el cuenco bajo de piedra va
   bien para *Echeveria*, *Haworthia* y *Lithops*, y los colgantes en macramé.
