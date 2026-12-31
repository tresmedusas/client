/**
 * La fila de casos (el showcase y «Casos de éxito» de la home), como
 * funciones puras: dónde va cada card, y cómo se decide y termina un gesto de
 * costado en la home. En el showcase la fila la mueve el scroll de la página.
 */
import type { ScreenRect } from './case-transition.js'

/** Distancia de cada card al centro de la ventana (px, + a la derecha). `step`: de una card a la siguiente; `slide`: cuánto se corrió la fila. */
export function rowOffsets(count: number, step: number, slide: number): number[] {
  return Array.from({ length: count }, (_, i) => i * step - slide)
}

/** La card que pasa por el centro de la ventana; -1, ninguna. */
export function centeredCase(offsets: readonly number[], step: number): number {
  return offsets.findIndex((x) => Math.abs(x) < step / 2)
}

/** Dónde está una card en la ventana, con su marco: de dónde sale la transición al abrirla, y adónde llega al volver. `top`: su borde de arriba. */
export function rowRect(offset: number, top: number, card: { width: number; height: number }, scale = 1): ScreenRect {
  return { x: offset * scale, y: top - (card.height * scale) / 2, width: card.width * scale, height: card.height * scale, frame: 1, scale }
}

/** Cuánto está en pantalla la escena de la fila (0 a 1), corrida `d` escenas: se va entera a media escena. */
export function rowPresence(d: number): number {
  const t = Math.min(1, Math.abs(d) / 0.5)
  return 1 - t * t * (3 - 2 * t)
}

/**
 * Cuánto se encienden las franjas de los costados en la home (0 a 1), con la
 * escena de la fila corrida `d` escenas: crecen desde los bordes mientras
 * llega y se achican mientras se va, y las de arriba y abajo hacen lo contrario.
 */
export function sideBands(d: number): number {
  const t = Math.min(1, Math.max(0, (Math.abs(d) - 0.05) / 0.55))
  return 1 - t * t * (3 - 2 * t)
}

// ── De quién es la rueda ─────────────────────────────────────────

export type WheelAxis = 'x' | 'y'

/** El gesto de rueda en curso: su eje, cuando se decide, y lo que se movió sin repartir. */
export interface WheelLock {
  axis: WheelAxis | null
  dx: number
  dy: number
  /** Px seguidos claramente en el otro eje. */
  turn: number
  /** Momento del último evento (ms). */
  last: number
}

export const NO_WHEEL: WheelLock = { axis: null, dx: 0, dy: 0, turn: 0, last: -Infinity }

/** Px a partir de los cuales se decide el eje: el primer evento de un trackpad es ruido. */
const WHEEL_SLOP = 4
/** Sin eventos durante esto (ms), el que sigue es otro gesto. */
export const WHEEL_GAP = 150
/**
 * Un gesto nuevo encima de la inercia del anterior no deja pausa: cambia de
 * eje con esta distancia seguida (px) en el otro, con esta ventaja. Una
 * diagonal nunca la junta, así que no titila entre los dos.
 */
const WHEEL_TURN = 24
const WHEEL_DOMINANCE = 2.5

/**
 * Reparte un evento de rueda entre la página (`y`) y la fila (`x`): el gesto
 * entero es de uno de los dos, el que ganó al empezar; empatados, la página.
 */
export function lockWheel(lock: WheelLock, dx: number, dy: number, now: number): { lock: WheelLock; move: { axis: WheelAxis; delta: number } | null } {
  const from = now - lock.last > WHEEL_GAP ? NO_WHEEL : lock
  if (from.axis === null) {
    const x = from.dx + dx
    const y = from.dy + dy
    if (Math.max(Math.abs(x), Math.abs(y)) < WHEEL_SLOP) return { lock: { ...from, dx: x, dy: y, last: now }, move: null }
    const axis = Math.abs(x) > Math.abs(y) ? 'x' : 'y'
    return { lock: { axis, dx: 0, dy: 0, turn: 0, last: now }, move: { axis, delta: axis === 'x' ? x : y } }
  }
  const [own, other] = from.axis === 'x' ? [dx, dy] : [dy, dx]
  const turn = Math.abs(other) > WHEEL_DOMINANCE * Math.abs(own) ? from.turn + other : 0
  if (Math.abs(turn) >= WHEEL_TURN) {
    const axis = from.axis === 'x' ? 'y' : 'x'
    return { lock: { axis, dx: 0, dy: 0, turn: 0, last: now }, move: { axis, delta: turn } }
  }
  return { lock: { ...from, turn, last: now }, move: { axis: from.axis, delta: own } }
}

// ── Dónde queda la fila ──────────────────────────────────────────
// La posición va en cards (0 = la primera centrada): no depende del tamaño de la ventana.

/** Lo más que se estira la fila más allá de una punta (cards), y cuánto cede al empezar. */
const RUBBER_LIMIT = 0.22
const RUBBER_GIVE = 0.5

/** La posición que se ve con la fila llevada a `raw`: más allá de las puntas cede cada vez menos. */
export function rubber(raw: number, count: number): number {
  const end = Math.max(0, count - 1)
  const edge = Math.min(end, Math.max(0, raw))
  const over = raw - edge
  return edge + (Math.sign(over) * RUBBER_LIMIT * Math.abs(over) * RUBBER_GIVE) / (RUBBER_LIMIT + Math.abs(over) * RUBBER_GIVE)
}

/** Con este recorrido (cards), un gesto ya pasa de card aunque la más cercana sea la de antes: una muesca de rueda alcanza. */
const NUDGE = 0.05

/**
 * La card en la que termina un gesto que tomó la fila en `start` y llegaría a
 * `at`: la más cercana, y por lo menos la siguiente a `origin` (la centrada, o
 * a la que iba) hacia donde fue el gesto.
 */
export function snapCard(origin: number, start: number, at: number, count: number): number {
  const nearest = Math.round(at)
  const travel = at - start
  const card = Math.abs(travel) <= NUDGE ? nearest : travel > 0 ? Math.max(nearest, origin + 1) : Math.min(nearest, origin - 1)
  return Math.min(Math.max(0, count - 1), Math.max(0, card))
}

/** La velocidad con la que arranca el resorte que centra: la que trae, sin pasarse de largo a `remaining` de su destino. */
export function settleVelocity(remaining: number, velocity: number, stiffness: number): number {
  if (velocity * remaining <= 0) return velocity
  return Math.sign(velocity) * Math.min(Math.abs(velocity), stiffness * Math.abs(remaining))
}
