/* Cómo es cada genoma en el espacio: lo que el atlas plano no dice. Doblez en V por el nervio,
 * curva a lo largo, cuánta luz deja pasar, brillo, terciopelo y cera. Lo lee `leafLook3D`
 * (render3d/leaves3d.ts) por el nombre del genoma; un `look3D` propio en el genoma manda sobre
 * esto, y las opciones del jardín (`look3D`) sobre todo.
 *
 * Los valores salen de mirar fotos y de la física de la hoja: una hoja fina de marantácea o un
 * caladio dejan pasar mucha luz (se ven encendidos a contraluz); una de cuero (gomero,
 * zamioculca) casi nada y brilla; una de terciopelo (anthurium clarinervium, Frydek, gloriosum)
 * es mate de frente y aclara el borde de canto; la cera (Strelitzia, eucalipto) agrisa el envés.
 * Los árboles quedan en lo de omisión: sus copas son de la pista de árboles.
 *
 * El cuerpo (`thickness`, `cup`; lo pidió Nico el 10-oct: «las hojas se ven muy delgadas»): el
 * grosor real de una hoja (0,2 a 0,8 mm en 10 a 50 cm) no se vería; se dibuja exagerado y en
 * orden: de cuero (gomero, zamioculca, ficus lira) más gruesa que de papel (caladio, banano). La
 * taza: el lomo de la Monstera y el banano (bordes que caen), la V de la Strelitzia.
 */

import type { LeafLook3D } from "../render3d/leaves3d";

type Look = Partial<LeafLook3D>;

const leather: Look = { fold: 0.12, curl: -0.15, translucency: 0.2, thickness: 0.028 };
const thin: Look = { translucency: 0.6 };

export const GENOME_LOOK3D: Readonly<Record<string, Look>> = {
  // aráceas de cuero brillante
  monstera: { fold: 0.1, curl: -0.2, translucency: 0.35, gloss: 0.55, thickness: 0.026, cup: -0.4 },
  philodendron: { fold: 0.12, curl: -0.2, translucency: 0.35, gloss: 0.5 },
  pothos: { fold: 0.15, curl: -0.25, translucency: 0.35, gloss: 0.55 },
  pothosNeon: { fold: 0.15, curl: -0.25, translucency: 0.4, gloss: 0.5 },
  birkin: { fold: 0.12, curl: -0.15, translucency: 0.3, gloss: 0.6 },
  alocasia: { fold: 0.12, curl: -0.15, translucency: 0.3, gloss: 0.65, thickness: 0.024 },
  syngonium: { fold: 0.14, curl: -0.15, translucency: 0.45, gloss: 0.3 },
  spathiphyllum: { fold: 0.12, curl: -0.25, translucency: 0.35, gloss: 0.6 },
  // terciopelo: mate, el borde claro de canto
  alocasiaFrydek: { fold: 0.1, curl: -0.12, translucency: 0.2, gloss: 0, sheen: 0.7 },
  anthurium: { fold: 0.08, curl: -0.1, translucency: 0.2, gloss: 0, sheen: 0.75, thickness: 0.026 },
  gloriosum: { fold: 0.1, curl: -0.12, translucency: 0.2, gloss: 0, sheen: 0.6 },
  begoniaRex: { fold: 0.06, curl: -0.08, translucency: 0.3, gloss: 0.15, sheen: 0.35 },
  coleus: { fold: 0.14, curl: -0.2, translucency: 0.5, gloss: 0, sheen: 0.25 },
  // marantáceas: finas, encendidas a contraluz
  calathea: { fold: 0.14, curl: -0.15, translucency: 0.6, gloss: 0.2, thickness: 0.013 },
  calatheaOrnata: { fold: 0.12, curl: -0.15, translucency: 0.55, gloss: 0.35 },
  calatheaOrbifolia: { fold: 0.1, curl: -0.12, translucency: 0.55, gloss: 0.2 },
  maranta: { fold: 0.18, curl: -0.15, translucency: 0.6, gloss: 0.1 },
  caladium: { fold: 0.1, curl: -0.15, translucency: 0.85, gloss: 0.1, thickness: 0.011 },
  fittonia: { fold: 0.12, curl: -0.2, translucency: 0.4, gloss: 0.05 },
  fittoniaRed: { fold: 0.12, curl: -0.2, translucency: 0.4, gloss: 0.05 },
  // musáceas: láminas enormes y finas que caen a los lados del nervio; algo de cera
  banana: { fold: 0.06, curl: -0.45, translucency: 0.65, gloss: 0.15, wax: 0.1, thickness: 0.012, cup: -0.7 },
  strelitzia: { fold: 0.2, curl: -0.2, translucency: 0.35, gloss: 0.15, wax: 0.45, thickness: 0.018, cup: 0 },
  // cuero
  fiddle: { ...leather, fold: 0.1, gloss: 0.45 },
  rubber: { ...leather, gloss: 0.85 },
  zamioculcas: { ...leather, fold: 0.15, curl: -0.1, translucency: 0.15, gloss: 0.9 },
  peperomia: { fold: 0.05, curl: -0.05, translucency: 0.25, gloss: 0.6 },
  pilea: { fold: 0.04, curl: 0, translucency: 0.35, gloss: 0.35 },
  tradescantia: { fold: 0.2, curl: -0.15, translucency: 0.35, gloss: 0.35 },
  // monocotiledóneas angostas: acanaladas por el nervio
  sansevieria: { fold: 0.25, curl: 0, translucency: 0.1, gloss: 0.35, thickness: 0.04 },
  chlorophytum: { ...thin, fold: 0.25, curl: -0.1, translucency: 0.55, gloss: 0.2 },
  areca: { ...thin, fold: 0.35, curl: -0.2, translucency: 0.55, gloss: 0.15 },
  kentia: { fold: 0.25, curl: -0.3, translucency: 0.45, gloss: 0.25 },
  phalaenopsis: { fold: 0.2, curl: -0.1, translucency: 0.1, gloss: 0.6, thickness: 0.035 },
  // el eucalipto adulto es glauco: la cera le da el gris azulado
  eucalyptus: { wax: 0.6, gloss: 0.1 },
};
