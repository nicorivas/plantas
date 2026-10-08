/* Color: mezclar, mover en HSL y cuantizar. Cada hoja tiene su propio verde, pero si
   cada una fuera un color distinto no se podrían agrupar para dibujar; se cuantiza a
   pasos que el ojo no distingue (2° de tono, 1% de saturación y luz). */

export interface HSL {
  h: number;
  s: number;
  l: number;
}

function rgb(c: string): [number, number, number] {
  const n = parseInt(c.slice(1, 7), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function hex(r: number, g: number, b: number): string {
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return "#" + f(r) + f(g) + f(b);
}

export function mix(a: string, b: string, t: number): string {
  const A = rgb(a), B = rgb(b);
  return hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
}

export function toHsl(c: string): HSL {
  const [r, g, b] = rgb(c).map((v) => v / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s, l };
}

export function fromHsl({ h, s, l }: HSL): string {
  h = ((h % 360) + 360) % 360;
  s = Math.max(0, Math.min(1, s));
  l = Math.max(0, Math.min(1, l));
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return hex((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

/** Mueve un color en tono (grados), saturación y luz, y lo cuantiza. */
export function shift(c: string, dh: number, ds: number, dl: number): string {
  const q = toHsl(c);
  return fromHsl({ h: Math.round((q.h + dh) / 2) * 2, s: Math.round((q.s + ds) * 100) / 100, l: Math.round((q.l + dl) * 100) / 100 });
}

/** Si el fondo es oscuro, aclarar acerca al fondo claro; esto dice hacia dónde "resalta". */
export function isDark(c: string) {
  return toHsl(c).l < 0.5;
}
