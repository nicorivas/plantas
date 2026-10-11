# Flores: especies

Catálogo de las flores de la tanda (encargo `informes/2026-10-flores/encargo.md`, pista 1): partes,
cuentas, tamaños, forma del pétalo, inflorescencia y su orden, tiempo, y colores reales con su
receta en mocha y latte. Lo que no tiene fuente está marcado como **observación**; «vía buscador»
es un dato del resumen del buscador, sin abrir la página. «vD y vM 2003» es van Doorn y van
Meeteren, *Flower opening and closure: a review*, https://academic.oup.com/jxb/article/54/389/1801/528806.
**No se repite** lo que ya está: orquídea, espatifilo y Strelitzia en `especies-y-maceteros.md`;
flores de cactus y suculentas en `cactus-y-suculentas.md`; la flor como estructura y la fenología
general en `flores-morfologia.md`; el dibujo en `flores-render.md`.

**Escala.** Como en `especies-y-maceteros.md`: unos 2,5 px por cm. El `flowers()` de hoy
(`species/meadow.ts`) usa tallos de 64 px y flores de 5 px, o sea una flor de prado de 2 cm sobre
25 cm de tallo. Los «px» de abajo son esa cuenta, propuesta mía. Consecuencia que vale para todo
el motor: a esta escala una flor de lavanda (corola de 5 mm) mide poco más de 1 px, una de trébol 3
px y una de milenrama 2 px. Esas no se modelan flor a flor: la inflorescencia es el objeto.

**Colores.** El real lleva su código RHS si lo da una patente de planta, en hex con la tabla de
https://github.com/danielgtaylor/rhs-color («N…» se lee sin la N), o un hex **a ojo**. La receta
usa `mix` de `core/color.ts` sobre `M` y `L` de `render/palette.ts`, más `blue` y `sapphire` (mocha
`#89b4fa`, `#74c7ec`; latte `#1e66f5`, `#209fb5`). La buscó un script: objetivo en CIELAB acotado en
luminosidad (mocha L\* 52–90, latte 38–72; manchas y discos, que se leen contra el pétalo, 20–90 y
15–72), croma ×0,9 en mocha, sin acentos a más de 50° del tono, gana el menor ΔE. En mocha los
rojos oscuros salen rosados y los amarillos, durazno: es la paleta.

**Colores comunes** (para no repetirlos en cada especie):

| Uso | Real | Mocha | Latte |
|---|---|---|---|
| Blanco de pétalo | `#f6f1e7` a ojo | `mix(mix(M.yellow, M.rosewater, .25), M.text, .5)` `#e2dcd7` | `#f7f4ee` con contorno `#c0c4cf` (el script da beige `#d2c0ad`; vale la convención de `cactus-y-suculentas.md`) |
| Amarillo de flor | 12A `#ffc813` | `mix(M.yellow, M.peach, .75)` `#fabf91`; limón `mix(M.yellow, M.peach, .35)` `#f9d2a1` | `mix(L.green, L.yellow, .9)` `#cf901e`; dorado `L.yellow` |
| Disco o mancha casi negra | 200A `#231818` | `mix(M.peach, M.base, .7)` `#604b49` | `mix(L.maroon, L.text, .7)` `#7a4c62` |
| Sépalo, cáliz, botón verde | 144A `#475b0d` | `mix(mix(M.green, M.yellow, .15), M.base, .4)` `#779474` | `mix(mix(L.green, L.yellow, .4), L.text, .3)` `#708339` |
| Polen, anteras naranjas | `#e8761e` a ojo | `M.peach` | `mix(mix(L.yellow, L.peach, .6), L.text, .1)` `#e1711b` |

## 1. De jardín

### Rosa (*Rosa* × *hybrida*; silvestre: *R. rubiginosa*, la rosa mosqueta de Chile)

- **Silvestre:** 1–3(–6) flores por grupo, de (20)–25–40 mm; 5 pétalos obovados de (8)–12–20 mm,
  rosados de base blanquecina; sépalos con glándulas, los de afuera partidos en lóbulos lineales;
  escaramujo rojo de 12–22 mm. Arbusto de 1–3 m con aguijones curvos.
- **Llenura (American Rose Society):** sencilla 4–8 pétalos, semidoble 9–16, doble 17–25, llena
  26–40, muy llena 41 o más.
- **Híbrido de té 'TAN98485':** botón globular de 6 × 4 cm; 5 sépalos triangulares de 3 × 0,8 cm;
  flor de 8 cm con 31 pétalos, los de afuera con el borde algo enrollado; 91 estambres; dura 10–12
  días en la planta; tallo de 68 cm. 'TAN01994': 22 pétalos y petaloides, rojo 46A.
- **Tiempo y px:** abre en varios días; el pétalo crece sobre todo unas 5 h temprano en la mañana
  (vD y vM 2003). Silvestre 6–10 px; híbrido 18–22, botón 15 × 10.
- **Color:** haz 74C `#a95b96` → `mix(mix(M.red, M.mauve, .4), M.base, .3)` `#a8729a` /
  `mix(mix(L.red, L.pink, .85), L.text, .4)` `#a85d97`; envés 74D `#c37eb3` → `#ba7fac` /
  `mix(mix(L.red, L.lavender, .45), L.base, .3)` `#bd79af`; mancha basal 69D `#e7c9f2` →
  `mix(M.pink, M.text, .4)` `#e5caec` / `#c3a6cc`; con los días se apaga a 71C. Roja 46A `#7f0e18`
  → `mix(mix(M.peach, M.red, .6), M.base, .2)` `#cb8285` / `mix(mix(L.yellow, L.red, .65), L.text, .3)`
  `#ad4140`. Amarilla `#f5c242` a ojo → `#fabf91` / `mix(L.yellow, L.base, .15)` `#e19d3d`. Blanca: común.
- Fuentes: https://nzflora.info/factsheet/Taxon/Rosa-rubiginosa.html · https://patents.google.com/patent/USPP14410 ·
  https://www.jacksonandperkins.com/blog/rose-blogs/rose-bloom-shapes-forms-petal-counts/b/rose-bloom-shapes-forms-petal-counts/
  (clases ARS, vía buscador) · https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/PP16463 (vía buscador)

### Tulipán (*Tulipa gesneriana*)

- **Partes:** 6 tépalos libres en dos verticilos de 3, de 38–82 mm; 1–4 flores por tallo (casi
  siempre 1); 6 estambres libres; hojas de 30–65 cm (Go Botany). Hasta 60 cm; botón erguido; copa
  que abre en estrella; tépalos de hasta 8 × 5 cm con la punta vuelta; rojo, naranja, amarillo o
  púrpura, con una mancha basal púrpura oscura o amarilla, a veces con margen blanco o crema;
  anteras negras o amarillas (HortFlora, vía buscador).
- **Tiempo:** termonastia: abre al calentarse y cierra al enfriarse (una subida de 1 °C ya se
  nota), porque la cara interna del tépalo crece mejor con calor que la externa; abre y cierra unos
  5 días antes de marchitarse (vD y vM 2003). **px:** tépalo 15–20 × 10–12; tallo 100–150.
- **Color:** rojo `#d2142a` a ojo → `mix(M.peach, M.red, .65)` `#f5999c` / `mix(L.peach, L.red, .8)`
  `#db2030`; amarillo → `mix(M.yellow, M.peach, .6)` `#fac697` / `#c7911f`; mancha: disco común.
- Fuentes: https://gobotany.nativeplanttrust.org/species/tulipa/gesneriana/ · HortFlora (ficha de
  *T. gesneriana*, vía buscador)

### Girasol (*Helianthus annuus*)

- **Partes:** capítulo solitario de (8)–10–20–(30) cm; (15)–20–50 lígulas; brácteas en 2–3 filas,
  de 3–6 × 1,5–2 cm, con arista; disco de flores numerosas, amarillo pardo; tallo áspero sin ramas,
  0,4–2 m (nzflora). Las flores del disco van a 137,5° una de otra: 34 y 55 espirales, o 89 y 144
  en cabezas grandes (Wikipedia).
- **Ornamental 'DHELSOSKBB':** capítulo de 10 cm, disco de 7; 14–20 lígulas de 5 × 1,4 cm; 40–60
  flores del disco; 24 brácteas en 2–3 verticilos; planta de 35 cm con ~7 capítulos abiertos.
- **Tiempo:** la planta joven sigue al sol de este a oeste y de noche vuelve al este; la adulta
  queda fija mirando al este, que la calienta temprano y le trae cinco veces más polinizadores
  (Atamian y otros 2016). La cabeza pesada cabecea. **px:** capítulo 25–50, disco 0,5–0,7 del ancho.
- **Color:** lígula 12A con el tercio basal 175B `#6a2117` → `mix(mix(M.peach, M.red, .2), M.base, .6)`
  `#765654` / `mix(mix(L.peach, L.red, .45), L.text, .5)` `#9b4644`; disco 200A: común.
- Fuentes: https://nzflora.info/factsheet/Taxon/Helianthus-annuus.html · https://en.wikipedia.org/wiki/Helianthus_annuus ·
  https://patents.google.com/patent/USPP36802 · https://nature.berkeley.edu/garbelottoat/wp-content/uploads/atamian-etal-2016.pdf (vía buscador)

### Dalia (*Dahlia*)

- **Formas (American Dahlia Society):** decorativa formal (lígulas anchas, planas y regulares que se
  curvan hacia el tallo), informal (torcidas u onduladas), semicactus y cactus (enrolladas hacia
  atrás, en parte o del todo), cactus incurvado, laciniada (puntas partidas), bola (enrolladas hacia
  adentro casi todo el largo), pompón (todo el largo), estelar, nenúfar, peonía (2–5 filas con el
  disco a la vista), anémona, collarette (una fila y un collar), orquídea, sencilla y mignon.
- **'KLEDH13037':** doble con ojo, 9 cm de ancho y 6 de alto; ~70 lígulas en 6 verticilos, de
  4 × 3 cm, ovadas; ~60 flores del disco de 1 cm; 4–5 brácteas de 1 cm; botón achatado de 1 ×
  1,5–2 cm color 59A; pedúnculo de 18 cm.
- **Tiempo y px:** el capítulo abre de afuera hacia adentro. 20–25 px en maceta, el doble las de exhibición.
- **Color:** haz 53A `#720d1b` → `mix(mix(M.peach, M.red, .6), M.base, .2)` `#cb8285` /
  `mix(mix(L.peach, L.red, .6), L.text, .4)` `#a73d41`; envés 59B `#600c23` → `#b4707e` / `#963c4a`;
  disco 77A `#531752` → `mix(M.red, M.base, .7)` `#5e3f53` / `mix(mix(L.red, L.blue, .35), L.text, .4)`
  `#773b74`. Naranja `#f08a3c` a ojo → `M.peach` / `mix(mix(L.yellow, L.peach, .65), L.base, .2)` `#f28c3f`.
- Fuentes: https://dahlia.org/guide/form.html · https://patents.google.com/patent/USPP26353

### Peonía (*Paeonia lactiflora*)

- **Sencilla:** 5–10 pétalos blancos (rosados a carmesí en cultivares) y estambres amarillos; flor
  de 8–16 cm (Wikipedia, vía buscador).
- **Doble 'RTPIV790-01':** 16–17 cm de ancho y 10 de hondo; 100–120 pétalos y petaloides en un
  remolino apretado e irregular; pétalo obovado de 8 × 6 cm; 10–30 petaloides angostos (estambres
  vueltos pétalo) de 4–7 × 0,5–1 cm; ~10 estambres; 6 carpelos; 5 sépalos (2 chicos, 3 grandes)
  verde 144A; botón globoso alargado de 5 × 3,5 cm; 2–3 flores por tallo de 75–80 cm; dura 8–12
  días. **px:** doble 40, botón 12 × 9; el peso cabecea el tallo.
- **Color:** amarillo 4A `#fbe432` con base y lavado rojo 42A `#b91715` → base
  `mix(mix(M.peach, M.red, .45), M.base, .2)` `#cc8781` / `mix(mix(L.peach, L.red, .65), L.text, .1)`
  `#d2302f`. Rosada `#f2a7c3` a ojo → `mix(mix(M.red, M.rosewater, .2), M.text, .2)` `#eba8bf` /
  `mix(mix(L.pink, L.flamingo, .55), L.base, .3)` `#e79cb7`.
- Fuentes: https://patents.google.com/patent/USPP26907 · https://en.wikipedia.org/wiki/Paeonia_lactiflora

### Iris (*Iris germanica*)

- **Partes:** 3 sépalos caídos («falls») de 6–9 cm con barba amarilla y la uña venada de pardo y
  amarillo; 3 pétalos erguidos y anchos («standards») de 5–8 cm; flor de 8–10 cm, azul violeta;
  vara de 60–120 cm con 1–2 ramas; hojas grisáceas de 3–5 cm de ancho en abanico (HortFlora, vía
  buscador). Los 3 estilos son petaloides y tapan los estambres (**observación**). **px:** flor 20–25.
- **Color:** violeta `#5b4bb7` a ojo → `mix(M.mauve, M.base, .2)` `#a88bcf` /
  `mix(mix(L.mauve, L.blue, .4), L.text, .4)` `#574dbb`; barba `#f2c94c` → `mix(M.yellow, M.peach, .45)`
  `#f9cd9d` / `#c49c35`.
- Fuentes: HortFlora, *I. germanica* (vía buscador) · https://extension.psu.edu/german-bearded-iris

### Lirio (*Lilium*)

- ***L. lancifolium* (tigre):** hasta 1,5 m, tallo púrpura oscuro con bulbilos en las axilas;
  flores colgantes con las puntas vueltas hacia atrás; tépalos de 10 × 2,5 cm, naranja a naranja
  rojizo, con puntos púrpura y verrugas. ***L. regale*:** hasta 2 m; trompeta; tépalos de 20 × 3 cm,
  púrpura rosado afuera, blancos adentro con la base amarilla, sin puntos (HortFlora, vía buscador).
- **Tiempo:** al abrir, el borde del tépalo crece más que el nervio: el borde se ondula y el
  exceso empuja la apertura (Liang y Mahadevan 2011). Abre tras unas 7 h de oscuridad (vD y vM
  2003). **px:** tépalo 25 × 6 (tigre), 50 × 8 (regale).
- **Color:** naranja `#f06a1a` a ojo → `M.peach` / `mix(mix(L.yellow, L.peach, .9), L.text, .1)`
  `#ea6616`; puntos → `mix(M.red, M.base, .7)` `#5e3f53` / `mix(L.red, L.text, .7)` `#743c5b`.
- Fuentes: https://www.rhs.org.uk/plants/19924/lilium-lancifolium/details · HortFlora (vía
  buscador) · https://www.pnas.org/doi/10.1073/pnas.1015418108 (no se pudo abrir, 403)

### Hortensia (*Hydrangea macrophylla*)

- **Partes:** corimbo con flores fértiles chicas de 5 piezas al centro y estériles grandes de 4
  sépalos petaloides en el borde. «Mophead»: casi todas estériles, en media esfera o esfera;
  «lacecap»: plano, de fértiles con una aureola de estériles (Wikipedia). Arbusto de hasta 3 m;
  hoja opuesta de hasta 15 cm.
- **'HYDone':** cabeza esférica de 10–15 cm con 30–40 estériles y 5–10 fértiles; 4–8 sépalos por
  estéril, orbiculares, de 15–30 mm, con la punta escotada; hoja de 70–140 × 35–50 mm.
- **Tiempo:** abre verde grisáceo con blanco (194A, 155C) y madura a rosado 65A con pH 6 o azul 104C
  con pH 4,5: el aluminio del suelo ácido la vuelve azul (Wikipedia). **px:** bola 25–38, sépalo 4–7.
- **Color:** 65A `#db76b0` → `mix(mix(M.red, M.mauve, .25), M.base, .1)` `#d586ae` /
  `mix(mix(L.pink, L.flamingo, .3), L.text, .1)` `#d773ab`; 104C `#325cc8` →
  `mix(mix(M.mauve, M.blue, .3), M.base, .2)` `#988ed0` / `mix(mix(L.mauve, L.blue, .95), L.text, .3)`
  `#2f5ecb`; verde al abrir 194A `#75775a` → `mix(mix(M.green, M.yellow, .7), M.base, .5)` `#7f806c` /
  `mix(mix(L.green, L.yellow, .55), L.text, .6)` `#6a6b4d`. Blanca: común.
- Fuentes: https://en.wikipedia.org/wiki/Hydrangea_macrophylla · https://patents.google.com/patent/USPP17741

### Lavanda (*Lavandula angustifolia*)

- **'KLELV20123':** espiga de 6,2 × 2,4 cm (sin las brácteas de la punta) con 9 verticilos y 90–117
  flores; corola de 0,5 cm, cáliz de 0,3; mata de 29 × 21 cm. **px:** espiga 15 × 6; la flor no llega
  a 2 px: se dibuja la espiga.
- **Color:** corola 79A `#2a172c` (cultivar oscuro) → `mix(mix(M.pink, M.rosewater, .2), M.base, .5)`
  `#8a738a` / `#775e79`; lavanda típica `#7d6bb0` a ojo → `mix(M.mauve, M.base, .35)` `#8e76b1` /
  `mix(mix(L.pink, L.lavender, .55), L.text, .4)` `#836cb4`; brácteas 82B `#551a79` →
  `mix(M.mauve, M.base, .25)` `#a084c5` / `mix(mix(L.red, L.mauve, .75), L.text, .4)` `#7b3b9e`;
  cáliz 145B, verde amarillento.
- Fuente: https://patents.google.com/patent/USPP33890

### Las otras de jardín, en tabla

| Especie | Partes, cuentas y forma | Inflorescencia, orden y tiempo | px | Color real → mocha / latte | Fuentes |
|---|---|---|---|---|---|
| Dedalera (*Digitalis purpurea*) | Corola de 3,5–5 cm, campana inflada sobre una base angosta, de lóbulos cortos y redondos; por dentro, abajo, manchas púrpura oscuro con anillo blanco; cáliz de 8–17 mm muy partido; hojas de la roseta de 10–25 × 3,5–12 cm, lanudas | Bienal: roseta el primer año; el segundo, vara de hasta 2,5 m con un racimo de hasta 60 cm de muchas flores colgantes (pedicelo de 5–15 mm); abre de abajo hacia arriba. Que el racimo mire hacia un solo lado es **observación** | corola 9–12 × 5; racimo 100–150 | rosa púrpura `#b85a9c` a ojo → `mix(mix(M.red, M.mauve, .35), M.base, .2)` `#bd7ca6` / `mix(mix(L.red, L.pink, .8), L.text, .3)` `#b75c99`; manchas `#5a1f4a` → `mix(M.red, M.base, .7)` `#5e3f53` / `#733c65`; también blanca | https://nzflora.info/factsheet/Taxon/Digitalis-purpurea.html · https://en.wikipedia.org/wiki/Digitalis_purpurea |
| Lupino (*Lupinus polyphyllus*) | Flor papilionácea (estandarte, alas, quilla) de 12–20 mm; hoja palmada de 8–15 folíolos de 30–130 × 10–30 mm; vaina lanuda de 30–50 mm | Racimo de 15–60 cm, muy florido: abajo flores alternas, arriba casi en verticilos; pedicelo de 5–14 mm; abre de abajo hacia arriba | flor 3–5; racimo 40–150 | azul, púrpura, naranja, amarillo, rosa o blanco, a menudo de dos colores. Azul `#5a4fcf` → `mix(M.mauve, M.base, .1)` `#ba98e3` / `mix(mix(L.mauve, L.blue, .4), L.text, .3)` `#594cc8`; púrpura `#7a4fb0` → `#a084c5` / `#744aa8`; rosa `#e889b8` → `mix(M.red, M.mauve, .25)` `#e992bc` / `#e788b9` | https://nzflora.info/factsheet/Taxon/Lupinus-polyphyllus.html |
| Boca de dragón (*Antirrhinum majus*) | Corola bilabiada de 30–40 mm con tubo de ~1 cm de ancho; labio de arriba erguido y escotado; lóbulos grandes y redondos de borde vuelto; cáliz de 5–8 mm; hojas lineales de 20–50 × 3–15 mm | Racimo terminal compacto y glanduloso, pedúnculo tan largo como la parte florida; tallo de hasta 60 cm; abre de abajo hacia arriba (**observación**) | flor 8–10; vara 60–150 | púrpura o rosa, a veces amarilla, blanquecina o bicolor. Rosa `#e05a8c` → `mix(M.red, M.base, .1)` `#de809c` / `mix(mix(L.red, L.pink, .4), L.base, .2)` `#e05d8d`; amarilla: común | https://nzflora.info/factsheet/Taxon/Antirrhinum-majus.html |
| Agapanto (*Agapanthus praecox*) | Flores en embudo de ~4 cm (subsp. *orientalis* menos de 5 cm, subsp. *praecox* más), tépalos soldados 10–15 mm en la base; hojas acintadas de 20–70 × 2–5 cm | Umbela de muchas flores, de 10–20 cm, envuelta en botón por 2 brácteas, sobre un escapo de hasta 1 m | umbela 25–50; flor 10 | azul `#6f86d6` a ojo → `mix(mix(M.mauve, M.blue, .6), M.base, .2)` `#8891d0` / `mix(mix(L.mauve, L.sapphire, .5), L.base, .2)` `#7387d9`; 'Alba' blanca | https://hortflora.rbg.vic.gov.au/taxon/adac1424-5340-11e7-b82b-005056b0018f · https://en.wikipedia.org/wiki/Agapanthus_praecox (medidas de la umbela y del tubo, vía buscador) |
| Cala (*Zantedeschia aethiopica*; híbridos de color) | Espata en embudo de hasta 25 cm, angostada hacia una punta recurvada de hasta 2 cm, blanco marfil y verde en la base por fuera; espádice de la mitad de la espata, amarillo; hoja sagitada de 15–45 × 10–25 cm sobre pecíolo de 40–100 cm. Híbrido 'CAPTAIN SOLO': espata ovada ancha de 8,5 × 6,3 cm, espádice de 4,4 × 1 cm con ~35 flores femeninas y ~400 masculinas; hoja de 16 × 9 cm con motas blancas translúcidas | Una espata por escapo, tan alto como las hojas; ~12 espatas abiertas por planta en el híbrido; la espata abre 6A y madura a 12A | espata 40–60 (blanca), 21 × 16 (híbrido) | blanca: común, base verde 150C `#d0dd5a` → `mix(M.green, M.yellow, .45)` `#cbe3a7` / `mix(L.green, L.yellow, .45)` `#889825`; amarilla 6A `#f9cf21` → `#f9d2a1` / `#bf9220`; espádice 13A → `mix(M.yellow, M.peach, .9)` `#fab88b` / `L.yellow` | https://nzflora.info/factsheet/Taxon/Zantedeschia-aethiopica.html · https://patents.google.com/patent/USPP26702 |
| Clavel (*Dianthus caryophyllus*) | 'Lanaric': flor de 35–40 mm con hasta ~50 pétalos imbricados, en abanico y de margen aserrado; cáliz cilíndrico de 17 × 12 mm, gris verde; botón ovoide de 20 × 12 mm; hoja de 10 × 1 cm gris verde | Una flor por tallo de 30–35 cm, centro alto; dura ~20 días | flor 9–10; cáliz 4 × 3 | 74D `#c37eb3` → `#ba7fac` / `#bd79af`; envés 75D `#cfb0e0` → `mix(mix(M.pink, M.lavender, .3), M.base, .1)` `#ceb1db` / `#c4a4d2`; el borde aserrado puede ir más oscuro (**observación**) | https://patents.google.com/patent/USPP6662 |
| Crisantemo (*Chrysanthemum* × *morifolium*) | 'Rose Delano', decorativo: 11,5 cm de ancho y 3,5 de alto; ~168 lígulas angostas de 6,5 × 1,7 cm; disco de 7 mm, casi oculto, de ~24 flores. De cuchara o anémona: 'Yoencino', 6–6,4 cm con disco de 2,5–3 cm y 57–60 lígulas; 'Chazou', disco de 1,5–1,8 cm con 100–150 flores (vía buscador) | Capítulos en ramillete; la planta en maceta lleva ~4 capítulos | 15–30 | lígula 8C `#f8e775` → `mix(M.green, M.yellow, .8)` `#e8e2ac` / `#ae9d37`; jaspeado y botón 58A `#741133` → `mix(M.red, M.base, .55)` `#7e4f65` / `#903150` | https://patents.google.com/patent/USPP11991 · https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/PP21563 (vía buscador) |
| Cosmos (*Cosmos bipinnatus*) | Capítulo de (25)–45–90 mm con (4)–7–9 lígulas y disco amarillo; la punta de la lígula, dentada (**observación**); hojas 1–2 pinnadas de segmentos lineales de 5–30 mm, plumosas | Capítulos sueltos en cimas laxas sobre una planta ramificada de (15)–30–110 cm | 12–22; tallo 80–250 | malva rosado `#e07fb0` a ojo → `mix(mix(M.red, M.mauve, .25), M.base, .1)` `#d586ae` / `mix(mix(L.red, L.pink, .65), L.base, .3)` `#e682b4`; magenta `#c2185b` → `#de809c` / `mix(L.red, L.mauve, .2)` `#c3175d`; blanco: común | https://nzflora.info/factsheet/Taxon/Cosmos-bipinnatus.html |

## 2. Silvestres y de prado

| Especie | Partes, cuentas y forma | Inflorescencia, orden y tiempo | px | Color real → mocha / latte | Fuentes |
|---|---|---|---|---|---|
| Amapola (*Papaver rhoeas*) | 2 sépalos híspidos de 10–20 × 5–10 mm que caen al abrir; 4 pétalos de 2–4 × 2,5–6 cm (más anchos que largos), que se traslapan, arrugados como papel; mancha basal oscura, a veces blanca; cápsula de 10–15 × 8–15 mm con un disco de (5)–8–12 rayos | Flor solitaria de 5–10 cm sobre un pedicelo de hasta 30 cm con pelos en ángulo recto; el botón cuelga y se endereza al abrir (botón colgante: vía buscador); la flor dura un día; hasta 400 flores por planta en la temporada | flor 12–25; cápsula 3–4; tallo 75–150 | rojo `#d8231f` a ojo → `mix(M.peach, M.red, .45)` `#f7a196` / `mix(L.peach, L.red, .65)` `#e12d29`; mancha: disco común; rara vez rosa o blanca | https://nzflora.info/factsheet/Taxon/Papaver-rhoeas.html · https://en.wikipedia.org/wiki/Papaver_rhoeas · https://www.cretanflora.com/papaver_rhoeas_text.html (vía buscador) |
| Margarita (*Leucanthemum vulgare*) | Capítulo de (25)–30–60 mm con (9)–18–33 lígulas blancas de 12–20(–35) mm (FNA, vía buscador) y un disco de 120–200 flores amarillas; brácteas de 3–8 mm con borde pardo membranoso; hojas basales espatuladas y dentadas | Capítulos solos o en grupos chicos sobre tallos de hasta ~1 m; abre de afuera hacia adentro | 8–15 | lígula: blanco común; disco `#f0b400` a ojo → `mix(M.yellow, M.peach, .9)` `#fab88b` / `L.yellow` | https://nzflora.info/factsheet/Taxon/Leucanthemum-vulgare.html · https://biokic3.rc.asu.edu/seinet/ecoflora/portal/taxa/index.php?tid=10728 (vía buscador) |
| Diente de león (*Taraxacum officinale*) | Capítulo de 3–5 cm de 40 a más de 100 lígulas amarillo dorado, sin disco; brácteas de afuera vueltas hacia atrás; hojas en roseta de 5–30 × 1–10 cm, runcinadas; aquenio de 2,5–3,5 mm con un pico de 7–10 mm y un vilano blanco de 5–7 mm: el «reloj» | Un capítulo por escapo hueco de 3–35–(60) cm. Abre temprano y cierra hacia las 9–10 con luz fuerte, más tarde con nublado (vD y vM 2003); tras florecer el escapo se acuesta, y al madurar el fruto se levanta y se alarga (vía buscador) | capítulo 8–12; reloj 8–10; escapo 10–90 | `#f5b800` a ojo → `#fab88b` / `L.yellow`; reloj: blanco común y translúcido | https://nzflora.info/factsheet/Taxon/Taraxacum-officinale.html · https://en.wikipedia.org/wiki/Taraxacum_officinale · https://nagasaki-u.repo.nii.ac.jp/records/7539 (vía buscador) |
| Campanula (*C. rotundifolia*) | Corola de 1,5–2 cm, campana de 5 lóbulos cortos y anchos; cáliz de lóbulos lineales de 3–8 mm; 3 estigmas; hojas basales redondas de 1–2,7 cm, las del tallo lineales | Flores colgantes en racimos laxos de pocas ramas (3–8 flores, vía buscador) sobre tallos finos de ~40 cm; la cápsula también cuelga | campana 4–5; tallo 100 | azul profundo `#5b6fd6` a ojo → `mix(mix(M.mauve, M.blue, .3), M.base, .2)` `#988ed0` / `mix(L.mauve, L.sapphire, .5)` `#546cd2`; hay blancas | https://nzflora.info/factsheet/Taxon/Campanula-rotundifolia.html · https://minnesotaseasons.com/Plants/harebell.html (vía buscador) |
| Aciano (*Centaurea cyanus*) | Capítulo de 1,5–3 cm; involucro globoso de 10–15 mm cuyas brácteas tienen un apéndice con 7–12 flecos por lado, negros o pardos los de la punta; flores de afuera agrandadas, en embudo y radiantes; las de adentro, más chicas y oscuras | Capítulos solos en ramas de una planta de 35–100 cm, gris por la lana de araña | 4–8 | azul por protocianina `#3b5fd0` a ojo → `#988ed0` / `mix(mix(L.pink, L.blue, .85), L.text, .2)` `#4063d4`; centro `#5a3a8a` → `mix(M.mauve, M.base, .55)` `#6c5b88` / `mix(L.mauve, L.text, .65)` `#614798`; cultivares rosa, blanco, granate | https://nzflora.info/factsheet/Taxon/Centaurea-cyanus.html · https://en.wikipedia.org/wiki/Centaurea_cyanus |
| Trébol (*Trifolium repens*, *T. pratense*) | Blanco: cabezuela globosa de muchas flores papilionáceas de 8–12 mm, que persisten secas; folíolos de 5–25 mm con marcas. Rojo: cabezuela globosa a ovoide, sésil, corola de 10–16 mm; folíolos de 15–40 mm con una media luna clara | Blanco: rastrero, cabezuelas axilares sobre pedúnculos más altos que las hojas (pecíolos de hasta 140 mm). Rojo: erguido, cabezuela al final del tallo. Las flores viejas se doblan hacia abajo y se ponen pardas desde la base de la cabezuela (**observación**) | cabezuela 5–8; flor 2–4 | blanco: común; rojo `#c0508a` → `mix(mix(M.red, M.mauve, .15), M.base, .2)` `#c47899` / `mix(mix(L.red, L.pink, .6), L.text, .2)` `#c24d89` | https://nzflora.info/factsheet/Taxon/Trifolium-repens.html · https://nzflora.info/factsheet/Taxon/Trifolium-pratense.html |
| Prado: milenrama (*Achillea millefolium*) y botón de oro (*Ranunculus acris*) | Milenrama: corimbo plano de hasta 15 cm de capítulos apretados de 5–10 mm con 4–7 lígulas; hojas 2-pinnadas que no caen en un plano, plumosas. Botón de oro: flor de 15–20–(30) mm, 5 sépalos de 4–5 mm, 5 pétalos obovados de 10–12 × 8–10 mm, brillantes; hoja palmeada en 5 lóbulos hondos | Milenrama: tallos de hasta 80 cm desde matas de rosetas. Botón de oro: muchas flores por tallo de 30–100 cm, pedicelos de 2–6 cm | corimbo 25–38; capítulo 1–2; botón de oro 4–7 | milenrama blanca (común), rosada `#d98aa8` → `mix(mix(M.red, M.pink, .4), M.base, .2)` `#c987a4` / `#d386a4`; botón de oro `#f7d000` → `#e9bd8c` / `mix(L.green, L.yellow, .8)` `#bf9220`, con brillo especular | https://nzflora.info/factsheet/Taxon/Achillea-millefolium.html · https://nzflora.info/factsheet/Taxon/Ranunculus-acris.html · el brillo del botón de oro: Vignolini y otros 2012, https://doi.org/10.1098/rsif.2011.0759 (citado de memoria, sin abrir) |

**Un prado de lejos** (**observación**, a confirmar con `flores-render.md`): lo que se lee son manchas
de color a la altura de las flores, no flores. Proporción y altura por especie salen de arriba:
amapolas y aciano sobre el pasto, margaritas y milenrama a media altura, trébol y diente de león
abajo.

## 3. Chilenas

**Copihue (*Lapageria rosea*), la flor nacional.** Trepadora siempreverde y voluble de hasta 10 m,
que en el hemisferio sur se enrosca en sentido antihorario (Wikipedia); hojas alternas de 8–12 cm,
coriáceas, acorazonadas, verde oscuro brillante, con 3–5 nervios. Flores de a 1–3 en las axilas de
las hojas de arriba, **colgantes**, acampanadas, de 9 × 6 cm; 6 tépalos carnosos en dos verticilos,
cada uno con un nectario en bolsa en la base; 6 estambres; estilo en maza; baya ovoide de 5 × 2,5
cm (Trees and Shrubs Online). Tépalos gruesos y **cerosos**, rojos con pintas blancas; florece a
fines del verano y en otoño (Wikipedia). Cultivares: blancos 'Ligtromu', 'Alcapán', 'Toqui';
rosados o salmón 'Ongol', 'Cheuquecura'; rojos 'Contulmo', 'Malleco'; pintados 'Collinge',
'Relmutral', 'Nahuelbuta'. **px:** campana 22 × 15; guía de 300 o más. **Color:** carmesí `#b3183a` a
ojo → `mix(mix(M.peach, M.red, .9), M.base, .1)` `#df8499` / `mix(mix(L.peach, L.red, .9), L.text, .2)`
`#ba233f`; pintas `#f2a7b8` → `mix(M.maroon, M.text, .1)` `#e8a5b3` / `#e59bac`; blanco: común.
Fuentes: https://www.treesandshrubsonline.org/articles/lapageria/lapageria-rosea/ ·
https://en.wikipedia.org/wiki/Lapageria · https://www.rhs.org.uk/plants/9827/wd/details

**Chagual (*Puya chilensis*), la gigante.** Tallo de hasta 5 m × 10 cm, negro por las escamas
quemadas; rosetas de hojas de hasta 1 m × 3,5 cm con espinas cónicas (las de abajo apuntan arriba,
las de arriba, abajo); escapo leñoso de 2–3 m × 4–5 cm cubierto de brácteas verdes; panícula densa
y piramidal de 1 m × 30 cm; cada racimo lleva 15–25 flores en su mitad de abajo y termina en una
punta **estéril** sin flores (percha para los pájaros); flores amarillo verdosas, cerosas, con 3
tépalos externos de 2,5–2,8 cm y 3 internos de 5–6 cm que forman un cilindro de hasta 2 cm; 6
estambres de 3,5–3,8 cm; florece de septiembre a noviembre, casi nada tras un invierno seco (ficha
MMA). Tarda unos 11 años en florecer (vía buscador). Su pariente ***P. alpestris*** subsp.
*zoellneri* (la que se vende como *P. berteroniana*) tiene vara de 2,5–5 m con 50–80 ramas, pétalos
de 3,6–5,7 × 1,3–2,5 cm **azul verde metálico** y polen naranja (Zizka y otros 2013). **px:** recortar
a la página: roseta 100–200, vara 400 o más, flor 8–14. **Color:** amarillo verdoso `#c9d36a` a ojo →
`mix(M.green, M.yellow, .45)` `#cbe3a7` / `mix(mix(L.green, L.yellow, .5), L.base, .2)` `#a3a94e`; azul
metálico `#2a8f86` → `mix(mix(M.green, M.teal, .75), M.base, .4)` `#67948a` / `L.teal`; polen: común.
Fuentes: https://clasificacionespecies.mma.gob.cl/wp-content/uploads/2019/10/Puya_chilensis_P07.pdf ·
https://plants.sdsu.edu/chile/pdfs/Zizka_etal2013-Puya-Bromeliac.pdf ·
https://www.meteored.cl/noticias/plantas/espera-10-anos-para-florecer-en-un-espectaculo-unico-y-despues-muere-el-drama-del-chagual.html (vía buscador)

| Especie | Partes, cuentas y forma | Inflorescencia, orden y tiempo | px | Color real → mocha / latte | Fuentes |
|---|---|---|---|---|---|
| Alstroemeria, lirio del campo (*A. ligtu*; híbridos) | 6 tépalos en trompeta de 4–5 cm; los dos internos de arriba con pintas y estrías; estambres más cortos que los tépalos; hojas **resupinadas** (el pecíolo se tuerce y el envés queda arriba). Híbrido 'Sweet Laura': externos espatulados con la punta escotada o con mucrón, internos más angostos con estrías finas de la base a la punta; 6 estambres curvos | Umbela de muchas flores (unas 7 en el híbrido) al final de tallos anuales de hasta 60 cm (80–85 en el híbrido) | flor 10–11; tallo 150 | *ligtu* blanco a rosa rojizo o lila, rosa `#e48aa0` a ojo → `mix(mix(M.maroon, M.red, .45), M.base, .1)` `#da8b9e` / `mix(mix(L.red, L.flamingo, .2), L.base, .5)` `#e28a9e`. Híbrido: 12A con la punta 31A `#e2401d` → `mix(M.peach, M.red, .3)` `#f8a791` / `mix(L.peach, L.red, .45)` `#ea3e20`; estrías 59A → `#5e3f53` / `#833f53` | https://hortflora.rbg.vic.gov.au/taxon/ada6ef30-5340-11e7-b82b-005056b0018f · https://en.wikipedia.org/wiki/Alstroemeria · https://patents.google.com/patent/USPP10030 |
| Añañuca (*Rhodophiala*, hoy *Zephyranthes*) | *R. laeta*: bulbo de 7 cm; 2–4 hojas basales de 20–60 × 1,2 cm, a menudo secas al florecer; flor en embudo de 6 tépalos oblanceolados de 4–7 cm con un tubo corto, que se abren **fuertemente hacia atrás**; líneas rojo oscuro tenues en el tubo; 3 estambres largos asoman y se curvan hacia arriba, el estilo un poco más largo | Umbela de 2–6 flores sobre un tallo hueco de 17–35 cm. Brota y florece solo los años de lluvia: es del desierto florido | flor 10–17; tallo 40–90 | *laeta* rosado fuerte o fucsia parejo `#d4307a` a ojo → `mix(M.red, M.base, .1)` `#de809c` / `mix(L.red, L.pink, .5)` `#de4282`; roja (*phycelloides*) `#d4321f` → `#f7a196` / `#d83c29`; amarilla (*bagnoldii*): común | https://clasificacionespecies.mma.gob.cl/wp-content/uploads/2019/10/Rhodophiala_laeta_P07.pdf · https://en.wikipedia.org/wiki/Zephyranthes_phycelloides · https://en.wikipedia.org/wiki/Zephyranthes_bagnoldii |
| Topa-topa, capachito (*Calceolaria*) | Cáliz de 4 sépalos libres; corola bilabiada: el labio de arriba, una capucha chica; el de abajo, una **bolsa** grande; 2 estambres (Smithsonian). Amarilla o naranja, a veces con puntos rojos o púrpura. *C. integrifolia*: flores de ~12 mm | *C. integrifolia*: arbusto de ~1,2 m con corimbos terminales de 7–12 cm que abren en pisos sucesivos. *C. williamsii* (la que lleva los nombres capachito y topa-topa): roseta con inflorescencias de hasta 20 cm (vía buscador) | flor 3–5; corimbo 18–30 | `#f4c400` a ojo → `mix(M.yellow, M.peach, .75)` `#fabf91` / `#c7911f`; puntos `#a3241f` → `mix(mix(M.peach, M.red, .4), M.base, .3)` `#b67b75` / `#b94037` | https://naturalhistory.si.edu/sites/default/files/media/file/calceolariaceae.pdf · https://en.wikipedia.org/wiki/Calceolaria · https://www.treesandshrubsonline.org/articles/calceolaria/calceolaria-integrifolia/ · https://clasificacionespecies.mma.gob.cl/wp-content/uploads/2019/10/Calceolaria_williamsii_P08_propuesta.pdf (vía buscador) |
| Azulillo (*Pasithea caerulea*) | Flores estrelladas de 2 cm, azul profundo, de anteras crema; hojas basales angostas como pasto, desde raíces tuberosas | Panícula aérea y rala sobre una vara delgada de 60 cm (hasta 80) | flor 5; vara 150 | `#2a4fc4` a ojo → `mix(mix(M.mauve, M.blue, .2), M.base, .2)` `#9e8dd0` / `mix(mix(L.mauve, L.blue, .7), L.text, .3)` `#4255ca` | https://www.cotswoldgardenflowers.co.uk/encyclopedia/pasithea-caerulea/ · https://rhs.org.uk/Plants/12351/wd/Details (vía buscador) |

## 4. Lo que ya tiene flor, con el motor nuevo

| Especie | Partes, cuentas y forma | Inflorescencia y tiempo | px | Color real → mocha / latte | Fuentes |
|---|---|---|---|---|---|
| Anthurium (*A. andraeanum*) | 'Champion': espata acorazonada de 8–9 × 9–11 cm, con la punta vuelta hacia afuera, en taza (3–4 cm de hondo) que se aplana con la edad sin quedar plana; espádice de 6–8 cm a 65–75° de la espata. Otras patentes: espata brillante y «ampollada» entre las venas | Una espata por pedúnculo, 8–15 cm sobre el follaje; dura más de un año en la planta ('ANTHDOZAL', vía buscador). La espata blanca envejece a verde 144A con venas 52B; el espádice pasa de punta 34A y base 47B a 47A y 53D | espata 20–25 | rojo 46A → `#cb8285` / `#ad4140`; blanco 155C: común; espádice 34A `#f82f20` → `mix(M.peach, M.red, .45)` `#f7a196` / `#ea3e20`; venas viejas 52B → `#de829a` / `#d93152` | https://patents.google.com/patent/USPP9088 · https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/PP26226 (vía buscador) |
| Cerezo (*Prunus serrulata*) | Pétalos de (12)–14–18–(20) × 9–14 mm, ondulados y **escotados**, 5 o muchos (los dobles cambian estambres por pétalos); sépalos de 4–8 mm, verdes a magenta; hipanto en campana angosta | Corimbos colgantes de (2)–3–4–(6) flores y 45–80 mm, en brotes cortos; pedicelos de 10–35 mm. Florece con o antes de las hojas (**observación**) | flor 8–10; corimbo 12–20 | blanco rosado `#fbe3ea` a ojo → `mix(mix(M.pink, M.rosewater, .85), M.text, .1)` `#f1dbe0` / `#d3b2c3`; doble rosa tipo 'Kanzan' `#e88aa8` → `mix(mix(M.red, M.pink, .25), M.base, .1)` `#df8daa` / `#e888a8` | https://nzflora.info/factsheet/Taxon/Prunus-serrulata.html |

Orquídea y espatifilo: `especies-y-maceteros.md`. Cactus: `cactus-y-suculentas.md`.

## 5. Qué tomar para plantas

**Prioridad 1, el motor (`f1-motor`: el genoma nuevo de flor y la sección de flores de `ARQUITECTURA-3D.md`)**

1. **Siete arquetipos cubren las 30 especies** (derivación mía de las cuentas de arriba): verticilos
   libres (rosa sencilla, amapola, botón de oro, cerezo, tulipán, lirio, copihue, azulillo,
   alstroemeria); tubo o campana soldada (campanula, dedalera, agapanto, añañuca, lavanda); bilabiada
   o papilionácea (boca de dragón, lupino, trébol, calceolaria con su bolsa, iris con dos verticilos
   distintos); capítulo (girasol, margarita, cosmos, aciano, diente de león, milenrama); doble (rosa
   híbrida, peonía, clavel, dalia, crisantemo, cerezo 'Kanzan': N pétalos que se achican hacia el
   centro); espata con espádice (cala, anthurium, espatifilo); bola de flores estériles (hortensia).
2. **El pétalo por especie** (largo/ancho): amapola 0,5–0,8, hortensia y cerezo ~1 con escotadura,
   rosa silvestre y dalia 1,3, tulipán 1,6, lígulas de girasol y crisantemo 3,5–4, lirio 4–7 con
   reflejo; margen aserrado del clavel, dentado del cosmos, ondulado del lirio, arrugado de la amapola.
3. **El ángulo de la flor en su pedicelo**: copihue, campanula, dedalera, lirio tigre y cerezo
   cuelgan; la amapola cuelga en botón y se endereza; el girasol adulto mira al este y cabecea.
4. **Inflorescencia y orden**: racimo que abre de abajo hacia arriba (dedalera, lupino, boca de
   dragón, lavanda), umbela (agapanto, alstroemeria, añañuca), corimbo (cerezo colgante, milenrama
   plano, calceolaria por pisos, hortensia en bola), panícula (azulillo; chagual con las puntas
   estériles), capítulo de afuera hacia adentro, espata, solitaria.
5. **El tiempo por especie**: vida de la flor (amapola 1 día, tulipán ~5, peonía 8–12, rosa 10–12,
   clavel ~20, anthurium más de un año); termonastia del tulipán, cierre del diente de león y su
   escapo que se acuesta y se levanta, girasol joven que sigue al sol, sépalos de la amapola que
   caen; color que cambia al envejecer (hortensia, espata que verdea, rosa que se apaga).

**Prioridad 2, las especies (`f2-jardin`, `f3-silvestres`)**

6. **Escala y LOD**: a 2,5 px/cm, lavanda, trébol, milenrama y las flores sueltas del lupino y del
   agapanto miden 1–4 px. Se dibuja la inflorescencia (espiga, bola, plato) con su textura del
   atlas (`render3d/atlas.ts`); malla de pétalos solo de ~8 px para arriba.
7. **Colores**: una tabla de flores por especie y variedad en `render/palette.ts`, con estas recetas
   y los cinco comunes como claves compartidas. Variedades que piden parámetro: la hortensia por
   pH (mezcla de 65A a 104C), el copihue (rojo, rosado, blanco, pintado), la alstroemeria con estrías,
   el lupino bicolor, el tulipán con mancha y margen.
8. **Chilenas**: copihue sobre `species/vine.ts` (voluble, antihoraria, 1–3 flores colgantes en las
   axilas de arriba); chagual como roseta espinosa con una vara que cruza la página; añañuca sin
   hojas al florecer; calceolaria como arbusto de corimbos por pisos.
9. **Prados mezclados** (`species/meadow.ts`): las alturas relativas de §2 y flores de cada especie
   en la proporción de un prado real, no un color por planta.
10. **Migrar lo que ya florece**: anthurium, espatifilo y orquídea (`species/foliage.ts`) al
    arquetipo de espata o al de verticilos; el cerezo (`blossoms` de `species/trees.ts`) a corimbos
    colgantes de 3–4 flores de pétalo escotado.

**Prioridad 3, para `flores-render.md` y `render3d/materials.ts`**: terciopelo de la rosa, satín del
tulipán, papel de la amapola, cera del copihue y del chagual, brillo del botón de oro, metal de *P. alpestris*.
