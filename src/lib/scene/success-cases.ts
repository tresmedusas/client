/**
 * Casos de éxito en la home, como funciones puras: el lugar de la fila entre
 * el título y el botón, y el vidrio que aparece sobre la captura de la card
 * centrada con el puntero encima. Lo que es de la fila en sí está en `case-row.ts`.
 */
import { CASE_LOOK, CTA_HEIGHT, NAV_SPACE, SCENE_BOTTOM, caseCard, type CaseLook } from './layout.js'

/** Los valores del vidrio, los que ajustó el usuario en el banco de pruebas (2026-12-02), y el aire de la escena. */
export interface CasesLook {
  /** Sobre el título, bajo la navbar: la escena llena la ventana, y sin él se tocan (px). */
  headTop: number
  /** Entre el título y las cards, y entre las cards y el botón (px). */
  headGap: number
  ctaGap: number
  compactHeadGap: number
  compactCtaGap: number
  /** Alto mínimo de una card en escritorio (px): por debajo, la escena scrollea adentro. */
  minHeight: number
  /** Rapidez con que el vidrio aparece y se va (1/s). */
  appearSpeed: number
  /** Tamaño del vidrio al empezar a aparecer, como fracción del suyo (1 = no crece). */
  appearFrom: number
  /** Cuánto sobresale el vidrio de la captura, por lado (px). */
  pad: number
  /** Cuánto agranda el vidrio la captura que tiene debajo. */
  magnify: number
  /** Cuánto se corre el vidrio hacia el puntero, como fracción de lo que el puntero se aleja del centro de la captura. */
  pull: number
  /** Rapidez con que el aumento llega al suyo (1/s). */
  zoomSpeed: number
  /** El vidrio (`Glass`): ancho y alto del bisel (px), refracción, brillo y canto. */
  bevel: number
  bevelDepth: number
  refraction: number
  specular: number
  rim: number
  /** Su sombra: opacidad (DESIGN.md §5: 0.1 como mucho), alcance y desplazamiento hacia abajo (px). */
  shadow: number
  shadowSpread: number
  shadowOffset: number
}

/**
 * El vidrio calza justo en la captura (2026-12-31; antes sobresalía 6 px y se
 * corría un 3,5 % hacia el puntero): si la pasa, tapa el marco del color del cliente.
 */
export const CASES_LOOK: CasesLook = {
  headTop: 16,
  headGap: 26,
  ctaGap: 24,
  compactHeadGap: 28,
  compactCtaGap: 28,
  minHeight: 280,
  appearSpeed: 14,
  appearFrom: 0.96,
  pad: 0,
  magnify: 1.05,
  pull: 0,
  zoomSpeed: 9,
  bevel: 43,
  bevelDepth: 36,
  refraction: 1.5,
  specular: 0.25,
  rim: 0.35,
  shadow: 0.08,
  shadowSpread: 12,
  shadowOffset: 4,
}

export interface CasesLayout {
  card: { width: number; height: number }
  /** De una card a la siguiente (px). */
  step: number
  /** Desde el tope del contenido (px, hacia abajo): las cards, el botón y el alto entero. */
  cardTop: number
  ctaTop: number
  height: number
}

/**
 * La card del showcase (`caseCard`), tan alta como la dejan el título y el
 * botón: todo entra en una ventana. `band`: las franjas de los costados.
 */
export function casesLayout(
  viewportWidth: number,
  viewportHeight: number,
  headHeight: number,
  compact: boolean,
  band: number,
  cases: CaseLook = CASE_LOOK,
  look: CasesLook = CASES_LOOK,
): CasesLayout {
  const headGap = compact ? look.compactHeadGap : look.headGap
  const ctaGap = compact ? look.compactCtaGap : look.ctaGap
  const cardTop = look.headTop + headHeight + headGap
  const free = viewportHeight - NAV_SPACE - SCENE_BOTTOM - cardTop - ctaGap - CTA_HEIGHT
  // En un teléfono la limita el ancho: no se achica, así la captura y el texto entran enteros.
  const card = caseCard(viewportWidth, compact ? Infinity : Math.max(look.minHeight, free), compact, band, cases)
  const ctaTop = cardTop + card.height + ctaGap
  return { card, step: card.width + (compact ? cases.compactGap : cases.gap), cardTop, ctaTop, height: ctaTop + CTA_HEIGHT }
}

export interface Point {
  x: number
  y: number
}

/** El vidrio sobre la captura de la card centrada. Origen en el centro de la captura, la y hacia arriba (px CSS). */
export interface Lens {
  x: number
  y: number
  /** Hacia dónde agranda: el puntero, dentro de la captura. */
  focus: Point
  zoom: number
  /** Cuánto se ve el vidrio, de 0 a 1. */
  level: number
}

export const NO_LENS: Lens = { x: 0, y: 0, focus: { x: 0, y: 0 }, zoom: 1, level: 0 }

/** El tamaño del vidrio sobre una captura de `width` × `height`: crece un poco mientras aparece. */
export function glassSize(width: number, height: number, lens: Lens, look: CasesLook = CASES_LOOK): { width: number; height: number } {
  const scale = look.appearFrom + (1 - look.appearFrom) * lens.level
  return { width: (width + 2 * look.pad) * scale, height: (height + 2 * look.pad) * scale }
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
/** Acerca `v` a `to` con un resorte sin rebote: la fracción que avanza depende del tiempo, no de los cuadros. */
const approach = (v: number, to: number, dt: number, speed: number) => v + (to - v) * (1 - Math.exp(-dt * speed))

/**
 * Un paso del vidrio: con el puntero sobre la card aparece, corrido apenas
 * hacia él, y agranda la captura hacia donde apunta; sin puntero (`null`) se
 * va, quieto donde estaba. Con `motion` en falso, de una vez.
 */
export function stepLens(lens: Lens, media: { width: number; height: number }, pointer: Point | null, dt: number, motion: boolean, look: CasesLook = CASES_LOOK): Lens {
  const half = { x: media.width / 2, y: media.height / 2 }
  const aim = pointer ? { x: clamp(pointer.x, -half.x, half.x), y: clamp(pointer.y, -half.y, half.y) } : lens.focus
  const at = pointer ? { x: aim.x * look.pull, y: aim.y * look.pull } : { x: lens.x, y: lens.y }
  const zoom = pointer ? look.magnify : 1
  const level = pointer ? 1 : 0
  if (!motion) return { ...at, focus: aim, zoom, level }
  // Recién aparece: agranda desde el puntero, sin venir de donde se fue.
  const fresh = lens.level < 0.05
  return {
    ...at,
    focus: fresh ? aim : { x: approach(lens.focus.x, aim.x, dt, look.zoomSpeed), y: approach(lens.focus.y, aim.y, dt, look.zoomSpeed) },
    zoom: approach(lens.zoom, zoom, dt, look.zoomSpeed),
    level: approach(lens.level, level, dt, look.appearSpeed),
  }
}

/** El vidrio llegó: ninguna medida se mueve más de 0.05 px (0.0005 de aumento, 0.001 de cuánto se ve) de un paso al otro. */
export function lensSettled(a: Lens, b: Lens): boolean {
  const near = (p: number, q: number, e = 0.05) => Math.abs(p - q) < e
  return near(a.x, b.x) && near(a.y, b.y) && near(a.focus.x, b.focus.x) && near(a.focus.y, b.focus.y) && near(a.zoom, b.zoom, 0.0005) && near(a.level, b.level, 0.001)
}
