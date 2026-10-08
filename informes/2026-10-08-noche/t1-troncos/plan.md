# t1-troncos: plan

Pedidos 1, 4 y parte del 8: troncos con detalle, tamaños y ramaje realistas, árboles gigantes.
Referencia principal: `referencias/arboles-y-tallos.md` (sus «Qué tomar», 1 a 8).

## Orden

1. **Antes.** Capturas del lab (`especie=tree&n=3`, copa redonda y sauce) y de la demo, más
   `frameMs` y `penetration()`.
2. **Alometría** (`tree.ts`). Cada árbol fija su esbeltez `H/D` y los radios de Leonardo se
   escalan con un solo factor para que el diámetro de la base sea `H/esbeltez` (homogéneo:
   Leonardo se conserva). Ramitas finales con un mínimo creíble (se recorta abajo, no se
   escala). Ensanche de la base de Weber y Penn (`Flare` en el octavo de abajo).
3. **Ramaje** (`tree.ts`, `colonize.ts`). Arquitectura en dos pasos: fuste limpio hasta la
   primera rama (`BaseSize` por especie), ramas madre sembradas a lo largo del tronco con
   ángulo que se cierra con la altura (Weber y Penn), control apical (excurrente/decurrente),
   atractores más densos en la cáscara de la copa. Después de colonizar, caída por peso de
   las ramas largas y puntas que suben (S de Jirasek), y zigzag simpodial en las ramitas.
   Todo pasa por la colisión: un nodo que el doblado mete en un div se deja donde estaba.
4. **Corteza** (archivo nuevo `render/bark.ts`, llamado desde `render/canvas.ts`). Cuatro
   familias (fisuras, placas, lenticelas, lisa) en un `Path2D` por planta, en coordenadas
   locales de cada segmento grueso, rehecho solo cuando cambia el crecimiento; color de base
   oscura a ramitas claras y brotes verdes por tonos de tallo. Collares en uniones gruesas.
   Determinista con la semilla.
5. **Presets** (`tree.ts`, exportados en `index.ts`): roble, abedul, olivo, pino piñonero,
   ciprés columnar, araucaria, quillay, peumo, y el gigante (secuoya costera). Hojas que
   falten como `LeafSpec` en el preset.
6. **Gigante** (`demo/gigante.html`). Paso de crecimiento ∝ H/320, recorte de lo que no se ve
   (nodos fuera de la ventana no se trazan; la física de un gigante ya se corta por caja
   completa: revisar si hace falta cortar por rama). Artículo largo que el árbol esquiva.
7. **Pruebas**: nodos acotados en un gigante, alometría del diámetro (±10 %), corteza
   determinista, Leonardo con el escalado, presets sin penetración.
8. README (sección de árboles), informe, commit.

## Cómo verifico

- Después de cada paso: `npm test`, `npm run check`, una hoja de contacto en el lab (n=4 o
  `especies=…`) en mocha y latte cuando toque color. Tope de ~20 imágenes: una por paso.
- `window.garden.penetration()` en 0 y `stats().frameMs` en el lab, la demo y el gigante
  (este mientras hago scroll con `eval`), con el presupuesto de ~8 ms.
