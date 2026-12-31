import { phoneMedia } from './phone.js'

/** Medidas de la portada de un caso (pedido del usuario, 2026-12-30), en px, en escritorio y en un teléfono. */
export const CASE_HERO = {
  /** Aire entre la navbar y la marca. */
  top: 36,
  compactTop: 20,
  /** Lado de la ficha de la marca. */
  mark: 46,
  /** De la marca al titular, y de la línea a la previsualización. */
  markGap: 26,
  compactMarkGap: 22,
  mediaGap: 52,
  compactMediaGap: 32,
  /** En una ventana baja, el aire de escritorio se achica hasta esta fracción: la previsualización tiene prioridad. */
  tightest: 0.5,
  /** Desde qué alto de área el aire va entero. */
  roomy: 772,
  /** La previsualización: ancho máximo, mínimo y proporción (16:10, la de las capturas). */
  mediaWidth: 960,
  minMediaWidth: 280,
  mediaAspect: 1.6,
  /** Hasta qué fracción de la previsualización llega el color: el resto apoya en el papel. */
  band: 0.62,
} as const

export interface CaseHeroLayout {
  /** Centro de la marca, tope del titular y tope de la previsualización, desde el tope del contenido y hacia abajo. */
  markY: number
  headTop: number
  mediaTop: number
  mediaWidth: number
  mediaHeight: number
  /** Dónde termina el color. */
  bandBottom: number
  /** Alto de la portada: hasta el borde de abajo de la previsualización. */
  height: number
}

/**
 * La portada en una columna de `width`, con el titular y la línea de
 * `headHeight` de alto. Entra entera en `area` px de alto (la ventana bajo la
 * navbar): la previsualización toma lo que queda.
 */
export function caseHeroLayout(width: number, headHeight: number, compact: boolean, area: number): CaseHeroLayout {
  const air = compact ? 1 : Math.min(1, Math.max(CASE_HERO.tightest, area / CASE_HERO.roomy))
  const markTop = compact ? CASE_HERO.compactTop : Math.round(CASE_HERO.top * air ** 2)
  const headTop = markTop + CASE_HERO.mark + Math.round((compact ? CASE_HERO.compactMarkGap : CASE_HERO.markGap) * air)
  const mediaTop = Math.round(headTop + headHeight + (compact ? CASE_HERO.compactMediaGap : CASE_HERO.mediaGap) * air)
  const room = (area - mediaTop) * CASE_HERO.mediaAspect
  // En un teléfono, vertical y del ancho de la columna: llena lo que queda de la ventana.
  const phone = compact ? phoneMedia(width, area - mediaTop, 1.4) : null
  const mediaWidth = phone?.width ?? Math.round(Math.max(CASE_HERO.minMediaWidth, Math.min(width, CASE_HERO.mediaWidth, room)))
  const mediaHeight = phone?.height ?? Math.round(mediaWidth / CASE_HERO.mediaAspect)
  return {
    markY: markTop + CASE_HERO.mark / 2,
    headTop,
    mediaTop,
    mediaWidth,
    mediaHeight,
    bandBottom: Math.round(mediaTop + mediaHeight * CASE_HERO.band),
    height: mediaTop + mediaHeight,
  }
}

/** Hasta dónde llega el color mientras la transición lo recoge: del borde de la ventana (`flood` 1) al de la portada (0). */
export function floodBottom(bandBottom: number, windowBottom: number, flood: number): number {
  return bandBottom + Math.max(0, windowBottom - bandBottom) * Math.min(1, Math.max(0, flood))
}
