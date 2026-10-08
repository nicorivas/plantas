/* El viento. Un campo, no un seno: las ráfagas viajan por la página en la dirección
   del viento, así que una planta a la izquierda se mueve antes que la de la derecha y
   dos hojas vecinas no aletean en fase. */

import { Noise } from "../core/noise";

export interface WindOptions {
  /** Brisa media, en unidades de viento. 1 dobla la punta más dócil `bend` radianes. */
  strength?: number;
  /** 1 sopla hacia la derecha, -1 hacia la izquierda. */
  direction?: number;
  /** Cuánto varían las ráfagas alrededor de la media, de 0 a 1. */
  gust?: number;
  /** Velocidad a la que viajan las ráfagas por la página, en px/s. */
  travel?: number;
  /** Tamaño de una ráfaga, en px. */
  scale?: number;
}

export class Wind {
  strength: number;
  direction: number;
  gust: number;
  travel: number;
  scale: number;
  /** Ráfaga extra que se suma desde afuera (un golpe, un scroll) y decae sola. */
  burst = 0;
  private noise: Noise;
  private t = 0;

  constructor(seed: number, o: WindOptions = {}) {
    this.noise = new Noise(seed);
    this.strength = o.strength ?? 0.35;
    this.direction = o.direction ?? 1;
    this.gust = o.gust ?? 0.6;
    this.travel = o.travel ?? 260;
    this.scale = o.scale ?? 700;
  }

  get time() {
    return this.t;
  }

  advance(dt: number) {
    this.t += dt;
    this.burst *= Math.exp(-dt * 1.4);
  }

  /**
   * Viento en (x, y), en unidades de viento. Deja el resultado en out[0], out[1] y, si cabe,
   * out[2]: sopla sobre todo en x, con algo de z (hacia quien mira y hacia la pared), para que
   * una copa en volumen no se mezca en una lámina.
   */
  at(x: number, y: number, out: Float32Array | number[]) {
    const s = this.strength + this.burst;
    if (s <= 0) { out[0] = 0; out[1] = 0; out[2] = 0; return; }
    const d = this.direction;
    // la ráfaga se mueve con el viento: muestrear en x − v·t la hace viajar
    const u = (x * d - this.t * this.travel) / this.scale;
    const g = this.noise.n2(u, y / (this.scale * 1.7)) * 0.7 + this.noise.n1(this.t * 0.23) * 0.3;
    const gust = 1 + this.gust * g * 1.2;
    out[0] = d * s * Math.max(0, gust);
    // un poco de vertical, para que las hojas no oscilen solo de lado
    out[1] = s * 0.25 * this.noise.n2(u * 2.3 + 17, this.t * 0.7);
    out[2] = s * 0.35 * this.noise.n1(u * 1.7 - 31 + y / this.scale);
  }

  /** Turbulencia fina para el aleteo de una hoja: cambia rápido y en cada hoja distinto. */
  flutter(id: number) {
    return this.noise.n2(id * 0.6173, this.t * 3.1);
  }
}
