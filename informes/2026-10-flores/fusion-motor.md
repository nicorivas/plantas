# Fusión del motor de flores (11-oct-2026, 04:14–04:20)

`f1-motor` quedó en `main` con un commit de fusión (`git merge --no-ff`), y las dos pistas de
especies tienen su worktree creado desde ese `main`.

## La fusión

- `main` estaba en `ff0e509` (el ajuste del encargo: f2 y f3 de a una) y `f1-motor` salía de ese
  mismo commit: no había nada que reconciliar. **Sin conflictos.** El commit de fusión trae los
  8 commits de la rama (motor, cuatro flores de prueba, revisión): 48 archivos, +4.561 / −45.
- Lo que entra: `src/flowers/` (genoma de pétalo y de flor, geometría, inflorescencias,
  fenología, dibujo, tarjetas 2D, sondas), `src/render3d/flowers3d.ts` y `petalmat.ts`,
  `src/species/blooms.ts`, la migración de prado, orquídea, espatifilo y cerezo, la §9 de
  `ARQUITECTURA-3D.md` (cómo se declara una especie de flor), el banco `demo/flores.html`, las tres
  referencias de flores y las pruebas `flores*.test.ts`.

## Pruebas y check (en `main`, después de la fusión)

- `nice -n 10 npx vitest run --maxWorkers=2`: **538 pasan, 1 omitida** (27 archivos; la omitida es
  `zz-sonda.test.ts`, que solo corre con su variable de entorno).
- `nice -n 10 npm run check` (tsc): **sin errores**.

## Mirado y medido (en el vite de Nico, :5281, sin tocarlo)

Una sesión `fusion-motor` con GPU comprobada («ANGLE Metal Renderer: Apple M2»), 1440 × 900,
about:blank después de cada medida y cerrada al terminar. Carga del laptop ~2,7.

| Página | Penetración (ramas, hojas, caen, flores) | `frameMs` CPU |
|---|---|---|
| `flores.html` (mocha, cuatro especies × cuatro etapas) | 0, 0, 0, 0 | 2,7 |
| `flores.html?tema=latte&especies=poppy,daisy,foxglove` | 0, 0, 0, 0 | 2,0 |
| demo `/` | 0, 0, 0, 0 | 0,4 |
| vivero `/#vivero` | 0, 0, 0, 0 | 2,3 |
| landing `tienda.html` | 0, 0, 0, 0 | 3,1 |

Todo bajo los ~8 ms. En el banco se ven las cuatro etapas (botón, abriendo, abierta, marchita) en los
dos temas, y la dedalera abre de abajo hacia arriba.

## Los worktrees de las especies

Desde `main` (la fusión `87dd216`, y adelantados al commit de este informe), con su `node_modules` copiado (`cp -cR`):

- `f2-jardin` → `T/f2-jardin`
- `f3-silvestres` → `T/f3-silvestres`

(`T` = `/private/tmp/claude-501/-Users-nico-Life/550c8f5d-242d-4a39-b330-fb6bbc1e5627/scratchpad/taller3d`.)

## Lo que pasa a las pistas de especies

De los informes de `f1-motor` y su revisión (no lo toqué):

- **f3**: la amapola en mocha se ve salmón (`#f7a196`); es de criterio, la paleta contra la especie.
- **f2**: la punta de la dedalera es rala (los botones de arriba deberían ir más apretados).
- Pendiente del motor: el pétalo que cae se desvanece en su sitio; no hay nutación, ni cierre de
  noche, ni girasol que siga al sol en el tiempo; lavanda, trébol y milenrama necesitan una tarjeta
  por inflorescencia; el pétalo sin taza ni curva de canto es un hilo (`cup: 0` y `curl: 0`).
- Para la integración: ninguna página usa `bloomSpeed` todavía.
