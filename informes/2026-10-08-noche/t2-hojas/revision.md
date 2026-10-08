# t2-hojas: revisión

Revisé la rama `t2-hojas` (commit `748ea9d`) contra el encargo y contra
`referencias/hojas-y-nervaduras.md`. Miré el herbario, el lab, la demo, el vivero y la landing
en mocha y en latte, y medí. Lo que encontré lo arreglé en la misma rama.

## Veredicto

La pista cumple en lo grueso. Maranta, caladio, begonia, Birkin, Frydek, Polly y coleus se
reconocen en maceta y en los dos temas. Lo que fallaba era justo lo que el herbario no muestra:
a tamaño de planta, la especie insignia del pedido 3 (la fitonia) no tenía su red blanca, y
había tres errores de color. No rompió nada: la demo, el vivero y la landing siguen iguales y
la penetración es 0 en todas las páginas.

## Lo que encontré y arreglé

1. **La fitonia en maceta no tenía su red blanca.** En el herbario (150 px) se ve bien, pero
   el preset hace hojas de 25 a 35 px. Ahí pasaban dos cosas. El reticulado empezaba recién en
   hojas de 36 px, así que nunca aparecía en la planta. Y la regla de Murray dejaba las
   secundarias en 0,3 a 0,4 px, que se pintaban como un gris tenue. La planta se veía como una
   mata verde grisácea cualquiera (`capturas/revision/r4zz.png`).
   - Arreglo, en `leaves/draw.ts`: las venas de contraste tienen un ancho mínimo en px
     (nervio 1,1, primarias 0,9, secundarias 0,75 y reticulado 0,6), solo en el haz y solo
     hasta el orden que dice `colored`.
   - Arreglo, en `leaves/build.ts`: el reticulado de color empieza en hojas de 24 px y el
     4.º orden en las de 60. Las venas verdes no cambian.
   - Ahora se ve la red blanca de la 'White Star' (`r10z.png`).
2. **El envés de las láminas oscuras de especie salía gris puro** (#636363 en la fitonia, el
   anthurium y la Birkin en mocha). Esas láminas tienen poca saturación, y restarles 0,12 la
   dejaba en cero. Arreglo en `shades`: para los genomas con `color.blade`, el envés pierde
   el 30 % de su saturación, se corre 6° hacia el amarillo y se aclara. Así queda «más claro
   y más amarillo», como dicen las patentes de la referencia. El envés de los genomas que ya
   existían no cambia.
3. **El brote pasaba por gris.** Un Ficus elastica de bronce y una fitonia roja, mezclados en
   RGB hacia el verde, dejaban hojas gris ceniza a media edad, que parecían muertas
   (`r14-herbario-mocha-d.png`, fila `rubber`). Arreglo en `plant.ts` (`budMix`): la mezcla
   se hace por el tono, que llega antes que la luz. La hoja más nueva queda bronce o roja,
   pasa por oliva y termina verde, como en la planta (`r15-16.png`). Si la especie pide
   `colors.leaves`, ya no se le agrega el brote de color, para que mande el color pedido.
4. **El pothos neón era caqui.** En mocha, la mezcla con amarillo y fondo daba #a0a784, y en
   latte daba un mostaza oliva. Lo cambié por un corrimiento de tono del verde de la paleta:
   lima pastel en mocha (#bee868) y lima vivo en latte (#92cb20).
5. **Las venas de la gloriosum eran lila azulado** (`silver`). La referencia dice «verde
   pálido a blancas», con la receta rosa-blanca. Las dejé en `ivory`; el nervio rosado sigue.
6. **La cuña de abajo de la peperomia quedaba lisa.** Debajo del punto peltado no había
   ninguna banda. Agregué la vena que baja del punto peltado a la base, como en la sandía.
7. **El lab no tenía tema.** Agregué `&tema=latte` (`demo/lab.ts`, 3 líneas) y lo documenté
   en el README. Todas las pistas lo pueden usar.

Pruebas: 4 casos nuevos en `test/hojas-color.test.ts`, bajo «revisión». Cubren la red de la
fitonia a 28 px, el envés que no es gris, el brote que no pasa por gris y el lima más saturado
que los verdes de la paleta. Comprobé que la del brote falla sin el arreglo. Cambié una prueba
de esta misma pista: la peperomia tiene ahora 11 primarias (10 acródromas más la basal), no 10.

## Medidas (después de los arreglos)

Navegador sin pantalla en una máquina compartida. Mediana y p90 de 40 muestras de `frameMs`.

| Página | mocha | latte | Penetración |
|---|---|---|---|
| Demo | 3,1 · p90 4,5 ms | 3,3 · p90 4,6 ms | 0 / 0 / 0 |
| Vivero | 1,7 · p90 3,4 ms | 1,7 · p90 3,2 ms | 0 / 0 / 0 |
| Landing | 1,5 · p90 3,3 ms | 1,7 · p90 2,2 ms | 0 / 0 / 0 |
| Lab, 8 presets nuevos en terracota | 0,7 · p90 2,0 ms | — | 0 / 0 / 0 |

Todo queda lejos de los 8 ms. Las venas más anchas van en el sprite de la hoja, que se pinta
una vez, así que no cuestan nada por cuadro. `npm test`: 114 de 114. `npm run check` y
`npm run build` pasan (166,9 kB, 50,1 kB comprimido).

## Lo que queda (demasiado grande para la revisión, o de otra pista)

- **La Tradescantia no tiene la forma de una zebrina.** El preset es una roseta: hojas en
  cuchara sobre pecíolos largos que salen del centro. La planta real tiene tallos morados que
  se arquean y cuelgan del borde, con hojas sentadas a lo largo. Arreglarlo pide otra
  arquitectura (una guía colgante, del tipo de `vine` o de las colas de t5). Le toca a t3 o a
  la integración.
- **Pecíolos y tallos de color** (el rojo de la peperomia, el morado de la Tradescantia). Ya
  estaba en el informe: el `look` de `rosette()` no lee `color.petiole`. Es una línea en
  `species/rosette.ts`, pero esa función es de t3.
- **El anthurium se ve en flecha más que en corazón ancho**, y la ornata tiene los pares
  apretados como una pluma, más densos que en la foto. Son detalles de silueta y de cuenta.
- **El envés morado de la ornata en latte es magenta.** Usa `p.purple` de la paleta, igual
  que la calathea que ya existía. Oscurecerlo cambiaría también la calathea de la demo, así
  que lo dejé.
- **La columna de envés del herbario** sale a veces casi blanca (gloriosum, Birkin, coleus).
  Es el amarilleo por vejez que ya existía (`mix` con `palette.halo`), que cae en la hoja de
  edad 1. No es un error de la planta.
- La caída de edad de 0,6 deja la transición del brote (el amarillo oliva del medio) algo
  viva en latte. Se puede afinar mirando.

## Capturas

En `capturas/revision/`:

- `r1`–`r3`: el herbario antes de los arreglos;
- `r4`/`r4z`/`r4zz` y `r5`/`r5z`: los presets en maceta antes de los arreglos (fitonia sin red);
- `r6`–`r9` y `r13`: la demo, la hiedra, el vivero y la landing, para ver que nada se rompió;
- `r10z`, `r11-12` y `r15-16`: después de los arreglos.
