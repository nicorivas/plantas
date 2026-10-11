/* El macetero en 3D: un cuerpo de revolución con la silueta del de 2D (`half`, de la boca al
 * fondo), su borde, el labio, la pared por dentro y la tierra; la kokedama con su cúpula; el vidrio
 * como una cáscara aparte con la tierra por capas adentro. Puro: devuelve arreglos en coordenadas
 * del macetero (el eje en el origen, y hacia abajo desde la boca), con color y uv por vértice; el
 * dibujo (potdraw.ts) pinta la piel y la sube.
 *
 * La piel (la terminación) es el dibujo del 2D (`paintPotSkin`) proyectado de frente: u, v son la
 * x y la y del vértice en el dibujo. Lo de atrás repite lo de adelante, pero no se ve.
 *
 * La boca a la vista: la cámara mira de frente, y una boca horizontal se vería de canto. El 2D la
 * dibuja como una elipse (`ry`), como si se mirara un poco desde arriba. Aquí se hace lo mismo
 * deformando el macetero: lo que está más cerca de quien mira baja en la pantalla, k px por px de
 * profundidad en la boca y nada en el fondo (`shearPot`); el fondo sigue apoyado en su repisa.
 */

import type { PotColors, PotGeom } from "../pot";

export interface PotMeshData {
  position: Float32Array;
  normal: Float32Array;
  color: Float32Array;
  uv: Float32Array;
  index: Uint32Array;
}

/** De qué se pinta cada punto de la silueta: la piel del 2D, un color plano o la tierra de arriba. */
export type Paint = "skin" | "flat" | "soil";
export interface ProfilePt { r: number; y: number; col: string; paint?: Paint; /** Acanalado: cuánto se hunde cada canal (fracción del radio). */ flute?: number }

/** Lados alrededor: un hexágono es hexagonal; un cajón o una bandeja, cuadrado; lo demás, redondo. */
export function potSides(g: PotGeom) {
  return g.mouth === "hex" ? 6 : g.mouth === "rect" ? 4 : g.spec.shape === "fluted" ? FLUTES * 4 : 40;
}

/** Los canales del acanalado, alrededor (el 2D dibuja 11 en la mitad de adelante). */
export const FLUTES = 22;

/** Cuánto baja en la pantalla un px de profundidad en la boca: la elipse del 2D. */
export function mouthTilt(g: PotGeom) {
  if (g.mouth === "dome" || g.mouth === "globe") return 0;
  const r = g.half[0] + g.rimOut;
  return Math.min(0.35, (g.mouth === "rect" ? g.cap * 0.8 : g.ry) / Math.max(1, r));
}

/** La tierra: apenas bajo el borde, para que se vea y las plantas no floten sobre ella. */
export function soilDepth(g: PotGeom) {
  return Math.min(g.spec.height * 0.2, Math.max(0.8, g.ry * 0.3));
}

/**
 * La silueta (radio, altura) de afuera hacia adentro: del centro del fondo, por la pared de
 * afuera hasta el borde, el labio, la pared de adentro y la tierra. En la kokedama, de la base a
 * lo alto de la cúpula. En vidrio, solo lo de adentro (la cáscara es `glassShell`).
 */
export function potProfile(g: PotGeom, c: PotColors): ProfilePt[] {
  const s = g.spec, H = s.height, n = g.half.length - 1;
  const out: ProfilePt[] = [];
  const glass = s.finish === "glass";
  const inner = Math.max(1, g.half[0] - g.wall);
  const soil = soilDepth(g);
  if (glass) {
    // lo de adentro: las capas, hasta la tierra
    out.push({ r: 0, y: H - g.wall, col: c.soil, paint: "skin" });
    for (let k = n; k >= 0; k--) {
      const y = (k / n) * H;
      if (y > H - g.wall) continue;
      if (y < soil) break;
      out.push({ r: Math.max(0.5, g.half[k] - g.wall), y, col: c.soil, paint: "skin" });
    }
    const top = Math.max(0.5, g.half[0] - g.wall - (g.mouth === "globe" ? 1 : 0));
    out.push({ r: top, y: soil, col: c.soil, paint: "skin" });
    out.push({ r: top, y: soil, col: c.soil, paint: "soil" });
    out.push({ r: 0, y: soil, col: c.soil, paint: "soil" });
    return out;
  }
  out.push({ r: 0, y: H, col: c.body, paint: "skin" });
  for (let k = n; k >= 0; k--) {
    const y = (k / n) * H;
    if (g.rimH > 0 && y < g.rimH) break;
    // los canales del acanalado son geometría: en 2D eran franjas de luz
    const flute = s.shape === "fluted" && y > 1.5 && y < H - 2.5 ? 0.035 : 0;
    out.push({ r: g.half[k], y, col: c.body, paint: "skin", flute });
  }
  if (g.mouth === "dome") {
    // la kokedama: la bola sigue por encima de la tierra en una cúpula hasta −cap
    const h0 = g.half[0];
    for (let j = 1; j <= 8; j++) {
      const a = (j / 8) * (Math.PI / 2);
      out.push({ r: j === 8 ? 0 : h0 * Math.cos(a), y: -g.cap * Math.sin(a), col: c.body, paint: "skin" });
    }
    return out;
  }
  if (g.rimH > 0) {
    const kr = Math.round((g.rimH / H) * n), r0 = g.half[kr];
    out.push({ r: r0, y: g.rimH, col: c.body, paint: "skin" });
    out.push({ r: r0 + g.rimOut, y: g.rimH, col: c.body, paint: "skin" });
    out.push({ r: g.half[0] + g.rimOut, y: 0, col: c.body, paint: "skin" });
  } else out.push({ r: g.half[0], y: 0, col: c.body, paint: "skin" });
  out.push({ r: inner, y: 0, col: c.rimTop, paint: "flat" });
  out.push({ r: inner, y: soil, col: c.inner, paint: "flat" });
  out.push({ r: inner, y: soil, col: c.soil, paint: "soil" });
  out.push({ r: 0, y: soil, col: c.soil, paint: "soil" });
  return out;
}

/**
 * La cáscara del vidrio: la pared de afuera, de la boca (o de la abertura de la esfera) al fondo,
 * sin tapa arriba. Se dibuja aparte, transparente.
 */
export function glassShell(g: PotGeom, c: PotColors): ProfilePt[] {
  const s = g.spec, H = s.height, n = g.half.length - 1, out: ProfilePt[] = [];
  out.push({ r: 0, y: H, col: c.body, paint: "flat" });
  for (let k = n; k >= 0; k--) out.push({ r: g.half[k], y: (k / n) * H, col: c.body, paint: "flat" });
  if (g.mouth === "globe") {
    // la esfera sigue por encima de la tierra hasta su abertura (como el 2D: centro en −0,1 R)
    const R = s.width / 2, cy = -0.1 * R, open = 0.55;
    const a0 = Math.asin(Math.max(-1, Math.min(1, (0 - cy) / R))), a1 = -Math.acos(open);
    for (let j = 1; j <= 12; j++) {
      const a = a0 + ((a1 - a0) * j) / 12;
      out.push({ r: R * Math.cos(a), y: cy + R * Math.sin(a), col: c.body, paint: "flat" });
    }
  }
  return out;
}

/** Dónde cae cada cosa en la textura de un macetero, en px de textura. */
export interface SkinLayout {
  /** Px de textura por px. */
  scale: number;
  width: number;
  height: number;
  /** El origen del dibujo del cuerpo (la esquina de arriba a la izquierda, en la boca). */
  skin: [number, number];
  /** El centro de la tierra vista desde arriba y su radio en px. */
  soil: [number, number];
  soilR: number;
  /** Un texel blanco (lo plano: el color va por vértice). */
  white: [number, number];
}

/** La textura: el cuerpo a la izquierda, la tierra de arriba a la derecha y un blanco abajo. */
export function skinLayout(g: PotGeom, scale: number): SkinLayout {
  const s = g.spec, pad = 4;
  const sw = (s.width + 2 * g.rimOut + 2 * pad) * scale, sh = (s.height + g.cap + 2 * pad) * scale;
  const soilR = Math.max(2, g.half[0]);
  const ss = (2 * soilR + 2 * pad) * scale;
  const width = Math.ceil(sw + ss + 2), height = Math.ceil(Math.max(sh, ss + 8));
  return {
    scale, width, height,
    skin: [(g.rimOut + pad) * scale, (g.cap + pad) * scale],
    soil: [sw + 2 + ss / 2, ss / 2], soilR,
    white: [sw + 4, height - 3],
  };
}

/** Gira la silueta alrededor del eje (y) con `sides` lados. Con `map`, las uv de la piel. */
export function lathe(profile: ProfilePt[], sides: number, toRGB: (c: string) => [number, number, number], map?: { W: number; L: SkinLayout }): PotMeshData {
  const m = profile.length, cols = sides + 1;
  const position = new Float32Array(m * cols * 3), normal = new Float32Array(m * cols * 3), color = new Float32Array(m * cols * 3);
  const uv = new Float32Array(m * cols * 2);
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
    const paint = P.paint ?? "flat";
    const [R, G, B] = map && paint !== "flat" ? [1, 1, 1] : toRGB(P.col);
    for (let q = 0; q <= sides; q++) {
      const ang = phase + (q / sides) * Math.PI * 2, ca = Math.cos(ang), sa = Math.sin(ang);
      // un canal: el radio se hunde en coseno; la normal se inclina hacia el lado que sube
      const fl = P.flute ?? 0, fa = FLUTES * (ang - phase);
      const rr = P.r * (1 - fl * (0.5 + 0.5 * Math.cos(fa)));
      const o = (j * cols + q) * 3, x = rr * k * ca, z = rr * k * sa;
      position[o] = x; position[o + 1] = P.y; position[o + 2] = z;
      // d r / d ang = r·fl·0,5·F·sin(fa): la normal se corre hacia −tangente en esa proporción
      const tilt = fl ? (0.5 * fl * FLUTES * Math.sin(fa)) / Math.max(1e-3, 1 - fl * (0.5 + 0.5 * Math.cos(fa))) : 0;
      const ex = nr * ca + tilt * sa * nr, ez = nr * sa - tilt * ca * nr, nm = Math.hypot(ex, ny, ez) || 1;
      normal[o] = ex / nm; normal[o + 1] = ny / nm; normal[o + 2] = ez / nm;
      color[o] = R; color[o + 1] = G; color[o + 2] = B;
      if (map) {
        const L = map.L, u2 = (j * cols + q) * 2;
        let px: number, py: number;
        if (paint === "skin") { px = L.skin[0] + (map.W / 2 + x) * L.scale; py = L.skin[1] + P.y * L.scale; }
        else if (paint === "soil") { px = L.soil[0] + x * L.scale; py = L.soil[1] + z * L.scale; }
        else { px = L.white[0]; py = L.white[1]; }
        uv[u2] = px / L.width; uv[u2 + 1] = py / L.height;
      }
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
  return { position, normal, color, uv, index };
}

/**
 * La boca a la vista: y' = y + k·z·f(y), con f = 1 en la boca y 0 en el fondo (lo de abajo del
 * fondo, el plato, no se mueve). Las normales con la inversa transpuesta. La tierra, además, se
 * inclina hacia atrás 0,6 de eso: una planta nace en y = 0 a cualquier profundidad, y sobre una
 * tierra plana las de adelante se verían flotando. Así su elipse se ve, más angosta que la del
 * borde, y nada flota más de ~0,4·ry.
 */
export function shearPot(D: PotMeshData, k: number, H: number, soilY = NaN) {
  if (k === 0) return D;
  const P = D.position, N = D.normal;
  for (let v = 0; v < P.length / 3; v++) {
    const y0 = P[v * 3 + 1], z = P[v * 3 + 2];
    let y = y0;
    if (Math.abs(y0 - soilY) < 1e-4) y = y0 - 0.6 * k * z;
    const f = Math.max(0, Math.min(1, 1 - y0 / H)), df = y0 > 0 && y0 < H ? -1 / H : 0;
    P[v * 3 + 1] = y + k * z * f;
    // J = [[1,0,0],[0,a,b],[0,0,1]]; J^-T n = (nx, ny/a, nz − b·ny/a)
    const a = 1 + k * z * df, b = k * f;
    const nx = N[v * 3], ny = N[v * 3 + 1] / a, nz = N[v * 3 + 2] - b * ny;
    const m = Math.hypot(nx, ny, nz) || 1;
    N[v * 3] = nx / m; N[v * 3 + 1] = ny / m; N[v * 3 + 2] = nz / m;
  }
  return D;
}

/**
 * Lo que va debajo del cuerpo: el plato (si lo lleva) y las patas. Siluetas para `lathe`, en las
 * mismas coordenadas (y desde la boca); las patas, como cilindros finos alrededor del eje.
 */
export function potBase(g: PotGeom, c: PotColors): { saucer: ProfilePt[] | null; legs: { x: number; z: number; h: number; r: number; col: string }[] } {
  const s = g.spec, H = s.height, n = g.half.length - 1, rb = g.half[n];
  const legs: { x: number; z: number; h: number; r: number; col: string }[] = [];
  if (s.legs > 0) {
    // tres patas: dos hacia quien mira y una atrás, abiertas
    for (const a of [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.5]) {
      legs.push({ x: Math.cos(a) * rb * 0.72, z: Math.sin(a) * rb * 0.72, h: s.legs, r: Math.max(1.2, s.width * 0.022), col: c.wood });
    }
  }
  const y0 = H + s.legs;
  const round = s.shape === "kokedama" || s.shape === "globe";
  let widest = 0;
  for (let k = 0; k <= n; k++) widest = Math.max(widest, g.half[k]);
  // como el 2D: pizarra bajo la bola y la esfera; bajo un sumergido, del barro del pie
  const dish = round ? c.dish : s.finish === "dipped" ? c.foot : s.finish === "glass" ? c.dish : c.body;
  const sx = round ? Math.max(rb + 7, widest * 0.85) : rb + 7;
  const saucer = s.saucer ? [
    { r: 0, y: y0 + 5, col: dish }, { r: sx - 2, y: y0 + 5, col: dish },
    { r: sx, y: y0 + 0.5, col: dish }, { r: sx - 1.5, y: y0, col: dish }, { r: 0, y: y0, col: dish },
  ] : null;
  return { saucer, legs };
}
