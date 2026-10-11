# Encargo: flores

La librería `plantas` hace crecer plantas procedurales sobre una página y las hace chocar con el
DOM. Desde octubre de 2026 dibuja en 3D con three.js (el encargo del paso a 3D está en
`informes/2026-10-08-3d/encargo.md`, y sus reglas valen aquí). Esta tanda es sobre flores. Este
archivo es lo que todos los agentes necesitan saber; tu prompt te dice qué parte es tuya.

## Lo que pidió Nico (10-oct-2026, 22:55)

> Deja un segundo workflow para comenzar luego de este, en la noche, sobre flores: que crezcan
> de maneras realistas, que se vean realistas, y que haya mucha variedad. Investiga en internet
> referencias cuando las necesites.

Tres cosas, entonces: **cómo crecen** (realistas), **cómo se ven** (realistas) y **variedad**.

## De dónde se parte

- Una flor hoy es poco: un `FlowerSet` en el esqueleto (nodo, tamaño, número de pétalos, tono)
  que el 3D dibuja como una sola imagen del atlas (`render3d/atlas.ts`, celda de 64 px) sobre una
  instancia que se levanta en taza (`render3d/leaves3d.ts`). La usan `flowers()` de
  `species/meadow.ts` (con cabeceo de amapola), las flores de los árboles (`blossoms`), la
  orquídea y el espatifilo de `species/foliage.ts`, y los cactus. No hay forma por especie, ni
  inflorescencias, ni botones que se abren.
- Lo que Nico ya corrigió y no puede volver: hojas y pétalos de papel sin cuerpo («las hojas se
  ven muy delgadas, dales más grosor»), tallos doblados en exceso, matas que salen todas de un
  punto, ramas que bordean paredes. Y lo que pidió para después: shaders que se vean más suaves.
- Lee antes: `README.md`, `ARQUITECTURA-3D.md` y el encargo del 3D (el contrato con el DOM, cómo
  se corre y se mira, el cuidado del laptop, los avisos por planta).

## Qué se quiere

**Cómo crecen.**
- La flor tiene partes: pedúnculo, receptáculo, sépalos, pétalos (en uno o más verticilos,
  libres o soldados en tubo o campana), estambres y pistilo, y en las compuestas, flores del
  disco y lígulas en filotaxis de ángulo áureo.
- Se arman en inflorescencias de verdad: solitaria, racimo (dedalera, lupino, boca de dragón),
  espiga (lavanda), umbela (agapanto), corimbo, panícula, capítulo (margarita, girasol, dalia),
  espádice con espata (cala, anthurium), bola de hortensia. Con el orden en que abren (de abajo
  hacia arriba en un racimo, de afuera hacia adentro en un capítulo).
- Tienen tiempo: botón, apertura, flor abierta, marchitez y caída de pétalos. Al crecer la
  planta (`growTime`) se ve abrir; después el ciclo puede seguir lento si la especie lo pide.
- Tallos y flores reaccionan como en la realidad: cabezas pesadas que cabecean, girasoles que
  miran hacia la luz, varas que se arquean por su peso, hojas basales en roseta y hojas del
  tallo según la especie.

**Cómo se ven.**
- Pétalos con forma (genoma de pétalo, como el de las hojas: silueta, margen, escotadura,
  ondas), con cuerpo y curvatura (taza, reflejo hacia atrás, ondulado), translúcidos a
  contraluz, con su textura (aterciopelado de la rosa, satinado del tulipán, papel de la
  amapola) y su dibujo (degradados, venas, guías de néctar, ojo central, bordes de otro color,
  manchas). Colores reales por especie y variedad, que convivan con mocha y latte.
- Que una flor de cerca se lea como esa especie, y un prado de lejos, como un prado.

**Variedad.** Al menos 30 especies, con sus variedades de color:
- de jardín: rosa, tulipán, girasol, dalia, peonía, iris, lirio, hortensia, lavanda,
  dedalera, lupino, boca de dragón, agapanto, cala, clavel, crisantemo, cosmos;
- silvestres: amapola, margarita, diente de león, campanula, aciano, trébol, flores de prado;
- chilenas: copihue (la flor nacional, colgante y cerosa), alstroemeria o lirio del campo,
  añañuca, topa-topa o capachito (Calceolaria), chagual (Puya, la gigante), azulillo;
- y lo que ya tiene flor (orquídea, espatifilo, anthurium, cerezo, cactus) con el motor nuevo.
- En maceta, en el suelo, en macizos y en prados mezclados.

## Rendimiento y cuidado

- Un prado puede tener miles de flores: instancias, niveles de detalle (de lejos una flor es
  una imagen; de cerca, pétalos con malla) y nada que se rehaga por cuadro.
- Presupuesto: la demo, el vivero y la landing bajo ~8 ms de CPU por cuadro en el M2.
- **Las reglas del encargo del 3D sobre el laptop valen aquí al pie de la letra**: navegador con
  GPU comprobada («Apple M2»), una sola sesión, about:blank después de cada medición, `nice -n
  10` para vite y pruebas, vitest con `--maxWorkers=2`, todo cerrado al terminar. Hay un
  vigilante que corta si el taller pesa demasiado.
- **Avisar cada flor lista**, como en la tanda B: commit propio y
  `telar mensaje Plants "Lista: <flor> (<función>) en 3D, rama <rama>. Ver: http://localhost:<puerto>/<página> · en 2D: … · <qué cambió>"`.
  El hilo Plants se lo pasa a Nico.

## Dónde se trabaja

- Repo `~/Life/nico/proyectos/plantas`, rama `main` (donde quedó la tanda B). Worktrees en
  `T` = `/private/tmp/claude-501/-Users-nico-Life/550c8f5d-242d-4a39-b330-fb6bbc1e5627/scratchpad/taller3d`,
  uno por rama (`T/<rama>`, con su `node_modules`). Si el tuyo no existe:
  `git -C ~/Life/nico/proyectos/plantas worktree add T/<rama> -b <rama> main` y
  `cp -cR ~/Life/nico/proyectos/plantas/node_modules T/<rama>/`.
- Notas en tu worktree, en `informes/2026-10-flores/<tu-nombre>/` (plan, informe o revisión,
  capturas comprimidas de menos de 3 MB), commiteadas con tu trabajo.
- Referencias nuevas en `referencias/` (las escriben los investigadores al comienzo).

## Las pistas

1. **Investigación** (tres agentes en paralelo, solo leen y escriben su archivo):
   - `referencias/flores-morfologia.md`: la flor y la inflorescencia como estructura
     (diagramas florales, verticilos, simetría, tipos de inflorescencia y su orden de apertura,
     filotaxis del capítulo), cómo crecen y abren (fenología, nutación, heliotropismo,
     cabeceo), y modelado procedural (ABOP cap. 4 y 5; Ijiri, Owada, Okabe e Igarashi 2005,
     «Floral diagrams and inflorescences»; Prusinkiewicz y otros 2007 sobre arquitectura de
     inflorescencias; Owens y otros 2016; Infinigen).
   - `referencias/flores-especies.md`: el catálogo de las especies de arriba, con partes,
     cuentas, tamaños, forma de pétalo, inflorescencia, colores reales en hex que convivan con
     Catppuccin y sus variedades, y fuentes con URL (botánica, viveros, patentes de plantas).
   - `referencias/flores-render.md`: cómo se dibujan flores creíbles en tiempo real (pétalos
     translúcidos, dispersión bajo la superficie aproximada, texturas aterciopeladas y
     satinadas, atlas de pétalos, instancias y niveles de detalle para prados; Ghost of
     Tsushima, Horizon, ejemplos de three.js, papers de render de pétalos).
2. **El motor de flores** (`f1-motor`, un agente y su revisor): el genoma del pétalo y de la
   flor, la geometría 3D con cuerpo, las inflorescencias, el tiempo (botón → flor → marchitez),
   el dibujo con translucidez y textura, los niveles de detalle, y la migración de lo que ya
   tiene flor (prado, orquídea, espatifilo, cerezo; los cactus si no se rompen). Escribe la
   sección de flores de `ARQUITECTURA-3D.md`: cómo se declara una especie de flor.
3. **Las especies** (dos pistas, una tras otra para cuidar la memoria, cada una con su revisor, sobre el motor ya fusionado
   en `main`): `f2-jardin` (las de jardín y de florista) y `f3-silvestres` (silvestres,
   chilenas y prados mezclados). Avisan cada flor lista.
4. **Fusión, integración y revisión final**: el vivero con una familia «flores», una sección de
   flores en la demo (un macizo o un prado que choque con el DOM), flores en la landing, el
   `README.md` al día; y una revisión con ojos nuevos contra los tres pedidos de Nico.
