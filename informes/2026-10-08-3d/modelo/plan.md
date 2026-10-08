# Plan del modelo 3D (tanda A, punto 2)

Ejes del modelo: las coordenadas de página de siempre (x a la derecha, y hacia abajo) más z
hacia quien mira, con la pared en z = 0. El modelo no da vuelta la y: el renderizador 3D hace
y_mundo = −y_página al subir los datos. Así todo lo que ya calza con el DOM sigue calzando.

1. **Geometría** (`core/geom.ts`, `core/quat.ts` nuevo). `Box.back` = la cara de atrás del
   prisma (0 por omisión). `penetration3`, `segmentHitsAny3`, `insideAny3`, `exit3`/`pushOut3`
   con una salida más: hacia atrás, al hueco de una tarjeta que flota. Cuaterniones y marcos.
2. **El mundo** (`dom.ts`). `data-depth="60"` en un sólido: espacio detrás, en px. Grosor de la
   tarjeta: `data-thickness` o la opción `cardThickness` (4 px). `Tracked.back/front`, `Solid.back`.
3. **Esqueleto** (`skeleton.ts`). `z` por nodo; por hoja, `tip` y `normal` de reposo (si no
   vienen, se deducen del ángulo 2D: la hoja en el plano de su planta); `crown` (centro y radios
   de la copa) para el renderizador. El constructor recibe el z de su plano.
4. **Doblado** (`physics/bend.ts`). Dos grados por segmento (θa, θb) alrededor de dos ejes
   perpendiculares al segmento en reposo; pose por nodo = cuaternión desde el reposo + posición.
   Misma flexibilidad normalizada: `bend` sigue en radianes. Colisión con prismas y con la pared.
   El viento suma algo de z.
5. **Hojas** (`physics/leaves.ts`). Colgadas: orientación 3D que sigue al cuaternión de su nodo,
   aleteo como hoy (giro en el plano de la página) más la torsión sobre el nervio; sondas en 3D.
   Caídas: posición y orientación 3D, aleteo o tumbo por hoja en un plano vertical que precesa
   (Andersen 2005 de forma cinemática), se apoyan en la cara de arriba de un prisma y pasan por
   detrás de una tarjeta que flota.
6. **Árbol y arbusto en 3D** (`tree.ts`, `architecture.ts`, `colonize.ts`, `light.ts`,
   `phyllotaxis.ts` nuevo). Pie cerca de la pared y copa apartada (kz ≈ 0,6), tronco que se
   inclina hacia afuera; ramas madre con azimut real; atractores en volumen; colonización y
   suavizado en 3D; el peso en 3D; hojas por la receta §3 de `arquitectura-3d.md` (μ, ν por
   especie). Lo que ya está (luz, arquitectura, alometría, cortezas) se conserva.
7. **El resto, levantado**: cada especie crece en el plano z de su base (`new SkeletonBuilder(ctx.z)`).
   La base: macetero apoyado con su fondo contra la pared, tarjeta que flota → delante de ella.
8. **Dibujo 2D**: la proyección, por capas de z de atrás hacia adelante, con las tarjetas que
   flotan recortando lo que pasa detrás; hojas escorzadas.
9. **Pruebas** (las de hoy adaptadas, y nuevas de geometría 3D, doblado, árbol, hojas que caen,
   tarjeta que flota) y una página `demo/flota.html`. Medir penetración y ms en el navegador.
