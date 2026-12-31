/**
 * Casos de éxito en la home («Lupa», pedido del usuario, 2026-12-02): el
 * layout de las cards y el vidrio que aparece en la card bajo el puntero, como
 * funciones puras. Coordenadas de la fila: origen en su esquina de arriba a la
 * izquierda, la y hacia abajo, en px CSS.
 */

/** Los valores del vidrio y de las cards, los que ajustó el usuario en el banco de pruebas (2026-12-02). */
export interface CasesLook {
  /** Cards por fila en escritorio y en un teléfono. */
  columns: number
  compactColumns: number
  /** Entre dos cards (px). */
  gap: number
  compactGap: number
  /**
   * Proporción ancho / alto de una card (1.5 = 3:2, apaisada), en escritorio y
   * en un teléfono. Es la más alta: el ancho no depende de ella.
   */
  aspect: number
  compactAspect: number
  /** Ancho máximo de las cards juntas (px), y como mucho esta fracción de la ventana. */
  maxWidth: number
  widthFraction: number
  /** Ancho de las cards juntas en un teléfono, como fracción de la ventana. */
  compactFraction: number
  /**
   * Ancho mínimo de cada card (px), en escritorio y en un teléfono (pedido del
   * usuario, 2026-12-02: 600 en escritorio). Si no entran en la ventana,
   * desbordan a los costados y se arrastran. 0 = sin mínimo.
   */
  minCardWidth: number
  compactMinCardWidth: number
  /**
   * En escritorio, si las cards no entran en el alto: 1, bajan de alto (más
   * apaisadas) y el ancho queda; 0, mantienen la proporción y la escena
   * scrollea adentro.
   */
  fitHeight: number
  /** En escritorio, alto mínimo de una card (px): por debajo, la escena scrollea adentro. */
  minHeight: number
  /** Rapidez con que el vidrio aparece y se va (1/s). */
  appearSpeed: number
  /** Tamaño del vidrio al empezar a aparecer, como fracción del suyo (1 = no crece). */
  appearFrom: number
  /** Cuánto sobresale el vidrio de la card, por lado (px). */
  pad: number
  compactPad: number
  /** Cuánto agranda el vidrio la card que tiene debajo. */
  magnify: number
  /** Cuánto se corre el vidrio hacia el puntero, como fracción de lo que el puntero se aleja del centro de la card. */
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
  /** Entre las cards y el botón «Conocer más trabajos» (px). */
  ctaGap: number
}

/**
 * La proporción es la de las capturas, 16:10 (2026-12-30; antes 1.3 y 3:2): más
 * altas, la card les cortaba los costados y con ellos los textos.
 */
export const CASES_LOOK: CasesLook = {
  columns: 4,
  compactColumns: 1,
  gap: 20,
  compactGap: 12,
  aspect: 1.6,
  compactAspect: 1.6,
  maxWidth: 1600,
  widthFraction: 0.9,
  compactFraction: 0.92,
  minCardWidth: 600,
  compactMinCardWidth: 0,
  fitHeight: 1,
  minHeight: 160,
  appearSpeed: 14,
  appearFrom: 0.96,
  pad: 6,
  compactPad: 4,
  magnify: 1.05,
  pull: 0.035,
  zoomSpeed: 9,
  bevel: 43,
  bevelDepth: 36,
  refraction: 1.5,
  specular: 0.25,
  rim: 0.35,
  shadow: 0.08,
  shadowSpread: 12,
  shadowOffset: 4,
  ctaGap: 48,
}

export interface CasesWall {
  columns: number
  rows: number
  gap: number
  cardWidth: number
  cardHeight: number
  /** Tamaño de la fila entera. */
  width: number
  height: number
}

/**
 * Las cards apaisadas (pedido del usuario, 2026-12-02: no verticales), en una
 * grilla centrada de `columns` por fila (una columna en un teléfono). El
 * ancho sale solo de los controles de ancho: tan anchas como `maxWidth` y
 * `widthFraction` de la ventana, y nunca menos que `minCardWidth` cada una,
 * aunque desborden a los costados (ahí se arrastran). El alto sale de la
 * proporción; en escritorio, con `fitHeight`, baja hasta entrar en
 * `available` (el alto bajo el encabezado), sin bajar de `minHeight`. En un
 * teléfono no baja: la escena scrollea adentro.
 */
export function casesWall(viewportWidth: number, available: number, compact: boolean, count: number, look: CasesLook = CASES_LOOK): CasesWall {
  const columns = Math.max(1, Math.min(count, compact ? look.compactColumns : look.columns))
  const rows = Math.max(1, Math.ceil(count / columns))
  const gap = compact ? look.compactGap : look.gap
  const aspect = compact ? look.compactAspect : look.aspect
  const widest = compact ? viewportWidth * look.compactFraction : Math.min(look.maxWidth, viewportWidth * look.widthFraction)
  const cardWidth = Math.max(compact ? look.compactMinCardWidth : look.minCardWidth, (widest - gap * (columns - 1)) / columns)
  let cardHeight = cardWidth / aspect
  if (!compact && look.fitHeight >= 0.5) {
    const fit = (available - gap * (rows - 1)) / rows
    cardHeight = Math.max(look.minHeight, Math.min(cardHeight, fit))
  }
  return {
    columns,
    rows,
    gap,
    cardWidth,
    cardHeight,
    width: columns * cardWidth + (columns - 1) * gap,
    height: rows * cardHeight + (rows - 1) * gap,
  }
}

/** Margen que deja el arrastre entre las cards y el borde de la ventana, al llegar a cada punta (px). */
export const PAN_MARGIN = 24

/**
 * Cuánto se pueden arrastrar las cards hacia cada lado (px) cuando desbordan
 * la ventana: hasta ver cada punta con `PAN_MARGIN` de aire. 0 si entran.
 */
export function panRange(wall: CasesWall, viewportWidth: number): number {
  return Math.max(0, (wall.width - (viewportWidth - 2 * PAN_MARGIN)) / 2)
}

export interface Point {
  x: number
  y: number
}

/** El centro de la card `i`. */
export function cellCenter(wall: CasesWall, i: number): Point {
  return {
    x: (i % wall.columns) * (wall.cardWidth + wall.gap) + wall.cardWidth / 2,
    y: Math.floor(i / wall.columns) * (wall.cardHeight + wall.gap) + wall.cardHeight / 2,
  }
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

/** La card bajo un punto: la mitad del espacio entre dos cards es de cada una, y lo de afuera, de la más cercana. */
export function cellAt(wall: CasesWall, point: Point, count: number): number {
  const column = clamp(Math.floor((point.x + wall.gap / 2) / (wall.cardWidth + wall.gap)), 0, wall.columns - 1)
  const row = clamp(Math.floor((point.y + wall.gap / 2) / (wall.cardHeight + wall.gap)), 0, wall.rows - 1)
  return Math.min(count - 1, row * wall.columns + column)
}

/**
 * El vidrio de cada card (pedido del usuario, 2026-12-02: aparece en la card
 * bajo el puntero, sin viajar): dónde está el de la card con el puntero (se
 * corre apenas hacia él), hacia dónde agranda, cuánto está agrandada cada card
 * y cuánto se ve el vidrio de cada una.
 */
export interface Lens {
  x: number
  y: number
  /** Hacia dónde agranda: el puntero, dentro de la card. */
  focus: Point
  zooms: number[]
  /** Cuánto se ve el vidrio de cada card, de 0 a 1. */
  levels: number[]
}

/** El vidrio quieto en la card `active`, agrandándola hacia su centro; con `active` en -1, en ninguna. */
export function restLens(wall: CasesWall, active: number, count: number, look: CasesLook = CASES_LOOK): Lens {
  const c = cellCenter(wall, Math.max(0, active))
  return {
    x: c.x,
    y: c.y,
    focus: c,
    zooms: Array.from({ length: count }, (_, i) => (i === active ? look.magnify : 1)),
    levels: Array.from({ length: count }, (_, i) => (i === active ? 1 : 0)),
  }
}

/** El vidrio de la card `i`: dónde está y su tamaño, que crece un poco mientras aparece. */
export function glassOf(
  wall: CasesWall,
  lens: Lens,
  i: number,
  active: number,
  compact: boolean,
  look: CasesLook = CASES_LOOK,
): { x: number; y: number; width: number; height: number } {
  const c = i === active ? { x: lens.x, y: lens.y } : cellCenter(wall, i)
  const pad = compact ? look.compactPad : look.pad
  const scale = look.appearFrom + (1 - look.appearFrom) * (lens.levels[i] ?? 0)
  return { x: c.x, y: c.y, width: (wall.cardWidth + 2 * pad) * scale, height: (wall.cardHeight + 2 * pad) * scale }
}

/** Acerca `v` a `to` con un resorte sin rebote: la fracción que avanza depende del tiempo, no de los cuadros. */
const approach = (v: number, to: number, dt: number, speed: number) => v + (to - v) * (1 - Math.exp(-dt * speed))

/**
 * Un paso del vidrio: el de la card `active` aparece, corrido apenas hacia el
 * puntero, y los demás se van; con `active` en -1 se van todos. La card con
 * el vidrio se agranda hacia el puntero (al aparecer, desde él) y las demás
 * vuelven a su tamaño. Con `motion` en falso, de una vez.
 */
export function stepLens(lens: Lens, wall: CasesWall, active: number, pointer: Point | null, dt: number, motion: boolean, look: CasesLook = CASES_LOOK): Lens {
  const rest = restLens(wall, active, lens.zooms.length, look)
  const c = cellCenter(wall, Math.max(0, active))
  const half = { x: wall.cardWidth / 2, y: wall.cardHeight / 2 }
  const aim = active >= 0 && pointer ? { x: clamp(pointer.x, c.x - half.x, c.x + half.x), y: clamp(pointer.y, c.y - half.y, c.y + half.y) } : c
  // Sin card, el vidrio que se va queda donde estaba.
  const target = active >= 0 ? { x: c.x + (aim.x - c.x) * look.pull, y: c.y + (aim.y - c.y) * look.pull } : { x: lens.x, y: lens.y }
  if (!motion) return { ...rest, x: target.x, y: target.y, focus: active >= 0 ? aim : lens.focus }

  const fresh = active >= 0 && lens.levels[active]! < 0.05
  return {
    x: target.x,
    y: target.y,
    focus: active < 0 ? lens.focus : fresh ? aim : { x: approach(lens.focus.x, aim.x, dt, look.zoomSpeed), y: approach(lens.focus.y, aim.y, dt, look.zoomSpeed) },
    zooms: lens.zooms.map((z, i) => approach(z, rest.zooms[i]!, dt, look.zoomSpeed)),
    levels: lens.levels.map((l, i) => approach(l, rest.levels[i]!, dt, look.appearSpeed)),
  }
}

/** El vidrio llegó: ninguna medida se mueve más de 0.05 px (0.0005 de aumento, 0.001 de cuánto se ve) de un paso al otro. */
export function lensSettled(a: Lens, b: Lens): boolean {
  const near = (p: number, q: number, e = 0.05) => Math.abs(p - q) < e
  return (
    near(a.x, b.x) &&
    near(a.y, b.y) &&
    near(a.focus.x, b.focus.x) &&
    near(a.focus.y, b.focus.y) &&
    a.zooms.every((z, i) => near(z, b.zooms[i]!, 0.0005)) &&
    a.levels.every((l, i) => near(l, b.levels[i]!, 0.001))
  )
}
