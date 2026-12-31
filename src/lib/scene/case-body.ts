/**
 * El cuerpo de la página de un caso (pedido del usuario, 2026-12-30;
 * DESIGN.md §5): resumen, historia, proceso, preguntas y otros casos. Acá está
 * la parte pura: medidas, tiempos y poses. Cada bloque se dibuja en su
 * componente (`case-summary.svelte`, `case-story.svelte`, …), de y = 0 hacia
 * abajo, y entra una sola vez, con un reloj (`block-entrance.svelte.ts`).
 *
 * Las distancias de este módulo crecen hacia abajo; el componente les cambia
 * el signo.
 */

import { FIGURE } from '$lib/tokens.js'
import { CASE_FRAME } from './case-card.js'
import { easeInOut } from './case-transition.js'
import { easeOut } from './entrance.js'

export const CASE_BODY_LOOK = {
  /** Líneas finas de grillas y filas: la tinta casi transparente. */
  lineOpacity: 0.1,
  /** Un bloque entra cuando esta fracción de la ventana ya lo muestra. */
  enterAt: 0.1,
  /**
   * Se dibuja desde esto antes de entrar a la ventana (px): en un iPhone, el
   * contenido también se ve detrás de las barras, fuera de la zona libre.
   */
  margin: 120,
  /**
   * Lo que sigue al título no lo espera: arranca con él (s). Quien llega
   * scrolleando rápido tiene que poder leer el bloque enseguida.
   */
  contentAt: 0.24,

  summary: {
    headGap: 72,
    compactHeadGap: 48,
    numberSize: 72,
    compactNumberSize: 44,
    /** Del número a su texto. */
    numberGap: 10,
    /** Cuánto tarda un número en contar (s). */
    count: 1.3,
    factsGap: 80,
    compactFactsGap: 56,
    /** Aire arriba y abajo de cada dato, hasta la línea. */
    factPad: 28,
    compactFactPad: 22,
  },

  story: {
    mediaWidth: 960,
    aspect: 1.6,
    /** Del campo de color a la imagen (px). */
    inset: 44,
    compactInset: 12,
    radius: 12,
    /** La imagen se pide cuando le falta esto para entrar (px): llega antes que el scroll. */
    preload: 1600,
    captionGap: 40,
    compactCaptionGap: 26,
    titleGap: 14,
    /** Entre un paso y el siguiente. */
    stepGap: 168,
    compactStepGap: 96,
    /** La imagen llega apenas más grande y se asienta. */
    zoom: 1.05,
    /** Cuánto tarda la imagen (s): es grande, se asienta más despacio que un texto. */
    duration: 0.8,
  },

  process: {
    /** Aire del color arriba del título y abajo de las hojas. */
    padBlock: 128,
    compactPadBlock: 80,
    /** El surco del trazo, en el tono de lo escrito sobre el color. */
    trackOpacity: 0.28,
    headGap: 64,
    compactHeadGap: 44,
    /** Del trazo del avance a las hojas. */
    lineGap: 28,
    lineWidth: 2,
    gap: 16,
    compactGap: 24,
    padX: 20,
    padTop: 32,
    padBottom: 28,
    titleSize: 23,
    titleGap: 12,
    /** Del texto a lo que quedó de la etapa. */
    factsGap: 26,
    /** Alto de la línea con el tilde, y de ahí al texto. */
    ruleHeight: 12,
    ruleGap: 10,
    factGap: 16,
    /** Giro de cada hoja en la pila (grados), de la de arriba a la de abajo. */
    angles: [-1.4, 2.6, -3.8, 4.6],
    /** Corrimiento de cada hoja en la pila (px). */
    offsets: [
      [0, 0],
      [7, 3],
      [-6, 5],
      [4, 8],
    ],
    /** La pila llega: cuánto sube (px), cuánto tarda cada hoja (s) y cada cuánto cae la siguiente (s). */
    arriveRise: 44,
    arrive: 0.5,
    arriveStep: 0.05,
    /** La pila, quieta un momento (s). */
    hold: 0.12,
    /** Cada hoja va a su lugar: cuánto tarda (s) y cuánto espera la siguiente (s). */
    spread: 0.85,
    spreadStep: 0.05,
    /** El trazo cruza las etapas (s). */
    line: 2.2,
    /** Un tilde (s) y la espera del siguiente de la misma hoja (s). */
    tick: 0.4,
    tickStep: 0.15,
    /** Cuánto se ve un dato antes de su tilde. */
    pending: 0.55,
  },

  faq: {
    width: 760,
    answerWidth: 560,
    headGap: 48,
    compactHeadGap: 36,
    /** Aire arriba y abajo de cada pregunta. */
    pad: 26,
    compactPad: 22,
    /** Lo que se reserva a cada costado de la pregunta para el signo. */
    side: 48,
    compactSide: 34,
    /** El signo: largo y grosor de sus trazos. */
    sign: 14,
    signWidth: 1.5,
    /** Rapidez del resorte que abre y cierra una fila (rad/s). */
    stiffness: 17,
  },

  next: {
    headGap: 48,
    compactHeadGap: 36,
    gap: 32,
    compactGap: 20,
    /** Proporción de la imagen de cada card. */
    aspect: 1.6,
  },
} as const

export type ProcessLook = typeof CASE_BODY_LOOK.process

const clamp01 = (t: number) => Math.min(1, Math.max(0, t))

// ── Ventana ──────────────────────────────────────────────────────

/** Qué parte de un bloque muestra la ventana: sus bordes, en px desde el tope del bloque hacia abajo. */
export interface BlockView {
  top: number
  bottom: number
}

/** Algo entre `top` y `top + height` del bloque está en la ventana, o a menos de `margin`. */
export function inView(view: BlockView, top: number, height: number, margin = 0): boolean {
  return top < view.bottom + margin && top + height > view.top - margin
}

/** La ventana ya muestra lo bastante de lo que empieza en `top` para que entre. */
export function reached(view: BlockView, top: number, fraction: number = CASE_BODY_LOOK.enterAt): boolean {
  return view.bottom - top > (view.bottom - view.top) * fraction
}

/** Cuánto (0 a 1) de lo que empieza en `top` y mide `height` ya entró en la ventana, con el margen de `reached`. */
export function readTo(view: BlockView, top: number, height: number, fraction: number = CASE_BODY_LOOK.enterAt): number {
  return height > 0 ? clamp01((view.bottom - (view.bottom - view.top) * fraction - top) / height) : 1
}

// ── Historia ─────────────────────────────────────────────────────

/**
 * La imagen de un paso, dentro de su campo del color del cliente: el campo es
 * siempre 16:10; la imagen lo llena si ya viene sobre ese color (`bleed`) y,
 * si no, va adentro con el mismo margen en los cuatro lados.
 */
export function storyMedia(width: number, compact: boolean, bleed: boolean, look = CASE_BODY_LOOK.story) {
  const field = { width: Math.round(Math.min(width, look.mediaWidth)), height: 0 }
  field.height = Math.round(field.width / look.aspect)
  const inset = compact ? look.compactInset : look.inset
  return {
    field,
    image: bleed ? field : { width: field.width - inset * 2, height: field.height - inset * 2 },
    fieldRadius: bleed ? FIGURE.radius : look.radius + Math.min(inset, 16),
    imageRadius: bleed ? FIGURE.radius : look.radius,
  }
}

// ── Resumen ──────────────────────────────────────────────────────

/**
 * Desde dónde cuenta un número: con las mismas cifras que el final, así su
 * ancho no cambia mientras cuenta, y como mucho 100 antes: un año (1912) no
 * pasa por mil años que no significan nada.
 */
export function countFrom(value: number): number {
  if (value < 10) return 0
  return Math.max(10 ** (String(value).length - 1), value - 100)
}

/** Lo que muestra un número a `t` (0 a 1) de su cuenta. */
export function countAt(value: number, t: number): number {
  const from = countFrom(value)
  return Math.round(from + (value - from) * easeOut(t))
}

/** Un dato de la ficha en su grilla. */
export interface FactCell {
  row: number
  /** Borde izquierdo y ancho, en px. */
  x: number
  width: number
  /** Primera de su fila: no lleva línea a la izquierda. */
  first: boolean
}

/**
 * La grilla de la ficha: hasta `columns` por fila, con las filas parejas (5
 * datos son 3 y 2, no 4 y 1) y la última, si le faltan, centrada.
 */
export function factGrid(count: number, columns: number, width: number): FactCell[] {
  if (count === 0) return []
  const rows = Math.ceil(count / columns)
  const perRow = Math.ceil(count / rows)
  const cell = width / perRow
  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / perRow)
    const inRow = Math.min(perRow, count - row * perRow)
    const column = i - row * perRow
    return { row, x: (width - inRow * cell) / 2 + column * cell, width: cell, first: column === 0 }
  })
}

// ── Proceso ──────────────────────────────────────────────────────

/** Cuándo pasa cada cosa del proceso, en s desde que entra el bloque. */
export interface ProcessTimeline {
  /** Cuándo cae cada hoja en la pila: la de abajo, primero. */
  arrive: number[]
  /** Cuándo sale cada hoja a su lugar: la de arriba, primero. */
  spread: number[]
  /** Cuándo arranca el trazo. */
  line: number
  /** Cuándo pasa el trazo por el centro de cada hoja: desde ahí se tilda. */
  ticks: number[]
  end: number
}

/** `count`: cuántas hojas son; `start`: cuándo llega la primera. */
export function processTimeline(count: number, start: number, look: ProcessLook = CASE_BODY_LOOK.process): ProcessTimeline {
  const sheets = Array.from({ length: count }, (_, k) => k)
  const arrive = sheets.map((k) => start + (count - 1 - k) * look.arriveStep)
  const open = start + Math.max(0, count - 1) * look.arriveStep + look.arrive * 0.7 + look.hold
  const spread = sheets.map((k) => open + k * look.spreadStep)
  // El trazo no espera a que la última hoja se asiente.
  const line = (spread.at(-1) ?? open) + look.spread * 0.75
  const ticks = sheets.map((k) => line + (look.line * (k + 0.5)) / count)
  return { arrive, spread, line, ticks, end: line + look.line }
}

/** Dónde está una hoja, respecto de su lugar final. */
export interface SheetPose {
  /** Corrimiento del centro (px, la y hacia abajo). */
  dx: number
  dy: number
  /** Giro (rad). */
  angle: number
  opacity: number
  /** Cuánto se despega del papel (1 en la pila, 0 en su lugar): su sombra. */
  lift: number
  /** Cuánto se ve lo escrito: en la pila, solo la hoja de arriba. */
  text: number
}

/**
 * La hoja `k` a los `time` s. `toStack` es lo que hay de su lugar al centro de
 * la pila (px).
 */
export function sheetPose(
  k: number,
  time: number,
  timeline: ProcessTimeline,
  toStack: { x: number; y: number },
  look: ProcessLook = CASE_BODY_LOOK.process,
): SheetPose {
  const arrived = easeOut((time - (timeline.arrive[k] ?? 0)) / look.arrive)
  const placed = easeInOut((time - (timeline.spread[k] ?? 0)) / look.spread)
  const away = 1 - placed
  const [ox = 0, oy = 0] = look.offsets[k % look.offsets.length] ?? []
  const degrees = look.angles[k % look.angles.length] ?? 0
  return {
    dx: (toStack.x + ox) * away,
    dy: (toStack.y + oy) * away + (1 - arrived) * look.arriveRise,
    angle: (degrees * Math.PI * away) / 180,
    opacity: arrived,
    lift: away,
    text: k === 0 ? 1 : clamp01((placed - 0.2) / 0.35),
  }
}

/** Cuánto del recorrido hizo el trazo (0 a 1): parejo, es el que marca el tiempo. */
export function lineAt(time: number, timeline: ProcessTimeline, look: ProcessLook = CASE_BODY_LOOK.process): number {
  return clamp01((time - timeline.line) / look.line)
}

// ── Preguntas ────────────────────────────────────────────────────

/** Cuánto se ve una respuesta con la fila abierta a `open` (0 a 1): entra cuando ya tiene lugar. */
export function answerOpacity(open: number): number {
  return easeInOut((open - 0.45) / 0.55)
}

// ── Otros casos ──────────────────────────────────────────────────

/** Una card del showcase de `width` de ancho, con la imagen en su proporción y el marco alrededor. */
export function nextCard(width: number, compact: boolean): { width: number; height: number } {
  const media = (width - CASE_FRAME.pad * 2) / CASE_BODY_LOOK.next.aspect
  return { width, height: Math.round(media + CASE_FRAME.pad + (compact ? CASE_FRAME.compactBand : CASE_FRAME.band)) }
}
