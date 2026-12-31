/**
 * Cortes de línea de un párrafo corto y centrado: la última línea no queda con
 * una palabra sola. En la escena, troika no tiene `text-wrap: pretty`, así
 * que las últimas palabras van unidas con espacios que no se cortan; la capa
 * semántica usa la regla de CSS. Los titulares reparten sus líneas enteras
 * (`balance` en `InlineHeadline`).
 */

/** Largo mínimo de lo que baja junto a la última línea, en caracteres. */
export const TAIL_MIN = 10
/** El de un párrafo, que tiene líneas más largas. */
export const PARAGRAPH_TAIL_MIN = 16

const NBSP = '\u00a0'

/**
 * Une las últimas palabras hasta juntar `min` caracteres (dos, por lo menos).
 * Lo unido no se corta: en una columna angosta, `max` es lo que entra en una
 * línea, y si lo pasa el texto queda como está.
 * Un texto de dos palabras o menos queda igual. El largo no cambia, así que
 * los tramos de color del lead-in siguen valiendo.
 */
export function bindTail(text: string, min: number = TAIL_MIN, max = Infinity): string {
  const words = text.split(' ')
  if (words.length <= 2) return text
  let from = words.length - 2
  // La primera palabra queda siempre suelta: si no, el texto sería una sola palabra larga.
  while (from > 1 && words.slice(from).join(' ').length < min) from -= 1
  if (words.slice(from).join(' ').length > max) return text
  return `${words.slice(0, from).join(' ')} ${words.slice(from).join(NBSP)}`
}
