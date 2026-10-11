# Flores: la estructura, las inflorescencias, el tiempo y los movimientos

Para el motor de flores (`f1-motor`, 11-oct-2026, `informes/2026-10-flores/encargo.md`, pista 1):
la flor como estructura, las inflorescencias y su orden de apertura, el capítulo, el tiempo de
una flor, sus movimientos, y cómo lo modelan ABOP, Ijiri 2005, Prusinkiewicz 2007, Owens 2016 e
Infinigen. No repite `arquitectura-3d.md` §1 (filotaxis de hojas) ni `cactus-y-suculentas.md` §1
(Vogel en areolas). Las especies son de `flores-especies.md`; el dibujo, de `flores-render.md`.
Y hacia arriba, z hacia quien mira; lo que no tiene fuente dice «derivación» u «observación».

## 1. La flor como estructura

**Las partes.** Del tallo hacia afuera: pedúnculo (el tallo de toda la inflorescencia), pedicelo
(el de cada flor), receptáculo (la base donde se insertan los órganos), y cuatro verticilos de
afuera hacia adentro: cáliz (sépalos, `K`), corola (pétalos, `C`), androceo (estambres, `A`) y
gineceo (carpelos, `G`). Si sépalos y pétalos son iguales se llaman tépalos (`P`, perigonio). No
todas las flores van en verticilos: en las Magnoliaceae las piezas van en espiral
(https://en.wikipedia.org/wiki/Whorl_(botany)).

**La fórmula floral** resume eso en una línea: simetría (`✶` radial, `↓` bilateral, `↯`
asimétrica, `↺` espiral), cuenta por verticilo, `∞` para más de unos 10, `( )` para piezas del
mismo tipo soldadas, `[ ]` para tipos distintos soldados, `+` para dos verticilos del mismo
tipo. *Narcissus*: `✶ P3+3 A3+3 G(3)` (seis tépalos en dos vueltas de 3, seis estambres, ovario de
3 carpelos soldados); *Anagallis*: `✶ K5 [C(5) A5] G(5)`; *Canna*: `↯`
(https://en.wikipedia.org/wiki/Floral_formula). Es exactamente lo que un genoma de flor necesita
declarar: por verticilo, cuántas piezas, qué forma, si van soldadas.

**Cuentas.** Las eudicotiledóneas llevan sobre todo 4 o 5 pétalos; las monocotiledóneas, 3 o 6
(https://en.wikipedia.org/wiki/Petal). Dos verticilos seguidos alternan: un perigonio 3+3 (lirio,
tulipán, agapanto, alstroemeria, copihue) lleva la vuelta de adentro girada 60° (observación de
manual). En el botón los pétalos se traslapan: valvar (se tocan), contorta (cada uno cubre al
siguiente, el remolino del botón de hibisco), imbricada o vexilar (el estandarte cubre las alas)
(https://www.canvasclasses.in/class-11/class11-biology/calyx-corolla-and-aestivation).

**Simetría.** Actinomorfa: todos los pétalos iguales, varios planos de simetría. Zigomorfa: un
solo plano; orquídeas y la familia del poroto son el caso típico
(https://en.wikipedia.org/wiki/Petal). En la lista del encargo son zigomorfas la boca de dragón,
la dedalera, el lupino, el iris (en parte), la orquídea y el capachito (*Calceolaria*, labio de
abajo inflado en bolsa, amarillo o naranjo con puntos rojos o morados,
https://en.wikipedia.org/wiki/Calceolaria).

**Formas de la corola** (pétalos soldados en tubo), de https://ausflora.net/image-glossary/shape-of-perianth-tube
y https://www.pw.live/biology-doubts/describe-the-different-types-of-corolla:

| Forma | Qué es | Ejemplos (fuente; lo del encargo, observación) | Parámetros (derivación) |
|---|---|---|---|
| Rotada | tubo casi nulo, lóbulos abiertos en plano | la flor de cerezo, de pétalos libres, se lee así (observación) | tubo 0, ángulo del limbo ≈ 90° del eje |
| Campanulada | tubo redondeado tan ancho como largo, lóbulos que se abren | *Campanula*; el copihue, de tépalos libres, arma una campana | tubo ≈ 1 diámetro, perfil convexo, limbo 30–60° |
| Embudo | base angosta, lados rectos que se abren | *Ipomoea*; agapanto (embudo o tubo, ver §2) | perfil cónico, apertura que crece hacia la boca |
| Hipocrateriforme | tubo largo y fino, limbo plano en ángulo recto | *Primula* | tubo largo y angosto, quiebre de 90° |
| Urceolada | ancha abajo, estrecha en la boca | muchas ericáceas | perfil de urna, limbo vuelto afuera |
| Tubular | cilindro de lados rectos | flores del disco de las compuestas, dedalera (tubo ancho, colgante) | tubo largo, limbo corto |
| Bilabiada | dos labios con la boca abierta | la lavanda y las demás labiadas (observación) | partición 2/3 o 1/4 del limbo, labio de abajo saliente |
| Personada | dos labios que cierran la garganta | boca de dragón (*Antirrhinum*) | labio de abajo con un paladar que tapa la boca |
| Papilionácea | estandarte arriba, dos alas, quilla de dos pétalos soldados | lupino, trébol, arveja de olor | tres piezas distintas, no una revolución |
| Ligulada | un tubo corto que sigue en una lengua plana | lígulas de margarita, girasol, diente de león | pétalo único largo, sin simetría radial propia |

**Un ejemplo con todas sus cuentas** (patente de un híbrido de té, `POULrim`): botón ovoide largo
y en punta de 35 mm; 5 sépalos, 3 de ellos con apéndices foliáceos;
25 a 30 pétalos más 1 a 3 petaloides, imbricados; 20 a 25 pistilos y
25 a 30 anteras; 100 a 120 mm abierta; la flor pasa de convexa a plana; pétalos reflejos, los de
más afuera doblemente reflejos, de borde entero y ondulado; dura 4 a 6 días en la planta; el
envés de los pétalos tiene otro tono que la cara (https://patents.google.com/patent/USPP12465P2/en).
La patente da el sépalo como «25 a 30 cm», que es una errata por milímetros.

**Silueta de frente.** La superfórmula `r(φ) = (|cos(mφ/4)/a|^n2 + |sin(mφ/4)/b|^n3)^(−1/n1)` da
una corola de `m` lóbulos, de puntas agudas a redondas (Gielis 2003, *Am. J. Bot.* 90: 333,
https://en.wikipedia.org/wiki/Superformula): útil para la imagen lejana y el limbo de una corola soldada.

## 2. Inflorescencias: tipos, orden de apertura y cómo se generan

**Dos familias.** En las indefinidas (racimosas) el ápice nunca cierra en flor: abren primero las
de abajo o las de afuera. En las definidas (cimosas) el ápice termina en flor y siguen las
laterales: abre primero la de arriba o la del centro (https://en.wikipedia.org/wiki/Inflorescence ·
Ijiri 2005 §2.1). Raquis: el eje que las lleva; espata: la bráctea grande que envuelve un espádice.

| Tipo | Qué es | Abre | Ejemplos |
|---|---|---|---|
| Racimo | eje con flores de pedicelo corto a los lados | de abajo hacia arriba | dedalera, lupino, boca de dragón, lirio del valle |
| Espiga | racimo con flores sin pedicelo | de abajo hacia arriba | lavanda (en verticilastros) |
| Corimbo | racimo de techo plano: pedicelos de abajo más largos | de afuera hacia adentro | hortensia (la silvestre) |
| Umbela | eje corto, pedicelos iguales desde un punto | de afuera hacia adentro | *Allium*; el agapanto es una seudoumbela (abajo) |
| Capítulo | racimo contraído: flores sésiles sobre un receptáculo ancho | de afuera hacia adentro, en anillos | margarita, girasol, dalia, diente de león, aciano, cosmos, crisantemo, trébol (cabezuela) |
| Espádice | espiga carnosa de flores apretadas, con espata | de abajo hacia arriba | cala, anthurium, espatifilo |
| Cima | el eje cierra en flor y siguen las laterales (una, dos o más) | de arriba o del centro hacia afuera | clavel, alstroemeria (cimas en seudoumbela) |
| Panícula | ramificada, cada rama cierra en flor, más ramificada abajo | variable | chagual (*Puya*), vid |
| Tirso | racimo de cimas | eje hacia arriba, cada cima hacia afuera | castaño de Indias, lila |
| Verticilastro | par de cimas apretadas que rodean el nudo, típico de las labiadas | por nudo, de abajo hacia arriba | lavanda |

Definiciones de Wikipedia y orden de ABOP cap. 3; los ejemplos del encargo los asigna quien escribe.

**El racimo y su «belleza de fase».** ABOP modela el racimo abierto como `A → I[IK₀]A` con
`Kᵢ → Kᵢ₊₁`: cada flor nueva nace arriba y todas envejecen un paso en cada paso, de modo que en
cualquier momento la vara muestra de abajo arriba fruto, flor, flor que abre, botón. D'Arcy
Thompson lo llama «phase-beauty» en el lirio del valle: una gradación de tamaño y forma que sale
solo de la diferencia de edad (ABOP p. 73, https://algorithmicbotany.org/papers/abop/abop-ch3.pdf).
El bolsero (*Capsella*), con números: hojas a 70° del tallo, divergencia 137,5°, y el pedicelo
que sale a 18° y se abre 9° por paso durante cinco pasos (de 18° a 63°): **el ángulo del pedicelo
crece con la edad de la flor**. Los pétalos se cortan (`%`) cuando se forma el fruto (ABOP fig. 3.5).
El racimo cerrado (manzano) agrega una flor terminal y puede abrir de arriba hacia abajo
(basípeto) con una señal desde la punta (ABOP pp. 75–76).

**La cima doble de la coronaria** (*Lychnis*, ABOP fig. 3.14): bajo cada flor nacen dos ápices
con retrasos distintos (8 y 4 pasos), así que las flores abiertas quedan repartidas por toda la
planta y no en un frente; ramas a 45°, hojas a 60°, cada par girado 90° del anterior.

**Un solo modelo para racimo, cima y panícula** (Prusinkiewicz, Erasmus, Lane, Harder y Coen
2007, *Science* 316: 1452–1456, https://www.algorithmicbotany.org/papers/evolution-and-development.pdf).
Cada meristemo lleva una «vegetatividad» `veg` que baja con el tiempo; cuando cruza un umbral se
vuelve flor. Los laterales nacen en un estado inmaduro B y, si no alcanzan el umbral, maduran a A
y dan rama. Con dos tiempos, `T_A` (ápices maduros) y `T_B` (laterales nuevos), medidos en
plastocronos (de 0 a 10 en su figura 3): `T_A = T_B` da panícula; `T_A > T_B`, racimo; `T_A < T_B`,
cima. Es un espacio de dos números del que salen los tres tipos y sus mezclas, y explica por qué
no aparecen formas raras.

**Lo que expone el editor de Ijiri** (Ijiri, Owada, Okabe e Igarashi 2005, «Floral diagrams and
inflorescences», SIGGRAPH; texto en
http://web.archive.org/web/20060104172257/http://www-ui.is.s.u-tokyo.ac.jp:80/~ijiri/FdAndIfs/takaflower.pdf).
Implementa 8 de los 22 tipos de Bell 1991. Racimo: ángulo de caída, largo de rama, largo de
entrenudo y tamaño de flor, con **un valor abajo y otro arriba interpolados linealmente**;
corimbo, espiga y umbela agregan largo de la base y de la cabeza; dicasio y drepanio, razones
hija/madre. Comunes: dirección de fototropismo, dureza y grosor del tallo, ángulo de giro y
número de ramas. Giro entre ramas: `Fₙ/Fₙ₊₂·360°` = 180, 120, 144, 135, 138,45, 137,14, 137,65°.
La edad va con varios modelos de flor repartidos por posición (con dos en un racimo: abierta
abajo, botón arriba). El receptáculo es una superficie de revolución con las piezas en polares
según el diagrama. El pétalo es una B-spline de tres trazos (dos bordes y el nervio) que se
curva con trazos de corte, apagando el desplazamiento hacia la base y la punta. Su límite, según
ellos: sin progresión gradual de edad ni pétalos de contorno no elíptico.

**Inflorescencias densas** (Owens, Cieslak, Hart, Classen-Bockhoff y Prusinkiewicz 2016, «Modeling
dense inflorescences», *ACM TOG* 35(4) 136,
https://www.algorithmicbotany.org/papers/inflorescence.sig16.pdf). Tipo, tamaño de pétalo y etapa
de cada florecilla dependen de su posición (las del borde, grandes; las de adentro, reducidas);
los cabezales apretados forman un techo casi plano (*Orlaya*, umbelas, corimbos); las del mismo
tipo son instancias de una plantilla. La apertura sale de pocas poses clave: largos de segmento
interpolados linealmente y giros esféricamente, sobre marcos que minimizan la rotación a lo largo
del pétalo, de la base a la punta; interpolar posiciones a secas falla porque los pétalos giran
mucho. Los choques entre pétalos (dinámica de posiciones) no caben en tiempo real.

**Arquetipos del encargo, verificados** (cuentas y colores por especie, en `flores-especies.md`):
- *Dedalera*: roseta el primer año; vara de 1–2 m el segundo, con tubos colgantes moteados por
  dentro que abren de abajo arriba; la silvestre los lleva a un lado, la de jardín alrededor
  (https://en.wikipedia.org/wiki/Digitalis_purpurea).
- *Lavanda*: espigas de 2–8 cm sobre tallos desnudos de 10–30 cm
  (https://en.wikipedia.org/wiki/Lavandula_angustifolia), interrumpidas, en verticilos de 6 a 10
  flores y uno suelto más abajo (https://henriettes-herb.com/eclectic/pereira/lavandula.html, visto por el buscador).
- *Agapanto*: escapo de hasta 2 m; dos brácteas envuelven el botón y caen; la «umbela» es una
  seudoumbela de cimas helicoidales, de 30 o más flores de 6 tépalos (3+3), que abren repartidas y
  no en anillos (https://en.wikipedia.org/wiki/Agapanthus · https://www.pacificbulbsociety.org/pbswiki/index.php/Agapanthaceae).
- *Hortensia*: corimbo; en la silvestre, fértiles chicas al centro y unas pocas estériles al
  borde cuyo color está en **4 sépalos**; la mophead es casi toda estéril, media esfera o esfera
  (https://en.wikipedia.org/wiki/Hydrangea_macrophylla).
- *Cala*: espata de hasta 25 cm, espádice amarillo de hasta 9 cm (https://en.wikipedia.org/wiki/Zantedeschia_aethiopica).
- *Diente de león*: solo lígulas, de 40 a más de 100; brácteas de afuera vueltas hacia abajo;
  escapo hueco de 5–40 cm (https://en.wikipedia.org/wiki/Taraxacum_officinale). *Trébol*:
  cabezuela de 20–50 florecillas, 1,5–2 cm (https://illinoiswildflowers.info/weeds/plants/white_clover.htm).
- *Chagual*: vara de hasta 2 m «como una maza», tras 20 años o más de roseta
  (https://en.wikipedia.org/wiki/Puya_chilensis). *Copihue*: seis tépalos gruesos y cerosos
  (https://en.wikipedia.org/wiki/Lapageria).

## 3. El capítulo de las compuestas

**Dónde va cada florecilla.** Vogel: `φ = n·137,5°`, `r = c·√n` (ABOP ec. 4.1); con 137,3° o 137,6°
el dibujo se rompe en rayos (fig. 4.2). Las espirales visibles (parásticas) son pares de Fibonacci:
21 y 34 en un capítulo chico, hasta 89 y 144 o 144 y 233 en uno grande; la margarita muestra 34 y
21, el girasol 34 y 55, y en los 2/3 centrales del mismo girasol se cuentan 34 y 21
(https://algorithmicbotany.org/papers/abop/abop-ch4.pdf, pp. 101–104). Para un receptáculo que no
es plano (un cono o un domo, observación), Ridley generaliza a una superficie de
revolución: el paso `s` a lo largo del perfil cumple `∫ 2πr(s)/A(s) ds = 1` entre dos florecillas
seguidas, con `A(s)` el área de cada una según su posición (Owens 2016, ec. 3).

**Qué es cada una, por su índice.** El girasol de ABOP usa 630 órganos: `n ≤ 440` semillas
(disco), de 441 a 565 florecillas `R` del borde, y cuatro formas de pétalo: `M`, `N` y `O` de 15
cada una y `P` de 611 al final. Las zinnias agregan una regla que sirve para margaritas,
nenúfares y rosas: con `n` creciente la lígula baja un poco de altura, crece linealmente de
tamaño y pasa de casi vertical (adentro) a horizontal (afuera) (ABOP pp. 104–106). Infinigen
(`grassland/flower.py`, https://github.com/princeton-vl/infinigen): pétalos = `1,2·2π·r_centro/ancho_base`,
ángulo interpolado entre dos valores sorteados en [−20°, 100°], rizo N(30°, 50°), arruga 0,003–0,02,
malla de 8 × 16, translucidez N(0,3; 0,05), y cada flor 25 % propia y 75 % de su especie.

**Cómo abre.** De afuera hacia adentro (Ijiri 2005 §2.1), como nacen (el fraccionamiento
centrípeto de Owens 2016). En el girasol, aunque nacen en espiral, **abren en anillos**: un
anillo nuevo cada 24 h, todas las de una cabeza en 5 a 10 días; cada anillo suelta polen poco
después del amanecer y saca los estigmas al final del día (Marshall y otros 2023, *eLife*,
https://pmc.ncbi.nlm.nih.gov/articles/PMC9977281). ABOP dibuja cuatro etapas (botón, abriendo,
abierta, vieja con las lígulas caídas) cambiando solo forma y ángulo de las lígulas (p. 104).

## 4. El tiempo de una flor

**El botón.** En la amapola el pedúnculo forma un gancho y el botón cuelga; antes de abrir se
endereza y la flor mira arriba. El gancho es gravitropismo positivo de la punta del tallo,
mantenido por el botón en desarrollo (sus óvulos), no por su peso (Scholtz, nota en *Nature* 46:
461, 1892, https://www.nature.com/articles/046461a0, visto por el buscador). En *Chaptalia* el
pedúnculo llega a doblarse 180° y la cabeza se levanta justo antes de abrir (https://w3.biosci.utexas.edu/prc/CHAPT/buds.html).

**Cómo se abre.** Casi siempre por crecimiento distinto de las dos caras del pétalo; en algunas
(*Gentiana*) por turgencia reversible, sin crecer (van Doorn y van Meeteren 2003, *J. Exp. Bot.*
54: 1801–1812, https://academic.oup.com/jxb/article/54/389/1801/543223). En el lirio no es el
nervio el que empuja sino el borde: el nervio crece ~10 %, el margen de 20 % en la base a casi 50 %
en la punta, y el exceso se vuelve ondas de ~1,5 cm a lo largo del borde; el botón mide 10 × 2,5 cm,
el tépalo 1 mm de grueso con sección de lente, y la apertura dura 4,5 días (Liang y Mahadevan 2011,
*PNAS* 108: 5516, https://pmc.ncbi.nlm.nih.gov/articles/PMC3078366). Así, **ondas en el borde y
apertura son el mismo parámetro**.

**Cuánto tarda.** Onagra: menos de 20 min; rosa de té: unos días, creciendo solo ~5 h temprano en
la mañana; lirio asiático: empieza tras ~7 h de oscuridad; hemerocallis: abierta un día (van
Doorn y van Meeteren 2003). La rosa: sépalos hacia abajo primero, pétalos de afuera reflejos al final (§1).

**Las que abren y cierran cada día.** Caléndula, margarita (*Bellis*), diente de león y azafrán
cierran de noche y necesitan un mínimo de oscuridad antes de volver a abrir. Tulipán y azafrán son
termonásticos: el azafrán abre con 0,2 °C más, el tulipán con 1 °C; en el tulipán la cara de
afuera crece mejor ~10 °C más frío que la de adentro (van Doorn y van Meeteren 2003).

**Cómo termina** (van Doorn 2001, *Ann. Bot.* 87: 447–456, más de 200 especies,
https://research.wur.nl/en/publications/categories-of-petal-senescence-and-abscission-a-re-evaluation):
marchitez sin etileno (la mayoría de las monocotiledóneas), marchitez con etileno
(Commelinaceae), caída de pétalos aún turgentes con etileno (la mayoría de las dicotiledóneas: el
cerezo *Prunus yedoensis*, el delfinio, https://link.springer.com/doi/10.1007/s00425-007-0566-3) y
caída sin etileno (tulipanes, que primero se marchitan y luego caen). *Ipomoea* y petunia se
marchitan pegadas; el clavel enrolla los pétalos y se seca en el tallo (visto por el buscador). El
trébol dobla hacia abajo y seca cada florecilla fecundada: blanca arriba, parda y colgando abajo
(https://bsbi.org/in-your-area/local-botany/co-fermanagh/fermanagh-species-accounts/trifolium-repens-l).

**El color envejece** (Weiss 1991, *Nature* 354: 227; https://en.wikipedia.org/wiki/Floral_color_change):
*Lantana*, de amarillo a magenta tras polinizarse; el lupino, mancha del estandarte amarilla con
néctar y morada después; *Ipomoea indica*, de azul a morado en un día; la onagra amanece rosada.

## 5. Movimientos: luz, nutación y peso

**Girasol.** Joven, sigue al sol: se inclina 50–70° al este en la mañana y 60–90° al oeste al
atardecer, a ~15°/h de día, y vuelve de noche a ~26°/h; deja de moverse al abrir (unas 9–10
semanas) mirando al este; con fruto, la cabeza se dobla hacia abajo (Kutschera y Briggs 2016,
*Ann. Bot.*, https://pmc.ncbi.nlm.nih.gov/articles/PMC4701145). Lo mueve el tallo, que crece más
por el lado este de día y por el oeste de noche; las cabezas al este se calientan antes y reciben
cinco veces más polinizadores (Atamian y otros 2016, *Science* 353: 587,
https://www.sciencedaily.com/releases/2016/08/160804152431.htm).
**Nutación.** La punta de un tallo dibuja círculos o zigzags: ~130–145 min por vuelta en el tallo
del girasol, de 20–60 min (crecimiento rápido) a 1–8 h (lento) en *Arabidopsis* (Stolarz 2009,
https://pmc.ncbi.nlm.nih.gov/articles/PMC2676747).
**Peso y gravedad.** Una espiga de boca de dragón acostada se curva hacia arriba en la zona de
5–10 cm bajo la punta, hasta ~7°/h (Friedman y otros 1998, https://pmc.ncbi.nlm.nih.gov/articles/PMC34823);
también lupino, gladiolo, *Eremurus* y anémona (Philosoph-Hadas, visto por el buscador). Por eso una vara
que el peso arquea levanta la punta: cede abajo y queda derecha arriba (derivación).

## 6. Colores por órgano y por edad

Recetas con `mix(a, b, t)` de `core/color.ts`; «pétalo» es el color de la especie (el ejemplo usa
rosado; las especies, en `flores-especies.md`). En latte, lo casi blanco lleva contorno `overlay0`.

| Órgano o etapa | Mocha | hex | Latte | hex |
|---|---|---|---|---|
| Sépalo, bráctea | `mix(green, base, .35)` | `#769e79` | `mix(green, text, .2)` | `#429037` |
| Botón (se ve el envés, más oscuro) | `mix(pétalo, base, .25)` | `#bf99b9` | `mix(pétalo, text, .2)` | `#ca6eb7` |
| Envés del pétalo | `mix(pink, rosewater, .4)` | `#f5cee3` | `mix(pink, base, .35)` | `#eca1da` |
| Antera, polen | `mix(yellow, peach, .25)` | `#f9d6a5` | `mix(yellow, peach, .2)` | `#e58619` |
| Filamento, estilo | `mix(rosewater, text, .5)` | `#e1dbe8` | `mix(base, overlay0, .25)` | `#dadde4` |
| Estigma | `mix(green, yellow, .5)` | `#d0e2a8` | `mix(green, yellow, .5)` | `#909724` |
| Disco joven (centro verde) | `mix(green, base, .5)` | `#628068` | `mix(green, yellow, .4)` | `#809925` |
| Disco maduro (girasol) | `mix(peach, base, .72)` | `#5c4847` | `mix(maroon, text, .6)` | `#8a4b60` |
| Anillo del día, con polen | `mix(yellow, peach, .5)` | `#faca9b` | `mix(yellow, peach, .35)` | `#ea7f17` |
| Espádice | `mix(yellow, base, .15)` | `#d8c59c` | `mix(yellow, base, .25)` | `#e3a753` |
| Pétalo marchito | `mix(peach, base, .55)` | `#816156` | `mix(peach, text, .55)` | `#9c583f` |
| Pétalo seco, pegado | `mix(overlay1, peach, .25)` | `#9e9097` | `mix(subtext0, peach, .25)` | `#906c66` |
| Vilano (diente de león) | `mix(text, base, .15)` | `#b3bad6` | `mix(base, overlay0, .35)` + contorno | `#d2d5dd` |
| Mancha del lupino: nueva → vieja | `yellow` → `mix(pink, mauve, .5)` | `#f9e2af` → `#e0b4ef` | `mix(yellow, base, .2)` → `mix(pink, mauve, .5)` | `#e2a248` → `#b958dd` |
| Trébol: fresca → pasada | `mix(rosewater, text, .6)` → `mix(peach, base, .5)` | `#dddaea` → `#8c685a` | `base` + contorno → `mix(rosewater, text, .45)` | `#eff1f5` → `#9b6f71` |

## 7. Qué tomar para plantas

Hoy una flor es un `FlowerSet` (nodo, tamaño, pétalos, tono) dibujado como una imagen del atlas.
Los archivos nuevos son propuesta; el motor decide los nombres.

**Prioridad 1: el motor.**
1. **Genoma de flor por verticilos** (`flowers/spec.ts`, nuevo; `FlowerSet` en `skeleton.ts` gana
   especie, orientación y edad): por verticilo, piezas, pétalo (genoma propio), radio y altura en
   un receptáculo de revolución, ángulo de apertura, giro de `180°/n` sobre el anterior, soldadura
   de 0 a 1; simetría radial o bilateral; la corola de §1 en tres números (tubo, limbo, perfil).
2. **Un generador de inflorescencias** (`flowers/inflorescence.ts`, nuevo): tipo y parámetros
   abajo/arriba interpolados (Ijiri); el orden de apertura por posición: altura (racimo, espiga,
   espádice), radio (umbela, corimbo, capítulo), orden de rama (cima), azar (seudoumbela). Primero
   racimo, capítulo, umbela y espiga; la hortensia es un capítulo sobre una esfera (Ridley).
3. **El tiempo por flor** (`flowers/phenology.ts`, nuevo): edad = (t − t_apertura)/duración, con
   t_apertura del orden de (2) y de `growTime`; botón → apertura → abierta → vieja → caída o
   marchitez (§4, por especie); poses clave por ángulos a lo largo del pétalo (Owens) en el
   sombreador, con la edad como atributo de instancia; el pedicelo se abre con la edad (*Capsella*).
4. **El capítulo** (`flowers/capitulum.ts`, nuevo, sobre `species/phyllotaxis.ts`): zonas por
   índice, lígula de vertical a horizontal con `n` (zinnia), anillos de un día, disco de verde a
   pardo con el anillo en polen: lo que se lee de lejos en un prado.

**Prioridad 2: que se mueva y envejezca como la especie.**
5. **Cabeceo y peso** (`species/meadow.ts`, `physics/bend.ts`): botón colgante de la amapola que
   se endereza antes de abrir, en vez del cabeceo al azar; la masa de la cabeza en el doblado, con
   varas que ceden abajo y levantan la punta, sin volver a los tallos doblados en exceso.
6. **Girasol** (`species/light.ts`): joven, mira la luz de la escena; abierto, fijo; con fruto, cae.
7. **Borde ondulado = apertura** (`render3d/flowers3d.ts`, nuevo): la amplitud de las ondas sube
   con el exceso de crecimiento del margen (lirio: λ ≈ 15 % del tépalo, derivación de §4).
8. **Colores** (`render/palette.ts`, sección de flores): la tabla de §6 y el color que vira.

**Prioridad 3.** Nutación lenta y cierre de noche como animación del sombreador; la superfórmula
para la imagen lejana; 25 % de variación individual (Infinigen). **No tomar**: los choques entre
pétalos de Owens, L-systems en tiempo de ejecución, ni ajustar parásticas a mano (salen del ángulo).
