/* Las medidas de la arquitectura de un árbol, sin unidades, para comparar un árbol de `tree()`
 * con uno real escaneado (informes/2026-10-11-tabla-de-arboles/). Las mismas definiciones están
 * en medir_qsm.py, del lado de los árboles medidos: si se cambia una, se cambian las dos.
 *
 * Un árbol es un grafo de puntos con radio: un nodo (o un cilindro) y su padre. Arriba es +h.
 *
 * - Ejes: desde la raíz, cada eje sigue al hijo más grueso (a igual radio, al de más descendencia).
 *   El tronco es el eje de la raíz; un hijo que no es el que sigue empieza un eje de un orden más.
 * - Alto `H`: de la base al punto más alto. Ancho `W`: el promedio del ancho en x y en z (del 5 al
 *   95 % de los puntos), así que una copa redonda o aplastada contra la pared da lo que mide.
 * - Ramas madre: los ejes de orden 1 de largo ≥ 10 % de H (lo más chico, los brotes del tronco de
 *   un roble, es ruido). Su altura de inserción (sobre H), su largo (sobre H), su ángulo con el
 *   tronco al salir (la dirección desde su primer punto, a lo largo del 10 % de H o del primer cuarto
 *   de la rama, lo que sea menor, contra la del tronco ahí), su azimut, y la elevación de su punta
 *   (la dirección de su último cuarto sobre la horizontal: positiva, sube).
 * - Fuste: la altura de la rama madre más baja de largo ≥ 10 % de H, sobre H.
 * - Ángulo abajo y arriba: la recta del ángulo contra la altura relativa, en 0,25 y en 0,9.
 * - Giro entre ramas: la diferencia de azimut entre ramas madre seguidas (por altura), en grados
 *   de 0 a 180; la mediana.
 * - Leonardo: en cada horqueta de radio ≥ 5 % del de la base, el exponente Δ con
 *   r_madre^Δ = Σ r_hija^Δ; la mediana. Y el cociente de áreas Σ r_hija² / r_madre².
 * - Dominancia del tronco: en las horquetas del tronco sobre el fuste, el radio del que sigue sobre
 *   el del segundo hijo; la mediana (≈ 1: horquetas parejas, decurrente; ≫ 1: excurrente).
 * - Esbeltez: H sobre el diámetro del tronco a 5 % de H (en un árbol de 25 m, a 1,25 m: el DAP).
 * - Segundo orden: los ejes que salen de las ramas madre, de largo ≥ 2 % de H. Su ángulo con la
 *   madre al salir (como el de las ramas madre) y su largo sobre el de la madre; las medianas.
 */

export interface Tree3 {
  /** Por punto: padre (-1 en la raíz), posición (h hacia arriba) y radio. */
  parent: ArrayLike<number>;
  x: ArrayLike<number>;
  h: ArrayLike<number>;
  z: ArrayLike<number>;
  r: ArrayLike<number>;
}

export interface Branch { at: number; length: number; angle: number; azimuth: number; tip: number }

export interface Metrics {
  H: number;
  widthRatio: number;
  bole: number;
  angleLow: number;
  angleHigh: number;
  divergence: number;
  leonardo: number;
  areaRatio: number;
  dominance: number;
  slender: number;
  /** Largo de las ramas madre sobre H, en el tercio bajo, medio y alto de la copa (mediana). */
  lengthProfile: [number, number, number];
  /** Elevación media de las puntas de las ramas madre, en grados. */
  tipElevation: number;
  /** Segundo orden: ángulo con la madre (mediana, grados) y largo sobre el de la madre (mediana). */
  order2Angle: number;
  order2Ratio: number;
  branches: number;
  /** Las ramas madre, para dibujarlas o mirarlas. */
  list: Branch[];
}

const median = (a: number[]) => { if (!a.length) return NaN; const s = [...a].sort((p, q) => p - q); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const pct = (a: number[], p: number) => { const s = [...a].sort((u, v) => u - v); return s[Math.min(s.length - 1, Math.max(0, Math.round((s.length - 1) * p)))]; };
const DEG = 180 / Math.PI;

export function measure(t: Tree3): Metrics {
  const n = t.parent.length;
  const kids: number[][] = Array.from({ length: n }, () => []);
  let root = -1;
  for (let i = 0; i < n; i++) { const p = t.parent[i]; if (p < 0) { if (root < 0) root = i; } else kids[p].push(i); }
  // tamaño de la descendencia, para desempatar
  const size = new Float64Array(n).fill(1);
  const order: number[] = [];
  { const st = [root]; while (st.length) { const k = st.pop()!; order.push(k); for (const c of kids[k]) st.push(c); } }
  for (let q = order.length - 1; q >= 0; q--) { const k = order[q]; const p = t.parent[k]; if (p >= 0) size[p] += size[k]; }
  const next = (k: number) => { let best = -1; for (const c of kids[k]) if (best < 0 || t.r[c] > t.r[best] + 1e-9 || (Math.abs(t.r[c] - t.r[best]) <= 1e-9 && size[c] > size[best])) best = c; return best; };
  const axisFrom = (k: number) => { const a = [k]; for (let c = next(k); c >= 0; c = next(c)) a.push(c); return a; };
  const h0 = t.h[root];
  let H = 0;
  for (let i = 0; i < n; i++) H = Math.max(H, t.h[i] - h0);
  const xs: number[] = [], zs: number[] = [];
  for (let i = 0; i < n; i++) { xs.push(t.x[i]); zs.push(t.z[i]); }
  const W = ((pct(xs, 0.95) - pct(xs, 0.05)) + (pct(zs, 0.95) - pct(zs, 0.05))) / 2;
  const len = (a: number, b: number) => Math.hypot(t.x[b] - t.x[a], t.h[b] - t.h[a], t.z[b] - t.z[a]);
  const dir = (a: number, b: number) => { const l = len(a, b) || 1; return [(t.x[b] - t.x[a]) / l, (t.h[b] - t.h[a]) / l, (t.z[b] - t.z[a]) / l]; };
  const along = (axis: number[], from: number, dist: number) => { let s = 0, k = from; while (k < axis.length - 1 && s < dist) { s += len(axis[k], axis[k + 1]); k++; } return k; };
  const axisLen = (axis: number[]) => { let s = 0; for (let k = 1; k < axis.length; k++) s += len(axis[k - 1], axis[k]); return s; };
  const stem = axisFrom(root);
  const inStem = new Set(stem);
  // las ramas madre, y de cada una las de segundo orden
  const list: Branch[] = [];
  const o2a: number[] = [], o2r: number[] = [];
  const angleAt = (axis: number[], k: number, child: number[], Lc: number) => {
    const ad = dir(axis[Math.max(0, k - 1)], axis[Math.min(axis.length - 1, k + 1)]);
    const e = along(child, 1, Math.min(0.1 * H, Lc * 0.25));
    const bd = dir(child[1], child[Math.max(2, e)] ?? child[child.length - 1]);
    return Math.acos(Math.max(-1, Math.min(1, ad[0] * bd[0] + ad[1] * bd[1] + ad[2] * bd[2]))) * DEG;
  };
  for (let si = 0; si < stem.length; si++) {
    const s = stem[si], cont = stem[si + 1];
    for (const c of kids[s]) {
      if (c === cont) continue;
      const axis = [s, ...axisFrom(c)];
      const L = axisLen(axis);
      if (L < 0.1 * H) continue;
      // dirección del tronco ahí: del nodo anterior al siguiente
      const sd = dir(stem[Math.max(0, si - 1)], stem[Math.min(stem.length - 1, si + 1)]);
      // desde el primer punto de la rama (en un escaneo, donde nace a lo largo de su madre)
      const e = along(axis, 1, Math.min(0.1 * H, L * 0.25));
      const bd = dir(axis[1], axis[Math.max(2, e)] ?? axis[axis.length - 1]);
      const ang = Math.acos(Math.max(-1, Math.min(1, sd[0] * bd[0] + sd[1] * bd[1] + sd[2] * bd[2]))) * DEG;
      const az = Math.atan2(bd[2], bd[0]) * DEG;
      const tStart = along(axis, 0, L * 0.75);
      const td = dir(axis[Math.min(tStart, axis.length - 2)], axis[axis.length - 1]);
      list.push({ at: (t.h[s] - h0) / H, length: L / H, angle: ang, azimuth: az, tip: Math.asin(Math.max(-1, Math.min(1, td[1]))) * DEG });
      for (let k = 1; k < axis.length - 1; k++) {
        for (const c2 of kids[axis[k]]) {
          if (c2 === axis[k + 1]) continue;
          const ax2 = [axis[k], ...axisFrom(c2)];
          const L2 = axisLen(ax2);
          if (L2 < 0.02 * H) continue;
          o2a.push(angleAt(axis, k, ax2, L2));
          o2r.push(L2 / L);
        }
      }
    }
  }
  list.sort((a, b) => a.at - b.at);
  const major = list.filter((b) => b.length >= 0.1);
  const bole = major.length ? major[0].at : NaN;
  // la recta del ángulo contra la altura
  let sx = 0, sy = 0, sxx = 0, sxy = 0;
  for (const b of list) { sx += b.at; sy += b.angle; sxx += b.at * b.at; sxy += b.at * b.angle; }
  const m = list.length, den = m * sxx - sx * sx;
  const slope = m > 1 && Math.abs(den) > 1e-9 ? (m * sxy - sx * sy) / den : 0, icpt = m ? (sy - slope * sx) / m : NaN;
  const divs: number[] = [];
  for (let k = 1; k < list.length; k++) { let d = Math.abs(list[k].azimuth - list[k - 1].azimuth) % 360; if (d > 180) d = 360 - d; divs.push(d); }
  // Leonardo y áreas, en las horquetas gruesas
  const r0 = t.r[root], lv: number[] = [], ar: number[] = [];
  for (let i = 0; i < n; i++) {
    if (kids[i].length < 2 || t.r[i] < 0.05 * r0) continue;
    const rc = kids[i].map((c) => t.r[c]).filter((v) => v > 0);
    if (rc.length < 2) continue;
    ar.push(rc.reduce((s, v) => s + v * v, 0) / (t.r[i] * t.r[i]));
    const f = (D: number) => rc.reduce((s, v) => s + Math.pow(v / t.r[i], D), 0) - 1;
    let lo = 0.5, hi = 6;
    if (f(lo) < 0 || f(hi) > 0) continue;
    for (let q = 0; q < 40; q++) { const mid = (lo + hi) / 2; if (f(mid) > 0) lo = mid; else hi = mid; }
    lv.push((lo + hi) / 2);
  }
  // dominancia del tronco sobre el fuste
  const dom: number[] = [];
  for (let si = 0; si < stem.length - 1; si++) {
    const s = stem[si];
    if (kids[s].length < 2 || (t.h[s] - h0) / H < (Number.isFinite(bole) ? bole : 0)) continue;
    const rs = kids[s].map((c) => t.r[c]).sort((a, b) => b - a);
    if (rs[1] > 0.1 * r0) dom.push(rs[0] / rs[1]);
  }
  // esbeltez: el diámetro del tronco a 5 % de H
  let rAt = r0;
  for (const s of stem) if (t.h[s] - h0 >= 0.05 * H) { rAt = t.r[s]; break; }
  const third = (lo: number, hi: number) => median(list.filter((b) => b.at >= lo && b.at < hi).map((b) => b.length));
  const top = list.length ? list[list.length - 1].at : 1, low = Number.isFinite(bole) ? bole : 0, span = Math.max(1e-6, top - low);
  void inStem;
  return {
    H, widthRatio: W / H, bole, angleLow: icpt + slope * 0.25, angleHigh: icpt + slope * 0.9,
    divergence: median(divs), leonardo: median(lv), areaRatio: median(ar), dominance: median(dom), slender: H / (2 * rAt),
    lengthProfile: [third(low, low + span / 3), third(low + span / 3, low + (2 * span) / 3), third(low + (2 * span) / 3, 1.01)],
    tipElevation: list.length ? list.reduce((s, b) => s + b.tip, 0) / list.length : NaN, branches: list.length, list,
    order2Angle: median(o2a), order2Ratio: median(o2r),
  };
}

/** Un esqueleto de la librería como árbol medible: arriba es −y. */
export function fromSkeleton(sk: { parent: ArrayLike<number>; x: ArrayLike<number>; y: ArrayLike<number>; z: ArrayLike<number>; radius: ArrayLike<number>; count: number }): Tree3 {
  const h = new Float64Array(sk.count);
  for (let i = 0; i < sk.count; i++) h[i] = -sk.y[i];
  return { parent: sk.parent, x: sk.x, h, z: sk.z, r: sk.radius };
}
