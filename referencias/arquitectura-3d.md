# Arquitectura 3D: la planta en el espacio

Material para esqueletos 3D: dónde sale cada rama y cada hoja alrededor de su eje, hacia dónde
mira cada hoja, qué volumen ocupa una copa y cómo cae una hoja en 3D. Escrito el 8-oct-2026
contra `informes/2026-10-08-3d/encargo.md`; no repite `arboles-y-tallos.md` §4 (ángulos por
orden, el giro de ~140° de Weber y Penn, Hallé y Oldeman), `cactus-y-suculentas.md` §1 y §4
(filotaxis en el cilindro, la roseta proyectada) ni las palmeras de `especies-y-maceteros.md`.
Convención: y hacia arriba (y = −y de página), z hacia quien mira, pared en z = 0, `V` arriba y
`Z` hacia quien mira; `H` es la tangente del eje madre, `β` el ángulo de inserción desde `H`,
`φ` el azimut alrededor de `H` y `δ` la divergencia entre dos órganos seguidos. Lo que no tiene
fuente dice «derivación» u «observación».

## 1. Filotaxis: dónde sale cada órgano alrededor de su eje

**La serie.** Las hojas alternas giran 1/2, 1/3, 2/5, 3/8 o 5/13 de vuelta entre una y la
siguiente, con límite en el ángulo áureo de 137,5°; en el ápice el ángulo nace áureo y en el
tallo crecido se lee como una de esas fracciones. Opuestas: dos por nudo; decusadas: pares
sucesivos a 90° (Crassulaceae, *Lithops*); verticiladas: tres o más por nudo.
https://en.wikipedia.org/wiki/Phyllotaxis · https://algorithmicbotany.org/papers/abop/abop-ch4.pdf

| Tipo | `δ` | Ejemplos de la tabla clásica | En `plantas` |
|---|---|---|---|
| Dística | 180° | olmo, pastos, *Strelitzia* | pasto, calathea, maranta, *Strelitzia*, hiedra juvenil, ramitas de araucaria de Norfolk |
| Espiral 1/3 · 2/5 · 3/8 | 120° · 144° · 135° | haya y avellano · roble y damasco · álamo y peral | roble |
| Espiral 5/13 o áurea | 138,5° → 137,5° | sauce, almendro; rosetas, palmeras | echeveria, aloe adulto, palmeras, areolas |
| Decusada | pares a 90° | Crassulaceae, *Lithops* | jade, *Lithops*; escamas del ciprés y olivo (observación) |
| Verticilo de `k` | `360/k` dentro del nudo; nudos corridos `180/k` (derivación: generaliza la decusada) | abetos, araucaria | conífera, araucaria |

Ojo: el haya figura con 1/3, pero en sus ramas laterales se ve en dos filas (observación). Por qué:

**Ortótropo o plagiótropo** (Barthélémy y Caraglio 2007,
https://pmc.ncbi.nlm.nih.gov/articles/PMC2802949/). Un eje **ortótropo** es vertical, de simetría
radial, con hojas en espiral, opuestas o en verticilo y ramas hacia todos lados. Uno
**plagiótropo** es horizontal u oblicuo, de simetría bilateral, con las hojas **dísticas en un
solo plano** (*Azara microphylla*). Una filotaxis en espiral puede verse dística por **torsión**
de los pecíolos o los entrenudos. Ejemplo: en la secuoya costera la filotaxis es espiral, pero
las hojas grandes de sombra se tuercen en la base hasta quedar en un plano, en peine, de
20–25 × 3 mm (https://en.wikipedia.org/wiki/Sequoia_sempervirens). El plátano lleva hojas
«en espiral y más o menos en dos filas» (https://www.botanybrisbane.com/?p=11627).

**Por especie** (lo verificado). Quillay, alternas
(https://www.reforestemos.org/content/uploads/quillay.pdf); peumo, alternas o subopuestas
(https://pmc.ncbi.nlm.nih.gov/articles/PMC12709134/). Eucalipto: juveniles opuestas y
horizontales; adultas alternas y **colgando casi verticales**, iguales por las dos caras
(https://www.botanybrisbane.com/plants/myrtaceae/eucalyptus/). Hiedra: el brote juvenil trepa
con raíces, con las hojas en dos filas; el adulto no tiene raíces, las lleva en espiral y
florece (https://herbaria.plants.ox.ac.uk/bol/plants400/Profiles/GH/Hedera). Calathea y
maranta: dísticas, con un pulvínulo que mueve la lámina (https://en.wikipedia.org/wiki/Marantaceae).
Pastos: dísticos, con vaina abierta (https://www-archiv.fdm.uni-hamburg.de/b-online/vascular/po.htm).
*Gasteria*: dística de joven; de adulta, dística o roseta (https://bcss.org.uk/cultivation-notes-on-gasteria/).
Palmeras: 137,5° entre frondas, de las dos manos en proporción casi igual (Davis, *Fibonacci
Quarterly* 9(3), https://www.mathstat.dal.ca/FQ/Scanned/9-3/davis1.pdf). Pino: 3,89 ramas por
verticilo en *P. sylvestris* var. *mongolica* (https://bbr.nefu.edu.cn/EN/Y2006/V26/I4/490).

## 2. Ramas en 3D: el giro alrededor de la madre

**Receta (derivación sobre ABOP y Runions).** Cada nodo lleva un marco `(H, N, B)` por
transporte paralelo, el que Runions 2007 usa para orientar secciones y hojas: así el azimut no
salta donde el eje se curva (https://www.algorithmicbotany.org/papers/colonization.egwnp2007.pdf).
La hija `n` sale en `d = cos β·H + sin β·(cos φn·N + sin φn·B)`, con `φn = φ0 + n·δ` y `φ0` al
azar por eje. En un verticilo de `k`, la rama `j` suma `j·360°/k`, y cada nudo se corre `180°/k`
(±10° de azar, observación: ningún verticilo real es perfecto).

**El plano de la horqueta, horizontal (Honda; ABOP cap. 2,
https://algorithmicbotany.org/papers/abop/abop-ch2.pdf).** En Honda, la madre y sus dos hijas
están en un plano «lo más cerca posible de la horizontal», salvo las ramas del tronco, que giran
con la divergencia. El símbolo `$` rota el marco alrededor de `H` hasta dejar horizontal el
vector izquierdo: `L = V × H/|V × H|`, `U = H × L`. Las laterales de un eje plagiótropo salen en
`d = cos β·H ± sin β·L`, alternando el signo: dos filas en un plano horizontal, el abanico plano
de un haya o un abeto frente a las ramitas en todas direcciones de un roble.

**Tropismo.** Después de cada segmento, `H` gira hacia `T` en `α = e·|H × T|`, alrededor de
`H × T` (ABOP, fig. 2.9). En la tabla 2.3: `T = (0, −1, 0)` con `e` = 0,14–0,27 (y ramificación
ternaria con divergencias alternas de 94,74° y 132,63° y ramas a 18,95°); `T = (−0,61, 0,77,
−0,19)` con `e = 0,40` da un árbol inclinado. Runions 2007 suma `g` a la dirección media hacia
los atractores: `ñ = (n̂ + g)/|n̂ + g|`.

**Dónde ramifica un eje horizontal** (Barthélémy y Caraglio 2007): arriba (epitonía, frutales),
abajo (hipotonía, *Opuntia fulgida*) o a los costados (anfitonía, *Abies*: ramas en el plano
horizontal); con más vigor hacia la punta de la madre (acrotonía, *Abies*) o hacia la base.

**Pícea** (Fabrika y otros 2019,
https://bioresources.cnr.ncsu.edu/resources/crown-architecture-and-structural-development-of-young-norway-spruce-trees-picea-abies-karst-a-basis-for-more-realistic-growth-modelling/):
40–70° con la madre, más cerrados al subir de orden y en el cuarto distal de la madre; las
hijas van a la izquierda, a la derecha o hacia arriba en tercios casi iguales.

**Qué ve la cámara (derivación).** En un tronco vertical, una rama a `β` con azimut `φ` (0 = de
costado, 90° = hacia quien mira) se ve de largo `√(sin²β·cos²φ + cos²β)`: a 60°, de 1 a 0,5
(de frente, corta y empinada). Con azimut parejo, el 38 % se ve a menos de 0,7 de su largo.
Eso deshace el peine del 2D, donde todas medían lo mismo; la luz dice cuál va adelante.

## 3. Hojas: hacia la luz, cuánto se inclinan y la torsión del pecíolo

**Weber y Penn §4.9** (https://courses.cs.duke.edu/fall02/cps124/resources/p119-weber.pdf): las
hojas reales miran «hacia arriba y hacia afuera». Con su posición y su normal `n` (z arriba):
girar en z `bend·(atan2(y, x) − atan2(n.y, n.x))` y en el eje x de la hoja
`bend·atan2(√(n.x² + n.y²), n.z)`, `bend` de 0 a 1. Runions 2007 las lleva a «casi horizontales».

**Cuánto se inclina la lámina.** `θL` = ángulo de la lámina con la horizontal (el de la normal
con la vertical). De Wit: con `t = θL/90°`, `f(t) ∝ (1 − t)^(μ−1)·t^(ν−1)`, o sea
`t ~ Beta(ν, μ)`, de media `90°·ν/(μ + ν)`. Clásicas `(μ; ν)`: planófila (2,770; 1,172) 26,8°;
erectófila (1,172; 2,770) 63,2°; plagiófila (3,326; 3,326) 45°; extremófila (0,433; 0,433), en
U; esférica (1,101; 1,930) 57,3°. Medidas: Chianucci y otros 2018, 138 especies leñosas
(https://doi.org/10.1007/s13595-018-0730-x; datos y script, con esas constantes, en
https://data.mendeley.com/datasets/4rmc7r8zvy/2). Lo de abajo lo calculé de `dataset_full.csv`
con el método de momentos del script:

| Especie | Hojas | Media | DE | μ | ν | Para |
|---|---|---|---|---|---|---|
| *Fagus sylvatica* | 101 | 18,1° | 15,1 | 3,76 | 0,95 | haya |
| *Acer platanoides* | 1.254 | 26,8° | 16,7 | 3,56 | 1,51 | arce |
| *Quercus robur* / *rubra* | 115 / 1.199 | 34,8° / 27,4° | 19,3 / 17,3 | 2,55 / 3,31 | 1,61 / 1,45 | roble |
| *Salix alba* | 150 | 31,3° | 19,3 | 2,55 | 1,36 | sauce |
| *Laurus nobilis* | 104 | 34,2° | 18,7 | 2,77 | 1,70 | peumo y quillay (perennes: analogía mía) |
| *Platanus × acerifolia* | 101 | 44,2° | 16,2 | 3,42 | 3,30 | plátano |
| *Olea europaea* 'Frantoio' | 117 | 53,9° | 24,0 | 0,96 | 1,43 | olivo |
| *Betula pendula* | 1.685 | 55,6° | 20,0 | 1,45 | 2,34 | abedul (de ramitas colgantes) |

De las 138: media 36,0°, cuartiles 28,5° / 34,3° / 43,5°; extremos *Carpinus betulus* 12,9° y
*Liquidambar* 69,4°. Los autores: la esférica no vale para la mayoría. **Por altura** (abajo /
medio / arriba): castaño de Indias 30,8° / 34,8° / 41,5°, abedul 48,4° / 58,1° / 63,2°, *Acer
rubrum* 26,1° / 29,7° / 33,9°; en *Q. rubra* no cambia y en *A. platanoides* baja un poco. Las de
sol, arriba, más empinadas; las de sombra, más planas. El eucalipto adulto cuelga vertical (§1).

**Torsión del pecíolo.** Rigidez a la flexión sobre rigidez a la torsión (`EI/GJ`, mediana):
*Hosta* 23,7, *Caladium* 39,2, *Hemigraphis* 11,5, *Pilea* 13,3 (Langer y otros 2021,
https://www.frontiersin.org/journals/plant-science/articles/10.3389/fpls.2021.765605/full).
Girar la hoja cuesta de 11 a 39 veces menos que doblarla: se orienta, y se mueve con el viento,
sobre todo girando alrededor del pecíolo. Con viento fuerte la del tulipero se enrolla en cono y
su arrastre crece casi lineal con la velocidad (Vogel 1989, *J. Exp. Bot.* 40: 941–948,
resumido en https://ar5iv.arxiv.org/html/1310.5615).

**La luz en una página (derivación).** La pared es un plano infinito: desde cualquier punto
delante de ella, la mitad de atrás del cielo está tapada. Queda el cuarto de esfera de arriba y
adelante, de dirección media `(0, 1, 1)/√2`. Como junto a una ventana, la planta se inclina y
gira las hojas hacia el lado abierto, que aquí es el lector.

**Receta de una hoja (derivación).** (1) Azimut de inserción por la filotaxis de su eje (§1),
pecíolo `p` a 40–70° del eje. (2) Cara de arriba natural, la que mira al eje:
`n0 = normalizar(H − (H·p)·p)`. (3) Objetivo: `U' = normalizar(V + κ·Z)`, `κ` ≈ 0,5–1, más algo
hacia afuera de la copa; se muestrea `θL` de la Beta de la especie y la normal se aparta `θL`
de `U'`, en el azimut que ya traía. (4) `n` va de `n0` al objetivo en la fracción `bend`
(0,5–0,9), girando primero alrededor de `p`, con tope de ±90° (derivación; la secuoya las
tuerce hasta dejarlas en un plano).
(5) Punta `t = normalizar(p − (p·n)·n)`, curvada abajo en las grandes; si `n·Z < 0`, el envés.

## 4. Copas: volumen, profundidad y la pared

**Colonización en 3D** (Runions 2007). Envolvente: una superficie de revolución alrededor del
eje vertical. Probaron de 375 a 12.000 atractores, `dk` de 2 a 20 pasos y `di` infinito u 8
pasos. Con menos atractores y más `dk`, la copa sale rala e irregular; con `di` chico, las puntas
serpentean; con atractores solo junto a la envolvente, sale un arbusto lleno de ramitas. Grosor
por tubos, `rⁿ = r1ⁿ + r2ⁿ`, `n` de 2 a 3. En 3D, con el mismo espaciado, los atractores crecen
con el volumen: volumen sobre espaciado al cubo, con tope para el gigante (derivación).

**Forma.** En la copa si `√((x − cx)² + ((z − cz)/kz)²) ≤ R·crownWidth(hf)` (de `architecture.ts`).

**La pared empuja la copa.** En hayedos viejos el centro de la copa se aparta 1,95 m del pie
del tronco (0,37 en relativo), lejos de los vecinos, y la cobertura sube un 10 % frente a copas
circulares (Schröter, Härdtle y von Oheimb 2012,
https://fis.leuphana.de/en/publications/crown-plasticity-and-neighborhood-interactions-of-european-beech-/).
La pared es un vecino. Receta (derivación): `kz` de 0,5 a 0,7, centro en `cz ≈ kz·R` más un
margen, y el pie del tronco más cerca de la pared (`z ≈ 0,3·kz·R`), inclinado hacia afuera.

**Profundidad y sombra (derivación).** Con `L` hacia el sol, la sombra de un punto a profundidad
`z` cae en la pared corrida `−z·(Lx, Ly)/Lz`. Con un sol «algo de frente» (`Lz` chico) y una
copa de 150 px de fondo, se va a cientos de px: la profundidad y `Lz` se eligen juntos.

## 5. Coníferas y araucarias

**Verticilos.** Pino, unas 4 ramas por verticilo (§1); abeto, laterales a los costados en el
plano horizontal y más vigor hacia la punta de la madre; pícea, 40–70° con la madre (§2).
Receta: verticilo de `k` con azimut `j·360°/k + n·180°/k` ± 10°; las de 2.º orden, dísticas en
el plano horizontal (el `$` de Honda) y más cortas hacia la punta: la espina de pescado vista
desde arriba (observación).

**Araucaria de Norfolk** (*A. heterophylla*): ramas horizontales en verticilos de 4 a 7,
simétricas y «en peine» de joven; de vieja, más angosta e irregular, con el peine en las puntas;
hojas juveniles curvas de hasta 1 cm, adultas ovadas e imbricadas
(https://hortflora.rbg.vic.gov.au/taxon/ad8a6ac2-5340-11e7-b82b-005056b0018f). Hasta 70 m, copa
cónica, ramas a veces colgantes (https://www.conifers.org/ar/Araucaria_heterophylla.php). Cada
piso es una estrella plana de ramas con ramitas en peine a los dos lados.

**Araucaria chilena** (*A. araucana*): ramas horizontales en verticilos de cinco
(https://plantdatabase.kpu.ca/Plant/arar), laterales horizontales o algo colgantes; hojas en
espiral de 30–50 × 8–25 mm que duran 10–15 años, también en el tronco
(https://www.conifers.org/ar/Araucaria_araucana.php). Cada rama es un tubo escamoso, no un plano.

## 6. Rosetas, abanicos, palmeras y pasto

**Roseta en espiral.** La de `cactus-y-suculentas.md` §4 (`n·137,5°`, elevación que sube hacia
adentro) deja de proyectarse: es la geometría. En una mata, cada brote con su `φ0` y su mano.

**Abanicos dísticos** (*Strelitzia*, calathea, maranta, *Gasteria* y aloe jóvenes, cada macollo
de pasto): todas las hojas en un plano, de azimut `ψ`. De frente se lee entero; de canto es una
línea. Decisión de dibujo (derivación): `|ψ| ≤ 35°` del plano de la página deja más del 80 % del
ancho, como cuando se gira la maceta para mostrarla.

**Palmeras.** Corona en espiral de 137,5°, de mano al azar (§1); la elevación de cada fronda sale
de su edad (`especies-y-maceteros.md`). Folíolos en dos filas: cada uno es la lateral `L` del
raquis girada `±υ` alrededor de su tangente. `υ > 0` es la V de la areca; `υ = 0`, la hoja
plana de la kentia, con los folíolos colgando 30–60° (derivación sobre esa referencia).

**Pasto.** Cada macollo es un abanico dístico de 2 a 5 hojas (§1) con azimut al azar. Su ángulo
con la vertical va de casi 0° (arroz compacto) a abierto, y en el arroz lo gobierna un gen,
*TAC1* (https://pmc.ncbi.nlm.nih.gov/articles/PMC9105778/). Los de afuera, más abiertos
(observación).

## 7. Enredaderas

**Volubles.** El 92 % de 1.485 tallos, en 17 sitios de los dos hemisferios, se enrosca en
hélice derecha, antihoraria vista desde arriba, sin relación con la latitud (Edwards, Moles y
Franks 2007, https://researchonline.jcu.edu.au/2337). El lúpulo va al revés: su punta gira con
el sol, una vuelta cada 2 h 8 min con calor (Darwin 1875, *The Movements and Habits of Climbing
Plants*, cap. 1, https://archive.org/details/movementshabitso00darw).

**Grosor del soporte.** Darwin, con Mohl: *Phaseolus* subió al aire libre por un palo de 3–4
pulgadas (8–10 cm) y no por uno de 9 (23 cm); la madreselva, por un haya de 4½ (11 cm). Goriely y Neukirch 2006 (PRL 97,
184302): no hay posición estable si el radio del soporte pasa de ~3,3 veces el radio de
curvatura propio del tallo (https://physics.aps.org/story/v18/st15). En la página, una voluble se
enrosca en lo delgado (las cuerdas del macramé, una vara floral, otra guía); un div no le sirve.

**Hélice (derivación).** Con y arriba, la derecha de radio `R` y paso `P` es
`c + (R·sin t, P·t/2π, R·cos t)`: en `t = 0` pasa por delante y por delante sube hacia la
derecha («/»). La izquierda (el lúpulo), `x = −R·sin t`.

**Por detrás de la tarjeta (derivación).** El prisma de la tarjeta va hasta la cámara, pero solo
dentro de su rectángulo: afuera, una guía puede estar en cualquier z. Puede ceñir un canto por
fuera y cruzar al otro lado por el hueco de atrás (`z < data-depth`), como en un tejido.

**Zarcillos.** Agarrado por las dos puntas, un zarcillo no puede girar y se enrolla en dos
hélices de mano opuesta unidas por un tramo recto: la perversión (Goriely y Tabor 1998, PRL 80:
1564, https://en.wikipedia.org/wiki/Tendril_perversion). **De raíces** (hiedra, §1): pegada a la
superficie, hojas en dos filas con la cara hacia afuera (el mosaico foliar): normal ≈ `Z`.

## 8. Cactus en 3D

Sección en estrella (derivación sobre Infinigen, `cactus-y-suculentas.md` §6):
`r(θ) = R(y)·(1 − d·(1 − |cos(Nθ/2)|^q))`, crestas en `θ = 2πk/N` (`r = R`) y valles a medio
camino (`r = R(1 − d)`); `q < 1` da crestas anchas y valles en V (saguaro), `q > 1` crestas
afiladas (trigona); `d` 0,1–0,2, `N` 5–16, torsión `θ → θ + τ·y`. Normal en la sección:
`r·e_r − r′(θ)·e_θ`, inclinada por la pendiente de `R(y)`. Brazos a 60° o más en azimut: los que
vienen hacia quien mira se ven cortos (pendiente en `referencias/README.md`).

## 9. Cómo cae una hoja: aleteo, tumbo y precesión

**Regímenes.** Una placa baja derecha (Re < 100), aletea de lado a lado, da tumbos (gira y deriva)
o alterna en caos; decide `I* = 8ρs·h(l² + h²)/(3π·ρf·l³)`, con el paso a tumbo en 0,2–0,3
(Smith 1971) o 0,4 (Belmonte 1998) (Andersen, Pesavento y Wang 2005,
https://dragonfly.tam.cornell.edu/publications/2005_JFM_Andersen_Pesavento_Wang_a.pdf). En 3D hay
además una precesión horizontal lenta sobre el aleteo o el tumbo (Auguste, Magnaudet y Fabre 2013,
https://www.cambridge.org/core/journals/journal-of-fluid-mechanics/article/abs/falling-styles-of-disks/AF4C39F2CEB6C01F069C6049AC352D72)
y la espiral (Zhong, Chen y Lee 2011, *Phys. Fluids* 23). Una hoja de 5 cm y 0,1–0,2 kg/m²
(estimación mía) da `I* ≈ 8·mA/(3π·ρaire·l)` ≈ 1,4–2,8: plana, daría tumbos; curva, flexible y
con el pecíolo, aletea también (observación): mezclar por hoja. Las largas giran en torno a su
eje largo, como las tarjetas (`Ω ~ d^½·w^−1`, https://samuel.physics.harvard.edu/publications/tumbling-cards).

**Lo que se ve** (tabla 1 de Andersen; ángulos y vueltas, derivación mía). Al aletear va más de
lado que hacia abajo (`|vx|` 19,8 cm/s, `vy` −9,0) y en los extremos casi se detiene, gira y
**sube** un poco: `x = (V1/Ω)·sin Ωt`, `y = −V2·t − (V3/2Ω)·cos 2Ωt`, `V1 ≈ 3,5·V2`. En tumbo
deriva en recta a 30–36° bajo la horizontal, con una vuelta cada 5 a 13 anchos recorridos.

**Modelo** (Andersen 2005, ec. 6.1–6.11, en el marco de la placa; `α` es el ángulo de ataque):
```
(m + m11)·v̇x = (m + m22)·θ̇·vy − ρf·Γ·vy − m′g·sin θ − Fx
(m + m22)·v̇y = −(m + m11)·θ̇·vx + ρf·Γ·vx − m′g·cos θ − Fy
(I + Ia)·θ̈   = (m11 − m22)·vx·vy + lτ·ρf·Γ·|v| − τ
Γ = −CT·l·vx·vy/|v| + ½·CR·l²·θ̇          F = ½·ρf·l·[CD(0)·cos²α + CD(π/2)·sin²α]·|v|·v
τ = ½·ρf·CD(π/2)·∫ |vn|·vn·r dr  (sin traslación: ρf·CD(π/2)·l⁴·|θ̇|·θ̇/64)
m11 = π·ρf·h²/4    m22 = π·ρf·l²/4    Ia = π·ρf·(l² − h²)²/128
```
`CT = 1,0`, `CR = 1,0–1,4`, `CD(0) = 0,08–0,28`, `CD(π/2) = 2,0` (tabla 4); `lτ` de 0 a `l/4`;
`m′`, la masa menos el empuje. **Receta 3D (derivación):** integrarlo en un plano vertical de
azimut `ψ` que precesa lento, con el viento restado a `v`, en pasos de ≤ 1/120 s (`θ̇` llega a
40 rad/s); 700 hojas en la CPU sobran. La librería cae a 55 px/s: proporciones, no escala. Al
aterrizar, la normal va a la de la superficie, como en Vázquez y Balsa 2007, que reusan un camino
precalculado girado y escalado por hoja (https://www.scitepress.org/Papers/2007/20820/20820.pdf).

## Qué tomar para plantas

Por prioridad; entre paréntesis, el archivo.

1. **Marco y filotaxis** (`skeleton.ts`, nuevo `species/phyllotaxis.ts`): marco de transporte
   paralelo por nodo y `φn = φ0 + n·δ` con el `δ` de cada especie (§1); verticilos alternos,
   decusadas y dísticas con el `$` de Honda. Lo demás se apoya aquí. Prueba: 8 hijas seguidas
   dan la fracción pedida.
2. **El árbol en volumen** (`species/architecture.ts`, `colonize.ts`, `light.ts`, `trees.ts`):
   ramas madre con azimut 3D, tropismo `e·|H × T|`, copa de revolución con `kz` 0,5–0,7 apartada
   de la pared, atractores por volumen y la luz del cuarto de esfera de adelante, para que tronco,
   copa y hojas se inclinen hacia el lector. Laterales dísticas en el haya.
3. **Hojas orientadas** (`LeafSet` en `skeleton.ts`; presets de `trees.ts` y `rosette.ts`):
   normal y punta según §3, `(μ, ν)` por especie, más empinadas arriba; eucalipto vertical.
4. **Hojas que caen en 3D** (`physics/leaves.ts`): Andersen en un plano que precesa, aleteo o
   tumbo por hoja, aterrizaje con la normal de la superficie.
5. **Coníferas** (`conifer.ts`, araucarias en `trees.ts`): verticilos alternos con 2.º orden
   dístico horizontal. **Abanicos, palmeras y pasto** (`rosette.ts`, `foliage.ts`, `meadow.ts`):
   plano a `|ψ| ≤ 35°`, macollos dísticos, folíolos a `±υ`.
6. **Enredaderas** (`vine.ts`): hélice derecha solo en lo delgado, el tejido por detrás de las
   tarjetas que flotan, hiedra con las hojas hacia `Z`. **Cactus** (`cactus.ts`; `render/body.ts`
   pasa a malla): sección en estrella con `q` y torsión, brazos repartidos en azimut.
