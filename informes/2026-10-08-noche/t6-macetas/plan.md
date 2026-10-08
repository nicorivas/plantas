# t6-macetas: plan

Qué: maceteros nuevos en `src/pot.ts`, con sus colores en `render/palette.ts` (sección de
maceteros) y sus pruebas en `test/pots.test.ts`. Nada fuera de eso, salvo una página nueva mía,
`demo/macetas.html` + `demo/macetas.ts` (hoja de contacto de formas y terminaciones, con
`?tema=latte`), una línea en `src/index.ts` si hace falta y mi sección del README.

## Orden

1. «Antes»: captura del lab con las seis formas de hoy (`?especies=…&macetas=…`).
2. Colores: tonos nuevos en `mocha.pots` y `latte.pots` (claves extra; el tipo `Palette` vive
   en `species/types.ts`, que no toco). `pot.ts` los lee con respaldo derivado, para que una
   paleta propia o `monochrome` sigan funcionando.
3. Formas (9): `hex`, `fluted`, `urn`, `tall`, `bonsai`, `kokedama`, `crate`, `selfwater`,
   `globe`. Cada una: perfil (`half`), boca (elipse, hexágono o rectángulo), detalle propio,
   caja cuyo borde de arriba es la tierra.
4. Terminaciones (10): `reactive`, `speckled`, `concrete`, `matteblack`, `terrazzo`, `copper`,
   `painted`, `dipped`, y dos que piden las formas: `moss` (kokedama) y `glass` (esfera; en
   cualquier forma deja ver la tierra por capas).
5. Página `demo/macetas.html`: todas las formas y todas las terminaciones con una planta, en
   mocha y latte. Iterar mirando hojas de contacto (pocas capturas: tope de imágenes).
6. Pruebas: caja (apoyada, colgada, patas), la planta nace de la tierra y nada entra al
   macetero, una hoja que cae se apoya en el borde, para cada forma nueva; geometría (silueta
   dentro de la caja, determinista con la semilla); colores válidos en mocha, latte y tinta;
   y que el dibujo (con un contexto falso que registra coordenadas) no se salga de la imagen
   que calcula `potExtent`.

## Cómo verifico

`npm test`, `npm run check`; en el navegador, `window.garden.penetration()` = 0 y
`stats().frameMs` en la página de maceteros (muchas a la vez) y en el lab, en los dos temas.
Capturas antes/después en `capturas/`.
