export const meta = {
  name: 'plantas-flores',
  description: 'Flores en 3D: referencias, motor de flores, especies de jardín y silvestres/chilenas, fusión, integración y revisión',
  phases: [
    { title: 'Referencias', detail: 'morfología, especies y render de flores' },
    { title: 'Motor', detail: 'genoma de pétalo y flor, inflorescencias, tiempo, dibujo' },
    { title: 'Fusión del motor' },
    { title: 'Especies', detail: 'jardín y silvestres/chilenas, en paralelo, cada una con su revisor' },
    { title: 'Fusión' },
    { title: 'Integración' },
    { title: 'Revisión final' },
  ],
}

// args: { taller, repo }
const T = args.taller
const REPO = args.repo
const ENC = `${REPO}/informes/2026-10-flores/encargo.md`
const ENC3D = `${REPO}/informes/2026-10-08-3d/encargo.md`
const NAV = '--use-gl=angle,--use-angle=metal,--enable-gpu,--ignore-gpu-blocklist'
const caidos = []

const REF = { type: 'object', properties: { archivo: { type: 'string' }, resumen: { type: 'string', description: '5 a 10 líneas' } }, required: ['archivo', 'resumen'] }
const HACE = { type: 'object', properties: {
  resumen: { type: 'string', description: '10 a 15 líneas' },
  verde: { type: 'boolean', description: 'pruebas y check en verde al terminar' },
  pruebas: { type: 'string' }, medidas: { type: 'string' }, commit: { type: 'string' },
  pendientes: { type: 'array', items: { type: 'string' } },
}, required: ['resumen', 'verde', 'pruebas', 'commit'] }
const REVISA = { type: 'object', properties: {
  veredicto: { type: 'string', enum: ['bien', 'aceptable', 'flojo'] },
  defectos: { type: 'integer' }, arreglados: { type: 'integer' }, verde: { type: 'boolean' }, commit: { type: 'string' },
  resumen: { type: 'string', description: '8 a 12 líneas' }, pendientes: { type: 'array', items: { type: 'string' } },
}, required: ['veredicto', 'defectos', 'arreglados', 'verde', 'resumen'] }
const FUSION = { type: 'object', properties: {
  fusionadas: { type: 'array', items: { type: 'string' } }, fallidas: { type: 'array', items: { type: 'string' } },
  verde: { type: 'boolean' }, commit: { type: 'string' }, resumen: { type: 'string', description: '8 a 12 líneas' },
}, required: ['fusionadas', 'fallidas', 'verde', 'resumen'] }

const RETOMA = '\n\nUn intento anterior de esta misma tarea se cayó a medias. Antes de empezar cierra la sesión de navegador y el vite que haya dejado, mira el estado (git status, git log, git diff y tus notas) y retoma desde ahí en vez de rehacer.'
async function conReintento(prompt, opts) {
  let r = await agent(prompt, opts)
  if (r) return r
  caidos.push(opts.label)
  log(`${opts.label} se cayó; lo relanzo una vez para que retome`)
  r = await agent(prompt + RETOMA, { ...opts, label: opts.label + ' (retoma)' })
  if (!r) caidos.push(opts.label + ' (retoma)')
  return r
}

const cuidado = `Lee en ${ENC3D} el punto «El laptop es de Nico…» y cúmplelo al pie de la letra: navegador con GPU comprobada, una sola sesión, about:blank después de cada medición, nice -n 10 para vite y pruebas, vitest con --maxWorkers=2, todo cerrado al terminar. `
const base = `Lee ${ENC} entero (lo que pidió Nico, de dónde se parte, qué se quiere, cuidado, dónde se trabaja, las pistas). Del encargo del 3D (${ENC3D}) valen el contrato con el DOM, cómo se corre y se mira, y las reglas. ` + cuidado
const ctx = (rama, nombre, puerto) =>
  base + `Lee ${T}/${rama}/README.md y ${T}/${rama}/ARQUITECTURA-3D.md. Trabajas en el worktree ${T}/${rama} (rama ${rama}); tus notas van en ${T}/${rama}/informes/2026-10-flores/${nombre}/. ` +
  `Tu puerto: ${puerto}. Tu sesión de navegador: ${nombre}; ábrela la primera vez con --args "${NAV}". Cada flor lista se avisa como dice el encargo (commit propio y telar mensaje Plants con el enlace). `

// --- Referencias (escriben en el worktree del motor, que ya existe)
phase('Referencias')
const TEMAS = [
  { id: 'morfologia', archivo: 'flores-morfologia.md' },
  { id: 'especies', archivo: 'flores-especies.md' },
  { id: 'render', archivo: 'flores-render.md' },
]
const refs = await parallel(TEMAS.map(t => () => conReintento(
  `Eres investigador de la tanda de flores de la librería plantas. ` + base +
  `Mira qué hay ya en ${T}/f1-motor/referencias/ para no repetirlo. Tu archivo es ${T}/f1-motor/referencias/${t.archivo}; su tema está en el encargo, pista 1. ` +
  `Busca en la web con WebSearch y WebFetch (cárgalas con ToolSearch si no las tienes). Prefiere fuentes primarias y anota la URL de cada dato. ` +
  `Entre 150 y 300 líneas en español, escritas por partes: parámetros, recetas, colores en hex, y al final «Qué tomar para plantas» con prioridades y el archivo al que va cada idea. No toques código ni hagas commits. Responde con la ruta y un resumen breve.`,
  { label: `ref:${t.id}`, phase: 'Referencias', schema: REF })))

// --- Motor
phase('Motor')
const motor = await conReintento(
  `Eres la pista f1-motor (el motor de flores) de la librería plantas. ` + ctx('f1-motor', 'f1-motor', 5391) +
  `Las referencias nuevas están en ${T}/f1-motor/referencias/flores-*.md (sin commitear: commitéalas con tu trabajo). ` +
  `Haz la pista 2 del encargo. Para probar el motor usa unas pocas flores bien distintas (una de pétalos libres, una de tubo o campana, una compuesta, un racimo) y avísalas cuando queden listas. Primero plan.md (corto). Al terminar: informe.md, la sección de flores de ARQUITECTURA-3D.md, pruebas y check en verde, y commit en tu rama.`,
  { label: 'hace:f1-motor', phase: 'Motor', schema: HACE, effort: 'high' })
const revMotor = await conReintento(
  `Eres el revisor del motor de flores (f1-motor) de la librería plantas, con ojos nuevos. ` + ctx('f1-motor', 'f1-motor-revision', 5391) +
  `El implementador dejó su informe en ${T}/f1-motor/informes/2026-10-flores/f1-motor/informe.md y resumió: ${motor ? String(motor.resumen).slice(0, 1200) : '(se cayó)'}. ` +
  `Intenta demostrar que no cumple: flores que no se leen como su especie, pétalos de papel, inflorescencias que no abren en orden, nada de tiempo, un prado que se pasa del presupuesto, algo delante del contenido, páginas de antes rotas, o un ARQUITECTURA-3D.md que no alcanza para que otros declaren especies sin adivinar. Mira y mide tú; arregla lo que encuentres; lo grande, escrito. Al terminar: pruebas y check en verde, commit en la rama y revision.md en tus notas.`,
  { label: 'revisa:f1-motor', phase: 'Motor', schema: REVISA, effort: 'high' })

phase('Fusión del motor')
const fm = await conReintento(
  `Eres el agente de fusión del motor de flores de la librería plantas. ` + base +
  `Trabajas en el repo ${REPO}, rama main (aquí sí haces commits en main; Nico tiene un vite en el puerto 5281 de ese directorio: no lo toques). Fusiona la rama f1-motor en main (git merge --no-ff), resuelve conflictos, deja pruebas y check en verde, y haz commit. ` +
  `Después crea los worktrees de las dos pistas de especies desde main: para f2-jardin y f3-silvestres, git -C ${REPO} worktree add ${T}/<rama> -b <rama> main y cp -cR ${REPO}/node_modules ${T}/<rama>/. Escribe ${REPO}/informes/2026-10-flores/fusion-motor.md y avisa con telar mensaje Plants que el motor quedó en main.`,
  { label: 'fusión del motor', phase: 'Fusión del motor', schema: FUSION, effort: 'high' })

// --- Especies, dos pistas de a una (dos navegadores con 3D a la vez pasan el tope de memoria del vigilante)
phase('Especies')
const PISTAS = [
  { id: 'f2-jardin', puerto: 5392, que: 'las de jardín y de florista (rosa, tulipán, girasol, dalia, peonía, iris, lirio, hortensia, lavanda, dedalera, lupino, boca de dragón, agapanto, cala, clavel, crisantemo, cosmos), con sus variedades de color' },
  { id: 'f3-silvestres', puerto: 5393, que: 'las silvestres (amapola, margarita, diente de león, campanula, aciano, trébol), las chilenas (copihue, alstroemeria, añañuca, topa-topa, chagual, azulillo) y los prados mezclados' },
]
const rs = []
for (const p of PISTAS) rs.push(await (async () => {
  const hecho = await conReintento(
    `Eres la pista ${p.id} de la tanda de flores de la librería plantas. ` + ctx(p.id, p.id, p.puerto) +
    `El motor ya está en main (lee ${T}/${p.id}/informes/2026-10-flores/f1-motor/informe.md y su revisión). Tu parte: ${p.que}, cada una con su forma, su inflorescencia, su tiempo y sus colores reales, mirada de cerca y en macizo, en los dos temas, comparada con las referencias. Hay otra pista de especies en su propia rama: no salgas de tu worktree; si necesitas cambiar el motor, el cambio más chico posible y dilo en tu informe. ` +
    `Avanza flor por flor y avisa cada una. Primero plan.md. Al terminar: informe.md, pruebas y check en verde, commit en tu rama.`,
    { label: `hace:${p.id}`, phase: 'Especies', schema: HACE, effort: 'high' })
  const rev = await conReintento(
    `Eres el revisor de la pista ${p.id} de la tanda de flores de la librería plantas, con ojos nuevos. ` + ctx(p.id, `${p.id}-revision`, p.puerto) +
    `El implementador resumió: ${hecho ? String(hecho.resumen).slice(0, 1200) : '(se cayó)'}. Intenta demostrar que no cumple: especies que no se reconocen, colores falsos, crecimiento que no es el de la planta, poca variedad, pétalos de papel, presupuesto, penetración, páginas rotas. Mira y mide tú; arregla lo que encuentres; avisa con «Corregida: …» lo que cambie a la vista. Al terminar: pruebas y check en verde, commit, revision.md.`,
    { label: `revisa:${p.id}`, phase: 'Especies', schema: REVISA, effort: 'high' })
  return { pista: p.id, hecho, rev }
})())
const estado = rs.map((r, i) => r ? `${r.pista}: ${r.hecho ? (r.hecho.verde ? 'verde' : 'NO verde') : 'CAÍDA'}, revisión ${r.rev ? r.rev.veredicto : 'CAÍDA'}` : `${PISTAS[i].id}: sin resultado`).join('\n')
log(estado)

phase('Fusión')
const fusion = await conReintento(
  `Eres el agente de fusión de las especies de flores de la librería plantas. ` + base +
  `Repo ${REPO}, rama main (aquí sí haces commits; no toques el vite de Nico en el 5281). Fusiona f2-jardin y f3-silvestres, una a la vez, resolviendo conflictos con las dos intenciones; pruebas y check después de cada una. Estado:\n${estado}\n` +
  `Mira el resultado en el navegador (puerto 5394, sesión fusion-flores). Escribe ${REPO}/informes/2026-10-flores/fusion.md, commit en main y avisa con telar mensaje Plants qué flores quedaron en main (se ven en http://localhost:5281).`,
  { label: 'fusión', phase: 'Fusión', schema: FUSION, effort: 'high' })

phase('Integración')
const integ = await conReintento(
  `Eres el agente de integración de la tanda de flores de la librería plantas. ` + base +
  `Repo ${REPO}, rama main (commits en main; no toques el vite de Nico en el 5281), puerto 5395, sesión integracion-flores. Lee las notas de las pistas en ${REPO}/informes/2026-10-flores/. ` +
  `Haz la pista 4 del encargo: el vivero con una familia «flores», una sección de flores en la demo que choque con el DOM, flores en la landing, el README.md y ARQUITECTURA-3D.md al día, informes/2026-10-flores/README.md. Todo en presupuesto, en los dos temas y a 390 px, penetración 0. npm run sitio y npm run tienda compilando. No publiques nada. Escribe ${REPO}/informes/2026-10-flores/integracion.md, commit en main y avisa con telar mensaje Plants.`,
  { label: 'integración', phase: 'Integración', schema: HACE, effort: 'high' })

phase('Revisión final')
const final = await conReintento(
  `Eres el revisor final de la tanda de flores de la librería plantas, con ojos nuevos. ` + base +
  `Repo ${REPO}, rama main (commits en main; no toques el vite de Nico en el 5281), puerto 5396, sesión revision-flores. ` +
  `Responde los tres pedidos de Nico uno por uno, con evidencia: ¿crecen de maneras realistas?, ¿se ven realistas?, ¿hay mucha variedad? Capturas lado a lado con fotos descritas en las referencias, pocas y comprimidas, en ${REPO}/informes/2026-10-flores/revision-final/. Busca lo que se rompió. Arregla lo chico; lo grande, escrito. Al terminar: pruebas y check en verde, commit en main y ${REPO}/informes/2026-10-flores/revision-final/revision.md.`,
  { label: 'revisión final', phase: 'Revisión final', schema: REVISA, effort: 'high' })

return { referencias: refs, motor, revMotor, fusionMotor: fm, especies: rs, fusion, integracion: integ, final, caidos }
