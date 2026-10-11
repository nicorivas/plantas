# f1-motor: revisión (11-oct-2026, 03:52–04:20)

Revisión con ojos nuevos del motor de flores (rama `f1-motor`, commits `9efb79c`–`772fa7e`).
Puerto **5398**: el 5391 que me tocaba lo tiene el `servir.py` de Nico (el libro de Ratatouil), igual
que le pasó al implementador. Navegador `f1-motor-revision` con la GPU comprobada («ANGLE Metal
Renderer: Apple M2»), una sola sesión, about:blank después de cada medición, vite y vitest con
`nice -n 10` y `--maxWorkers=2`. Carga del laptop entre 2,4 y 4,2 mientras medía.

## Veredicto

El motor cumple lo que la pista pedía y no rompe nada de antes. Las cuatro de prueba se leen como
su especie en los dos temas: la amapola por sus pétalos arrugados con la mancha negra y el botón
colgante, la campanula por sus campanas colgantes, la margarita por su capítulo con el disco que abre
de afuera hacia adentro, y la dedalera por su racimo de un lado que abre de abajo hacia arriba.
Encontré cuatro defectos y los arreglé; los cuatro tienen prueba o medida. Lo que queda es de criterio
(el rojo en mocha) o de las pistas que siguen.

## Lo que intenté demostrar que no cumple

| Pregunta | Qué hice | Resultado |
|---|---|---|
| ¿Se leen como su especie? | `flores.html` a escala 1, 2,5, 4 y 5, en mocha y latte (capturas `cerca-mocha.jpg`) | Sí. La única duda: **la amapola en mocha es salmón** (ver «Lo que queda») |
| ¿Pétalos de papel? | Cerca y de canto | Tienen cuerpo por la taza, la curva y las ondas: de canto se ven como medialuna, no como un hilo. El grosor mínimo es 0,35 px CSS, en dos capas sin canto que las una; a esas escalas no se nota |
| ¿Abren en orden? | Pruebas nuevas por tipo (`test/flores-revision.test.ts`) | Racimo, espiga y panícula, de abajo hacia arriba: bien. **La umbela abría del centro hacia afuera**, al revés: arreglado |
| ¿Hay tiempo? | `&crecer=8`, cuatro cuadros; `bloomSpeed` en vivo | Botón, apertura, flor, marchitez y caída, en 3D y 2D. El reloj sigue con `bloomSpeed` (1,43 → 1,75 en 3 s con 0,1). **La vara de la dedalera subía pelada** y los botones aparecían después: arreglado. **En 2D, una flor que se marchita pegada seguía fresca**: arreglado |
| ¿Presupuesto? | `cpu.sh` alternando la rama con `main` (5281, solo lectura) | Sin diferencia (tabla abajo). En la demo quieta, el p90 pasa de 8 ms en las dos ramas por la carga de la máquina |
| ¿Algo delante del contenido? | `penetration()` en 19 páginas, en 3D y 2D; 3 s con viento 1,5 y scroll en `flores`, la demo y la landing | 0 en todas, también `flowers` |
| ¿Páginas de antes rotas? | Las 13 páginas de `demo/`, con los errores de la consola | Ninguna rota. (Mis primeros intentos con `especie=spathiphyllum` y `cherry` fallaron porque esas especies se llaman `peaceLily` y `tree({ blossoms })`: no era un error del motor) |
| ¿Alcanza `ARQUITECTURA-3D.md`? | Declaré cinco especies solo con la §9: el tulipán del ejemplo, lavanda (espiga), agapanto (umbela), hortensia (bola) y milenrama (corimbo) | Compilan y se ven como lo que son (`especies-solo-con-la-doc.jpg`, el código en `especies-solo-con-la-doc.ts.txt`). Adiviné mal dos cosas: el nombre de una hoja angosta (`linear` no existe) y cómo se pide el cabeceo por peso. Lo agregué a la §9 |

## Lo que arreglé

1. **La umbela abría al revés** (`flowers/inflorescence.ts`). El orden se calculaba con `polar / cap`,
   que vale 0 en el centro del casquete: con `order: "out"` abrían primero las del centro. La
   posición ahora es `1 − polar / cap` (0 en el borde), como dice el comentario de `orderOf` («0
   abajo o afuera»). Ninguna de las cuatro de prueba usa umbela, por eso no se vio. f2 la necesita
   para el agapanto.
2. **La sombra de la roseta caía bajo el suelo** (`render3d/renderer3d.ts`, `shadowBelow`). La franja
   de pared que se tapa bajo un sólido se calculaba con los nodos más 6 px. Las hojas basales de
   `flowering()` miden hasta 45 px, casi horizontales y hacia quien mira, y su sombra salía como una
   mancha bajo la franja del suelo (lo que b3 ya había corregido para el pasto). Ahora cuenta el
   largo de cada hoja y el alcance de cada cabeza de flor. Medido bajo el suelo de `flores.html`
   (escala 2,5), en píxeles más oscuros que la pared: margarita 856 → 0, dedalera → 0. Tapar de más no
   se nota: el sólido, como prisma, ya le hace sombra a esa franja.
3. **La vara florida subía pelada** (`placeBloom`). El botón de la flor más alta de un racimo nacía en
   0,65 del reloj, y su tramo del eje en 0,41: durante un rato la dedalera era una vara sin nada. Ahora
   un botón nace, a más tardar, 0,04 después que su tramo del eje: el ápice arma los botones mientras
   el eje se alarga. En una flor solitaria no cambia nada.
4. **En 2D la marchitez no se veía** (`flowers/cards2d.ts`, `paint.ts`). La tarjeta del 2D era
   «abierta» o «en botón», nada más: una campanula que se seca pegada seguía azul. Ahora hay una tarjeta
   marchita (las piezas caídas y hacia `PARTS.wilted`), como en el 3D (`marchita-2d-y-3d-latte.jpg`).

Las pruebas nuevas, en `test/flores-revision.test.ts`: la umbela abre de afuera hacia adentro; el
racimo, la espiga y la panícula, de abajo hacia arriba; y la roseta pide su franja bajo el suelo. La
de la umbela y la de la sombra fallan sin los arreglos (lo comprobé quitándolos).

En `ARQUITECTURA-3D.md` §9 agregué dos puntos: la mata (cabeceo con `sag`, `load` y `lift`, los
nombres de hojas que existen, cómo declarar una variedad de color) y el orden de apertura.

## Medidas (M2, GPU comprobada, mocha, 1440 × 900, carga 2,4–4,2)

CPU por cuadro en ms, p50 / p90, alternando la rama y `main`:

| Página | `f1-motor` | `main` |
|---|---|---|
| Demo, quieta (dos tomas) | 3,9 / 8,3 · 4,1 / 7,9 | 3,4 / 5,7 · 4,1 / 7,9 |
| Demo, scroll 1.200 px | 5,1 / 9,7 | 5,0 / 9,3 |
| Vivero, scroll 3.000 px | 3,4 / 5,6 | 3,3 / 5,7 |
| Landing, scroll 2.500 px | 2,2 / 4,1 | 2,5 / 4,7 |

Los picos del vivero (8 a 10 ms de dibujo) salen en `main` también: son plantas que entran a la vista.
Penetración: 0 en todas las páginas, quietas, con viento y con scroll.

## Lo que queda (escrito, no lo toqué)

- **El rojo de la amapola en mocha es salmón** (`#f7a196`, mediana medida en pantalla 246, 166, 156).
  Es la receta de `flores-especies.md`; la luz no la aclara. Mocha no tiene un rojo oscuro, y una
  amapola salmón se lee como una variedad rosada. Es de criterio (la paleta contra la especie): para
  Nico o para f3, que tiene las silvestres.
- **Las tarjetas del 2D son de 64 px**: una flor de más de ~70 px (escala 2,5) se ve pixelada. El 2D
  es el respaldo; si importa, la celda puede crecer con el tamaño.
- **La punta de la dedalera es rala**: los botones de arriba van tan espaciados como las flores de
  abajo; en una dedalera real el ápice está apretado (los entrenudos se alargan al abrir). Para f2.
- **Lo que el implementador ya anotó**, y confirmo: el pétalo que cae se desvanece en su lugar, no hay
  nutación ni girasol que siga al sol en el tiempo, las tarjetas se iluminan con una normal de domo, y
  ninguna página usa `bloomSpeed` todavía (la integración debería mostrarlo).
- El nivel de detalle se decide al crecer con el DPR de ese momento: si la página cambia de zoom, no se
  rehace. Menor.
- El pétalo no tiene canto entre sus dos capas. De canto, una pieza sin taza sería un hilo; las cuatro
  de prueba tienen taza o curva y no pasa, pero una especie con `cup: 0` y `curl: 0` lo mostraría.
