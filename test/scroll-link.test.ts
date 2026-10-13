/* El tramo que dibuja el lienzo atado a la página (src/render/scroll-link.ts). */
import { describe, expect, it } from "vitest";
import { scrollArea } from "../src/render/scroll-link";

describe("el tramo del lienzo", () => {
  it("sin atar, la ventana; atado, la ventana y un margen arriba y abajo, dentro de la página", () => {
    expect(scrollArea(700, 900, 5000, false)).toEqual({ y: 700, h: 900 });
    // en medio de la página: 240 px arriba y abajo
    expect(scrollArea(700, 900, 5000, true)).toEqual({ y: 460, h: 1380 });
    // arriba de todo no hay nada antes de la página: todo el margen va abajo
    expect(scrollArea(100, 900, 5000, true)).toEqual({ y: 0, h: 1380 });
    // abajo de todo, tampoco después
    expect(scrollArea(4100, 900, 5000, true)).toEqual({ y: 3620, h: 1380 });
    // en una ventana baja, un tercio de ella
    expect(scrollArea(1000, 480, 5000, true)).toEqual({ y: 840, h: 800 });
    // y siempre cubre la ventana
    for (const y of [0, 333, 2500, 4100]) {
      const a = scrollArea(y, 900, 5000, true);
      expect(a.y).toBeLessThanOrEqual(y);
      expect(a.y + a.h).toBeGreaterThanOrEqual(y + 900);
    }
  });
});
