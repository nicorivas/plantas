# Hojas y nervaduras de contraste

Para la pista t2-hojas (pedidos 2, 3 y 8): venas de otro color que la lámina, jerarquía de
las venas y color dentro de una planta. Cada dato lleva su fuente.

**De dónde salen los colores**, en orden de confianza: (1) **patentes de plantas** (USPTO), que
dan cada parte en códigos de la carta RHS, pasados a hex con la tabla de
https://github.com/danielgtaylor/rhs-color (aproximación de pantalla; «N…» se lee sin la N);
(2) **fotos de Wikimedia Commons**, medidas con k-medias (k = 5) en el recorte central, sin
fondo (el balance de blancos sesga algunas); (3) **recetas Catppuccin** con el mismo `mix` RGB
de `src/core/color.ts` sobre Mocha (`M.`) y Latte (`L.`), que conservan el orden de luz de la
foto con un contraste de luminancia WCAG (`c`) de 3 a 5 entre vena y lámina. La foto suele
tener 8 a 12; en plano y apagado basta menos. Si la vena es roja sobre verde, el contraste lo
hace el tono y `c` puede bajar a 1,6.

**Lo que ya existe**: `veins.tone` `"pale" | "dark" | "white"`, un color de vena por hoja y sin
órdenes (todas de ancho `L * width`); `calathea`, `variegation`, `under`, `glossy`, `tone`.
**Falta**: venas rojas, rosadas, plata o crema; órdenes y reticulado; halo; zonas (llama,
zona plata, borde); rayas que no son venas (ornata, Birkin, Tradescantia); brote y envés.

## Jerarquía de las venas

- **Órdenes.** Las que entran del pecíolo son primarias (1.º), las que salen de ellas
  secundarias (2.º), y cada ramificación siguiente es más fina; entre las de orden alto quedan
  las aréolas, con vénulas que terminan libres (https://en.wikipedia.org/wiki/Leaf, «Venation»).
- **Densidad.** Las angiospermas tienen en promedio 8 mm de vena por mm² de hoja, y hasta 25
  (Boyce et al. 2009, https://pmc.ncbi.nlm.nih.gov/articles/2674498/). Las venas menores
  quedan a décimas de milímetro: a escala de pantalla son invisibles. Lo que se ve como red en
  una Fittonia son el 3.º y el 4.º orden; en casi todas las demás, solo 1.º y 2.º.
- **Escala con el tamaño.** En 485 especies, las hojas grandes tienen venas mayores más gruesas
  pero menos largo de vena mayor por área, y las venas menores no dependen del tamaño (Sack et
  al. 2012, https://ideas.repec.org/a/nat/natcom/v3y2012i1d10.1038_ncomms1835.html). Para la
  librería: el número de secundarias es de la especie, no del tamaño de la hoja.
- **Grosor en cada bifurcación.** Ley de Murray: r_madre^n = Σ r_hija^n. Murray usó n = 3;
  Runions et al. la dejan como parámetro y usan n = 2 en todos sus modelos de textura (n = 3
  solo en el de desarrollo) (https://www.algorithmicbotany.org/papers/venation.sig2005.pdf,
  §3.5 y tabla 1). Con n = 2, si el nervio central reparte su caudal en k secundarias iguales,
  cada una mide w1/√k: con 4 pares visibles, w2 ≈ 0,5·w1. Es lo que se ve en las fotos.
  `skeleton.ts` ya aplica Leonardo con 2,3 a las ramas: sirve la misma cuenta.
- **Cómo terminan las secundarias** (glosario del NYBG): craspedódromas, llegan al margen y
  acaban en un diente (arce, abedul); broquidódromas, se unen en arcos antes del margen y forman
  una vena submarginal (https://sweetgum.nybg.org/science/glossary/glossary-details/?irn=150:
  Fittonia, Anthurium, la «vena colectora» de las aráceas); eucamptódromas, se curvan hacia el
  ápice y se desvanecen sin unirse
  (https://sweetgum.nybg.org/science/glossary/glossary-details/?irn=151: Maranta, Calathea,
  Philodendron); acródromas, nacen juntas y se curvan hacia el ápice (Peperomia, desde el punto
  peltado; las basales del Anthurium).

### Venación procedural (para el reticulado)

- **Runions et al. 2005** (el PDF de arriba): fuentes de auxina atraen nodos de vena, que
  avanzan un paso D; una fuente muere cuando una vena llega a dk y las nuevas nacen a más de bs.
  Abierta (árbol): cada fuente atrae al nodo más cercano; cerrada (lazos, el reticulado), a los
  de su vecindario relativo. Tabla 1, en unidades de D: álamo, cerrada, dk 1, bs 2. Jason Webb
  lo lleva a 2D, con el grosor acumulado de las puntas a la raíz
  (https://github.com/jasonwebb/2d-space-colonization-experiments); Nervous System siembra las
  fuentes con ruido azul, al azar pero parejas (https://n-e-r-v-o-u-s.com/blog/?p=1701).
- **A escala de pantalla basta algo más barato** (propuesta mía): entre dos secundarias
  vecinas, venas de 3.º que cruzan de una a otra (percurrentes) con un quiebre al azar, y en
  hojas de más de ~150 px, partir cada celda una vez (4.º). Una vez por hoja, en `build.ts`.

## Por especie

Aspecto = ancho / largo. «Foto» es la medición en Commons; las recetas, más abajo.

### Fittonia albivenis, blanca y roja

- Forma: opuestas, ovadas, 5–10 × 2,5–7,5 cm, margen entero, reticulada (NCSU,
  https://plants.ces.ncsu.edu/plants/fittonia-albivenis/common-name/nerve-plant/); 'Pink
  Diamond', 5,9 × 3,6 cm (aspecto 0,61), ondulada y algo rugosa
  (https://patents.google.com/patent/USPP18225). Grupos Argyroneura (plata a blanca) y
  Verschaffeltii (rosa a roja) (https://en.wikipedia.org/wiki/Fittonia_albivenis).
- Nervadura (foto): 6–7 pares de secundarias que se cierran en arcos, una vena por el borde y
  una red de 3.º y 4.º con 2 a 4 aréolas poligonales entre dos secundarias; toda en color y de
  ancho casi igual; el nervio central, algo más ancho y más verdoso.
- 'Forest Flame' (roja, https://patents.google.com/patent/USPP16897): haz 139A–147A
  (#14291a–#232c1b); venas 53C (#a81a30), 53B (#8d1523) hacia el margen, nervio 185A (#6e1118)
  en la base. **En el envés las venas son verdes**, 145B–C (#95ab46–#b9c171), sobre 146A–B
  (#343b16–#474f21). **El brote es rojo**: 50A–B (#b81f2c–#d43041). 'White Star' (blanca,
  https://patents.google.com/patent/USPP17259): haz 191C–192C (#938c97–#bfc9bb), venas
  155C–157A (#e8e2df–#d0cbad), brote claro 145D (#c8cf9b).
- Foto: blanca #2f3f2d / vena #d4ded0, nervio #a8b5a1 (c 8,1)
  (https://commons.wikimedia.org/wiki/File:Fittonia_albivenis_leaf_detail.jpg); roja #2e3b2b /
  #c6adb7 (https://commons.wikimedia.org/wiki/File:Fittonia_albivenis_Red_Vein_0zz.jpg).

### Maranta leuconeura var. erythroneura (nervio rojo, espina de pescado)

- Forma: alternas, oblongo-elípticas, ápice truncado con una punta corta, pecíolo largo y
  envainador, se pliegan de noche; nervio central y laterales rojos en espina de pescado;
  llama verde pálido a amarilla sobre el nervio; margen verde pálido; envés rojizo a burdeo
  (NCSU, https://plants.ces.ncsu.edu/plants/maranta-leuconeura/common-name/cathedral-windows/).
  10–20 cm de largo (https://gardenerspath.com/?p=108216); aspecto 0,58 en el escaneo.
- En el escaneo: 8–9 laterales por lado, en arco hacia el ápice, casi paralelas al margen en la
  mitad exterior; entre ellas, estrías finas sin color. La llama tiene borde en espina; una
  mancha verde oscuro por intervalo, pegada a la llama; afuera, verde medio. Manchas #113611,
  verde exterior #4a6338, llama #d6ce99, vena #cc5265 (c 3,2)
  (https://commons.wikimedia.org/wiki/File:Maranta-leuconeura-var.-erythroneura-leaf-scan.jpg).

### Alocasia × amazonica 'Polly' y A. micholitziana 'Frydek'

- Polly: grandes, lisas, gruesas, en flecha, margen ondulado; haz verde medio a oscuro con
  venas plata a blanco lima; envés morado (NCSU,
  https://plants.ces.ncsu.edu/plants/alocasia-x-mortfontanensis/common-name/amazon-elephants-ear/).
  La patente de 'Mandalay', una compacta del mismo tipo
  (https://patents.google.com/patent/USPP25310P3/en), da hoja madura de 15–18,5 × 9–10,2 cm
  (aspecto 0,57), sagitada, ondulada y más lobulada con la edad; haz N189A (#334633) teñido de
  191C (#938c97); primarias 147B (#434928) y «surrounding veins» 191D (#a5a49a, gris plata; la
  patente no aclara si es la vena menor o su entorno); envés N187A (≈ #2a0f15, burdeo oscuro).
- Frydek: en flecha, aterciopelada, verde oscuro con venas blancas; a la sombra, casi negra;
  envés burdeo; unos 40 × 20 cm en interior (aspecto 0,5)
  (https://www.gardenia.net/plant/alocasia-micholitziana-frydek-green-velvet, vivero). Foto:
  4–6 primarias blancas por lado, una línea clara por todo el borde y, desde cada vena, estrías
  verde lima que se deshacen en la lámina (halo con plumas, no banda pareja). Lámina
  #32732c–#103013, halo #72b15d, vena #c1deb3 (c 9,9)
  (https://commons.wikimedia.org/wiki/File:Alocasia_micholitziana.JPG).

### Anthurium clarinervium

- Cordada, lóbulos basales profundos que en las adultas se solapan; hasta 25 × 17 cm (aspecto
  0,68); dura como cartón, casi vertical y algo cóncava; verde muy oscuro, mate, aterciopelada,
  venas blanco plateado (https://www.jungle-leaves.de/en/products/anthurium-clarinervium,
  vivero). El terciopelo son células epidérmicas papilosas o cónicas que captan la luz difusa
  del sotobosque (https://exoticaesoterica.com/magazine/the-ultimate-guide-to-velvet-leaf-anthuriums);
  las hojas de sombra reflejan menos (Bone, Lee y Norman 1985,
  https://digitalcommons.fiu.edu/cas_bio/44): mate y oscuro, sin `glossy`.
- Foto: 2–3 pares de basales hacia los lóbulos, 3–4 laterales, una vena colectora en arco junto
  al margen y un reticulado de 3.º pálido; venas anchas (2–3 % del largo) con un halo claro que
  se funde. Lámina #272317 a la sombra y #5d5e41 a la luz, halo #b1c17b, vena #e2edb3 (c 12,7)
  (https://commons.wikimedia.org/wiki/File:Anthurium_clarinervium_1zz.jpg).

### Philodendron gloriosum y 'Birkin'

- Gloriosum: grande, cordada, aterciopelada, margen rosado; venas verde pálido a blancas o
  teñidas de rosa, sobre todo en las hojas nuevas (https://en.wikipedia.org/wiki/Philodendron_gloriosum).
  Foto: pocas primarias, gruesas y separadas, en arco hacia el ápice; lámina casi negra
  #0d1e12, vena #b9b4ab, nervio rosado claro (c 8,4)
  (https://commons.wikimedia.org/wiki/File:Philodendron_gloriosum_leaves_-_closeup.jpg).
- Birkin: verde oscuro brillante con rayas finas crema, blancas, amarillas o verde claro (NCSU,
  https://plants.ces.ncsu.edu/plants/philodendron-birkin/common-name/birkin-philodendron/).
  Quimera de 'Rojo Congo': cada hoja con otro dibujo, las nuevas pálidas, y revierte: hojas
  mitad rayadas, enteras verdes, blancas o cobrizas que pasan a verde
  (https://www.lovethatleaf.co.nz/blogs/plant-care-guides/why-philodendron-birkin-reverting).
  Foto: decenas de rayas por lado sobre las secundarias, más densas al centro; nervio blanco;
  lámina #1a251e, raya #acd7d0 (azulada por la foto; es crema)
  (https://commons.wikimedia.org/wiki/File:Philodendron_birkin-1-RM_Nagar-bangalore-India.jpg).

### Caladium bicolor

- Peltada, sagitado-lanceolada, penninervia. 'Florida Sweetheart' (patente,
  https://patents.google.com/patent/USPP8526P/en): hasta 28 × 18 cm (aspecto 0,64); 16 venas
  grandes que irradian del nervio central, rosa oscuro 51A (#ba263e); secundarias y una vena
  fina paralela al margen, 54B (#c53a5d); margen verde 143A (#31591a) de hasta 2 cm. Entre las
  venas: al sol, blanco pálido; con 40–50 % de sombra, rosa claro 54D (#df86a1) y translúcido.
  Envés con venas 55B (#df5a8d). Hay también hojas «strap» (lanza) y dibujos de manchas
  (https://content.ces.ncsu.edu/caladiums-for-the-home-landscape).

### Begonia rex

- Rizomatosa, hojas grandes **oblicuas** (mitades distintas), verde metálico con una zona plata
  en el haz (RHS, https://www.rhs.org.uk/plants/101666/begonia-rex-r/details); hasta 30 × 20
  cm, cordada, dentada, algo pilosa, envés casi siempre rojo
  (https://plants.ces.ncsu.edu/plants/begonia-rex-types/).
- 'Painter's Palette' (https://patents.google.com/patent/USPP25017): 19,5 × 13 cm (aspecto
  0,67), ovada oblicua, aserrada, acuminada, palmeada. Venas negras 202A (#181417); tercio
  exterior verde N137A (#25361d) con manchas plata 202D (#b4bbc3) entre venas; dos tercios
  centrales rojo púrpura 61A (#670a2d); margen negro; envés 59A (#4b0f1d).
- El plata es aire bajo la epidermis, no pigmento, y en Begonia va solo entre las primarias: las
  venas siguen verdes (Sheue et al. 2012, https://pmc.ncbi.nlm.nih.gov/articles/PMC3336944).

### Calathea (Goeppertia) ornata y orbifolia

- Ornata: ovales anchas; jóvenes verde brillante con pares de bandas finas blanco rosadas que
  irradian del nervio; maduras verde oscuro, envés teñido de púrpura (RHS,
  https://www.rhs.org.uk/plants/357192/goeppertia-ornata/details). Foto: rayas de 0,5–1 % del
  largo, casi rectas, sobre las secundarias, en pares apretados; lámina #274b2a–#3d6848, raya
  #d2e8d0 (c 7,6) (https://commons.wikimedia.org/wiki/File:Calathea_ornata_%27Sanderiana%27_Kalatea_2010-08-01_03.jpg).
- Orbifolia: redonda, hasta 30 cm de ancho, ondulada; bandas plata anchas entre las venas
  mayores, en relieve; envés verde pálido a plateado (NCSU,
  https://plants.ces.ncsu.edu/plants/goeppertia-orbifolia). Contraste bajo: #6ba364 / #a1c1a9
  (c 1,5) (https://commons.wikimedia.org/wiki/File:Calathea_orbifolia_2zz.jpg). Las patentes de
  Calathea dan el gris plata 194B–C (#848461–#9f9892) (https://patents.justia.com/patent/PP19274).

### Peperomia argyreia (sandía): el patrón al revés

- Peltada verdadera, ancha ovada, aguda, carnosa y cerosa; haz gris plata con franjas oscuras
  sobre las venas principales; pecíolo rojo (NCSU,
  https://plants.ces.ncsu.edu/plants/peperomia-argyraea/); hasta 12 × 9 cm (aspecto 0,75). La
  vena es la banda oscura y el fondo, lo claro. Foto: 9–11 bandas verdes del punto peltado al
  ápice, más anchas a media hoja, con borde en pluma; #4c791f / plata #cfd9a8 (c 3,5)
  (https://commons.wikimedia.org/wiki/File:Peperomia_argyreia_1zz.jpg).

### Tradescantia zebrina, Coleus, Aglaonema y Syngonium

- Tradescantia: alterna, ovado-oblonga, 2,5–7,5 × menos de 2,5 cm (aspecto ≈ 0,35), algo
  suculenta; verde con franjas longitudinales plata, a veces púrpura entre nervio y margen;
  envés rojo púrpura (NCSU, https://plants.ces.ncsu.edu/plants/tradescantia-zebrina/). Venas
  paralelas: dos franjas plata anchas, una a cada lado del nervio, que siguen la curva.
- Coleus 'UF10-45-12' (https://patents.google.com/patent/USPP27126): opuesta, deltoide,
  11–13 × 8–10 cm (aspecto 0,75), sinuada; chartreuse 144A (#475b0d) con venas rojo magenta 59A
  (#4b0f1d); envés con **venas verdes** 145A (#80962d). Otros van en anillos que siguen el
  borde: 'Kakegawa CE11', base 61C (#b71f53), banda 23B (#ff9b1c), banda 147A (#232c1b), borde
  141B (#114412) (https://patents.google.com/patent/USPP17762).
- Aglaonema '39303' (https://patents.google.com/patent/USPP10140): lanceolada, 28–30 × 9–10 cm
  (aspecto 0,33); margen 139A (#14291a), centro gris verde 191A–B (#505c45–#627153) con manchas
  189A (#334633), nervio blanco verdoso, laterales amarillo grisáceo 150D (#e5e3a1).
- Syngonium: juvenil en flecha, verde con crema a lo largo de las venas y margen verde; la
  adulta, lobulada (RHS, https://www.rhs.org.uk/Plants/92219/Syngonium-White-Butterfly/Details).
  'Bob White' (https://patents.google.com/patent/USPP9894): 17,5–20 × 7,2–8,5 cm (aspecto
  0,42); haz casi blanca (≈ 194C) con motas 146A (#343b16), margen 137A (#25361d); recién
  abierta 145C–D (#b9c171–#c8cf9b); las juveniles, con más verde en el margen.

## Recetas Catppuccin (lámina / vena o dibujo, y contraste c)

Con el `mix` de `color.ts`. Latte no tiene `overlay1` en `palette.ts`: es `#8c8fa1`.

| Especie | Mocha | Latte | Extra |
|---|---|---|---|
| Fittonia blanca | `mix(M.green,M.base,.66)` #4c6155 / `mix(M.text,M.green,.15)` #c7d8e8 (4,6) | `mix(L.green,L.text,.55)` #47734d / `mix(L.base,L.green,.1)` #dee9e1 (4,4) | nervio central `mix(M.text,M.green,.45)` #bbdccf; L #b2d5ae |
| Fittonia roja | `mix(mix(M.green,M.base,.68),M.maroon,.06)` #546158 / `mix(M.red,M.pink,.3)` #f49cbb (3,2) | `mix(L.green,L.text,.62)` #476e51 / `mix(L.red,L.base,.38)` #dd6580 (1,7) | hoja joven roja: `mix(M.red,M.base,.3)` #b36a83; L #b71c43 |
| Maranta | `mix(M.green,M.base,.6)` #546d5c / `mix(M.red,M.maroon,.4)` #f093aa (2,7) | #47734d / `mix(mix(L.red,L.maroon,.4),L.base,.3)` #e06278 (1,6) | llama `mix(M.yellow,M.green,.4)` #d8e2a9, L `mix(L.yellow,L.base,.45)` #e6bb7e; mancha `mix(M.green,M.base,.75)` #404f4b, L #49635a; borde `mix(M.green,M.base,.42)` #6d9071, L #63b053 |
| Alocasia Polly, Frydek | `mix(M.teal,M.base,.72)` #3f555d / `mix(M.text,M.teal,.2)` #c2d8ee (5,4) | `mix(L.teal,L.text,.65)` #39667a / `mix(L.base,L.teal,.12)` #d5e6ea (4,9) | halo `mix(M.green,M.yellow,.35)` #c3e3a6, L #709b27; envés `p.purple` |
| Anthurium clarinervium | `mix(M.green,M.base,.72)` #44554e / `mix(M.text,M.yellow,.25)` #d8d9e3 (5,6) | `mix(L.green,L.text,.62)` #476e51 / `mix(L.base,L.yellow,.2)` #ecddca (4,4) | sin `glossy` |
| Gloriosum | `mix(M.green,M.base,.78)` #3c4947 / `mix(M.rosewater,M.text,.4)` #e5dce6 (7,0) | `mix(L.green,L.text,.72)` #496658 / `mix(L.base,L.rosewater,.25)` #ead7d6 (4,6) | margen `mix(M.pink,M.base,.45)` #947894, L #eca7dc |
| Birkin | #4c6155 / `p.cream` #f6e1cc (5,3) | #47734d / `p.cream` #f2edd7 (4,7) | |
| Caladium | `mix(M.pink,M.rosewater,.5)` #f5d1e2 / `mix(M.red,M.maroon,.5)` #ef96aa (1,6) | `mix(L.pink,L.base,.55)` #edbae2 / `mix(L.red,L.maroon,.5)` #dc2a46 (2,9) | margen: el verde de la paleta |
| Begonia rex | #52695a / plata `mix(M.text,M.overlay1,.35)` #b2b9d5 (3,1) | #47734d / `mix(L.base,"#8c8fa1",.3)` #d1d4dc (3,7) | centro `mix(mix(M.maroon,M.mauve,.5),M.base,.45)` #866788, L #92458d; vena `mix(M.base,M.maroon,.15)` #3d3241, L `mix(L.text,"#000",.3)` #35374a |
| Calathea ornata | `mix(M.green,M.base,.62)` #52695a / `mix(M.pink,M.rosewater,.5)` #f5d1e2 (4,3) | `mix(L.green,L.text,.5)` #46784a / `mix(L.base,L.pink,.35)` #edc6e6 (3,4) | raya vieja `mix(M.text,M.green,.15)` #c7d8e8 (4,1) |
| Calathea orbifolia | `mix(M.green,M.base,.35)` #769e79 / `mix(M.text,M.teal,.45)` #b3dbe6 (2,0) | `mix(L.green,L.base,.15)` #5aac49 / `mix(L.base,L.teal,.35)` #a3d0d5 (1,7) | bandas anchas, contraste bajo |
| Peperomia | banda `mix(M.green,M.base,.55)` #5b7762 / plata `mix(M.text,M.green,.35)` #bfdbd7 (3,4) | `mix(L.green,L.text,.35)` #448441 / `mix(L.base,L.green,.3)` #bad9b8 (3,0) | pecíolo `mix(M.red,M.base,.4)` #9e5f77, L #aa2247 |
| Tradescantia | `mix(mix(M.green,M.mauve,.45),M.base,.55)` #636a73 / `mix(M.text,M.lavender,.3)` #c6cff7 (3,6) | `mix(mix(L.green,L.mauve,.45),L.text,.4)` #586479 / `mix(L.base,L.lavender,.25)` #d0d6f7 (4,2) | envés `p.purple` |
| Coleus | `mix(M.green,M.yellow,.45)` #cbe3a7 / `mix(mix(M.maroon,M.mauve,.35),M.base,.35)` #9c7491 (2,8) | `mix(L.green,L.yellow,.4)` #809925 / `mix(mix(L.maroon,L.mauve,.45),L.text,.35)` #954588 (1,9) | |
| Aglaonema | centro `mix(mix(M.overlay1,M.green,.4),M.base,.1)` #849c93 / borde #52695a (2,0) | `mix("#8c8fa1",L.green,.3)` #75947e / #47734d (1,6) | nervio `p.cream` |
| Syngonium | crema `mix(M.rosewater,M.green,.25)` #e1e1cd / `mix(M.green,M.base,.45)` #698a6d (2,9) | `mix(L.base,L.green,.2)` #cce1cd / `mix(L.green,L.text,.35)` #448441 (3,3) | |

## El color dentro de una planta

- **Brotes rojos o claros.** Las hojas jóvenes tienen menos clorofila y salen blancas o rojas
  (antocianinas): el 20–40 % de las leñosas en Costa Rica, el 36 % en Barro Colorado, el 49 % en
  Kibale (https://en.wikipedia.org/wiki/Leaf_flushing); hasta el 62 % en el sudeste asiático
  (Dominy et al. 2002, https://experts.arizona.edu/en/publications/why-are-young-leaves-red/).
  Rojas o bronce: Fittonia roja (#b81f2c), anthurium de terciopelo, alguna Birkin. **Claras y
  amarillentas**: Fittonia blanca (#c8cf9b), Syngonium (#b9c171), Coleus. Las venas también:
  rosadas en la gloriosum joven, bandas rosadas en la ornata joven.
- **Viejas.** El nitrógeno es móvil: falta primero en las hojas bajas y viejas, que pasan a
  verde pálido y amarillo de forma pareja (Iowa State,
  https://yardandgarden.extension.iastate.edu/identifying-plant-nutrient-deficiencies/older-leaves/effects-mostly-generalized/nitrogen).
  Al envejecer, la clorofila se degrada, aparecen los carotenoides (amarillo) y algunas
  especies fabrican antocianinas (rojo); las venas son lo último en perder el verde
  (https://en.wikipedia.org/wiki/Autumn_leaf_color, pie de foto).
- **Haz y envés.** En las patentes el envés es más claro y amarillo (Fittonia #14291a arriba,
  #343b16–#474f21 abajo) y **las venas pierden el color en el envés** (Fittonia roja, Coleus).
  Envés morado (Maranta, Polly, Frydek, ornata, Tradescantia, Begonia): una capa de antocianina
  bajo el tejido fotosintético, de plantas de sombra profunda (Lee, Lowry y Stone 1979,
  https://digitalcommons.fiu.edu/cas_bio/20).
- **Sol y sombra.** Las hojas de sol son más gruesas, con más clorofila y carotenoides por área
  y una razón clorofila a/b más alta; las de sombra, más delgadas (Lichtenthaler et al. 2007,
  https://asep.lib.cas.cz/arl-cav/en/detail-cav_un_epca-0341969-Differences-in-pigment-composition-photosynthetic-rates-and-chlorophyll-fluorescence-images-of-sun).
  El Caladium es blanco entre venas al sol y rosa translúcido a la sombra; la Frydek, a la
  sombra, casi negra; en la Begonia 'Painter's Palette', el rojo crece con el frío.
- **Variegados.** Cuatro mecanismos (Hara 1957, en Sheue et al. 2012): falta de clorofila
  (crema del pothos, Birkin, Syngonium), aire bajo la epidermis (el plata de Begonia), forma de
  las células de la epidermis y pigmento que tapa el verde (rojos). El plata de aire respeta
  las venas; la quimera de la Birkin cambia de hoja a hoja y puede revertir.

## Qué tomar para plantas

Por prioridad; entre paréntesis, el archivo. Los números «a ojo» salen de las fotos.

1. **Color de vena por genoma** (`leaves/spec.ts`, `draw.ts`): `veins.tone` admite `"silver" |
   "cream" | "pink" | "red"` además de los de hoy, resueltos con las recetas. En el lote de
   hojas chicas, al menos el nervio central en ese color. Lo que más se nota y lo más barato.
2. **Órdenes** (`build.ts`, `draw.ts`): venas separadas por orden, w2 = 0,5·w1, w3 = 0,5·w2,
   mínimo 0,5 px, afinando hacia la punta (Murray, n = 2); `veins.colored` dice hasta qué orden
   va el color (Fittonia 3, Polly y Maranta 2).
3. **Reticulado y vena marginal** (`build.ts`, solo hojas detalladas): 3.º percurrente con un
   quiebre, 4.º opcional, arcos broquidódromos y una vena por el borde (Fittonia, Caladium,
   Frydek, clarinervium).
4. **Halo** (`spec.ts`, `build.ts`): `veins.halo?: { width, tone }`, banda intermedia junto a la
   vena: clara con plumas (Frydek, clarinervium), crema ancha (Syngonium), oscura (Maranta).
5. **Brote, vejez y envés** (`spec.ts`, `plant.ts` en `leafColor`): `young?: "red" | "bronze" |
   "pale"` que se mezcla hacia el maduro con la edad; las viejas y bajas, hacia amarillo
   (`mix(mix(M.yellow,M.green,.3),M.base,.2)` #b9bb92, L `mix(L.yellow,L.green,.35)` #a79422);
   `under: "pale" | "purple" | "silver"`, con las venas sin color en el envés.
6. **Lámina oscura** (`render/palette.ts`): las de contraste piden verdes más oscuros que los
   de la paleta (`mix(M.green, M.base, .62–.78)`), más `silver`, `veinRed` y `blaze`. Sin
   `glossy` en las de terciopelo (Frydek, clarinervium, gloriosum).
7. **Dibujos que no son venas** (`build.ts`, en `surface`, junto a `calathea`): `pinstripe`
   (Birkin, 20–40 rayas por lado sobre `veinAngle`, a ojo; alguna hoja entera verde o blanca),
   `pairs` (ornata, pares de 0,5–1 % del largo que no tocan nervio ni margen), `bands`
   (orbifolia, plata ancha entre secundarias; Peperomia, al revés: lámina plata, banda verde
   sobre la vena), `blaze` (Maranta), `zones` (Begonia, Coleus, Aglaonema, Caladium: anillos
   que siguen el contorno) y `stripes` (Tradescantia, dos franjas).

Genomas que salen de esto (forma, nervadura y dibujo; los colores en la tabla de recetas):

| Genoma | Silueta y aspecto | Nervadura | Dibujo, envés, brote |
|---|---|---|---|
| `fittonia` | elíptica u ovada, 0,6, margen ondulado | pinnada 6–7, arcos, reticulado, color hasta 3.º | envés más claro con venas verdes; brote pálido (blanca) o rojo (roja) |
| `maranta` | oblonga, 0,58, ápice truncado con punta | 8–9 laterales en arco hacia el ápice, rojas | `blaze`; envés burdeo |
| `alocasiaFrydek` | sagitada, 0,5 | 4–6 primarias blancas, vena marginal | halo con plumas; terciopelo; envés burdeo |
| `anthuriumClarinervium` | cordada de lóbulos solapados, 0,68 | 2–3 basales + 3–4 laterales, vena colectora, ancho 0,025 | halo claro; terciopelo |
| `philodendronGloriosum` | cordada, ~0,7 (a ojo) | pocas primarias gruesas | margen rosado; vena rosada de joven |
| `birkin` | ovado-elíptica, 0,5 | pinnada | `pinstripe`; brillante; brote pálido |
| `caladium` | sagitada peltada, 0,64 | 8 por lado desde el nervio, rojas, vena marginal | lámina rosa, borde verde |
| `begoniaRex` | ovada oblicua (`asymmetry` alta), 0,67, aserrada | palmeada (5–7 a ojo), oscura | `zones` y manchas plata entre venas; envés rojo |
| `calatheaOrnata` | elíptica ancha, ~0,5 (a ojo) | pinnada densa | `pairs` rosado; envés morado |
| `calatheaOrbifolia` | orbicular, ~0,9 (redonda) | pinnada en relieve | `bands` plata; envés plateado |
| `peperomiaSandia` | ovada peltada, 0,75 | 9–11 desde el punto peltado | `bands` al revés; pecíolo rojo |
| `tradescantia` | ovado-oblonga, 0,35 | paralela | `stripes` plata; envés morado |
| `coleus` | deltoide, 0,75, sinuada | pinnada, color hasta 3.º | chartreuse con venas rojas, o `zones` |
| `syngonium` | sagitada, 0,42 | pinnada con vena marginal | halo crema ancho; brote verde lima pálido |
