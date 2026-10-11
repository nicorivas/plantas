/* Los materiales de las ramas y de las hojas: los de Lambert de three.js, con el vértice
 * cambiado para que siga la pose (ramas) o arme la hoja doblada y curvada desde su instancia
 * (hojas), y con la luz de las hojas cambiada: normales esféricas de la copa, el interior más
 * oscuro y el contraluz (referencias/render-3d.md §2–§4, §6–§7).
 *
 * Cada material tiene su gemelo de profundidad para la pasada de sombras, con el mismo vértice:
 * si no, la sombra quedaría quieta y plana (§6). Los programas se comparten entre plantas: el
 * código que se inyecta es siempre el mismo y los datos van en uniformes por material.
 */

import {
  Color, DoubleSide, ShaderChunk, Vector3, FrontSide, MeshDepthMaterial, MeshLambertMaterial, RGBADepthPacking,
  type IUniform, type Texture, type WebGLProgramParametersWithUniforms,
} from "three";
import { LEAF_THICK_MAX, type LeafLook3D } from "./leaves3d";
import { POSE_GLSL } from "./pose";

/** Una función de crecer igual a la del dibujo 2D: el tronco engorda mientras la planta crece. */
const GROW_GLSL = /* glsl */ `
uniform float uProgress;
float growth(float birth) { return 0.35 + 0.65 * clamp((uProgress - birth) / 0.45, 0.0, 1.0); }
`;

/** Un ruido fijo por píxel: para desvanecer sin transparencia (una planta que se va). */
const DITHER_GLSL = /* glsl */ `
uniform float uAlpha;
float dither(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
`;

/**
 * Hacia el sol que sombrea, en el espacio de la vista (el de three: y hacia arriba; la cámara no
 * gira, así que es el del mundo). Compartida por todos los materiales: la luz de three trae la
 * dirección del sol que da la sombra, más de frente, y su color ya con la sombra del mapa; el
 * sombreado usa esta, más de costado (light.ts, `toSun` y `toShadow`).
 */
export const SUN_DIR: IUniform<Vector3> = { value: new Vector3(0, 0, 1) };

/**
 * Un `MeshLambertMaterial` cualquiera (un macetero, un cuerpo) sombreado con el mismo sol que las
 * plantas. Sin esto lo ilumina el sol de la sombra, más de frente, y queda más plano que lo que
 * crece en él. Lo usa quien registra un dibujo (ARQUITECTURA-3D.md §5).
 */
export function withSun<M extends MeshLambertMaterial>(m: M): M {
  const prev = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    prev.call(m, s, r);
    s.uniforms.uSun = SUN_DIR;
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform vec3 uSun;")
      .replace("#include <lights_lambert_pars_fragment>", LAMBERT_SUN);
  };
  const key = m.customProgramCacheKey.bind(m);
  m.customProgramCacheKey = () => key() + "|sol";
  return m;
}

const LAMBERT_SUN = ShaderChunk.lights_lambert_pars_fragment.replace(
  "dot( geometryNormal, directLight.direction )", "dot( geometryNormal, uSun )",
);

/* ─── ramas ─────────────────────────────────────────────────────────────────── */

const BRANCH_PARS = /* glsl */ `
${POSE_GLSL}
${GROW_GLSL}
attribute vec3 aNodes;
attribute vec3 aGrow;
attribute float aTone;
attribute float aAO;
uniform vec3 uStems[8];
varying vec3 vStem;
varying float vBark;
varying float vAO;
void branchPose(out vec3 pos, out vec3 nrm) {
  float f = clamp((uProgress - aGrow.x) / max(aGrow.y - aGrow.x, 1e-4), 0.0, 1.0);
  // un tramo cuyo padre no nació todavía no existe
  float g = uProgress >= aGrow.x ? growth(aGrow.y) : 0.0;
  vec3 c = mix(nodePos(aNodes.x), nodePos(aNodes.y), f);
  vec4 q = nodeRot(aNodes.z);
  pos = c + qrot(q, position * g);
  nrm = qrot(q, normal);
}
`;

export interface BranchUniforms {
  uPose: IUniform<Texture | null>;
  uProgress: IUniform<number>;
  /** El reloj con que se abren las hojas (`PlantView.opening`): el de los racimos. */
  uOpening: IUniform<number>;
  uAlpha: IUniform<number>;
  uStems: IUniform<Color[]>;
}

export function branchUniforms(): BranchUniforms {
  return {
    uPose: { value: null }, uProgress: { value: 1 }, uOpening: { value: 1.12 }, uAlpha: { value: 1 },
    uStems: { value: Array.from({ length: 8 }, () => new Color(0x808080)) },
  };
}

function patchBranch(shader: WebGLProgramParametersWithUniforms, U: BranchUniforms, depth: boolean) {
  Object.assign(shader.uniforms, U, { uSun: SUN_DIR });
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", `#include <common>\n${BRANCH_PARS}\nvec3 gPos;`)
    .replace("#include <begin_vertex>", depth
      ? "vec3 gNrm; branchPose(gPos, gNrm); vec3 transformed = gPos;"
      : "vec3 transformed = gPos;");
  if (!depth) {
    shader.vertexShader = shader.vertexShader
      .replace("#include <beginnormal_vertex>", "vec3 objectNormal; branchPose(gPos, objectNormal);")
      .replace("#include <uv_vertex>", `#include <uv_vertex>
        vStem = uStems[int(aTone + 0.5) % 8];
        vBark = aGrow.z;
        vAO = aAO;`);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${DITHER_GLSL}\nuniform vec3 uSun;\nvarying vec3 vStem;\nvarying float vBark;\nvarying float vAO;`)
      // dentro de la copa una rama recibe menos cielo y menos sol (la tapan las hojas)
      .replace("#include <lights_lambert_pars_fragment>", `#include <lights_lambert_pars_fragment>
        void RE_Direct_Branch(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal,
            const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight) {
          float nl = saturate(dot(geometryNormal, uSun));
          reflectedLight.directDiffuse += directLight.color * nl * vAO * BRDF_Lambert(material.diffuseColor);
        }
        void RE_IndirectDiffuse_Branch(const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal,
            const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight) {
          reflectedLight.indirectDiffuse += irradiance * vAO * BRDF_Lambert(material.diffuseColor);
        }
        #undef RE_Direct
        #undef RE_IndirectDiffuse
        #define RE_Direct RE_Direct_Branch
        #define RE_IndirectDiffuse RE_IndirectDiffuse_Branch`)
      .replace("#include <map_fragment>", `
        if (dither(gl_FragCoord.xy) > uAlpha) discard;
        #ifdef USE_MAP
          vec4 barkTexel = texture2D(map, vMapUv);
          diffuseColor.rgb = mix(vStem, barkTexel.rgb, vBark);
        #else
          diffuseColor.rgb = vStem;
        #endif`)
      // la corteza en relieve: la luminancia de la baldosa inclina la normal, solo donde hay corteza
      .replace("#include <normal_fragment_maps>", `
        #ifdef USE_MAP
          float hC = dot(barkTexel.rgb, vec3(0.3, 0.6, 0.1));
          vec2 dh = vec2(dFdx(hC), dFdy(hC)) * vBark * 2.2;
          normal = normalize(normal - vec3(dh, 0.0));
        #endif`);
  }
}

/** El material de las ramas de una planta y su gemelo para las sombras. */
export function branchMaterials(U: BranchUniforms, bark: Texture | null) {
  const m = new MeshLambertMaterial({ map: bark, side: FrontSide });
  m.onBeforeCompile = (s) => patchBranch(s, U, false);
  m.customProgramCacheKey = () => "plantas-branch";
  const d = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
  d.onBeforeCompile = (s) => patchBranch(s, U, true);
  d.customProgramCacheKey = () => "plantas-branch-depth";
  return { material: m, depth: d };
}

/* ─── hojas ─────────────────────────────────────────────────────────────────── */

/*
 * Una hoja es un cuadro subdividido (position.xy en [0, 1]²) que se lleva a su caja en unidades
 * de la hoja (aBox: x0, x1, y0, y1; x a lo largo del nervio, y a lo ancho), se dobla en V por el
 * nervio (aShape.x, radianes), se curva a lo ancho en taza o en lomo (uCup) y a lo largo
 * (aShape.y: el giro total de la punta, hacia el haz si es positivo). La orientación es la de la
 * física: punta aTip, normal del haz aNorm, y el ancho w = flip · (n × t) (aShape.z = flip).
 *
 * El grosor: position.z es la capa, de −1 (el envés) a 1 (el haz); cada capa se corre por la
 * normal de la lámina la mitad del grosor por su capa. De frente se ve la de afuera; de canto,
 * las de adentro llenan el borde, que se pinta como canto (no como cara). Con una capa, z = 1 y
 * uThick = 0: la lámina de siempre.
 */
const LEAF_PARS = /* glsl */ `
attribute vec4 aBase;   // x, y, z de la unión; largo en px (ya con lo que creció)
attribute vec3 aTip;
attribute vec3 aNorm;
attribute vec4 aBox;
attribute vec4 aShape;  // doblez, curvatura, flip, translucidez
attribute vec4 aCellF;  // celda del haz: u0, v0, du, dv
attribute vec4 aCellB;  // celda del envés
attribute vec3 aTint;
attribute vec4 aMisc;   // oclusión, luz que llega del sol por la copa, redondez, opacidad
uniform float uThick;   // grosor en el nervio, en fracción del largo (0 sin capas)
uniform float uThickMax;
uniform float uCup;     // taza (+) o lomo (−) a lo ancho
void leafPose(out vec3 pos, out vec3 nrm) {
  float L = aBase.w;
  float lx = mix(aBox.x, aBox.y, position.x) * L;
  float ly = mix(aBox.z, aBox.w, position.y) * L;
  float a = max(aShape.x, 0.0), s = ly < 0.0 ? -1.0 : 1.0, d = abs(ly);
  // la sección a lo ancho: la V del doblez que sigue en arco (el ángulo crece con la distancia
  // al nervio); cada hoja con algo más o algo menos
  float vary = 0.6 + 0.8 * fract(sin(float(gl_InstanceID) * 12.9898) * 43758.5453);
  float be = aShape.x < 0.0 ? 0.0 : 2.0 * uCup * vary / max(L, 1e-3);
  float aw = a + be * d;
  float across = ly * cos(a), up = d * sin(a);
  if (abs(be) > 1e-6) { across = s * (sin(aw) - sin(a)) / be; up = (cos(a) - cos(aw)) / be; }
  float k = aShape.y / max(L * aBox.y, 1e-3);
  float th = k * lx;
  float al = lx, upc = up;
  if (abs(k) > 1e-5) { al = sin(th) / k - up * sin(th); upc = (1.0 - cos(th)) / k + up * cos(th); }
  vec3 t = aTip, n = aNorm;
  // una aguja (doblez < 0) es redonda: su cinta mira siempre a quien mira, girada sobre su eje
  if (aShape.x < 0.0) {
    vec3 f = vec3(0.0, 0.0, 1.0) - t.z * t;
    if (dot(f, f) > 1e-6) n = normalize(f);
  }
  vec3 w = aShape.z * cross(n, t);
  pos = aBase.xyz + al * t + across * w + upc * n;
  // la normal del haz; la del frente geométrico es flip · esa (three la voltea si se ve la otra cara)
  nrm = aShape.z * ((-cos(aw) * sin(th)) * t + (-s * sin(aw)) * w + (cos(aw) * cos(th)) * n);
  // el grosor: más en el nervio que en el borde, y la punta más fina
  float dm = max(max(-aBox.z, aBox.w) * L, 1e-3);
  float tipF = clamp(lx / max(aBox.y * L, 1e-3), 0.0, 1.0);
  float h = min(uThick * L, uThickMax) * (1.0 - 0.5 * (d / dm) * (d / dm)) * (1.0 - 0.45 * tipF * tipF);
  pos += (aShape.z * nrm) * (0.5 * h * position.z);
}
`;

const LEAF_VARYINGS = /* glsl */ `
varying vec2 vUvB;
varying vec3 vTint;
varying float vFlip;
varying vec4 vMisc;
varying vec3 vSphere;
varying float vTrans;
varying float vLayer;
`;

export interface LeafUniforms {
  uAlpha: IUniform<number>;
  /** Centro y semiejes de la copa (página): para las normales esféricas. */
  uCrownC: IUniform<[number, number, number]>;
  uCrownR: IUniform<[number, number, number]>;
  uTransmit: IUniform<Color>;
  uTranslucency: IUniform<number>;
  /** El aspecto del genoma (`LeafLook3D`): brillo, terciopelo y cera. Por planta. */
  uGloss: IUniform<number>;
  uSheen: IUniform<number>;
  uWax: IUniform<number>;
  /** El cuerpo de la lámina (`thickness`, `cup` de `LeafLook3D`); el grosor, solo si hay capas. */
  uThick: IUniform<number>;
  uThickMax: IUniform<number>;
  uCup: IUniform<number>;
}

/** Lleva el aspecto de una planta (su genoma, `LeafLook3D`) a los uniformes de su material. */
export function applyLeafLook(U: LeafUniforms, look: Partial<LeafLook3D>, layers = 1) {
  U.uGloss.value = look.gloss ?? 0;
  U.uSheen.value = look.sheen ?? 0;
  U.uWax.value = look.wax ?? 0;
  // sin capas no hay entre qué repartir el grosor: la lámina se queda en su lugar
  U.uThick.value = layers > 1 ? Math.max(0, look.thickness ?? 0) : 0;
  U.uThickMax.value = LEAF_THICK_MAX;
  U.uCup.value = look.cup ?? 0;
}

export function leafUniforms(): LeafUniforms {
  return {
    uAlpha: { value: 1 }, uCrownC: { value: [0, 0, 0] }, uCrownR: { value: [1, 1, 1] },
    uTransmit: { value: new Color(0xf9e2af) }, uTranslucency: { value: 0.55 },
    uGloss: { value: 0 }, uSheen: { value: 0 }, uWax: { value: 0 },
    uThick: { value: 0 }, uThickMax: { value: LEAF_THICK_MAX }, uCup: { value: 0 },
  };
}

function patchLeaf(shader: WebGLProgramParametersWithUniforms, U: LeafUniforms, depth: boolean) {
  Object.assign(shader.uniforms, U, { uSun: SUN_DIR });
  const uv = `vMapUv = aCellF.xy + position.xy * aCellF.zw;`;
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", `#include <common>\n${LEAF_PARS}\nvec3 gPos;\n${depth ? "" : LEAF_VARYINGS + "uniform vec3 uCrownC; uniform vec3 uCrownR;"}`)
    .replace("#include <uv_vertex>", `#ifdef USE_MAP\n${uv}\n#endif`)
    // en la sombra el grosor no se ve: las capas de adentro se juntan en un punto (sin área, sin
    // fragmentos) y solo el haz da sombra
    .replace("#include <begin_vertex>", depth ? "vec3 gNrm; leafPose(gPos, gNrm); if (position.z < 0.99) gPos = aBase.xyz; vec3 transformed = gPos;"
      // una hoja de frente no muestra el canto: queda solo la capa que mira a quien mira
      : "if (uThick > 0.0 && abs(aNorm.z) > 0.95 && position.z * sign(aNorm.z) < 0.99) gPos = aBase.xyz; vec3 transformed = gPos;");
  if (depth) return;
  shader.vertexShader = shader.vertexShader
    .replace("#include <beginnormal_vertex>", `vec3 objectNormal; leafPose(gPos, objectNormal);
      vUvB = aCellB.xy + position.xy * aCellB.zw;
      vTint = aTint; vFlip = aShape.z; vMisc = aMisc; vTrans = aShape.w; vLayer = position.z;
      // la normal de la copa en este punto: el gradiente del elipsoide (página → vista)
      vSphere = normalize(normalMatrix * normalize((gPos - uCrownC) / (uCrownR * uCrownR)));`);
  shader.fragmentShader = shader.fragmentShader
    .replace("#include <common>", `#include <common>\n${DITHER_GLSL}\n${LEAF_VARYINGS}\nuniform vec3 uTransmit;\nuniform float uTranslucency;\nuniform vec3 uSun;\nuniform float uGloss;\nuniform float uSheen;\nuniform float uWax;\nuniform float uThick;\nvec3 gLeafN;\nfloat gHaz;\nfloat gRim;`)
    .replace("#include <map_fragment>", `
      if (dither(gl_FragCoord.xy) > uAlpha * vMisc.w) discard;
      // de haz o de envés: la cara que se ve, con el espejo de la hoja
      bool haz = gl_FrontFacing == (vFlip > 0.0);
      // el canto: las capas de adentro, y la de afuera vista desde el otro lado (asoma bajo la
      // cara de canto). Con una sola capa (z = 1, uThick = 0) no hay canto: sin esta guarda, el
      // envés de toda hoja sin grosor (las de los árboles) se pintaba como canto
      gRim = uThick > 0.0 && (haz ? vLayer < 0.98 : vLayer > -0.98) ? 1.0 : 0.0;
      vec2 uvL = haz ? vMapUv : vUvB;
      if (gRim > 0.5) uvL = vMapUv;
      vec4 leafTexel = texture2D(map, uvL);
      // los mipmaps adelgazan la silueta hasta borrarla: el color sale filtrado, pero el borde
      // del nivel 0 (con alfa a cobertura, el MSAA lo suaviza)
      // y centrado en 0,5 (Golus): con el alfa a cobertura de three la hoja chica adelgazaba
      // medio píxel por lado, y en una de 5 px eso es la mitad de su área
      float a0 = textureLod(map, uvL, 0.0).a;
      leafTexel.a = clamp((a0 - 0.5) / max(fwidth(a0), 1e-4) + 0.5, 0.0, 1.0);
      if (gRim > 0.5) {
        // el canto de una hoja con cuerpo: entre el haz y el envés, más claro (el tejido de
        // adentro, sin la cutícula que oscurece la cara) y algo amarillo
        vec3 under = texture2D(map, vUvB).rgb;
        leafTexel.rgb = mix(leafTexel.rgb, under, 0.5) * vec3(1.18, 1.2, 0.98) + vec3(0.02, 0.025, 0.0);
      }
      diffuseColor *= leafTexel;
      diffuseColor.rgb *= vTint;
      gHaz = haz && gRim < 0.5 ? 1.0 : 0.0;
      // la cera: el envés (y algo el haz de las glaucas) se aclara hacia un gris azulado
      float wax = uWax * (haz ? 0.35 : 1.0);
      float lumC = dot(diffuseColor.rgb, vec3(0.3, 0.6, 0.1));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(lumC * 1.15) + vec3(0.01, 0.02, 0.04), wax);
      // el terciopelo es mate y más hondo de frente (el brillo se va al borde, abajo)
      diffuseColor.rgb *= 1.0 - 0.25 * uSheen;`)
    .replace("#include <normal_fragment_maps>", `
      // la normal de la hoja (ya hacia quien mira) se mezcla con la de la copa: el follaje se
      // lee como masa (EZ-Tree, SpeedTree); con tope, y nunca de espaldas (Horizon Zero Dawn)
      gLeafN = normal;
      if (gRim > 0.5) {
        // el canto mira hacia afuera de la lámina: lo que de la vista queda en su plano
        vec3 vv = normalize(-vViewPosition);
        vec3 nr = vv - normal * dot(vv, normal);
        normal = dot(nr, nr) > 1e-4 ? normalize(normalize(nr) + 0.4 * vv) : vv;
        gLeafN = normal;
      }
      float rnd = vMisc.z * (1.0 - gRim);
      vec3 nb = normalize(mix(normal, normalize(vSphere), rnd) + vec3(0.0, 0.15 * rnd, 0.0));
      if (dot(nb, normal) < 0.34) nb = normalize(normal + nb);
      nb.z = max(nb.z, 0.0);
      normal = normalize(nb);`)
    .replace("#include <lights_lambert_pars_fragment>", `#include <lights_lambert_pars_fragment>
      // el sol: lo que llega por la copa (vMisc.y) y, a contraluz, lo que pasa a través de la hoja
      void RE_Direct_Leaf(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal,
          const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight) {
        vec3 light = directLight.color * vMisc.y;
        float nl = dot(geometryNormal, uSun);
        float tl = dot(gLeafN, uSun);
        // luz envolvente: una hoja de canto no queda dura (Valve 2006, a medias)
        reflectedLight.directDiffuse += light * saturate((nl + 0.35) / 1.35) * BRDF_Lambert(material.diffuseColor);
        vec3 through = material.diffuseColor * mix(vec3(1.0), uTransmit, 0.3);
        reflectedLight.directDiffuse += light * saturate(-tl) * vTrans * uTranslucency * (1.0 - gRim) * BRDF_Lambert(through);
        // el brillo: un reflejo del sol con la normal propia de la hoja, no la de la copa (el
        // gomero y la Monstera brillan hoja por hoja); en el envés, poco
        vec3 hv = normalize(uSun + geometryViewDir);
        float nh = saturate(dot(gLeafN, hv));
        float spec = (1.0 - gRim) * uGloss * mix(0.25, 1.0, gHaz) * pow(nh, mix(24.0, 90.0, uGloss)) * (0.6 + 1.4 * uGloss);
        // va a lo difuso: el material de Lambert no suma directSpecular a la salida. Blanco, no
        // del color de la hoja: es la luz que la cutícula refleja
        reflectedLight.directDiffuse += light * spec * 0.08 * step(0.0, nl);
        // el terciopelo: los pelos devuelven la luz de costado, un borde claro donde la hoja se
        // ve de canto
        float nv = saturate(dot(gLeafN, geometryViewDir));
        float rim = uSheen * pow(1.0 - nv, 2.0) * saturate(nl + 0.5);
        reflectedLight.directDiffuse += light * rim * BRDF_Lambert(mix(material.diffuseColor, vec3(0.7), 0.45));
      }
      // el cielo: menos en el interior de la copa
      void RE_IndirectDiffuse_Leaf(const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal,
          const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight) {
        reflectedLight.indirectDiffuse += irradiance * vMisc.x * BRDF_Lambert(material.diffuseColor);
      }
      #undef RE_Direct
      #undef RE_IndirectDiffuse
      #define RE_Direct RE_Direct_Leaf
      #define RE_IndirectDiffuse RE_IndirectDiffuse_Leaf`);
}

/** El material de las hojas de una planta (con su atlas) y su gemelo para las sombras. */
export function leafMaterials(U: LeafUniforms, atlas: Texture) {
  // alphaTest casi 0: el borde ya viene afilado; la sombra usa 0,5 (WebGLShadowMap)
  const m = new MeshLambertMaterial({ map: atlas, side: DoubleSide, alphaTest: 0.01, alphaToCoverage: true });
  m.onBeforeCompile = (s) => patchLeaf(s, U, false);
  m.customProgramCacheKey = () => "plantas-leaf";
  const d = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, map: atlas, alphaTest: 0.5, side: DoubleSide });
  d.onBeforeCompile = (s) => patchLeaf(s, U, true);
  d.customProgramCacheKey = () => "plantas-leaf-depth";
  return { material: m, depth: d };
}
