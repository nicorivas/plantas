/* Las vistas (src/view.ts): un elemento como ventana con zoom a un escenario propio. */
import { describe, expect, it } from "vitest";
import { penetration3 } from "../src/core/geom";
import type { DomWorld, Solid } from "../src/dom";
import { Plant } from "../src/plant";
import { mocha } from "../src/render/palette";
import { oak } from "../src/species/trees";
import { View } from "../src/view";

/** Un elemento de mentira: solo su caja en la ventana. */
const el = (left: number, top: number, width: number, height: number) =>
  ({ isConnected: true, getBoundingClientRect: () => ({ left, top, width, height }) }) as unknown as Element;
const world = (solids: Solid[]) => ({ solids, docW: 1400, docH: 1200, layoutVersion: 0 }) as unknown as DomWorld;

describe("vistas", () => {
  it("el centro del elemento mira al centro del escenario y el piso queda a `floor` del borde de abajo, con el zoom", () => {
    const v = new View(el(100, 50, 400, 600), { floor: 34, scale: 2 });
    v.update();
    expect(v.toScreen(v.x, v.y)).toEqual([300, 50 + 600 - 34]);
    // 100 px de planta a la derecha y arriba del piso, a ×2, son 200 de pantalla
    expect(v.toScreen(v.x + 100, v.y - 100)).toEqual([500, 616 - 200]);
    const [x, y] = v.toStage(500, 416);
    expect(x).toBeCloseTo(v.x + 100, 6);
    expect(y).toBeCloseTo(v.y - 100, 6);
    // el escenario está lejos del contenido de la página
    expect(v.x).toBeLessThan(-10000);
  });

  it("el gancho sigue al borde de arriba con el zoom y es sólido solo si algo cuelga de él", () => {
    const v = new View(el(0, 0, 400, 600), { floor: 34, scale: 1 });
    const h = v.hook(0, 200);
    let { solids } = v.update();
    expect(solids.some((s) => s.ref === h)).toBe(false);
    expect(h.y).toBeCloseTo(v.y - (600 - 34), 6);
    h.anchors++;
    v.setScale(0.5);
    ({ solids } = v.update());
    expect(solids.some((s) => s.ref === h)).toBe(true);
    // a ×½ el borde de arriba está el doble de lejos del piso, y el gancho se corrió con él
    expect(h.y).toBeCloseTo(v.y - (600 - 34) * 2, 6);
    expect(h.dy).toBeCloseTo(-(600 - 34), 6);
  });

  it("con `contain`, los bordes del elemento son paredes; cambiar el zoom las mueve y lo avisa", () => {
    const v = new View(el(0, 0, 400, 600), { floor: 34, scale: 1, contain: true });
    const a = v.update();
    expect(a.changed).toBe(true);
    expect(a.solids.length).toBe(4); // el piso y tres paredes
    expect(v.update().changed).toBe(false);
    v.setScale(2);
    expect(v.update().changed).toBe(true);
    v.contain = false;
    const b = v.update();
    expect(b.changed).toBe(true);
    expect(b.solids.length).toBe(1);
  });

  it("una planta en la vista crece en su escenario, sobre su piso, sin entrar en nada", () => {
    const v = new View(el(0, 0, 500, 640), { floor: 34, scale: 1 });
    const { solids: s0 } = v.update();
    const p = new Plant(oak({ height: 600, width: 440 }), { on: v, z: "free" }, 3);
    p.stage = v;
    p.anchor = v.ground;
    v.ground.anchors++;
    const solids = s0.map((s) => ({ ...s, back: 0, glyph: -1 })) as Solid[];
    p.grow(world(solids), 0, mocha, true);
    const b = p.view!.bend;
    expect(b.n).toBeGreaterThan(200);
    let top = Infinity;
    for (let i = 0; i < b.n; i++) {
      expect(Math.abs(b.x[i] - v.x)).toBeLessThan(600);
      top = Math.min(top, b.y[i]);
      if (!b.pinned[i]) for (const s of solids) expect(penetration3(b.x[i], b.y[i], b.z[i], s, 0)).toBe(0);
    }
    // a escala: 600 px de alto sobre el piso (el escenario no la recorta a la página)
    expect(v.y - top).toBeGreaterThan(500);
  });
});

describe("el fondo de la copa en una vista", () => {
  it("un roble de 6 m a escala tiene la copa tan honda como ancha (sin el tope que cuida la página)", () => {
    const v = new View(el(0, 0, 500, 640), { floor: 34, scale: 0.5 });
    const { solids: s0 } = v.update();
    const p = new Plant(oak({ height: 1200, width: 880, leafSize: 20 }), { on: v, z: "free" }, 1);
    p.stage = v;
    p.anchor = v.ground;
    v.ground.anchors++;
    p.grow(world(s0.map((s) => ({ ...s, back: 0, glyph: -1 })) as Solid[]), 0, mocha, true);
    const sk = p.view!.sk;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < sk.count; i++) { x0 = Math.min(x0, sk.x[i]); x1 = Math.max(x1, sk.x[i]); z0 = Math.min(z0, sk.z[i]); z1 = Math.max(z1, sk.z[i]); }
    // antes, con el tope de 240 px de medio fondo: 0,54
    expect((z1 - z0) / (x1 - x0)).toBeGreaterThan(0.8);
    expect(z0).toBeGreaterThan(0);
  });
});

describe("mover la vista", () => {
  it("se mueve como lo que se arrastra, hasta ver entera la planta y sin bajar del piso; el zoom la mantiene", () => {
    const v = new View(el(0, 0, 400, 600), { floor: 34, scale: 2 });
    v.update();
    // una planta de 300 px de ancho y 500 de alto sobre el piso, centrada
    v.extent = { x: v.x - 150, y: v.y - 500, w: 300, h: 500 };
    // arrastrar 100 px hacia abajo: la vista mira 50 px más arriba (a ×2)
    v.panBy(0, 100);
    expect(v.pan.y).toBeCloseTo(-50, 6);
    // hacia arriba más allá del piso: no
    v.panBy(0, -1000);
    expect(v.pan.y).toBe(0);
    // hacia abajo, hasta ver la copa con su margen y no más
    v.panBy(0, 5000);
    const top = v.y + v.pan.y - (600 - 34) / 2;
    expect(top).toBeCloseTo(v.extent.y - 12, 6);
    // de costado, hasta su borde con el margen
    v.panBy(-5000, 0);
    expect(v.x + v.pan.x + 200 / 2).toBeCloseTo(v.extent.x + v.extent.w + 12, 6);
    // de pantalla a escenario y de vuelta, con la vista movida
    const [sx, sy] = v.toScreen(v.x, v.y - 100);
    const [x, y] = v.toStage(sx, sy);
    expect(x).toBeCloseTo(v.x, 6);
    expect(y).toBeCloseTo(v.y - 100, 6);
    v.resetPan();
    expect(v.pan).toEqual({ x: 0, y: 0 });
  });

  it("el zoom alrededor del puntero deja quieto lo que está bajo él, entre el mínimo y el máximo", () => {
    const v = new View(el(0, 0, 400, 600), { floor: 34, scale: 1, minScale: 0.125, maxScale: 8 });
    v.update();
    // un árbol que no cabe: 2000 px de ancho y 3000 de alto
    v.extent = { x: v.x - 1000, y: v.y - 3000, w: 2000, h: 3000 };
    // acercar ×2 sobre un punto de la copa, arriba a la derecha
    const [x, y] = v.toStage(300, 150);
    v.zoomAt(2, 300, 150);
    expect(v.scale).toBe(2);
    const [sx, sy] = v.toScreen(x, y);
    expect(sx).toBeCloseTo(300, 6);
    expect(sy).toBeCloseTo(150, 6);
    // el piso no sube: alejar sobre él lo deja en su lugar
    v.resetPan();
    v.zoomAt(0.5, 200, 600 - 34);
    expect(v.pan.y).toBe(0);
    // si la planta cabe entera, vuelve al centro
    v.extent = { x: v.x - 50, y: v.y - 100, w: 100, h: 100 };
    v.zoomAt(1, 10, 10);
    expect(v.pan).toEqual({ x: 0, y: 0 });
    // los topes valen también para setScale
    v.zoomAt(100, 200, 300);
    expect(v.scale).toBe(8);
    v.setScale(0.01);
    expect(v.scale).toBe(0.125);
  });
});

describe("la rueda y el pellizco", () => {
  /** Un elemento que guarda sus escuchas, para mandarle eventos. */
  const vivo = () => {
    const on = new Map<string, (e: unknown) => void>();
    const e = {
      isConnected: true, classList: { add() {}, remove() {} },
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 400, height: 600 }),
      addEventListener: (n: string, f: (e: unknown) => void) => on.set(n, f), removeEventListener: () => {},
    } as unknown as Element;
    return { e, fire: (n: string, ev: object) => on.get(n)!({ preventDefault() {}, button: 0, ...ev }) };
  };

  it("la rueda acerca y aleja alrededor del puntero; sin `wheel` no hace nada", () => {
    const { e, fire } = vivo();
    const v = new View(e, { floor: 34, wheel: true });
    v.update();
    v.extent = { x: v.x - 1000, y: v.y - 3000, w: 2000, h: 3000 };
    const [x, y] = v.toStage(300, 150);
    fire("wheel", { deltaY: -100, deltaMode: 0, ctrlKey: false, clientX: 300, clientY: 150 });
    expect(v.scale).toBeCloseTo(Math.exp(0.15), 6);
    const [sx, sy] = v.toScreen(x, y);
    expect(sx).toBeCloseTo(300, 6);
    expect(sy).toBeCloseTo(150, 6);
    v.wheel = false;
    fire("wheel", { deltaY: -100, deltaMode: 0, ctrlKey: false, clientX: 300, clientY: 150 });
    expect(v.scale).toBeCloseTo(Math.exp(0.15), 6);
  });

  it("con dos dedos, el zoom sigue la distancia entre ellos y lo que está entre ambos queda entre ambos", () => {
    const { e, fire } = vivo();
    const v = new View(e, { floor: 34, drag: true, wheel: true });
    v.update();
    v.extent = { x: v.x - 1000, y: v.y - 3000, w: 2000, h: 3000 };
    const [x, y] = v.toStage(200, 200);
    fire("pointerdown", { pointerId: 1, pointerType: "touch", clientX: 150, clientY: 200 });
    fire("pointerdown", { pointerId: 2, pointerType: "touch", clientX: 250, clientY: 200 });
    // se abren al doble y se corren 40 px a la derecha
    fire("pointermove", { pointerId: 1, clientX: 140, clientY: 200 });
    fire("pointermove", { pointerId: 2, clientX: 340, clientY: 200 });
    expect(v.scale).toBeCloseTo(2, 6);
    const [sx, sy] = v.toScreen(x, y);
    expect(sx).toBeCloseTo(240, 6);
    expect(sy).toBeCloseTo(200, 6);
  });
});
