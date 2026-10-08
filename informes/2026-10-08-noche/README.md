# La noche del 7 al 8 de octubre de 2026

Nico pidió nueve mejoras a la librería y dejó corriendo un workflow durante la noche: 20
agentes, ninguno caído, unas 3 h 20 y unos 5 millones de tokens. El encargo que leyeron todos,
con los nueve pedidos textuales, las reglas y lo que le tocaba a cada pista, es `encargo.md`.

Para entender el resultado basta con leer **`revision-final.md`**: la tabla de los nueve
pedidos (cumplido, a medias o no, con evidencia), lo medido y lo que queda.

## Cómo se trabajó

Cuatro investigadores escribieron `../../referencias/`. Después corrieron dos olas de tres
pistas en paralelo, cada una en su rama de un repo aparte (el taller), y cada pista con un
implementador y un revisor que intentaba demostrar que no cumplía y arreglaba lo que
encontraba. Después de cada ola, una fusión. Al final, una integración que llevó lo nuevo al
vivero, a la demo y a la landing, y una revisión final con ojos nuevos.

| Carpeta o archivo | Qué es |
|---|---|
| `encargo.md` | El encargo común: pedidos, reglas, cómo correr, archivos por pista |
| `t1-troncos/` | Troncos, corteza por especie, alometría, árboles con nombre y gigantes |
| `t2-hojas/` | Color por especie y nervaduras de contraste; 24 genomas nuevos |
| `t6-macetas/` | Nueve formas y diez terminaciones de macetero |
| `fusion-1.md` | La fusión de la primera ola |
| `t3-tallos/` | La curva elástica de los tallos y diez especies de interior |
| `t4-cactus/` | Nueve cactus con cuerpo, costillas, areolas y espinas |
| `t5-suculentas/` | La hoja carnosa y nueve suculentas |
| `fusion-2.md` | La fusión de la segunda ola |
| `integracion.md` | Vivero, demo, landing, README y `referencias/README.md` |
| `revision-final.md` | La revisión contra los nueve pedidos |
| `historia.md` | Los commits del taller, con los archivos que tocó cada uno |

Cada carpeta de pista tiene `plan.md` (lo que el implementador se propuso), `informe.md` (lo
que hizo, con medidas) y `revision.md` (lo que encontró y arregló el revisor).

## Lo que no está

Las rutas `W/…` de estos textos apuntan al taller, que estaba en el scratchpad de la sesión y
ya no existe. Las capturas que citan (unos 66 MB de PNG) no se copiaron, y tampoco los scripts
de medición de cada agente; el repo del taller sobrevive solo como `historia.md`.
