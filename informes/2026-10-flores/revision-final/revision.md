# Revisión final de las flores (11-oct-2026, 06:54–07:25)

Revisión con ojos nuevos de la tanda de flores ya integrada en `main` (`0d01c36`), contra los tres
pedidos de Nico del 10-oct: que crezcan de maneras realistas, que se vean realistas y que haya mucha
variedad.

Cómo trabajé: desde `main` (sin worktree; el vite de Nico en el 5281 no lo toqué). Vite propio en el
5396 con `nice -n 10`. Una sola sesión de navegador, `revision-flores`, con la GPU comprobada («ANGLE
Metal Renderer: Apple M2»), `about:blank` después de cada captura o medida, cerrada al terminar junto
con el vite. Vitest con `nice -n 10` y `--maxWorkers=2`. Carga del laptop entre 1,7 y 4,7. Leí 15
imágenes. Las fotos de referencia son las que describe `referencias/flores-especies.md` (la tanda no
guardó fotos: las comparo con esas descripciones).

## Veredicto

**Aceptable tirando a bien.** Las 29 especies se reconocen de cerca y en conjunto: un macizo se lee
como un macizo de jardín y un prado de lejos como un prado, en los dos temas. Crecen en un orden
botánico (racimos de abajo arriba, umbelas de afuera adentro, botón que cabecea en la amapola,
marchitez que deja la cápsula o el escaramujo). La variedad es real: 124 variedades, muchas de forma
y no solo de color. Penetración 0 en todas las páginas, también con viento 1,2 y scroll; presupuesto
cumplido. Lo flojo es lo que «ya tenía flor»: **el cerezo no se ve en flor**, falta el anthurium de
flor y los cactus siguen con sus flores de antes. Encontré cuatro defectos: arreglé tres del todo y
uno a medias (abajo).

## 1. ¿Crecen de maneras realistas?

**Sí en la flor, con un defecto en la vara que arreglé.**

- **Orden de apertura.** En la secuencia de crecimiento (`jardin.html?cerca=foxglove…&crecer=10`), la
  dedalera y el lupino abren de abajo hacia arriba con botones arriba, como dice
  `flores-morfologia.md` para un racimo; el agapanto arma primero la umbela de pedicelos con botones
  y después abre. La prueba `flores-revision.test.ts` ya lo fija para racimo, umbela y capítulo.
- **Tiempo.** En las etapas (`&vista=etapas`): la amapola cuelga el botón de su gancho, lo
  endereza al abrir y al final queda solo la cápsula; la rosa suelta los pétalos y deja el
  escaramujo con sus sépalos; el diente de león pasa a reloj. La referencia de la amapola (botón
  colgante que se endereza; pétalos que caen en un día) se cumple. Capturas:
  `capturas/etapas-latte-mocha.jpg`.
- **Defecto, arreglado: la vara subía pelada.** En el girasol (siete hojas a lo largo de la vara), la
  vara llegaba a casi todo su alto sin una hoja y las hojas aparecían después, de abajo arriba, con la
  vara ya alta. En una planta real la hoja se despliega justo detrás del ápice mientras la vara se
  alarga. Causa: `flowering()` daba a la hoja q de la vara un reloj fijo, `0,6·birth0 + 0,1·q`, sin
  mirar su nudo (la séptima nacía a 0,81 con la vara completa a 0,35). Ahora nace 0,03 después de su
  nudo. Antes y después en `capturas/crece-antes-despues.jpg` (arriba antes, abajo después, los mismos
  instantes). Prueba nueva: ninguna hoja de la vara nace más de 0,06 después de su nudo.
- **Lo que no está** (ya anotado por el motor): nutación, cierre de noche, girasol que sigue al sol en
  el tiempo, color que vira con la edad, el pétalo que cae y no se va con el viento (se desvanece en
  su sitio: en la dedalera vieja se ve como una malla punteada).

## 2. ¿Se ven realistas?

**De cerca, la mayoría sí; dos piezas todavía se ven falsas.**

Lado a lado con la descripción de la referencia (`capturas/cerca-mocha.jpg`, escala 5):

| Especie | Referencia (`flores-especies.md`) | Lo que se ve |
|---|---|---|
| Girasol | capítulo de 10–20 cm, 20–50 lígulas, disco pardo con espirales de 34 y 55 | Se lee: lígulas amarillas angostas en dos vueltas, disco pardo con su filotaxis. Las hojas, claras y planas |
| Lirio oriental | tépalos echados atrás, manchas, estambres largos | Se lee como un 'Stargazer': blanco con rosa, puntos, estambres afuera |
| Amapola | cuatro pétalos de papel arrugado, rojo con mancha oscura | Se lee: copa abierta y ondulada, rojo tomate |
| Peonía doble | bola de pétalos en capas | Se lee |
| Tulipán | copa de seis tépalos satinados | Se lee |
| Margarita, campanula, aciano | lígulas blancas y disco amarillo; campana azul colgante; flores tubulares azules | Se leen |
| Copihue | campana roja colgante y cerosa | Se lee, gruesa y cerosa |
| Rosa híbrido de té | centro alto de pétalos apretados, los de afuera con el borde enrollado | **El centro se veía como una burbuja de vidrio** (arreglado a medias, abajo) |
| Capachito | bolsa en forma de zapatito | Sigue siendo una bola con capucha (lo dijo f3) |

En latte los colores se sostienen (las etapas, la demo, el vivero y la landing en latte:
`capturas/demo-vivero-landing-latte.jpg`). Los pétalos tienen cuerpo y curvatura; ninguno se ve de
papel de grosor cero.

- **Defecto, a medias: el centro de la rosa.** Los doce pétalos de adentro casi no abren (0,3 rad):
  desde afuera se les ve el envés, que el motor saca del pigmento (A^((1−s)/s)) y que con pigmento 0,6
  sale pálido; con el terciopelo, el centro se leía como una cúpula de vidrio. Les di un envés del
  color de la flor (`back`), también en las variedades (las rosadas, la amarilla, la blanca, 'Peace').
  En la roja el centro ya se ve de pétalos, pero en todas queda un pozo gris en el medio, que es el
  adentro del cono. Lo de fondo (un centro alto y en espiral, como en un híbrido de té) es del genoma
  y del motor. Antes y después en la fila de arriba de `capturas/rosa-cerezo-antes-despues.jpg`.
  Probé además subir el pigmento y bajar la translucidez de esos pétalos: lo empeoraba (el envés salía
  casi blanco) y lo dejé como estaba.
- **De lejos.** El macizo de las 17 y los dos prados se leen como un macizo y un prado, con manchas de
  especie y alturas distintas (`capturas/prados-y-macizo.jpg`). La hortensia verde ('antigua') sale gris
  oliva en mocha: es su color, pero entre las otras parece una mancha sucia.

## 3. ¿Hay mucha variedad?

**Sí en las especies nuevas; no en lo que ya tenía flor.**

- **29 especies con genoma y 124 variedades** (contadas en `.varieties`), más los dos prados. Las 17 de
  jardín, las 6 silvestres y las 6 chilenas que pedía el encargo están todas. Con «flores de prado»
  (las cinco formas del prado de `flowers()`) llegan a las 30 del encargo. Las variedades cambian de
  forma y no solo de color: rosa mosqueta (sencilla), dalia pompón, cactus y sencilla, peonía sencilla,
  amapola de Islandia, margarita *Bellis*, crisantemo sencillo, chagual *alpestris*.
- **En maceta, en el suelo, en macizos y en prados mezclados**: el vivero tiene la familia «flores»
  (31 entradas con sus botones de variedad), la demo un macizo de 13 especies con un prado chileno
  detrás, la landing cuatro macetas de flores y un prado en la franja de envío.
- **Lo que ya tenía flor, con el motor nuevo**, fila por fila (`capturas/orquidea-cerezo-demo-mocha-2d-cactus.jpg`):
  - Orquídea y espatifilo: bien.
  - **Cerezo: no se ve en flor.** La referencia es una copa cubierta de corimbos colgantes de 3–4
    flores blanco rosado, que salen con la hoja o antes. El cerezo del vivero (`blossoms: 0,55`) tenía
    **30 flores sueltas** de ~7 px en una copa llena de hojas adultas: se veía como un árbol verde, en
    los dos temas. Lo arreglé a medias: ahora cada punta florida lleva un corimbo de 2 a 5 flores, cada
    una en su pedicelo, abierto y colgante (≈3,5 flores por punta: unas 100). Es lo que dice la
    referencia, pero **todavía no se ve en flor**: las flores quedan entre las hojas (fila de abajo de
    `capturas/rosa-cerezo-antes-despues.jpg`: antes, después y el vivero en latte). Lo que falta es una
    fase (flor antes que hoja, la hoja joven, chica y bronceada); eso es una decisión sobre `tree()`.
  - **Anthurium de flor: no está.** El `anthurium` de la librería es el *A. clarinervium* de hoja; el de
    flor (*A. andraeanum*, espata roja acorazonada y espádice) está en la referencia y `spatheFlower`
    serviría, pero ninguna pista lo hizo.
  - **Cactus**: siguen con sus flores de `body3d.ts`. No se rompieron (el encargo lo permitía).

## Lo que se rompió y arreglé

1. **La vara subía pelada** (`species/blooms.ts`): arriba, en el pedido 1.
2. **El cerezo con flores sueltas** (`species/tree.ts`, `foliate`): corimbos de 2 a 5 en su pedicelo.
   Vale para cualquier `tree({ blossoms, bloom })` con genoma; las bayas del arbusto (`b.flower`) no
   cambian. Suma ~460 nodos en el vivero entero (9.073 → 9.534) sin costo medible (abajo).
3. **El centro de la rosa** (`flowers/garden.ts`): a medias, arriba.
4. **«Las flores del vivero» abría las flores con una Monstera en la vitrina** (`demo/index.html`): el
   enlace de la demo filtraba la familia pero dejaba la planta elegida. Ahora, si la de la vitrina no
   es una flor, pone un tulipán (comprobado: «Tulipán en terracota»).

Pruebas nuevas en `test/revision-flores.test.ts` (las tres fallan sin los arreglos de la librería): las
hojas de la vara del girasol nacen a lo más 0,06 después de su nudo; el cerezo pone de 2 a 5 flores por
punta y en promedio 2,5 o más; el envés de los pétalos de adentro de cada rosa es del color de su
variedad.

## Medidas (M2, GPU comprobada, 1440 × 900; `medir.sh` de la integración con mi sesión)

| Página | CPU p50 / p90 (ms) | GPU p50 / p90 | Penetración |
|---|---|---|---|
| Demo, scroll por toda la página, mocha | 3,2 / 7,2 | 4,9 / 7,2 | 0 |
| Vivero, todas (148 plantas), scroll 3.000 px, con el cerezo nuevo / sin él (dos tomas alternadas, solo CPU) | 3,9–4,0 / 5,2–6,4 · 3,8–3,9 / 6,1–6,4 | 4,5 / 7,0 · 4,3 / 7,0 | 0 |
| Vivero, el cerezo en la vitrina, latte | 2,2 / 3,7 | 5,5 / 7,8 | 0 |
| Macizo de las 17 (30 matas), viento 0,6 | 3,0 / 5,0 | 7,2 / 7,9 | 0 |

Penetración máxima cada 3 cuadros durante 30 cuadros con scroll y viento 1,2, 0 en todas: `jardin`,
`silvestres` (cerca y prado), `flores`, el macizo en latte, `jardin` y `silvestres` en 2D, la orquídea y
el espatifilo del lab, `tienda`, `guias`, `flota`, la demo (3D y 2D) y el vivero de flores. Ningún
error de consola. Una primera toma del vivero entero dio p90 8,8 con 80 cuadros en 4 s (la página
recién cargada); las cuatro siguientes, alternadas, no lo repitieron.

Suite: **680 pasan, 1 omitida** (677 antes, más las 3 nuevas); `npm run check` sin errores.

## Lo que queda (lo grande, para Nico o una tanda siguiente)

- **El cerezo en flor**: que florezca antes que la hoja (o con la hoja chica y bronceada), para que la
  copa se lea blanco rosada. Es el que más se nota de los que «ya tenían flor».
- **El anthurium de flor** (*A. andraeanum*), con `spatheFlower` y la receta de la referencia.
- **Los cactus con el motor de flores.**
- **El centro de la rosa**: un centro alto y en espiral, no un cono hundido.
- **El capachito como zapatito, la boca de dragón cerrada, las hojas compuestas** (rosa, dalia,
  peonía), la cala sin hoja sagitada, el trébol y el diente de león del prado con hojas de pasto: lo
  dejaron las pistas y sigue igual.
- **Las etapas de `jardin.html` y `silvestres.html`** usan los mismos instantes para todas las
  especies: en el diente de león, «abierta» ya muestra el reloj. Es la página, no la especie.
- **El pétalo que cae** se desvanece en su sitio con un punteado (la dedalera vieja).
- De criterio: los rojos en mocha, las cabezas agrandadas respecto de la planta, la hortensia verde.

## Capturas

- `capturas/cerca-mocha.jpg`: rosa, tulipán, girasol, peonía y lirio; amapola, margarita, campanula,
  copihue y capachito, a escala 5 (antes del arreglo de la rosa).
- `capturas/crece-antes-despues.jpg`: la dedalera y el girasol creciendo, antes (arriba) y después.
- `capturas/etapas-latte-mocha.jpg`: botón, abriendo, abierta y marchita (rosa en latte; amapola y
  diente de león en mocha).
- `capturas/prados-y-macizo.jpg`: prado silvestre (mocha), prado chileno (latte), macizo de las 17.
- `capturas/demo-vivero-landing-latte.jpg`: la sección de flores de la demo, el vivero de flores (con
  la Monstera que arreglé en la vitrina) y «Flores para el balcón».
- `capturas/orquidea-cerezo-demo-mocha-2d-cactus.jpg`: orquídea, espatifilo, el cerezo de antes; la
  sección de la demo en mocha en 3D y en 2D; los cactus.
- `capturas/rosa-cerezo-antes-despues.jpg`: las rosas antes y después del envés; el cerezo antes,
  después y en el vivero en latte.

## Avisos

Dos «Corregida» a Plants, con enlaces al vite de Nico (5281, que sirve `main`): la rosa
(`20261011071837-b2203094`) y la vara con hojas del girasol y de toda `flowering()`
(`20261011071839-db6dbe34`). El cerezo no lo avisé: cambió poco a la vista. Mi vite (5396) y la sesión
`revision-flores` quedaron cerrados.
