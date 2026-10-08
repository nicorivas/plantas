/* El macetero en 3D, en lo básico: un cuerpo de revolución con la silueta del de 2D (`half`, de
 * la boca al fondo), su borde, el labio, la pared por dentro y la tierra. Puro: devuelve
 * arreglos en coordenadas del macetero (el eje en el origen, y hacia abajo desde la boca), con
 * un color por vértice. La terminación (esmalte, motas, tablas) es de la tanda B.
 */

import type { PotGeom } from "../pot";
import type { PotColors } from "../pot";

export interface PotMeshData {
  position: Float32Array;
  normal: Float32Array;
  color: Float32Array;
  index: Uint32Array;
}

/** Lados alrededor: un hexágono es hexagonal; un cajón o una bandeja, cuadrado; lo demás, redondo. */
export function potSides(g: PotGeom) {
  return g.mouth === "hex" ? 6 : g.mouth === "rect" ? 4 : 40;
}

/**
 * La silueta (radio, altura) de afuera hacia adentro: del centro del fondo, por la pared de
 * afuera hasta el borde, el labio, la pared de adentro y la tierra. Con el color de cada tramo.
 */
export function potProfile(g: PotGeom, c: PotColors): { r: number; y: number; col: string }[] {
  const s = g.spec, H = s.height, n = g.half.length - 1;
  const out: { r: number; y: number; col: string }[] = [];
  // el pie de otro color solo en el sumergido (la arcilla sin esmaltar abajo)
  const foot = s.finish === "dipped" ? c.foot : c.body;
  out.push({ r: 0, y: H, col: foot });
  for (let k = n; k >= 0; k--) {
    const y = (k / n) * H;
    if (g.rimH > 0 && y < g.rimH) break;
    out.push({ r: g.half[k], y, col: y > H * 0.82 ? foot : c.body });
  }
  if (g.rimH > 0) {
    const kr = Math.round((g.rimH / H) * n), r0 = g.half[kr];
    out.push({ r: r0, y: g.rimH, col: c.body });
    out.push({ r: r0 + g.rimOut, y: g.rimH, col: c.body });
    out.push({ r: g.half[0] + g.rimOut, y: 0, col: c.body });
  } else out.push({ r: g.half[0], y: 0, col: c.body });
  const inner = Math.max(1, g.half[0] - g.wall);
  out.push({ r: inner, y: 0, col: c.rimTop });
  // la tierra, un poco hundida
  const soil = Math.min(H * 0.25, Math.max(2, g.ry * 0.6));
  out.push({ r: inner, y: soil, col: c.inner });
  out.push({ r: inner, y: soil, col: c.soil });
  out.push({ r: 0, y: soil - 0.5, col: c.soil });
  return out;
}

/** Gira la silueta alrededor del eje (y) con `sides` lados. */
export function lathe(profile: { r: number; y: number; col: string }[], sides: number, toRGB: (c: string) => [number, number, number]): PotMeshData {
  const m = profile.length, cols = sides + 1;
  const position = new Float32Array(m * cols * 3), normal = new Float32Array(m * cols * 3), color = new Float32Array(m * cols * 3);
  // un cajón o un hexágono: de cara al frente, no de canto
  const phase = sides === 4 ? Math.PI / 4 : sides === 6 ? Math.PI / 6 : 0;
  // con pocos lados, el radio es el de la cara (no el del vértice): el ancho se conserva
  const k = sides <= 6 ? 1 / Math.cos(Math.PI / sides) : 1;
  for (let j = 0; j < m; j++) {
    const P = profile[j];
    // la normal de la silueta: perpendicular al tramo (el promedio de los dos vecinos)
    const a = profile[Math.max(0, j - 1)], b = profile[Math.min(m - 1, j + 1)];
    let tr = b.r - a.r, ty = b.y - a.y;
    const l = Math.hypot(tr, ty) || 1;
    tr /= l; ty /= l;
    // y crece hacia abajo: la normal hacia afuera de la silueta es (−ty, tr) en (r, y)
    const nr = -ty, ny = tr;
    const [R, G, B] = toRGB(P.col);
    for (let q = 0; q <= sides; q++) {
      const ang = phase + (q / sides) * Math.PI * 2, ca = Math.cos(ang), sa = Math.sin(ang);
      const o = (j * cols + q) * 3;
      position[o] = P.r * k * ca; position[o + 1] = P.y; position[o + 2] = P.r * k * sa;
      normal[o] = nr * ca; normal[o + 1] = ny; normal[o + 2] = nr * sa;
      color[o] = R; color[o + 1] = G; color[o + 2] = B;
    }
  }
  const index = new Uint32Array((m - 1) * sides * 6);
  let w = 0;
  for (let j = 0; j < m - 1; j++) for (let q = 0; q < sides; q++) {
    const a = j * cols + q, b = a + cols;
    // en coordenadas de página (y hacia abajo) este giro deja el frente hacia afuera
    index[w++] = a; index[w++] = a + 1; index[w++] = b;
    index[w++] = a + 1; index[w++] = b + 1; index[w++] = b;
  }
  return { position, normal, color, index };
}

/**
 * Lo que va debajo del cuerpo: el plato (si lo lleva) y las patas. Siluetas para `lathe`, en las
 * mismas coordenadas (y desde la boca); las patas, como cilindros finos alrededor del eje.
 */
export function potBase(g: PotGeom, c: PotColors): { saucer: { r: number; y: number; col: string }[] | null; legs: { x: number; z: number; h: number; r: number; col: string }[] } {
  const s = g.spec, H = s.height, n = g.half.length - 1, rb = g.half[n];
  const legs: { x: number; z: number; h: number; r: number; col: string }[] = [];
  if (s.legs > 0) {
    // tres patas: dos hacia quien mira y una atrás, abiertas
    for (const a of [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.5]) {
      legs.push({ x: Math.cos(a) * rb * 0.72, z: Math.sin(a) * rb * 0.72, h: s.legs, r: Math.max(1.2, s.width * 0.022), col: c.wood });
    }
  }
  const y0 = H + s.legs;
  const saucer = s.saucer ? [
    { r: 0, y: y0 + 5, col: c.dish }, { r: rb * 1.18, y: y0 + 5, col: c.dish },
    { r: rb * 1.25, y: y0 + 0.5, col: c.dish }, { r: rb * 1.12, y: y0, col: c.dish }, { r: 0, y: y0, col: c.dish },
  ] : null;
  return { saucer, legs };
}
