# Plan de b1-arboles: copas que pesan

1. **Antes.** Capturas de `comparar.html` (roble, arce, abedul, piñonero) en 2D y 3D, mocha y latte,
   y del gigante; cobertura (`copa.py`) y luz por cuadrante (`cuadrantes.py`), CPU y GPU.
2. **Racimos de hojas** (`render3d/clusters.ts`, nuevo, más un campo opcional en el esqueleto). Una
   ramita con 5 a 15 hojas que viaja rígida con la pose de su nodo (la textura de pose: nada de física
   por hoja). Cada racimo cabe en una esfera de radio R alrededor de su nodo, y ese R es la
   holgura de colisión del nodo en el doblado (`setClearance`): ninguna hoja del racimo puede
   entrar en un prisma aunque la rama se mueva. Se dibujan como instancias extra de la malla de
   hojas de la planta (mismo atlas y material: ninguna llamada de dibujo nueva). La penetración
   de los racimos se mide (esfera contra prisma).
3. **Follaje como masa.** Racimos en las puntas y en los dardos de las ramitas de la periferia,
   menos hojas sueltas adentro; el interior en sombra; las ramitas finas tapadas. Metas: cobertura
   de la elipse ≥ 70 % en roble y arce, contraste por cuadrante en los dos temas, el arce sin
   cáscara hueca.
4. **Arquitectura por especie**: haya en planos, araucaria en verticilos de cinco con ramitas en
   peine, piñonero en sombrilla, ciprés columnar, sauce que llora en 3D, abedul colgante; los 12
   árboles, el arbusto y la conífera.
5. **El gigante**: lleno, en presupuesto con scroll, y el tronco grueso fuera de los sólidos.
6. **`comparar.html`** con varios árboles en 2D y 3D lado a lado.
7. Pruebas en node, `npm test` y `npm run check`, informe y commit.

## Estado (10-oct, 20:25)

Hecho todo lo de arriba salvo lo que queda en `informe.md` («Pendientes»). Las metas: roble 70–74 %
de su elipse (≥ 70 % cumplido), arce 64–69 % (casi), contraste por cuadrante ×1,3 a ×1,75 en los dos
temas, el arce sin cáscara hueca. El gigante: lleno y en presupuesto; el tronco no entra en los
sólidos (los 6 px eran de la medida).
