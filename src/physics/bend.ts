/* El doblado: cómo se mueve una planta ya crecida.
 *
 * Cada segmento tiene UN grado de libertad, θ, cuánto giró respecto de su ángulo de
 * reposo relativo al padre. Las posiciones no se integran: se reconstruyen por
 * cinemática directa de raíz a puntas. De ahí salen tres garantías que no hay que
 * pedirle a ningún solver:
 *
 *   · el largo de cada segmento es exacto siempre, porque se construye, no se corrige;
 *   · la forma de reposo se recupera exacta, porque es θ = 0;
 *   · un oscilador de un grado de libertad no bombea energía; su estabilidad es la
 *     condición conocida ω·dt < 2, que se respeta subdividiendo el paso.
 *
 * Esa formulación viene del prototipo de nico/proyectos/shaders. Lo que cambia es
 * cómo entra la fuerza, porque ahí estaba el error. El prototipo convertía la fuerza en
 * torque, lo dividía por una inercia calculada y lo multiplicaba por una "docilidad";
 * nada acotaba la suma de las deflexiones a lo largo de una cadena de cien segmentos, y
 * un golpe la desplazaba 2.287 px sin volver (medido con su propio verificador).
 *
 * Acá cada segmento tiende a un ángulo de equilibrio, c·u, donde u es el empuje que
 * siente (la fuerza media sobre todo lo que cuelga de él, proyectada a su normal) y c
 * su flexibilidad. La flexibilidad sale del grosor y se normaliza para que la suma por
 * el camino más largo valga `bend`: con viento unitario, la punta más dócil gira
 * exactamente `bend` radianes. El parámetro se lee en radianes y la planta no puede
 * enrollarse, cualquiera sea su tamaño o su número de segmentos.
 */

import { type Box, type Circle, PUSHED, pushOut, wrapAngle } from "../core/geom";
import type { Skeleton } from "../skeleton";

export interface BendParams {
  /** Radianes que gira la punta más dócil con viento unitario sostenido. */
  bend: number;
  /** Frecuencia de las ramas más finas, en rad/s. */
  sway: number;
  /** Frecuencia de las más gruesas, en rad/s. Entre una y otra se interpola por grosor. */
  swayTrunk: number;
  /** Amortiguación relativa a la crítica. Menos de 1 oscila; más de 1 vuelve sin rebotar. */
  damping: number;
  /** Flexibilidad ∝ (r_min / r)^exp. Con 2, una rama del doble de grosor es cuatro veces más rígida. */
  stiffness: number;
}

export const DEFAULT_BEND: BendParams = { bend: 0.35, sway: 6, swayTrunk: 1.6, damping: 0.22, stiffness: 2 };

export type ForceFn = (i: number, x: number, y: number, out: Float32Array) => void;

export class BendModel {
  readonly n: number;
  readonly parent: Int32Array;
  readonly pinned: Uint8Array;
  /** Posición actual. Los nodos fijos los mueve quien los ancla, antes de `step`. */
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly px: Float32Array;
  readonly py: Float32Array;
  readonly theta: Float32Array;
  readonly vel: Float32Array;
  readonly omega: Float32Array;
  readonly compliance: Float32Array;
  /** Giro acumulado desde la raíz: lo que rota el vector de reposo de cada nodo. */
  readonly turn: Float32Array;
  private restDX: Float32Array;
  private restDY: Float32Array;
  private restAng: Float32Array;
  private len: Float32Array;
  private nSub: Float32Array;
  private fx: Float32Array;
  private fy: Float32Array;
  private colRad: Float32Array;
  private collides: Uint8Array;
  private maxTheta: Float32Array;
  private tmp = new Float32Array(2);
  params: BendParams;

  constructor(sk: Skeleton, pinned: Uint8Array, params: BendParams) {
    const n = (this.n = sk.count);
    this.params = params;
    this.parent = sk.parent;
    this.pinned = pinned;
    this.x = Float32Array.from(sk.x);
    this.y = Float32Array.from(sk.y);
    this.px = Float32Array.from(sk.x);
    this.py = Float32Array.from(sk.y);
    this.theta = new Float32Array(n);
    this.vel = new Float32Array(n);
    this.omega = new Float32Array(n);
    this.compliance = new Float32Array(n);
    this.turn = new Float32Array(n);
    this.restDX = new Float32Array(n);
    this.restDY = new Float32Array(n);
    this.restAng = new Float32Array(n);
    this.len = new Float32Array(n);
    this.nSub = new Float32Array(n).fill(1);
    this.fx = new Float32Array(n);
    this.fy = new Float32Array(n);
    this.colRad = new Float32Array(n);
    this.collides = new Uint8Array(n);
    this.maxTheta = new Float32Array(n);

    for (let i = 0; i < n; i++) {
      const p = sk.parent[i];
      if (p < 0 && !pinned[i]) throw new Error("toda raíz tiene que estar anclada");
      if (p >= 0) {
        this.restDX[i] = sk.x[i] - sk.x[p];
        this.restDY[i] = sk.y[i] - sk.y[p];
        this.len[i] = Math.hypot(this.restDX[i], this.restDY[i]);
        this.restAng[i] = Math.atan2(this.restDY[i], this.restDX[i]);
      }
    }
    for (let i = n - 1; i >= 0; i--) if (sk.parent[i] >= 0) this.nSub[sk.parent[i]] += this.nSub[i];

    // Cerca del ancla no se choca: el primer tramo del tronco nace pegado al borde del
    // div que lo sostiene, y la caja inflada por su radio lo empujaría.
    const depth = new Int32Array(n);
    // un cactus choca con su cuerpo y no con su eje; y lo que está a menos de un radio de
    // su ancla nace apoyado en ella (la base de un globo), así que no choca
    const body = sk.body?.clear;
    const root = new Int32Array(n);
    for (let i = 0; i < n; i++) {
      const p = sk.parent[i];
      depth[i] = pinned[i] || p < 0 ? 0 : depth[p] + 1;
      root[i] = pinned[i] || p < 0 ? i : root[p];
      this.colRad[i] = body ? body[i] + 0.5 : Math.min(sk.radius[i], 3) + 0.5;
      this.collides[i] = !pinned[i] && depth[i] > 2 ? 1 : 0;
      if (body && Math.hypot(sk.x[i] - sk.x[root[i]], sk.y[i] - sk.y[root[i]]) < body[i] + 3) this.collides[i] = 0;
    }
    this.tune(sk);
  }

  /** Flexibilidad y frecuencia de cada segmento, a partir del grosor. */
  tune(sk: Skeleton) {
    const { n, parent, pinned } = this;
    const P = this.params;
    let rMin = Infinity, rMax = 0;
    for (let i = 0; i < n; i++) {
      if (pinned[i]) continue;
      const r = Math.max(sk.radius[i], 0.05);
      if (r < rMin) rMin = r;
      if (r > rMax) rMax = r;
    }
    if (!Number.isFinite(rMin)) return;
    const path = new Float32Array(n);
    let maxPath = 0;
    const span = Math.log(rMax / rMin) || 1;
    for (let i = 0; i < n; i++) {
      if (pinned[i]) continue;
      const r = Math.max(sk.radius[i], 0.05);
      this.compliance[i] = Math.pow(rMin / r, P.stiffness);
      path[i] = (parent[i] >= 0 ? path[parent[i]] : 0) + this.compliance[i];
      if (path[i] > maxPath) maxPath = path[i];
      const t = rMax > rMin ? Math.log(r / rMin) / span : 0;
      this.omega[i] = Math.pow(P.sway, 1 - t) * Math.pow(P.swayTrunk, t);
    }
    const k = maxPath > 0 ? P.bend / maxPath : 0;
    for (let i = 0; i < n; i++) {
      this.compliance[i] *= k;
      // tope por segmento: holgado para el viento, pero impide que una ráfaga absurda
      // doble un tramo más allá de lo que una rama aguanta
      this.maxTheta[i] = Math.max(0.03, 3 * this.compliance[i]);
    }
  }

  /**
   * Un nodo que lleva una hoja tiene que quedar lejos de los divs al menos lo que la
   * hoja se extiende hacia atrás de su punto de unión: si no, no hay giro que la saque
   * (una hoja redonda unida por el centro, a 5 px del suelo, siempre lo toca).
   */
  setClearance(i: number, r: number) {
    if (r > this.colRad[i]) this.colRad[i] = r;
  }

  /** Mayor ω de la planta: define cuántos subpasos hacen falta para ω·dt < 1. */
  maxOmega() {
    let w = 0;
    for (let i = 0; i < this.n; i++) if (this.omega[i] > w) w = this.omega[i];
    return w;
  }

  /**
   * Un paso. `force` deja en `out` la fuerza sobre el nodo i (viento, puntero), en
   * unidades de viento: 1 es una brisa sostenida.
   */
  step(dt: number, force: ForceFn | null, boxes: readonly Box[], circles: readonly Circle[]) {
    const { n, parent, pinned, x, y, theta, vel, omega, compliance, turn, fx, fy, nSub, maxTheta } = this;
    const zeta = this.params.damping;
    this.px.set(x);
    this.py.set(y);

    // 1. fuerza sobre cada nodo, y la suma de todo lo que cuelga de cada segmento
    const t = this.tmp;
    for (let i = 0; i < n; i++) {
      if (force) { t[0] = 0; t[1] = 0; force(i, x[i], y[i], t); fx[i] = t[0]; fy[i] = t[1]; }
      else { fx[i] = 0; fy[i] = 0; }
    }
    for (let i = n - 1; i >= 0; i--) {
      const p = parent[i];
      if (p >= 0 && !pinned[i]) { fx[p] += fx[i]; fy[p] += fy[i]; }
    }

    // 2. cada segmento tiende a c·u, con u el empuje medio proyectado a su normal
    for (let i = 0; i < n; i++) {
      if (pinned[i]) continue;
      const p = parent[i];
      const a = this.restAng[i] + turn[p] + theta[i];
      const dx = Math.cos(a), dy = Math.sin(a);
      const inv = 1 / nSub[i];
      const u = (dx * fy[i] - dy * fx[i]) * inv;
      const w = omega[i];
      const acc = w * w * (compliance[i] * u - theta[i]) - 2 * zeta * w * vel[i];
      vel[i] += acc * dt;
      theta[i] += vel[i] * dt;
      const m = maxTheta[i];
      if (theta[i] > m) { theta[i] = m; if (vel[i] > 0) vel[i] = 0; }
      else if (theta[i] < -m) { theta[i] = -m; if (vel[i] < 0) vel[i] = 0; }
    }

    this.rebuild(boxes, circles);
  }

  /**
   * Cinemática directa, con la colisión adentro. Al colocar un nodo dentro de un div se
   * lo saca por la salida más corta y se re-deduce el ángulo del segmento desde esa
   * posición; como la pasada va de raíz a puntas, todo lo que cuelga hereda la
   * corrección antes de ser colocado, y el largo sigue exacto porque el segmento se
   * rota, no se estira.
   */
  rebuild(boxes: readonly Box[], circles: readonly Circle[]) {
    const { n, parent, pinned, x, y, theta, vel, turn, restDX, restDY, len } = this;
    const solid = boxes.length > 0 || circles.length > 0;
    for (let i = 0; i < n; i++) {
      if (pinned[i]) { turn[i] = 0; continue; }
      const p = parent[i];
      const a = turn[p] + theta[i];
      const c = Math.cos(a), s = Math.sin(a);
      x[i] = x[p] + restDX[i] * c - restDY[i] * s;
      y[i] = y[p] + restDX[i] * s + restDY[i] * c;
      turn[i] = a;
      if (!solid || !this.collides[i]) continue;
      if (!pushOut(x[i], y[i], this.colRad[i], boxes, circles)) continue;
      const dx = PUSHED.x - x[p], dy = PUSHED.y - y[p];
      const d = Math.hypot(dx, dy) || 1e-6;
      x[i] = x[p] + (dx / d) * len[i];
      y[i] = y[p] + (dy / d) * len[i];
      theta[i] = wrapAngle(Math.atan2(dy, dx) - this.restAng[i] - turn[p]);
      turn[i] = turn[p] + theta[i];
      vel[i] *= 0.5; // el roce del contacto
      // al conservar el largo el nodo puede volver a entrar; la última palabra la
      // tiene no penetrar
      if (pushOut(x[i], y[i], this.colRad[i], boxes, circles)) { x[i] = PUSHED.x; y[i] = PUSHED.y; }
    }
  }

  /** Golpe: velocidad angular instantánea en todo lo que está cerca de (cx, cy). */
  impulse(cx: number, cy: number, radius: number, strength: number) {
    for (let i = 0; i < this.n; i++) {
      if (this.pinned[i]) continue;
      const d = Math.hypot(this.x[i] - cx, this.y[i] - cy);
      if (d < radius) this.vel[i] += strength * (1 - d / radius) * this.compliance[i] * this.omega[i];
    }
  }

  /** Cuánto se apartó del reposo el nodo más desplazado, en píxeles. */
  deviation(restX: Float32Array, restY: Float32Array) {
    let m = 0;
    for (let i = 0; i < this.n; i++) m = Math.max(m, Math.hypot(this.x[i] - restX[i], this.y[i] - restY[i]));
    return m;
  }
}
