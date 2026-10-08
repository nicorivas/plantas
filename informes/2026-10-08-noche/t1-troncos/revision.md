# t1-troncos: revisión

Revisé la rama `t1-troncos` (commit `282ca74`) en el navegador (puerto 5301, sesión
`t1-troncos-revision`), en Mocha y en Latte, a 1440 × 900 y a 390 × 844. Comparé con `main`
servido aparte (puerto 5399). Mi commit es `9ae06d3`, en la misma rama. Las capturas están en
`notas/t1-troncos/revision/`.

## Veredicto

La pista cumple lo principal. Comparados con `main`, los árboles ganaron arquitectura: fuste
limpio, ramas madre, horquetas, conífera excurrente, corteza por especie y doce árboles con
nombre. El gigante funciona en escritorio y se mantiene en presupuesto. Pero encontré cuatro
defectos que se ven: uno en el pie del gigante, uno en la base de los troncos, uno en el ramaje
y uno en la página del gigante en el teléfono. Los arreglé los cuatro. El ramaje mejoró, pero
todavía no se ve como una copa real.

## Lo que encontré y arreglé

1. **El pie de la secuoya tenía un hueco** (`foot-zoom.png`, `foot2.png`). La aleta izquierda
   quedaba despegada del tronco, como una cuchilla, con fondo entre la aleta y el tronco.
   Causa: cada capa de corteza se rellena con la regla no nula, y las aletas del lado izquierdo
   giraban al revés que el polígono del ensanche. Donde se solapaban, el relleno se anulaba y
   el ensanche desaparecía. Arreglo: `bark.ts` invierte todo polígono de giro negativo al
   agregarlo. Prueba nueva en `test/trees.test.ts`, que falla sin el arreglo.
2. **El remate redondo del tronco asomaba bajo el suelo**, sobre el div (el informe decía que
   ya no pasaba). Un tronco de 100 px dibujaba medio círculo de unos 40 px dentro del suelo, y
   algunas marcas de corteza del pie bajaban hasta 60 px. Lo causaban la línea de largo cero
   que se trazaba en la base y el remate del segmento siguiente. Arreglo: en `canvas.ts`, el
   trazo y la corteza de los árboles con corteza se recortan en la línea del suelo (un `clip`
   por planta, un semiplano). Las especies sin corteza no cambian. Ahora se ve bien en los dos
   temas (`foot3.png`).
3. **La copa seguía siendo un peine**, en el roble, el peumo, el quillay y la haya. Con
   `clothed: 8` se ve el esqueleto (`exp.png`, fila 2): las laterales de cada rama madre cruzan
   derechas y paralelas hasta la cáscara, sin ramificarse. La pista había bajado la influencia
   de 8 a 4 pasos y subido el consumo de 1,4 a 1,7, y además dejaba la copa casi vacía por
   dentro (descartaba el 80 % de los atractores interiores). Arreglo: influencia 6,5, consumo
   1,4 y 55 % de descarte. Ahora hay más ramificación y más masa (`h1c.png`). Los nodos suben
   un 15–25 %.
4. **El gigante en el teléfono estaba roto** (`mob.png`). El tronco, de unos 108 px, crecía
   sobre la columna de texto. Solo alcanzaba 254 nodos, y el ensanche del pie tapaba el último
   párrafo (la penetración no lo mide, porque no cuenta la corteza). Arreglo en
   `gigante.html`: bajo 760 px el artículo deja un margen derecho de 92 px, y ahí crece el
   árbol, con un tronco de 60 px como máximo (`slender: max(24, H/60)`). Queda dicho en el
   código que es más esbelto que una secuoya real. Ahora tiene 440 nodos, no toca el texto y la
   penetración es 0 (`mob2.png`).

README actualizado en la fila «Ramitas», la de la respuesta al golpe y el párrafo de la
corteza. Las pruebas pasaron de 89 a 90.

## Medidas (Chrome sin pantalla, mediana de 4 s; la máquina con carga 6–9 por las otras pistas)

| Página | `main` | rama antes de mi revisión | rama después | Penetración |
|---|---|---|---|---|
| `index.html` (demo) | 2,7 ms | 3,1 ms | 3,4–3,8 ms, p90 ≤ 5,3 | 0/0/0 |
| `index.html#vivero` | — | — | 1,8 ms | 0/0/0 |
| `tienda.html` | 1,5 ms | — | 1,6 ms | 0/0/0 |
| lab `tree n=4` | 2,1–2,3 ms | 2,5 ms | 2,4 ms | 0/0/0 |
| lab `oak,birch,olive,stonePine` | — | 3,8 ms | 3,3 ms | 0/0/0 |
| lab `cypress,araucaria,quillay,peumo` | — | 4,0–4,6 ms | 4,2 ms | 0/0/0 |
| lab `planeTree,beech,oak,birch` Latte | — | 4,6 ms (una corrida dio 7,4) | 4,1 ms | 0/0/0 |
| `gigante.html` secuoya, scroll ida y vuelta | — | 4,0 ms, p90 6,4, máx. 15,5 | 3,6 ms, p90 6,2, máx. 8,9 (1.354 nodos, 6.182 hojas) | 0/0/0 |
| `gigante.html` fresno, scroll | — | — | 1,4 ms, p90 2,9 | 0/0/0 |

Contra `main`, la demo cuesta +0,7 a +1 ms por cuadro. De eso, mi cambio de colonización
aporta unos 0,5 ms (unas 340 hojas más en los dos árboles de la demo). La pista ya traía unos
0,4 ms, por las curvas y la corteza. Sigue dentro del presupuesto de ~8 ms, pero es el costo
más grande de esta rama.

Prueba del golpe (`bend.test.ts`, tope 4 s): la revisé con 8 semillas de `tree()` y los diez
árboles de jardín con nombre. Todos están bajo 4 s: `tree()` va de 1,5 a 3,5 s y `stonePine`
llega a 3,7 s. No está en la prueba, pero queda cerca del tope.

## Lo que queda (demasiado grande para esta revisión)

- **El peine no desapareció del todo.** En el roble (Latte) las laterales siguen bajando en
  cortinas paralelas, porque la pasada `sag` dobla igual a todas las hermanas. Lo de fondo es
  repartir la luz por rama (Palubicki 2009) y que `sag` varíe por lateral, no solo por rama
  madre.
- **El olivo sigue pobre**: espinoso, ramas gruesas a la vista y poca masa gris verde. La
  araucaria y la secuoya tienen el follaje en cepillos sueltos, sin la masa oscura de las
  reales. Concuerdo con el informe.
- **Costuras de corteza en troncos que se curvan**: en el gigante, donde el tronco rodea la
  nota «Esbeltez», se ve un escalón en las marcas entre dos tramos de 6 segmentos
  (`trunk-zoom.png`, y = 200). Es leve. Medí cuánto se aparta cada tramo del trazo: hasta 14
  px en el eje de un tronco de 97 px de ancho. Lo arreglaría cortar los tramos cuando el giro
  acumulado pasa de un umbral.
- **La penetración no mide la corteza** (el pie, las aletas, los collares). El pie de un
  gigante puede pasar sobre un div sin que el número lo diga. Así fue como el pie quedó encima
  del texto en el teléfono.
- En el teléfono, el gigante mide 2.600 px como máximo y la página 4.200: arriba, junto al
  titular, no hay árbol. Está bien para un teléfono, pero el texto dice «su copa queda aquí
  arriba».
- La física de las hojas fuera de la ventana sigue corriendo (1,6–1,9 ms en la secuoya, que
  ahora tiene 6.182 hojas). Es de `physics/leaves.ts`, fuera de esta pista.
- No revisé `npm run build` ni `scripts/sitio.mjs`, que siguen sin publicar `gigante.html`.
  Esto último es de la integración.
