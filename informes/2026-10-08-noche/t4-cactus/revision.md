# t4-cactus: revisión

Revisé la rama `t4-cactus` (commit 0a15651) buscando dónde no cumple. Miré la página en el navegador
(puerto 5304, sesión `t4-cactus-revision`) en mocha, latte y tinta, con otras semillas y en todos los
maceteros. Lo que encontré lo arreglé en el commit **37fe236**. Capturas en
(`notas/t4-cactus/revision/`).

## Veredicto

La pista cumple el pedido 6. Hay nueve cactus reconocibles: el saguaro con los brazos en Y y el codo,
el quisco en manojo, el viejito con pelo, el barril dorado, la Mammillaria en mata, la Copiapoa tiza,
la Opuntia, la trigona (también `rubra`) y la Schlumbergera colgando. Los colores son los de la tabla
de la referencia en los dos temas. Son casi rígidos, los brazos esquivan los divs, la penetración da
0 en todas las páginas y el cuadro queda muy por debajo del presupuesto.

Encontré cuatro defectos reales: tres visibles y uno de presupuesto marginal. Los arreglé y agregué una
prueba para cada uno. Las pruebas nuevas fallan con el código de antes.

## Lo que encontré y arreglé

| # | Defecto | Cómo lo vi | Arreglo |
|---|---|---|---|
| 1 | **Un barril en la bandeja de bonsái no crecía**: la planta quedaba en un solo nodo, invisible | Lab con 8 cactus en las 9 formas nuevas de macetero (`r3-lab-latte.png`). Lo reproduje con una prueba que pone cada cactus en cada uno de los 15 maceteros: era el único caso vacío | La base quedaba justo a un radio (33 px) de la tarjeta, y el cruce cerrado de `segmentHitsBox` daba por choque un tramo que solo la rozaba al salir. `free()` ahora deja pasar un tramo que arranca rozando una caja (medio px de margen) siempre que se aleje de ella, igual que `segmentHitsAny` cuando el punto ya está adentro |
| 2 | **La Opuntia se volvía una culebra que se afina**: cada hija medía 0,68–0,88 de la madre, encadenado, y la paleta de la punta quedaba en ~0,2 de la base. En maceta crecía como una cadena de paletitas | Hojas de contacto con las semillas 1, 2 y 3 (`z-suelo1.png`, `z-opuntia2.png`) | Las hijas miden 0,8–1 del largo de la base, con un leve descenso por generación (tope 0,74). En una tuna real las paletas son parejas (la referencia: 25–50 cm). Como ahora la planta llega más lejos, `reach` de las paletas sube de 4,5 a 6 segmentos para que la zona de sólidos la cubra |
| 3 | **La Schlumbergera se salía de la página**: la guía de la derecha y su flor quedaban cortadas en el borde de la ventana (el informe lo dejaba como pendiente) | `r1-mocha.png`, `r2-latte.png`; medí la punta en x = 1.428 + una flor de ~18 px con la ventana de 1.440 | `free()` mira el cuerpo y no solo el eje: no deja crecer *hacia* el borde lo que pasaría de la página con su medio ancho. Un tallo que nace pegado al borde igual sube (su vaivén mueve décimas de px). En las paletas y los eslabones, la flor de la punta también tiene que caber |
| 4 | **Franjas y bloques de tono en tallos derechos**: una franja horizontal en la base del saguaro y bloques sueltos a lo largo de las costillas | Zoom a 2x y 8x de la base (`z-saguaro.png`, `zN.png`) | El tono de cada cara salía de la normal con el eje real, y el vaivén del tallo (±2°) la hacía cruzar un corte entre tonos. Ahora el tono va con histéresis a lo largo de la cara (margen de 0,035 en luz): las costillas derechas quedan parejas y la cúpula y el codo cambian igual (`z-hist.png`). La base se angosta con una curva suave |
| 5 | Al volver a crecer todo, el pintado de imágenes llegaba a 8–11 ms en algún cuadro | `garden.regrow()` en `cactus.html`: 6–8,2 ms durante 9 cuadros | El pintado no empieza una parte que, por lo que vienen costando, no cabe en los 3 ms del cuadro (siempre pinta al menos una). Ahora queda en 5–8 ms durante unos 11 cuadros. El techo lo pone una sola parte grande: el tallo de un saguaro de 300 px cuesta 4–5 ms solo. Ver «Lo que queda» |

Pruebas nuevas en `test/cactus.test.ts` (172 → 175):

- cada cactus en cada macetero (15 × 10) crece y no entra al macetero ni a la tarjeta;
- las paletas de una tuna son parejas (la más chica, más de 0,55 de la más grande, con 4 semillas;
  antes daba 0,24);
- la Schlumbergera junto al borde derecho queda adentro con su flor, y un saguaro que nace pegado
  al borde igual crece.

No cambié ninguna prueba existente. En el README actualicé la sección «Cactus» (paletas parejas,
el borde de la página y la histéresis) y «Lo medido» (el conteo, los maceteros y el costo al volver
a crecer).

## Lo que medí y está bien

| Qué | Resultado |
|---|---|
| `cactus.html`, mocha, después de los arreglos | penetración 0; mediana 0,6 ms y p90 1,5 ms |
| `cactus.html`, latte, viento 1 | penetración 0; mediana 0,8 ms y p90 1,6 ms |
| Lab: barril, Opuntia, Mammillaria y Copiapoa en bonsái, kokedama, esfera y hexagonal, viento 1 | penetración 0; mediana 0,3 ms |
| `index.html` (demo), main contra la rama alternando | main 7,8 y 7,1 ms; rama 10,0 y 6,9 ms (mediana mientras crece, con la máquina cargada por las otras pistas). No hay regresión: lo que la rama cambia en `bend.ts`, `plant.ts` y `canvas.ts` solo corre cuando hay `sk.body`. Que la demo pase de 8 ms con la máquina cargada viene de antes y también pasa en main |
| Vivero y `tienda.html` | penetración 0; mediana 2,3–2,9 ms |
| El puntero barrido sobre todos los cactus, sin viento | el que más se movió, 1 px. No vuelve el puntero que empuja fuerte |
| `npm test` y `npm run check` | 175 en verde; tsc sin errores |

Contra la referencia: las proporciones, las cuentas de costillas, los brazos en Y con el codo, las
espinas nuevas doradas y las viejas grises, el pelo del viejito y los hex de la §5 están como
dice el informe. Lo comprobé en el código (`TONES`, presets) y en las capturas.

## Lo que queda (demasiado grande o de otra pista)

- **Costo de pintar una parte grande.** Una sola imagen (el tallo de un saguaro de 300 px, con miles
  de espinas) cuesta 4–5 ms. Al volver a crecer, unos 10 cuadros quedan en 5–8 ms, justo en el
  presupuesto. Para bajarlo habría que repartir el pintado de una misma parte en varios cuadros (las
  caras en uno, las espinas en otro) o dibujar a largo completo solo las espinas del borde, como
  sugiere la referencia (§1, `|sin θ| > 0,6`). No lo hice.
- **La Opuntia en maceta sigue saliendo como una cadena en zigzag con algunas semillas** (la 3 en
  latte): las hijas que se enciman se descartan y queda una sola por paleta. Las paletas ya son
  parejas, pero el abanico se ve poco en una maceta angosta. Una mejora sería probar más ángulos
  antes de descartar una hija.
- **Tinta:** el contorno del macetero `speckled` en latte casi no se ve (el bowl de la Mammillaria
  en `r5-latte-ink.png`). Es del dibujo de maceteros (t6), no de los cactus: queda para la fusión o
  la integración.
- Lo que el informe ya dejaba pendiente sigue igual: las costillas que se agregan (§6), la Copiapoa
  de vivero, el método de Fowler 1992 para los tubérculos y los brazos que vienen hacia quien mira.
- Integración: llevar los cactus al vivero, a la demo y a la landing es de la pista de integración.
- Un detalle que vi una vez y no pude repetir: una manchita bajo el macetero del viejito en la
  primera captura a 2x. En las siguientes ya no estaba y no hay hojas ni caídas en los cactus, así
  que no la seguí.
