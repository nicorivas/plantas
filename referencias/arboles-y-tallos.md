# Árboles y tallos

Material para implementar troncos, ramas, árboles gigantes y tallos curvos en `plantas`: lo que
se vuelve parámetro, con su fuente, y al final «Qué tomar para plantas», por prioridad y con el
archivo al que va. Escrito el 7-oct-2026 contra el `README.md` del taller; lo que ya existe
(colonización, Leonardo con exponente 2,3, tronco que busca la luz, `bend` en radianes) no se
vuelve a proponer. `H` es el alto, `D` el diámetro del tronco a 1,3 m (DAP), `r` un radio. Los
colores son recetas con `mix()` de `src/core/color.ts` sobre los tonos de `render/palette.ts`,
con el hex que da en Mocha y en Latte: mi traducción de lo que describen las fuentes, no medidas.

## 1. Alometría: cuán grueso es un tronco

**Regla de Leonardo.** `D^Δ = Σ d_i^Δ` en cada bifurcación, con **1,8 < Δ < 2,3** en muchas
especies; Eloy la deriva de un esqueleto autosimilar cuyas ramas resisten justo el viento
(https://arxiv.org/pdf/1105.2591). Con Δ = 2 y dos hijas iguales, cada una mide `1/√2 ≈ 0,707`
de la madre (el `wr` de Honda, ABOP p. 57: https://algorithmicbotany.org/papers/abop/abop-ch2.pdf).
Runions 2007 y Palubicki 2009 usan `r^n = r1^n + r2^n` con **n entre 2 y 3**
(https://www.algorithmicbotany.org/papers/colonization.egwnp2007.pdf, https://www.algorithmicbotany.org/papers/selforg.sig2009.small.pdf).
Minamino y Tateno 2014 (*Fagus crenata*, *Abies homolepis*): la madre queda más gruesa que la
suma cuando la lateral pesa y sale abierta, pero en la naturaleza el desvío es chico
(https://pmc.ncbi.nlm.nih.gov/articles/PMC3979699/).

**Modelo de tubos (Shinozaki 1964).** Cada hoja aporta un tubo que baja a la raíz; el área de una
sección es la suma de los tubos que la cruzan. Para el dibujo: **el grosor no baja cuando una
rama se cae**; el tronco recuerda las ramas que tuvo y un fuste limpio sigue grueso (Palubicki
§4.5; Jirasek 2000: https://algorithmicbotany.org/papers/biomechanics00.pdf).

**Alto contra diámetro.** Semejanza elástica de McMahon (1973): el tronco es apenas lo bastante
grueso para no pandearse, así que **`D ∝ H^(3/2)`**. Los árboles grandes son proporcionalmente
más gruesos, las ramas largas más robustas que las cortas, y todas se doblan hasta un ángulo
parecido por su peso (https://www.sccs.swarthmore.edu/users/08/bblonder/phys120/docs/mcmahon.pdf).
Columna que se pandea por su peso (Greenhill 1881): `l ≈ (7,8373·E·I/(ρ·g·A))^(1/3)`; un pino de
20 pulgadas no pasa de unos 90 m (https://en.wikipedia.org/wiki/Self-buckling).

**Esbeltez `H/D`.** Árboles que crecen solos: **menos de 45**. Coníferas de bosque estables, 70 a
80; sobre 80–100 el viento las quiebra (https://www.frontiersin.org/journals/forests-and-global-change/articles/10.3389/ffgc.2023.1188094/pdf).
Un árbol de jardín, que es lo que dibuja la librería, va de 25 a 45.

**Weber y Penn 1995**: `r_tronco = L_tronco · Ratio` y `r_hija = r_madre · (L_hija/L_madre)^RatioPower`
(https://courses.cs.duke.edu/fall02/cps124/resources/p119-weber.pdf, §4.4 y apéndice):

| Árbol | Ratio | → `H/D` | RatioPower | Flare | BaseSize (fuste sin ramas) |
|---|---|---|---|---|---|
| Álamo temblón (*Populus tremuloides*) | 0,015 | 33 | 1,2 | 0,6 | 0,40 |
| Tupelo (*Nyssa sylvatica*) | 0,015 | 33 | 1,3 | 1,0 | 0,20 |
| Sauce llorón | 0,03 | 17 | 2,0 | 0,75 | 0,05 |
| Roble negro de California | 0,018 | 28 | 1,3 | 1,2 | 0,05 |

**Lo que hace hoy `plantas`.** `tree.ts` saca el radio de las puntas (`tipRadius: 0.5`,
`leonardo: 2.3`): `r_base = 0,5 · N^(1/2,3)`, que depende del número de puntas y no del alto. Con
1.000 puntas da ~20 px de diámetro en un árbol de 320 px (`H/D ≈ 16`, un sauce), y un gigante con
el paso escalado tendría el mismo tronco. Leonardo es homogéneo: multiplicar `tipRadius`
multiplica todos los radios, así que basta un factor común para fijar `D` por especie.

## 2. Base, raíces, collares y nudos

**Ensanche (flare).** Weber y Penn: en la posición `Z` de 0 a 1 por el tronco, `y = max(0, 1 − 8Z)`
y `flare(Z) = Flare · (100^y − 1)/100 + 1`: el octavo de abajo se abre hasta `1 + Flare` veces en
el suelo, con la mitad del ensanche a 2 % del alto y un quinto a 4 %. Es el *root flare*, el pie
de copa donde empiezan las raíces (https://extension.illinois.edu/blogs/garden-scoop/2021-08-27-tree-root-collar-disorders);
un tronco que entra recto al suelo «como poste de teléfono» es un árbol mal plantado
(https://extension.umd.edu/resource/trees-planted-too-deeply): lo que no hay que dibujar.

**Lóbulos.** `lobe(ángulo) = 1 + LobeDepth · sin(Lobes · ángulo)`, con 3, 5, 7 o 9 lóbulos
(impares, para no verse simétrico) y profundidad 0,03 a 0,1. En perfil: los dos bordes del tronco
ondulan desfasados, con un período de 2–4 `D` (mi traducción), más fuerte abajo.

**Contrafuertes.** Raíces en tabla de los árboles de suelo poco profundo, hasta 9 m por el tronco;
en la ceiba, **12 a 15 m** de un árbol de 60 m, abiertas hasta 20 m. **Son más grandes del lado
contrario a la carga de una copa asimétrica.** También en *Ficus macrophylla* y en la secuoya
costera, «muy agrandada y con contrafuertes en la base, a menudo con abultamientos»
(https://en.wikipedia.org/wiki/Buttress_root, https://en.wikipedia.org/wiki/Ceiba_pentandra,
https://www.conifers.org/cu/Sequoia.php). De perfil: 2 o 3 aletas por lado, de 0,15–0,25·`H` en
la ceiba o 1–3 `D` en un árbol común, con borde cóncavo; la del lado opuesto a la inclinación,
más alta.

**Collar de rama.** La unión de una rama al tronco es un abultamiento arrugado (*branch collar*):
la madera de la rama baja y rodea su base, y la del tronco la envuelve; en la horqueta de arriba,
una cresta de corteza (*branch bark ridge*) baja por el costado (Shigo: https://shigo.davey.com/shigo_publications/2149/publication_file/how-tree-branches-are-attached-to-trunks.pdf,
https://hort.ifas.ufl.edu/woody/documents/articles/EFG0503.pdf). En 2D: la rama se ensancha 1,2–1,4
veces en sus primeros 1–2 radios, se funde con un filete curvo, y una raya oscura corta marca la
horqueta.

**Nudos y cicatrices.** Palubicki (§4.4) desprende una rama cuando la luz que junta dividida por
su tamaño cae bajo un umbral, y así se forma el fuste limpio; queda un muñón o un ojo. En la
araucaria, «anillos de cicatrices de ramas viejas» (https://www.conifers.org/ar/Araucaria_araucana.php).

## 3. Corteza por especie

La regla, para que no sea ruido: el árbol engorda y la corteza vieja se estira y se raja.
Lefebvre y Neyret 2002 la modelan como **anillos** donde aparecen grietas que se propagan a los
vecinos y se **ensanchan con el tiempo**: anchas y largas abajo, finas o ausentes en las ramas
(https://diglib.eg.org/handle/10.2312/EGWR.EGWR02.105-116). En la librería: la edad (`birth`) y el radio.

| Especie | Patrón (perfil 2D) | Escala y dirección | Base → copa | Color Mocha / Latte (receta) |
|---|---|---|---|---|
| Abedul (*Betula pendula*) | Blanco que se pela «como papel de seda»; con la edad, fisuras oscuras en rombo; **negro y áspero en la base**. Ramitas lisas con verrugas oscuras | Lenticelas: rayas horizontales cortas (0,3–0,8 `D`); rombos de 0,5 `D` | Base negra 0–15 % del alto, blanco arriba | claro `#cebdbd` / `#d6d9e0` (`rosewater→base 0.18`; Latte `base→overlay0 0.3`); marcas `#2a2a3b` / `#545770` |
| Roble (*Quercus robur*) | Gris pardo, **surcos verticales profundos** entre crestas; liso y plateado de joven | Crestas de 0,1–0,2 `D` de ancho, largas (1–3 `D`), que se unen y se separan | Surcos solo en lo grueso (r > 4 px) | base `#7d7886` / `#826d73` (la de hoy); surco `#52505e` / `#5a5161`; cresta `#9392a5` / `#a49ba3` |
| Pino silvestre (*Pinus sylvestris*) | Escamas que con la edad forman placas y fisuras | Placas de 0,3–0,6 `D`, más altas que anchas | **Pardo abajo, rojizo anaranjado hacia la copa** | base `#857579` / `#7d676c`; copa `#b8866c` / `#ae6a4e` |
| Pino piñonero (*Pinus pinea*) | Placas anchas verticales pardo rojizas a anaranjadas, **negro entre placas** | Placas grandes, 0,4–0,8 `D` | Uniforme; copa en sombrilla | placa `#9f736b` / `#b16454`; fisura `#262637` / `#5c5f77` |
| Plátano oriental y de sombra (*Platanus orientalis*, *P. × hispanica*) | Se descascara en parches: gris verdoso, crema, oliva; lo recién expuesto es más vivo y se agrisa | Parches redondeados de 0,3–1 `D`, sin dirección | A trechos «pardo y sin descascarar» (Wikipedia) | oliva `#769083` / `#86ac87`; crema `#eadec7` / `#e8c494`; gris `#8b90a9` / `#9ca0b0` |
| Eucalipto (*E. globulus*, *E. regnans*) | Liso que se pela en tiras de papel y deja manchas canela; algunos se ponen rosados antes de pelarse; **una «media» de corteza fibrosa abajo** | Tiras verticales largas (2–6 `D`) que cuelgan | *E. regnans*: corteza áspera los primeros 5–20 m, lisa crema o gris arriba | liso `#aab1cc` / `#b9bcc8`; canela `#b8866c` / `#bc6942`; rosado `#bda1a5` / `#c1767b` |
| Olivo (*Olea europaea*) | Gris claro y liso de joven; viejo: fisurado, retorcido, con huecos y nudos | Surcos que giran en hélice con el tronco | Base más torcida y hueca | `#808a9f` / `#687186` (`overlay1→teal 0.06`) |
| Haya (*Fagus sylvatica*) | **Lisa, delgada y gris**, con rayitas horizontales leves | Rayas de 0,2–0,4 `D`, raras | Uniforme | `#8389a4` / `#999eb5` (`overlay1→lavender 0.08`) |
| Ficus (*F. benjamina*; *F. macrophylla*) | Benjamina: lisa, gris pálida, lenticelas en líneas horizontales. Macrophylla: gris pardo áspera, contrafuertes, raíces aéreas | Puntos en filas | Contrafuertes en la base | `#969db6` / `#a8acba` |
| Araucaria (*A. araucana*) | Muy gruesa (10–15 cm), **placas hexagonales** gris oscuro, anillos de cicatrices de ramas | Placas casi isodiamétricas de 0,2–0,4 `D` | Fuste desnudo, copa en sombrilla | `#585c70` / `#62657d` |
| Secuoyas (*Sequoiadendron*, *Sequoia*) | Pardo rojiza, **fibrosa**, en crestas y surcos verticales anchos; hasta 60 cm de grueso | Fibras largas verticales | Base muy ensanchada, con nudos | `#936a6a` / `#ae615c` |
| Alerce (*Fitzroya cupressoides*) | Rojiza, surcada, **se suelta en tiras** | Tiras verticales | — | `#907384` / `#965a6d` |
| Quillay (*Quillaja saponaria*) | Gris oscuro, gruesa, **rasgada a lo largo** | Surcos verticales | Tronco grueso, a veces ramificado bajo | `#5c6074` / `#6c6f85` |
| Peumo (*Cryptocarya alba*) | Delgada, verde claro a parda, se agrieta con la edad | Grietas cortas | Tronco recto o algo tortuoso | `#81898b` / `#949b8d` |

Fuentes. Abedul, pino silvestre, haya: https://www.woodlandtrust.org.uk/trees-woods-and-wildlife/british-trees/a-z-of-british-trees/silver-birch/ (y `…/scots-pine/`, `…/common-beech/`).
Roble: https://dendro.cnre.vt.edu/DENDROLOGY/carddetail.cfm?ID=551, https://naturblick.museumfuernaturkunde.berlin/species/portrait/693?lang=en.
Piñonero: https://mushroomexpert.com/trees/pinus_pinea.html. Plátano: https://en.wikipedia.org/wiki/Platanus_×_hispanica, https://treetree.co.uk/bark-examples.html.
Eucalipto: https://www.anbg.gov.au/gardens/about/media/09-01-23-eucalypt-bark.html, https://en.wikipedia.org/wiki/Eucalyptus_regnans, https://hunterlandcare.org.au/eucalypt-bark-types/.
Olivo: https://dendro.cnre.vt.edu/dendrology/syllabus/factsheet.cfm?ID=722, https://biologyinsights.com/what-does-an-olive-tree-look-like/.
Ficus: https://www.botanybrisbane.com/plants/moraceae/ficus/ficus-benjamina/, https://en.wikipedia.org/wiki/Ficus_macrophylla.
Araucaria: https://www.conifers.org/ar/Araucaria_araucana.php, https://plantdatabase.kpu.ca/Plant/arar. Secuoyas y alerce: https://www.conifers.org/cu/Sequoiadendron.php, `…/Sequoia.php`, `…/Fitzroya.php`.
Quillay y peumo: https://www.reforestemos.org/content/uploads/quillay.pdf, https://www.reforestemos.org/content/uploads/peumo.pdf.
Las escalas en `D` y las proporciones sin cita son mi lectura de descripciones y fotos, no medidas.

**Color a lo largo.** El pino silvestre lo dice textual: pardo en la base, rojizo hacia la copa;
el abedul, negro abajo y blanco arriba. Regla general para la librería: base 10–20 % más oscura
que la mitad del tronco, ramitas finales hacia el color del tallo (`p.stem`) y los brotes del año
verdes: `mix(green, base, 0.45)` = `#698a6d` en Mocha, `mix(green, subtext0, 0.35)` = `#4f8f4a`
en Latte.

## 4. Arquitectura del ramaje

**Excurrente y decurrente.** Si el líder sigue creciendo más que las ramas (*control apical*
fuerte), el árbol es **excurrente**: un eje hasta la punta y copa en cono (pinos, casi todas las
coníferas). Si no, es **decurrente**: el eje se pierde en ramas parecidas y la copa queda redonda
o extendida (roble, nogal, arce, álamo, sauce). Wilson 2000, Am. J. Bot. 87: 601–607;
https://naturalresources.extension.iastate.edu/forestry/tree_biology/101.html, https://en.wikipedia.org/wiki/Decurrent.
Muchas frondosas son excurrentes de jóvenes: Palubicki 2009 lo obtiene quitando el control tarde.

**Colonización que no parezca nube** (lo que usa `plantas`):
- Palubicki 2009 (Borchert–Honda extendido): el recurso de una bifurcación va `λ` al eje y
  `1 − λ` a la lateral; con `α = 2`, **λ de 0,46 a 0,54 pasa de decurrente a excurrente** (fig. 7).
- Runions 2007: `d_i` chico hace ramas «onduladas o nudosas»; envolventes angostas dan un tronco
  claro. Usaron `d_i` de 8 a 17 segmentos y `d_k` de 2 (la librería: 8 y 1,4). **Más atractores
  en la cáscara de la copa** que adentro y **soltarlos por etapas** dan la jerarquía de un árbol maduro.

**Modelos de Hallé–Oldeman** (23; los útiles aquí). Monopódico: el eje sigue de su yema;
simpódico: lo continúa una lateral. Ortótropo crece hacia arriba; plagiótropo, de lado.

| Modelo | Cómo crece | Ejemplos |
|---|---|---|
| Rauh | Tronco monopódico rítmico; ramas ortótropas, iguales al tronco; flor lateral | fresno, roble, pino, arce, alerce |
| Massart | Tronco monopódico rítmico; **verticilos de ramas plagiótropas** (pisos) | *Araucaria heterophylla*, abetos |
| Troll | Todo simpódico; cada eje nace horizontal y su base se endereza después: arcos apilados | olmo, *Celtis*, *Prunus* |
| Leeuwenberg | Sin tronco: módulos ortótropos que terminan en flor y se bifurcan en 2–3 | zumaque, lila, cornejo |
| Koriba | Horquetas iguales; una se endereza y hace de tronco | *Catalpa*, *Hura* |
| Champagnat | Brotes erguidos que se vuelven colgantes por su peso | rosa, saúco, zarzamora |
| Aubréville / Fagerlind | Pisos de ramas horizontales que vuelven a subir en la punta (pagoda) | *Terminalia*, *Magnolia grandiflora* |
| Scarrone | Tronco monopódico con ramas ortótropas que florecen en la punta | castaño de Indias |

Fuente: Prusinkiewicz y Remphrey 2000, https://www.algorithmicbotany.org/papers/catm.tree2000.pdf.
**Reiteración:** el árbol viejo repite el modelo desde yemas dormidas; una secuoya costera puede
tener más de cien troncos así (conifers.org).

**Ángulos por orden y por altura.** Weber y Penn, apéndice (grados desde el eje madre):

| | Álamo | Tupelo | Sauce | Roble |
|---|---|---|---|---|
| Ramas madre: ángulo ± variación | 60, −50 | 60, −40 | 20, +10 | 30, −30 |
| → en la base / cerca de la punta (con V negativo) | 110° / 30° | 100° / 36° | 20 ± 10° | 60° / 12° |
| Ramas de 2.º orden | 45 ± 10 | 30 ± 10 | 30 ± 10 | 45 ± 10 |
| Giro entre ramas sucesivas | 140° | 140° | −120° (alternas, casi en un plano) | 80° |
| Ramas madre por tronco / hijas por rama | 50 / 30 | 50 / 25 | 25 / 10 | 40 / 120 |
| Largo relativo de 1.º / 2.º orden | 0,3 / 0,6 | 0,3 / 0,6 | 0,5 / 1,5 | 0,8 / 0,2 |
| Curva del tronco (`0CurveV`) | 20° | 40° | 120° | 90° |
| Curva de ramas madre (`Curve`, `CurveBack`, `CurveV`) | −40, 0, 50 | 0, 0, 90 | 40, 80, 90 | **40, −70, 150** (en S) |
| Atracción hacia arriba (`AttractionUp`) | 0,5 | 0,5 | **−3** | 0,8 |

La segunda fila sale de su fórmula, `ángulo = DownAngle + V·(1 − 2·ShapeRatio(cónica, r))`: con
`V` negativo las bajas salen hacia abajo y las altas hacia arriba (De Reffye lo atribuye al peso
de las viejas). El largo de cada rama madre sigue la copa con `ShapeRatio(r)`, `r` la distancia a
la punta en fracción del largo con ramas: cónica `0,2 + 0,8r`, esférica `0,2 + 0,8·sin(πr)`,
hemisférica `0,2 + 0,8·sin(πr/2)`, cilíndrica `1`, llama `r/0,7` (y `(1 − r)/0,3` sobre 0,7).

Honda, en ABOP (p. 56): tronco que se acorta `r1 = 0,9` por entrenudo, laterales `r2 = 0,6`,
ángulos de 45° y divergencia de 137,5°. Aono y Kunii (horquetas simpódicas, ABOP tabla 2.2):
`r1 = 0,9`, `r2 = 0,7–0,8` y **horquetas asimétricas**: una hija casi derecha (5–35°) y otra
abierta (35–65°). Weber y Penn: «cualquier giro cerca de 140° funciona en casi todos los casos».

**Zigzag simpodial.** En el tilo, el olmo y la morera la yema de la punta muere cada año y la
reemplaza la lateral de más arriba, que sale en otra dirección: la ramita queda en zigzag. El
fresno es monopódico y recto; en la haya y el plátano el zigzag se nota menos
(https://www.treeguideuk.co.uk/?p=11246, https://britannica.com/science/sympodial-branching).

## 5. Árboles gigantes

| Especie | Alto máx. | DAP | `H/D` | Forma | Fuente |
|---|---|---|---|---|---|
| Secuoya gigante (*Sequoiadendron*) | 94,9 m; General Sherman 83,6 m | Sherman 8,25 m; base hasta 11 m | ≈ 10 | Joven, cono uniforme; vieja, copa irregular de ramas epicórmicas. Ramas horizontales o que bajan **con la punta vuelta hacia arriba** | https://www.conifers.org/cu/Sequoiadendron.php |
| Secuoya costera (*Sequoia*) | 115,85 m (Hyperion) | tronco único hasta 4,84 m | ≈ 24 | Cono angosto; vieja, abierta e irregular, con troncos reiterados. Ramas que bajan o suben apenas | https://www.conifers.org/cu/Sequoia.php |
| Fresno de montaña (*Eucalyptus regnans*) | 100,5 m (Centurion) | típico 2,5 m | 30–40 | Fuste recto y limpio, **copa abierta y chica para el tamaño**; corteza áspera 5–20 m abajo | https://en.wikipedia.org/wiki/Eucalyptus_regnans |
| Alerce (*Fitzroya*) | 45 m (57 m en Argentina) | 2,2 m (hasta 4,26 m) | ≈ 26 | Ramitas colgantes; 3.622 años verificados | https://www.conifers.org/cu/Fitzroya.php |
| Araucaria (*A. araucana*) | 50 m | hasta 2,2–2,5 m | ≈ 23 | **Verticilos de 5 ramas horizontales**; las bajas se caen y queda una sombrilla sobre un fuste desnudo | https://www.conifers.org/ar/Araucaria_araucana.php, https://plantdatabase.kpu.ca/Plant/arar |
| Ceiba (*Ceiba pentandra*) | 60,4 m | 3 m sobre los contrafuertes | ≈ 20 | Emergente: **4 a 6 ramas madre** de hasta 1,8 m de grueso, copa de hasta 60 m de ancho; espinas en el tronco joven | https://en.wikipedia.org/wiki/Ceiba_pentandra |

«Ceibo» en Chile y Argentina es *Erythrina crista-galli*, un árbol chico y retorcido de flor
roja, no un gigante; tomé la ceiba, que es el gigante con contrafuertes. *E. regnans* joven
crece 1–2 m por año. Para una página de 2.000–3.000 px: un gigante de 100 m queda a ~25 px por
metro; con `H/D = 24` el tronco mide unos 100–125 px y, con el ensanche, 200 px en el suelo.
Mi lectura: que el tronco ocupe un octavo del ancho de la ventana es lo que lo hace leerse como
gigante.

## 6. La curvatura de los tallos

**Enderezarse: gravitropismo con propiocepción.** Bastien y otros (PNAS 2013) midieron cómo
se endereza un tallo acostado en 11 angiospermas. El modelo mínimo que calza es
`∂C/∂t = −β·A − γ·C`, con `A` la inclinación desde la vertical y `C = ∂A/∂s` la curvatura: el
tallo siente su inclinación (`β`) y también su propia curvatura (`γ`). El estado final, con la
base fija en `A0`, es **`A(s) = A0 · e^(−s/Lc)`, con `Lc = γ/β`**: toda la curva se junta en
un tramo de largo `Lc` junto a la base y después el tallo sigue derecho y vertical. El número
`B = L/Lc` lo decide todo: B chico, un arco amplio que no alcanza a enderezarse; B grande, un
codo abajo y un tallo recto. **Sin propiocepción (`γ = 0`) el tallo oscila y se pasa**, como el
serpenteo que Weber y Penn ven con `AttractionUp` cerca de 10. Fuentes: https://arxiv.org/pdf/1210.3480
(solución analítica, ec. 1) y https://hal.inrae.fr/view/index/identifiant/hal-00964714.

**Doblarse: el peso.** Una rama horizontal sostiene un momento `M(s) = peso de lo que cuelga ×
brazo horizontal`; la curvatura es `M/EI`, con `EI ∝ r⁴`. Con grosor parejo se dobla más en la
base y nada en la punta (si la punta es fina, el máximo se corre al medio); una vara vertical no. Una hoja o una rama se cuelga cuando su largo
se acerca al largo elastogravitatorio `(EI/ρgA)^(1/3)`; en palmeras y bananos las hojas largas
están diseñadas justo para sostenerse (https://arxiv.org/abs/1602.03353).

**Las dos cosas juntas dan la S.** Jirasek, Prusinkiewicz y Moulia 2000: las ramas bajan por
su peso y las puntas se arquean hacia arriba por el tropismo; así salen las ramas en S de un
árbol y las de una planta colgante. En la *Spiraea* las ramitas se arquean hacia abajo y los
brotes con flor se paran derechos. Al engrosar, la rama **memoriza la forma cargada** (la capa
nueva se moldea sobre la rama doblada), así que una rama vieja no vuelve a subir: por eso las
bajas y viejas cuelgan más (https://algorithmicbotany.org/papers/biomechanics00.pdf, ec. 24).
ABOP lo aproxima girando cada segmento hacia un vector de tropismo `T` en `α = e·|H × T|`, con
`e` entre 0,14 y 0,40 en sus árboles (tabla 2.3).

**Por órgano** (para t3-tallos):
- Pecíolo de roseta: sale abierto desde la mata y se endereza con `Lc` corto (B ≈ 3–5, estimación
  mía): codo abajo, recto arriba. La calathea es erguida: `A0` chico y B grande. Un pecíolo largo con hoja
  pesada (alocasia, banano) suma la caída por peso cerca de la hoja: S suave.
- Vara floral: la orquídea *Phalaenopsis* echa la vara desde la axila de una hoja baja, en
  racimo «erguido a colgante» que se ramifica cerca del final (https://en.wikipedia.org/wiki/Phalaenopsis):
  sube casi recta y el tramo con flores se arquea por el peso. La amapola cuelga el botón de un
  pedúnculo en gancho y se endereza al abrir (Nature 46: 461, 1892: https://www.nature.com/articles/046461a0).
- Fronda de helecho: se desenrolla en báculo **de la base a la punta**, con las pinnas también
  enrolladas (https://en.wikipedia.org/wiki/Vernation). La fronda madura sube y se arquea por
  su peso, más en el helecho de Boston, que cuelga.
- Hoja de pasto: elástica pesada; la base sube recta y la punta se cae cuando la hoja pasa del
  largo elastogravitatorio. Las más largas se doblan más.
- Variedad dentro de una planta: `Lc`, `A0` y el peso con su azar por brote (±30 %, estimación
  mía), no una curva para todos.

## Qué tomar para plantas

Por prioridad. Entre paréntesis, la pista y el archivo.

1. **Grosor por alometría** (t1, `species/tree.ts`, `skeleton.ts`). Cada preset fija su
   esbeltez `H/D` (roble 28 y sauce 17 de Weber y Penn; piñonero ≈ 33, por 30 m y 0,9 m; araucaria
   23, secuoyas 10 y 24; abedul 35–40 y olivo 15–20, estimación mía) y se escalan todos los radios de Leonardo por el factor que da ese `D`
   en la base. Δ entre 2,0 y 2,3. Las ramas desprendidas siguen contando en el área (modelo de
   tubos con memoria). Prueba: el diámetro de la base dentro de ±10 % de `H/esbeltez`, con
   cualquier paso.
2. **Corteza como sprite por planta** (t1, `render/canvas.ts` o un archivo nuevo de corteza).
   Cuatro familias con la tabla de la sección 3: fisuras verticales que se ensanchan con el
   radio y la edad (roble, pino, quillay, secuoya), placas o parches (plátano, piñonero,
   araucaria, eucalipto), lenticelas en rayas horizontales (abedul, ficus) y lisa con rayitas
   (haya). Solo en segmentos de radio mayor a ~3 px; color de la base más oscuro hacia ramitas del
   color del tallo y brotes verdes. Determinista con la semilla.
3. **Base y uniones** (t1, `tree.ts` y el dibujo). Ensanche de Weber y Penn (`Flare` 0,6–1,2 en
   el octavo de abajo), bordes que ondulan (lóbulos), contrafuertes del lado contrario a la
   inclinación en las especies que los tienen (ficus, ceiba, secuoya) y collar en cada unión
   gruesa.
4. **Ramaje** (t1, `species/colonize.ts`). Atractores más densos en la cáscara de la copa que
   adentro y soltados por etapas (Runions). Un control apical por preset que favorezca al líder
   (excurrente) o lo reparta (decurrente), al modo de `λ` de Palubicki. Ángulo de las ramas madre
   que cambia con la altura (bajas a ~100°, altas a ~30° del tronco, tabla de Weber y Penn).
   Fuste limpio con altura de la primera rama por especie (`BaseSize` 0,05–0,4; 0,6–0,7 en el
   piñonero y la araucaria, estimación mía) en vez de sembrar luz desde el suelo.
5. **Peso y tropismo después de colonizar** (t1, `tree.ts`). Doblar cada rama por el peso de lo
   que cuelga (`∝ peso × brazo horizontal / r⁴`) y después girar las puntas hacia arriba
   (`AttractionUp` 0,5–0,8; sauce −3). Las ramas bajas y viejas quedan más caídas. Así salen las S
   del roble (`Curve 40, CurveBack −70`). Ojo con lo que Nico ya corrigió: el tronco sigue yendo a
   la luz y nada bordea una pared en ángulo recto.
6. **Zigzag simpodial** en ramitas finas de tilo, olmo y especies parecidas: desvíos alternos de
   10–20° cada pocos segmentos (estimación mía, a partir de los 5–35° de Aono y Kunii).
7. **Presets nuevos** (t1): roble (decurrente, ramas en S), abedul (corteza blanca, ramitas
   colgantes), olivo (bajo, grueso, tronco torcido con `0CurveV` alto), pino piñonero (fuste alto
   y copa plana en sombrilla), ciprés columnar (ramas que suben pegadas al tronco; 12–18 m de alto
   por 0,9 m de ancho, https://landscapeplants.oregonstate.edu/plants/cupressus-sempervirens-stricta),
   araucaria (verticilos de 5 ramas horizontales, fuste desnudo), quillay (hasta 15 m, copa ancha y
   densa, **ramas terminales colgantes**) y peumo (hasta 20 m, copa densa, tronco recto).
8. **El gigante** (t1, `demo/gigante.html`). Secuoya costera o *E. regnans*: tronco de 100–125 px
   con 200 px en el suelo, fuste limpio en la mitad de abajo (estimación mía), copa chica y alta, ramas que bajan
   con la punta hacia arriba y, en la secuoya, algún tronco reiterado. Paso de crecimiento
   proporcional a `H/320` para que los nodos no se multipliquen.
9. **Curvas de tallos** (t3, `rosette.ts`, `meadow.ts`, `conifer.ts`, `vine.ts`). Una función de
   inclinación por arco, `A(s) = A0·e^(−s/Lc)` más la caída por peso, con `A0`, `Lc` y el peso al
   azar por brote. Las erguidas (calathea, Sansevieria) siguen erguidas: `A0` chico y `Lc` corto.
