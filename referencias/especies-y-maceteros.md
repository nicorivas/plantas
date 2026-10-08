# Especies y maceteros

Especies de interior y jardín que la librería no tiene, vistas de perfil, y maceteros nuevos.
Cada dato lleva su fuente; lo que no la tiene está marcado como **observación**.

**Ya existe** (no se repite): `rosette()` con Monstera, alocasia, calathea, banano, pilea y ficus
lira; `fern()`; `tree()` con copas `round`, `columnar`, `spreading` y `weeping`; `conifer()`;
genomas `strap`, `pinna`, `willow`, `maple`, `fiddle`. Maceteros `terracotta`, `cylinder`,
`cone`, `bowl`, `trough`, `basket`; terminaciones `clay`, `ceramic`, `dark`, `stone`, `wicker`, `wood`.

**Escala.** Los presets actuales dan unos 2,5 px por cm (pecíolo de Monstera 230 px, uno real de
60–90 cm; maceta de barro 62 px, una de 22–25 cm). Los «Parámetros (px)» son propuesta mía: la
medida real por ese factor, recortada a una tarjeta (una planta comprada no es el máximo adulto).

**Colores.** Recetas con `mix` de `core/color.ts` sobre `M` (mocha) y `L` (latte) de
`render/palette.ts`, con su hex calculado (mocha / latte). Faltan en `M` y `L` `blue` y
`sapphire`: Mocha `#89b4fa`, `#74c7ec`; Latte `#1e66f5`, `#209fb5`.

---

## Parte 1. Especies

### Sansevieria (*Dracaena trifasciata*), lengua de suegra

- **Perfil:** hojas rígidas que salen verticales de una roseta basal; un rizoma rastrero hace
  matas densas de varias rosetas. Casi no se doblan con el viento.
- **Hoja:** 70–90 × 5–6 cm adulta, lanceolada a linear, entera, punta aguda. Bandas
  transversales gris verdoso claro sobre verde oscuro («trifasciata»: tres bandas, o más).
  'Laurentii', margen amarillo; 'Moonshine', plateada; 'Hahnii', enana, 6–12 hojas en embudo.
- **Parámetros (px):** 3–6 rosetas, 4–8 hojas cada una; largo 120–220, ancho 10–16; 0–12° de la
  vertical al centro, 10–25° afuera; giro de cada hoja variable (de canto se ve angosta). Las
  nuevas, al centro y más altas. `bend` 0,05–0,1 rad.
- **Color:** limbo `mix(M.green, M.base, .62)` `#52695a` / `mix(L.green, L.text, .45)` `#457c47`;
  bandas `mix(mix(M.teal, M.overlay1, .5), M.base, .35)` `#647f88` / `#8eb8c1`; margen
  'Laurentii' `mix(M.yellow, M.base, .25)` `#c2b18f` / `#e19d3d`.
- Fuentes: https://en.wikipedia.org/wiki/Dracaena_trifasciata · https://plants.ces.ncsu.edu/plants/all/dracaena-trifasciata/

### Cinta (*Chlorophytum comosum*)

- **Perfil:** mata de hojas lineales arqueadas, como un pasto ancho, y varas (estolones) que
  salen de ella, se arquean y bajan; en sus nudos nacen plantitas que cuelgan.
- **Hoja:** 20–45 cm × 6–25 mm, sésil, con un surco al medio. 'Vittatum': verde medio con una
  franja blanca ancha al **centro**, varas blancas. 'Variegatum': verde oscuro con **márgenes**
  blancos, varas verdes. Vara de hasta 75 cm que «termina doblándose hasta tocar la tierra».
- **Parámetros (px):** 20–40 hojas de 60–110 × 3–6, arco fuerte (las de afuera llegan al borde
  de la maceta); 2–5 varas de 120–190 que suben 20–40 y caen en catenaria; 1–3 plantitas por
  vara (punta y un nudo), rosetas de 6–10 hojitas de 15–30 con 2–3 raicillas blancas.
- **Color:** limbo `mix(M.green, M.base, .3)` `#7da87f` / `mix(L.green, L.base, .2)` `#63b053`;
  franja `cream` de la paleta (`#f6e1cc` / `#f2edd7`).
- Fuentes: https://en.wikipedia.org/wiki/Chlorophytum_comosum · https://plants.ces.ncsu.edu/plants/all/chlorophytum-comosum/

### Palmera areca (*Dypsis lutescens*)

- **Perfil:** mata de varios tallos anillados, delgados, que se arquean un poco hacia afuera;
  frondas pinnadas que se arquean «hacia afuera y abajo», con los folíolos en V poco profunda.
- **Medidas:** tallos de menos de 15 cm, anillados por las bases de hojas viejas; fronda de
  2–3 m con 40–120 **pares** de folíolos de 30–70 × 4 cm, punta bífida. Pecíolos largos y
  amarillos («lutescens», que amarillea); capitel amarillento.
- **Parámetros (px):** 3–7 tallos, 3–5 frondas cada uno; raquis de 120–200 con 25–40 folíolos
  por lado; el más largo, 35–55, en el tercio medio, y más cortos hacia la base y la punta
  (**observación**); salen a 50–70° del raquis y caen un poco en las frondas viejas.
- **Color:** limbo `mix(mix(M.green, M.yellow, .35), M.base, .25)` `#9ab288` / `#86a43f`;
  pecíolo `mix(M.yellow, M.base, .3)` `#b7a788` / `#e2a248`.
- Fuentes: https://llifle.com/Encyclopedia/PALMS_AND_CYCADS/Family/Arecaceae/24435/Dypsis_lutescens · https://edis.ifas.ufl.edu/publication/ST165

### Palmera kentia (*Howea forsteriana*)

- **Perfil:** tronco solitario (en maceta suelen venir varias juntas, **observación**); frondas
  largas que se arquean y quedan casi horizontales, con folíolos **colgantes**. Así se distingue
  de *H. belmoreana*, de raquis curvado en arco y folíolos erguidos.
- **Medidas:** fronda de 3–4 m, pecíolo largo sin espinas; folíolos lineales de hasta 80 × 2–5 cm,
  en un plano, nervio amarillento; 30–40 frondas adulta. Cultivada: 0,9–1,8 m, frondas de 0,9–1,5 m.
- **Parámetros (px):** pecíolo 60–110 casi derecho; raquis 140–220 que sale a 20–55° sobre la
  horizontal y termina 10–30° bajo ella; 20–30 folíolos por lado, 50–80, colgando 30–60° bajo el
  raquis. Más quieta que la areca.
- **Color:** limbo `mix(M.green, M.base, .48)` `#65846a` / `mix(L.green, L.text, .3)` `#44883e`;
  nervio `mix(M.yellow, M.base, .4)` `#a1947b` / `#e5b169`.
- Fuentes: https://llifle.com/Encyclopedia/PALMS_AND_CYCADS/Family/Arecaceae/24502/Howea_forsteriana · https://en.wikipedia.org/wiki/Howea · https://www.dimensions.com/element/kentia-palm-potted-medium-howea-forsteriana

### Ave del paraíso (*Strelitzia reginae* y *S. nicolai*)

- **Perfil:** pecíolos largos y erguidos con láminas tipo banano, gris verdosas, en **abanico
  dístico** (dos filas en un plano): de frente se ve el abanico, de canto casi una línea. Las
  viejas se rasgan entre las nervaduras.
- ***S. reginae*:** lámina de 25–70 × 10–30 cm, pecíolo de hasta 1 m; planta de 0,9–1,2 m. La
  flor sale de una espata dura en pico de unos 20 cm, **perpendicular** a la vara, verde azulada
  de borde rojizo; de ella salen de a una 3 sépalos naranjos y 3 pétalos azules (dos en flecha).
  ***S. nicolai*:** con tronco, hojas de hasta 2 m; sépalos blancos, pétalos lila, espata negro morada.
- **Parámetros (px):** 5–9 hojas; pecíolo 100–180, abanico de ±25°; lámina 60–110 × 22–40,
  colgando 10–30°; 0–2 varas a la altura de las hojas, espata a 80–100° de la vara y 2–4 sépalos
  en cresta. Desgarros: 0 en las nuevas, 2–6 en las viejas (los del genoma `banana`).
- **Color:** limbo `mix(mix(M.teal, M.overlay1, .4), M.base, .3)` `#6b8d93` / `#64a5ae`; nervio
  `#ac9d82` / `#e5b673`; sépalos `M.peach` / `L.peach`; pétalos `M.blue` / `L.blue`; espata
  `mix(M.teal, M.base, .4)` `#659492` / `#4daab0`, borde `mix(M.maroon, M.base, .2)` `#c28693` /
  `#e75663`. *Nicolai*: sépalos `#d9d9ed` / `#f7f4ee`, pétalos `M.lavender` / `L.lavender`,
  espata `mix(M.mauve, M.base, .7)` `#52476a` / `#64469f`.
- Fuentes: https://plants.ces.ncsu.edu/plants/all/strelitzia-reginae/ · https://ask.ifas.ufl.edu/publication/FP563 · https://plants.ces.ncsu.edu/plants/strelitzia-nicolai/

### Gomero (*Ficus elastica*)

- **Perfil:** uno o pocos tallos leñosos derechos con hojas grandes alternas, casi horizontales;
  en la punta, la hoja nueva enrollada en una **estípula roja** (vaina fina en punta) que cae.
- **Hoja:** 12–30 × 10–20 cm, oblonga a elíptica, base redondeada, punta corta, gruesa; 25–30
  pares de secundarios **paralelos**, casi perpendiculares al central; pecíolo de 2,5–5 cm. Nueva
  cobriza, luego verde oscura brillante. 'Burgundy': oscura de envés burdeos; 'Tineke': crema,
  verde y rosado, vaina burdeos.
- **Parámetros (px):** tallo 140–260, 4–6 de grueso; 8–14 hojas cada 12–20; hoja 45–75 × 25–40,
  pecíolo 6–12, a 60–100° del tallo (las de abajo más caídas); estípula de 15–30 la mitad de las
  veces. Es `fiddleLeaf()` con un genoma elíptico, entero, de nervios paralelos y brillo alto.
- **Color:** limbo `mix(M.green, M.base, .55)` `#5b7762` / `mix(L.green, L.text, .4)` `#458044`;
  'Burgundy' `mix(mix(M.maroon, M.mauve, .3), M.base, .55)` `#765971` / `#8b4876`; estípula
  `mix(M.red, M.base, .25)` `#be708a` / `#d83c5f`; nervio `#a37380` / `#e9818c`; 'Tineke' `cream`.
- Fuentes: https://hortflora.rbg.vic.gov.au/taxon/ad8d6830-5340-11e7-b82b-005056b0018f · https://syhuherbarium.sls.cuhk.edu.hk/collections/factsheet-pro/ficus-elastica/

### Zamioculca (*Zamioculcas zamiifolia*)

- **Perfil:** varas erguidas que salen de un rizoma como papa; cada vara es **una hoja
  compuesta**: pecíolo hinchado en la base y 6–8 pares de folíolos hasta la punta, como una pluma
  rígida apenas arqueada hacia afuera.
- **Medidas:** hoja de 40–60 cm; folíolos de 7–15 cm, oblongo-elípticos, gruesos, brillantes,
  verde oscuro; pecíolo de hasta 2 cm en la base, verde con manchas transversales oscuras.
  'Raven', casi negra; los brotes nuevos salen más claros y oscurecen (**observación**).
- **Parámetros (px):** 5–12 varas de 90–160, 0–30° hacia afuera; base de 5–7 que se afina a 2;
  folíolos 18–34 × 8–13 a 40–60° de la vara, los de abajo más chicos; las varas nuevas, al
  centro, con los folíolos aún cerrados contra el eje.
- **Color:** limbo `mix(mix(M.green, M.teal, .3), M.base, .6)` `#526d62` / `#3f7959`; 'Raven'
  `#343b44` / `#393b4f` (en mocha necesita borde de luz); pecíolo `#698a6d` / `#75b868` con
  bandas `#494b5e` / `#486756`.
- Fuentes: https://en.wikipedia.org/wiki/Zamioculcas · https://llifle.com/Encyclopedia/SUCCULENTS/Family/Araceae/2944/Zamioculcas_zamiifolia

### Espatifilo (*Spathiphyllum*), cuna de Moisés

- **Perfil:** mata de pecíolos largos y hojas elípticas que se arquean; varas florales más
  altas que las hojas, cada una con una espata blanca erguida, como una vela, junto a un espádice.
- **Medidas (género):** hoja 12–65 × 3–25 cm, elíptica o lanceolada, acuminada, brillante, de
  nervios hundidos. Espata de 10–30 cm, blanca, que se pone **verde con la edad**; espádice más
  corto, crema y luego verde. 'Lucia' (patente): planta de 30–40 cm, hoja de 35 × 15 cm, ovada.
- **Parámetros (px):** 10–18 hojas; pecíolo 60–110 con arco suave (`droop` 0,2–0,35); lámina
  45–80 × 16–28 colgando 30–60°; 2–5 varas derechas de 110–160; espata 25–40 × 12–18, a 10–30° de
  la vara, cóncava (borde claro e interior); espádice 10–16 × 3. Espatas de edades distintas.
- **Color:** limbo `mix(M.green, M.base, .5)` `#628168` / `#448441`; espata `#d9d9ed` / `#f7f4ee`;
  vieja `mix(M.green, M.text, .5)` `#baddcb` / `#a0cd9a`; espádice `#dfdbd8` / `#e9c99f`.
- Fuentes: https://en.wikipedia.org/wiki/Spathiphyllum · https://patents.google.com/patent/USPP34709

### Orquídea (*Phalaenopsis*)

- **Perfil:** tallo cortísimo; hojas anchas y carnosas en dos filas, casi horizontales o caídas
  sobre el borde; 1–2 varas que suben (en venta, con tutor) y se **arquean** al final con 8–15
  flores en fila; raíces aéreas gruesas que salen sobre la corteza.
- **Medidas:** *P. aphrodite*: 3–4 hojas de 8–22 × 3–7 cm, a menudo rojizas por debajo; vara de
  hasta 50 cm, raquis verde morado algo en zigzag; flores de 5–6 cm. Un híbrido de patente:
  44–49 cm, 6–8 hojas de 15–18 × 6–7 cm de margen rojizo, 8–15 flores de 8 cm por vara. Raíz con
  velamen: **gris plateada seca**, verde mojada, punta verde amarilla.
- **Parámetros (px):** 4–7 hojas de 38–55 × 15–18, alternadas, 0–40° bajo la horizontal; vara de
  110–150, derecha hasta el 60 % y luego un arco de 40–80° a un lado; flores de 18–22 px que se
  achican hacia la punta, donde 2–3 son botones de 4–7; 2–5 raíces de 2–3 × 20–50, curvas.
- **Color:** hoja `mix(M.green, M.base, .42)` `#6d9071` / `#438c3b`, borde `#855f6d` / `#a8495c`;
  flor blanca `#dddaea` / `#fbf8f4`, rosa `M.pink` / `L.pink`, magenta `#e0b4ef` / `#b958dd`;
  labelo `#f9d4a3` / `L.yellow`; vara `#798687` / `#586b74`; raíz `#8397a7` / `#889ead`, punta
  `#8bbc8a` / `#52a83f`.
- Fuentes: https://chineseorchids.com/pc/plant/detail/id/999/lang/en.html · https://patents.google.com/patent/USPP33264 · https://www.loveorchids.co.uk/blogs/home/orchid-roots-explained

### Helecho de Boston (*Nephrolepis exaltata* 'Bostoniensis')

- **Perfil:** la especie tiene frondas erguidas; el cultivar de Boston (mutación hallada en
  1894) las tiene **arqueadas y colgantes**: es la planta de canasto colgado.
- **Medidas:** fronda de 50–250 × 6–15 cm (cultivar: hasta 1,2 m × 15 cm, verde pálido a medio);
  pinnas alternas de 2–8 cm, a menos de 1 cm una de otra, de borde aserrado y ondulado. Se
  propaga por estolones: hilos sin hojas que cuelgan.
- **Parámetros (px):** 20–40 frondas (`fern()` hoy usa 7) de 90–200 × 16–30; pinnas cada 2–3 px,
  en lote; salen a 20–80° de la vertical y las de afuera se arquean hasta 120–160°, colgando bajo
  el borde. Algunos estolones de 30–80 sin hojas; frondas viejas afuera, alguna con punta parda.
- **Color:** `mix(mix(M.green, M.yellow, .15), M.base, .2)` `#94bc8c` / `#6aa741`; seca, `dry`.
- Fuentes: https://en.wikipedia.org/wiki/Nephrolepis_exaltata · https://hort.extension.wisc.edu/articles/boston-fern-nephrolepis-exaltata-bostoniensis/

### Olivo (*Olea europaea*)

- **Perfil:** tronco nudoso y retorcido, copa redondeada. Corteza lisa y gris de joven; de
  viejo, «nudosa, surcada y retorcida». Hoja opuesta, elíptica a lanceolada, hasta 8 cm, gris
  verdosa arriba y **plateada** abajo, con pelos: con viento la copa titila entre verde y plata.
  Fruto: drupa ovalada, verde y luego negro morada.
- **Parámetros:** `tree({ crown: "spreading" })` con tronco corto (0,25–0,35 de la altura hasta la
  primera rama) y 2–3 líderes torcidos (**observación**); hoja `willow` angosta de 6–10 px con
  giro alto para que el envés aparezca seguido; aceitunas de 2–3 px. En maceta: un tronco de
  80–140 px con una curva en S.
- **Color:** haz `mix(mix(M.teal, M.overlay1, .6), M.base, .25)` `#6d8792` / `#628b9b`; envés
  `mix(M.overlay1, M.text, .45)` `#a2a9c4` / `#b9bcc8`; corteza `#606479` / `#7f8396`; fruto
  `#97a883` → `#4e4466` / `#92a13a` → `#5e4891`.
- Fuentes: https://plants.ces.ncsu.edu/plants/olea-europaea · https://landscapeplants.oregonstate.edu/plants/olea-europaea

### Bonsái (un árbol cualquiera, en bandeja)

- **Estilos, como parámetros de tronco:** *chokkan* (formal) tronco derecho que se afina, ramas
  de más gruesa y larga abajo a más fina y corta arriba, silueta triangular; *moyogi* (informal)
  curvas visibles pero el ápice queda **sobre la base**; *shakan* (inclinado) tronco derecho que
  sale en ángulo, ápice a un lado de la base; *han-kengai* ápice a la altura del borde de la
  maceta; *kengai* (cascada) el ápice cae **bajo el pie** de la maceta, en maceta alta;
  *hokidachi* (escoba) tronco derecho que a un tercio se abre en todas direcciones en copa de
  bola; *bunjingi* (literati) tronco largo y torcido casi desnudo, ramas solo arriba;
  *fukinagashi* (azotado) todo hacia un lado; *neagari* raíces expuestas hasta 1/2–2/3 de la
  altura. Raíces superficiales (*nebari*) que bajan visibles desde la base.
- **Bandeja (Bonsai Empire):** oval o rectangular de largo ≈ 2/3 del alto del árbol (redonda o
  cuadrada, ≈ 1/3); profundidad ≈ grosor del tronco. Coníferas sin esmalte; caducos y de flor,
  esmaltada, de un color que esté en el árbol (corteza, hoja, fruto o flor).
- **Parámetros (px):** árbol de 70–140; tronco sobre las raíces de 1/6 a 1/12 del alto, conicidad
  fuerte; pocas ramas con el follaje en 5–9 almohadillas (**observación**); en `moyogi`, 2–3
  curvas que alternan de lado y se cierran hacia el ápice.
- Fuentes: https://en.wikipedia.org/wiki/Bonsai_styles · https://www.bonsaiempire.com/basics/choosing-a-bonsai-pot · https://bonsaiempire.com/blog/bonsai-trunk-creation

### Arce japonés (*Acer palmatum*)

- **Perfil:** árbol chico de copa redondeada, a menudo **más ancho que alto**. Los *dissectum*
  forman un **montículo llorón** de ramas en cascada, tan ancho como alto o más ('Tamukeyama',
  2,5 × 2,5 m; 'Crimson Queen', 3 × 2 m a los diez años).
- **Hoja:** palmada de 5–7 lóbulos (7–11 en *dissectum*, finos como hilos), 5–9 cm; lóbulos
  ovado-lanceolados cortados 2/3 hacia la base, doblemente aserrados. 'Bloodgood': rosada a
  comienzos del verano, burdeos a mitad. Otoño bronce, naranja y rojo. 'Sango-kaku': corteza
  rosada o roja, hoja nueva verde amarilla de borde rojizo.
- **Parámetros:** `tree({ crown: "spreading" })` con ramas en pisos (inserción 60–80° desde la
  vertical, puntas que suben: **observación**), genoma `maple` de 5–7 lóbulos y pecíolo largo;
  *dissectum*: `crown: "weeping"` bajo (alto 0,6–0,9 del ancho) y un genoma de lóbulos finos.
- **Color:** verde `#7da87f` / `#5aac49`; 'Bloodgood' `mix(M.maroon, M.base, .45)` `#8f6673` /
  `#a14a5d`; brotes `#c87590` / `#d63155`; otoño `autumn`; corteza coral
  `mix(mix(M.red, M.peach, .5), M.base, .15)` `#d68c88` / `#d05a4f`.
- Fuentes: https://www.treesandshrubsonline.org/articles/acer/acer-palmatum/ · https://plants.ces.ncsu.edu/plants/all/acer-palmatum/ · https://taylorsnursery.com/plant/Acer-palmatum-dissectum-Tamukeyama · https://leafland.co.nz/plants/acer-palmatum-var-dissectum-crimson-queen/

---

## Parte 2. Maceteros

Proporciones como fracción del ancho `W` y el alto `H` de la caja (la boca es el borde de
arriba: la tierra). Vocabulario de museo para el perfil: labio, cuello, hombro, panza, pie.

### Formas

| Forma | Perfil y proporciones | Detalle que la hace real | Fuente |
|---|---|---|---|
| `hex` hexagonal facetado | Prisma de 6 caras. Con una cara de frente se ven tres franjas de ancho 1/4, 1/2, 1/4 de W; con una arista de frente, dos de 1/2. Base 0,75–0,85 de la boca | Cada cara, un color plano (luz, medio, sombra); aristas vivas en la boca | Geometría |
| `fluted` acanalado | Cilindro o cono con canales verticales: 20 (dórico) o 24 (jónico) en la vuelta, se ven 10–12. De perfil se angostan hacia los bordes (ancho ∝ coseno) | Cada canal es cóncavo: luz y sombra **al revés** que el cuerpo; el borde de la silueta, ondulado | https://cts.perseids.org/read/latinLit/phi1056/phi001/perseus-eng1/4.3.7-4.6.2 (Vitruvio IV.3–4) |
| `urn` ánfora con pie (vaso de Anduze) | Campana invertida, ancha arriba; labio enrollado 0,08 H; panza máxima en el tercio de arriba; pie corto de 0,12 H y 0,45 W (**observación**) | Guirnalda en relieve y medallón, bandas horizontales; esmalte *flammé* en chorros verdes, pardos y amarillos | https://authenticprovence.com/stories/the-history-of-the-vase-danduze/ |
| `tall` jardinera alta de concreto | Cilindro o cubo de 1,2–2 H/W, paredes delgadas, borde fino. El fibrocemento de Willy Guhl (Eternit, 1951–54) tiene boca acanalada o base en trípode | Junta del molde, poros, el borde de arriba un poco gastado | https://www.1stdibs.com/furniture/building-garden/planters-jardinieres/set-of-3-planters-flower-pot-shape-ribbed-rims-willy-guhl-eternit/id-f_23698982 |
| `bonsai` bandeja | Oval o rectangular, alto 0,15–0,3 de W; 4 patas de nube (2 de perfil); labio hacia afuera (maceta «masculina») o canto redondo («femenina»). Largo ≈ 2/3 del árbol | Sin esmalte (pardo, gris) para coníferas, esmaltada para caducos y de flor; agujeros y alambre no se ven de perfil | https://www.bonsaiempire.com/basics/choosing-a-bonsai-pot |
| `kokedama` | Bola de tierra con musgo, del tamaño de una naranja para una planta de maceta de 10 cm (≈ 1,0–1,3 veces el ancho de la mata). Colgada de un hilo o sobre un plato bajo | Hilo enrollado en direcciones cruzadas y varias veces por debajo; de perfil, 6–10 arcos y grumos de musgo en el borde (**observación**) | https://dennis7dees.com/diy-kokedama/ · https://ourwayoflife.co.nz/make-perfect-kokedama-japanese-moss-balls/ |
| `crate` cajón de madera | Caja recta de tablas horizontales con dos listones verticales en las esquinas. Tablas de pallet EPAL: 100 o 145 mm × 22 mm, o sea 4,5–6,6 veces su grosor | Rendijas de 2–4 px entre tablas (**observación**), cabezas de clavo, algún sello o quemado | https://www.mecalux.com/warehouse-manual/pallet/euro-pallet |
| `selfwater` autorriego | Maceta interior dentro de un macetero liso; depósito en el tercio de abajo | Ventana o flotador que marca el nivel del agua; boca de llenado al costado | https://patents.google.com/patent/US4171593 |
| `globe` esfera de vidrio colgante | Esfera de 12 o 15 cm (≈ 30–38 px) con una abertura de lado, colgada de un cordel | Contorno fino, un reflejo en arco, la tierra o arena **vista por dentro** con su línea curva; el vidrio no tapa la planta | https://www.waitrosegarden.com/plants/_/tillandsia-xerographica/classid.2000027709 |

### Terminaciones

| Terminación | Cómo se ve y dónde cambia | Colores | Fuente |
|---|---|---|---|
| `reactive` esmalte reactivo con chorreado | Un esmalte fluido que «rompe»: donde es delgado (el labio, las aristas, los relieves) deja ver el color del barro; donde se junta, más intenso. Chorros que bajan desde la boca y paran antes del pie (un esmalte de contención los frena), que queda sin esmaltar; más gruesos y claros en la punta (**observación**) | cuerpo `mix(M.blue, M.base, .45)` `#59719e` / `#2e5ec4`; chorro `#93ccef` / `#68bccb`; quiebre `#8a6561` / `#b58674`. Variantes: celadón `#6b9d9b`→`#aedde3` / `#83c2c7`→`#b9d9de`; tenmoku `#43363a` con borde óxido `#97705f` / `#313344`, `#b56a48` | https://digitalfire.com/glossary/reactive%2Bglazes · https://digitalfire.com/glossary/breaking+glaze |
| `speckled` gres moteado | Cuerpo crema mate con motas de manganeso granular (0,2–0,3 % de la arcilla, malla 60/80: puntos de 0,5–1 px, alguno de 1,5) repartidas parejo; en reducción, motas de hierro que «florecen» a través del esmalte con un halo | cuerpo `mix(M.rosewater, M.overlay1, .35)` `#ccc0c6` / `#ece6da`; mota `#3f343b` / `#67525b` | https://digitalfire.com/hazard/manganese+in+clay+bodies · https://digitalfire.com/glossary/reduction+speckle |
| `concrete` concreto | Gris parejo con poros (*bugholes*): cavidades de hasta 15 mm (≤ 4 px) por aire atrapado al vaciar; manchas de humedad y junta del molde (**observación**) | cuerpo `mix(M.overlay0, M.base, .3)` `#55576c` / `#b9bcc8`; poro `#353748` / `#787c90`; luz `#70758c` / `#ced1d9` | https://giatecscientific.com/education/bugholes-in-concrete (ACI 347) |
| `matteblack` negro mate | Sin reflejo especular: la luz se dispersa en microcristales, así que las franjas de luz y sombra tienen menos contraste que la cerámica y no hay brillo; un filo apenas más claro en el labio. En mocha no puede ser más oscuro que el fondo | cuerpo `mix(M.surface2, M.base, .55)` `#38394c` / `mix(L.text, "#000", .3)` `#35374a`; filo `#4c4f63` / `#64677e` | https://digitalfire.com/glossary/matte+glaze |
| `terrazzo` terrazo | Matriz clara con chips de piedra. Tamaños NTMA por tamiz: n.º 1–2 «estándar» (3,2–9,5 mm ≈ 0,8–2,4 px) y n.º 3–7 «veneciano» (n.º 3–5: 9,5–19 mm ≈ 2,4–4,8 px; más grandes hasta n.º 7). En pisos, mínimo 70 % de chips; en una maceta lee mejor 25–45 % (**observación**). Chips como polígonos de 3–6 lados, girados al azar | matriz `#999fb9` / `#f5f7f9`; chips rojo Verona `#ae7986` / `#ea8a94`, verde Alpi `#537679` / `#277e8b`, negro `#181825` / `#4c4f69`, ocre `#f9cf9f` / `#e5b169`, gris `M.overlay1` / `L.overlay0` | https://www.ncterrazzo.com/terrazzo-aggregates/ · https://tmsupply.com/?p=1115 |
| `copper` cobre con pátina | El cobre pasa de rosado (cuprita) a pardo negro (tenorita) y a verde azulado (brocantita): la Estatua de la Libertad tardó unos 30 años (1886–1906). El verde se junta en chorreaduras desde el labio y en los rebajes; lo que se toca y las aristas quedan cobrizos | nuevo `mix(M.peach, M.maroon, .35)` `#f5ac94` / `#c46049`; tenorita `#695052` / `#7e5256`; verdigris `#87c5b1` / `#58afb5`, claro `#abdde1` / `#8ec6cc` | https://www.acs.org/content/dam/acsorg/pressroom/reactions/infographics/statue-of-liberty-became-green.pdf |
| `painted` rayas o lunares | Sobre cerámica crema: rayas horizontales a mano (ancho 2–5 px, un poco onduladas y de grosor desparejo) o lunares en tresbolillo (filas desplazadas medio paso), que se achican y se juntan hacia los bordes de la silueta por el escorzo (**observación**) | fondo `#d8c9cc` / `#f7f4ee`; raya azul `#6e8fc7` / `L.blue`; lunar terracota `#f4ab96` / `#d15c45` | — |
| `dipped` sumergido a dos tonos | Pie y parte baja en barro crudo (encerado antes de sumergir); arriba un esmalte que se sumerge sosteniendo la pieza con pinzas, contando hasta tres; la línea queda algo inclinada y ondulada, con gotas de 2–6 px (**observación**); donde se superponen dos esmaltes sale otro color o textura | barro `#b58175` / `#cb7359`; esmalte salvia `#90b8ad` / `#84c1a4` o crema `#f6e1cf` / `#f4efe1` | https://seattlepotterysupply.com/pages/how-to-dip-glaze-pottery · https://human.libretexts.org/Courses/University_of_the_Pacific/Ceramics/07:_Surface_Design_Techniques/7.03:_Glaze_Application_Techniques |

Accesorios de formas: musgo de kokedama `#7f9475` / `#678838`; hilo de yute `#a18872` / `#ab774e`;
vidrio, contorno `#62657b` / `#adb0be` y reflejo `#878ca5` / `#ffffff`; tablas `#8e7571` / `#b87e67`.

---

## Qué tomar para plantas

Priorizado por efecto contra costo. Entre paréntesis, la pista y el archivo.

1. **Rosetas que ya caben en `rosette()`** (t3, final de `species/rosette.ts`): `sansevieria`
   (sin `droop` ni `bend`, hojas de canto o de frente según su giro), `ficusElastica`
   (`fiddleLeaf` con otro genoma y la estípula roja), `spathiphyllum` (mata arqueada y varas
   con espata) y `zamioculcas` (varas rígidas con folíolos: `along` en cada brote).
2. **Maceteros** (t6, `pot.ts` y `pots` en `render/palette.ts`): primero `hex`, `fluted`,
   `bonsai`, `kokedama` y `crate` (siluetas simples, detalle barato); después `urn`, `tall`,
   `globe` y `selfwater`. Terminaciones: `reactive` y `dipped` primero, luego `speckled`,
   `matteblack`, `concrete`, `terrazzo` y `copper`. La regla del quiebre (el esmalte aclara o
   deja ver el barro donde es delgado: labio, aristas, canales) sirve para todo relieve.
3. **Genomas** (t2, o el bloque de t3 en `leaves/spec.ts`): `sansevieria` (bandas, margen
   amarillo), `chlorophytum` (franja o márgenes crema), `elastica` (secundarios paralelos), `zz`,
   `spathe` (blanca, sin daño, verdea con la edad), `phalaenopsis` (carnosa, margen rojizo),
   `olive` (angosta, envés plateado) y `palmatum` / `dissectum`.
4. **Frondas compuestas** (t3, nuevo `species/palm.ts`): areca y kentia como un raquis de nodos
   con pinnas en pares; largo, ángulo y caída de cada pinna como **función de la posición en el
   raquis**, la idea de Prusinkiewicz et al., «The use of positional information in the
   modeling of plants», SIGGRAPH 2001 (https://www.algorithmicbotany.org/papers/positional.sig2001.html).
   Kentia: raquis que cae y pinnas colgantes; areca: pinnas en V. Resuelve «Hojas compuestas».
5. **Cinta con estolones** (t3, `species/meadow.ts` o nuevo): `strap` arqueadas y varas en
   catenaria con plantitas. La planta colgante ideal para el macramé.
6. **Helecho de Boston** (t3, `species/conifer.ts`): `fern()` con 20–40 frondas y un arco que
   pase de la horizontal y cuelgue del borde.
7. **Orquídea y ave del paraíso** (t3): hojas anchas casi horizontales, vara que se arquea con
   flores que se achican y raíces grises sin hojas; abanico de un plano con `banana` y flor en pico.
8. **Árboles** (t1, `species/tree.ts`): `olive` (tronco retorcido, envés plateado con el viento),
   `japaneseMaple` (pisos; *dissectum* como montículo llorón) y `bonsai` (estilos como reglas de
   tronco, tronco de 1/6 a 1/12 del alto, en la bandeja de t6).

Parejas para el vivero y la landing (**observación**): bonsái en bandeja sin esmaltar o esmaltada
(arce); kokedama para helecho y cinta; esfera para una cinta joven; reactivo o terrazo para
sansevieria y ZZ; cobre para kentia y ave del paraíso; jardinera alta de concreto para el olivo.
