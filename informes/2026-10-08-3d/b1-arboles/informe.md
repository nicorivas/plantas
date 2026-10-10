# b1-arboles: copas que pesan

Pista de árboles y coníferas de la tanda B, rama `b1-arboles`, del 8 al 10-oct-2026 (con dos
pausas el 8 por la carga del laptop; esta es la tercera tanda de trabajo, la que lo cierra).

**En una línea:** las copas de los 12 árboles con nombre, el sauce (nuevo), el árbol y el arbusto
por omisión y la conífera son ahora masas de **racimos de hojas** que siguen la pose de su rama en
el sombreador. Cubren de 1,5 a 4 veces más de la elipse de su copa que en la base, con un lado de
sol y uno de sombra legibles en los dos temas, y con penetración 0 y CPU dentro del presupuesto.

## Qué había al empezar

El intento anterior dejó dos commits «en curso» (`38b9e11`, `fb40217`) con el diseño completo y
sin probar: racimos (`species/twigs.ts`, `render3d/clusters.ts`), sondas por racimo, arquitectura
por especie en `trees.ts` y la conífera en verticilos 3D. En el índice del worktree había además
una vuelta atrás a medias (a las 19:43 del 10-oct, de origen desconocido) que dejaba los archivos
nuevos pero devolvía `tree.ts`, `trees.ts`, `conifer.ts`, `garden.ts`, etc. a la base: los racimos
quedaban sin conectar. **Conservé los commits** (compilaba, las 365 pruebas pasaban y en el
navegador ya se veía mucho mejor que la base) y descarté el índice; lo guardé como parche en el
scratchpad por si acaso (no tenía nada que no estuviera en los commits). Fusioné `main` para traer
el encargo al día.

## Qué hice

1. **Los racimos** (del intento anterior, revisados y probados). Una ramita con 5 a 9 hojas que
   viaja rígida con la pose de su nodo: no se simula (0,29 µs por hoja y paso ahorrados), se mece
   con su rama. Cada racimo cabe en una esfera de radio R alrededor de su nodo y R es la holgura de
   colisión del nodo en el doblado: ninguna hoja del racimo puede entrar en un sólido aunque la rama
   se mueva. Al crecer, R se achica al espacio libre; si el racimo quedaría de menos de la mitad,
   no se pone. Se dibujan como una malla de instancias aparte con el material de las hojas y un
   paso más en el vértice (`patchRig`: la unión, la punta y la normal salen de `nodePos`/`nodeRot`),
   así que no cuestan CPU por cuadro. Cuántos: los que faltan para que el área de hojas sea
   `fullness` veces la elipse de la copa, en las puntas y los nodos de la periferia (adentro llega
   poca luz). Solo los dibuja el 3D; el 2D sigue con sus hojas sueltas.
2. **Latte tenía la copa plana** (contraste por cuadrante 1,10 en el roble, peor que la base).
   Dos causas: los verdes de la paleta latte están mezclados con el fondo claro, así que el «verde
   de la sombra» (índice 3) era el más pastel y el «del sol» (2) un oliva que hacía manchas caqui;
   y el cielo blanco llenaba la sombra mientras el lado del sol ya saturaba el verde. Arreglo:
   `crownGreens(p)` y `crownShade(p)` en `tree.ts` dan los verdes con sus papeles en cualquier tema
   (en mocha, los de la paleta tal cual; en latte la sombra es el verde llevado hacia la tinta), y
   los racimos del lado de la sombra reciben menos cielo (`sideK`, 0,5 en latte y 0,25 en mocha).
   El roble pasa de 1,10 a 1,28–1,32 en latte.
3. **El haya eran persianas**: los pisos horizontales con las hojas en dos filas se ven de canto
   desde el frente. Los incliné hacia quien mira (0,55 a 1,15 de z por 1 de arriba): siguen siendo
   pisos, pero muestran sus hojas.
4. **Trazos peludos** (lo que vio el orquestador en el arce). Muchas hojas de racimo quedaban de
   canto y se leían como rayas. `faceViewer` gira cada hoja sobre su nervio (la punta no cambia) lo
   mínimo para que |n·z| ≥ 0,42, del lado que ya mostraba. Y por omisión los racimos llevan menos
   hojas y del tamaño de las sueltas (de 6–11 al 85 % a 5–9 al 100 %): el arce pasa de 11.100 a
   7.300 hojas de racimo y cubre 68 % en vez de 64 %. Ramitas más cortas y pecíolos más abiertos
   (1,1 hojas de largo, 42–72°) para que el racimo sea una nube y no una pluma.
5. **El sauce** (preset nuevo, `willow`): cortinas. Cada racimo es una ramita de 5,5 largos de hoja
   que cuelga a plomo con 16–24 hojas en espiral; menos ramas de armazón (`density` 0,9), más finas
   (Leonardo 2,7) y corteza de surcos.
6. **La conífera** (`conifer()`): ya estaba en verticilos de cuatro o cinco ramas en 3D con
   ramillas en espina de pescado; le di pinceles 1,5 veces más largos, más copa (`fullness` 6) y
   agujas llevadas hacia el verde de la sombra. De peine turquesa a abeto oscuro.
7. **El gigante**: pinceles 1,6 veces más grandes en la secuoya (con el tope de 45.000 hojas de
   racimo por planta, solo con hojas más grandes se llenaba). **Los 6 px del tronco dentro de un
   sólido eran de la medida, no del árbol**: `tubos-en-solidos.js` trata el radio del nodo como una
   esfera, y el nodo en cuestión está 42 px sobre el suelo con radio 48. Pero lo que se dibuja es un
   anillo perpendicular al tramo, y en un tronco vertical ese anillo es horizontal: no baja al
   suelo. Con `medir/anillos.js` (16 puntos de cada anillo contra cada prisma) da 0 en el gigante
   (secuoya y fresno), la demo, la landing y `flota.html`.
8. **CPU y medidas.** `DEPTH_ATTRACTORS` (que el intento anterior subió a 1,5) vuelve a 0: sumaba
   23 % de nodos (física) sin más fondo en la copa (|z − z_copa| medio igual). Las sondas de los
   racimos pasan al modelo (`twigs.ts`, sin three.js) con poda por esfera: `penetration()` en la
   demo costaba 106 ms con los racimos; ahora 29 (la base, 22).
9. `comparar.html` (del intento anterior): roble, arce, abedul y piñonero en 2D y 3D lado a lado
   por omisión, y `?especies=…`, `?lados=3d,3d&opts2=…` para variantes.

Antes de que hubiera racimos, el intento anterior también dejó: `sag` con el giro acumulado
acotado (la araucaria daba vueltas de carnero), tonos de la copa por dónde está la hoja
(`crownTones`: amarillo del lado del sol, oscuro adentro) en vez de al azar, y la arquitectura por
especie (abedul de ramitas colgantes, piñonero en sombrilla, ciprés columnar, araucaria en
verticilos de cinco con cuerdas de escamas vueltas hacia arriba, eucalipto de manojos colgantes).

## Decisiones y su porqué

- **Racimos rígidos y no más hojas simuladas.** Llenar el roble con hojas sueltas pedía ~3 veces
  las hojas: +1,5 ms de física por árbol. Un racimo cuesta 0 en la CPU por cuadro y su esfera hace
  imposible que una hoja suya entre en un sólido (`test/racimos.test.ts`: con viento y una tarjeta
  que baja sobre la copa, 0). El precio: las hojas de un racimo no tiemblan una por una ni caen;
  las que caen y responden al puntero siguen siendo las sueltas.
- **El 2D no dibuja racimos.** Es el respaldo, y dibujarlos costaría lo que el 3D se ahorra. La
  comparación 2D/3D muestra, entonces, el 2D tal como queda.
- **El mínimo de cara hacia quien mira (0,42) es una trampa útil**, como la normal de Horizon Zero
  Dawn que nunca mira hacia atrás: en un árbol real hay hojas de canto, pero aquí, con hojas de 8 a
  15 px y miles de racimos, las de canto se leían como pelo.
- **No toqué el renderizador** (luz, atlas, alfa). Lo de los racimos que es sombreador va en su
  propio parche (`patchRig`), sobre el material de las hojas.

## Qué tomé de cada referencia

- **SpeedTree** (`referencias/render-3d.md` §2): el racimo como unidad (una ramita con sus hojas,
  instanciada) y la «Puffiness» → los racimos llevan algo más de redondez de copa que las sueltas
  (`round + 0,08`).
- **Horizon Zero Dawn** (§2): nunca normales de espaldas a la cámara → `faceViewer` en la geometría.
- **Reeves y Blau 1985** (§3, ya en la base): menos cielo en el interior; le sumé menos cielo del
  lado de la sombra.
- **Runions 2007** y la regla de Leonardo (`arquitectura-3d.md` §4 y `arboles-y-tallos.md`): la
  colonización ya era 3D; Leonardo con exponente alto en el sauce, porque las cortinas tienen
  cientos de puntas.
- **Verticilos y espina de pescado** (`arquitectura-3d.md` §5, Honda): la conífera y la araucaria.
- **Mosaico de hojas** (§3): las hojas de un racimo en dos filas en un plano que mira afuera y
  arriba (`spray`), para que el racimo se lea como una mancha y no como un erizo.
- **Fotos:** no medí la cobertura de fotos reales (no tenía fotos de frente con su elipse). La meta
  del plan, ≥ 70 % en roble y arce, sale de mirar copas de verano: se cumple en el roble (70–74 %)
  y casi en el arce (64–69 %).

## Medidas

M2 con la GPU real (`ANGLE Metal Renderer: Apple M2`), 1440 × 900 a DPR 1, carga 3–5 por otros
procesos. Cobertura y luz con `medir/copas.py` (la regla de `revision-base/medir/copa.py` y
`cuadrantes.py`, con la elipse de cada copa sacada del jardín por `medir/copas.js`). Luz = media de
luminancia arriba a la izquierda sobre abajo a la derecha.

**Cobertura de la copa y luz, `comparar.html` (semilla 11, la misma planta en 2D y 3D):**

| | Roble | Arce | Abedul | Piñonero |
|---|---|---|---|---|
| mocha, 2D | 54 % · ×1,11 | 50 % · ×1,09 | 28 % · ×1,08 | 36 % · ×1,11 |
| mocha, 3D | **70 % · ×1,49** | **69 % · ×1,59** | **50 % · ×1,54** | **58 % · ×1,75** |
| latte, 2D | 44 % · ×1,09 | 42 % · ×1,08 | 12 % · ×1,08 | 31 % · ×1,13 |
| latte, 3D | **68 % · ×1,29** | **65 % · ×1,30** | **40 % · ×1,40** | **58 % · ×1,54** |

La base (revisión) tenía el roble en 48 % (mocha) y 44 % (latte), luz ×1,35 y ×1,22.

**Antes y después en 3D, `lab.html` (roble, abedul, piñonero, haya; mocha / latte):** base 49/45,
19/8, 26/24, 27/18 % → ahora 73/71, 47/37, 52/54, 69/65 %. El resto (mocha, `comparar.html`):
quillay 67 %, peumo 69 %, plátano 73 %, olivo 79 %, araucaria 64 %, ciprés 52–74 %, sauce 53 %,
abeto 58 %, árbol por omisión 60–70 %, arbusto 48 %.

**CPU y GPU** (ms, mediana / p90, 4 s; penetración cada 4 cuadros, quieta o con scroll de ida y
vuelta; `revision-base/medir/muestra-scroll.js`):

| Página | CPU | GPU | Penetración | Base (revisión) CPU |
|---|---|---|---|---|
| Demo | 2,5 / 4,1 | 3,1 / 7,5 | 0 | 2,9 / 4,9 |
| Demo, scroll 1.200 | 4,0 / 5,6 | 4,6 / 10,4 | 0 | 4,0–4,3 / 7,5–8,9 |
| Vivero | 2,3 / 4,9 | 2,2 / 4,5 | 0 | 1,5 / 3,0 |
| Landing, scroll 2.500 | 1,1 / 1,9 | 3,3 / 5,2 | 0 | 1,2 / 2,0 |
| Gigante (secuoya), scroll 2.500 | 2,8 / 3,5 | 2,6 / 5,6 | 0 | 3,1 / 5,8 |
| Gigante (fresno), scroll 2.500 | 1,5 / 4,2 | 3,9 / 6,9 | 0 | — |
| `flota.html` | 3,0 / 5,7 | 4,4 / 7,4 | 0 | 2,0 / 2,5 |
| `comparar.html` (solo 3D, 4 árboles) | 3,2 / 5,5 | 3,3 / 6,9 | 0 | — |
| ídem sin racimos | 3,4 / 5,9 | 2,5 / 5,7 | 0 | — |

- **Los racimos cuestan poco en la GPU**: 30.500 hojas de racimo en los cuatro árboles de
  `comparar.html` suman 0,8 ms. Un árbol solo marca 3,2–3,7 ms tenga 6.000 o 45.000 hojas de
  racimo: domina lo fijo del lienzo (la revisión lo desarmó). Con el 2D y el 3D juntos la página
  marca 10 ms de GPU; eso es el lienzo 2D a pantalla completa compitiendo, no los racimos.
- **La CPU**: la demo tiene 1,5 % más nodos que la base (10.456 contra 10.296), casi todos de la
  conífera, que además pasó a 3D (doblado de dos grados): la física por paso sube de 2,1 a 2,2 ms
  (medido hoy, base y rama, quieta). Con scroll queda como en la base (p90 5,6; la revisión midió
  7,5–8,9 con otra carga).
- **`penetration()` en la demo**: 29 ms (base 22; sin la poda por esfera, 106).
- No medí a DPR 2.
- La landing marcó 2 px de penetración en una corrida, y la base (el vite de Nico, `main`) 2,3 px
  en la misma página, antes de que se cayera ese servidor; en la corrida final, 0. No es de los
  árboles (no lo investigué más).

## Antes y después

`capturas/`:
- `lab-antes-despues.jpg`: arriba la base, abajo ahora; roble, abedul, piñonero y haya, mocha y latte.
- `comparar-2d-3d.jpg`: `comparar.html` en los dos temas: el 2D y el 3D de cada árbol.
- `especies-3d.jpg`: haya, ciprés, araucaria, sauce, quillay, peumo, plátano y olivo en 3D, los dos temas.
- `conifera-sauce-arce.jpg`: el abeto (mocha, latte), el sauce (mocha, latte) y el arce antes y
  después de las hojas de cara (mocha).
- `gigante.jpg`: la copa de la secuoya antes y después de los pinceles grandes.

## Avisos a Nico

Avisé por `telar mensaje Plants` cada planta lista: roble, haya, quillay, peumo, plátano, olivo,
piñonero, araucaria, abeto, sauce, ciprés, árbol por omisión, abedul, arce y arbusto. **Los dos
últimos, secuoya y fresno de montaña, quedaron retenidos** por el tope de 6 mensajes seguidos entre
hilos sin que hable la persona (`telar mensaje --soltar 20261010201555-b69a8fa5` y
`--soltar 20261010201557-16ad53e5`). Debí juntar los avisos en menos mensajes.

## Archivos ajenos que toqué (ediciones mínimas)

- `src/garden.ts`: `stats().clusterLeaves` y `penetration()` mide las sondas de los racimos
  (`clusterProbes(v, probe, S)`, de `species/twigs.ts`).
- `src/plant.ts`: tres líneas, la holgura de colisión de cada nodo con racimo.
- `src/skeleton.ts`: el tipo `ClusterSet` y el campo opcional `Skeleton.clusters`.
- `src/render3d/plant3d.ts`: el gancho de los racimos (`clusterMesh`) va aquí, junto a las hojas,
  y no en `leaves3d.ts` como decía la tabla: ahí se arman la malla y sus uniformes.
- `src/index.ts`: `willow` y `type ClusterOptions`.
- `test/tres-d.test.ts`: la prueba de «ramas que vienen hacia quien mira» no cuenta las ramitas que
  cuelgan a plomo (el abedul).

## Pruebas

`test/racimos.test.ts` (9): las hojas de un racimo caben en su esfera; el racimo se achica al
espacio libre o no se pone; el radio libre contra prismas y tarjetas que flotan; roble, haya y
piñonero con racimos fuera de los sólidos en reposo; con viento y una tarjeta que baja, ninguna hoja
de racimo entra (y la poda por esfera no esconde nada); las instancias; el parche del vértice;
`faceViewer`; los verdes por tema. `test/zz-sonda.test.ts` es la sonda para afinar (cuánta hoja
lleva cada copa); corre solo con `SONDA=1`. `npm test`: 373 en verde y 1 omitida (la sonda);
`npm run check` en verde.

## Pendientes

- **El sauce en latte** se ve ralo y con las ramas de armazón a la vista; en mocha se lee bien.
- **Lo blanco del lado del sol en el arce de otoño** (mocha): los naranjos saturan a crema con el
  sol 1,9×. Es tono de la luz (tanda C) o un tope por racimo; no lo toqué.
- **El borde de las hojas chicas** de los racimos (8–12 px) parpadea y se ve peludo en hojas
  lobuladas: el alfa del nivel 0 del atlas a esos tamaños. Tanda C.
- El piñonero, la araucaria y el abeto quedan turquesa en latte: las agujas de la paleta.
- El ciprés es una columna con bultos, sin la punta de llama, y con el pie desnudo unos 40 px (la
  holgura de los racimos contra el suelo).
- `ARQUITECTURA-3D.md` no dice nada de los racimos: falta una fila en §3 (`skeleton.clusters`,
  `species/twigs.ts`) y una línea en §4 (la malla de racimos, dos llamadas de dibujo más por
  árbol). Lo dejé a la integración para no chocar con las otras pistas.
- No probé el puntero a mano ni la GPU a DPR 2. Las hojas de los racimos no responden al puntero
  (se mueven con su rama) ni caen.
