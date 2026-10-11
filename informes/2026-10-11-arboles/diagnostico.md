# Árboles que crecían solo hacia adelante (11-oct-2026)

Nico, el 11-oct: «Creo que el generador de árboles no ha sido realmente actualizado a 3D, en el
sentido de que pareciera que las ramas tienden a concentrarse en el plano y no crecen
uniformemente en todas direcciones. Revisa esto primero y dame tu diagnóstico.»

## Lo que pasaba

Las ramas no estaban en un plano: se movían en profundidad tanto como de lado (Σ|dz| / Σ|dx| ≈ 1,1).
Pero **crecían casi solo hacia quien mira**. El pie nacía cerca de la pared, la copa se centraba
mucho más adelante y el tronco solo se inclinaba unos 20 px para llegar a ella. Así la copa entera
crecía hacia adelante desde un tronco en su borde de atrás: vista desde arriba era un medio disco,
un abanico, y no un círculo alrededor del tronco. Con la cámara ortográfica de frente, las ramas
que vienen hacia quien mira se ven de punta, así que de frente quedaban a la vista los brazos
laterales: la «Y» plana del roble.

Medido en los once árboles con nombre, sin contenido alrededor (`test/zz-plano.test.ts`):

- Las ramas avanzaban hacia quien mira entre 3 y 8 veces más que hacia la pared. En ocho sectores
  de dirección (lo parejo es 12,5 % en cada uno), hacia la pared iba entre 6 y 12 % del largo de
  las ramas, y hacia quien mira, entre 60 y 75 %.
- Las ramas madre que salían hacia la pared se detenían pronto: en el roble, 31 px contra 200.
- El fondo de la copa era 0,53 a 0,68 de su ancho (a propósito: `depth` 0,6, con tope de 180 px).
- De costado, el tronco hacía una J: salía de la pared y se inclinaba hacia la copa.

Las causas, en `src/species/tree.ts`: la profundidad del pie era 0,3 del fondo de la copa; el
centro de la copa, `wall + rz + step`; el tronco se inclinaba como mucho 0,2 del alto de la base
de la copa; y la copa era 0,6 de su ancho en fondo, con tope de 180 px.

## Lo que se cambió

- El pie nace bajo el centro de la copa (la profundidad de la especie es el medio fondo de la copa
  más un paso) y el tronco sube derecho. Si un macetero fija el pie más atrás, la copa se aparta
  hasta medio fondo y la pared recorta el resto, como en un árbol contra un muro.
- La copa es más honda: `depth` 0,9 por omisión (0,85 en el arbusto), con tope de 240 px de medio
  fondo.
- El arbusto, igual: sus tallos nacen bajo el centro de la mata.

| | hacia quien mira / hacia la pared | fondo / ancho (σz/σx) | por sector |
|---|---|---|---|
| Roble, antes | 8,2 | 0,62 | 1 a 33 % |
| Roble, ahora | 1,2 | 0,89 | 9 a 17 % |
| Los once, ahora | 0,9 a 1,3 | 0,79 a 0,94 | 6 a 22 % |

`capturas/esqueletos-antes-despues.jpg`: el roble y el haya de frente, de costado y desde arriba,
antes y ahora. `capturas/roble-de-frente-y-costado.jpg`: tres robles en `lab.html?lado=1`, antes
(arriba) y ahora. `capturas/comparar-antes-despues.jpg`: `comparar.html`.

## Lo que cuesta

- La sombra de la copa cae un poco más lejos sobre la página, porque la copa está más adelante (el
  centro del roble pasó de 128 a 188 px de la pared). Con el sol de las sombras, `toShadow` =
  (−0,30; −0,45; 0,84), son unos 20 px más hacia abajo y la derecha.
- CPU: medido alternando antes y ahora en el M2 con la GPU real, la mediana sube algo en la demo,
  el gigante y `flota.html` (de 0 a 0,5 ms), dentro del ruido de una máquina con otras sesiones.
  La demo con scroll ya estaba en el borde de los 8 ms de p90 antes del cambio (8,2 a 9,3 hoy).
- Penetración 0 en la demo, el vivero, la landing, el gigante, `flota.html` y `comparar.html`.

## Cómo repetirlo

    PLANO=<carpeta> nice -n 10 npx vitest run test/zz-plano.test.ts
    python3 informes/2026-10-11-arboles/vistas.py <carpeta> oak beech

# Hojas que tiritaban contra el suelo

Nico, el mismo día: «algunas hojas quedan tiritando, generalmente cuando colisionan con el piso,
vuelve arriba y colisionan de nuevo de forma poco realista».

**Por qué.** El aleteo de una hoja colgada es un resorte que la lleva a su reposo. Si ese reposo
queda dentro del suelo (o de un div), en cada cuadro el resorte la metía, la colisión la sacaba
girándola de a 0,12 rad (7°, así que se pasaba de largo) y le daba vuelta la velocidad
(`vel *= -0,25`): la hoja rebotaba y volvía a entrar. En el helecho de Boston sobre el suelo, 133
de sus 604 hojas cambiaban de sentido ~12 veces por segundo, con viento o sin él
(`test/zz-tiritar.test.ts`).

**El arreglo** (`src/physics/leaves.ts`):
- el borde exacto: entre el último giro que entraba y el primero que sale, por bisección;
- un choque sin rebote: la velocidad que la llevaba hacia adentro se pierde;
- la hoja se asienta (`seat`): su resorte pasa a tirar hacia donde quedó apoyada, un pelo afuera
  del borde, y cuando queda libre vuelve a su reposo en ~1,5 s;
- primero se prueba el lado por donde salió la última vez, para que no salte de un lado al otro;
- una hoja acorralada (ningún giro la saca) solo se voltea en z si volteada queda libre: antes se
  volteaba y desvolteaba cada pocos cuadros; y su giro se afina en continuo, no de a 0,12.

| | cambios de sentido por hoja y segundo | \|Δφ\| medio por cuadro |
|---|---|---|
| Helecho de Boston, antes | 12,4 | 0,030 |
| Helecho de Boston, ahora | 0 | 0,0006 |

En el navegador (180 cuadros, GPU del M2), hojas que cambian de sentido 6 veces o más: `guias.html`
125 → 2 y `macetas.html` 13 → 0. Penetración 0. Queda una hoja de la peperomia, acorralada contra
el suelo, que con viento salta ~0,1 rad menos de una vez por segundo.

# Lo que cuestan los dos arreglos

En la demo con scroll, alternando la versión de antes (servida aparte) y la de ahora tres veces,
con el laptop cargado (carga ~5): mediana 4,9 → 5,4 ms y p90 9,4 → 10,4 ms. Las copas más hondas
tienen 13 % más hojas en la demo (9.198 → 10.389) y 4 % más nodos. Las dos versiones pasan los 8 ms
de p90 en esta máquina hoy; en las revisiones de la semana, con el laptop tranquilo, la demo daba
5,4 a 7,2.

# El vivero a escala (primer par: roble y Monstera)

Nico: «Mejora el vivero para que la escala de las plantas sea consistente y real. Se debería poder
elegir el tamaño de las plantas y los árboles. Esto lo puedes implementar para un par primero antes
de escalarlo.» Eligió una escala fija (1 px = 0,5 cm, la vitrina crece si no cabe) y empezar por el
roble y la Monstera.

Antes, cada planta tenía un tamaño en px elegido para verse bien: la Monstera 200 px, el roble 330,
el tulipán agrandado hasta llenar la vitrina (casi el alto del roble), y las hojas de los árboles
unas 5 veces más grandes que las reales respecto de su copa.

Ahora el roble (1, 3 y 6 m) y la Monstera (40 cm, 85 cm y 1,45 m) traen sus medidas en cm
(`REAL` en `demo/index.html`) y se pasan a px con `PX_CM = 2`. La Monstera crecida mide ~1,12 veces
su `height` y abre sus hojas más de lo que dice `spread`: los números están calibrados midiendo la
planta crecida. Penetración 0 en los seis tamaños, a 1440 y a 390 px; sin scroll lateral.

Lo que falta para pasarlo a todas: las medidas reales de cada especie (alto, hoja, maceta) y una
decisión sobre las flores (a escala, un tulipán de 40 cm mide 80 px y su flor ~10 px: en la
vitrina se ven chicas, que es lo real) y sobre los catálogos (las celdas no pueden mostrar un
roble a la misma escala que un tulipán).

# El vivero, todavía en un plano (11-oct, tarde)

Nico: «Me da la sensación de que el vivero sigue imponiendo árboles y plantas en un plano, se
ajustó también?». No: el arreglo de la mañana fue solo del generador de árboles y del arbusto.
`test/zz-fondo.test.ts` (FONDO=<carpeta>) hace crecer cada planta del vivero con el pie donde lo
pone el vivero y con el pie lejos de la pared (z 400), y mide nodos y puntas de hoja respecto del pie.

| | σz/σx en el vivero | adelante/atrás en el vivero | lejos de la pared: σz/σx, adelante/atrás | hojas: \|tz\|/\|tx\| |
|---|---|---|---|---|
| Roble (sin macetero) | 0,90 | 1,0 | 0,90; 1,0 | 0,83 |
| Monstera | 0,47 | 2,3 | 0,65; 1,4 | 0,46 |
| Monstera 85 cm a escala | 0,52 | 1,6 | 0,71; 1,0 | 0,57 |
| Areca | 0,42 | 4,8 | 0,53; 2,1 | 0,98 |
| Kentia | 0,58 | 2,9 | 0,78; 1,3 | 1,01 |
| Olivo (en macetero) | 1,07 | 34 | 0,87; 1,0 | 1,00 |
| Calathea, Alocasia, Anthurium | 0,26 a 0,41 | 1,2 a 2,4 | 0,33 a 0,47 | 0,26 a 0,56 |
| Strelitzia | 0,11 | 2,5 | 0,12; 2,2 | 0,28 |

Tres causas:
1. **El macetero, contra la pared.** `Plant.baseZ()`: con macetero, el pie queda a medio ancho del
   macetero de la pared (26 a 66 px), aunque la planta abra 100 o 190 px de costado. Lo que crecería
   hacia atrás se gira hacia el costado (`fitAzimuth`) o hacia adelante. El olivo en macetero vuelve
   a ser el abanico de antes: su copa entera queda delante del tronco.
2. **Las de follaje son más planas por diseño, aun lejos de la pared.** La mata se reparte en una
   elipse de fondo 0,8 del ancho (`crowns`), y las láminas se giran hacia una luz que viene de
   adelante (`towardLight`, z 1) y hacia quien mira (`faceViewer`): las hojas apuntan de costado 2
   a 4 veces más que en profundidad. La Strelitzia y la orquídea son abanicos puestos de frente a
   propósito.
3. **La cámara**, ortográfica y de frente: aun una planta redonda muestra su fondo solo por lo que
   tapa, la luz y la sombra. En el vivero no hay cómo verla de costado.

## Lo que se cambió (Nico: «Sí dale con todas»)

Las tres cosas, para todas las plantas del vivero:

1. **De pie en medio de la mesa** (`z: "free"` en `Plant`). La planta crece una vez lejos de la
   pared, se mide cuánto se va hacia atrás y su base (o el eje del macetero) queda eso más 6 px
   adelante. La vitrina lo usa; en la página los maceteros siguen contra la pared, como en una
   repisa.
2. **Matas y hojas hacia todos lados.**
   - Los brotes de cada mata se reparten en un disco de la tierra (Vogel) y no en una fila a lo
     ancho: rosetas, follaje, palmeras, helechos, flores, hijuelos de suculentas y cabezas de cactus.
   - Las láminas de follaje se giran a una luz que viene sobre todo de arriba (`[u, 0,6]`; antes
     `[u/2, 1]`, de frente) y la punta puede apuntar hasta 0,75 en z (antes 0,45).
   - Los abanicos dísticos (calathea, maranta) son de cada brote. Uno solo (la ave del paraíso, la
     orquídea) se pone de frente o de tres cuartos, y no siempre en el plano de la página.
   - Las paletas de la tuna y los eslabones del cactus de Navidad crecen en el plano de su madre,
     girado. Las horquetas del jade se abren cada una en el plano perpendicular a la anterior.
   - Los brazos del saguaro salen a cualquier lado. El abeto es tan hondo como ancho (antes 0,6).
3. **El macetero tiene fondo.** Como sólido, el macetero era un prisma hasta quien mira, como el
   texto: lo que colgaba solo podía caer por los costados. Ahora su prisma termina en su diámetro
   (`Box.front`, `potDepth`), y por delante y por detrás de él puede colgar algo.
   - Con eso, la enredadera en macetero ya no abraza su contorno como el de una tarjeta. Sus guías
     salen de la tierra hacia todos lados y cuelgan por fuera (`species/trail.ts`).
   - Lo mismo la cola de burro y el collar de perlas.
   - El pasto y los prados en macetero se reparten en su tierra, no en franjas desde la pared.
4. **De costado** (`Garden.sideView`). Un recuadro bajo la vitrina dibuja la misma planta vista
   desde la izquierda: la pared a la izquierda, quien mira a la derecha. Es una segunda pasada del
   renderizador 3D, solo con la planta y su macetero.

Fondo / ancho de la planta de pie (σz/σx de nodos y puntas de hoja, `test/zz-fondo.test.ts`; 1 es
redonda vista desde arriba):

| | antes | ahora |
|---|---|---|
| Follaje (21: Monstera, alocasia, calathea, ficus, anthurium, begonia…) | 0,32 a 0,95 (mediana 0,58) | 0,88 a 1,04 (mediana 0,94) |
| Palmeras, helechos, cinta, orquídea, ave del paraíso | 0,12 a 0,87 (mediana 0,34) | 0,66 a 1,02 (mediana 0,92) |
| Enredaderas y colgantes | 0,09 a 0,19 (mediana 0,14) | 0,98 a 1,08 (mediana 1,03) |
| Suculentas | 0,23 a 1,34 (mediana 0,83) | 0,98 a 1,29 (mediana 1,03) |
| Cactus de varias partes (tuna, Navidad, mammillaria, viejito) | 0,09 a 0,23 (mediana 0,14) | 0,72 a 1,07 (mediana 0,84) |
| Flores (28) | 0,25 a 1,15 (mediana 0,48) | 0,76 a 1,24 (mediana 0,99) |
| Árboles | 0,87 a 0,98 | 0,88 a 0,92 |

Las que quedan bajo 0,8 lo son por su forma: la orquídea (0,66) y la ave del paraíso (0,79) son
abanicos, y el ciprés es una columna.

Lo que no se hizo: asentar cada brote en la tierra que se ve a su profundidad. En 3D la boca del
macetero se inclina hacia quien mira (`mouthTilt`, hasta ~6 px), así que un brote de adelante puede
quedar unos px sobre la tierra; ajustarlo rompía la regla de que todo nace en el borde del macetero.

Pruebas: 682 pasan. Siete describían el diseño plano y se actualizaron:
- la z de la punta, hasta 0,75;
- el giro del pecíolo, medido en 3D;
- la enredadera y las colas, que cuelgan alrededor;
- la penetración de las suculentas, en 3D.

Penetración 0 en el vivero (diez plantas, a 1440 y 390 px, mocha y latte) y en las doce páginas de
la demo.

Costo, alternando antes y ahora tres veces con el laptop a carga ~4, en mediana / p90 de CPU:
- **Demo con scroll:** de 3,4 / 6,3 a 3,4 / 6,4 ms, con 11.066 hojas contra 10.389.
- **Vivero con la Monstera de 85 cm y la vista de costado:** de 1,5 / 4,0 a 1,7 / 4,3 ms.

`capturas/vivero-de-pie-y-de-costado.jpg`: diez plantas en la vitrina, cada una con su recuadro de
costado. `capturas/vivero-telefono-y-latte.jpg`: a 390 px y en latte.

## Girarla y verla desde arriba (Nico, el mismo día)

«Puedes agregar botones en el vivero para rotar el mismo árbol sobre su eje vertical, y también
para verlo desde arriba?»

- **Girar** (`Garden.turn`): el dibujo 3D de la planta gira alrededor del eje de su macetero, o del
  punto donde nace, con una matriz por objeto. La luz y la sombra son las de la escena, como en un
  plato giratorio. La física no gira (la penetración se sigue midiendo sin girar y da 0) y el
  macetero tampoco, porque es de revolución y su boca está inclinada hacia quien mira. En el
  vivero gira de a 45°, en 0,6 s.
- **Desde arriba** (`Garden.topView`): una cámara que mira hacia abajo dibuja la planta en la
  vitrina, sobre la mesa, en lugar de la vista de frente. La pared queda arriba y quien mira, abajo.
  Usa la escala de la página si cabe y esconde la regla.
- Las dos vistas (de costado y desde arriba) llevan el sol de la escena al espacio de su cámara:
  los materiales leen la dirección del sol en el espacio de la vista, que para la cámara de frente
  es el del mundo.

Probado con la Monstera a 0°, 45° y 90° y desde arriba, el roble de 3 m girado y desde arriba (una
copa redonda con las ramas saliendo del centro) y el pothos colgado desde arriba (un aro de guías).
Penetración 0, sin errores, sin scroll lateral a 390 px. Con `?renderer=2d` los botones y el
recuadro de costado se esconden.
`capturas/monstera-girada-y-desde-arriba.jpg` y `capturas/roble-y-pothos-desde-arriba.jpg`.

# La vitrina como vista, con zoom (11-oct, noche)

Nico: «La vista previa debería quedar del mismo tamaño, y ser más alta, en el vivero. Los niveles
de zoom deberían estar arriba de la vista previa. […] si el árbol no cabe se sale fuera de la vista.
Esto nos permite mantener la escala sin tener que escalar o hacer más grande el contenedor […]
debería ser flexible o configurable para, si se quiere, que las plantas interactúen con el
contenedor».

**En la biblioteca, `Garden.view(elemento, { scale, floor, contain })`** (`src/view.ts`):
- **El escenario.** El elemento pasa a ser una ventana a un escenario propio, en una región de la
  página lejos del contenido (x −40.000 y más allá), donde nada del DOM choca. Tiene un piso, ganchos
  para colgar (`vista.hook()`, sólidos solo si algo cuelga de ellos) y, con `contain`, paredes en los
  bordes del elemento a la escala del zoom.
- **Cómo se planta.** Las plantas se plantan con `on: vista` o en un gancho. Crecen y se simulan
  ahí, a la escala de la página.
- **Cómo se dibuja.** El renderizador las dibuja de frente en el rectángulo del elemento, con su
  zoom, y corta lo que no cabe. Dibuja también su sombra sobre una pared del escenario que termina
  en el piso (el mapa de sombras se rehace para el escenario).
- **El zoom.** `vista.setScale(k)` lo cambia: las colgadas siguen a su gancho, que se queda arriba
  de la vista. Con `contain`, mover las paredes hace volver a crecer a la planta.
- **Las otras vistas.** La de costado y la de arriba funcionan igual con una planta de una vista
  (desde arriba, al zoom de la vista).
- **En 2D** las plantas de una vista no se dibujan.

**En el vivero:**
- **La vitrina:** tiene un alto fijo (de 480 a 720 px según la ventana; 520 en el teléfono) y es
  una vista con piso a 34 px, sobre la mesa.
- **El zoom:** ×4, ×2, ×1, ×½ y ×¼, arriba de la vitrina, con lo que mide un px en las plantas a
  escala (a ×1, 5 mm).
- **La regla:** sigue el zoom, en una franja que la escena no tapa.
- **«Contener»:** la planta choca con los bordes de la vitrina, como antes.
- **Las flores** ya no se agrandan: está el zoom.
- **Los tamaños reales** ya no se deshabilitan: lo que no cabe se sale.

Revisado en el navegador:
- **El roble de 6 m:** a ×1 se sale por arriba y por los costados, a ×½ entra entero y a ×¼ queda
  chico.
- **Las demás:** el tulipán a ×4; el pothos colgado a ×2 y a ×½; la Monstera desde arriba; el roble
  de 3 m con «Contener».
- **En el teléfono:** sin scroll lateral.
- **Penetración** 0 en todo.

Un error que salió y se corrigió: el gancho de las colgadas era sólido aunque nada colgara, y el
roble se apartaba de esa viga invisible (crecía inclinado).

CPU del vivero con la Monstera, alternando la versión anterior y esta tres veces (laptop a carga
~5), en p90: de 4,2–4,3 a 4,3–4,5 ms, con 12 llamadas de dibujo menos en la pasada principal; la
pasada de la vista no entra en la medida de GPU. `capturas/vitrina-con-zoom.jpg`: el roble de 6 m a
×1, ×½ y ×¼.

## Mover la vista arrastrando

Nico: «implementa click + drag para mover la vista».

- **En la biblioteca:**
  - `ViewOptions.drag`: se arrastra dentro del elemento con el puntero (mouse o dedo,
    `touch-action: none`) y doble clic la centra.
  - `ViewOptions.onChange` avisa cuando la vista se mueve o cambia de zoom.
  - `vista.pan`, `panBy` y `resetPan` la mueven desde el código.
  - `vista.toScreen` y `vista.toStage` cuentan el movimiento.
  - **Hasta dónde se mueve:** lo justo para ver entera cada planta con 24 px de margen (el jardín
    pone en `vista.extent` lo que ocupan sus plantas), y nunca más abajo del piso.
  - Los ganchos y las paredes de `contain` son del escenario: no se mueven con la vista.
- **En el vivero:**
  - La mesa, la viga y las marcas de la regla se mueven con la escena; la regla mantiene el cero en
    el piso.
  - Al elegir otra planta la vista vuelve al centro, y desde arriba no se arrastra.
  - La mesa y la viga dejaron de ser sólidos del DOM, porque el piso y el gancho son los del
    escenario.

Probado con el roble de 6 m a ×1:
- **Hacia abajo 400 px:** la vista sube 2 m y la regla va de 2 a 5 m.
- **De costado:** se detiene en el borde de la copa.
- **Hacia el piso:** no baja de él.
- **Doble clic:** la centra.

Penetración 0. Prueba nueva en `test/vista.test.ts`.
