# Revisión de b1-arboles (tanda B)

Revisé la pista de árboles el 10-oct, de 20:20 a 20:40, buscando que no cumpliera. Medí en el M2
con la GPU real (`ANGLE Metal Renderer: Apple M2`), a 1440 × 900 y DPR 1, con la máquina a carga
3–4. Usé una sola sesión de navegador, la dejé en about:blank entre medidas y corrí todo con
`nice -n 10`. Leí 16 imágenes, la mayoría en hojas de contacto.

**Veredicto: aceptable.** En la mayoría de los árboles el 3D se ve claramente más real que el 2D:
roble, haya, plátano, peumo, quillay, piñonero, araucaria, abeto y arbusto son masas con un lado
de sol y uno de sombra, y dan sombra en la página. Las medidas del informe se reproducen, la CPU
está dentro del presupuesto y `penetration()` da 0 en todas las páginas.

Encontré seis defectos y arreglé tres:

- una garantía de no penetración que no se cumplía y que `penetration()` no podía ver;
- el abedul, que en 3D se veía peor que en 2D;
- un comentario fuera de lugar.

Quedan escritos tres: el sauce en latte, las plumas del arce y la corteza del olivo.

## Punto por punto

| Lo que había que demostrar | Qué encontré |
|---|---|
| Más real que en 2D | **Sí en la mayoría.** En `comparar.html` el roble pasa de cubrir el 54 % de su elipse en 2D al 70 % en 3D (mocha), y de 44 % a 68 % (latte). La luz por cuadrante va de ×1,1 a ×1,3–1,75. **No en el abedul** (arreglado, abajo). **No en el sauce en latte** (queda). El arce es una masa, pero a 1:1 se ve más ruidoso que el 2D (queda) |
| Lo que vio el orquestador en el arce (trazos peludos, tarjetas de canto) | **Resuelto en lo que es de b1.** A 2× se ve cada hoja con su estrella; ya no hay rayas de canto (`faceViewer`). Lo que queda es otra cosa: en las ramas que caen a la derecha, los racimos se ponen en fila y se leen como guirnaldas o plumas. Además el envés verde de las hojas de otoño hace motas lima (es del atlas, de b2) y el lado del sol blanquea (tanda C) |
| La GPU del arce (5,5 ms) | Los racimos no se dibujan de más. Con el mismo arce solo, la mediana es 3,4 ms con racimos y 2,1 sin ellos. Con un árbol de 1 px, 2,1: eso es el costo fijo del lienzo. Los racimos (7.300 hojas) cuestan ~1,3 ms |
| Penetración, quieta y con scroll | 0 en la demo (quieta y con 1.200 px de scroll), el vivero, la landing (2.500), el gigante (2.500), `flota.html`, `comparar.html`, el lab, maceteros y cactus. Los anillos de los tubos (`medir/anillos.js`) también dan 0. **Pero había penetración escondida** (defecto 1) |
| Nada delante del contenido | El arce de la demo junto al título: 0, también midiendo cada hoja de racimo sin la poda |
| Presupuesto (~8 ms de CPU) | Demo 2,7 / 5,2 (mediana / p90). Demo con scroll 4,2 / 7,8: en el borde, como en la base. Vivero 1,3 / 3,0. Landing con scroll 1,3 / 2,4. Gigante con scroll 3,5 / 6,8 (el informe decía 3,5 de p90; aquí dio más, con otra carga). `flota.html` 2,6 / 4,5. `penetration()` tarda 29 ms en la demo, 8 en el gigante y 1 en `comparar.html`; se llama aparte, no cada cuadro |
| Páginas de antes | Sin errores de consola, en 3D y en `renderer=2d`: demo, gigante, lab, landing, maceteros y `flota.html` |
| Lo que Nico ya corrigió | No vi que volviera nada: las ramas no bordean paredes y el puntero no cambió. No lo probé a mano |
| Lo que pide la sección b1 | Los 12 árboles con nombre, el sauce, el árbol y el arbusto por omisión y la conífera tienen racimos y su arquitectura. `comparar.html` muestra roble, arce, abedul y piñonero lado a lado. El gigante está lleno y en presupuesto. Falta la punta de llama del ciprés (el implementador lo anotó). `ARQUITECTURA-3D.md` todavía no menciona los racimos: quedó para la integración |

## Lo que arreglé

1. **Las hojas de los racimos salían de su esfera y entraban en los sólidos sin que se viera**
   (`species/twigs.ts` `fitClusters`, `plant.ts`).
   - *La garantía que no se cumplía.* Cada racimo declara una esfera de radio R alrededor de su
     nodo. La física mantiene ese radio libre de todo prisma, y `penetration()` descarta los
     racimos cuya esfera no toca nada. R se calculaba con `CLUSTER_REACH` = 1,15 largos de hoja.
     Pero el alcance real de una hoja sale de su genoma recién cuando se viste: 1,74 en el arce y el
     plátano, 1,32 en el haya, el quillay, el peumo, el olivo, el árbol por omisión y el arbusto.
   - *Medido en node, con todas las especies.* 10 de 17 tenían hojas fuera de su esfera, hasta
     1,2 R. El arce y el plátano, con cuatro tarjetas cerca de la copa, entraban 0,96 y 2,07 px en
     reposo, y `penetration()` decía 0 por la poda. En las páginas de hoy no pasaba porque dejan
     espacio de sobra.
   - *El arreglo.* Al vestir las hojas, `fitClusters` mide cada racimo con las sondas reales. Si
     hay lugar alrededor del nodo, agranda la esfera (y con ella la holgura de la física); si no,
     achica el racimo entero hasta que quepa. En `comparar.html` la cobertura no cambió.
   - *La prueba.* La nueva, en `racimos.test.ts`, falla sin el arreglo y pasa con él.
2. **Abedul** (`trees.ts`).
   - *El problema.* Los racimos eran abanicos apenas caídos (`lift` −0,7). La copa se leía como
     matas sueltas, con un gancho en C abajo a la derecha. El 2D del mismo esqueleto se veía más
     colgante: el 3D perdía lo que hace reconocible a un abedul llorón.
   - *Lo que probé.* Tres variantes, en latte y mocha. Quedé con borlas largas y finas que cuelgan
     (`brush`, `lift` −2,5, ramita de 4 largos, 10 a 14 hojas). Ahora se lee como un abedul de
     ramitas colgantes y cubre lo mismo: 51 % en mocha y 40 % en latte.
   - *La captura.* `capturas/abedul-antes-despues.jpg`.
3. Un comentario de `tree.ts` estaba sobre la constante equivocada (`MAX_CLUSTER_LEAVES` y
   `NEEDLE_CLUSTERS`).

`npm test`: 374 pruebas en verde y 1 omitida (la sonda). `npm run check` en verde.

Commits:

- `7454db1`: los racimos se ciñen a sus hojas vestidas.
- `127be8b`: el abedul corregido.

## Lo que queda (no lo arreglé)

- **El sauce en latte no cumple**, y se avisó a Nico como listo. Las ramas de armazón forman una
  jaula oscura sobre cortinas que se ven como pelusa verde (en mocha se lee bien). Probé tres
  cosas, y ninguna lo resolvió:
  - más nodos con racimo (`nearTip` 80 y 200);
  - Leonardo 3,2;
  - menos ramas de armazón.

  La planta ya está en el tope de 45.000 hojas de racimo, así que repartir más solo adelgaza
  cada cortina. Lo que falta es otra forma de copa: menos arcos y más cortos, con las cortinas
  saliendo desde más arriba, o un color de corteza más claro en latte. Captura en
  `capturas/lo-que-queda.jpg`, al centro.
- **El arce, a 1:1, es más ruidoso que el 2D.** Tiene plumas en las puntas que suben y guirnaldas en
  las ramas que caen. Hay además dos cosas que no son de b1: las motas lima del envés de las hojas
  de otoño (el atlas, de b2) y el lado del sol que blanquea (la luz, tanda C). Desde lejos la
  masa gana; de cerca, el 2D se ve más limpio hoja por hoja.
- **La corteza del olivo** (`bark3d.ts`, de la familia «hélice», que ya venía de la base) dibuja
  tres o cuatro franjas anchas y regulares: el tronco parece un poste de barbería. Un tronco de
  olivo está torcido, pero con surcos finos e irregulares.
- El haya y el roble se salen de su celda en `comparar.html` (la copa es más ancha que `TAM`).
  Es cosmético.
- Lo que el implementador ya anotó: el ciprés sin punta, las agujas turquesa en latte, las hojas
  de racimo que no responden al puntero ni caen, y que `ARQUITECTURA-3D.md` no menciona los
  racimos.
- **El aviso «Corregida: abedul» quedó retenido** por el tope de mensajes entre hilos, igual que
  dos del implementador. Se suelta con `telar mensaje --soltar 20261010203837-9943507e`.
- No probé el puntero a mano ni DPR 2.
