# t6-macetas: revisión

Revisé la rama `t6-macetas` (commit a291739) contra el encargo, las referencias de
`referencias/especies-y-maceteros.md` y lo que dice el informe. Miré en Chrome sin pantalla
(puerto 5306, sesión `t6-macetas-revision`), en mocha y latte. Para ver el detalle pinté los
maceteros de nuevo a 3–5× dentro de la página, con el mismo `paintPot` (las capturas a 1× no
alcanzan para juzgar texturas de 1 px).

## Lo que comprobé y está bien

- **Las 6 formas × 6 terminaciones de antes no cambian.** Repetí la comprobación del informe
  por mi cuenta: un lienzo de mentira que anota cada llamada de dibujo, contra el `pot.ts` y la
  `palette.ts` de `base`, 6 × 6 × 7 semillas × 2 paletas × apoyado y colgado. Las llamadas
  salen idénticas, antes y después de mis arreglos. La demo, el vivero y la landing solo usan
  esas formas, así que se ven igual que en `base`.
- **Penetración 0** en todas las páginas: `index.html`, `#vivero`, `tienda.html`,
  `macetas.html` en las formas, las terminaciones y colgadas, en los dos temas. También en el
  lab con árboles que botan hojas sobre la esfera, la kokedama, la bandeja y la urna, con viento
  0,8, durante 32 s y 700 hojas cayendo: 0 / 0 / 0.
- **El cuadro se mantiene en presupuesto** (mediana / p90 / máximo de 90 cuadros, 1440 × 900):
  demo 4,0 / 6,0 / 8,9 ms (en `base` y sin cambios de esta pista: la demo no usa lo nuevo);
  vivero 1,6 / 2,1 / 3,5; tienda 1,5 / 2,0 / 2,9; `macetas.html` 1,6–2,0 / 2,3–2,4 / 3,1–4,2.
- Pruebas: las seis nuevas prueban lo que dicen (revisé el lienzo que anota los puntos: respeta
  recortes y transformaciones). `npm run build` compila.
- Formas y colores salen de la referencia, como dice el informe. Las tres desviaciones de color
  están justificadas a la vista.

## Lo que encontré y arreglé (en `src/pot.ts`)

1. **El verdín del cobre era una franja pareja de dos tonos al pie**, que se leía como un
   esmalte sumergido, no como pátina (en la urna, el pie entero quedaba turquesa). Ahora se
   junta a manchones: lomas de alto desparejo que suben desde el pie, más altas donde llega un
   chorro, en una sola figura y un poco transparente.
2. **El cobre se leía como barro**, sobre todo en latte. Le agregué los reflejos en bandas del
   metal: una luz cálida ancha, una banda oscura al lado y el segundo reflejo que ya tenía.
3. **La esfera de vidrio, en mocha, no mostraba sus capas.** La tierra vista por dentro era
   del color de la tierra vista desde arriba (casi el fondo de mocha), y el carbón (`chipBlack`,
   `#181825`) quedaba más *claro* que la tierra. Ahora la tierra de costado es parda (mezcla con
   la madera de la paleta) y el carbón es la tierra oscurecida: grava, carbón y tierra se leen en
   los dos temas.
4. **El hilo de la kokedama se juntaba abajo** en algunas semillas (la 3 dejaba la cúpula
   pelada): todas las vueltas se arqueaban hacia abajo porque la inclinación siempre era
   positiva. Una de cada tres vueltas va ahora hacia arriba. Prueba nueva en
   `test/pots.test.ts`.
5. **Lo pintado en caras planas se curvaba como en un cilindro**: en el cajón, la bandeja y la
   jardinera cuadrada, las rayas salían en arco y los lunares escorzados hacia los bordes. En
   una boca rectangular ahora van derechos y sin escorzo.
6. **El sello del cajón se leía como el tirador de un cajón de mueble** (un rectángulo con una
   raya). Ahora es un óvalo con letras, como el sello EPAL, apenas marcado.
7. **El terrazo era lo más caro de pintar** (hasta 2,4 ms por imagen, una sola vez): rellenaba
   cada fragmento por separado. Ahora va un trazo por color: 1,7 ms el peor caso, 0,43 ms en
   promedio entre las 240 combinaciones.

README: dos filas de la tabla de terminaciones (pintado y cobre) dicen lo nuevo. Pruebas: 72
(las 71 de la pista y la del hilo y el verdín), todas verdes; `npm run check` limpio.

Capturas en `capturas/revision/`: `formas-mocha.png`, `formas-mocha-x4.png`,
`terminaciones-latte-x3.png`, `terminaciones-mocha-x3.png`, `colgados-latte.png`,
`caidas-lab-mocha.png`, `cobre-vidrio-antes.png` y `cobre-vidrio-despues.png`,
`kokedama-pintado-despues.png`, `formas-nuevas-mocha-x5.png`, `final-x5.png`.

## Lo que queda (no lo arreglé)

- **Lo sólido sigue siendo una caja.** En la kokedama, una hoja que se apoya en la esquina de
  la caja queda unos 3 px en el aire, fuera de la bola. En la esfera, la cúpula de vidrio no es
  sólida: una hoja cae sobre la tierra a la altura del ecuador aunque entre por fuera de la
  abertura. Arreglarlo pide que un macetero aporte más de una caja o una silueta, y eso toca
  `plant.ts` y `garden.ts`, que no son de esta pista. Es para la integración.
- **La cúpula de la esfera va detrás de la planta** (el macetero se pinta antes que la planta en
  `garden.ts`). Con el vidrio casi transparente se lee bien, pero un vidrio de verdad pediría
  pintar el macetero en dos capas.
- **El estilo `ink`** (`render/canvas.ts`, de t1) dibuja el contorno con `half` y no dibuja la
  cúpula de la esfera ni la de la kokedama.
- **La primera vez que se pinta una página con muchos maceteros** cuesta un cuadro largo: unos
  0,4 ms por macetero, todos en el primer cuadro (16 maceteros, unos 7 ms una sola vez). Si una
  página llega a tener decenas, convendría repartir la pintura en varios cuadros.
- **El README todavía dice «65 pruebas» y «141 kB»** (el paquete pesa ahora 172 kB, 52 kB
  comprimido). No lo cambié para no chocar con las otras ramas: es de la integración.
- El vivero y la landing no usan todavía las formas nuevas: también es de la integración (las
  parejas que propone la referencia están en el informe).
