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
