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
