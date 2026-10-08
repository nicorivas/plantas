# Plan de b4-volumenes: maceteros, cactus y suculentas en 3D

Lo que vi antes de tocar nada (`capturas/antes-*.jpg`): los cactus van enteros al respaldo 2D
(`fallback` = 14 en `cactus.html`); los maceteros son cuerpos de revolución de color plano, sin
boca, sin tierra, sin terminación; la kokedama es medio bol verde y la esfera de vidrio, un bol
opaco; las suculentas son tarjetas planas con el dibujo 2D encima.

Orden, de lo que más cambia a lo que menos:

1. **Cactus con cuerpo 3D** (`render3d/body3d.ts`, nuevo; `registerPlantDrawer` exclusivo).
   Cada parte es rígida, como en 2D: una textura chica con la pose de cada parte (base, giro
   de la cuerda, crecer). En el marco de la parte, todo puro y probado en node:
   - el cuerpo: secciones en estrella `r(θ) = R(s)·(1 − d·(1 − |cos(Nθ/2)|^q))` (arquitectura-3d
     §8) a lo largo del eje suavizado, con torsión, cúpula y oscuro en los valles; paletas y
     eslabones con sección elíptica girada `facing`, dientes en el eslabón;
   - areolas, tubérculos, espinas (cintas que miran a la cámara), pelo, flores (embudo de
     tépalos en instancias) y frutos, por instancias.
   En `species/cactus.ts`: brazos con azimut (vienen hacia quien mira o se alejan) y paletas
   hijas corridas en z según su `facing`, sin pasar detrás de la pared.
2. **Maceteros**: la boca a la vista (el macetero se inclina unos grados hacia quien mira, como
   el 2D muestra la elipse), la tierra con grumos, las 16 terminaciones como textura pintada con
   el mismo dibujo del 2D proyectado de frente (sin las bandas de luz: la luz la pone la escena),
   brillo en los esmaltes y el cobre, la esfera de vidrio transparente con las capas de tierra
   adentro, la kokedama como bola entera con hilo, y las cuerdas.
3. **Suculentas** con hojas carnosas en malla 3D (`render3d/succulent3d.ts`): una malla de hoja
   con grosor (cara de arriba plana, quilla abajo) por instancias, orientada con la dirección 3D
   real que la especie ya calcula (azimut áureo y elevación) y que hoy solo proyecta. Pruina,
   punta roja, ventana, bandas en el sombreador.

Medir en cada paso: `fallback`, `penetration()` (quieta y con scroll), `frameMs`, `gpuMs`,
`drawCalls`; mirar en mocha y latte contra el 2D y contra las referencias
(`cactus-y-suculentas.md`, `especies-y-maceteros.md`, `arquitectura-3d.md` §6 y §8).
