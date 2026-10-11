# f3-silvestres: revisión (11-oct-2026, 05:42–06:05)

Revisión con ojos nuevos de la pista de silvestres, chilenas y prados (rama `f3-silvestres`, commits
`7ac2e1b`–`54cae06`). Puerto **5393**, navegador `f3-silvestres-revision` con la GPU comprobada («ANGLE
Metal Renderer: Apple M2»), una sola sesión, about:blank después de cada medida o captura; vite y
vitest con `nice -n 10`, vitest con `--maxWorkers=2`. Carga del laptop entre 3,2 y 4,3. Leí 9 imágenes.

## Veredicto

La pista cumple: 12 especies con 38 variedades y dos prados, todas florecen, se leen como su especie
(salvo el capachito, que sigue siendo la más floja) y el prado de lejos se lee como un prado con
manchas por especie. Los cambios al motor son chicos y opcionales. Encontré **tres defectos** y los
arreglé, cada uno con prueba que falla sin el arreglo: **la flor del copihue se metía 32 px en la
repisa con viento** (penetración que el informe daba por 0), **el copihue rojo de mocha se veía
rosado** y **el capachito se leía como una baya** (la capucha quedaba adentro de la bolsa, y la bolsa
salía pálida).

## Lo que intenté demostrar que no cumple

| Pregunta | Qué hice | Resultado |
|---|---|---|
| ¿Se reconocen? | Las 6 silvestres y las 6 chilenas de cerca (escala 3), en mocha y latte; capachito a escala 7; etapas del diente de león | Amapola, margarita, diente de león, campanula, aciano, trébol, alstroemeria, añañuca, azulillo y chagual, sí. El diente de león es lo mejor: botón, capítulo, cabeza cerrada y parda, y el reloj que se deshace, en la misma mata. **El capachito eran bolitas** (arreglado a medias, abajo) |
| ¿Colores falsos? | Las mismas capturas, y Lab de cada receta | La amapola de mocha es un rojo tomate (a\* 48), ya no salmón. **El copihue rojo de mocha era un rosa viejo** (`#bd516b`, a\* 46, b\* 7) que con la cera y la luz se leía casi como la variedad rosada: arreglado. El azul de la campanula en mocha es lavanda (la paleta), aceptable para C. rotundifolia |
| ¿Crece como la planta? | Etapas (botón, abriendo, abierta, marchita) del diente de león y de la mata de relojes; orden de apertura ya probado por el motor | Bien. El diente de león se cierra y seca al pasar y los relojes van en escapos más altos |
| ¿Variedad? | Contadas las variedades; prados silvestre y chileno | 38 variedades; los prados tienen manchas de 10 y 5 especies a sus alturas |
| ¿Pétalos de papel? | De cerca | Tienen cuerpo (taza, curva, grosor); el copihue, grueso y ceroso |
| ¿Presupuesto? | `cpu.sh` de la integración con mi sesión, 1440 × 900 | Todo bajo 8 ms (tabla abajo) |
| ¿Penetración? | `penetration()` cada 6 cuadros durante 3 s con viento 1,2 y scroll, en 9 páginas; por planta y por sólido cuando no dio 0 | **El copihue de la página de las 12 (escala 1,5) entraba 32,5 px en su repisa** con viento (8 px sin viento, con scroll). Arreglado: 0 en todas |
| ¿Páginas rotas? | `silvestres.html` (cerca, etapas, prado, 2D), la demo, `flores.html`, `guias.html`, `flota.html`, `tienda.html` con los errores de la consola | Ninguna rota, ningún error |

## Lo que arreglé

1. **El copihue se metía en la repisa** (`species/vine.ts`). El pedicelo era un solo tramo desde un nodo
   del borde, que está clavado; `BendModel` solo choca los nodos a más de dos tramos de uno fijo
   (`collides = depth > 2`), así que la flor no chocaba: con viento la campana se mecía alrededor del
   borde y entraba en la repisa. Las páginas del informe no lo veían porque con escala 2 la repisa es
   más ancha. Ahora el pedicelo va en tres tramos sobre la misma recta: la flor choca y la física la
   deja fuera. Medido: 32,5 → 0 px con viento 1,2 y scroll. Prueba: toda flor del copihue está a
   tres tramos o más de un nodo fijo (falla con el código de antes). Lo agregué a la §9 de
   `ARQUITECTURA-3D.md`, porque vale para cualquier especie que cuelgue una flor de un nodo fijo.
2. **El copihue rojo de mocha era rosado** (`flowers/wild.ts`). La receta iba del rojo de la paleta
   hacia un granate oscuro a la mitad: oscurece pero no satura, y salía un rosa viejo. Ahora va hacia
   un carmesí saturado (`#c0183a`, 0,72): `#cf3a5b`, a\* 60, b\* 16, y se separa de la variedad rosada
   (ΔE > 25). Latte no cambia. Prueba nueva.
3. **El capachito se leía como una baya** (`flowers/wild.ts`, y una opción en `flowers/petal.ts` y
   `flowers/paint.ts`). Medí la geometría: la capucha (largo 0,55 a 0,6 rad del eje) quedaba adentro de
   la bola de la bolsa (radio 0,33), así que no asomaba. Ahora abre a 0,85 con más taza y asoma como
   un casco sobre la bolsa. Y la bolsa, que se cierra sobre sí misma, muestra su envés: salía pálida
   (el envés sale del pigmento) y los puntos de la topa-topa quedaban adentro. Le di `back` del color
   de la flor y agregué `PetalPattern.outside` (los puntos también en el envés; sin la opción no
   cambia nada). Prueba: la capucha llega más lejos del eje que la bolsa, la bolsa tiene su color
   afuera y los puntos se pintan en el envés solo con la opción.

Antes y después en `capturas/corregidas-antes-despues.jpg`. Las otras capturas (`silvestres-cerca`,
`chilenas-cerca`, `copihue-capachito-etapas`, `prados`) son de **antes** de los arreglos: lo que miré.

## Medidas (M2, GPU comprobada, 1440 × 900, carga 3,2–4,3)

| Página | CPU p50 / p90 / p99 (ms) | Penetración con viento 1,2 y scroll |
|---|---|---|
| Prado silvestre, viento 0,6, scroll | 2,1 / 4,2 / 5,4 | 0 |
| Prado chileno, viento 0,6, latte, scroll | 2,0 / 4,2 / 6,0 | 0 |
| Las 12 a escala 1,5 + macizo de 22, viento 0,6, scroll | 3,4 / 5,9 / 6,6 | 32,5 (copihue) → 0 |
| Prado silvestre denso (0,25: 533 flores, 4.985 nodos) | 3,2 / 5,9 / 6,7 (un pico de 16,6 al armar) | — |
| El mismo, `lod=card` | 2,8 / 5,5 / 5,9 | — |
| Copihue de cerca, viento 0,6 | 1,8 / 2,5 / 3,1 | 0 |
| Chilenas en 2D | — | 0 |
| Demo, `flores`, `guias`, `flota`, `tienda` | — | 0 |

GPU: 1,5–2 ms en los prados, 3–4,9 ms en las páginas de cerca, 8,6 ms en las etapas del diente de
león a escala 3 con 4 varas (16 plantas grandes con 110 lígulas y 135 aquenios cada cabeza: es una
página de inspección, no de uso).

## Lo que queda (no lo arreglé)

- **El capachito** mejoró pero sigue siendo una bola con capucha, no un zapatito: falta una bolsa
  alargada y asimétrica, un meridiano que no sea un arco de círculo. Es del motor.
- **Las hojas en roseta del prado** (`wildMeadow`, `rosette: true`) usan la hoja del prado (`strap`):
  el trébol y el diente de león del prado tienen hojas de pasto, no de tres folíolos ni runcinadas. De
  lejos no se nota; de cerca, sí.
- **El tamaño de las cabezas**: las flores están agrandadas respecto de la planta (el aciano, ~1/7 del
  alto contra ~1/20 en la realidad; la amapola, el doble). Es la misma decisión del motor para que se
  lean en una página; lo anoto por si Nico lo quiere más fiel.
- En la página de cerca a escala alta el chagual (roseta de 315 px) tapa la celda del azulillo: es de
  la página, no de la especie.
- Lo que el informe ya dejó (el reloj como otro genoma, el copihue que no se enrosca, el trébol sin
  estolones, los rojos de mocha como criterio para Nico) sigue valiendo.

## Avisos

Dos «Corregida» a Plants (copihue y capachito), con el enlace a `silvestres.html` en el puerto 5393.
Al terminar bajé el vite y cerré la sesión, como el implementador: para abrir los enlaces hay que
levantarlo de nuevo desde el worktree o mirarlos en `main` cuando la rama se fusione.
