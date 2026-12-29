/**
 * Lo que la ventana tiene detrás de las barras del navegador, como funciones
 * puras.
 *
 * Desde iOS 26, Safari dibuja la página también detrás de la barra de estado
 * y de la suya, que son translúcidas, pero solo la que scrollea: lo `fixed`
 * se recorta en la zona libre. Por eso el stage es ahí `absolute`, cubre toda
 * la ventana, y el documento queda scrolleado `top` píxeles: la zona libre
 * coincide con el layout viewport. El contenido se acomoda en ella; el fondo,
 * los bordes y las figuras llegan hasta el borde de la pantalla.
 */
export interface WindowInsets {
  /** Lo que tapan las barras arriba, en px CSS. */
  top: number
  /** Lo que tapan las barras abajo, en px CSS. */
  bottom: number
}

export const NO_INSETS: WindowInsets = { top: 0, bottom: 0 }

/**
 * Lo que ocupa la barra de Safari minimizada, con el teléfono vertical. Safari
 * no informa el alto de la barra de estado (`env(safe-area-inset-top)` da 0):
 * es lo que falta entre `100lvh` y la ventana, menos esto. Medido en iOS 27,
 * en un iPhone 18 Pro y un 17e.
 */
const MINIMIZED_BAR = 58

/** Safari de iPhone desde iOS 26: el único que dibuja la página detrás de sus barras. */
export function drawsBehindBars(userAgent: string): boolean {
  if (!/iPhone/.test(userAgent)) return false
  // Los otros navegadores de iOS y las webviews de las apps no llevan `Version/`.
  const version = /Version\/(\d+)/.exec(userAgent)
  return version !== null && Number(version[1]) >= 26
}

/**
 * Los márgenes que tapan las barras. `outer` es el alto de la ventana entera
 * (`outerHeight`); `free`, el de la zona libre (el layout viewport), y
 * `large`, el de `100lvh`.
 */
export function windowInsets(outer: number, free: number, large: number, landscape: boolean): WindowInsets {
  const covered = Math.max(0, outer - free)
  // Con el teléfono horizontal, la barra de Safari va arriba y no hay barra de estado.
  const top = landscape ? covered : Math.min(covered, Math.max(0, outer - large - MINIMIZED_BAR))
  return { top, bottom: covered - top }
}
