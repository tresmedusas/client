import { NAV_SPACE, SCENE_BOTTOM } from './layout.js'
import { clamp01, ease, type HowWorkLook } from './how-work-look.js'

/**
 * Las escenas de un caso que llenan la ventana con el color de un cliente (la
 * historia, con el suyo, y el siguiente caso, con el que viene; pedido del
 * usuario, 2026-12-30): el texto a la izquierda y la imagen grande a la
 * derecha, o arriba en un teléfono. Las imágenes son planos en profundidad que
 * se mueven con el scroll. Acá está la parte pura: medidas y poses.
 */
export const STAGE_LOOK = {
  /** Cuánto scroll lleva cada paso, como en «Cómo trabajamos» (`HOW_LOOK`), sin encabezado. */
  track: { head: 0, hold: 0.4, move: 0.57 } satisfies Pick<HowWorkLook, 'head' | 'hold' | 'move'>,
  /** Ancho de la columna del texto (px y fracción de la columna), y de ahí a la imagen. */
  textMax: 360,
  textFraction: 0.32,
  gap: 64,
  /** De la imagen al borde derecho de la ventana: ahí va el indicador de escenas. */
  right: 72,
  /** Aire entre la navbar y la imagen, y entre la imagen y el texto en un teléfono. */
  top: 24,
  compactGap: 28,
  /** Tope de ancho de la imagen. */
  mediaMax: 1100,

  // ── Planos ──
  /** Distancia de la cámara, en px: cuanto más chica, más perspectiva. */
  camera: 1500,
  /** Lo que retrocede cada plano que espera, y cuánto asoma por arriba del que está adelante. */
  depth: 300,
  peek: 30,
  compactPeek: 18,
  /** Cuánto se hunde en el color cada plano que espera (0 a 1). */
  fog: 0.42,
  /** El que se va: cuánto se acerca (px) y cuánto se vuelca hacia atrás (rad). */
  near: 180,
  tip: 0.95,
  /** Al llegar la escena: desde qué fondo viene (px) y con cuánta inclinación (rad). */
  arriveDepth: 420,
  arriveTip: 0.5,
} as const

export interface StageLayout {
  /** Columna del texto, desde el borde izquierdo del contenido. */
  text: { x: number; width: number }
  /** Dónde entra la imagen: centro (la y, desde el borde de arriba de la ventana hacia abajo) y tamaño máximo. */
  media: { x: number; y: number; width: number; height: number }
}

/**
 * En una columna de `width`, con el texto de `textHeight` de alto (en un
 * teléfono, la imagen toma lo que él deja) y lugar para lo que asoma.
 */
export function stageLayout(width: number, viewportWidth: number, viewportHeight: number, compact: boolean, textHeight: number, peek = 0): StageLayout {
  const top = NAV_SPACE + STAGE_LOOK.top + peek
  if (compact) {
    const height = Math.max(120, viewportHeight - SCENE_BOTTOM - textHeight - STAGE_LOOK.compactGap - top)
    return { text: { x: 0, width }, media: { x: width / 2, y: top + height / 2, width, height } }
  }
  const textWidth = Math.round(Math.min(STAGE_LOOK.textMax, width * STAGE_LOOK.textFraction))
  const left = textWidth + STAGE_LOOK.gap
  const right = (viewportWidth + width) / 2 - STAGE_LOOK.right
  const mediaWidth = Math.min(STAGE_LOOK.mediaMax, right - left)
  const height = Math.max(120, viewportHeight - SCENE_BOTTOM - top)
  return { text: { x: 0, width: textWidth }, media: { x: left + mediaWidth / 2, y: top + height / 2, width: mediaWidth, height } }
}

/** El tamaño más grande con proporción `aspect` que entra en `box`. */
export function fitMedia(aspect: number, box: { width: number; height: number }): { width: number; height: number } {
  const width = Math.min(box.width, box.height * aspect)
  return { width: Math.round(width), height: Math.round(width / aspect) }
}

/** Un plano en el espacio, desde su lugar de reposo: de frente, en `z` 0. */
export interface PlanePose {
  /** Hacia arriba (px). */
  y: number
  /** Hacia quien mira (px). */
  z: number
  /** Giro sobre el eje horizontal (rad): negativo, el borde de arriba se aleja. */
  tilt: number
  /** Cuánto se hunde en el color del fondo (0 a 1). */
  fog: number
  visible: boolean
}

/**
 * El plano del paso `k` con el recorrido en `stage`. El que está adelante se
 * va hacia arriba, volcándose sobre quien mira, y los que esperan avanzan un
 * lugar. Es función del scroll y nada más: se anda en los dos sentidos.
 * `exit`: del centro del plano al borde de arriba de la ventana; `arrive`:
 * cuánto le falta a la escena para llegar (0 a 1).
 */
export function planePose(k: number, stage: number, height: number, exit: number, peek: number, arrive = 0): PlanePose {
  const from = Math.floor(stage)
  const f = stage - from
  if (k < from || (k === from && f >= 1)) return { y: exit + height, z: 0, tilt: 0, fog: 0, visible: false }
  if (k === from && f > 0) {
    // Arranca despacio, para que se lea que se despega, y termina con la velocidad del scroll.
    const t = f ** 1.5
    return { y: t * (exit + height * 0.75), z: t * STAGE_LOOK.near, tilt: -t * STAGE_LOOK.tip, fog: 0, visible: true }
  }
  // Lugares que le faltan para quedar adelante.
  const wait = k - from - ease(f)
  const z = -STAGE_LOOK.depth * wait
  const scale = STAGE_LOOK.camera / (STAGE_LOOK.camera - z)
  // Más lejos se ve más chico: sube hasta que su borde de arriba asoma lo que toca.
  const y = (height / 2 + peek * wait) / scale - height / 2
  const late = clamp01(arrive) ** 2
  return {
    y,
    z: z - STAGE_LOOK.arriveDepth * late,
    tilt: -STAGE_LOOK.arriveTip * late,
    fog: Math.min(1, STAGE_LOOK.fog * wait),
    visible: STAGE_LOOK.fog * wait < 1,
  }
}
