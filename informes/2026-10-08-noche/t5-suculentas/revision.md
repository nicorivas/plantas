# t5-suculentas: revisión

Revisé la rama `t5-suculentas` (0d7c8b0) contra el encargo y contra
`referencias/cactus-y-suculentas.md`, mirando yo mismo en el navegador (puerto 5305, sesión
`t5-suculentas-revision`), en mocha y latte. Mis cambios van en abc2a45. Capturas y scripts en
`notas/t5-suculentas/revision/`.

## Lo que verifiqué y está bien

- Pruebas y check en verde al partir: 185 pruebas, `tsc` sin errores.
- Nada de antes se rompió. Los cambios a archivos compartidos (`build.ts`, `draw.ts`,
  `canvas.ts`) solo se activan con `spec.fleshy`. La demo mide lo mismo en la rama que en `main`:
  serví `main` en 5395 y medí intercalado, con la máquina con carga de 13 a 17: rama
  5,0–7,3 ms, `main` 5,4–8,3 ms (mediana; es ruido de la carga). Penetración 0 en la demo, el
  vivero y la tienda.
- Echeveria, aloe, haworthia y collar de perlas se ven reales y con los colores de §5 en los
  dos temas. La roseta proyectada da el «alcachofa» que describe §4.

## Defectos que encontré y arreglé

1. **Cooperi, haworthia, aloe y Lithops paraditos sobre un palito.** Las hojas de abajo salían
   del eje a 4 px de la tierra (los Lithops, de un nodo a 2,5 px), y bajo hojas erguidas de base
   angosta ese eje asomaba como un tallito: la cooperi parecía una copa sobre un pie y los
   Lithops, piedras en palitos (`capturas`: `revision/zoom-cooperi-lithops.png`). En la
   realidad nacen de la tierra, y los Lithops están casi enterrados (§4). Ahora, en las rosetas
   de hojas erguidas (`e0` ≥ 25°) las de afuera salen a 1,5 px; los Lithops, a 1,2 px, y su
   perfil sale ancho desde la base. No probé 0 px: las esquinas de la base entraban 0,1–0,37 px
   al macetero, y así no entran. Hay una prueba nueva para eso: la hoja más baja queda a 2 px o
   menos de la tierra (con el código anterior la prueba falla: 4 y 2,5 px).
2. **El jade era un tubo gris con cuatro ramilletes.** El tronco era liso y de un color, y la
   copa tenía unas ocho puntas con hojas en los últimos tres nodos: de grande parecía un
   árbol de Seuss (`revision/zoom-aloe-jade.png`). Ahora tiene cuatro órdenes de horquetas
   (de 16 a 30 puntas), hojas en los cuatro últimos nodos sin repetir la horqueta compartida,
   un entrenudo proporcional a la hoja (un par cada ~0,4 de su largo, así que un jade de 240 px
   tiene las mismas hojas que uno de 110 y no mil) y la corteza `smooth` de t1
   (`render/bark.ts`) en pardo grisáceo con dejo verde: piel lisa, anillos claros de hojas
   caídas y ensanche en la base, como describe §4. Se ve en `revision/zoom-jade.png`. La prueba
   del jade cambió por eso: antes exigía hojas a 2 nodos o menos de una punta, y ahora acepta
   3; además pide al menos 12 puntas y más de 40 hojas.
3. **Agujeros de insecto y mordidas en hojas carnosas.** Los defectos genéricos de lámina se
   aplicaban también a las carnosas, porque ahora llevan detalle desde 5 px: el aloe tenía
   anillos naranjos y huecos, y el jade puntitos. Una hoja carnosa es un cuerpo y no se ve el
   fondo a través de ella. En `build.ts` (dos condiciones) quedan sin mordidas ni agujeros; la
   punta seca y las quemaduras siguen. El aloe bajó de `defects` 0,35 a 0,2. Hay prueba nueva:
   ningún genoma carnoso tiene agujeros, ni con `defects` 1,5 y la hoja vieja.
4. **El agave se leía como pasto.** Con ancho/largo 0,14 las hojas eran espadas finas, y la
   espina (0,07 del largo) parecía una punta seca. Lo subí a 0,17, que es lo más ancho que da la
   referencia (15 cm sobre 0,9 m), y la espina a 0,05 (la referencia da 2,5–6 cm sobre 0,9–2 m).
5. **La margarita del Lithops era un engranaje pardo.** Medía 1,0–1,35 veces el ancho del par
   y tenía un botón pardo al centro (`tooth`). Ahora mide 0,8–1,1 veces (la referencia: flor de
   1,3–4 cm sobre un cuerpo de 2,5–7,5) y el centro es claro, de estambres.
6. **La cooperi era una copa abierta.** La ajusté: 18 hojas más cortas, `e0` 27°, `e1` 76° y
   las puntas curvas hacia arriba. De grande se lee como la mata de hojas regordetas con
   ventanas que describe la referencia.

README actualizado (filas de agave, jade y Lithops, el párrafo de la roseta y «Lo medido»).

## Medidas después

Chrome sin pantalla, DPR 1, carga de 13 a 17, mediana de 120 cuadros:

| Página | ms (mediana / p90) | Penetración |
|---|---|---|
| `suculentas.html` (579 hojas al final; 517 antes de la revisión) | 2,8–3,9 / 3,7–7,1 | 0 |
| `suculentas.html?tema=latte` | 3,3–3,6 / 4,5–6,2 | 0 |
| `suculentas.html?viento=1.5` | 4,3 / 7,7 | 0 |
| `suculentas.html?colgar=1` (mocha y latte) | 3,7–4,0 / 5,3–6,8 | 0 |
| `lab.html` cuatro jades de 240–260 px | 5,6 / 8,8 | 0 |
| `index.html`, `#vivero`, `tienda.html` | igual que `main` (ver arriba); 2,8 y 2,4 | 0 |

Penetración de hojas: la medí como el máximo por planta durante 240 cuadros (`penmax.js`), con
viento 1–1,5 y las semillas 1, 2 y 3. Todo da 0; antes de levantar los Lithops 1,2 px daba
0,37. `npm test`: 198 pruebas (185 + 13 nuevas), `npm run check` en verde.

## Lo que queda (demasiado grande o fuera de esta pista)

- **Las colgantes cuelgan solo a los costados, como bigotes.** Una planta real colgada es una
  cortina que tapa también el frente del macetero. Arreglarlo exige que una cola pueda pasar
  delante del macetero sin chocar, es decir, una profundidad en la colisión (el macetero es
  sólido para todo). Es un cambio de `physics/`, `pot.ts` y de cómo se mide la penetración:
  no es de esta pista. El arco sobre el borde también lo fuerza la colisión, porque la cola
  tiene que librar la esquina del macetero por el largo de una hoja.
- **Vara de la echeveria.** Es un hilo con estrellitas de 5 pétalos; la *E. elegans* tiene una
  vara rosada que se arquea, con campanitas colgando. Mejorarla pide una flor acampanada en
  `canvas.ts` (las flores son genéricas).
- **El jade en latte** sale de un verde muy saturado (`#3c9641`, de la tabla §5). Es fiel a la
  receta, pero junto a las otras suculentas, más glaucas, salta.
- Kalanchoe tomentosa sigue sin hacer, como dice el informe.
- La cooperi a 60 px todavía se lee algo «copa»; a 130 px está bien. Si se quiere más
  redonda, el siguiente paso es que la ventana de la punta mire hacia arriba (hoy la ventana va
  a lo largo de la hoja, no hacia la cámara).
