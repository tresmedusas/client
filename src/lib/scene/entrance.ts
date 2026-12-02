/**
 * Entrada del contenido (pedido del usuario, 2026-12-02, elegida entre cinco
 * propuestas: «B + A»; DESIGN.md §5). Cuando una escena entra a la ventana,
 * su contenido aparece una sola vez, con un reloj y no con el scroll:
 *
 * - **Palabra por palabra (B):** cada palabra del título sube y pasa de papel
 *   a tinta, escalonada. También los titulares que rotan (el hero y el
 *   showcase): su rotación espera a que termine la entrada.
 * - **Tinta (A):** lo demás (etiqueta, intro, cards, temas) entra en bloques
 *   que suben y se encienden, de a uno.
 *
 * Acá está la parte pura: los tiempos, la curva y cuándo arranca. El reloj
 * vive en `entrance.svelte.ts`, uno por escena (`scene-slot.svelte`).
 */

import { headlineTokens } from '$lib/inline-headline.js'

export interface EntranceLook {
  /** La escena arranca su entrada cuando su corrimiento (`d`, en escenas) baja de esto. */
  enterAt: number
  /** Espera desde que arranca hasta el primer elemento (s). */
  start: number
  /** Un bloque (A): cuánto sube (px), cuánto tarda (s) y cuánto espera el siguiente (s). */
  rise: number
  duration: number
  step: number
  /** Una palabra del título (B): cuánto sube (px), cuánto tarda (s) y cuánto espera la siguiente (s). */
  wordRise: number
  wordDuration: number
  wordStep: number
}

export const ENTRANCE_LOOK: EntranceLook = {
  enterAt: 0.65,
  start: 0.12,
  rise: 14,
  duration: 0.7,
  step: 0.09,
  wordRise: 10,
  wordDuration: 0.52,
  wordStep: 0.055,
}

/** Sale rápido y se asienta despacio (ease-out cuártica). */
export function easeOut(t: number): number {
  const k = 1 - Math.min(1, Math.max(0, t))
  return 1 - k * k * k * k
}

/** Cuánto entró (0 a 1, con la curva) un elemento que arranca en `delay` y tarda `duration`, a los `time` s. */
export function entered(time: number, delay: number, duration: number): number {
  if (duration <= 0) return time >= delay ? 1 : 0
  return easeOut((time - delay) / duration)
}

/** La escena ya está lo bastante adentro de la ventana para que su contenido entre. */
export function shouldEnter(d: number, look: EntranceLook = ENTRANCE_LOOK): boolean {
  return Math.abs(d) < look.enterAt
}

/** Cuándo arranca cada palabra de un título, en s desde el arranque de la escena. */
export interface WordsTimeline {
  words: number[]
  /** Cuando la última palabra va por la mitad: ahí entra lo que sigue (la intro, la figura del hero). */
  after: number
  /** Cuándo termina la última palabra. */
  end: number
}

/** Las `count` palabras de un título, de a una desde `first`. */
export function wordsTimeline(count: number, first: number = ENTRANCE_LOOK.start, look: EntranceLook = ENTRANCE_LOOK): WordsTimeline {
  const words = Array.from({ length: count }, (_, i) => first + i * look.wordStep)
  const last = words.at(-1) ?? first
  return { words, after: last + look.wordDuration * 0.5, end: last + look.wordDuration }
}

/** Cuándo arranca cada parte de un encabezado (etiqueta, título, intro), en s desde el arranque de la escena. */
export interface HeadTimeline {
  label: number
  /** Una por palabra del título, en el orden de `headlineTokens`. */
  words: number[]
  intro: number
  /** Cuándo arranca lo que sigue al encabezado (las cards, los temas). */
  next: number
  /** Cuándo termina todo el encabezado. */
  end: number
}

/** Los tiempos de un encabezado: la etiqueta, las palabras del título de a una y la intro al final. */
export function headTimeline(
  head: { label?: string; title: string; intro?: string },
  look: EntranceLook = ENTRANCE_LOOK,
): HeadTimeline {
  const label = look.start
  const title = wordsTimeline(headlineTokens(head.title).length, head.label ? label + look.step : label, look)
  // La intro no espera a que la última palabra se asiente: entra cuando va por la mitad.
  const intro = title.after
  const last = head.intro ? intro : (title.words.at(-1) ?? label)
  return {
    label,
    words: title.words,
    intro,
    next: last + look.step,
    end: Math.max(title.end, head.intro ? intro + look.duration : 0, head.label ? label + look.duration : 0),
  }
}

/** Cuándo arranca el bloque `i` de los que siguen al encabezado (`next`), de a uno. */
export function blockAt(next: number, i: number, look: EntranceLook = ENTRANCE_LOOK): number {
  return next + i * look.step
}
