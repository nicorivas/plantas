# Plan del renderizador 3D (tanda A, punto 3)

Todo nuevo va en `src/render3d/`, separado en lo que **construye** (funciones puras que devuelven
arreglos: se prueban en node) y lo que **dibuja** (three.js, solo en el navegador).

1. **Ejes.** El mundo de three queda en coordenadas de página: un grupo raíz con escala y = −1
   contiene todo (three invierte el giro de las caras solo). La cámara es ortográfica, de frente,
   y se mueve con el scroll en el mismo cuadro en que se leen las cajas.
2. **Luz de la paleta** (`light.ts`, puro): sol direccional de arriba a la izquierda y algo de
   frente, hemisferio cielo/suelo, colores mezclados desde mocha/latte, intensidades que suman
   ≈ π para que una hoja de frente salga con su color de paleta.
3. **Pose en textura** (`pose.ts`): una `DataTexture` RGBA32F por planta, dos texeles por nodo
   (posición, cuaternión del doblado). Las ramas se arman en reposo una vez y el sombreador de
   vértices las lleva a la pose.
4. **Ramas** (`tubes.ts`): cadenas por continuación (la hija más gruesa sigue a la madre),
   marcos por doble reflexión, un anillo por nodo, lados según el radio, las laterales
   arrancan dentro de la madre; crecer (birth/progress) en el sombreador. Corteza: una baldosa
   por especie pintada por familia (`bark3d.ts`) como albedo + relieve; las ramitas con el
   color de su tono.
5. **Hojas** (`atlas.ts`, `leaves3d.ts`): variantes por planta (todas si son pocas; si no,
   cuantiles de madurez y edad), haz y envés pintados sin luz con `leaves/draw.ts`; una
   `InstancedMesh` por planta, cuadro subdividido doblado por el nervio y curvado; normales
   esféricas de la copa, oscurecimiento del interior, contraluz; sombra con el mismo vértice.
   Flores como instancias en el mismo atlas.
6. **Hojas que caen**: instancias por atlas, orientación de la física.
7. **Maceteros**: cuerpo de revolución desde `geom.half`, borde y tierra.
8. **Sombras y tarjetas**: `ShadowMaterial` en la pared (z = 0) y en la cara de adelante de
   cada tarjeta que flota; un plano que solo escribe profundidad en su cara de atrás tapa lo
   que pasa detrás. Cámara de sombra ceñida a la ventana y redondeada a texel.
9. **`renderer: "2d" | "3d"`** en `Garden` (3D si hay WebGL2). Lo que el 3D aún no sabe
   dibujar (cuerpos de cactus) cae al dibujo 2D en un lienzo encima, planta entera.
   Un registro de dibujos (`registry.ts`) para que la tanda B agregue los suyos.
10. **Páginas**: `comparar.html` (el mismo árbol en 2D y 3D lado a lado) y `flota.html` en 3D.
11. **Medir**: `stats()` con `gpuMs` (EXT_disjoint_timer_query_webgl2), CPU por cuadro,
    penetración; mocha y latte; demo, vivero, landing, gigante.
12. `ARQUITECTURA-3D.md` con los contratos; pruebas en `test/render3d.test.ts`.
