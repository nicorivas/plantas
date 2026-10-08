/* Rejilla espacial para el crecimiento. La colonización del espacio pregunta miles de
   veces "qué nodo está más cerca de este atractor"; a fuerza bruta es atractores ×
   nodos por iteración, y un árbol de 1.500 nodos tarda un segundo en crecer. Con la
   rejilla la pregunta mira solo las celdas vecinas. */

export class Grid {
  private cells = new Map<number, number[]>();

  constructor(private cell: number) {}

  private key(cx: number, cy: number) {
    return (cx + 32768) * 65536 + (cy + 32768);
  }

  add(id: number, x: number, y: number) {
    const k = this.key(Math.floor(x / this.cell), Math.floor(y / this.cell));
    let c = this.cells.get(k);
    if (!c) this.cells.set(k, (c = []));
    c.push(id);
  }

  remove(id: number, x: number, y: number) {
    const c = this.cells.get(this.key(Math.floor(x / this.cell), Math.floor(y / this.cell)));
    if (!c) return;
    const i = c.indexOf(id);
    if (i >= 0) c.splice(i, 1);
  }

  /** Llama a `fn` con cada id en las celdas que tocan el círculo (x, y, r). */
  near(x: number, y: number, r: number, fn: (id: number) => void) {
    const x0 = Math.floor((x - r) / this.cell), x1 = Math.floor((x + r) / this.cell);
    const y0 = Math.floor((y - r) / this.cell), y1 = Math.floor((y + r) / this.cell);
    for (let cx = x0; cx <= x1; cx++)
      for (let cy = y0; cy <= y1; cy++) {
        const c = this.cells.get(this.key(cx, cy));
        if (c) for (let i = 0; i < c.length; i++) fn(c[i]);
      }
  }
}
