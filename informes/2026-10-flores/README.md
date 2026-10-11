# Flores (desde el 10 de octubre de 2026)

Nico pidió una tanda sobre flores, para correr de noche después de la tanda B del 3D: que crezcan
de maneras realistas, que se vean realistas y que haya mucha variedad.

- `encargo.md`: lo que leen todos los agentes: el pedido, de dónde se parte, qué se quiere, el
  cuidado del laptop, dónde se trabaja y las pistas.
- `workflow.js`: el script del workflow que la corre (se lanza pegándolo en la herramienta
  Workflow, con `args: { taller, repo }`).

- `f1-motor/` y `f1-motor-revision/`: el motor de flores (plan, informe, capturas) y su revisión.
- `f2-jardin/` y `f2-jardin-revision/`: las 17 de jardín y de florista con sus variedades (plan,
  informe, capturas) y su revisión.
- `fusion-motor.md`: la fusión de `f1-motor` en `main` y los worktrees de `f2-jardin` y
  `f3-silvestres`.
- `f3-silvestres/`: las silvestres, las chilenas y los prados mezclados (plan, informe, capturas).
- `f3-silvestres-revision/`: su revisión (el copihue que entraba en la repisa con viento, su rojo
  en mocha y la capucha del capachito, arreglados).

- `fusion.md` y `fusion-capturas/`: la fusión de `f2-jardin` y `f3-silvestres` en `main` (el
  conflicto de `src/index.ts`, pruebas, medidas y lo que queda para la integración).

- `integracion.md` e `integracion/`: la integración (pista 4): la familia «flores» del vivero con sus
  variedades, la sección de flores de la demo (un macizo que crece alrededor de una tarjeta que se
  arrastra), las flores de la landing, los prados que siguen floreciendo (`cycling()`), el API de las
  dos pistas juntado, el `README.md` y `ARQUITECTURA-3D.md` al día; medidas (`integracion/medir/`, con
  la penetración de las flores) y capturas (`integracion/capturas/`).

- `revision-final/`: la revisión final con ojos nuevos contra los tres pedidos de Nico (`revision.md` y
  `capturas/`): la vara que subía pelada, el cerezo en corimbos (que todavía no se ve en flor), el
  envés de los pétalos de adentro de la rosa y el enlace a las flores del vivero; lo que queda.

Cada agente agrega aquí su carpeta o su nota (fusiones, integración, revisión final).
