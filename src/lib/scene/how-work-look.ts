/**
 * El look de «Cómo trabajamos» (`how-work.svelte`): cuánto scroll lleva cada
 * etapa y cómo se ve la figura. El banco de pruebas (`src/lib/lab/how-lab*`,
 * solo en desarrollo) lo ajusta en vivo y copia el resultado para pegar acá.
 */
export interface HowWorkLook {
  // ── Recorrido (en fracciones del alto de la ventana) ──
  /** Scroll en el que el encabezado se va y aparece el primer paso. */
  head: number
  /** Pausa en cada etapa, para leerla. */
  hold: number
  /** Lo que tarda la figura en pasar de una etapa a la otra. */
  move: number

  // ── Texto ──
  /** Tamaño máximo del título de cada paso, en px. */
  titleMax: number

  // ── Figura ──
  /** Cuánta tinta llevan los lados de los volúmenes (1 = 5 % y 9 %). */
  ink: number
  /** Opacidad de los trazos. */
  stroke: number
  /** Opacidad de los hilos que enredan las piezas sueltas. */
  links: number
  /** Diámetro de la lupa, en px de diseño (la figura mide 800 de ancho). */
  lens: number
  /** Aumento de la lupa. */
  magnify: number
  /** Escala del bloque final respecto de las otras etapas. */
  blockZoom: number
}

/** `ink` y `stroke` son los que eligió el usuario en el banco (2026-11-26); el resto, los del prototipo que eligió (2026-11-30). */
export const HOW_LOOK: HowWorkLook = {
  head: 0.3,
  hold: 0.4,
  move: 0.57,
  titleMax: 44,
  ink: 1.8,
  stroke: 0.45,
  links: 0.2,
  lens: 120,
  magnify: 1.12,
  blockZoom: 1.32,
}

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
export const ease = (t: number) => t * t * (3 - 2 * t)

/** Dónde va el recorrido. */
export interface HowState {
  /** Cuánto se ve el encabezado: 1 al llegar, 0 cuando empieza el primer paso. */
  head: number
  /** Etapa (0 a n − 1), con decimales mientras la figura pasa a la siguiente. */
  stage: number
  /** Cuánto va de la pausa de la etapa en la que está (0 a 1); 1 mientras pasa a la siguiente. */
  dwell: number
}

/** El recorrido entero, en px de scroll, con una ventana de `viewport` px de alto. */
export function howTrack(count: number, viewport: number, look: HowWorkLook): number {
  if (count < 1) return 0
  return Math.round((look.head + count * look.hold + (count - 1) * look.move) * viewport)
}

/** Qué se ve con `slide` px de recorrido: el encabezado se va, y después cada etapa, su pausa y el paso a la siguiente. */
export function howState(slide: number, count: number, viewport: number, look: HowWorkLook): HowState {
  if (viewport <= 0) return { head: 1, stage: 0, dwell: 0 }
  const at = Math.max(0, slide) / viewport
  const head = look.head > 0 ? 1 - ease(clamp01(at / look.head)) : 0
  const last = Math.max(0, count - 1)
  let rest = at - look.head
  if (rest <= 0) return { head, stage: 0, dwell: 0 }
  for (let k = 0; k < last; k++) {
    if (rest <= look.hold) return { head, stage: k, dwell: look.hold > 0 ? rest / look.hold : 1 }
    rest -= look.hold
    if (rest < look.move) return { head, stage: k + rest / look.move, dwell: 1 }
    rest -= look.move
  }
  return { head, stage: last, dwell: look.hold > 0 ? clamp01(rest / look.hold) : 1 }
}

/** Cuánto va del paso `k` (0 a 1), para su trazo de avance: la pausa cuenta, el paso al siguiente ya lo muestra entero. */
export function stepProgress(k: number, { head, stage, dwell }: HowState): number {
  const current = Math.floor(stage)
  if (k < current) return 1
  if (k > current || head > 0) return 0
  return dwell
}

/** Cuánto se ve el texto del paso `k`: entero en su pausa, y se va antes de que llegue el siguiente. */
export function stepOpacity(k: number, { head, stage }: HowState): number {
  return clamp01(1 - Math.abs(stage - k) * 2.4) * (1 - head)
}

/**
 * Con movimiento reducido las piezas no viajan: la figura muestra la etapa más
 * cercana, quieta, y se funde al cambiar.
 */
export function stillState(state: HowState): { state: HowState; opacity: number } {
  const stage = Math.round(state.stage)
  const away = Math.abs(state.stage - stage)
  return { state: { head: state.head, stage, dwell: 1 }, opacity: clamp01(1 - away * 2.4) }
}
