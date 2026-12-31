/**
 * La card de un caso, como funciones puras: el marco del color del cliente
 * con la previsualización adentro y una franja debajo para la marca, el
 * nombre y una línea (pedido del usuario, 2026-12-30). `frame` va de la
 * previsualización sola (0: los casos de la home y la página del caso) a la
 * card enmarcada (1: el showcase); la transición pasa por el medio.
 */
import { FIGURE } from '$lib/tokens.js'
import { PHONE_FILE } from './phone.js'

export interface CaseFrameLook {
  /** Del borde del marco a la previsualización (px), arriba y a los costados. */
  pad: number
  compactPad: number
  /** Alto de la franja de abajo (px), en escritorio y en un teléfono. */
  band: number
  compactBand: number
  /** Lado de la ficha de la marca (px). */
  mark: number
  compactMark: number
  /** De la ficha al texto (px): en un teléfono, al nombre y a la línea, que va debajo. */
  markGap: number
  compactMarkGap: number
  /** En un teléfono, cuánto entra el texto desde el borde de la previsualización (px): alineado con donde termina su esquina redondeada. */
  compactInset: number
  /** Cuerpo del nombre y de la línea (px). */
  name: number
  compactName: number
  line: number
  compactLine: number
  /** Entre el nombre y la línea (px). */
  textGap: number
  /** Desde qué `frame` se enciende lo que va en la franja: antes, no entra. */
  textFrom: number
}

export const CASE_FRAME: CaseFrameLook = {
  pad: 10,
  compactPad: 12,
  band: 88,
  compactBand: 112,
  mark: 44,
  compactMark: 32,
  markGap: 14,
  compactMarkGap: 10,
  compactInset: 4,
  name: 18,
  compactName: 17,
  line: 16,
  compactLine: 15,
  textGap: 3,
  textFrom: 0.6,
}

export interface CaseCardLayout {
  /** La previsualización: tamaño, y su borde de arriba desde el de la card (hacia abajo). */
  media: { width: number; height: number; top: number }
  /** Radio del marco, concéntrico con el de la previsualización. */
  radius: number
  /** Alto de la franja, y su centro desde el borde de arriba de la card (hacia abajo). */
  band: { height: number; center: number }
  /** Opacidad de lo que va en la franja (0 a 1). */
  text: number
}

/** Una card de `width` × `height`, con el marco en `frame` (0 a 1). */
export function caseCardLayout(width: number, height: number, frame: number, compact: boolean, look: CaseFrameLook = CASE_FRAME): CaseCardLayout {
  const f = Math.min(1, Math.max(0, frame))
  const pad = (compact ? look.compactPad : look.pad) * f
  const band = (compact ? look.compactBand : look.band) * f
  const t = Math.min(1, Math.max(0, (f - look.textFrom) / (1 - look.textFrom)))
  return {
    media: { width: Math.max(1, width - 2 * pad), height: Math.max(1, height - pad - band), top: pad },
    radius: FIGURE.radius + pad,
    band: { height: band, center: height - band / 2 },
    text: t * t * (3 - 2 * t),
  }
}

/**
 * El alto de la card de un teléfono: el marco, la franja y la captura entera,
 * casi cuadrada (`-square`). Es la misma en todas las ventanas: estirada hasta
 * llenar la pantalla se veía rara (pedido del usuario, 2026-12-31). Solo cede
 * si en `available` no entra, y nunca más apaisada que 1.4.
 */
export function compactCardHeight(width: number, available: number, look: CaseFrameLook = CASE_FRAME): number {
  const chrome = look.compactPad + look.compactBand
  const media = width - 2 * look.compactPad
  return Math.round(Math.max(media / 1.4, Math.min(media / PHONE_FILE.square, available - chrome)) + chrome)
}
