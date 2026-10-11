# La tabla de árboles y su calibración (11-oct-2026)

Nico: «¿no hay una base de datos y forma de formalizar la forma en que crecen las ramas de
distintos árboles?». Hay cuatro niveles, de lo cualitativo a lo medido: los 23 modelos
arquitectónicos de Hallé y Oldeman; los parámetros por especie de Weber y Penn (1995); los
simuladores calibrados con mediciones (AMAPsim) y su formato de datos (MTG); y árboles reales
escaneados con láser y reconstruidos como cilindros (QSM). Nico: «dale con la tabla, y luego 2»
(calibrar contra árboles escaneados).

## 1. La tabla

`src/species/tree-table.ts`, legible en `referencias/tabla-de-arboles.md` (se genera con
`TABLA=referencias/tabla-de-arboles.md npx vitest run test/zz-tabla.test.ts`).

- **El registro.** Uno por especie, dieciséis en total: los trece árboles con nombre de antes,
  más el arce japonés, el cerezo y el abeto, que el vivero plantaba con opciones sueltas.
- **La arquitectura.** El modelo de Hallé y Oldeman, el tronco (monopódico o simpódico), los ejes
  (ortótropos, plagiótropos o mixtos), el crecimiento (rítmico o continuo), la flor (terminal o
  lateral), la forma adulta (excurrente o decurrente) y las ramas por piso.
- **La forma.** Lo que mueve el generador: copa, fuste, ángulos, niveles, giro entre ramas,
  caída, vuelta de las puntas, zigzag, ramitas colgantes, esbeltez, Leonardo y torsión.
- **Lo del dibujo.** Corteza, hoja, racimos, colores y movimiento.
- **De dónde sale cada valor.** Se marca como medido, de la literatura para la especie, de la
  literatura para el género, o estimado, con la cita o la nota.
- **Lo que mueve el generador.** `trees.ts` arma los árboles desde la tabla (`fromTable`). De la
  arquitectura, el generador solo usa la forma adulta y las ramas por piso; lo demás documenta.

Comprobado: los dieciséis árboles salen idénticos a como eran (`test/zz-huella.test.ts`, la huella
del esqueleto con una semilla fija, antes y después), y el arce, el cerezo y el abeto de la tabla
son los que plantaba el vivero (`test/tabla-de-arboles.test.ts`, que además pide que cada valor
diga de dónde sale y que la arquitectura sea coherente con su modelo).

**Los modelos.** Salen de Hallé, Oldeman y Tomlinson 1978 (*Tropical Trees and Forests*), cuyo
original escaneado está en IRD Horizon; se leyeron sus listas de especies por modelo.

| Especie | Modelo | Cómo se sabe |
|---|---|---|
| Roble | Rauh | género: p. 227, «probablemente la mayoría de las especies de Quercus» |
| Pino piñonero | Rauh | género: p. 226, «la mayoría de las especies de Pinus» |
| Araucaria (*A. araucana*) | **Rauh** | especie: p. 226. El género suele ser Massart (*A. heterophylla*); antes la tabla decía Massart |
| Haya | Troll | especie: p. 250; Letort y otros |
| Secuoya costera | Massart | especie: p. 198, «cuán cerca está de Rauh» |
| Fresno de montaña (*E. regnans*) | Attims | especie, tentativo: p. 230 |
| Arce japonés | Rauh | género: p. 226 (*Acer pseudoplatanus*, *A. rubrum*) |
| Cerezo | Troll | género, en conflicto: Prusinkiewicz y Remphrey lo ponen en Troll; Hallé no asigna *Prunus* |
| Abeto | Massart | especie: p. 198; Taugourdeau y otros 2011 |
| Abedul, olivo, ciprés, quillay, peumo, plátano, sauce | sin dato | ver las notas de cada uno en la tabla |

Un árbol templado sigue su modelo solo de joven; de adulto lo reitera desde yemas dormidas
(Hallé y otros, p. 226: «casi imposible encontrar un fresno, roble o arce que siga exacto el modelo»).

## 2. La calibración contra árboles escaneados

**Los datos.** Árboles reales escaneados con láser terrestre y reconstruidos como cilindros con
TreeQSM, con su topología completa (el padre de cada cilindro, la rama y su orden). Licencia CC-BY 4.0.
- **Roble:** 19 *Quercus robur* vivos de Wytham Woods (Calders y otros 2022,
  https://zenodo.org/records/7307956). Del zip de 39 GB se sacaron solo los 19 más chicos, una
  corrida por árbol, unos 160 MB, por rangos (`rget.py`, aquí: una solicitud por archivo; `rzip.py`
  lista el zip). Se dejó fuera el árbol 225, quebrado: 10,9 m de alto con un DAP de 0,66 m y solo 9
  ramas madre.
- **Haya:** 15 *Fagus sylvatica* de Bélgica (Demol y otros 2021, https://zenodo.org/records/4557401),
  3 MB.

Ninguna de las otras especies de la tabla tiene datos así: no se encontraron para olivo,
araucaria, ciprés, secuoya, *E. regnans*, piñonero ni sauce. BioDiv-3DTrees tiene miles de hayas,
pero en un archivo de 108 GB; TreeML-Data tiene arces y plátanos de calle de Múnich.

**La medición.** La misma para los dos lados, con el mismo código: `test/medidas-arbol.ts`.
- **De cilindros a puntos.** Los cilindros se convierten en un árbol de puntos con `qsm_a_json.py`.
  El primer cilindro de cada rama agrega el punto donde nace de verdad, a lo largo de su madre: sin
  él, las ramas de los robles daban 160°.
- **Las medidas.** No tienen unidades:
  - el ancho de la copa y el fuste, en fracción del alto;
  - el ángulo de las ramas madre con el tronco, abajo y arriba (sobre las de al menos un décimo
    del alto, porque los brotes chicos del tronco de los robles son ruido);
  - el giro entre ramas madre seguidas;
  - cuánto suben o bajan sus puntas;
  - la dominancia del tronco en sus horquetas;
  - el ángulo y el largo relativo del segundo orden;
  - la forma del perfil de largos;
  - el exponente de Leonardo y la esbeltez.
- **De nuestro lado,** cada árbol se mide con cinco semillas.

**Lo que se calibra y lo que no.** Los árboles medidos crecieron en bosque o en arboleda, y los
nuestros son de jardín, crecidos solos. Por eso no se calibra lo que depende de dónde creció el
árbol: el ancho de la copa, el fuste, la esbeltez y el largo de las ramas. Las hayas de bosque
tienen la copa de 0,19 del alto y el tronco 68 veces más alto que grueso. Sí se calibra lo que es
de la especie: los ángulos, el giro, las puntas, la dominancia, el segundo orden y la forma del
perfil de largos (no su tamaño). El exponente de Leonardo medido (3,2 en el roble, 3,5 en la haya)
no se usa: TreeQSM engorda las ramas finas, y la literatura da de 1,8 a 2,3.

**La búsqueda.** Una grilla sobre los ángulos (abajo, arriba), la caída, la vuelta de las puntas y
el giro entre ramas, con su refinamiento alrededor de la mejor (`test/zz-calibrar.test.ts`,
`CALIB_BUSCAR=1`), que minimiza la distancia a las medianas de los árboles reales.

| Roble | Real (mediana, cuartiles) | Antes | Calibrado |
|---|---|---|---|
| Ángulo de las ramas madre, abajo | 67° (58–73) | 40° | 64° |
| Ángulo, arriba | 81° (67–91) | 71° | 69° |
| Giro entre ramas seguidas | 92° (82–105) | 130° | 85° |
| Elevación de las puntas | +19° (16–37) | −26° | +17° |
| Dominancia del tronco | 1,99 (1,64–2,30) | 1,40 | 1,83 |
| Segundo orden: ángulo | 71° (66–78) | 84° | 80° |
| Segundo orden: largo sobre la madre | 0,15 (0,13–0,19) | 0,31 | 0,27 |
| Perfil de largos, bajo y alto sobre el medio | 0,86 y 0,99 | 0,99 y 0,45 | 0,94 y 0,58 |
| Distancia total | | 34,9 | 5,9 |

| Haya | Real (mediana, cuartiles) | Antes | Calibrado |
|---|---|---|---|
| Ángulo de las ramas madre, abajo | 65° (19–86) | 62° | 67° |
| Ángulo, arriba | 42° (33–57) | 44° | 49° |
| Giro entre ramas seguidas | 97° (72–109) | 131° | 93° |
| Elevación de las puntas | +23° (20–42) | −7° | +12° |
| Dominancia del tronco | 1,75 (1,41–2,07) | 1,35 | 1,39 |
| Segundo orden: ángulo | 55° (49–59) | 83° | 78° |
| Segundo orden: largo sobre la madre | 0,28 (0,25–0,31) | 0,36 | 0,41 |
| Distancia total | | 19,4 | 8,4 |

**Los valores nuevos**, marcados como medidos en la tabla, con lo que daban antes (desde la parte 3
ya no son los del roble y la haya que dibuja la librería, sino los de su forma de bosque, y se
volvieron a calibrar con el ancho de bosque):

| | Roble | Haya |
|---|---|---|
| Ángulos | 92° y 65° (antes 66° y 24°) | 85° y 50° (antes 70° y 40°) |
| Caída por peso | 0 (antes 0,75) | 0 (antes 0,55) |
| Vuelta de las puntas | 1,45 (antes 0,65) | 1,45 (antes 0,4) |
| Giro | 90° (antes 137,5°) | 90° (antes 137,5°) |

**Lo que falta, honestamente:**
- **Parámetros en el borde.** La vuelta de las puntas quedó en el borde de la búsqueda (1,45). En
  la haya las puntas suben 12°, contra 23° en las medidas.
- **El segundo orden.** Ningún parámetro de hoy lo mueve: lo decide la colonización. Sale más
  abierto y más largo que el real, en los dos árboles.
- **La dominancia de la haya** queda baja: el tronco no domina tanto como en las de bosque.
- **El ángulo de las ramas.** El parámetro `angles` no es el ángulo que da el árbol: el peso y la
  colonización lo cambian después. Por eso se busca el valor que da la medida, y no se copia la
  medida.
- **Robles de arboleda.** Uno solitario de parque tiene las ramas bajas más largas y caídas (la S
  que tenía antes el nuestro). Si se quiere esa S, la tabla guarda los valores de antes. *Esto
  quedó corto: ver la parte 3.*

Penetración 0 en el vivero, la demo y `comparar.html`; vistos desde arriba, el roble y la haya
siguen redondos (fondo / ancho 0,90). `capturas/roble-antes-y-despues.jpg` y
`capturas/haya-antes-y-despues.jpg`: arriba, antes; abajo, calibrado (laboratorio, tres semillas,
con la vista de costado). `medidas/`: la comparación de los árboles calibrados contra los reales.

**Para repetirlo:**

    python3 informes/2026-10-11-tabla-de-arboles/rzip.py <url del zip> list > lista.txt
    python3 informes/2026-10-11-tabla-de-arboles/rget.py <url del zip> <carpeta> <nombres dentro del zip>
    python3 informes/2026-10-11-tabla-de-arboles/qsm_a_json.py <roble.json> <archivos .mat>
    CALIB=<carpeta> CALIB_ARBOL=oak CALIB_DATOS=<roble.json> [CALIB_HABITO=forest] [CALIB_BUSCAR=1] npx vitest run test/zz-calibrar.test.ts

## 3. Solitario y de bosque (11-oct, tarde)

Nico, con una foto de un roble de campo al lado del nuestro: «el roble es muy circular… pero los
robles no se parecen a eso. ¿Qué está pasando?». Era una pelota en un palo.

**El error fue de criterio, y fue mío.** La calibración de la parte 2 llevó al roble del vivero los
ángulos de robles de arboleda: ramas madre que suben y casi no caen. La forma de un árbol depende de
dónde crece (Hallé y otros): en bosque compite por luz, y sale angosto, alto y de ramas que suben; solo,
en un parque o un potrero, el tronco es corto y grueso, se abre bajo en tres a cinco ramas gruesas, y
cada una arma su propia copa (la reiteración: el adulto repite su modelo desde las ramas gruesas). El
generador, además, llenaba una sola envolvente pareja, sin copas dentro de la copa, y con un tronco
delgado y un líder. Nico: «sí, dale con 1 y 2».

**1. La tabla separa la forma por ambiente.**
- **Solitario y bosque.** `form` es la del árbol que crece solo, la que dibuja la librería. `forest`,
  si está, guarda lo que cambia en el de bosque, con su fuente. `fromTable(id, "forest")` lo arma.
  `optionsFrom(r, habit)` y `formOf(r, habit)` hacen lo mismo con las opciones.
- **Lo medido va a bosque.** Lo de Wytham va a la forma de bosque del roble, y lo de Demol a la de la
  haya.
- **Se volvió a calibrar con las proporciones de bosque.** La forma de bosque trae también lo que la
  parte 2 no calibraba, por depender del ambiente: el ancho de la copa, la esbeltez y, en la haya,
  el fuste. Con ese ancho, los ángulos de antes se alejaban de lo medido (en el roble, el error subía
  de 5,9 a 14,7). La misma búsqueda, con las proporciones de bosque, da:

| De bosque | Ángulos | Caída | Vuelta | Giro | Error (antes → ahora) |
|---|---|---|---|---|---|
| Roble (ancho 172 px por 360, esbeltez 33) | 63° y 80° | 0,37 | 0,45 | 90° | 14,7 → 7,2 |
| Haya (ancho 106 px por 380, fuste 0,46, esbeltez 68) | 55° y 50° | 0,62 | 1,45 | 110° | 10,0 → 9,5 |

  Lo que sigue lejos: en el roble, el fuste medido sale de 0,27 (real 0,16) y el segundo orden, largo;
  en la haya, las puntas suben 51° (real 23°). `medidas/calib-*-forest.txt`.
- **La haya solitaria vuelve a ser la de antes de calibrar** (ángulos 70° y 40°, caída 0,55, vuelta
  0,4): la huella con semilla fija sale idéntica a la de antes de la parte 2.
- **El roble solitario.** Copa extendida y más ancha que alta (470 px por 360), fuste 0,2, esbeltez 16
  (estimada: uno de campo de 20 m y 1,2 m de diámetro da 17), cuatro ramas madre bajas casi
  horizontales que caen y vuelven (la S), y el tronco abierto bajo en cuatro horquetas, a 22–55° de la
  vertical, con reiteración 0,6. Medido contra los robles de Wytham, queda lejos a propósito: ancho
  0,90 del alto contra 0,31 (`medidas/calib-oak-open.txt`).

**2. Reiteración en el generador** (`src/species/architecture.ts`; opciones de `tree()`: `forks`,
`forkAngle`, `trunkTop`, `reiteration`).
- **Cúpulas.** Cada horqueta de un decurrente, y cada rama madre larga, deja una cúpula en su punta:
  un elipsoide aplastado abajo, un poco afuera y arriba de la punta. `reiteration` es la parte de los
  atractores de la copa que va a las cúpulas (repartidos por su tamaño); el resto llena la copa
  entera, que cubre los huecos. Con 0 no hay cúpulas y el árbol crece como antes.
- **Hacia el borde de la copa.** Las horquetas que reiteran apuntan al borde de la copa (una elipse de
  costado) y se quedan a dos tercios. La que sube derecho llega más alto, y las abiertas, más afuera y
  más abajo, así que las cúpulas juntas dibujan una copa redonda de bultos. Con el mismo alto para
  todas, salía una caja de techo plano. La primera sube más derecho (sin ella, el centro quedaba
  hueco y de costado se veía un corazón), y el giro entre ellas es más disparejo (parejas, desde
  arriba, eran un trébol).
- **Lo que una rama sube al crecer**, ahora en fracción del árbol pasados los 600 px. Medido en px, el
  roble de 6 m del vivero curvaba sus ramas gruesas el doble que uno de 3 m y las paraba en V. Hasta
  600 px queda como era.
- **Tamaños del vivero**, en el roble solitario (estimados): 1 m con líder y 55 cm de copa (de joven
  todavía sigue su modelo); 3 m que empieza a abrirse (2,4 m de copa, tres horquetas); 6 m con copa de
  copas de 5,6 m.

**Comprobado.**
- **Pruebas.** Las 693 pasan, con dos nuevas: que cada valor de bosque diga de dónde sale, y que el
  roble solitario sea más de 1,6 veces más ancho que el de arboleda.
- **Los demás árboles.** A su tamaño por omisión, la huella de los otros catorce no cambió. Los de
  más de 600 px sí cambian, por lo que sube una rama al crecer. Son la secuoya y el fresno de
  `gigante.html`, de 2.400 px: la secuoya sale algo más llena y de ramas más horizontales
  (`capturas/secuoya-gigante-antes-y-despues.jpg`, a la izquierda antes); el fresno casi no cambia.
  Penetración 0 en los dos.
- **Penetración 0** en el vivero (1, 3 y 6 m), la demo, `comparar.html` y el laboratorio.
- **Tiempo.** El roble solitario tarda 59 ms en crecer a 360 px y 182 ms a 6 m, contra 27 y 142 del
  de arboleda con el mismo ancho, con casi los mismos nodos y hojas.
- **Capturas.** `capturas/roble-solitario-y-de-arboleda.jpg`: arriba, solitario; abajo, de arboleda
  (laboratorio, tres semillas; `lab.html?especie=oak&habito=forest`).
  `capturas/roble-6m-frente-costado-arriba.jpg`: el de 6 m del vivero, de frente, girado 90° y
  desde arriba.
