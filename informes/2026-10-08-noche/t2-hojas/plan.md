# t2-hojas: plan

Pedidos 2, 3 y parte del 8: color por planta y nervaduras de contraste.

## Qué voy a hacer, en orden

1. **Mirar antes.** Herbario (mocha y latte) y lab con las rosetas que hay; capturas «antes».
2. **Tonos con nombre por paleta** (`render/palette.ts`): un diccionario `LeafTone` (verde
   profundo, glauco, lima, plata, crema, rosa, rojo de vena, burdeo, bronce, chartreuse…) con
   las recetas Catppuccin de la referencia para mocha y latte, y una derivación desde los
   colores de cualquier paleta propia (monochrome sigue dando tinta). Sin tocar `types.ts`.
3. **Color en el genoma** (`leaves/spec.ts`): `color?: { blade, vein, midrib, halo, pattern,
   margin, under, young }` con nombres de tono. `plant.ts` (`dressLeaves`, `leafColor`): la
   lámina sale del tono del genoma si la especie no pidió otros colores; brote hacia `young`
   (rojo, bronce, pálido), viejas más oscuras y alguna amarilla, las altas de la planta más
   claras. Colores para los genomas de interior que ya existen.
4. **Venas con jerarquía** (`build.ts`, `draw.ts`): 1.º nervio, 2.º secundarias (w/2), 3.º
   reticulado percurrente con quiebre y 4.º en hojas grandes, arcos broquidódromos y vena
   marginal; `veins.colored` dice hasta qué orden llega el color; halo junto a la vena; en el
   envés las venas pierden el color. Palmeada en hojas de perfil (begonia).
5. **Dibujos que no son venas** (`build.ts` `surface`): `pinstripe` (Birkin), `pairs`
   (ornata), `bands` (orbifolia; peperomia al revés), `blaze` (maranta), `zones` (begonia,
   coleus, caladium), `stripes` (tradescantia).
6. **Genomas nuevos** en un bloque `// — t2 —` al final de `LEAVES`: fittonia, fittoniaRed,
   maranta, alocasiaFrydek, anthurium, caladium, begoniaRex, birkin, coleus, tradescantia,
   peperomia, calatheaOrnata, calatheaOrbifolia, syngonium, gloriosum (+ los de color sólido
   que pide el encargo: ficus elastica, zamioculcas, eucalipto, pothos neón).
7. **Presets** al final de `rosette.ts` y exportados en `index.ts` (una línea propia).
8. **Lote**: nervio central y pecíolo con su color (un cambio mínimo en la parte de hojas de
   `render/canvas.ts`, para que el pecíolo no herede la vena blanca).
9. Herbario con el color del genoma; README (sección Hojas).

## Cómo lo verifico

- Herbario por grupos (`?solo=`) en mocha y latte, y lab con `especies=` de 4 en 4: hojas de
  contacto, no una captura por planta (tope de ~20 imágenes).
- `npm test` (geometría de cada genoma nuevo ya entra en la prueba de contorno simple) y
  pruebas nuevas: colores distintos entre especies, contraste vena/lámina en las dos paletas,
  órdenes de vena presentes, brote de otro color, determinismo, monochrome sigue en tinta.
- `npm run check`. Penetración 0 y `stats().frameMs` en el lab y la demo (≤ ~8 ms).
