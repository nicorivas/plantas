/* El material de las flores: un `MeshLambertMaterial` con el vértice cambiado para que arme cada
 * pieza desde su instancia (el meridiano, la soldadura, la taza, las ondas, el grosor, la apertura
 * y la marchitez con el reloj) y la siga con la pose de su nodo, y con la luz de un pétalo:
 * contraluz con el color que pasa por el pigmento, terciopelo, satín, brillo de espejo, cera,
 * arrugas de papel, el adentro de un tubo en sombra y la taza que se enciende
 * (referencias/flores-render.md §2, §3, §5 y §6).
 *
 * La misma cuenta, en TS, está en `flowers/geometry.ts` (se prueba en node). Su gemelo de
 * profundidad da la sombra con el mismo vértice.
 */

import { Color, DoubleSide, MeshDepthMaterial, MeshLambertMaterial, RGBADepthPacking, type IUniform, type Texture, type WebGLProgramParametersWithUniforms } from "three";
import { MERIDIAN_STEPS } from "../flowers/geometry";
import { PHENOLOGY_GLSL } from "../flowers/phenology";
import { SUN_DIR } from "./materials";
import { POSE_GLSL } from "./pose";

export interface PetalUniforms {
  uPose: IUniform<Texture | null>;
  /** El reloj de las flores de la planta (`PlantView.bloom`). */
  uClock: IUniform<number>;
  uAlpha: IUniform<number>;
  /** El color de un pétalo marchito, de la paleta. */
  uWilted: IUniform<Color>;
  /** El color del gancho del pedicelo (el del tallo). */
  uStem: IUniform<Color>;
}

export function petalUniforms(): PetalUniforms {
  return { uPose: { value: null }, uClock: { value: 1.12 }, uAlpha: { value: 1 }, uWilted: { value: new Color(0x887270) }, uStem: { value: new Color(0x6a8f6a) } };
}

/*
 * Lo de cada instancia (flowers3d.ts):
 *   aRig    nodo, nacimiento del botón, largo del gancho del pedicelo (el botón que cuelga)
 *   aAxis   eje de la flor (reposo, página);  aRho  hacia afuera de la pieza
 *   aBase   r0, h0, largo, medio ancho (px); en una tarjeta: medio lado
 *   aBend   ángulo en botón, abierta, lo que agrega marchita; curva
 *   aBody   reflejo, taza, ondas (cuántas + amplitud), piezas del tubo + soldadura
 *   aTime   abre, dura abriendo, dura abierta, dura marchitándose
 *   aTime2  período, destino + curva del botón/2, cabeceo del botón, largo en botón
 *   aLook   translucidez, acabado, pigmento s, tipo (0 pieza, 1 disco, 2 tarjeta, 3 el gancho)
 *   aMisc   cielo, sol, grosor (px), brillo propio
 */
const PETAL_PARS = /* glsl */ `
${POSE_GLSL}
${PHENOLOGY_GLSL}
attribute vec3 aRig;
attribute vec3 aAxis;
attribute vec3 aRho;
attribute vec4 aBase;
attribute vec4 aBend;
attribute vec4 aBody;
attribute vec4 aTime;
attribute vec4 aTime2;
attribute vec4 aCellF;
attribute vec4 aCellB;
attribute vec4 aLook;
attribute vec4 aMisc;
uniform float uClock;
float sstep(float a, float b, float x) { float t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
vec3 rotAxis(vec3 v, vec3 k, float a) { float c = cos(a), s = sin(a); return v * c + cross(k, v) * s + k * dot(k, v) * (1.0 - c); }
// lo de este momento: largo, radio de la base, ángulo de la base, curva, opacidad
float pL; float pR0; float pAb; float pCurl; float pFade; float pReflex; float pCup;
void pieceNow() {
  float g = 0.25 + 0.75 * gGrow;
  float budLen = aTime2.w;
  float fate = floor(aTime2.y + 1e-3), budCurl = fract(aTime2.y) * 2.0;
  pL = aBase.z * g * (budLen + (1.0 - budLen) * gE);
  pAb = aBend.x + (aBend.y - aBend.x) * gE + gW * aBend.z;
  pCurl = aBend.w - (1.0 - gE) * budCurl;
  pFade = (gGrow > 0.0 || gE > 0.0) ? 1.0 : 0.0;
  if (fate == 1.0) pFade *= 1.0 - sstep(0.55, 1.0, gW);
  else if (fate == 2.0) { pL *= 1.0 - 0.3 * gW; pCurl -= 0.9 * gW; }
  else if (fate == 3.0) { pL *= 1.0 - 0.2 * gW; pCurl -= 1.6 * gW; }
  else if (fate == 4.0) { pFade *= 1.0 - sstep(0.3, 0.9, gE); pAb += 0.8 * gE; }
  pR0 = aBase.x * (0.6 + 0.4 * gE) * g;
  pReflex = aBody.x * gE;
  pCup = aBody.y + (1.0 - gE) * budCurl * 1.2;
}
// el punto (v, u) de la pieza en el marco de su flor: (ρ, τ, a); deja en gN la normal de la cara
// de adentro, de las derivadas del meridiano y del ancho (sin los términos de segundo orden: la
// curva de la normal del meridiano y lo que cambia la mezcla del tubo)
vec3 gN;
vec3 piecePoint(float v, float u) {
  float mr = 0.0, ma = 0.0, ds = v / ${MERIDIAN_STEPS.toFixed(1)};
  for (int i = 0; i < ${MERIDIAN_STEPS}; i++) {
    float s = (float(i) + 0.5) * ds, a = pAb + pCurl * s + pReflex * sstep(0.35, 1.0, s);
    mr += sin(a) * ds * pL; ma += cos(a) * ds * pL;
  }
  float av = pAb + pCurl * v + pReflex * sstep(0.35, 1.0, v);
  float sa = sin(av), ca = cos(av);
  float R = pR0 + mr, H = aBase.y + ma;
  // en el botón las piezas que crecen van arrugadas, más angostas
  float hw = aBase.w * pL / max(aBase.z, 1e-4) * (aTime2.w < 0.999 ? 0.45 + 0.55 * gE : 1.0);
  float waves = floor(aBody.z), amp = aBody.z - waves;
  float ph = 6.2831853 * waves * v + 1.7 * float(gl_InstanceID % 7);
  float k = 0.5 * pCup + amp * gE * sin(ph);
  float bump = hw * u * u * k;
  vec3 nm = vec3(-ca, 0.0, sa);
  vec3 p = vec3(R, u * hw, H) + bump * nm;
  // derivadas: a lo largo, el meridiano y lo que cambian las ondas; a lo ancho, el ancho y la taza
  vec3 dv = pL * vec3(sa, 0.0, ca) + hw * u * u * amp * gE * 6.2831853 * waves * cos(ph) * nm;
  vec3 du = vec3(0.0, hw, 0.0) + 2.0 * hw * u * k * nm;
  float sectors = floor(aBody.w), fuse = aBody.w - sectors;
  if (sectors > 0.5 && fuse > 0.0) {
    float kk = (3.14159265 / sectors) * 1.04, phi = u * kk, cp = cos(phi), sp = sin(phi);
    vec3 q = vec3(R * cp, R * sp, H);
    float f = fuse > 0.985 ? 1.0 : 1.0 - sstep(fuse - 0.07, fuse + 0.07, v);
    p = mix(p, q, f);
    dv = mix(dv, pL * vec3(cp * sa, sp * sa, ca), f);
    // en el centro de un disco (R = 0) el ancho no tiene largo: la normal es la del meridiano, girada
    du = mix(du, R > 1e-3 ? R * kk * vec3(-sp, cp, 0.0) : vec3(-sp, cp, 0.0) * 1e-3, f);
    if (R <= 1e-3 && f > 0.5) { gN = vec3(-ca * cp, -ca * sp, sa); return p; }
  }
  vec3 n = cross(dv, du);
  gN = length(n) > 1e-8 ? normalize(n) : nm;
  return p;
}
`;

const PETAL_VARYINGS = /* glsl */ `
varying vec2 vUvB;
varying vec4 vLook;
varying vec4 vMisc;
varying vec2 vVU;
varying vec3 vStage;   // apertura, marchitez, anillo del disco
varying float vFade;
varying float vTubeAO;
varying vec4 vCellF;
varying vec4 vCellB;
varying float vPhi;
`;

/* La pose de la pieza: deja la posición en gPos y la normal de la cara de adentro en gNrm. */
const PETAL_POSE = /* glsl */ `
vec3 gPos; vec3 gNrm;
void petalPose() {
  flowerStage(uClock, aRig.y, aTime, aTime2.x);
  pieceNow();
  vec4 q = nodeRot(aRig.x);
  vec3 A = aAxis, Rh = aRho;
  // el botón cuelga del gancho de su pedicelo y se endereza antes de abrir: la cabeza gira nod
  // hacia abajo y se corre por el arco del gancho, de largo S (aRig.z); abierta, el gancho es un
  // tramo derecho de largo S. El gancho se dobla en el plano de la página, hacia el lado al que se
  // inclina la flor: de frente se lee (si se doblara hacia quien mira, el botón tapaba su vara)
  float nod = aTime2.z * gNod, S = aRig.z;
  vec3 k = vec3(0.0, 0.0, A.x >= 0.0 ? 1.0 : -1.0);
  // el giro es alrededor de z: lo que A tiene hacia quien mira no cambia
  vec3 Az = vec3(0.0, 0.0, A.z), Ap = vec3(A.xy, 0.0), m = cross(k, A);
  vec3 off = nod > 1e-3 ? S * (Az + sin(nod) / nod * Ap + (1.0 - cos(nod)) / nod * m) : S * A;
  vec3 C = nodePos(aRig.x);
  if (aLook.w > 2.5) {
    // el gancho: un tubo por el arco, del nodo a la cabeza
    float sv = position.x, th = nod * sv;
    vec3 c = nod > 1e-3 ? S * (Az * sv + sin(th) / nod * Ap + (1.0 - cos(th)) / nod * m) : S * sv * A;
    vec3 t = Az + cos(th) * Ap + sin(th) * m;
    vec3 e1 = normalize(cross(t, k) + vec3(1e-5)), e2 = cross(e1, normalize(t));
    float ang = (position.y * 2.0 - 1.0) * 3.14159265;
    vec3 nr = cos(ang) * e1 + sin(ang) * e2;
    gPos = position.z < 0.0 ? C : C + qrot(q, c + nr * aBase.x);
    gNrm = qrot(q, nr);
    vFade = pFade; vTubeAO = 1.0;
    return;
  }
  if (nod > 0.0) { A = rotAxis(A, k, nod); Rh = rotAxis(Rh, k, nod); }
  C += qrot(q, off);
  A = qrot(q, A); Rh = qrot(q, Rh);
  vec3 T = cross(A, Rh);
  vFade = pFade;
  if (aLook.w > 1.5) {
    // una tarjeta: un cuadro en el plano de la imagen, con lo de arriba de su dibujo hacia donde
    // apunta el eje de la flor en la página
    float la = length(A.xy);
    vec2 up = la > 1e-3 ? A.xy / la : vec2(0.0, -1.0);
    up = normalize(mix(vec2(0.0, -1.0), up, sstep(0.08, 0.3, la)));
    vec2 dn = -up, rt = vec2(dn.y, -dn.x);
    float hs = aBase.x * (0.35 + 0.65 * gGrow) * (0.7 + 0.3 * gE) * (1.0 - 0.25 * gW);
    if (position.z < 0.0) hs = 0.0;
    vec2 p2 = ((position.x * 2.0 - 1.0) * rt + (position.y * 2.0 - 1.0) * dn) * hs;
    gPos = C + vec3(p2, 0.5);
    gNrm = vec3(0.0, 0.0, 1.0);
    vTubeAO = 1.0;
    return;
  }
  float v = position.x, u = position.y * 2.0 - 1.0;
  vec3 l = piecePoint(v, u), n = gN;
  vec3 N = n.x * Rh + n.y * T + n.z * A;
  gPos = C + l.x * Rh + l.y * T + l.z * A + N * (0.5 * aMisc.z * position.z);
  gNrm = N;
  // el adentro de un tubo: más oscuro hacia el fondo
  float sectors = floor(aBody.w), fuse = aBody.w - sectors;
  vTubeAO = sectors > 1.5 ? mix(0.45, 1.0, sstep(0.0, max(0.05, fuse), v)) : 1.0;
}
`;

function patchPetal(shader: WebGLProgramParametersWithUniforms, U: PetalUniforms, depth: boolean) {
  Object.assign(shader.uniforms, U, { uSun: SUN_DIR });
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", `#include <common>\n${PETAL_PARS}\n${depth ? "" : PETAL_VARYINGS}\n${PETAL_POSE}`)
    .replace("#include <uv_vertex>", `#ifdef USE_MAP\nvMapUv = aCellF.xy + position.xy * aCellF.zw;\n#endif`)
    .replace("#include <begin_vertex>", depth ? "petalPose(); vec3 transformed = gPos;" : "vec3 transformed = gPos;");
  if (depth) {
    // lo que se fue (pétalos caídos) no da sombra
    shader.vertexShader = shader.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\nif (vFade < 0.5) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);");
    shader.vertexShader = shader.vertexShader.replace("vec3 gPos; vec3 gNrm;", "vec3 gPos; vec3 gNrm; float vFade; float vTubeAO;");
    return;
  }
  shader.vertexShader = shader.vertexShader
    .replace("#include <beginnormal_vertex>", `petalPose(); vec3 objectNormal = gNrm;
      vUvB = aCellB.xy + position.xy * aCellB.zw;
      vLook = aLook; vMisc = aMisc; vVU = vec2(position.x, position.y * 2.0 - 1.0);
      vCellF = aCellF; vCellB = aCellB;
      // el ángulo de verdad alrededor del eje, para el disco (que va en cuartos)
      float secs = max(1.0, floor(aBody.w));
      vPhi = (position.y * 2.0 - 1.0) * 3.14159265 / secs * 1.04 + 6.2831853 * floor(aBody.z + 0.5) / secs;
      // el anillo de flores abiertas de un disco: avanza de afuera adentro mientras la flor dura
      float ring = clamp((uClock - aTime.x) / max(1e-3, aTime.y + 0.7 * aTime.z), 0.0, 1.0);
      // se seca lo que tiene destino (pétalos, lo que cae); lo que queda (el disco, la cápsula, los
      // sépalos, las florecitas de arriba de un trébol) no se pone pardo: lo mismo que el 2D
      vStage = vec3(gE, floor(aTime2.y + 1e-3) > 0.5 ? gW : 0.0, ring);`);
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", `#include <common>
      uniform float uAlpha; uniform vec3 uWilted; uniform vec3 uSun; uniform vec3 uStem;
      float dither(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
      ${PETAL_VARYINGS}
      bool gHaz; float gTrans; vec3 gThru;`)
    .replace("#include <map_fragment>", `
      if (dither(gl_FragCoord.xy) > uAlpha * vFade) discard;
      // de qué cara: la normal de la cara de adentro, ¿mira a quien mira? (cámara de frente)
      gHaz = normalize(vNormal).z >= 0.0;
      float kind = vLook.w;
      vec2 uvA = gHaz ? vMapUv : vUvB;
      if (kind > 0.5 && kind < 1.5) {
        // el disco va pintado de frente: el punto por su radio y su ángulo
        vec4 cell = vVU.x > 1.0 - vStage.z ? vCellF : vCellB;
        float ph = vPhi;
        uvA = cell.xy + (0.5 + 0.5 * vVU.x * vec2(cos(ph), sin(ph))) * cell.zw;
      }
      vec4 tex = texture2D(map, uvA);
      float a0 = textureLod(map, uvA, 0.0).a;
      if (kind > 1.5 && kind < 2.5) {
        // la tarjeta: del botón a la flor abierta
        vec4 tb = texture2D(map, vUvB);
        tex = mix(tb, tex, vStage.x);
        a0 = mix(textureLod(map, vUvB, 0.0).a, a0, vStage.x);
      }
      tex.a = clamp((a0 - 0.5) / max(fwidth(a0), 1e-4) + 0.5, 0.0, 1.0);
      if (kind > 2.5) tex = vec4(uStem, 1.0);
      if (kind > 0.5 && kind < 1.5 && !gHaz) tex.rgb *= vec3(0.55, 0.62, 0.5);
      diffuseColor *= tex;
      diffuseColor.rgb *= vMisc.w;
      // la marchitez: hacia el color de lo seco
      diffuseColor.rgb = mix(diffuseColor.rgb, uWilted, 0.65 * vStage.y);
      int fin = int(vLook.y + 0.5);
      // el terciopelo es mate y más hondo de frente
      if (fin == 1) diffuseColor.rgb *= 0.82;
      gTrans = vLook.x;
      // lo que pasa a contraluz: el color tras cruzar el pigmento una vez (A^(1/2s))
      gThru = 0.8 * pow(clamp(diffuseColor.rgb / 0.8, 0.0, 1.0), vec3(1.0 / max(0.2, 2.0 * vLook.z)));`)
    .replace("#include <normal_fragment_maps>", `
      normal = normalize(vNormal);
      if (!gHaz) normal = -normal;
      if (vLook.w > 1.5 && vLook.w < 2.5) normal = normalize(vec3((vVU.x - 0.5) * 0.9, -vVU.y * 0.45, 1.0));
      // las arrugas del papel: una onda a lo largo, en relieve
      if (int(vLook.y + 0.5) == 5) {
        float hh = sin(vVU.x * 34.0 + sin(vVU.y * 7.0) * 2.2) * 0.5;
        vec2 dh = vec2(dFdx(hh), dFdy(hh));
        normal = normalize(normal - vec3(dh * 0.9, 0.0));
      }`)
    .replace("#include <lights_lambert_pars_fragment>", `#include <lights_lambert_pars_fragment>
      void RE_Direct_Petal(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal,
          const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight) {
        vec3 light = directLight.color * vMisc.y;
        float nl = dot(geometryNormal, uSun);
        // envolvente: un pétalo no tiene lado duro
        reflectedLight.directDiffuse += light * saturate((nl + 0.3) / 1.3) * BRDF_Lambert(material.diffuseColor) * vTubeAO;
        // a contraluz, la luz que atraviesa (y la taza que se enciende por dentro)
        reflectedLight.directDiffuse += light * (saturate(-nl) * gTrans + (gHaz ? 0.18 * gTrans : 0.0)) * BRDF_Lambert(gThru);
        vec3 hv = normalize(uSun + geometryViewDir);
        float nh = saturate(dot(geometryNormal, hv)), nv = saturate(dot(geometryNormal, geometryViewDir));
        int fin = int(vLook.y + 0.5);
        if (fin == 1) {
          // terciopelo: el lóbulo de Charlie (Estevez y Kulla 2017), un brillo de costado
          float rr = 0.42, ia = 1.0 / (rr * rr), s2 = max(1.0 - nh * nh, 0.0078125);
          float D = (2.0 + ia) * pow(s2, 0.5 * ia) / (2.0 * PI);
          float V = saturate(1.0 / (4.0 * (saturate(nl) + nv - saturate(nl) * nv)));
          reflectedLight.directDiffuse += light * saturate(nl) * mix(material.diffuseColor, vec3(1.0), 0.3) * 0.6 * D * V;
        } else if (fin == 2 || fin == 4) {
          // satín y cera: un reflejo ancho
          float e = fin == 2 ? 16.0 : 40.0, k = fin == 2 ? 0.1 : 0.16;
          reflectedLight.directDiffuse += light * k * pow(nh, e) * step(0.0, nl);
        } else if (fin == 3) {
          // espejo (el botón de oro): Schlick, casi nada de frente, una chispa inclinado
          float F = 0.05 + 0.95 * pow(1.0 - saturate(dot(hv, geometryViewDir)), 5.0);
          reflectedLight.directDiffuse += light * 0.9 * F * pow(nh, 140.0) * step(0.0, nl);
        }
      }
      void RE_IndirectDiffuse_Petal(const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal,
          const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight) {
        reflectedLight.indirectDiffuse += irradiance * vMisc.x * (gHaz ? vTubeAO : 1.0) * BRDF_Lambert(material.diffuseColor);
      }
      #undef RE_Direct
      #undef RE_IndirectDiffuse
      #define RE_Direct RE_Direct_Petal
      #define RE_IndirectDiffuse RE_IndirectDiffuse_Petal`);
}

/** El material de las flores de una planta (con su atlas) y su gemelo para las sombras. */
export function petalMaterials(U: PetalUniforms, atlas: Texture) {
  const m = new MeshLambertMaterial({ map: atlas, side: DoubleSide, alphaTest: 0.01, alphaToCoverage: true });
  m.onBeforeCompile = (s) => patchPetal(s, U, false);
  m.customProgramCacheKey = () => "plantas-petal";
  const d = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, map: atlas, alphaTest: 0.5, side: DoubleSide });
  d.onBeforeCompile = (s) => patchPetal(s, U, true);
  d.customProgramCacheKey = () => "plantas-petal-depth";
  return { material: m, depth: d };
}

/** Para las pruebas: el sombreador de vértices parchado, sin WebGL. */
export const PETAL_GLSL = { pars: PETAL_PARS, pose: PETAL_POSE, varyings: PETAL_VARYINGS };
