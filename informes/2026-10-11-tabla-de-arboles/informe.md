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

**Los valores nuevos**, marcados como medidos en la tabla, con lo que daban antes:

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
  que tenía antes el nuestro). Si se quiere esa S, la tabla guarda los valores de antes.

Penetración 0 en el vivero, la demo y `comparar.html`; vistos desde arriba, el roble y la haya
siguen redondos (fondo / ancho 0,90). `capturas/roble-antes-y-despues.jpg` y
`capturas/haya-antes-y-despues.jpg`: arriba, antes; abajo, calibrado (laboratorio, tres semillas,
con la vista de costado). `medidas/`: la comparación de los árboles calibrados contra los reales.

**Para repetirlo:**

    python3 informes/2026-10-11-tabla-de-arboles/rzip.py <url del zip> list > lista.txt
    python3 informes/2026-10-11-tabla-de-arboles/rget.py <url del zip> <carpeta> <nombres dentro del zip>
    python3 informes/2026-10-11-tabla-de-arboles/qsm_a_json.py <roble.json> <archivos .mat>
    CALIB=<carpeta> CALIB_ARBOL=oak CALIB_DATOS=<roble.json> [CALIB_BUSCAR=1] npx vitest run test/zz-calibrar.test.ts
