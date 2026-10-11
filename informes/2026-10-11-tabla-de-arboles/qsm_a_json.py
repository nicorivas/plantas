"""Un modelo de cilindros de TreeQSM (.mat, MATLAB 5) como árbol de puntos, para medirlo con
test/medidas-arbol.ts igual que un árbol de `tree()`.

Uso: python3 qsm_a_json.py <salida.json> <archivo.mat> [<archivo.mat> …]

Cada cilindro es un punto en su extremo, con su radio, y su padre es el extremo del cilindro
padre (TreeQSM numera desde 1; 0 es la base). La raíz es el comienzo del primer cilindro. El primer
cilindro de cada rama agrega además un punto donde la rama nace de verdad (su comienzo, a lo largo
de su madre y no en su extremo): sin él, la dirección de salida de una rama que nace más abajo del
extremo de su madre apuntaba hacia abajo (robles a 160° del tronco).
Arriba es +z en el escaneo y +h en el árbol medible; x e y son el piso (x y z en el árbol).

Lee los dos formatos: el struct `qsm` (TreeQSM 2.3, Demol y otros 2021) y las variables sueltas
(TreeQSM 2.0, Wytham Woods, Calders y otros 2022). Guarda también el alto y el DAP del archivo.
"""
import json
import sys

import numpy as np
import scipy.io as sio


def leer(ruta):
    m = sio.loadmat(ruta, squeeze_me=True, struct_as_record=False)
    if "qsm" in m:
        c, td = m["qsm"].cylinder, m["qsm"].treedata
        return (np.atleast_1d(c.radius).astype(float), np.atleast_1d(c.length).astype(float), np.atleast_2d(c.start).astype(float),
                np.atleast_2d(c.axis).astype(float), np.atleast_1d(c.parent).astype(int), np.atleast_1d(c.branch).astype(int),
                float(td.TreeHeight), float(td.DBHqsm))
    td = m.get("TreeData")
    alto = dap = float("nan")
    if td is not None:
        v = np.atleast_1d(td).astype(float)
        # TreeQSM 2.0: TreeData = [volumen total, del tronco, de las ramas, alto, largo del tronco, …, DAP del QSM, …]
        alto = float(v[3]) if len(v) > 3 else alto
    return m["Rad"].astype(float), m["Len"].astype(float), m["Sta"].astype(float), m["Axe"].astype(float), m["CPar"].astype(int), m["BoC"][:, 0].astype(int), alto, dap


def arbol(ruta):
    r, L, sta, axe, par, rama, alto, dap = leer(ruta)
    fin = sta + axe * L[:, None]
    n = len(r)
    padre, x, h, z, rad = [-1], [float(sta[0, 0])], [float(sta[0, 2])], [float(sta[0, 1])], [float(r[0])]
    extremo = {}  # cilindro → su punto (el del extremo)
    for k in range(n):
        p = int(par[k]) - 1  # el cilindro padre, desde 0; -1 la base
        desde = extremo.get(p, 0) if p >= 0 else 0
        if p >= 0 and rama[k] != rama[p]:
            # la rama nace aquí, a lo largo de su madre
            padre.append(desde); x.append(float(sta[k, 0])); h.append(float(sta[k, 2])); z.append(float(sta[k, 1])); rad.append(float(r[k]))
            desde = len(padre) - 1
        padre.append(desde); x.append(float(fin[k, 0])); h.append(float(fin[k, 2])); z.append(float(fin[k, 1])); rad.append(float(r[k]))
        extremo[k] = len(padre) - 1
    sin = lambda v: None if v != v else v  # NaN no es JSON
    return {"archivo": ruta.split("/")[-1], "cilindros": n, "alto": sin(alto), "dap": sin(dap), "parent": padre, "x": x, "h": h, "z": z, "r": rad}


if __name__ == "__main__":
    salida, archivos = sys.argv[1], sys.argv[2:]
    with open(salida, "w") as f:
        json.dump([arbol(a) for a in archivos], f)
    print(f"{len(archivos)} árboles en {salida}")
