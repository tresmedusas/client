import type { WarpLook } from './edge-warp.js'

/**
 * La transición al abrir un caso desde su card del showcase, y al volver de
 * él (pedidos del usuario, 2026-11-26). De tres demos, el usuario eligió
 * `open` (2026-11-27; antes había elegido `swallow`, que queda guardada en el
 * banco de pruebas; la zambullida se descartó). Cada una tiene dos fases:
 * `out`, todavía en la página de la que se sale, y `in`, ya en la nueva. Entre
 * las dos cambia la página, siempre tapada (por el velo de papel o por la card).
 *
 * - `open`: la card se abre en su página. Las demás cosas se apagan bajo un
 *   velo del color del cliente (pedido del usuario, 2026-12-30; antes, de
 *   papel) y la card queda. En la página del caso, el color, que llenó la
 *   ventana, se recoge hasta ser el de la portada (`flood`), y la card pierde
 *   su marco mientras viaja hasta el lugar de su previsualización. Al volver
 *   al showcase (el botón de volver o la navbar), lo mismo de vuelta (pedido
 *   del usuario, 2026-11-27): la previsualización queda sola bajo el velo y
 *   viaja hasta su card en el showcase, que recupera su marco.
 * - `swallow`: los bordes se tragan el showcase. Las franjas crecen hasta
 *   juntarse en el centro, estirando todo, y la página del caso aparece
 *   cuando se retiran. Al volver al showcase, lo mismo de vuelta.
 */
export type TransitionKind = 'open' | 'swallow'

export const TRANSITION_KINDS: readonly { kind: TransitionKind; label: string }[] = [
  { kind: 'open', label: 'La card se abre en su página' },
  { kind: 'swallow', label: 'Los bordes se tragan el showcase' },
]

/** La que se usa (pedido del usuario, 2026-11-27). En desarrollo se puede probar la otra en el banco de pruebas. */
export const CASE_TRANSITION: TransitionKind = 'open'

export type TransitionPhase = 'idle' | 'out' | 'in'

/** Duración de cada fase (s). */
export const TRANSITION_DURATION: Record<TransitionKind, { out: number; in: number }> = {
  open: { out: 0.35, in: 0.75 },
  swallow: { out: 0.6, in: 0.7 },
}

/** Un rectángulo en la ventana: centro (origen en el centro de la ventana, y hacia arriba) y tamaño, px CSS. */
export interface ScreenRect {
  x: number
  y: number
  width: number
  height: number
  /** El marco del color del cliente (`caseCardLayout`): 1 en el showcase, 0 en las demás páginas. @default 0 */
  frame?: number
  /** Escala con la que se dibuja la card (el magnify de la entrada del showcase); el tamaño ya la incluye. @default 1 */
  scale?: number
}

/** Cómo se ve la transición en un momento. */
export interface TransitionView {
  /** Velo sobre el contenido (0 a 1): del color del cliente si viaja una card; si no, de papel. */
  veil: number
  /** Cuánto llena la ventana el color de la portada, en la página del caso que se abre (1 = entera, 0 = la portada). */
  flood: number
  /** La card que viaja sobre el velo; `null` sin card. */
  card: ScreenRect | null
  /** Cuánto se tragan los bordes (0 a 1): las franjas llegan al centro. */
  swallow: number
}

export const IDLE_VIEW: TransitionView = { veil: 0, flood: 0, card: null, swallow: 0 }

const clamp01 = (t: number) => Math.min(1, Math.max(0, t))
/** Suave en los dos extremos. */
export const smooth = (t: number) => {
  const x = clamp01(t)
  return x * x * (3 - 2 * x)
}
/** Arranca rápido y llega lento. */
export const easeOut = (t: number) => 1 - (1 - clamp01(t)) ** 3
/** Arranca y llega lento. */
export const easeInOut = (t: number) => {
  const x = clamp01(t)
  return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2
}

/**
 * La card al salir, si quedó fuera de una ventana de `height` px: justo detrás
 * del borde. Con el cuerpo de un caso scrolleado, su previsualización está
 * miles de px más arriba, y la card cruzaría la ventana de un salto.
 */
export function nearWindow(rect: ScreenRect, height: number): ScreenRect {
  const edge = (height + rect.height) / 2
  return { ...rect, y: Math.min(edge, Math.max(-edge, rect.y)) }
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t

export function mixRect(a: ScreenRect, b: ScreenRect, t: number): ScreenRect {
  return {
    x: mix(a.x, b.x, t),
    y: mix(a.y, b.y, t),
    width: mix(a.width, b.width, t),
    height: mix(a.height, b.height, t),
    frame: mix(a.frame ?? 0, b.frame ?? 0, t),
    scale: mix(a.scale ?? 1, b.scale ?? 1, t),
  }
}

/**
 * Cómo se ve la transición: `from`, dónde está la card al salir (la que se
 * tocó en el showcase, o la previsualización del caso al volver); `to`, dónde
 * queda en la página nueva (la informa la página: hasta entonces, la fase
 * `in` espera). `opening`: la página nueva es la de un caso, y el color se
 * recoge en ella en lugar de irse con el velo.
 */
export function transitionView(
  kind: TransitionKind,
  phase: TransitionPhase,
  t: number,
  from: ScreenRect | null,
  to: ScreenRect | null,
  opening = false,
): TransitionView {
  if (phase === 'idle') return IDLE_VIEW
  if (kind === 'swallow') {
    // Afuera, las franjas se cierran y al final el papel tapa; adentro, al revés.
    return phase === 'out'
      ? { ...IDLE_VIEW, veil: smooth((t - 0.6) / 0.4), swallow: easeInOut(t) }
      : { ...IDLE_VIEW, veil: 1 - smooth(t / 0.45), swallow: 1 - easeOut(t) }
  }
  if (!from) return { ...IDLE_VIEW, veil: phase === 'out' ? smooth(t) : 1 - smooth(t) }
  if (phase === 'out') return { ...IDLE_VIEW, veil: smooth(t), card: from }
  // Hasta que la página nueva se mide, el velo la tapa.
  if (!to) return { ...IDLE_VIEW, veil: 1, card: from }
  const card = mixRect(from, to, easeInOut(t))
  // El marco se va antes de que haya papel debajo de la card, y al volver llega cuando ya lo hay.
  card.frame = mix(from.frame ?? 0, to.frame ?? 0, opening ? smooth(t / 0.6) : smooth((t - 0.4) / 0.6))
  return opening ? { ...IDLE_VIEW, flood: 1 - easeInOut(t), card } : { ...IDLE_VIEW, veil: 1 - smooth((t - 0.3) / 0.7), card }
}

/**
 * Opacidad de la card que viaja sobre la que se tocó, cuando esa estaba en
 * medio de su video: la que viaja lleva la imagen, y entra fundida para que
 * el cuadro no salte. Sin video es la misma imagen: opaca desde el principio.
 */
export function cardFade(phase: TransitionPhase, t: number, video: boolean): number {
  return video && phase === 'out' ? smooth(t / 0.7) : 1
}

/** Las franjas, con lo que se tragan los bordes: en 1 llegan al centro (`along`: px de ventana en el eje del scroll). */
export function swallowBand(band: number, along: number, swallow: number): number {
  return mix(band, along / 2, swallow)
}

/** El look de los bordes mientras se tragan el contenido: más estirado, abierto, separado y difuso. */
export function swallowLook(look: WarpLook, swallow: number): WarpLook {
  if (swallow <= 0) return look
  const s = swallow
  return {
    ...look,
    stretch: mix(look.stretch, 0.95, s),
    spread: mix(look.spread, 3, s),
    aberration: mix(look.aberration, 1, s),
    split: mix(look.split, 40, s),
    blur: mix(look.blur, 80, s),
    ripple: mix(look.ripple, 24, s),
  }
}
