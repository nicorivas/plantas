# Plan de b3-guias

Pista de la tanda B: enredaderas, pasto, flores, helechos, lo que cae, sombras y viento.
Rama `b3-guias`, puerto 5363, sesión de navegador `b3-guias`.

1. **Mirar antes.** `flota.html`, la demo (hiedra, pasto, flores, pothos colgado) y `lab.html`
   con `vine`, `grass`, `flowers`, `fern`, en 3D y 2D, en mocha y latte. Capturas «antes».
2. **Enredaderas en 3D** (`species/vine.ts`). El tallo que abraza la tarjeta deja de estar en
   un plano: ondula en z pegado al soporte, las hojas de la hiedra se orientan con la cara hacia
   afuera (mosaico foliar, normal ≈ z, `referencias/arquitectura-3d.md` §7), las guías que
   cuelgan se separan de la pared y giran algo en z, los zarcillos son hélices. Chocar en 3D al
   crecer (`segmentHitsAny3`). **El paso por detrás**: si la enredadera abraza una tarjeta que
   flota, o si una guía topa con una, el tallo cruza por el hueco (`z < back`) y reaparece al otro
   lado, como un tejido. Prueba en node: nodos detrás de la tarjeta y 0 dentro.
3. **`flota.html`** que lo luzca: una enredadera que teje por detrás de la tarjeta que flota y
   reaparece, además del árbol.
4. **Pasto y flores** (`species/meadow.ts`): matas con profundidad. Macollos dísticos de 2–5
   hojas con azimut al azar (§6), repartidos en z sobre la cara de arriba del soporte; flores
   con la vara inclinada también en z y la cabeza mirando arriba y hacia quien mira.
5. **El helecho** a `species/fern.ts` (reexportado desde `conifer.ts` para no romper
   importaciones): frondas repartidas en azimut alrededor de la corona, pinnas con orientación
   (el plano de la fronda), las de afuera arqueadas hacia el lector y los costados.
6. **Lo que cae** (`physics/leaves.ts`): revisar que aleteo y tumbo se lean en 3D (giro sobre el
   eje largo, ladeo que muestra la cara y el canto); si se ven planas, curvatura por hoja.
7. **Sombras**: `Garden({ shadow })` para su intensidad (0 las apaga, 1 la de hoy); la sombra no
   cae en la pared por debajo del sólido en que se apoya la planta (franja bajo el sólido en la
   máscara, del alto de la sombra de lo más adelante). **Viento** con algo de z que varía en el
   espacio (`physics/wind.ts`).
8. Medir: `penetration()` quieta y con scroll, `frameMs`, `gpuMs`; pruebas nuevas en
   `test/guias.test.ts`; `npm test` y `npm run check`; informe y commit.

Toco con cuidado `garden.ts` (opción de sombras), `renderer3d.ts` (sombra bajo el sólido) y
`light.ts` (intensidad), y digo cada edición en el informe.

Estado (10-oct, 21:05): hecho todo lo de arriba; lo que se hizo, se decidió y se midió está en `informe.md`.
