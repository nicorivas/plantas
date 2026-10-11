/* La enredadera: abraza el borde de un div.
 *
 * El tallo que trepa no se simula: cada nodo está clavado a un punto del perímetro, en
 * proporción, así que si la tarjeta cambia de tamaño o se mueve, la enredadera la sigue
 * abrazando. Lo que sí se mueve es lo que cuelga: las guías que caen del borde de abajo,
 * los zarcillos que se enroscan arriba y todas las hojas.
 *
 * En 3D (referencias/arquitectura-3d.md §7): el tallo va pegado a lo que abraza y ondula
 * apenas en z; las hojas de la hiedra hacen mosaico, con la cara hacia afuera y hacia la luz,
 * levantadas por el pecíolo; las guías que cuelgan se separan de la pared (unas más adelante
 * que otras: una cortina con fondo) y los zarcillos son hélices. Si la tarjeta flota
 * (`data-depth`), la enredadera la teje: pasa por el hueco de atrás y reaparece en el borde
 * de enfrente, como una hiedra que envuelve una repisa.
 */

import { insideAny, insideAny3, segmentHitsAny3 } from "../core/geom";
import { type Vec3, cross, norm } from "../core/quat";
import { gauss, range } from "../core/rng";
import { type BendParams, DEFAULT_BEND } from "../physics/bend";
import { DEFAULT_LEAF, type LeafParams } from "../physics/leaves";
import { SkeletonBuilder } from "../skeleton";
import { type LeafName, type LeafSpec, resolveLeaf } from "../leaves/spec";
import { placeBloom } from "../flowers/inflorescence";
import type { FlowerSpec } from "../flowers/spec";
import { type ColorOverride, type GrowContext, type Grown, type Palette, type Pin, SIDE_NORMAL, type Side, type Species, edgePoint } from "./types";
import { potGuide } from "./trail";

export interface VineOptions {
  /** Qué fracción del perímetro cubre, de 0 a 1. */
  length?: number;
  /** 1 avanza en el sentido del reloj, -1 al revés. Sin valor, crece hacia los dos lados. */
  direction?: 1 | -1;
  /** Separación del borde, en px. */
  gap?: number;
  leafSize?: number;
  /** El genoma de las hojas: "ivy" (por omisión), "pothos", "philodendron" o uno propio. */
  leaf?: LeafSpec | LeafName;
  /** Probabilidad, por nodo del borde de abajo, de que cuelgue una guía. */
  strands?: number;
  /** Largo típico de una guía que cuelga, en px. */
  strandLength?: number;
  /**
   * Probabilidad, por nodo de los costados, de que cuelgue una guía por fuera: así cae un
   * pothos por los lados de su macetero.
   */
  drape?: number;
  /** Probabilidad, por nodo del borde de arriba, de un zarcillo. */
  tendrils?: number;
  /** Flores entre las hojas, de 0 a 1. */
  blossoms?: number;
  /**
   * El genoma de esas flores (flowers/spec.ts): cada una cuelga de un pedicelo corto que sale del
   * borde (el copihue). Sin genoma, la flor de siempre. `flowerSize`, el largo de su pieza mayor.
   */
  flower?: FlowerSpec;
  flowerSize?: number;
  /**
   * Si la tarjeta flota (`data-depth`), cuántas veces la enredadera pasa por el hueco de atrás
   * y reaparece en el borde de enfrente, por cada 300 px de tallo. Por omisión, 1. 0 no la teje.
   */
  weave?: number;
  /** Cuánto se separan de la pared las guías que cuelgan, en fracción de su largo. Por omisión, 0,25. */
  depth?: number;
  /**
   * Trepar por la pared en vez de abrazar el borde: hasta cuántos px se aleja del ancla (hacia
   * arriba si nace en su cara de arriba). Pasa por detrás de lo que flota y rodea lo demás.
   */
  climb?: number;
  autumn?: boolean;
  shed?: number;
  regrow?: number;
  colors?: ColorOverride;
  bend?: Partial<BendParams>;
  /** Cómo se mueven las hojas. */
  leafMotion?: Partial<LeafParams>;
}

/** El último nacimiento de una hoja: se abre en 0,12 de crecimiento, así que a 1 ya está entera. */
const LAST_LEAF = 0.88;

export function vine(o: VineOptions = {}): Species {
  const step = 6;
  const spec = resolveLeaf(o.leaf, "ivy");
  const size = o.leafSize ?? (spec.name === "ivy" ? 9 : 14);

  /**
   * En un macetero: guías que salen de la tierra, cada una en su azimut (a 137,5° de la anterior),
   * pasan sobre el borde y cuelgan por fuera, por delante, por detrás o por los costados, con hojas
   * alternas de cara hacia afuera y algo hacia la luz, y flores si las tiene.
   */
  const potted = (ctx: GrowContext): Grown => {
    const r = ctx.rng, b = new SkeletonBuilder(ctx.z), pins: Pin[] = [];
    const R = ctx.pot!.r, up: Vec3 = [ctx.ux, ctx.uy, 0];
    const n = Math.max(3, Math.round(3 + 8 * (o.strands ?? 0.22) + 4 * (o.drape ?? 0)));
    const psi0 = r() * Math.PI * 2;
    for (let k = 0; k < n; k++) {
      const psi = psi0 + k * 2.39996 + gauss(r, 0.2);
      // unas largas, otras recién salidas que no pasan del borde
      const len = (o.strandLength ?? 70) * (r() < 0.15 ? range(r, 0.25, 0.45) : range(r, 0.6, 1.3)) + R;
      const birth0 = 0.05 + 0.4 * (k / n);
      const { nodes } = potGuide(b, ctx, pins, r, {
        psi, rho0: R * 0.5 * Math.sqrt(r()), len, lift: size * range(r, 0.5, 1.1), clear: size * 0.45 + 1.5, step,
        sway: size * 1.2, radius: (u) => 0.85 * (1 - 0.5 * u) + 0.25, birth: [birth0, Math.min(1, birth0 + 0.45)],
      });
      const H: Vec3 = [-ctx.uy * Math.cos(psi), ctx.ux * Math.cos(psi), Math.sin(psi)];
      nodes.forEach((node, j) => {
        if (j < 1 || r() > 0.8) return;
        const p = b.parentOf(node);
        const T = norm([b.x(node) - b.x(p), b.y(node) - b.y(p), b.z(node) - b.z(p)]);
        // la cara hacia afuera del macetero, hacia arriba y algo hacia quien mira (la luz)
        const n0 = norm([H[0] - up[0] * 0.6 + gauss(r, 0.3), H[1] - up[1] * 0.6 + gauss(r, 0.3), H[2] + 0.5 + gauss(r, 0.3)]);
        const s = j % 2 ? 1 : -1, al = range(r, 0.6, 1.2);
        const B = norm(cross(n0, T));
        const tip = norm([T[0] * Math.cos(al) + s * B[0] * Math.sin(al), T[1] * Math.cos(al) + s * B[1] * Math.sin(al), T[2] * Math.cos(al) + s * B[2] * Math.sin(al)]);
        const dt = n0[0] * tip[0] + n0[1] * tip[1] + n0[2] * tip[2];
        const nrm = norm([n0[0] - dt * tip[0], n0[1] - dt * tip[1], n0[2] - dt * tip[2]]);
        const u = j / Math.max(1, nodes.length);
        const L = size * range(r, 0.72, 1.05) * (1 - 0.25 * u);
        // junto a la raíz, una hoja que entraría en la tierra no sale
        if ([0.3, 0.55, 1].some((a) => insideAny3(b.x(node) + tip[0] * a * L, b.y(node) + tip[1] * a * L, b.z(node) + tip[2] * a * L, ctx.solids, 0.5 + L * spec.aspect * 0.5))) return;
        const lf = b.leaf(node, s * al, L, range(r, 0.85, 1.15), Math.floor(r() * 4), Math.min(LAST_LEAF, b.birthOf(node) + 0.04));
        b.leafPose(lf, tip, nrm);
        // las flores (el copihue): cuelgan de un pedicelo corto, hacia afuera y abajo
        if (o.flower && o.blossoms && j > 2 && r() < o.blossoms * 0.35) {
          const fs = (o.flowerSize ?? size * 1.5) * range(r, 0.85, 1.15), pl = fs * range(r, 1, 1.4);
          const d = norm([H[0] * 0.5 - up[0] * 0.6, H[1] * 0.5 - up[1] * 0.6, H[2] * 0.5 + 0.3]);
          const x = b.x(node), y = b.y(node), z = b.z(node);
          const nx = x + d[0] * pl, ny = y + d[1] * pl, nz = Math.max((ctx.anchor?.back ?? 0) + 3, z + d[2] * pl);
          if (segmentHitsAny3(x, y, z, nx, ny, nz, ctx.solids, 1)) return;
          let pn = node;
          const birth = b.birthOf(node);
          for (let q = 1; q <= 3; q++) pn = b.node(x + ((nx - x) * q) / 3, y + ((ny - y) * q) / 3, pn, Math.min(1, birth + 0.04), 0.4, 0, z + ((nz - z) * q) / 3);
          const open = Math.min(1.3, birth + 0.18);
          placeBloom(b, { solids: ctx.solids, zMin: (ctx.anchor?.back ?? 0) + 3, up }, pn, d, { genome: 0, spec: o.flower, size: fs, open, birth: birth + 0.05, seed: r() * 1e9 }, open);
        } else if (!o.flower && o.blossoms && r() < o.blossoms * 0.3) b.flower(node, size * 0.45, 5, Math.floor(r() * 6), Math.min(1, b.birthOf(node) + 0.1));
      });
    }
    return { skeleton: b.build({ radius: "given" }), pins };
  };
  return {
    kind: "vine",
    reach: Math.max((o.strandLength ?? 70) * 1.6 + 40, (o.climb ?? 0) * 1.1),
    // pegada a lo que abraza: entre la pared y el borde, apenas delante
    depth: 4,
    bend: { ...DEFAULT_BEND, bend: 0.9, sway: 3.2, swayTrunk: 2.2, damping: 0.18, stiffness: 1, ...o.bend },
    leaf: { ...DEFAULT_LEAF, flutter: 0.35, frequency: 8, shed: o.shed ?? 0, regrow: o.regrow ?? 0, ...o.leafMotion },
    look: (p: Palette) => ({
      stems: o.colors?.stems ?? [p.stem],
      leaves: o.colors?.leaves ?? (o.autumn ? p.autumn : p.leaves),
      flowers: o.colors?.flowers ?? p.flowers,
      pollen: o.colors?.pollen ?? p.pollen,
      leaf: spec,
      blooms: o.flower ? [o.flower] : undefined,
    }),
    grow(ctx: GrowContext): Grown {
      const A = ctx.anchor;
      if (!A) throw new Error("una enredadera necesita un elemento al que trepar");
      // en un macetero no abraza su contorno: sus guías cuelgan por fuera, hacia todos lados
      if (ctx.pot && ctx.side === 0 && !o.climb) return potted(ctx);
      const r = ctx.rng;
      const b = new SkeletonBuilder(ctx.z);
      const pins: Pin[] = [];
      const W = A.w, H = A.h, P = 2 * (W + H);
      const total = (o.length ?? 0.6) * P;
      const gap = o.gap ?? 2;
      // la profundidad: el tallo, pegado a lo que abraza (z0, delante de su cara de atrás);
      // nada a menos de 1,6 px de esa cara, para que el tubo no la toque
      const back = A.back ?? 0, z0 = ctx.z, zLo = back + 1.6;
      // los otros sólidos: la caja que la enredadera abraza no cuenta
      const same = (b: { x: number; y: number; w: number; h: number }) =>
        Math.abs(b.x - A.x) < 0.5 && Math.abs(b.y - A.y) < 0.5 && Math.abs(b.w - A.w) < 0.5 && Math.abs(b.h - A.h) < 0.5;
      const others = ctx.solids.filter((b) => !same(b));
      // las tarjetas que flotan con hueco para pasar por detrás
      const floatingAll = ctx.solids.filter((s) => (s.back ?? 0) > zLo + 8);

      // posición en el perímetro, recorrido en el sentido del reloj desde la esquina
      // de arriba a la izquierda
      const toPin = (s: number): [Side, number] => {
        s = ((s % P) + P) % P;
        if (s < W) return [0, s / W];
        if (s < W + H) return [1, (s - W) / H];
        if (s < 2 * W + H) return [2, 1 - (s - W - H) / W];
        return [3, 1 - (s - 2 * W - H) / H];
      };
      const toS = (side: Side, t: number) => [t * W, W + t * H, W + H + (1 - t) * W, 2 * W + H + (1 - t) * H][side];
      const at = Math.min(1, Math.max(0, ctx.at));
      const s0 = toS(ctx.side, at);

      const [sd0, t0] = toPin(s0);
      const [x0, y0] = edgePoint(A, sd0, t0, gap);
      const root = b.node(x0, y0, -1, 0, 1.2, 0, z0);
      pins.push({ node: root, side: sd0, t: t0, off: gap });

      /**
       * Una hoja de la enredadera, orientada: la punta a `angle` de la dirección del tallo en el
       * plano de la página y levantada `lift` hacia quien mira (el pecíolo la separa de lo que
       * abraza); la cara hacia quien mira, algo hacia la luz y con su desorden: el mosaico de la
       * hiedra, que no es una lámina sino hojas en mil ángulos chicos.
       */
      const leaf = (node: number, angle: number, L: number, birth: number, lift: number, absolute = false) => {
        const p = b.parentOf(node);
        const dx = p >= 0 ? b.x(node) - b.x(p) : 0, dy = p >= 0 ? b.y(node) - b.y(p) : -1;
        const a = (absolute ? 0 : Math.atan2(dy, dx)) + angle, cl = Math.cos(lift);
        const tip: Vec3 = [Math.cos(a) * cl, Math.sin(a) * cl, Math.sin(lift)];
        // sin cargarla toda hacia el sol: de frente a él una hoja devuelve 1,9 veces su color y la
        // hiedra se veía escarchada; repartidas, unas dan al sol y otras no, y el mosaico se lee
        const normal: Vec3 = [gauss(r, 0.38) - 0.05, gauss(r, 0.38) - 0.12, 1];
        // la hoja se abre en los 0,12 de crecimiento que siguen a su nacimiento (los dos dibujos): una
        // nacida en 1 no llegaba a abrirse nunca, y las guías tardías quedaban como alambres pelados
        const k = b.leaf(node, angle, L, range(r, 0.85, 1.15), Math.floor(r() * 4), Math.min(LAST_LEAF, birth));
        b.leafPose(k, tip, normal);
        return k;
      };

      // una flor: la de siempre en el nodo, o la del genoma colgando de un pedicelo que sale del
      // borde hacia afuera y abajo (en el borde de arriba no: colgaría sobre la tarjeta)
      const blossom = (node: number, side: Side, x: number, y: number, z: number, birth: number) => {
        if (!o.flower) { b.flower(node, size * 0.45, 5, Math.floor(r() * 6), Math.min(1, birth + 0.1)); return; }
        if (side === 0) return;
        const fs = (o.flowerSize ?? size * 1.5) * range(r, 0.85, 1.15), pl = fs * range(r, 1, 1.4);
        const nrm = SIDE_NORMAL[side];
        // hacia quien mira lo bastante para que la campana no toque la pared al colgar
        const d: Vec3 = [nrm[0] * 0.45, nrm[1] * 0.45 + 0.45, 0.8];
        const l = Math.hypot(d[0], d[1], d[2]);
        const nx = x + (d[0] / l) * pl, ny = y + (d[1] / l) * pl, nz = Math.max(zLo, z + (d[2] / l) * pl);
        if (segmentHitsAny3(x, y, z, nx, ny, nz, others, 1)) return;
        // el pedicelo en tres tramos: la física solo choca los nodos a tres o más tramos de uno
        // fijo (el borde de la guía lo es), y con uno solo la flor se mecía con el viento hasta
        // 32 px dentro de la repisa (revisión de f3)
        let pn = node;
        for (let q = 1; q <= 3; q++) pn = b.node(x + ((nx - x) * q) / 3, y + ((ny - y) * q) / 3, pn, Math.min(1, birth + 0.04), 0.4, 0, z + ((nz - z) * q) / 3);
        const open = Math.min(1.3, birth + 0.18);
        placeBloom(b, { solids: ctx.solids, zMin: zLo + 1, up: [ctx.ux, ctx.uy, 0] }, pn, [d[0] / l, d[1] / l, d[2] / l],
          { genome: 0, spec: o.flower, size: fs, open, birth: birth + 0.05, seed: r() * 1e9 }, open);
      };

      /**
       * Trepar por la pared (`climb`): la hiedra con sus raíces adventicias. Desde el borde del
       * ancla salen de dos a cuatro guías hacia afuera (hacia arriba si nace en la cara de
       * arriba), pegadas a la pared y clavadas a ella; serpentean, se ramifican y vuelven hacia
       * la luz. Lo que flota delante (una tarjeta con `data-depth`) no las detiene: pasan por el
       * hueco y reaparecen al otro lado. Lo que está pegado a la pared lo rodean, desviándose lo
       * justo. Detrás de una tarjeta no echan hojas: ahí no les llega la luz.
       */
      const climbWall = (root: number, rx: number, ry: number) => {
        const Hc = o.climb!;
        const up = Math.atan2(ctx.uy, ctx.ux);
        // pegadas a la pared: lo justo para que el tubo no la toque, con un vaivén mínimo
        const zw = 1.6 + 1.2;
        const floating = ctx.solids.filter((s) => (s.back ?? 0) > zw + 6);
        const pad = 2 + size * 0.3;
        // la inversa de edgePoint: el clavo de un punto cualquiera, relativo al ancla
        const pinAt = (node: number, x: number, y: number) => {
          const sd = ctx.side;
          const t = sd % 2 === 0 ? (x - A.x) / W : (y - A.y) / H;
          const off = sd === 0 ? A.y - y : sd === 1 ? x - (A.x + W) : sd === 2 ? y - (A.y + H) : A.x - x;
          pins.push({ node, side: sd, t, off });
        };
        const bnd = ctx.bounds;
        type Shoot = { from: number; x: number; y: number; a: number; len: number; width: number; birth: number; level: number };
        const queue: Shoot[] = [];
        const leaders = 3 + Math.floor(r() * 3);
        for (let k = 0; k < leaders; k++) {
          const a = up + (k / (leaders - 1) - 0.5) * 1.4 + gauss(r, 0.15);
          queue.push({ from: root, x: rx, y: ry, a, len: Hc * range(r, 0.55, 1.05), width: 1.5, birth: 0, level: 0 });
        }
        while (queue.length) {
          const s = queue.shift()!;
          const n = Math.max(2, Math.round(s.len / step));
          let { x, y, a } = s, z = zw, parent = s.from, side = r() < 0.5 ? 1 : -1, w = 0;
          const ph = r() * 6.28;
          for (let j = 1; j <= n; j++) {
            const u = j / n;
            // serpentea (un giro que cambia de a poco: curvas, no zigzag), y la luz la vuelve
            // hacia arriba sin enderezarla
            w = 0.82 * w + gauss(r, 0.05);
            a += w + 0.045 * Math.sin(up - a);
            const nz = zw + 0.6 * Math.sin(j * 0.4 + ph);
            // desviarse lo justo de lo que está pegado a la pared; si no hay salida, se detiene
            let ok = false, nx = x, ny = y;
            for (let q = 0; q <= 12 && !ok; q++) {
              const d = q === 0 ? 0 : Math.ceil(q / 2) * 0.13 * (q % 2 ? 1 : -1);
              const aa = a + d;
              nx = x + Math.cos(aa) * step; ny = y + Math.sin(aa) * step;
              if (nx < bnd.x + 2 || nx > bnd.x + bnd.w - 2 || ny < bnd.y + 2) continue;
              if (insideAny(nx, ny, [A], 1)) continue;
              if (!segmentHitsAny3(x, y, z, nx, ny, nz, others, pad)) { ok = true; if (q) { a = aa; w = 0; } }
            }
            if (!ok) break;
            const birth = Math.min(1, s.birth + 0.8 * (j * step) / Hc);
            const node = b.node(nx, ny, parent, birth, s.width * (1 - 0.6 * u) + 0.3, 0, nz);
            pinAt(node, nx, ny);
            parent = node; x = nx; y = ny; z = nz;
            // hojas alternas en pecíolos largos, con la cara hacia afuera: el mosaico de la hiedra
            // en la pared, cada una en otro ángulo; detrás de una tarjeta, no
            if (r() < 0.85 && !insideAny(x, y, floating, -size * 0.2)) {
              side = -side;
              const L = size * range(r, 0.7, 1.3) * (1 - 0.25 * u);
              leaf(node, side * range(r, 0.5, 2.4), L, birth + 0.05, range(r, 0.1, 0.6));
              // las flores con genoma cuelgan hacia abajo también en la pared
              if (o.flower && o.blossoms && r() < o.blossoms * 0.6) blossom(node, 2, x, y, z, birth);
            }
            // ramas, sobre todo en las guías principales: la mata se abre hacia los lados
            if (s.level < 3 && j > 1 && j < n - 3 && r() < [0.13, 0.1, 0.06][s.level]) {
              const da = (r() < 0.5 ? 1 : -1) * range(r, 0.6, 1.4);
              queue.push({ from: node, x, y, a: a + da, len: (n - j) * step * range(r, 0.3, 0.75), width: s.width * 0.7, birth, level: s.level + 1 });
            }
          }
        }
      };

      if (o.climb) {
        climbWall(root, x0, y0);
        return { skeleton: b.build({ radius: "given" }), pins };
      }

      const runner = (from: number, s: number, dir: number, length: number, off: number, birth0: number, width: number, weaves = 0) => {
        const n = Math.max(1, Math.round(length / step));
        let parent = from;
        const ph = r() * 6.28;
        for (let j = 1; j <= n; j++) {
          const u = j / n;
          const [side, t] = toPin(s + dir * j * step);
          const wob = off + Math.max(-off + 0.5, 1.4 * Math.sin(j * 0.37 + r() * 0.4) + gauss(r, 0.3));
          const [x, y] = edgePoint(A, side, t, wob);
          // el tallo ondula apenas en z, pegado a lo que abraza
          const z = Math.max(zLo, z0 + 1.6 * Math.sin(j * 0.29 + ph) + gauss(r, 0.35));
          // donde el borde se apoya en otra cosa (un macetero sobre una tarjeta, el plato
          // bajo la maceta, dos tarjetas pegadas) no hay por dónde pasar con hojas: la
          // guía se detiene si otro sólido queda a menos de media hoja
          if (insideAny3(x, y, z, others, Math.max(0.5, size * 0.5))) break;
          const birth = Math.min(1, birth0 + (1 - birth0) * 0.75 * u);
          const node = b.node(x, y, parent, birth, width * (1 - 0.55 * u) + 0.25, 0, z);
          pins.push({ node, side, t, off: wob });
          parent = node;

          // las hojas miran hacia afuera del div: a la izquierda del avance si se va
          // en el sentido del reloj, a la derecha si al revés
          if (r() < 0.85) {
            const out = -dir * Math.PI / 2;
            const L = size * range(r, 0.7, 1.3) * (1 - 0.3 * u);
            leaf(node, out + (r() - 0.5) * 1.5, L, birth + 0.04, range(r, 0.12, 0.5));
            if (o.blossoms && r() < o.blossoms) blossom(node, side, x, y, z, birth);
          }
          if (side === 2 && r() < (o.strands ?? 0.22)) strand(node, x, y, z, birth);
          if ((side === 1 || side === 3) && r() < (o.drape ?? 0)) strand(node, x, y, z, birth);
          if (side === 0 && r() < (o.tendrils ?? 0.08)) tendril(node, x, y, z, birth, dir);
          // tejer: pasar por detrás de la tarjeta que flota, al borde de enfrente
          if (weaves > 0 && j > 3 && j < n - 2 && r() < weaves * step / 300) weave(node, side, t, z, birth, dir, length * (1 - u));
        }
        return parent;
      };

      // una guía que cuelga: sale del borde hacia afuera, cae, y la punta se levanta hacia
      // la luz (una S suave, como la guía de un pothos); se corta si topa con otro div. En z se
      // separa de lo que abraza al salir y después cuelga a plomo: unas guías quedan más
      // adelante que otras, y una que cae detrás de una tarjeta que flota pasa por su hueco
      const strand = (from: number, x: number, y: number, z: number, birth0: number) => {
        const len = (o.strandLength ?? 70) * range(r, 0.35, 1.3);
        const n = Math.max(2, Math.round(len / step));
        // hacia afuera del div en los costados; en el borde de abajo, a cualquier lado
        const cx = A.x + A.w / 2;
        const sgn = Math.abs(x - cx) > A.w / 2 - 1 ? Math.sign(x - cx) : r() < 0.5 ? -1 : 1;
        const kick = range(r, 0.25, 0.7), tip = range(r, 0.15, 0.55) * Math.min(1, len / 60);
        const zs = z, dz = (o.depth ?? 0.25) * len * range(r, -0.35, 1);
        // una tarjeta que flota más abajo, en la columna por la que cae: la guía se queda en el
        // hueco de atrás (con lugar para sus hojas) y reaparece bajo ella
        let cap = Infinity;
        for (const s of floatingAll)
          if (x > s.x - 40 && x < s.x + s.w + 40 && s.y > y && s.y < y + len && s.back! - 4 - size * 0.6 > zLo) cap = Math.min(cap, s.back! - 4 - size * 0.6);
        let parent = from, wob = 0;
        for (let j = 1; j <= n; j++) {
          const u = j / n;
          // colgando, la vertical es hacia abajo: lo que se aparta de ella es la S
          const t = Math.max(0, (u - 0.65) / 0.35);
          wob += gauss(r, 0.03);
          const ang = Math.PI / 2 - sgn * (kick * Math.exp(-u / 0.18) + tip * t * t * (3 - 2 * t)) + wob;
          // el paso en z sale del largo del tramo: la guía no se estira
          const nz = Math.max(zLo, Math.min(cap, zs + dz * (1 - Math.exp(-u / 0.3))));
          const ez = nz - z, h = Math.sqrt(Math.max(0, step * step - ez * ez));
          const nx = x + Math.cos(ang) * h, ny = y + Math.sin(ang) * h;
          if (segmentHitsAny3(x, y, z, nx, ny, nz, ctx.solids, 1.5)) break;
          const birth = Math.min(1, birth0 + 0.25 * u);
          parent = b.node(nx, ny, parent, birth, 0.75 * (1 - 0.6 * u) + 0.2, 0, nz);
          x = nx; y = ny; z = nz;
          if (o.flower && o.blossoms && j > 2 && r() < o.blossoms * 0.3) blossom(parent, 2, x, y, z, birth);
          if (r() < 0.8 && !insideAny(x, y, floatingAll, -size * 0.3)) {
            // las hojas de la guía, alternas, con la cara hacia afuera y la punta hacia abajo; hasta
            // la punta (más chicas, pero no migas: con 5 px la guía se leía como un alambre pelado)
            const L = size * range(r, 0.72, 1.05) * (1 - 0.25 * u);
            leaf(parent, (j % 2 ? 1 : -1) * range(r, 0.6, 1.3), L, birth + 0.04, range(r, 0.25, 0.7));
          }
        }
      };

      // un zarcillo: una hélice corta que se enrosca hacia arriba, a la derecha (la mano del
      // 92 % de las volubles, Edwards y otros 2007)
      const tendril = (from: number, x: number, y: number, z: number, birth0: number, dir: number) => {
        // con y hacia arriba, c + (R·sin a, P·a/2π, R·cos a): en a = 0 pasa por delante
        const R = range(r, 1.6, 2.6), pitch = range(r, 2.2, 3.2), lean = dir * 0.35;
        const cx = x, cy = y, cz = z + 1.2 - R;
        let parent = from;
        for (let j = 1; j <= 8; j++) {
          const a = j * 0.85;
          const nx = cx + R * Math.sin(a) + lean * j, ny = cy - (pitch * a) / (2 * Math.PI) - j * 0.6;
          const nz = Math.max(zLo, cz + R * Math.cos(a));
          if (segmentHitsAny3(x, y, z, nx, ny, nz, ctx.solids, 1)) break;
          parent = b.node(nx, ny, parent, Math.min(1, birth0 + 0.05 * j), 0.35, 0, nz);
          x = nx; y = ny; z = nz;
        }
      };

      /**
       * Tejer una tarjeta que flota: desde el nodo `from` del borde `side`, el tallo da la vuelta
       * al canto (baja en z por fuera), cruza por el hueco de atrás hasta el borde de enfrente
       * (oculto: ahí lo tapa la tarjeta), vuelve a dar la vuelta y sigue por ese borde. Todo
       * clavado en proporción, como el resto del tallo; lo de atrás va sin hojas (la tarjeta le
       * quita la luz), y en los cantos asoman algunas.
       */
      const weave = (from: number, side: Side, t: number, z: number, birth: number, _dir: number, left: number) => {
        const opp = ((side + 2) % 4) as Side;
        const span = side % 2 === 0 ? H : W;
        const zc = Math.max(1.6, Math.min(back - 4, back * range(r, 0.35, 0.6)));
        if (zc >= back - 2) return;
        const out = Math.atan2(SIDE_NORMAL[side][1], SIDE_NORMAL[side][0]);
        let parent = from, bb = birth;
        // la vuelta al canto: de z hasta el hueco, por fuera del borde
        const turn = (sd: Side, tt: number, za: number, zb: number, dirOut: number) => {
          const m = Math.max(1, Math.ceil(Math.abs(zb - za) / 6));
          const [x, y] = edgePoint(A, sd, tt, gap + 0.5);
          for (let q = 1; q <= m; q++) {
            bb = Math.min(1, bb + 0.01);
            parent = b.node(x, y, parent, bb, 0.85, 0, za + ((zb - za) * q) / m);
            pins.push({ node: parent, side: sd, t: tt, off: gap + 0.5 });
            if (r() < 0.6) leaf(parent, dirOut + gauss(r, 0.5), size * range(r, 0.7, 1.1), bb + 0.04, range(r, 0.1, 0.6), true);
          }
        };
        turn(side, t, z, zc, out);
        // el cruce, por detrás: un poco en diagonal
        const m = Math.max(2, Math.round(span / step));
        const drift = Math.max(-0.12, Math.min(0.12, gauss(r, 0.06)));
        let tq = t;
        for (let q = 1; q < m; q++) {
          tq = Math.min(0.98, Math.max(0.02, t + (drift * q) / m));
          const [x, y] = edgePoint(A, side, tq, -(span * q) / m);
          bb = Math.min(1, bb + 0.01);
          parent = b.node(x, y, parent, bb, 0.85, 0, Math.max(1.6, zc + 1.2 * Math.sin(q * 0.6)));
          pins.push({ node: parent, side, t: tq, off: -(span * q) / m });
        }
        turn(opp, tq, zc, Math.max(zLo, z0), out + Math.PI);
        // y sigue por el borde de enfrente, hacia cualquier lado
        const len = Math.min(left, total * range(r, 0.15, 0.3));
        if (len > step * 2) runner(parent, toS(opp, tq), r() < 0.5 ? 1 : -1, len, gap, bb, 0.9);
      };

      const weaves = back >= 12 ? (o.weave ?? 1) : 0;
      if (o.direction) runner(root, s0, o.direction, total, gap, 0, 1.2, weaves);
      else {
        runner(root, s0, 1, total * 0.6, gap, 0, 1.2, weaves);
        runner(root, s0, -1, total * 0.4, gap, 0.1, 1.1, weaves);
      }
      // guías secundarias, un poco más afuera: le dan cuerpo
      const extra = Math.round(total / 220);
      for (let k = 0; k < extra; k++) {
        const s = s0 + (r() - 0.3) * total * 0.6;
        const [sd, t] = toPin(s);
        const [x, y] = edgePoint(A, sd, t, gap + 4);
        const start = b.node(x, y, -1, 0.3, 0.8, 0, Math.max(zLo, z0 + range(r, -1, 2.5)));
        pins.push({ node: start, side: sd, t, off: gap + 4 });
        runner(start, s, r() < 0.5 ? 1 : -1, total * range(r, 0.12, 0.25), gap + 4 + r() * 3, 0.3, 0.8);
      }
      return { skeleton: b.build({ radius: "given" }), pins };
    },
  };
}
