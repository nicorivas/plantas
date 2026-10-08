# Plan de b2-hojas

Rosetas, follaje de interior y la calidad de cada hoja en 3D. Rama `b2-hojas`, puerto 5362.

## Lo que veo antes de empezar

Las rosetas (Monstera, alocasia, calathea, banano…) crecen en un plano: el 3D es el 2D con
sombra. Cada pecíolo sale en abanico en la página y cada lámina queda de frente, sin escorzo, sin
canto y sin envés. Las especies de `foliage.ts` y las curvas elásticas, igual. El aspecto 3D de
cada hoja sale de tres rasgos del genoma (`leafLook3D`): no hay brillo, ni terciopelo, ni cera.

## Qué voy a hacer, en este orden

1. **Levantar la roseta a 3D** (`rosette.ts`). La curva elástica de cada pecíolo sigue igual,
   pero en un plano vertical girado alrededor del eje de la planta: cada pecíolo tiene su
   azimut (repartido con el ángulo áureo, corrido hacia quien mira y recortado por la pared).
   El abanico pasa a ser una cúpula: hojas que vienen hacia quien mira, otras que se alejan,
   escorzo. Choque al crecer en 3D (`segmentHitsAny3`). Un `depth` por especie para que la mata
   tenga dónde crecer delante de la pared.
2. **Orientar cada lámina** (`leafPose`): la punta sigue al pecíolo, cuelga lo que dice `hang`
   en su plano vertical, y la cara de arriba mira al cielo, girada sobre su nervio hacia la luz y
   hacia quien mira. Las que cuelgan muestran el envés cuando toca.
3. **El aspecto de cada genoma** (`LeafLook3D` por genoma en `leaves/spec.ts`): doblez, curva,
   translucidez y redondez, más brillo (especular: gomero, Monstera, aráceas), terciopelo
   (anthurium, alocasia Frydek), cera del envés. En `materials.ts`, como uniformes por planta.
4. **`foliage.ts` y `elastica.ts`**: Sansevieria, cinta, palmeras, Strelitzia, gomero,
   Zamioculcas, espatifilo, orquídea, con el mismo levantamiento (los tallos y frondas con
   azimut, los folíolos orientados).
5. **Mirar y medir**: `lab.html` (con una vista de costado y lado a lado 2D/3D), en los dos
   temas; penetración 0 quieta y con scroll; CPU y GPU con `stats()`. Pruebas en node: la mata
   tiene fondo, nada detrás de la pared, nada dentro de un prisma, las hojas con orientación.

Archivos ajenos que puedo tener que tocar (lo mínimo, y lo digo en el informe):
`render3d/plant3d.ts` (pasar el aspecto al material) y quizás `renderer3d.ts`/`light.ts`.
