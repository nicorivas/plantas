# f3-silvestres: informe (11-oct-2026, 05:11–05:42)

Pista 3b del encargo de flores: las silvestres, las chilenas y los prados mezclados, sobre el motor
ya fusionado. Rama `f3-silvestres`, puerto **5393**, sesión de navegador `f3-silvestres` con la GPU
comprobada («ANGLE Metal Renderer: Apple M2»), una sola, about:blank después de cada medida o
captura; vite y vitest con `nice -n 10`, vitest con `--maxWorkers=2`. Carga del laptop entre 3,8 y
4,8 mientras trabajaba. Leí 19 imágenes (hojas de contacto, en mocha y latte).

## Lo que hay

Doce especies con 38 variedades y dos prados, declaradas con el motor (`ARQUITECTURA-3D.md` §9) y con
las cuentas de `referencias/flores-especies.md` §2 y §3. Genomas en `src/flowers/wild.ts`; especies
en `src/species/wild.ts`; todas aceptan `variety` y `scale` y traen `.varieties`.

| Especie | Lo que la hace esa especie | Variedades |
|---|---|---|
| Amapola `poppy` | La del motor, con el **rojo de verdad en mocha**: un escarlata (a\* 48) en vez del salmón (`#f7a196`, a\* 31) que vieron el motor y su revisión | roja, Shirley (rosada de borde blanco), blanca, de ojo blanco, de Islandia (naranja, satinada, sin mancha) |
| Margarita `daisy` | La del motor con el disco dorado en mocha (salía durazno) | común, shasta (grande), de césped (Bellis: enana, 40 lígulas de punta rosada, sin hojas en el escapo), de las Canarias |
| Diente de león `dandelion` | Capítulo de 110 lígulas en seis vueltas, sin disco, punta de cinco dientes; brácteas de afuera echadas atrás; roseta chata de hojas runcinadas y escapos sin hojas. **Al pasar se cierra** (las lígulas vuelven al eje y se secan). **En la misma mata, los relojes**: la esfera de 135 aquenios con su pico y su vilano, en escapos 1,5 veces más altos, que al final se van (`drop`) | común (flores y relojes), reloj (la mata ya pasada) |
| Campanula `bellflower` | La del motor | azul, blanca, lila |
| Aciano `cornflower` | 13 flores de afuera en embudo de cinco dientes hondos, radiantes; centro de tubitos oscuros; involucro en urna con borde de flecos; planta gris ramificada con un capítulo por rama | azul, rosa, blanco, granate |
| Trébol `clover` | **La cabezuela como un objeto** (sus flores miden 2–4 px): un globo de 66 florecitas tubulares nacidas en la superficie de una bola; al marchitarse solo las de abajo se doblan y se ponen pardas; hojas de tres folíolos en pecíolos largos | blanco (rastrero, de 5 a 8 cabezuelas), rojo (erguido, con hojas en el tallo) |
| Copihue `copihue` | Enredadera de hojas acorazonadas, coriáceas y brillantes que trepa por una repisa; campanas colgantes de 6 tépalos gruesos (0,034 del largo) y cerosos, con pintas; estambres y estilo adentro | rojo, rosado, blanco, pintado (blanco con rayas y borde rojos) |
| Alstroemeria `alstroemeria` | Umbela de 4–7 trompetas: 3 tépalos de afuera anchos y escotados (uno arriba), 3 de adentro angostos (dos arriba) con rayas oscuras sobre una uña amarilla; estambres curvos; hojas torcidas a lo largo de la vara | ligtu (rosada), naranja (de punta verde), amarilla, blanca, lila |
| Añañuca `ananuca` | Escapo desnudo (una o dos hojas, a veces secas) con una umbela de 3–5 embudos de tubo corto que se echan atrás, garganta verde clara, estambres que asoman | fucsia (R. laeta), roja (R. phycelloides), amarilla (R. bagnoldii) |
| Topa-topa, capachito `calceolaria` | Bilabiada: la bolsa inflada (una pieza soldada que se cierra en bola) con la capucha encima; corimbos que abren por pisos; hojas rugosas dentadas | amarilla, con puntos rojos, naranja |
| Chagual `chagual` | Roseta de 42 cintas grises con espinas en el borde; vara de 250 px con brácteas; panícula piramidal de 18 ramas, cada una con sus flores en la mitad de abajo y **la punta sin flores** (la percha de los pájaros); flores cerosas de 3 + 3 tépalos y polen naranja | chilensis (amarillo verdoso), alpestris (azul verde metálico, brillante) |
| Azulillo `pasithea` | Hojas como pasto; panícula rala de estrellas de 6 tépalos azul profundo con anteras crema | azul |
| Prados `wildMeadow` | A lo largo de un borde, varas de muchas especies **en manchas** (un ruido lento más azar), cada una con su altura y su inflorescencia, y pasto. Las flores abren repartidas en el crecimiento: al terminar hay botones, flores y algunas pasadas | `wild`: amapola, aciano, margarita, milenrama (corimbo), botón de oro (brillo de espejo), campanula, trébol blanco y rojo, diente de león y reloj; `chilean`: añañuca fucsia y amarilla, azulillo, alstroemeria, capachito |

**La página** `demo/silvestres.html` (mía, como `jardin.html` de f2): `?especie=poppy` (sus
variedades de cerca y un macizo), `?especies=a,b,c`, `&cerca=poppy:shirley,ananuca:red`,
`&vista=cerca|macizo|etapas|prado`, `&prado=wild|chilean`, `&densidad=`, `&lod=card`, `&escala=4`,
`&tema=latte`, `&renderer=2d`, `&crecer=6`, `&viento=0.6`. El copihue trepa por una repisa en vez de
nacer en el suelo.

## Cambios al motor (lo mínimo, dicho)

1. **Los de f2, letra por letra** (`basalLean` y el desfase entre varas en `species/blooms.ts`;
   `crowd` y el corimbo que abre a los lados en `flowers/inflorescence.ts`), aplicados con el mismo
   parche: los necesitaba (hojas erguidas del azulillo y de la añañuca; corimbos del aciano, la
   milenrama y el capachito) y, idénticos, se fusionan sin conflicto (lo comprobé con
   `git merge-tree f2-jardin f3-silvestres`).
2. `flowering({ alternates })` en `species/blooms.ts`: otras cabezas en la misma mata (el diente de
   león con sus relojes). Sin la opción no llama al azar ni cambia nada.
3. `InflorescenceSpec.branchTip` en `flowers/inflorescence.ts`: la punta sin flores de cada rama de una
   panícula (el chagual). Sin la opción, nada cambia.
4. `vine({ flower, flowerSize })` en `species/vine.ts`: la enredadera florece con un genoma; cada flor
   cuelga de un pedicelo que sale del borde hacia afuera, abajo y **hacia quien mira** (al principio
   salía pegada a la pared y `placeBloom` la achicaba hasta casi nada: `copihue-antes.jpg`), también en
   las guías que cuelgan y en la pared. Sin genoma, la flor de siempre, como antes.
5. `species/meadow.ts` exporta `eachAlongEdge`, `bandOf` y `stalk` (sin cambiarlos).
6. **`render3d/petalmat.ts`: la marchitez solo pone pardo lo que tiene destino** (`fate` ≠ `never`). Antes
   en 3D todo se ponía pardo al marchitarse la flor (el disco, la cápsula de la amapola, los sépalos);
   el 2D ya lo hacía bien (`paint.ts`). Lo necesitaba el trébol (solo las florecitas de abajo se
   secan) y el reloj. Cambia algo lo que ya había: la cápsula de una amapola pasada queda verde y el
   disco de una margarita marchita, amarillo, como en el 2D. Una tarjeta de una flor que no se
   marchita (`fate: "never"`) tampoco se pone parda.

`ARQUITECTURA-3D.md` §9 tiene un apartado nuevo, «Las silvestres, las chilenas y los prados», con todo
esto.

## Mirado

Hojas de contacto en `capturas/` (850 kB), en mocha y latte, de cerca (escala 3–8) y en prado, las
etapas y el 2D. Lo que corregí al mirar:

- **El reloj del diente de león** era un pompón gris azulado de pétalos (piezas anchas, el blanco de
  mocha era azul); ahora son hilos finos de vilano con el pico pardo, en blanco neutro: se lee como un
  reloj (`diente-de-leon-y-reloj.jpg`). Las lígulas de la flor eran pinchudas (erizo): ahora más anchas,
  planas y apretadas.
- **El aciano** se veía como una malva (nueve pétalos anchos y planos): ahora trece embudos angostos de
  dientes hondos, desordenados.
- **El trébol** era una margarita chata: las florecitas de arriba nacían abajo (el signo de la altura en
  la bola estaba al revés); ahora es un globo.
- **El copihue** casi no tenía flores (ver arriba); después, demasiadas, en cortinas como de dedalera:
  bajé la cuenta en las guías y ensanché la campana.
- **La añañuca** tenía un mechón gris en el centro (la garganta mezclada con `text`): ahora la garganta
  es verde clara y los estambres finos.
- **El capachito**: primero medialunas de canto (una pieza con taza honda no hace una bolsa), después
  bolas sin capucha que parecían bayas, después bolas huecas; quedó la bolsa cerrada con la capucha
  asomando arriba, dorada (`chilenas-cerca.jpg`). Es lo menos logrado: se lee como bolsitas, no como
  zapatito.
- **La margarita** en mocha tenía el disco durazno: ahora dorado.

## Medidas (M2, GPU comprobada, 1440 × 900, carga 3,8–4,8)

CPU con `cpu.sh` de la integración (sin penetración entre cuadros), en ms:

| Página | CPU p50 / p90 / p99 | GPU (stats) | Penetración (ramas, hojas, caen, flores), con viento 1,2 y scroll |
|---|---|---|---|
| Prado silvestre, viento 0,6 (mocha) | 1,5 / 4,0 / 5,1 | 1,3–1,7 | 0, 0, 0, 0 |
| Prado chileno, viento 0,6 (latte) | 2,6 / 4,8 / 5,5 | 1,2–1,5 | 0 (también en 2D) |
| Las 12 de cerca (escala 1,5) + macizo de 22, viento 0,6, scroll | 3,2 / 5,6 / 6,6 | 4,0–4,6 | 0 |
| Las chilenas, en 2D | — | — | 0 |
| `flores.html` (el banco del motor, con mis amapola, margarita y campanula) | 2,3 / 3,6 / 4,6 | 3,1 | 0 |
| Demo `/` (no la toqué) | 3,9 / 8,1 / 9,6 | 3,8 | 0 |
| `lab.html?especie=vine` (la enredadera sin genoma) | — | 1,8 | 0 |

Todo bajo los 8 ms en mis páginas. La demo pasa de 8 en el p90 como pasaba en `main` con la máquina
cargada (las revisiones del motor y de f2 midieron 7,9–9,7). Un chagual cuesta ~2,5 ms de GPU (90 flores
en malla); en un prado las flores van mayormente en tarjeta y la GPU queda bajo 2 ms.

## Pruebas

`test/silvestres.test.ts` (48): por especie, todas sus variedades florecen delante de la pared y fuera
de los sólidos (en una tarjeta y en el suelo), cada variedad tiene otro color o forma, `scale` agranda
vara y flor; el copihue cuelga sus flores de la repisa; la amapola de mocha es roja (a\* > 40, 15 más que
la del motor); el diente de león no tiene disco, se cierra al marchitarse y en una mata hay flores y
relojes (los relojes más altos); el reloj es una esfera que se va; el trébol seca solo la vuelta de
abajo; el copihue tiene seis tépalos cerosos y gruesos en campana colgante; el capachito tiene la bolsa;
el chagual tiene ramas con punta sin flores; la añañuca se echa atrás; las variedades que solo cambian de
color se distinguen (ΔE ≥ 10 en mocha y latte); los prados tienen 5 o más especies **en manchas** (dos
vecinas son de la misma especie más seguido que al azar) y las alturas de la referencia (amapolas y
acianos sobre trébol y diente de león). Suite completa: **586 pasan, 1 omitida** (la sonda);
`npm run check` sin errores.

## Commits y avisos

| Commit | Qué |
|---|---|
| `7ac2e1b` | amapola, margarita y diente de león (y el andamio: genomas, especies, página, pruebas, los cambios mínimos del motor) |
| `58c18e4` | campanula, aciano y trébol |
| `7d9b83f` | copihue, alstroemeria y añañuca |
| `1463e52` | capachito, chagual y azulillo (`branchTip`) |
| `2f1b357` | los prados mezclados |
| el último | informe, capturas, `ARQUITECTURA-3D.md` §9 |

**Desvío: los commits van de a tres flores, no uno por flor**, como hizo f2: las tres comparten los
mismos archivos y las miré juntas en una hoja de contacto. Los genomas de todas estaban en el primer
commit (el archivo se escribió entero al empezar); cada commit trae las correcciones de las que se
dieron por listas. **Los avisos sí fueron uno por flor**: 13 mensajes a Plants (12 especies y los prados),
todos «en su casilla» (ninguno retenido). Los enlaces apuntan a `http://localhost:5393/silvestres.html`;
al terminar bajé el vite, como pide el encargo: para abrirlos hay que levantarlo de nuevo desde el
worktree (`nohup nice -n 10 npx vite demo --port 5393 --strictPort > /tmp/vite-5393.log 2>&1 &`) o
mirarlas en `main` cuando la rama se fusione.

## Para la fusión

- **Un conflicto de una línea en `src/index.ts`** con f2 (`git merge-tree` lo marca): las dos ramas
  cambiaron la línea que exporta de `species/blooms.ts` (f2 saca `foxglove`, que exporta desde
  `species/garden.ts`; yo saco `poppy`, `bellflower` y `daisy`, que exporto con variedades desde
  `species/wild.ts`). Resolución: `export { flowering, type FloweringOptions } from "./species/blooms";`.
  Lo demás se fusiona solo (los cambios del motor de f2 son idénticos en las dos ramas).
- `wildSpecies`/`scaleWild` (míos) y `gardenSpecies`/`scaleFlowering` (f2) hacen lo mismo; la
  integración puede dejar uno. También `repaint` (mío) y `recolor` (f2).
- `demo/flores.ts` sigue andando con mis `poppy`, `daisy` y `bellflower` (aceptan las mismas opciones).

## Lo que queda

- **El capachito** se lee como bolsitas en corimbo, no como zapatito: falta una bolsa alargada y
  asimétrica (una pieza soldada cuyo meridiano no sea un arco de círculo). Es del motor.
- **El diente de león**: el escapo que se acuesta después de florecer y se levanta al madurar el fruto,
  y el cierre de cada tarde (termonastia) no están; los relojes en la mata son otro genoma, no la misma
  cabeza que se transforma.
- **Los rojos de mocha**: la amapola y la añañuca roja van hacia un escarlata que no es de la paleta;
  el copihue hacia un carmesí. Es de criterio (la paleta contra la especie), para Nico.
- El copihue usa la enredadera de hiedra (`vine`): trepa por bordes y pared, no se enrosca en un
  soporte como una voluble de verdad.
- El trébol blanco es una mata, no estolones que corren por el suelo.
- Un prado no usa `bloomSpeed` en las páginas (acepta la opción): la integración puede mostrarlo
  vivo, con flores que pasan y abren.
- Los prados de la demo, el vivero y la landing son de la integración.
