/* El doblado: cómo se mueve una planta ya crecida.
 *
 * Cada segmento tiene DOS grados de libertad, θa y θb: cuánto giró respecto de su reposo
 * relativo al padre, alrededor de dos ejes perpendiculares al segmento. El primero, `u`, es
 * lo que queda de z (hacia quien mira) al quitarle la parte del segmento: para un segmento
 * en el plano de la página es z, y girar alrededor de él es el doblado de siempre en 2D. El
 * segundo, `v = t × u`, lo saca del plano. Las posiciones no se integran: se reconstruyen por
 * cinemática directa de raíz a puntas. De ahí salen tres garantías que no hay que pedirle a
 * ningún solver:
 *
 *   · el largo de cada segmento es exacto siempre, porque se construye, no se corrige;
 *   · la forma de reposo se recupera exacta, porque es θ = 0;
 *   · un oscilador lineal no bombea energía; su estabilidad es la condición conocida
 *     ω·dt < 2, que se respeta subdividiendo el paso.
 *
 * Esa formulación viene del prototipo de nico/proyectos/shaders. Lo que cambia es cómo entra
 * la fuerza, porque ahí estaba el error: el prototipo convertía la fuerza en torque, lo
 * dividía por una inercia y nada acotaba la suma de las deflexiones a lo largo de una cadena
 * de cien segmentos. Acá cada grado tiende a un ángulo de equilibrio, c·u, donde u es el
 * torque medio que siente (el de la fuerza sobre todo lo que cuelga de él, proyectado a su
 * eje) y c su flexibilidad. La flexibilidad sale del grosor y se normaliza para que la suma por
 * el camino más largo valga `bend`: con viento unitario, la punta más dócil gira exactamente
 * `bend` radianes. Los dos grados usan la misma, así que `bend` se sigue leyendo en radianes.
 *
 * La pose de cada nodo es su posición y un cuaternión `q`: la rotación desde el reposo de todo
 * lo que hay entre la raíz y él (q_i = q_padre · rot(θa·u + θb·v)). Es lo que el renderizador
 * 3D sube a una textura para que la malla de las ramas siga a la física.
 */

import { type Box, type Circle, PUSHED, PUSHED3, pushOut, pushOut3, wrapAngle } from "../core/geom";
import { perpFrame, quatRotate, quatRotateInv } from "../core/quat";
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

/**
 * Deja en `out` la fuerza sobre el nodo i (viento, puntero), en unidades de viento: 1 es una
 * brisa sostenida. out[2] es la de z; llega en 0, así que una fuerza 2D no tiene que tocarla.
 */
export type ForceFn = (i: number, x: number, y: number, out: Float32Array) => void;

export class BendModel {
  readonly n: number;
  readonly parent: Int32Array;
  readonly pinned: Uint8Array;
  /** Posición actual. Los nodos fijos los mueve quien los ancla, antes de `step`. */
  readonly x: Float32Array;
  readonly y: Float32Array;
  readonly z: Float32Array;
  readonly px: Float32Array;
  readonly py: Float32Array;
  readonly pz: Float32Array;
  /** Giro alrededor de `u` (en el plano de la página, para un segmento que está en él). */
  readonly theta: Float32Array;
  /** Giro alrededor de `v` (fuera del plano). */
  readonly theta2: Float32Array;
  readonly vel: Float32Array;
  readonly vel2: Float32Array;
  readonly omega: Float32Array;
  readonly compliance: Float32Array;
  /**
   * La pose: cuaternión (x, y, z, w) de cada nodo, de a cuatro, que lleva un vector de su
   * reposo a su orientación de ahora. Identidad en las raíces y en lo que no se movió.
   */
  readonly q: Float32Array;
  /** El segmento en reposo, unitario, y los dos ejes de su doblado (de a tres por nodo). */
  readonly restT: Float32Array;
  readonly axisU: Float32Array;
  readonly axisV: Float32Array;
  private restD: Float32Array;
  private len: Float32Array;
  private nSub: Float32Array;
  private fx: Float32Array;
  private fy: Float32Array;
  private fz: Float32Array;
  private colRad: Float32Array;
  private collides: Uint8Array;
  private maxTheta: Float32Array;
  private tmp = new Float32Array(3);
  private v3 = new Float32Array(3);
  /** Lo más atrás que puede ir un nodo: la pared. */
  zMin = 0;
  params: BendParams;

  constructor(sk: Skeleton, pinned: Uint8Array, params: BendParams) {
    const n = (this.n = sk.count);
    this.params = params;
    this.parent = sk.parent;
    this.pinned = pinned;
    const sz = sk.z ?? new Float32Array(n);
    this.x = Float32Array.from(sk.x);
    this.y = Float32Array.from(sk.y);
    this.z = Float32Array.from(sz);
    this.px = Float32Array.from(sk.x);
    this.py = Float32Array.from(sk.y);
    this.pz = Float32Array.from(sz);
    this.theta = new Float32Array(n);
    this.theta2 = new Float32Array(n);
    this.vel = new Float32Array(n);
    this.vel2 = new Float32Array(n);
    this.omega = new Float32Array(n);
    this.compliance = new Float32Array(n);
    this.q = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) this.q[i * 4 + 3] = 1;
    this.restT = new Float32Array(n * 3);
    this.axisU = new Float32Array(n * 3);
    this.axisV = new Float32Array(n * 3);
    this.restD = new Float32Array(n * 3);
    this.len = new Float32Array(n);
    this.nSub = new Float32Array(n).fill(1);
    this.fx = new Float32Array(n);
    this.fy = new Float32Array(n);
    this.fz = new Float32Array(n);
    this.colRad = new Float32Array(n);
    this.collides = new Uint8Array(n);
    this.maxTheta = new Float32Array(n);

    for (let i = 0; i < n; i++) {
      const p = sk.parent[i];
      if (p < 0 && !pinned[i]) throw new Error("toda raíz tiene que estar anclada");
      if (p < 0) continue;
      const dx = sk.x[i] - sk.x[p], dy = sk.y[i] - sk.y[p], dz = sz[i] - sz[p];
      const L = Math.hypot(dx, dy, dz);
      this.len[i] = L;
      this.restD[i * 3] = dx; this.restD[i * 3 + 1] = dy; this.restD[i * 3 + 2] = dz;
      const t: [number, number, number] = L > 1e-9 ? [dx / L, dy / L, dz / L] : [0, -1, 0];
      const [u, v] = perpFrame(t);
      for (let k = 0; k < 3; k++) { this.restT[i * 3 + k] = t[k]; this.axisU[i * 3 + k] = u[k]; this.axisV[i * 3 + k] = v[k]; }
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
    // una planta en un plano (las especies levantadas a 3D sin profundidad propia) se dobla
    // en su plano, con un solo grado por segmento: lo de 2D, al costo de 2D
    let flat = true;
    for (let i = 0; i < n && flat; i++) if (sk.parent[i] >= 0 && Math.abs(this.restT[i * 3 + 2]) > 1e-6) flat = false;
    this.planar = flat;
    if (flat) {
      this.restAng = new Float32Array(n);
      for (let i = 0; i < n; i++) if (sk.parent[i] >= 0) this.restAng[i] = Math.atan2(this.restD[i * 3 + 1], this.restD[i * 3]);
      this.turnA = new Float32Array(n);
    }
    this.tune(sk);
  }

  /** Si la planta está en un plano z = constante y se dobla solo en él. */
  readonly planar: boolean;
  private restAng = new Float32Array(0);
  private turnA = new Float32Array(0);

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
   * El giro acumulado alrededor de z de cada nodo, en radianes: lo que en 2D era `turn`. En
   * una planta que está en el plano de la página es el giro entero.
   */
  get turn(): Float32Array {
    const out = new Float32Array(this.n), q = this.q;
    for (let i = 0; i < this.n; i++) out[i] = 2 * Math.atan2(q[i * 4 + 2], q[i * 4 + 3]);
    return out;
  }

  /**
   * Un paso. `force` deja en `out` la fuerza sobre el nodo i (viento, puntero), en
   * unidades de viento: 1 es una brisa sostenida.
   */
  step(dt: number, force: ForceFn | null, boxes: readonly Box[], circles: readonly Circle[]) {
    const { n, parent, pinned, theta, theta2, vel, vel2, omega, compliance, fx, fy, fz, nSub, maxTheta, q, restT, axisU, axisV } = this;
    const zeta = this.params.damping;
    this.px.set(this.x); this.py.set(this.y); this.pz.set(this.z);

    // 1. fuerza sobre cada nodo, y la suma de todo lo que cuelga de cada segmento
    const t = this.tmp, x = this.x, y = this.y;
    for (let i = 0; i < n; i++) {
      if (force) { t[0] = 0; t[1] = 0; t[2] = 0; force(i, x[i], y[i], t); fx[i] = t[0]; fy[i] = t[1]; fz[i] = t[2]; }
      else { fx[i] = 0; fy[i] = 0; fz[i] = 0; }
    }
    for (let i = n - 1; i >= 0; i--) {
      const p = parent[i];
      if (p >= 0 && !pinned[i]) { fx[p] += fx[i]; fy[p] += fy[i]; fz[p] += fz[i]; }
    }

    // 2. cada grado tiende a c·u, con u el torque medio (t × F) sobre su eje
    if (this.planar) { this.stepPlanar(dt); this.rebuild(boxes, circles); return; }
    const v = this.v3, z = this.z, len = this.len;
    for (let i = 0; i < n; i++) {
      if (pinned[i]) continue;
      const p = parent[i];
      // dirección actual del segmento (la de la reconstrucción anterior) y el torque, llevado
      // al marco de reposo del padre
      const il = 1 / len[i];
      v[0] = (x[i] - x[p]) * il; v[1] = (y[i] - y[p]) * il; v[2] = (z[i] - z[p]) * il;
      const inv = 1 / nSub[i];
      const tx = (v[1] * fz[i] - v[2] * fy[i]) * inv, ty = (v[2] * fx[i] - v[0] * fz[i]) * inv, tz = (v[0] * fy[i] - v[1] * fx[i]) * inv;
      quatRotateInv(q, p * 4, tx, ty, tz, v);
      const ua = v[0] * axisU[i * 3] + v[1] * axisU[i * 3 + 1] + v[2] * axisU[i * 3 + 2];
      const ub = v[0] * axisV[i * 3] + v[1] * axisV[i * 3 + 1] + v[2] * axisV[i * 3 + 2];
      const w = omega[i], c = compliance[i];
      vel[i] += (w * w * (c * ua - theta[i]) - 2 * zeta * w * vel[i]) * dt;
      vel2[i] += (w * w * (c * ub - theta2[i]) - 2 * zeta * w * vel2[i]) * dt;
      theta[i] += vel[i] * dt;
      theta2[i] += vel2[i] * dt;
      const m = maxTheta[i], a2 = theta[i] * theta[i] + theta2[i] * theta2[i];
      if (a2 > m * m) {
        // el tope es sobre el giro entero, no por eje: se recorta y se frena lo que empuja afuera
        const k = m / Math.sqrt(a2);
        theta[i] *= k; theta2[i] *= k;
        const out = vel[i] * theta[i] + vel2[i] * theta2[i];
        if (out > 0) { const s = out / (m * m); vel[i] -= s * theta[i]; vel2[i] -= s * theta2[i]; }
      }
    }

    this.rebuild(boxes, circles);
  }

  /** El paso de una planta en un plano: un grado por segmento, el giro alrededor de z. */
  private stepPlanar(dt: number) {
    const { n, parent, pinned, theta, vel, omega, compliance, fx, fy, nSub, maxTheta, restAng, turnA } = this;
    const zeta = this.params.damping;
    for (let i = 0; i < n; i++) {
      if (pinned[i]) continue;
      const a = restAng[i] + turnA[parent[i]] + theta[i];
      const u = (Math.cos(a) * fy[i] - Math.sin(a) * fx[i]) / nSub[i];
      const w = omega[i];
      vel[i] += (w * w * (compliance[i] * u - theta[i]) - 2 * zeta * w * vel[i]) * dt;
      theta[i] += vel[i] * dt;
      const m = maxTheta[i];
      if (theta[i] > m) { theta[i] = m; if (vel[i] > 0) vel[i] = 0; }
      else if (theta[i] < -m) { theta[i] = -m; if (vel[i] < 0) vel[i] = 0; }
    }
  }

  /** La reconstrucción en el plano: ángulos que se suman, y la colisión de 2D. */
  private rebuildPlanar(boxes: readonly Box[], circles: readonly Circle[]) {
    const { n, parent, pinned, x, y, z, theta, vel, turnA, restD, restAng, len, q } = this;
    const solid = boxes.length > 0 || circles.length > 0;
    for (let i = 0; i < n; i++) {
      const i4 = i * 4;
      if (pinned[i]) { turnA[i] = 0; q[i4] = 0; q[i4 + 1] = 0; q[i4 + 2] = 0; q[i4 + 3] = 1; continue; }
      const p = parent[i];
      let a = turnA[p] + theta[i];
      let c = Math.cos(a), s = Math.sin(a);
      x[i] = x[p] + restD[i * 3] * c - restD[i * 3 + 1] * s;
      y[i] = y[p] + restD[i * 3] * s + restD[i * 3 + 1] * c;
      z[i] = z[p];
      if (solid && this.collides[i] && pushOut(x[i], y[i], this.colRad[i], boxes, circles)) {
        const dx = PUSHED.x - x[p], dy = PUSHED.y - y[p];
        const d = Math.hypot(dx, dy) || 1e-6;
        x[i] = x[p] + (dx / d) * len[i];
        y[i] = y[p] + (dy / d) * len[i];
        theta[i] = wrapAngle(Math.atan2(dy, dx) - restAng[i] - turnA[p]);
        a = turnA[p] + theta[i];
        vel[i] *= 0.5; // el roce del contacto
        if (pushOut(x[i], y[i], this.colRad[i], boxes, circles)) { x[i] = PUSHED.x; y[i] = PUSHED.y; }
        c = Math.cos(a); s = Math.sin(a);
      }
      turnA[i] = a;
      // la pose: el giro alrededor de z, como cuaternión (sin y cos del medio ángulo)
      const ch = Math.sqrt(Math.max(0, (1 + c) * 0.5)), sh = s >= 0 ? Math.sqrt(Math.max(0, (1 - c) * 0.5)) : -Math.sqrt(Math.max(0, (1 - c) * 0.5));
      q[i4] = 0; q[i4 + 1] = 0; q[i4 + 2] = sh; q[i4 + 3] = ch;
    }
  }

  /**
   * Cinemática directa, con la colisión adentro. Al colocar un nodo dentro de un sólido se lo
   * saca por la salida más corta (en 3D: por un costado, o hacia atrás si es una tarjeta que
   * flota) y se re-deduce el giro del segmento desde esa posición; como la pasada va de raíz a
   * puntas, todo lo que cuelga hereda la corrección antes de ser colocado, y el largo sigue
   * exacto porque el segmento se rota, no se estira.
   */
  rebuild(boxes: readonly Box[], circles: readonly Circle[]) {
    if (this.planar) { this.rebuildPlanar(boxes, circles); return; }
    const { n, parent, pinned, x, y, z, theta, theta2, vel, vel2, len, q, restD, restT, axisU, axisV } = this;
    const solid = boxes.length > 0 || circles.length > 0;
    const v = this.v3;
    for (let i = 0; i < n; i++) {
      const i4 = i * 4, i3 = i * 3;
      if (pinned[i]) { q[i4] = 0; q[i4 + 1] = 0; q[i4 + 2] = 0; q[i4 + 3] = 1; continue; }
      const p = parent[i];
      this.compose(i, p);
      quatRotate(q, i4, restD[i3], restD[i3 + 1], restD[i3 + 2], v);
      x[i] = x[p] + v[0]; y[i] = y[p] + v[1]; z[i] = z[p] + v[2];
      if (!this.collides[i]) continue;
      if (!solid && z[i] >= this.zMin) continue;
      if (!pushOut3(x[i], y[i], z[i], this.colRad[i], boxes, circles, this.zMin)) continue;
      let dx = PUSHED3.x - x[p], dy = PUSHED3.y - y[p], dz = PUSHED3.z - z[p];
      const d = Math.hypot(dx, dy, dz) || 1e-6;
      dx /= d; dy /= d; dz /= d;
      x[i] = x[p] + dx * len[i]; y[i] = y[p] + dy * len[i]; z[i] = z[p] + dz * len[i];
      // el giro propio que lleva el reposo a esa dirección, visto desde el padre: el mínimo,
      // así que queda perpendicular al segmento y se reparte exacto entre los dos ejes
      quatRotateInv(q, p * 4, dx, dy, dz, v);
      const t0 = restT[i3], t1 = restT[i3 + 1], t2 = restT[i3 + 2];
      let ax = t1 * v[2] - t2 * v[1], ay = t2 * v[0] - t0 * v[2], az = t0 * v[1] - t1 * v[0];
      const s = Math.hypot(ax, ay, az), c = t0 * v[0] + t1 * v[1] + t2 * v[2];
      const ang = Math.atan2(s, c), k = s > 1e-9 ? ang / s : 1;
      ax *= k; ay *= k; az *= k;
      theta[i] = ax * axisU[i3] + ay * axisU[i3 + 1] + az * axisU[i3 + 2];
      theta2[i] = ax * axisV[i3] + ay * axisV[i3 + 1] + az * axisV[i3 + 2];
      this.compose(i, p);
      vel[i] *= 0.5; vel2[i] *= 0.5; // el roce del contacto
      // al conservar el largo el nodo puede volver a entrar; la última palabra la
      // tiene no penetrar
      if (pushOut3(x[i], y[i], z[i], this.colRad[i], boxes, circles, this.zMin)) { x[i] = PUSHED3.x; y[i] = PUSHED3.y; z[i] = PUSHED3.z; }
    }
  }

  /** q_i = q_p · rot(θa·u + θb·v), con la serie de Taylor para los giros chicos (casi todos). */
  private compose(i: number, p: number) {
    const q = this.q, i3 = i * 3, U = this.axisU, V = this.axisV;
    const a = this.theta[i], b = this.theta2[i];
    let wx = a * U[i3] + b * V[i3], wy = a * U[i3 + 1] + b * V[i3 + 1], wz = a * U[i3 + 2] + b * V[i3 + 2];
    const a2 = a * a + b * b;
    let s: number, c: number;
    if (a2 < 0.04) { s = 0.5 - a2 / 48; c = 1 - a2 / 8 + (a2 * a2) / 384; }
    else { const m = Math.sqrt(a2); s = Math.sin(m * 0.5) / m; c = Math.cos(m * 0.5); }
    wx *= s; wy *= s; wz *= s;
    const p4 = p * 4, px = q[p4], py = q[p4 + 1], pz = q[p4 + 2], pw = q[p4 + 3];
    const i4 = i * 4;
    q[i4] = pw * wx + px * c + py * wz - pz * wy;
    q[i4 + 1] = pw * wy - px * wz + py * c + pz * wx;
    q[i4 + 2] = pw * wz + px * wy - py * wx + pz * c;
    q[i4 + 3] = pw * c - px * wx - py * wy - pz * wz;
  }

  /** Golpe: velocidad angular instantánea en todo lo que está cerca de (cx, cy). */
  impulse(cx: number, cy: number, radius: number, strength: number) {
    for (let i = 0; i < this.n; i++) {
      if (this.pinned[i]) continue;
      const d = Math.hypot(this.x[i] - cx, this.y[i] - cy);
      if (d >= radius) continue;
      const k = strength * (1 - d / radius) * this.compliance[i] * this.omega[i];
      this.vel[i] += k;
      // y algo fuera del plano: una planta golpeada no se mece en una lámina
      this.vel2[i] += 0.4 * k;
    }
  }

  /** Cuánto se apartó del reposo el nodo más desplazado, en píxeles. */
  deviation(restX: Float32Array, restY: Float32Array, restZ?: Float32Array) {
    let m = 0;
    for (let i = 0; i < this.n; i++) {
      const dz = restZ ? this.z[i] - restZ[i] : 0;
      m = Math.max(m, Math.hypot(this.x[i] - restX[i], this.y[i] - restY[i], dz));
    }
    return m;
  }
}
