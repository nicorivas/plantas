# t4-cactus: plan

Pedido 6 de Nico: agregar cactus. No son ramas con hojas: son volúmenes con costillas.

## Qué voy a hacer

1. **`src/render/body.ts` (nuevo)**: el dibujo de un cuerpo de cactus. Para cada cadena de
   segmentos (un tallo, un brazo, una paleta) se arma una vez, en el marco del segmento, la
   silueta (festoneada por las costillas del borde), las caras de las costillas en 3–5 tonos
   planos según la normal (luz arriba a la izquierda, ref. §1), las crestas, areolas
   desfasadas medio paso, espinas largas solo en el borde (`|sin θ| > 0,6`) y cortas o de
   punta al frente, lana en la corona, flores y frutos. Todo en `Path2D` cacheados por
   esqueleto y paleta, y en cada cuadro se estampa cada segmento con su transformación
   (como la corteza). Paletas: cuerpo de cladodio plano (Opuntia, Schlumbergera) con escorzo
   `|cos ψ|`, gloquidios en quincunce.
2. **`src/species/cactus.ts` (nuevo)**: `cactus(opciones)` genérico y presets con nombre:
   `saguaro`, `quisco`, `barrel` (Echinocactus), `mammillaria` (grupo con lana), `copiapoa`,
   `opuntia`, `trigona` (Euphorbia), `oldMan` (Cephalocereus) y `schlumbergera` (colgante).
   El esqueleto lleva el radio del cuerpo en cada nodo; un campo nuevo en `Look` (`body`)
   le dice al dibujo que es un cuerpo y no ramas. Los brazos nacen de lado, hacen el codo de
   1–1,5 diámetros y suben; si el brazo (inflado por su radio) toca un div, se acorta o no
   nace. Colores con las recetas de la §5 de la referencia.
3. **Rigidez**: `bend` ≈ 0,04 rad en los columnares; en Opuntia y Schlumbergera cede la unión
   (segmentos cortos y finos en las articulaciones). En `physics/bend.ts`, una opción para que
   el radio de choque de un cuerpo sea su radio real (no el tope de 3 px de las ramas).
4. **Exportar** en `src/index.ts` (una línea), sección en el `README.md`, y una hoja de
   contacto `demo/cactus.html` con todos en maceta, mocha y latte, y una tarjeta encima de un
   saguaro para ver los brazos esquivar.
5. **Pruebas** (`test/cactus.test.ts`): esqueleto válido y determinista; ningún nodo ni cuerpo
   (inflado por su radio) dentro de un div; con una tarjeta encima los brazos la esquivan;
   respuesta a un golpe pequeña (casi rígido); viento fuerte con una caja que barre, sin
   penetración.

## Orden

Antes (captura) → body.ts + saguaro mínimo → mirar → costillas/espinas → resto de formas una
por una mirando hojas de contacto de 4 → física/rigidez → pruebas → medidas (penetración y
cuadro en lab y en cactus.html) → README → informe → commit.

## Cómo verifico

- `npm test` y `npm run check` en verde.
- `garden.penetration()` = 0 en ramas, hojas y caídas en el lab y en `cactus.html`.
- `stats().frameMs` por debajo de ~8 ms (cuerpos cacheados, sin texturas por cuadro).
- Hojas de contacto en mocha y latte (pocas capturas: tope de ~20 imágenes).
