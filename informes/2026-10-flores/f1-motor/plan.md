# f1-motor: plan (11-oct-2026, 02:55)

Pista 2 del encargo de flores: el motor. Rama `f1-motor`. **Puerto 5397**, no 5391: el 5391 lo
tiene ocupado desde hace 13 días un `servir.py` de Nico (el libro de Ratatouil), que no se toca.

## La idea central

Todo lo que forma una flor es **una pieza**: sépalo, pétalo, tépalo, lígula, estambre, espata,
espádice, el disco de una compuesta, la bráctea. Una pieza es una lámina con un meridiano (el
ángulo con el eje de la flor a lo largo de su largo: taza en la base, reflejo en la punta), un
ancho (la silueta del genoma del pétalo, en el atlas), una sección (taza a lo ancho, ondas en el
borde) y una **soldadura**: hasta qué fracción de su largo se cierra con sus vecinas en un tubo
(el ancho pasa a ser un ángulo alrededor del eje). Con eso salen la corola libre, la campana, el
embudo, el tubo, la lígula, el disco (una soldada de 360°) y el espádice (un tubo cerrado).
Una sola malla de instancias por planta para todas las piezas de todas sus flores (más su sombra),
fija en el marco de su nodo y llevada por la pose en el sombreador, como los racimos: nada por
cuadro en la CPU. La apertura, la marchitez y la caída se calculan en el vértice con un reloj.

## Lo que se arma (archivos nuevos)

| Archivo | Qué |
|---|---|
| `src/flowers/petal.ts` | El genoma del pétalo: silueta (largo/ancho, dónde es más ancho, uña, punta, escotadura, margen), cuerpo (taza, curva, reflejo, ondas, grosor), acabado (terciopelo, satín, brillo, cera, papel, polvo) y dibujo (uña de otro color, venas, borde, ojo, puntos, rayas) |
| `src/flowers/spec.ts` | El genoma de la flor: verticilos (pieza, cuántas, ángulo de botón/abierta/marchita, soldadura, giro), centro, simetría, hacia dónde mira, su vida (abre, dura, cae o se seca) |
| `src/flowers/inflorescence.ts` | Solitaria, racimo, espiga, umbela, corimbo, panícula, bola; parámetros de abajo y de arriba interpolados (Ijiri 2005) y el orden de apertura |
| `src/flowers/phenology.ts` | El reloj de las flores y las etapas (botón → apertura → abierta → marchita → caída), igual en TS y en GLSL |
| `src/flowers/geometry.ts` | La superficie de una pieza en TS (la misma cuenta del sombreador): pruebas, la esfera de choque de la cabeza, y las tarjetas lejanas |
| `src/species/blooms.ts` | `bloom()`: cómo se declara una especie de flor (hojas basales, vara, inflorescencia, flor), y las cuatro de prueba |
| `src/render3d/flowers3d.ts` | Las instancias de las piezas (puro, se prueba en node) |
| `src/render3d/petalmat.ts` | El material: meridiano, soldadura, ondas, grosor; haz/envés/contraluz desde un color y su `s` (flores-render §2), acabados, la taza encendida |
| `src/render3d/petalatlas.ts` | Las celdas de cada pieza (degradado, venas, borde, ojo, puntos), el disco de Vogel, y las tarjetas de lejos (la flor proyectada desde 5 inclinaciones, abierta y en botón) |

Nivel de detalle al crecer: una cabeza de 28 px de dispositivo o más va en malla; menos, una
tarjeta que se gira en la imagen y elige la vista según su inclinación (misma malla, otro modo).

## Migración

`b.flower(node, size, petals, tone, birth)` sigue andando: se traduce a un genoma simple. Pasan al
motor el prado (`flowers()`, con varias formas de flor de prado), la orquídea (zigomorfa: tres
sépalos, dos pétalos, el labelo), el espatifilo (espata y espádice), el cerezo (pétalos escotados,
en grupos colgantes) y, de paso, todo lo que usa `b.flower` (suculentas, enredaderas). Los cactus
siguen con sus flores de embudo de `body3d.ts`: no se tocan. El 2D dibuja la tarjeta de lejos.

## Las flores de prueba (se avisan una por una)

1. **Amapola** (pétalos libres): 4 pétalos de papel, más anchos que largos, con la mancha basal; el
   botón cuelga y se endereza al abrir; los dos sépalos caen; abre un día.
2. **Campanula** (campana): campanas colgantes de 5 lóbulos en un racimo laxo.
3. **Margarita** (compuesta): lígulas en filotaxis áurea, disco de Vogel que abre de afuera adentro.
4. **Dedalera** (racimo): tubos colgantes moteados por dentro, hacia un lado, que abren de abajo arriba.

## Física y contrato

La cabeza es una esfera de choque alrededor de su nodo (`setClearance`) del tamaño de la flor
abierta; `penetration()` agrega `flowers`. Cabezas pesadas cabecean por su forma (la vara), sin
volver a los tallos doblados en exceso. Nada detrás de la pared.

## Orden

Genomas y geometría con pruebas → instancias y material → atlas → la amapola en el lab → las otras
tres → migración → tarjetas y 2D → medir (prado de la demo, vivero, landing bajo 8 ms) → informe y
`ARQUITECTURA-3D.md` §9 «Flores».
