/* Las hojas: las que cuelgan de una rama y las que caen.
 *
 * Una hoja colgada tiene una orientación en 3D: hacia dónde apunta su punta (`tip`) y hacia
 * dónde mira su haz (`normal`). La de reposo la da la especie (o, si no la da, la hoja queda en
 * el plano de su planta, como en 2D); la de cada cuadro es esa, llevada por el giro del nodo
 * del que cuelga (el cuaternión del doblado), torcida sobre su nervio por el viento y girada
 * por su aleteo. El aleteo es un oscilador de un grado de libertad, como un segmento: un giro
 * alrededor de z, el eje de quien mira, que es el que se ve y el que la saca de un div. Aletea
 * más rápido que la rama y con su propia turbulencia, así que dos hojas vecinas no se mueven
 * en fase. Si alguna sonda de la hoja (en 3D) entra en un sólido, la hoja gira hasta quedar
 * apoyada en el borde: eso es lo que se ve como "la hoja choca".
 *
 * Una hoja que cae es un cuerpo libre en 3D: aletea de lado a lado o da tumbos mientras baja,
 * en un plano vertical que gira lento, y aterriza en la cara de arriba de un sólido. Si
 * aterriza sobre un div, queda en coordenadas de ese div, y si el div se mueve, la hoja se va
 * con él. Si el div desaparece o el viento la empuja por el borde, vuelve a caer.
 *
 * Para el dibujo 2D cada hoja trae además su proyección: `angle` (el de la punta en la
 * página), `fore` (cuánto se acorta el largo) y `ws` (el ancho aparente, con el signo del
 * espejo), y `under` si se ve el envés.
 */

import { type Box, type Circle, PUSHED3, penetration3, pushOut3, wrapAngle } from "../core/geom";
import { quatRotate } from "../core/quat";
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

/** Lo menos que se ve el ancho de una hoja de canto: un filo, no nada. */
const EDGE = 0.08;

export class LeafModel {
  readonly set: LeafSet;
  /** La geometría y el verde de cada hoja: los pone la planta al crecer. */
  geoms: LeafGeom[] = [];
  colors: string[] = [];
  /** Ángulo de la punta proyectada en la página, en este cuadro (para el dibujo 2D). */
  readonly angle: Float32Array;
  /** El aleteo: giro alrededor de z desde el reposo, y su velocidad. */
  readonly phi: Float32Array;
  readonly vel: Float32Array;
  readonly omega: Float32Array;
  /** Cuánto la mueve el viento: una hoja grande pesa y aletea menos. */
  readonly gain: Float32Array;
  /**
   * Ancho aparente en la página, con el signo del espejo: cerca de cero se ve de canto. Lo
   * que el dibujo 2D multiplica por el ancho de la hoja.
   */
  readonly ws: Float32Array;
  /** Largo aparente: 1 de costado, menos cuando la punta viene hacia quien mira o se aleja. */
  readonly fore: Float32Array;
  /** 1 si en este cuadro se ve el envés: la normal del haz mira hacia la pared. */
  readonly under: Uint8Array;
  /** Giro propio sobre el nervio, el de este cuadro y si está espejada (eso no es el envés: es otra forma). */
  readonly roll0: Float32Array;
  readonly roll: Float32Array;
  readonly flip: Int8Array;
  /**
   * −1 si la hoja quedó volteada en z (su inclinación hacia quien mira, hacia la pared): lo que
   * hace una hoja acorralada detrás de una tarjeta que flota, donde girar en la página no la
   * saca. 1, como creció.
   */
  readonly tuck: Int8Array;
  /**
   * Cuánto de su largo muestra la hoja: 1, entera. Menos si quedó acorralada sin salida (ni
   * girando en la página ni volteada en z: una hoja cuyo nodo quedó a 1 px de una letra, junto a
   * la que no cabe a ningún giro). Se encoge lo justo para no entrar, al instante, y vuelve a
   * abrirse de a poco cuando hay lugar. Los dos dibujos y `penetration()` la leen.
   */
  readonly shown: Float32Array;
  /** Orientación de reposo (de a tres): punta y normal del haz. La arma `rest()`. */
  readonly tip0: Float32Array;
  readonly normal0: Float32Array;
  /** Orientación de este cuadro (de a tres), en el mundo: lo que el renderizador 3D dibuja. */
  readonly tip: Float32Array;
  readonly normal: Float32Array;
  /** 1 colgada, 0 caída. */
  readonly attached: Uint8Array;
  /** 1 si en este cuadro la hoja tocaba algo y la colisión la giró. */
  readonly contact: Uint8Array;
  /**
   * Dónde quedó asentada: el aleteo hacia el que tira su resorte, además del viento. Una hoja que
   * se apoya en el suelo o en un div se acomoda ahí (el resorte deja de empujarla contra él) y,
   * cuando queda libre, vuelve de a poco a su reposo. Sin esto el resorte la metía en el suelo
   * en cada cuadro, la colisión la sacaba de un salto y la hoja tiritaba (informes/2026-10-11-arboles/).
   */
  readonly seat: Float32Array;
  /** Hacia qué lado la sacó la colisión la última vez: se prueba primero, para que no salte de un lado al otro. */
  private side: Int8Array;
  /** Tiempo en que (re)apareció: para la animación de crecer. */
  readonly bornAt: Float32Array;
  readonly regrowAt: Float32Array;
  private ready = false;
  /** La proyección 2D quedó vieja: la orientación cambió desde la última vez. */
  private dirty = true;
  private tmp = new Float32Array(3);
  /** La orientación sin el aleteo, de la hoja que se está resolviendo: punta y ancho. */
  private bt = new Float32Array(3);
  private bw = new Float32Array(3);

  constructor(set: LeafSet, public params: LeafParams, r: Rng, roll = 0.5) {
    const n = set.count;
    this.set = set;
    this.angle = new Float32Array(n);
    this.phi = new Float32Array(n);
    this.vel = new Float32Array(n);
    this.omega = new Float32Array(n);
    this.gain = new Float32Array(n);
    this.ws = new Float32Array(n);
    this.fore = new Float32Array(n).fill(1);
    this.roll0 = new Float32Array(n);
    this.roll = new Float32Array(n);
    this.under = new Uint8Array(n);
    this.flip = new Int8Array(n);
    this.tuck = new Int8Array(n).fill(1);
    this.shown = new Float32Array(n).fill(1);
    this.tip0 = new Float32Array(n * 3);
    this.normal0 = new Float32Array(n * 3);
    this.tip = new Float32Array(n * 3);
    this.normal = new Float32Array(n * 3);
    this.attached = new Uint8Array(n).fill(1);
    this.contact = new Uint8Array(n);
    this.seat = new Float32Array(n);
    this.side = new Int8Array(n);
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

  /** Ángulo de la rama en el nodo k (la dirección con que llega a él), proyectado en la página. */
  static branchAngle(m: BendModel, k: number, up: number): number {
    const p = m.parent[k];
    if (p < 0) return up;
    return Math.atan2(m.y[k] - m.y[p], m.x[k] - m.x[p]);
  }

  /**
   * La orientación de reposo de cada hoja. La que trae el esqueleto, si la trae; si no, la de
   * 2D: en el plano de la página, girada `angle` respecto de la dirección de reposo de su
   * rama, con el haz hacia quien mira torcido `roll0` sobre el nervio. Se arma una vez, después
   * de que la planta decidió el espejo de cada hoja (`dressLeaves`).
   */
  rest(m: BendModel, up: number) {
    if (this.ready) return;
    this.ready = true;
    const S = this.set, T = m.restT;
    for (let i = 0; i < S.count; i++) {
      const i3 = i * 3;
      if (!Number.isNaN(S.tip[i3])) {
        for (let k = 0; k < 3; k++) { this.tip0[i3 + k] = S.tip[i3 + k]; this.normal0[i3 + k] = S.normal[i3 + k]; }
        this.press(i, m.z[S.node[i]]);
        continue;
      }
      const k = S.node[i];
      const tx = T[k * 3], ty = T[k * 3 + 1];
      const b = m.parent[k] < 0 || tx * tx + ty * ty < 1e-6 ? up : Math.atan2(ty, tx);
      const a = b + S.angle[i], c = Math.cos(a), s = Math.sin(a), r0 = this.roll0[i];
      this.tip0[i3] = c; this.tip0[i3 + 1] = s; this.tip0[i3 + 2] = 0;
      // n = cos(roll)·z − sin(roll)·perp: la hoja girada sobre su nervio, como el ancho de 2D
      this.normal0[i3] = Math.sin(r0) * s; this.normal0[i3 + 1] = -Math.sin(r0) * c; this.normal0[i3 + 2] = Math.cos(r0);
    }
  }

  /**
   * Una hoja cuyo reposo la mete detrás de la pared (una pinna de una fronda que se va hacia
   * ella, una hoja de hiedra pegada al muro e inclinada: hasta 6 px) se aplasta contra ella. Se
   * achica la z de su punta y de su ancho hasta que quede delante: en la página se ve igual, y
   * es lo que hace una hoja real que topa con un muro.
   */
  private press(i: number, z0: number) {
    const g = this.geoms[i];
    if (g) squash(this.tip0, this.normal0, i * 3, this.flip[i] || 1, g.probes, this.set.length[i], z0);
  }

  /**
   * La orientación de la hoja i en este cuadro, antes del aleteo: la de reposo llevada por el
   * giro de su nodo y torcida `twist` sobre el nervio. Deja la punta en `bt` y el eje del ancho
   * (flip · normal × punta) en `bw`; la normal, en `normal`.
   */
  private orient(i: number, m: BendModel, twist: number) {
    const k = this.set.node[i], i3 = i * 3, t = this.bt, n = this.tmp;
    quatRotate(m.q, k * 4, this.tip0[i3], this.tip0[i3 + 1], this.tip0[i3 + 2], t);
    quatRotate(m.q, k * 4, this.normal0[i3], this.normal0[i3 + 1], this.normal0[i3 + 2], n);
    if (twist !== 0) {
      // n ⊥ t: girar n alrededor de t es n·cos + (t × n)·sin
      const c = Math.cos(twist), s = Math.sin(twist);
      const cx = t[1] * n[2] - t[2] * n[1], cy = t[2] * n[0] - t[0] * n[2], cz = t[0] * n[1] - t[1] * n[0];
      n[0] = n[0] * c + cx * s; n[1] = n[1] * c + cy * s; n[2] = n[2] * c + cz * s;
    }
    // volteada en z: la punta se refleja en el plano de la pared y la normal se lleva con ella
    // (n' = −M·n, así el ancho w' = M·w y la hoja es el espejo exacto de la de antes)
    if (this.tuck[i] < 0) { t[2] = -t[2]; n[0] = -n[0]; n[1] = -n[1]; }
    // el viento la tuerce sobre su nervio: pegada al muro, un borde se iba detrás de él
    const g = this.geoms[i], bz = m.z[k], L = this.set.length[i];
    if (g && bz < L * g.reach) squash(t, n, 0, this.flip[i] || 1, g.probes, L, bz);
    const f = this.flip[i], w = this.bw;
    w[0] = f * (n[1] * t[2] - n[2] * t[1]); w[1] = f * (n[2] * t[0] - n[0] * t[2]); w[2] = f * (n[0] * t[1] - n[1] * t[0]);
    this.normal[i3] = n[0]; this.normal[i3 + 1] = n[1]; this.normal[i3 + 2] = n[2];
  }

  /** Aplica el aleteo `phi` (giro alrededor de z) y deja la orientación final y su proyección. */
  private settle(i: number, phi: number) {
    const i3 = i * 3, t = this.bt, N = this.normal, c = Math.cos(phi), s = Math.sin(phi);
    this.tip[i3] = t[0] * c - t[1] * s; this.tip[i3 + 1] = t[0] * s + t[1] * c; this.tip[i3 + 2] = t[2];
    const nx = N[i3] * c - N[i3 + 1] * s, ny = N[i3] * s + N[i3 + 1] * c;
    N[i3] = nx; N[i3 + 1] = ny;
    this.dirty = true;
  }

  /**
   * La proyección de cada hoja en la página (`angle`, `fore`, `ws`, `under`), desde su
   * orientación 3D. Solo la usa el dibujo 2D, así que se calcula cuando él la pide y no en
   * cada paso de la física.
   */
  project2D() {
    if (!this.dirty) return;
    this.dirty = false;
    const T = this.tip, N = this.normal;
    for (let i = 0; i < this.set.count; i++) {
      const i3 = i * 3, f = this.flip[i];
      const tx = T[i3], ty = T[i3 + 1], tz = T[i3 + 2], nx = N[i3], ny = N[i3 + 1], nz = N[i3 + 2];
      project(tx, ty, f * (ny * tz - nz * ty), f * (nz * tx - nx * tz), nz, f, this.angle, this.fore, this.ws, this.under, i);
    }
  }

  step(
    dt: number, time: number, m: BendModel, up: number, wind: Wind, extra: ((x: number, y: number, out: Float32Array) => void) | null,
    boxes: readonly Box[], circles: readonly Circle[], r: Rng, fall: FallingLeaves | null,
    view: readonly [number, number, number, number] | null = null,
  ) {
    this.rest(m, up);
    const S = this.set, P = this.params, t = this.tmp;
    const n = S.count;
    const level = wind.strength + wind.burst;
    // las hojas de un mismo nodo sienten el mismo viento: se pide una vez por nodo
    let lastK = -1, fx = 0, fy = 0;
    for (let i = 0; i < n; i++) {
      if (!this.attached[i]) {
        if (P.regrow > 0 && time >= this.regrowAt[i]) {
          this.attached[i] = 1; this.bornAt[i] = time; this.phi[i] = 0; this.vel[i] = 0;
        } else continue;
      }
      const k = S.node[i];
      const bx = m.x[k], by = m.y[k], bz = m.z[k];

      // integración: una hoja fuera de la ventana no aletea (en una secuoya de 2.400 px son
      // miles, y el aleteo de las que no se ven costaba ~1,7 ms por cuadro); sigue a su rama
      // y no entra en un div, así que la penetración no cambia
      if (view && (bx < view[0] || bx > view[2] || by < view[1] || by > view[3])) {
        this.orient(i, m, this.roll[i] - this.roll0[i]);
        const na = this.resolve(i, bx, by, bz, this.phi[i], boxes, circles);
        if (na !== this.phi[i]) { this.phi[i] = wrapAngle(na); this.vel[i] = 0; }
        this.settle(i, this.phi[i]);
        continue;
      }

      // la hoja se tuerce con el viento sobre su nervio: a ratos se ve de canto, a ratos el envés
      const roll = this.roll0[i] + 0.5 * this.phi[i] + 0.45 * this.gain[i] * wind.flutter(i + 7.3) * level;
      this.roll[i] = roll;
      this.orient(i, m, roll - this.roll0[i]);

      if (k !== lastK) {
        lastK = k;
        t[0] = 0; t[1] = 0; t[2] = 0;
        wind.at(bx, by, t);
        fx = t[0]; fy = t[1];
        if (extra) { t[0] = 0; t[1] = 0; extra(bx, by, t); fx += t[0]; fy += t[1]; }
      }
      // el torque alrededor de z con la punta (la del paso anterior: no vale un seno y un coseno
      // más): una hoja que apunta a quien mira casi no gira
      const i3 = i * 3, dx = this.tip[i3], dy = this.tip[i3 + 1];
      const u = dx * fy - dy * fx;
      const turb = wind.flutter(i) * level * 0.6;
      const w = this.omega[i];
      const acc = w * w * (P.flutter * this.gain[i] * (u + turb) + this.seat[i] - this.phi[i]) - 2 * P.damping * w * this.vel[i];
      this.vel[i] += acc * dt;
      this.phi[i] += this.vel[i] * dt;
      if (this.phi[i] > 1.3) { this.phi[i] = 1.3; this.vel[i] = 0; } else if (this.phi[i] < -1.3) { this.phi[i] = -1.3; this.vel[i] = 0; }

      // la hoja no entra en un sólido: gira hasta quedar apoyada en el borde
      const na = this.resolve(i, bx, by, bz, this.phi[i], boxes, circles);
      this.contact[i] = na !== this.phi[i] ? 1 : 0;
      if (na !== this.phi[i]) {
        // un choque sin rebote: lo que la llevaba hacia adentro se pierde, y la hoja se asienta
        // donde la dejó el borde
        const d = na - this.phi[i];
        if (this.vel[i] * d < 0) this.vel[i] = 0;
        this.phi[i] = wrapAngle(na);
        // un pelo afuera del borde: así el resorte la deja apoyada sin volver a meterla
        const at = this.phi[i] + Math.sign(d) * 0.015;
        this.seat[i] += (Math.max(-1.3, Math.min(1.3, at)) - this.seat[i]) * Math.min(1, 12 * dt);
      } else if (this.seat[i] !== 0) {
        // libre: vuelve a su reposo en ~1,5 s
        this.seat[i] *= 1 - Math.min(1, dt / 1.5);
        if (Math.abs(this.seat[i]) < 1e-4) this.seat[i] = 0;
      }
      this.settle(i, this.phi[i]);

      // soltarse: la probabilidad crece con el cuadrado del viento, como la carga
      if (fall && P.shed > 0) {
        const gust = (fx * fx + fy * fy);
        if (r() < P.shed * gust * dt) this.detach(i, m, fall, time);
      }
    }
  }

  /**
   * El aleteo más cercano a `phi`, hacia un lado o al otro, que deja libres todas las sondas
   * de la hoja; si ninguno las deja libres (acorralada), el que menos se mete. Usa la
   * orientación que dejó `orient`.
   */
  private resolve(i: number, bx: number, by: number, bz: number, phi: number, boxes: readonly Box[], circles: readonly Circle[]): number {
    const g = this.geoms[i], L = this.set.length[i];
    if (!g || !(boxes.length || circles.length) || !near(bx, by, L * g.reach, boxes, circles)) return this.unfold(i, phi);
    const t = this.bt, w = this.bw;
    if (blockedLeaf(bx, by, bz, phi, L, t, w, g.probes, boxes, circles) === 0) return this.unfold(i, phi);
    let least = Infinity, leastA = phi;
    // primero hacia el lado por donde salió la última vez
    const s0 = this.side[i] || 1;
    for (let q = 1; q <= 26; q++) {
      const d = q * 0.12;
      for (let k = 0; k < 2; k++) {
        const sg = k ? -s0 : s0;
        const p = blockedLeaf(bx, by, bz, phi + sg * d, L, t, w, g.probes, boxes, circles);
        if (p === 0) {
          // el borde, entre el último giro que entraba y este que sale: sin pasarse de largo
          let lo = d - 0.12, hi = d;
          for (let b = 0; b < 6; b++) {
            const mid = (lo + hi) / 2;
            if (blockedLeaf(bx, by, bz, phi + sg * mid, L, t, w, g.probes, boxes, circles) === 0) hi = mid; else lo = mid;
          }
          this.side[i] = sg;
          return this.unfold(i, phi + sg * hi);
        }
        if (p < least) { least = p; leastA = phi + sg * d; }
      }
    }
    // acorralada: el giro que menos se mete, afinado alrededor del mejor de a 0,12 (si no, de un
    // cuadro a otro saltaba de a 0,12 rad entre giros parecidos)
    if (Math.abs(leastA - phi) > 1e-9) {
      let lo = leastA - 0.12, hi = leastA + 0.12;
      for (let b = 0; b < 8; b++) {
        const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3;
        if (blockedLeaf(bx, by, bz, m1, L, t, w, g.probes, boxes, circles) <= blockedLeaf(bx, by, bz, m2, L, t, w, g.probes, boxes, circles)) hi = m2; else lo = m1;
      }
      const a = (lo + hi) / 2, pa = blockedLeaf(bx, by, bz, a, L, t, w, g.probes, boxes, circles);
      if (pa === 0) { this.side[i] = a > phi ? 1 : -1; return this.unfold(i, a); }
      if (pa < least) { least = pa; leastA = a; }
    }
    // acorralada: girar en la página no la saca (una hoja que nace detrás de una tarjeta que
    // flota y se inclina hacia quien mira entra por su cara de atrás a cualquier giro). Volteada
    // en z, hacia la pared, sale; se queda así hasta que vuelva a quedar acorralada
    let bestM = Infinity, bestA = phi;
    for (let q = 0; q <= 26 && bestM > 0; q++) {
      const d = q * 0.12;
      for (const a of q ? [phi + d, phi - d] : [phi]) {
        const p = blockedLeaf(bx, by, bz, a, L, t, w, g.probes, boxes, circles, -1);
        if (p < bestM) { bestM = p; bestA = a; if (p === 0) break; }
      }
    }
    // y que el volteo no la lleve detrás de la pared. Solo se voltea si volteada queda libre: si
    // no, una hoja acorralada contra el suelo se volteaba y se desvolteaba cada pocos cuadros
    // (las dos posturas entraban, y la que menos cambiaba con el viento): se queda como está y
    // se encoge lo justo
    if (bestM > 0 || wallDepth(bz, L, t, w, g.probes, -1) > wallDepth(bz, L, t, w, g.probes, 1) + 0.5) {
      this.shrink(i, bx, by, bz, leastA, L, g.probes, boxes, circles, 1);
      return leastA;
    }
    this.unfold(i, 0);
    this.tuck[i] = -this.tuck[i];
    const N = this.normal, i3 = i * 3;
    t[2] = -t[2]; w[2] = -w[2]; N[i3] = -N[i3]; N[i3 + 1] = -N[i3 + 1];
    return bestA;
  }

  /** La hoja tiene lugar entera: vuelve a abrirse de a poco (en ~0,5 s), si se había encogido. */
  private unfold(i: number, a: number): number {
    if (this.shown[i] < 1) this.shown[i] = Math.min(1, this.shown[i] + 0.035);
    return a;
  }

  /**
   * Acorralada sin salida (a ningún giro ni volteo sus sondas quedan libres): el largo más grande
   * con el que no entra en nada, por bisección. Se encoge al instante y no crece más rápido de lo
   * que `unfold` la abre, para que no titile entre un cuadro y otro.
   */
  private shrink(
    i: number, bx: number, by: number, bz: number, a: number, L: number, probes: Float32Array,
    boxes: readonly Box[], circles: readonly Circle[], zs: number,
  ) {
    const t = this.bt, w = this.bw;
    let lo = 0, hi = 1;
    for (let q = 0; q < 9; q++) {
      const mid = (lo + hi) / 2;
      if (blockedLeaf(bx, by, bz, a, L * mid, t, w, probes, boxes, circles, zs) === 0) lo = mid; else hi = mid;
    }
    this.shown[i] = Math.min(lo, this.shown[i] + 0.035);
  }

  /**
   * Acomoda las hojas sin simular: su orientación de reposo y la colisión. Lo usa una planta
   * recién crecida, o una fuera de la ventana que sigue a su ancla: si no, sus hojas
   * quedan con el ángulo que tenían (o ninguno) hasta que la planta vuelve a la vista.
   */
  pose(m: BendModel, up: number, boxes: readonly Box[], circles: readonly Circle[]) {
    this.rest(m, up);
    const S = this.set;
    for (let i = 0; i < S.count; i++) {
      if (!this.attached[i]) continue;
      const k = S.node[i];
      this.orient(i, m, this.roll[i] ? this.roll[i] - this.roll0[i] : 0);
      this.phi[i] = wrapAngle(this.resolve(i, m.x[k], m.y[k], m.z[k], this.phi[i], boxes, circles));
      this.settle(i, this.phi[i]);
    }
  }

  /**
   * Las sondas de la hoja i en este cuadro, en 3D: la punta, el medio, lo más ancho de cada
   * lado y, en las grandes, el contorno. Llama a `fn` con cada punto. Para medir la penetración.
   */
  probes(i: number, m: BendModel, fn: (x: number, y: number, z: number) => void) {
    const g = this.geoms[i];
    if (!g) return;
    const k = this.set.node[i], L = this.set.length[i] * this.shown[i], i3 = i * 3, f = this.flip[i];
    const tx = this.tip[i3], ty = this.tip[i3 + 1], tz = this.tip[i3 + 2];
    const nx = this.normal[i3], ny = this.normal[i3 + 1], nz = this.normal[i3 + 2];
    const wx = f * (ny * tz - nz * ty), wy = f * (nz * tx - nx * tz), wz = f * (nx * ty - ny * tx);
    for (let q = 0; q < g.probes.length; q += 2) {
      const a = g.probes[q] * L, b = g.probes[q + 1] * L;
      fn(m.x[k] + a * tx + b * wx, m.y[k] + a * ty + b * wy, m.z[k] + a * tz + b * wz);
    }
  }

  /** Suelta la hoja i: deja de colgar y pasa a caer, con su forma, su color y su orientación. */
  detach(i: number, m: BendModel, fall: FallingLeaves, time: number) {
    if (!this.attached[i]) return;
    const S = this.set, k = S.node[i], L = S.length[i], i3 = i * 3;
    const tx = this.tip[i3], ty = this.tip[i3 + 1], tz = this.tip[i3 + 2];
    const cx = m.x[k] + tx * L * 0.5, cy = m.y[k] + ty * L * 0.5, cz = m.z[k] + tz * L * 0.5;
    const vx = (m.x[k] - m.px[k]) * 60, vy = (m.y[k] - m.py[k]) * 60, vz = (m.z[k] - m.pz[k]) * 60;
    fall.spawn(cx, cy, vx, vy, this.angle[i], L, this.geoms[i] ?? null, this.colors[i] ?? "#888888", this.flip[i], this.roll[i],
      cz, vz, [tx, ty, tz], [this.normal[i3], this.normal[i3 + 1], this.normal[i3 + 2]]);
    this.attached[i] = 0;
    this.regrowAt[i] = time + this.params.regrow * (0.7 + 0.6 * Math.random());
  }
}

/**
 * La proyección de una hoja en la página: el ángulo de su punta, cuánto se acorta y su ancho
 * aparente (con el signo del espejo, como en 2D, y nunca menos que un filo). `nz` decide si se
 * ve el envés.
 */
export function project(
  tx: number, ty: number, wx: number, wy: number, nz: number, flip: number,
  angle: Float32Array, fore: Float32Array, ws: Float32Array, under: Uint8Array, i: number,
) {
  const f = Math.hypot(tx, ty);
  angle[i] = f > 1e-6 ? Math.atan2(ty, tx) : angle[i];
  const fo = Math.max(0.25, f);
  fore[i] = fo;
  // el ancho que se ve: el eje del ancho contra la perpendicular de la punta proyectada
  const pw = f > 1e-6 ? Math.abs(wx * -ty + wy * tx) / f : Math.hypot(wx, wy);
  ws[i] = (flip < 0 ? -1 : 1) * Math.min(1.6, Math.max(EDGE, pw / fo));
  under[i] = nz < 0 ? 1 : 0;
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

/**
 * Cuánto se meten las sondas de la hoja en algo, con el aleteo `phi` (giro alrededor de z de
 * la punta `t` y el ancho `w`). 0 = libre. En 3D: una sonda detrás de una tarjeta que flota
 * no la toca.
 */
function blockedLeaf(
  bx: number, by: number, bz: number, phi: number, L: number, t: Float32Array, w: Float32Array,
  probes: Float32Array, boxes: readonly Box[], circles: readonly Circle[], zs = 1,
) {
  const c = Math.cos(phi), s = Math.sin(phi);
  const tx = t[0] * c - t[1] * s, ty = t[0] * s + t[1] * c, wx = w[0] * c - w[1] * s, wy = w[0] * s + w[1] * c;
  const tz = zs * t[2], wz = zs * w[2];
  let sum = 0;
  for (let p = 0; p < probes.length; p += 2) {
    const a = probes[p] * L, b = probes[p + 1] * L;
    const x = bx + a * tx + b * wx, y = by + a * ty + b * wy, z = bz + a * tz + b * wz;
    for (let k = 0; k < boxes.length; k++) sum += penetration3(x, y, z, boxes[k], 0.5);
    for (let k = 0; k < circles.length; k++) {
      const C = circles[k];
      const d = C.r - Math.hypot(x - C.x, y - C.y);
      if (d > 0) sum += d;
    }
  }
  return sum;
}

/**
 * Si la hoja (punta `t`, normal `n`, desde `o`) con su unión a `z0` de la pared pasa detrás de
 * ella, la aplasta contra el muro: achica la z de la punta y del ancho hasta que quede delante y
 * rehace la normal. En la página se ve casi igual; es lo que hace una hoja que topa con un muro.
 */
function squash(t: Float32Array, n: Float32Array, o: number, f: number, probes: Float32Array, L: number, z0: number) {
  const tx = t[o], ty = t[o + 1], tz = t[o + 2];
  const nx = n[o], ny = n[o + 1], nz = n[o + 2];
  const wx = f * (ny * tz - nz * ty), wy = f * (nz * tx - nx * tz), wz = f * (nx * ty - ny * tx);
  let low = 0;
  for (let p = 0; p < probes.length; p += 2) low = Math.min(low, (probes[p] * tz + probes[p + 1] * wz) * L);
  const room = Math.max(0, z0 - 0.5);
  if (low >= -room) return;
  // la z de la punta y del ancho se multiplican por s (así lo más bajo queda en −room, exacto) y
  // lo que se ve en la página se estira para que sigan unitarios y perpendiculares
  const s = (0.98 * room) / -low;
  const Tz = tz * s, Wz = wz * s;
  let hx = tx, hy = ty, h = Math.hypot(hx, hy);
  // una punta que iba derecho al muro: se tiende hacia donde apuntaba su ancho, girado
  if (h < 1e-4) { hx = -wy; hy = wx; h = Math.hypot(hx, hy) || 1; if (h < 1e-4) { hx = 0; hy = -1; h = 1; } }
  hx /= h; hy /= h;
  const kt = Math.sqrt(Math.max(0, 1 - Tz * Tz));
  const Tx = hx * kt, Ty = hy * kt;
  // el ancho: perpendicular a la punta, con su z ya fija; del lado en que estaba
  const a = kt > 1e-6 ? -(Wz * Tz) / kt : 0;
  const b2 = 1 - Wz * Wz - a * a;
  const sb = (-hy * wx + hx * wy) >= 0 ? 1 : -1;
  const b = sb * Math.sqrt(Math.max(0, b2));
  let Wx = a * hx - b * hy, Wy = a * hy + b * hx;
  const l = Math.hypot(Wx, Wy, Wz) || 1;
  Wx /= l; Wy /= l;
  const WZ = Wz / l;
  t[o] = Tx; t[o + 1] = Ty; t[o + 2] = Tz;
  // w = f·(n × t), así que n = f·(t × w)
  n[o] = f * (Ty * WZ - Tz * Wy); n[o + 1] = f * (Tz * Wx - Tx * WZ); n[o + 2] = f * (Tx * Wy - Ty * Wx);
}

/** Cuánto pasa la hoja detrás de la pared (z < 0), sumado por sonda; con `zs` −1, volteada en z. */
function wallDepth(bz: number, L: number, t: ArrayLike<number>, w: ArrayLike<number>, probes: Float32Array, zs = 1) {
  let sum = 0;
  for (let p = 0; p < probes.length; p += 2) {
    const z = bz + zs * (probes[p] * L * t[2] + probes[p + 1] * L * w[2]);
    if (z < 0) sum -= z;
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
  /** Fracción de hojas que caen dando tumbos en vez de aletear. */
  tumble?: number;
  /** Lo más lejos de la pared que se va una hoja que cae, en px. */
  depth?: number;
}

export const DEFAULT_FALL: FallParams = { fall: 55, drift: 70, sway: 38, linger: 40, max: 700, tumble: 0.35, depth: 260 };

const FREE = 0, RESTING = 1, DEAD = 2;
/** El medio ancho de la lámina de una hoja que cae sin forma, en fracción de su medio largo. */
const BLADE_W = 0.35;
const BLADE = new Float64Array(12);
const NO_CIRCLES: readonly Circle[] = [];

/**
 * Las hojas que caen, en 3D. Cada una baja en un plano vertical de azimut `psi` que gira lento
 * (la precesión de Auguste y otros 2013), de una de dos maneras (Andersen, Pesavento y Wang
 * 2005, referencias/arquitectura-3d.md §9):
 *
 *   · aleteo: va de lado a lado más que hacia abajo, x = (V1/Ω)·sin Ωt; en los extremos casi se
 *     detiene, se inclina y sube un poco, y = −V2·t − (V3/2Ω)·cos 2Ωt; la hoja se mece en el
 *     plano, con el haz casi hacia arriba;
 *   · tumbo: gira sin parar alrededor de su eje largo y deriva en recta, unos 33° bajo la
 *     horizontal.
 *
 * No se integran las ecuaciones de Andersen: sus resultados (las velocidades y los ángulos de
 * su tabla 1) se usan como objetivo de la velocidad, a la que la hoja tiende con el viento
 * sumado. Así la caída es estable y se puede afinar mirando.
 */
export class FallingLeaves {
  count = 0;
  readonly cap: number;
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly z: Float32Array;
  readonly vx: Float32Array;
  readonly vy: Float32Array;
  readonly vz: Float32Array;
  /** Proyección para el dibujo 2D: ángulo de la punta, largo aparente y ancho aparente. */
  readonly angle: Float32Array;
  readonly fore: Float32Array;
  readonly ws: Float32Array;
  readonly under: Uint8Array;
  readonly len: Float32Array;
  /** La forma y el color con que cayó: la hoja es la misma que colgaba. */
  readonly geom: (LeafGeom | null)[];
  readonly color: string[];
  /** Orientación en 3D (de a tres): la punta y la normal del haz. */
  readonly tip: Float32Array;
  readonly normal: Float32Array;
  readonly roll: Float32Array;
  readonly flip: Int8Array;
  /** 1 da tumbos, 0 aletea. */
  readonly mode: Uint8Array;
  /** El plano de la caída (azimut alrededor de la vertical) y cuánto gira por segundo. */
  readonly psi: Float32Array;
  readonly precess: Float32Array;
  /** El rumbo de la punta dentro del plano, y el cabeceo de la hoja. */
  readonly chi: Float32Array;
  readonly pitch: Float32Array;
  /** Cuánto va ladeada sobre el eje del plano. */
  readonly bank: Float32Array;
  /** Cuánto se ha secado, de 0 a 1: una hoja apoyada se va poniendo café. */
  readonly dry: Float32Array;
  readonly phase: Float32Array;
  readonly freq: Float32Array;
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
  private tmp = new Float32Array(3);
  private nb = 0;
  private collect = (x: number, y: number, z: number) => { BLADE[this.nb++] = x; BLADE[this.nb++] = y; BLADE[this.nb++] = z; };

  /** `rand` existe para las pruebas: con semilla, una falla se puede repetir. */
  constructor(public params: FallParams, private rand: () => number = Math.random) {
    const c = (this.cap = params.max);
    const F = () => new Float32Array(c);
    this.x = F(); this.y = F(); this.z = F(); this.vx = F(); this.vy = F(); this.vz = F();
    this.angle = F(); this.fore = F().fill(1); this.ws = F(); this.under = new Uint8Array(c); this.len = F();
    this.geom = new Array(c).fill(null); this.color = new Array(c).fill("#888888");
    this.tip = new Float32Array(c * 3); this.normal = new Float32Array(c * 3);
    this.roll = F(); this.flip = new Int8Array(c); this.mode = new Uint8Array(c);
    this.psi = F(); this.precess = F(); this.chi = F(); this.pitch = F(); this.bank = F();
    this.dry = F(); this.phase = F(); this.freq = F(); this.drag = F();
    this.state = new Uint8Array(c); this.age = F(); this.alpha = F();
    this.on = new Array(c).fill(null); this.glyph = new Int32Array(c);
    this.spanX = F(); this.spanW = F(); this.lx = F(); this.ly = F(); this.floor = new Uint8Array(c);
  }

  /**
   * Una hoja suelta, con su centro en (x, y, z) y su velocidad. Sin orientación 3D (una hoja de
   * 2D), cae con la punta a `angle` en la página y el haz hacia quien mira.
   */
  spawn(
    x: number, y: number, vx: number, vy: number, angle: number, len: number, geom: LeafGeom | null, color: string, flip = 1, roll = 0,
    z = 20, vz = 0, tip?: readonly number[], normal?: readonly number[],
  ) {
    let i = this.count;
    if (i >= this.cap) {
      // lleno: se recicla la más vieja de las apoyadas, que es la que menos se nota
      i = 0;
      let oldest = -1;
      for (let j = 0; j < this.count; j++) if (this.state[j] === RESTING && this.age[j] > oldest) { oldest = this.age[j]; i = j; }
    } else this.count++;
    const r = this.rand, P = this.params;
    this.x[i] = x; this.y[i] = y; this.z[i] = Math.max(z, Math.max(1.5, len * 0.18)); this.vx[i] = vx; this.vy[i] = vy; this.vz[i] = vz;
    this.angle[i] = angle; this.len[i] = len; this.geom[i] = geom; this.color[i] = color;
    this.flip[i] = flip < 0 ? -1 : 1; this.roll[i] = roll;
    const t = tip ?? [Math.cos(angle), Math.sin(angle), 0];
    const n = normal ?? [0, 0, 1];
    for (let k = 0; k < 3; k++) { this.tip[i * 3 + k] = t[k]; this.normal[i * 3 + k] = n[k]; }
    // las largas y angostas giran sobre su eje largo, como una tarjeta; las demás, más a menudo aletean
    const long = geom ? Math.min(1, Math.max(0, (geom.reach ?? 1) - 0.6)) : 0;
    this.mode[i] = r() < (P.tumble ?? 0.35) * (0.6 + long) ? 1 : 0;
    // el plano de la caída: el aleteo va de lado en la página, con algo de profundidad; el
    // tumbo deriva más hacia o desde la pared, con el eje largo de costado, y así se ve girar
    this.psi[i] = this.mode[i]
      ? (r() < 0.5 ? 1 : -1) * (Math.PI / 2 + (r() - 0.5) * 1.2)
      : (r() < 0.5 ? 0 : Math.PI) + (r() - 0.5) * 1.6;
    this.bank[i] = (r() < 0.5 ? 1 : -1) * (0.3 + r() * 0.45);
    this.precess[i] = (0.15 + r() * 0.35) * (r() < 0.5 ? -1 : 1);
    this.chi[i] = this.mode[i] ? Math.PI / 2 : r() * Math.PI * 2;
    this.pitch[i] = 0;
    this.dry[i] = 0;
    this.phase[i] = r() * Math.PI * 2;
    this.freq[i] = this.mode[i] ? 4 + r() * 4 : 2.2 + r() * 1.8;
    this.drag[i] = 0.6 + r() * 0.8;
    this.state[i] = FREE; this.age[i] = 0; this.alpha[i] = 1; this.on[i] = null; this.floor[i] = 0;
    this.project(i);
  }

  step(
    dt: number, wind: Wind, solids: readonly Solid[], circles: readonly Circle[],
    floorY: number | null, pointer: { x: number; y: number; vx: number; vy: number; active: boolean },
  ) {
    const P = this.params, t = this.tmp;
    const zFar = P.depth ?? 260;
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
          t[0] = 0; t[1] = 0; t[2] = 0;
          wind.at(this.x[i], this.y[i], t);
          if (Math.abs(t[0]) > 0.9) this.lx[i] += (t[0] - Math.sign(t[0]) * 0.9) * 30 * dt;
          this.x[i] = ref.x + this.lx[i];
          this.y[i] = ref.y + this.ly[i];
          // arrastrada por el viento puede topar con la letra de al lado, más alta:
          // si la empuja hacia arriba se sube a ella; si de costado, se detiene
          if (pushOut3(this.x[i], this.y[i], this.z[i], rad, solids, circles)) {
            const k = PUSHED3.k;
            this.x[i] = PUSHED3.x; this.y[i] = PUSHED3.y; this.z[i] = PUSHED3.z;
            if (k >= 0 && PUSHED3.axis === 1 && PUSHED3.sign < 0) { this.land(i, solids[k]); continue; }
            this.lx[i] = this.x[i] - ref.x; this.ly[i] = this.y[i] - ref.y;
          }
          if (this.lx[i] < sx - 1 || this.lx[i] > sx + sw + 1) {
            // se suelta por el canto de la letra: echada, su lámina puede quedar metida en esa letra
            // o en la de al lado (entre dos letras hay pocos px), y este cuadro no pasa por clearBlade
            this.release(i); this.vx[i] = t[0] * 20;
            this.clearBlade(i, rad, solids);
            continue;
          }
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

      // libre: aletea o da tumbos en su plano, que gira lento; el viento la arrastra
      this.phase[i] += this.freq[i] * dt;
      this.psi[i] += this.precess[i] * dt;
      const ph = this.phase[i], hx = Math.cos(this.psi[i]), hz = Math.sin(this.psi[i]);
      const V2 = P.fall * this.drag[i];
      let vh: number, vd: number;
      if (this.mode[i]) {
        // tumbo: deriva en recta a ~33° bajo la horizontal mientras gira (con `sway` 0, sin deriva)
        vh = V2 * 1.5 * Math.min(1, P.sway / 38); vd = V2;
        this.pitch[i] = ph;
      } else {
        // aleteo: de lado a lado; en los extremos se frena y sube un poco
        const V1 = P.sway * (1.2 + 0.6 * this.drag[i]);
        vh = V1 * Math.cos(ph);
        // con `sway` 0 no hay vaivén, ni la subida de los extremos
        vd = V2 * (1 - 1.15 * Math.min(1, P.sway / 38) * Math.sin(2 * ph));
        // se inclina hacia donde va a volver: el cabeceo va con el desplazamiento
        this.pitch[i] = -0.75 * Math.sin(ph);
      }
      t[0] = 0; t[1] = 0; t[2] = 0;
      wind.at(this.x[i], this.y[i], t);
      const tx = hx * vh + t[0] * P.drift, tz = hz * vh + t[2] * P.drift * 0.5;
      const ty = vd + t[1] * P.drift * 0.4;
      const kx = Math.min(1, 1.8 * dt), ky = Math.min(1, 2.5 * dt);
      this.vx[i] += (tx - this.vx[i]) * kx;
      this.vy[i] += (ty - this.vy[i]) * ky;
      this.vz[i] += (tz - this.vz[i]) * kx;
      if (pointer.active) {
        const dx = this.x[i] - pointer.x, dy = this.y[i] - pointer.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 60 * 60) { const f = (1 - Math.sqrt(d2) / 60) * 4 * dt; this.vx[i] += pointer.vx * f; this.vy[i] += pointer.vy * f; }
      }
      this.x[i] += this.vx[i] * dt;
      this.y[i] += this.vy[i] * dt;
      this.z[i] += this.vz[i] * dt;
      // entre la pared y lo lejos: si llega a uno de los dos, el plano de la caída se da vuelta
      if (this.z[i] < rad + 1 && this.vz[i] < 0) { this.z[i] = rad + 1; this.vz[i] = -this.vz[i] * 0.3; this.psi[i] = -this.psi[i]; }
      if (this.z[i] > zFar && this.vz[i] > 0) { this.vz[i] = -this.vz[i] * 0.3; this.psi[i] = -this.psi[i]; }
      this.orientFree(i);

      if (pushOut3(this.x[i], this.y[i], this.z[i], rad, solids, circles, rad)) {
        const k = PUSHED3.k;
        this.x[i] = PUSHED3.x; this.y[i] = PUSHED3.y; this.z[i] = PUSHED3.z;
        if (k >= 0 && PUSHED3.axis === 1 && PUSHED3.sign < 0 && this.vy[i] >= 0) {
          this.land(i, solids[k]);
        } else if (PUSHED3.axis === 0) {
          this.vx[i] = PUSHED3.sign * Math.abs(this.vx[i]) * 0.3;
        } else if (PUSHED3.axis === 1 && PUSHED3.sign > 0) {
          this.vy[i] = Math.abs(this.vy[i]) * 0.2;
        } else if (PUSHED3.axis === 2) {
          // entró por delante a una tarjeta que flota y salió hacia atrás (sigue por el hueco), o
          // salió por delante de un macetero
          this.vz[i] = PUSHED3.sign * Math.abs(this.vz[i]) * 0.3;
        }
      }
      if (this.state[i] === FREE) this.clearBlade(i, rad, solids);
      if (floorY !== null && this.y[i] > floorY - rad) {
        this.y[i] = floorY - rad;
        this.state[i] = RESTING; this.floor[i] = 1; this.age[i] = 0;
        this.lie(i);
      }
      if (this.age[i] > 120 || this.y[i] > 1e6) this.kill(i);
    }
    this.compact();
  }

  /**
   * La orientación de una hoja que cae: echada (el haz hacia arriba), con la punta a `chi` del
   * plano de la caída, cabeceando `pitch` alrededor del eje horizontal perpendicular a ese
   * plano. En el tumbo `chi` es 90°: gira sobre su eje largo.
   */
  private orientFree(i: number) {
    // el marco del plano: h horizontal en el plano, U arriba (0, −1, 0), a = horizontal ⊥ h
    const hx = Math.cos(this.psi[i]), hz = Math.sin(this.psi[i]);
    const c = Math.cos(this.chi[i]), s = Math.sin(this.chi[i]);
    // primero se ladea alrededor de h (en el aleteo, cambia con cada vaivén): de frente y sin
    // perspectiva, una hoja echada es un filo; ladeada muestra la cara, como al caer de verdad
    const b = this.bank[i] + (this.mode[i] ? 0 : 0.35 * Math.sin(this.phase[i] * 0.5 + i));
    const cb = Math.cos(b), sb = Math.sin(b);
    // punta y normal en (h, U, a), ladeadas
    let th = c, tu = -s * sb, ta = s * cb;
    let nh = 0, nu = cb, na = sb;
    // después cabecea alrededor de a: (h, U) → (h·cos − U·sin, h·sin + U·cos)
    const p = this.pitch[i], cp = Math.cos(p), sp = Math.sin(p);
    [th, tu] = [th * cp - tu * sp, th * sp + tu * cp];
    [nh, nu] = [nh * cp - nu * sp, nh * sp + nu * cp];
    const i3 = i * 3;
    this.tip[i3] = th * hx - ta * hz; this.tip[i3 + 1] = -tu; this.tip[i3 + 2] = th * hz + ta * hx;
    this.normal[i3] = nh * hx - na * hz; this.normal[i3 + 1] = -nu; this.normal[i3 + 2] = nh * hz + na * hx;
    this.project(i);
  }

  /**
   * Las sondas de la lámina de la hoja i: la punta, la base y los dos bordes, en 3D. El centro
   * solo no alcanza: una hoja de 16 px de canto metía su punta 5 px en una tarjeta, por delante
   * de su texto.
   */
  probes(i: number, fn: (x: number, y: number, z: number) => void) {
    const i3 = i * 3, L = this.len[i], f = this.flip[i];
    const tx = this.tip[i3], ty = this.tip[i3 + 1], tz = this.tip[i3 + 2];
    const nx = this.normal[i3], ny = this.normal[i3 + 1], nz = this.normal[i3 + 2];
    const wx = f * (ny * tz - nz * ty), wy = f * (nz * tx - nx * tz), wz = f * (nx * ty - ny * tx);
    // la base: la hoja suelta se describe por su centro
    const x = this.x[i] - tx * L * 0.5, y = this.y[i] - ty * L * 0.5, z = this.z[i] - tz * L * 0.5;
    fn(x, y, z);
    // las de la hoja que colgaba (en unidades de su largo, desde la base): la punta y lo más
    // ancho de cada lado (las del medio y del contorno no agregan mucho y serían 700 hojas más)
    const g = this.geom[i], P = g?.probes;
    if (P && P.length >= 8) {
      for (let q = 0; q < 8; q += q ? 2 : 4) fn(x + (P[q] * tx + P[q + 1] * wx) * L, y + (P[q] * ty + P[q + 1] * wy) * L, z + (P[q] * tz + P[q + 1] * wz) * L);
      return;
    }
    const wh = L * 0.5 * BLADE_W;
    fn(x + tx * L, y + ty * L, z + tz * L);
    fn(this.x[i] + wx * wh, this.y[i] + wy * wh, this.z[i] + wz * wh);
    fn(this.x[i] - wx * wh, this.y[i] - wy * wh, this.z[i] - wz * wh);
  }

  /**
   * Saca la lámina de una hoja libre de los sólidos y de la pared, moviendo la hoja entera. Si
   * lo que la saca es la cara de arriba de un sólido mientras baja, se apoya en él.
   */
  private clearBlade(i: number, rad: number, solids: readonly Solid[]) {
    const P = BLADE, x0 = this.x[i], y0 = this.y[i], z0 = this.z[i], L = this.len[i];
    // lejos de todo (y de la pared), la lámina tampoco toca nada: casi todas las que caen. El
    // alcance de las sondas desde el centro llega a ~1,1 largos (la punta del genoma pasa de 1
    // con el pecíolo): con un radio de 1 largo, la punta entraba en una letra sin que se viera
    const R = 1.5 * L + 1;
    if (z0 > R && !near(x0, y0, R, solids, NO_CIRCLES)) return;
    this.nb = 0;
    this.probes(i, this.collect);
    // hasta tres pasadas: sacar una sonda de una letra puede meter otra en la de al lado
    let stuck = -1;
    for (let pass = 0; pass < 3; pass++) {
      let moved = false;
      stuck = -1;
      for (let q = 0; q < this.nb; q += 3) {
        // la sonda, ya corrida por lo que movieron las anteriores
        const px = P[q] + this.x[i] - x0, py = P[q + 1] + this.y[i] - y0, pz = P[q + 2] + this.z[i] - z0;
        if (!pushOut3(px, py, pz, 0.5, solids, NO_CIRCLES, 0)) continue;
        moved = true;
        const k = PUSHED3.k;
        this.x[i] += PUSHED3.x - px; this.y[i] += PUSHED3.y - py; this.z[i] += PUSHED3.z - pz;
        if (k < 0) continue;
        stuck = k;
        if (PUSHED3.axis === 1 && PUSHED3.sign < 0 && this.vy[i] >= 0) {
          // apoyada por la punta: se echa sobre la cara de arriba, con el centro donde lo pone el centro
          this.y[i] = solids[k].y - rad;
          this.land(i, solids[k]);
          return;
        }
        if (PUSHED3.axis === 0) this.vx[i] = PUSHED3.sign * Math.abs(this.vx[i]) * 0.3;
        else if (PUSHED3.axis === 1) this.vy[i] = Math.abs(this.vy[i]) * 0.2;
        else this.vz[i] = PUSHED3.sign * Math.abs(this.vz[i]) * 0.3;
      }
      if (!moved) return;
    }
    // sin salida: la lámina es más ancha que el hueco entre dos letras y cada empujón la mete en
    // la de al lado. Se apoya arriba de la última que la empujó, como al caer sobre ella
    // (en el hueco de una tarjeta que flota no: subirla a su cara de arriba sería un salto)
    if (stuck < 0 || ((solids[stuck].back ?? 0) > 0 && solids[stuck].front === undefined)) return;
    const s = solids[stuck];
    this.x[i] = Math.min(Math.max(this.x[i], s.x + 1), s.x + s.w - 1);
    this.y[i] = s.y - rad;
    this.land(i, s);
  }

  /** La proyección de la hoja i en la página, para el dibujo 2D. */
  private project(i: number) {
    const i3 = i * 3, f = this.flip[i];
    const tx = this.tip[i3], ty = this.tip[i3 + 1], tz = this.tip[i3 + 2];
    const nx = this.normal[i3], ny = this.normal[i3 + 1], nz = this.normal[i3 + 2];
    const wx = f * (ny * tz - nz * ty), wy = f * (nz * tx - nx * tz);
    project(tx, ty, wx, wy, nz, f, this.angle, this.fore, this.ws, this.under, i);
  }

  private land(i: number, s: Solid) {
    this.state[i] = RESTING;
    this.on[i] = s.ref;
    this.glyph[i] = s.glyph;
    if (s.span) { this.spanX[i] = s.span[0]; this.spanW[i] = s.span[1]; }
    this.lx[i] = this.x[i] - s.ref.x;
    this.ly[i] = this.y[i] - s.ref.y;
    this.vx[i] = 0; this.vy[i] = 0; this.vz[i] = 0; this.age[i] = 0;
    // sobre una tarjeta que flota, no más adelante que su cara de delante: el prisma le tapa el
    // sol a esa cara, y una hoja echada a 150 px de la pared le ponía su sombra sobre el texto.
    // De frente y sin perspectiva, cambiar z no la mueve en la página
    // sobre un macetero, dentro de su fondo
    const front = s.front !== undefined ? s.front : s.back && s.back > 0 ? s.ref.front ?? s.back : Infinity;
    if (this.z[i] > front) this.z[i] = Math.max((s.back ?? 0) + 0.5, front - 0.5);
    if (s.front !== undefined && s.back && this.z[i] < s.back) this.z[i] = Math.min(s.back + 0.5, front - 0.5);
    this.lie(i);
  }

  /**
   * Echada sobre una superficie. De frente y sin perspectiva, una hoja plana sobre la cara de
   * arriba sería una línea: se apoya algo inclinada hacia quien mira (una hoja real se curva y
   * se apoya en su nervio o en su borde), de haz o, a veces, de envés. La punta queda de lado.
   */
  private lie(i: number) {
    const r = this.rand, i3 = i * 3;
    const m = 0.28 + r() * 0.25, up = r() < 0.3 ? -1 : 1;
    // normal = arriba·cos + z·sin, con sin = m; de envés, al revés
    const ny = -Math.sqrt(1 - m * m) * up, nz = m * up;
    const side = Math.abs(wrapAngle(this.angle[i])) < Math.PI / 2 ? 1 : -1;
    const a = (r() - 0.5) * 0.25, hx = side * Math.cos(a), hz = Math.sin(a) * 0.5;
    // la punta, horizontal y perpendicular a la normal
    const d = hz * nz;
    let tx = hx, ty = -d * ny, tz = hz - d * nz;
    const l = Math.hypot(tx, ty, tz) || 1;
    tx /= l; ty /= l; tz /= l;
    this.tip[i3] = tx; this.tip[i3 + 1] = ty; this.tip[i3 + 2] = tz;
    this.normal[i3] = 0; this.normal[i3 + 1] = ny; this.normal[i3 + 2] = nz;
    this.project(i);
    this.roll[i] = Math.acos(Math.max(-1, Math.min(1, nz)));
  }

  /** Si se ve el envés. */
  isUnder(i: number) {
    return this.under[i] === 1;
  }

  private release(i: number) {
    this.state[i] = FREE; this.on[i] = null; this.floor[i] = 0; this.age[i] = 0;
    this.vx[i] = 0; this.vy[i] = 0; this.vz[i] = 0;
    // en la fase en que baja: una hoja que se suelta no sube
    if (!this.mode[i]) this.phase[i] = Math.PI / 2;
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
    const arrs = [this.x, this.y, this.z, this.vx, this.vy, this.vz, this.angle, this.fore, this.ws, this.under, this.len, this.roll, this.flip,
      this.mode, this.psi, this.precess, this.chi, this.pitch, this.bank, this.dry, this.phase, this.freq, this.drag, this.state, this.age, this.alpha,
      this.glyph, this.spanX, this.spanW, this.lx, this.ly, this.floor] as const;
    for (const A of arrs) A[b] = A[a];
    for (let k = 0; k < 3; k++) { this.tip[b * 3 + k] = this.tip[a * 3 + k]; this.normal[b * 3 + k] = this.normal[a * 3 + k]; }
    this.on[b] = this.on[a];
    this.geom[b] = this.geom[a];
    this.color[b] = this.color[a];
  }
}
