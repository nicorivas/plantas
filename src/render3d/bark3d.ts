/* La corteza del 3D: una baldosa que se repite, por especie y paleta, pintada sin luz (albedo).
 * La luz y el relieve los pone la escena: el sombreador inclina la normal con la luminancia de
 * la baldosa, así que una fisura oscura se lee hundida con el sol de lado.
 *
 * La baldosa cubre un cuadrado de la vuelta del tronco: u da la vuelta entera (la cadena tiene
 * las vueltas fijas, como en EZ-Tree) y v avanza lo mismo por largo. Las marcas siguen a las
 * familias de `render/bark.ts` (referencias/arboles-y-tallos.md §3) con su escala en diámetros:
 * una marca de `scale` diámetros ocupa scale/π de la baldosa. Construir las marcas es puro;
 * pintarlas, de un lienzo 2D.
 */

import { mix } from "../core/color";
import { rng } from "../core/rng";
import type { BarkColors, BarkSpec } from "../render/bark";

export interface BarkMark {
  color: string;
  /** Polígono (cerrado) o trazo (abierto, con ancho), en [0, 1]² de la baldosa. */
  pts: number[];
  width: number;
}

export interface BarkTile {
  base: string;
  marks: BarkMark[];
}

/** Las marcas de una baldosa de corteza. Determinista por semilla. */
export function barkTile(spec: BarkSpec, c: BarkColors, seed = 1): BarkTile {
  const r = rng(seed);
  const S = Math.max(0.08, Math.min(0.9, spec.scale / Math.PI));
  const dens = spec.density;
  const marks: BarkMark[] = [];
  const dark = c.dark, light = c.light, alt = c.alt ?? light;
  const line = (color: string, x: number, y: number, len: number, w: number, wob: number, slant = 0) => {
    const pts: number[] = [];
    const n = 8;
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      pts.push(x + slant * t * len + Math.sin(t * 6.3 + x * 40) * wob, y + t * len);
    }
    marks.push({ color, pts, width: w });
  };
  const blob = (color: string, x: number, y: number, rx: number, ry: number, jag: number) => {
    const pts: number[] = [];
    const n = 9;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2, f = 1 + (r() - 0.5) * jag;
      pts.push(x + Math.cos(a) * rx * f, y + Math.sin(a) * ry * f);
    }
    marks.push({ color, pts, width: 0 });
  };
  switch (spec.pattern) {
    case "fissured": {
      // surcos verticales largos y crestas claras entre ellos
      const n = Math.round(7 * dens);
      for (let k = 0; k < n; k++) line(light, (k + 0.5 + (r() - 0.5) * 0.4) / n, r(), S * 1.4, 0.035, 0.012);
      for (let k = 0; k < n; k++) line(dark, (k + (r() - 0.5) * 0.3) / n, r(), S * (1 + r()), 0.04 + 0.03 * r(), 0.01);
      break;
    }
    case "fibrous": {
      const n = Math.round(22 * dens);
      for (let k = 0; k < n; k++) line(r() < 0.5 ? dark : light, r(), r(), S * (1 + r()), 0.015 + 0.02 * r(), 0.006);
      break;
    }
    case "twisted": {
      const n = Math.round(10 * dens);
      for (let k = 0; k < n; k++) line(dark, r(), r(), S * 1.6, 0.035 + 0.025 * r(), 0.006, 0.55);
      for (let k = 0; k < 3; k++) blob(dark, r(), r(), 0.03, 0.05, 0.4);
      break;
    }
    case "plates": {
      // placas claras sobre el fondo oscuro de las grietas
      marks.push({ color: dark, pts: [0, 0, 1, 0, 1, 1, 0, 1], width: 0 });
      const cols = Math.max(3, Math.round(1.2 / S)), rows = cols;
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
        const x = (i + 0.5 + (j % 2) * 0.5 + (r() - 0.5) * 0.25) / cols, y = (j + 0.5 + (r() - 0.5) * 0.25) / rows;
        blob(r() < 0.35 ? light : c.base, x, y, 0.4 / cols, 0.42 / rows, 0.35);
      }
      break;
    }
    case "patches": {
      const n = Math.round(10 * dens);
      for (let k = 0; k < n; k++) blob(r() < 0.5 ? alt : light, r(), r(), S * (0.25 + 0.3 * r()), S * (0.3 + 0.35 * r()), 0.5);
      break;
    }
    case "lenticels": {
      const n = Math.round(46 * dens);
      for (let k = 0; k < n; k++) {
        const x = r(), y = r(), w = S * (0.25 + 0.5 * r());
        marks.push({ color: dark, pts: [x, y, x + w, y + (r() - 0.5) * 0.01], width: 0.014 + 0.016 * r() });
      }
      break;
    }
    case "strips": {
      const n = Math.round(6 * dens);
      for (let k = 0; k < n; k++) line(alt, r(), r(), S * 0.6, 0.03 + 0.03 * r(), 0.01);
      for (let k = 0; k < n; k++) line(light, r(), r(), S * 0.5, 0.015, 0.008);
      break;
    }
    default: {
      // lisa: manchas suaves y rayitas horizontales raras
      for (let k = 0; k < 6; k++) blob(mix(c.base, light, 0.4), r(), r(), 0.08 + 0.08 * r(), 0.05 + 0.06 * r(), 0.4);
      const n = Math.round(10 * dens);
      for (let k = 0; k < n; k++) {
        const x = r(), y = r(), w = 0.04 + 0.08 * r();
        marks.push({ color: dark, pts: [x, y, x + w, y], width: 0.004 });
      }
    }
  }
  return { base: c.base, marks };
}

/** Pinta la baldosa en un lienzo de `size` px; las marcas que cruzan un borde aparecen del otro lado. */
export function paintBarkTile(t: BarkTile, size = 256): HTMLCanvasElement | OffscreenCanvas {
  const cv = typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(size, size) : Object.assign(document.createElement("canvas"), { width: size, height: size });
  const c = cv.getContext("2d") as CanvasRenderingContext2D;
  c.fillStyle = t.base;
  c.fillRect(0, 0, size, size);
  c.lineCap = "round";
  c.lineJoin = "round";
  for (const m of t.marks) {
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
      c.beginPath();
      for (let k = 0; k < m.pts.length; k += 2) {
        const x = (m.pts[k] + dx) * size, y = (m.pts[k + 1] + dy) * size;
        k ? c.lineTo(x, y) : c.moveTo(x, y);
      }
      if (m.width > 0) { c.strokeStyle = m.color; c.lineWidth = m.width * size; c.stroke(); }
      else { c.closePath(); c.fillStyle = m.color; c.fill(); }
    }
  }
  return cv;
}


