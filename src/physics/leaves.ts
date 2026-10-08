/* Las hojas: las que cuelgan de una rama y las que caen.
 *
 * Una hoja colgada es un oscilador de un grado de libertad, como un segmento: su ángulo
 * respecto de la rama. Aletea más rápido que la rama y con su propia turbulencia, así
 * que dos hojas vecinas no se mueven en fase. Si la punta entra en un div, la hoja se
 * gira hasta quedar apoyada en el borde: eso es lo que se ve como "la hoja choca".
 *
 * Una hoja que cae es un cuerpo libre con el aleteo de una hoja de verdad: baja
 * meciéndose de lado a lado, y aterriza. Si aterriza sobre un div, queda en coordenadas
 * de ese div, y si el div se mueve, la hoja se va con él. Si el div desaparece o el
 * viento la empuja por el borde, vuelve a caer.
 */

import { type Box, type Circle, PUSHED, penetration, pushOut, wrapAngle } from "../core/geom";
import type { Rng } from "../core/rng";
import type { Solid, Tracked } from "../dom";
import type { LeafGeom } from "../leaves/build";
import type { LeafSet } from "../skeleton";
import type { BendModel } from "./bend";
import type { Wind } from "./wind";

export interface LeafParams {
  /** Cuánto gira una hoja con viento unitario, en radianes. */
  flutter: number;
  /** Frecuencia del aleteo, rad/s. */
  frequency: number;
  damping: number;
  /** Probabilidad por segundo de que una hoja se suelte con viento unitario. */
  shed: number;
  /** Segundos que tarda en volver a crecer una hoja caída. 0 = no vuelve. */
  regrow: number;
}

export const DEFAULT_LEAF: LeafParams = { flutter: 0.5, frequency: 9, damping: 0.18, shed: 0, regrow: 0 };

export class LeafModel {
  readonly set: LeafSet;
  /** La geometría y el verde de cada hoja: los pone la planta al crecer. */
  geoms: LeafGeom[] = [];
  colors: string[] = [];
  /** Ángulo absoluto actual de cada hoja (para dibujarla). */
  readonly angle: Float32Array;
  readonly phi: Float32Array;
  readonly vel: Float32Array;
  readonly omega: Float32Array;
  /** Cuánto la mueve el viento: una hoja grande pesa y aletea menos. */
  readonly gain: Float32Array;
  /**
   * Escala del ancho en este cuadro: el giro de la hoja en torno a su nervio. Cerca de
   * cero se ve de canto; negativa, se ve el envés.
   */
  readonly ws: Float32Array;
  /** 1 si en este cuadro se ve el envés: la hoja giró más de 90° sobre su nervio. */
  readonly under: Uint8Array;
  /** Giro propio de cada hoja, el giro de este cuadro y si está espejada (eso no es el envés: es otra forma). */
  readonly roll0: Float32Array;
  readonly roll: Float32Array;
  readonly flip: Int8Array;
  /** 1 colgada, 0 caída. */
  readonly attached: Uint8Array;
  /** Tiempo en que (re)apareció: para la animación de crecer. */
  readonly bornAt: Float32Array;
  readonly regrowAt: Float32Array;
  private tmp = new Float32Array(2);

  constructor(set: LeafSet, public params: LeafParams, r: Rng, roll = 0.5) {
    const n = set.count;
    this.set = set;
    this.angle = new Float32Array(n);
    this.phi = new Float32Array(n);
    this.vel = new Float32Array(n);
    this.omega = new Float32Array(n);
    this.gain = new Float32Array(n);
    this.ws = new Float32Array(n);
    this.roll0 = new Float32Array(n);
    this.roll = new Float32Array(n);
    this.under = new Uint8Array(n);
    this.flip = new Int8Array(n);
    this.attached = new Uint8Array(n).fill(1);
    this.bornAt = new Float32Array(n).fill(-1e9);
    this.regrowAt = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const L = Math.max(6, set.length[i]);
      // una vara más larga oscila más lento: la frecuencia va con la raíz del largo
      this.omega[i] = params.frequency * (0.75 + 0.5 * r()) * Math.sqrt(10 / L);
      this.gain[i] = Math.min(1.2, Math.max(0.35, Math.sqrt(14 / L)));
      this.roll0[i] = (r() + r() + r() - 1.5) * roll;
      this.flip[i] = r() < 0.5 ? 1 : -1;
      this.ws[i] = this.flip[i] * Math.cos(this.roll0[i]);
    }
  }

  /** Ángulo de la rama en el nodo k (la dirección con que llega a él). */
  static branchAngle(m: BendModel, k: number, up: number): number {
    const p = m.parent[k];
    if (p < 0) return up;
    return Math.atan2(m.y[k] - m.y[p], m.x[k] - m.x[p]);
  }

  step(
    dt: number, time: number, m: BendModel, up: number, wind: Wind, extra: ((x: number, y: number, out: Float32Array) => void) | null,
    boxes: readonly Box[], circles: readonly Circle[], r: Rng, fall: FallingLeaves | null,
    view: readonly [number, number, number, number] | null = null,
  ) {
    const S = this.set, P = this.params, t = this.tmp;
    const n = S.count;
    const level = wind.strength + wind.burst;
    for (let i = 0; i < n; i++) {
      if (!this.attached[i]) {
        if (P.regrow > 0 && time >= this.regrowAt[i]) {
          this.attached[i] = 1; this.bornAt[i] = time; this.phi[i] = 0; this.vel[i] = 0;
        } else continue;
      }
      const k = S.node[i];
      const base = LeafModel.branchAngle(m, k, up) + S.angle[i];
      let a = base + this.phi[i];
      const bx = m.x[k], by = m.y[k];

      // integración: una hoja fuera de la ventana no aletea (en una secuoya de 2.400 px son
      // miles, y el aleteo de las que no se ven costaba ~1,7 ms por cuadro); sigue a su rama
      // y no entra en un div, así que la penetración no cambia
      if (view && (bx < view[0] || bx > view[2] || by < view[1] || by > view[3])) {
        const na = this.resolve(i, bx, by, a, this.ws[i] || this.flip[i], boxes, circles);
        if (na !== a) { this.phi[i] = wrapAngle(na - base); this.vel[i] = 0; a = na; }
        this.angle[i] = a;
        continue;
      }

      wind.at(bx, by, t);
      let fx = t[0], fy = t[1];
      if (extra) { t[0] = 0; t[1] = 0; extra(bx, by, t); fx += t[0]; fy += t[1]; }
      const dx = Math.cos(a), dy = Math.sin(a);
      const u = dx * fy - dy * fx;
      const turb = wind.flutter(i) * level * 0.6;
      const w = this.omega[i];
      const acc = w * w * (P.flutter * this.gain[i] * (u + turb) - this.phi[i]) - 2 * P.damping * w * this.vel[i];
      this.vel[i] += acc * dt;
      this.phi[i] += this.vel[i] * dt;
      if (this.phi[i] > 1.3) { this.phi[i] = 1.3; this.vel[i] = 0; } else if (this.phi[i] < -1.3) { this.phi[i] = -1.3; this.vel[i] = 0; }
      a = base + this.phi[i];

      // la hoja se tuerce con el viento: a ratos se ve de canto, a ratos el envés
      const roll = this.roll0[i] + 0.5 * this.phi[i] + 0.45 * this.gain[i] * wind.flutter(i + 7.3) * level;
      const cr = Math.cos(roll);
      this.roll[i] = roll;
      this.under[i] = cr < 0 ? 1 : 0;
      const ws = this.flip[i] * Math.max(0.08, Math.abs(cr));
      this.ws[i] = ws;

      // la hoja no entra en un div: gira hasta quedar apoyada en el borde
      const na = this.resolve(i, bx, by, a, ws, boxes, circles);
      if (na !== a) {
        this.phi[i] = wrapAngle(na - base);
        this.vel[i] *= -0.25;
        a = base + this.phi[i];
      }
      this.angle[i] = a;

      // soltarse: la probabilidad crece con el cuadrado del viento, como la carga
      if (fall && P.shed > 0) {
        const gust = (fx * fx + fy * fy);
        if (r() < P.shed * gust * dt) this.detach(i, m, fall, time);
      }
    }
  }

  /**
   * El giro más corto, hacia un lado o al otro, que deja libres todas las sondas de la
   * hoja; si ninguno las deja libres (acorralada), el que menos se mete.
   */
  private resolve(i: number, bx: number, by: number, a: number, ws: number, boxes: readonly Box[], circles: readonly Circle[]): number {
    const g = this.geoms[i], L = this.set.length[i];
    if (!g || !(boxes.length || circles.length) || !near(bx, by, L * g.reach, boxes, circles)) return a;
    if (blockedLeaf(bx, by, a, L, ws, g.probes, boxes, circles) === 0) return a;
    let least = Infinity, leastA = a;
    for (let q = 1; q <= 26; q++) {
      const d = q * 0.12;
      const p1 = blockedLeaf(bx, by, a + d, L, ws, g.probes, boxes, circles);
      if (p1 === 0) return a + d;
      const p2 = blockedLeaf(bx, by, a - d, L, ws, g.probes, boxes, circles);
      if (p2 === 0) return a - d;
      if (p1 < least) { least = p1; leastA = a + d; }
      if (p2 < least) { least = p2; leastA = a - d; }
    }
    return leastA;
  }

  /**
   * Acomoda las hojas sin simular: su ángulo de reposo y la colisión. Lo usa una planta
   * recién crecida, o una fuera de la ventana que sigue a su ancla: si no, sus hojas
   * quedan con el ángulo que tenían (o ninguno) hasta que la planta vuelve a la vista.
   */
  pose(m: BendModel, up: number, boxes: readonly Box[], circles: readonly Circle[]) {
    const S = this.set;
    for (let i = 0; i < S.count; i++) {
      if (!this.attached[i]) continue;
      const k = S.node[i];
      const base = LeafModel.branchAngle(m, k, up) + S.angle[i];
      if (!this.ws[i]) this.ws[i] = this.flip[i] * Math.max(0.08, Math.abs(Math.cos(this.roll0[i])));
      const a = this.resolve(i, m.x[k], m.y[k], base + this.phi[i], this.ws[i], boxes, circles);
      this.phi[i] = wrapAngle(a - base);
      this.angle[i] = a;
    }
  }

  /** Suelta la hoja i: deja de colgar y pasa a caer, con su forma y su color. */
  detach(i: number, m: BendModel, fall: FallingLeaves, time: number) {
    if (!this.attached[i]) return;
    const S = this.set, k = S.node[i];
    const a = this.angle[i], L = S.length[i];
    const cx = m.x[k] + Math.cos(a) * L * 0.5, cy = m.y[k] + Math.sin(a) * L * 0.5;
    const vx = (m.x[k] - m.px[k]) * 60, vy = (m.y[k] - m.py[k]) * 60;
    fall.spawn(cx, cy, vx, vy, a, L, this.geoms[i] ?? null, this.colors[i] ?? "#888888", this.flip[i], this.roll[i]);
    this.attached[i] = 0;
    this.regrowAt[i] = time + this.params.regrow * (0.7 + 0.6 * Math.random());
  }
}

/** ¿Hay algún sólido a menos de r de (x, y)? Descarta rápido a casi todas las hojas. */
function near(x: number, y: number, r: number, boxes: readonly Box[], circles: readonly Circle[]) {
  for (let k = 0; k < boxes.length; k++) {
    const b = boxes[k];
    const dx = Math.max(b.x - x, 0, x - (b.x + b.w)), dy = Math.max(b.y - y, 0, y - (b.y + b.h));
    if (dx * dx + dy * dy < r * r) return true;
  }
  for (let k = 0; k < circles.length; k++) {
    const C = circles[k];
    if ((x - C.x) ** 2 + (y - C.y) ** 2 < (r + C.r) ** 2) return true;
  }
  return false;
}

/** Cuánto se meten las sondas de la hoja (punta, medio, lo más ancho, el contorno) en algo. 0 = libre. */
function blockedLeaf(bx: number, by: number, a: number, L: number, ws: number, probes: Float32Array, boxes: readonly Box[], circles: readonly Circle[]) {
  const c = Math.cos(a), s = Math.sin(a);
  let sum = 0;
  for (let p = 0; p < probes.length; p += 2) {
    const px = probes[p] * L, py = probes[p + 1] * L * ws;
    const x = bx + px * c - py * s, y = by + px * s + py * c;
    for (let k = 0; k < boxes.length; k++) sum += penetration(x, y, boxes[k], 0.5);
    for (let k = 0; k < circles.length; k++) {
      const C = circles[k];
      const d = C.r - Math.hypot(x - C.x, y - C.y);
      if (d > 0) sum += d;
    }
  }
  return sum;
}

/* ─── las que caen ──────────────────────────────────────────────────────────── */

export interface FallParams {
  /** Velocidad terminal de caída, px/s. */
  fall: number;
  /** Cuánto arrastra el viento a una hoja suelta, px/s por unidad de viento. */
  drift: number;
  /** Amplitud del vaivén lateral, px/s. */
  sway: number;
  /** Segundos que una hoja queda apoyada antes de desvanecerse. */
  linger: number;
  /** Máximo de hojas sueltas a la vez. */
  max: number;
}

export const DEFAULT_FALL: FallParams = { fall: 55, drift: 70, sway: 38, linger: 40, max: 700 };

const FREE = 0, RESTING = 1, DEAD = 2;

export class FallingLeaves {
  count = 0;
  readonly cap: number;
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly vx: Float32Array;
  readonly vy: Float32Array;
  readonly angle: Float32Array;
  readonly len: Float32Array;
  /** La forma y el color con que cayó: la hoja es la misma que colgaba. */
  readonly geom: (LeafGeom | null)[];
  readonly color: string[];
  /** Escala del ancho: al caer la hoja da vueltas sobre su nervio y muestra el envés. */
  readonly ws: Float32Array;
  readonly roll: Float32Array;
  readonly flip: Int8Array;
  readonly spin: Float32Array;
  /** Cuánto se ha secado, de 0 a 1: una hoja apoyada se va poniendo café. */
  readonly dry: Float32Array;
  readonly phase: Float32Array;
  readonly freq: Float32Array;
  readonly tilt: Float32Array;
  /** Cuánto frena el aire a cada hoja: unas caen más rápido que otras. */
  readonly drag: Float32Array;
  readonly state: Uint8Array;
  readonly age: Float32Array;
  readonly alpha: Float32Array;
  /** Sobre qué está apoyada y dónde, relativo a ese elemento. */
  readonly on: (Tracked | null)[];
  readonly glyph: Int32Array;
  /** Con glyph -2 (un macetero): el tramo de borde que la sostiene, relativo al elemento. */
  readonly spanX: Float32Array;
  readonly spanW: Float32Array;
  readonly lx: Float32Array;
  readonly ly: Float32Array;
  /** Apoyada en el piso de la página. */
  readonly floor: Uint8Array;
  private tmp = new Float32Array(2);

  /** `rand` existe para las pruebas: con semilla, una falla se puede repetir. */
  constructor(public params: FallParams, private rand: () => number = Math.random) {
    const c = (this.cap = params.max);
    this.x = new Float32Array(c); this.y = new Float32Array(c);
    this.vx = new Float32Array(c); this.vy = new Float32Array(c);
    this.angle = new Float32Array(c); this.len = new Float32Array(c);
    this.geom = new Array(c).fill(null); this.color = new Array(c).fill("#888888");
    this.ws = new Float32Array(c); this.roll = new Float32Array(c); this.flip = new Int8Array(c); this.spin = new Float32Array(c); this.dry = new Float32Array(c);
    this.phase = new Float32Array(c); this.freq = new Float32Array(c); this.tilt = new Float32Array(c); this.drag = new Float32Array(c);
    this.state = new Uint8Array(c); this.age = new Float32Array(c); this.alpha = new Float32Array(c);
    this.on = new Array(c).fill(null); this.glyph = new Int32Array(c);
    this.spanX = new Float32Array(c); this.spanW = new Float32Array(c);
    this.lx = new Float32Array(c); this.ly = new Float32Array(c); this.floor = new Uint8Array(c);
  }

  spawn(x: number, y: number, vx: number, vy: number, angle: number, len: number, geom: LeafGeom | null, color: string, flip = 1, roll = 0) {
    let i = this.count;
    if (i >= this.cap) {
      // lleno: se recicla la más vieja de las apoyadas, que es la que menos se nota
      i = 0;
      let oldest = -1;
      for (let j = 0; j < this.count; j++) if (this.state[j] === RESTING && this.age[j] > oldest) { oldest = this.age[j]; i = j; }
    } else this.count++;
    this.x[i] = x; this.y[i] = y; this.vx[i] = vx; this.vy[i] = vy;
    this.angle[i] = angle; this.len[i] = len; this.geom[i] = geom; this.color[i] = color;
    const r = this.rand;
    this.flip[i] = flip < 0 ? -1 : 1; this.roll[i] = roll;
    this.ws[i] = this.flip[i] * Math.max(0.08, Math.abs(Math.cos(roll)));
    this.spin[i] = (1.5 + r() * 3) * (r() < 0.5 ? -1 : 1);
    this.dry[i] = 0;
    this.phase[i] = r() * Math.PI * 2;
    this.freq[i] = 2.2 + r() * 1.8;
    this.tilt[i] = (r() - 0.5) * 1.2;
    this.drag[i] = 0.6 + r() * 0.8;
    this.state[i] = FREE; this.age[i] = 0; this.alpha[i] = 1; this.on[i] = null; this.floor[i] = 0;
  }

  step(
    dt: number, wind: Wind, solids: readonly Solid[], circles: readonly Circle[],
    floorY: number | null, pointer: { x: number; y: number; vx: number; vy: number; active: boolean },
  ) {
    const P = this.params, t = this.tmp;
    for (let i = 0; i < this.count; i++) {
      const st = this.state[i];
      if (st === DEAD) continue;
      this.age[i] += dt;
      const rad = Math.max(1.5, this.len[i] * 0.18);

      if (st === RESTING) {
        const ref = this.on[i];
        if (ref) {
          if (!ref.alive || !ref.visible || !ref.solid) { this.release(i); continue; }
          // el soporte: la letra o el elemento, en su posición de este cuadro
          let sx = 0, sw = ref.w;
          const g = this.glyph[i];
          if (g >= 0 && ref.glyphs && g * 4 + 3 < ref.glyphs.length) { sx = ref.glyphs[g * 4]; sw = ref.glyphs[g * 4 + 2]; }
          else if (g === -2) { sx = this.spanX[i]; sw = this.spanW[i]; }
          wind.at(this.x[i], this.y[i], t);
          if (Math.abs(t[0]) > 0.9) this.lx[i] += (t[0] - Math.sign(t[0]) * 0.9) * 30 * dt;
          this.x[i] = ref.x + this.lx[i];
          this.y[i] = ref.y + this.ly[i];
          // arrastrada por el viento puede topar con la letra de al lado, más alta:
          // si la empuja hacia arriba se sube a ella; si de costado, se detiene
          if (pushOut(this.x[i], this.y[i], rad, solids, circles)) {
            const k = PUSHED.k;
            this.x[i] = PUSHED.x; this.y[i] = PUSHED.y;
            if (k >= 0 && PUSHED.axis === 1 && PUSHED.sign < 0) { this.land(i, solids[k]); continue; }
            this.lx[i] = this.x[i] - ref.x; this.ly[i] = this.y[i] - ref.y;
          }
          if (this.lx[i] < sx - 1 || this.lx[i] > sx + sw + 1) { this.release(i); this.vx[i] = t[0] * 20; continue; }
        } else if (this.floor[i] && floorY !== null) {
          this.y[i] = floorY - rad;
        }
        // el puntero las levanta
        if (pointer.active) {
          const dx = this.x[i] - pointer.x, dy = this.y[i] - pointer.y;
          const sp = Math.hypot(pointer.vx, pointer.vy);
          if (dx * dx + dy * dy < 30 * 30 && sp > 120) {
            this.release(i);
            this.vx[i] = pointer.vx * 0.5; this.vy[i] = Math.min(-60, pointer.vy * 0.4 - 80);
            continue;
          }
        }
        this.dry[i] = Math.min(1, this.dry[i] + dt / 30);
        if (this.age[i] > P.linger) {
          this.alpha[i] -= dt / 3;
          if (this.alpha[i] <= 0) this.kill(i);
        }
        continue;
      }

      // libre: se mece mientras cae, el viento la arrastra
      this.phase[i] += this.freq[i] * dt;
      const s = Math.sin(this.phase[i]);
      wind.at(this.x[i], this.y[i], t);
      const tx = t[0] * P.drift + s * P.sway;
      const ty = P.fall * this.drag[i] * (0.55 + 0.45 * Math.abs(Math.cos(this.phase[i]))) + t[1] * P.drift * 0.4;
      const kx = Math.min(1, 1.8 * dt), ky = Math.min(1, 2.5 * dt);
      this.vx[i] += (tx - this.vx[i]) * kx;
      this.vy[i] += (ty - this.vy[i]) * ky;
      if (pointer.active) {
        const dx = this.x[i] - pointer.x, dy = this.y[i] - pointer.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 60 * 60) { const f = (1 - Math.sqrt(d2) / 60) * 4 * dt; this.vx[i] += pointer.vx * f; this.vy[i] += pointer.vy * f; }
      }
      this.x[i] += this.vx[i] * dt;
      this.y[i] += this.vy[i] * dt;
      const target = this.tilt[i] + 0.65 * Math.sin(this.phase[i] + 0.7);
      this.angle[i] += wrapAngle(target - this.angle[i]) * Math.min(1, 5 * dt);
      // gira sobre su nervio mientras cae: muestra el haz, el canto, el envés
      this.roll[i] += this.spin[i] * dt;
      this.ws[i] = this.flip[i] * Math.max(0.08, Math.abs(Math.cos(this.roll[i])));

      if (pushOut(this.x[i], this.y[i], rad, solids, circles)) {
        const k = PUSHED.k;
        this.x[i] = PUSHED.x; this.y[i] = PUSHED.y;
        if (k >= 0 && PUSHED.axis === 1 && PUSHED.sign < 0 && this.vy[i] >= 0) {
          this.land(i, solids[k]);
        } else if (PUSHED.axis === 0) {
          this.vx[i] = PUSHED.sign * Math.abs(this.vx[i]) * 0.3;
        } else if (PUSHED.axis === 1 && PUSHED.sign > 0) {
          this.vy[i] = Math.abs(this.vy[i]) * 0.2;
        }
      }
      if (floorY !== null && this.y[i] > floorY - rad) {
        this.y[i] = floorY - rad;
        this.state[i] = RESTING; this.floor[i] = 1; this.age[i] = 0;
        this.angle[i] = this.flat(this.angle[i]);
        this.ws[i] = this.lying(i);
      }
      if (this.age[i] > 120 || this.y[i] > 1e6) this.kill(i);
    }
    this.compact();
  }

  private land(i: number, s: Solid) {
    this.state[i] = RESTING;
    this.on[i] = s.ref;
    this.glyph[i] = s.glyph;
    if (s.span) { this.spanX[i] = s.span[0]; this.spanW[i] = s.span[1]; }
    this.lx[i] = this.x[i] - s.ref.x;
    this.ly[i] = this.y[i] - s.ref.y;
    this.vx[i] = 0; this.vy[i] = 0; this.age[i] = 0;
    this.angle[i] = this.flat(this.angle[i]);
    this.ws[i] = this.lying(i);
  }

  /** Echada sobre una superficie y vista un poco desde arriba: angosta, de haz o de envés. */
  private lying(i: number) {
    const m = 0.28 + this.rand() * 0.25;
    this.roll[i] = Math.acos(this.rand() < 0.3 ? -m : m);
    return this.flip[i] * m;
  }

  /** Si se ve el envés. */
  isUnder(i: number) {
    return Math.cos(this.roll[i]) < 0;
  }

  /** Echada: el ángulo plano más cercano, con un poco de desorden. */
  private flat(a: number) {
    const f = Math.abs(wrapAngle(a)) < Math.PI / 2 ? 0 : Math.PI;
    return f + (this.rand() - 0.5) * 0.25;
  }

  private release(i: number) {
    this.state[i] = FREE; this.on[i] = null; this.floor[i] = 0; this.age[i] = 0;
    this.vx[i] = 0; this.vy[i] = 0;
  }

  private kill(i: number) {
    this.state[i] = DEAD; this.on[i] = null;
  }

  isResting(i: number) {
    return this.state[i] === RESTING;
  }

  isDead(i: number) {
    return this.state[i] === DEAD;
  }

  /** Saca las muertas, para que el recorrido no crezca para siempre. */
  private compact() {
    let w = 0;
    for (let r = 0; r < this.count; r++) {
      if (this.state[r] === DEAD) continue;
      if (w !== r) this.move(r, w);
      w++;
    }
    for (let k = w; k < this.count; k++) { this.on[k] = null; this.geom[k] = null; }
    this.count = w;
  }

  private move(a: number, b: number) {
    const arrs = [this.x, this.y, this.vx, this.vy, this.angle, this.len, this.ws, this.roll, this.flip, this.spin, this.dry, this.phase,
      this.freq, this.tilt, this.drag, this.state, this.age, this.alpha, this.glyph, this.spanX, this.spanW, this.lx, this.ly, this.floor] as const;
    for (const A of arrs) A[b] = A[a];
    this.on[b] = this.on[a];
    this.geom[b] = this.geom[a];
    this.color[b] = this.color[a];
  }
}
