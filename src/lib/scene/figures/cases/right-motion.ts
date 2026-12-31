/**
 * Cómo viaja una pieza entre las cuatro etapas: función pura del scroll. Cada
 * una arranca con su retraso, sube en un arco, gira por el camino corto y, si
 * el lugar al que va es un hueco, llega primero frente a él y después entra.
 */
import { Euler, Quaternion, Vector3, type Object3D } from 'three'
import { clamp01, ease, type HowState } from '../../how-work-look.js'
import { CAMERA_DIR, ELEVATION, onFloor } from '../kit.js'

export type Triple = readonly [number, number, number]

export interface Pose {
  p: Triple
  q: Quaternion
  /** Escala. @default 1 en los tres ejes */
  s?: Triple
  /** Cuánto se acerca a la cámara: en pantalla no se nota, y es lo que hace que nadie atraviese a nadie. @default 0 */
  near?: number
}

/** El paso de una etapa a la siguiente. */
export interface Leg {
  /** Cuándo arranca respecto de las demás (0 a 1). */
  delay: number
  /** Cuánto sube en el camino, en px de diseño. */
  lift?: number
  /** Desde dónde entra a su lugar, respecto de él. */
  from?: Triple
  /** Su carril en el aire: cuánto se acerca a la cámara mientras viaja. Dos piezas en carriles distintos se tapan, pero no se cruzan. @default 0 */
  lane?: number
  /** Qué parte del paso dura el viaje. @default SPAN */
  span?: number
}

export interface Travel {
  poses: readonly [Pose, Pose, Pose, Pose]
  legs: readonly [Leg, Leg, Leg]
}

/** Qué parte del paso dura el viaje de una pieza: el resto es el escalonado. */
export const SPAN = 0.56

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const turn = (x: number, y: number, z: number) => new Quaternion().setFromEuler(new Euler(x, y, z))

/** Cuánto va (0 a 1, lineal) el viaje de una pieza con el paso en `f`. */
export const legProgress = (f: number, delay: number, span = SPAN) => clamp01((f - delay * (1 - span)) / span)

/** Generador lineal congruente: siempre la misma serie, y entra en un entero exacto de 53 bits. */
export function seeded(seed: number): () => number {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
}

/** Etapa de la que sale (0 a 2) y cuánto va del paso a la siguiente. */
export function step(stage: number): { k: 0 | 1 | 2; f: number } {
  const k = Math.min(2, Math.max(0, Math.floor(stage))) as 0 | 1 | 2
  return { k, f: clamp01(stage - k) }
}

/** Cuánto va el paso de `k` a `k + 1`: 0 antes y 1 después. */
export const between = (stage: number, k: number) => clamp01(stage - k)

/** Escala y altura a la que mira la cámara en cada etapa. */
export type Views = readonly [View, View, View, View]
type View = { zoom: number; y: number }

/** Cuándo se mueve la cámara en cada paso (de cuánto a cuánto de él). */
export type Timing = readonly [readonly [number, number], readonly [number, number], readonly [number, number]]
/** Al bajar de la nube se demora un poco, para que lo último que queda en el aire no se corte arriba. */
const CALM: Timing = [[0.12, 0.95], [0, 1], [0, 1]]
/** Cuánto se aleja la cámara en el medio de cada paso, para que nada llegue al borde. */
export type Dips = readonly [number, number, number]

/** La vista entre dos etapas; la escala puede ir a otro ritmo que la altura. */
export function viewAt(views: Views, stage: number, timing: Timing = CALM, zooming: Timing = timing, dips: Dips = [0, 0, 0]): View {
  const { k, f } = step(stage)
  const [t, z] = [range(f, ...timing[k]), range(f, ...zooming[k])]
  return { zoom: lerp(views[k].zoom, views[k + 1]!.zoom, z) * (1 - dips[k] * range(f, 0, 0.32) * (1 - range(f, 0.66, 1))), y: lerp(views[k].y, views[k + 1]!.y, t) }
}

/** Un tramo de `f`, de `a` a `b`, suave en las dos puntas. */
export const range = (f: number, a: number, b: number) => ease(clamp01((f - a) / (b - a)))

/** Cuánto llegó la última pieza a su lugar: con el scroll, en la pausa de la última etapa. */
export const landing = ({ stage, dwell }: HowState) => (stage >= 3 ? ease(clamp01((dwell - 0.12) / 0.6)) : 0)

const ONE: Triple = [1, 1, 1]
const NOWHERE: Triple = [0, 0, 0]
const a3 = new Vector3()
const b3 = new Vector3()

/** Pone la pieza donde va en `stage`. `still` corre el lugar del que sale: con eso lo que todavía no arrancó baja con la cámara, o se queda quieto si el grupo se mueve. */
export function place(object: Object3D, { poses, legs }: Travel, stage: number, still: Triple = NOWHERE) {
  const { k, f } = step(stage)
  const a = poses[k]
  const b = poses[k + 1]!
  const { delay, lift = 0, from, lane = 0, span } = legs[k]
  const raw = legProgress(f, delay, span)
  const main = ease(clamp01(raw / (from ? 0.74 : 1)))
  a3.set(...a.p)
  a3.x += still[0]
  a3.y += still[1]
  a3.z += still[2]
  b3.set(...b.p)
  if (from) {
    const enter = 1 - ease(clamp01((raw - 0.58) / 0.42))
    // Con `main` en 1 lo que falta es justo `enter`: el camino no tiene saltos.
    b3.x += from[0] * enter
    b3.y += from[1] * enter
    b3.z += from[2] * enter
  }
  object.position.lerpVectors(a3, b3, main)
  object.position.y += Math.sin(Math.PI * main) * lift
  const near = lerp(a.near ?? 0, b.near ?? 0, range(raw, 0.5, 0.86)) + lane * range(raw, 0, 0.12) * (1 - range(raw, 0.46, 0.74))
  object.position.addScaledVector(CAMERA_DIR, near)
  // Termina de girar antes de llegar: se apoya ya derecha.
  object.quaternion.slerpQuaternions(a.q, b.q, Math.min(1, main / 0.88))
  const s = a.s ?? ONE
  const e = b.s ?? ONE
  object.scale.set(lerp(s[0], e[0], main), lerp(s[1], e[1], main), lerp(s[2], e[2], main))
}

/**
 * Reparte `radii.length` piezas en una nube de `width` × `height` (px de
 * diseño, en pantalla, con el centro en 0) sin que se tapen: cada una empuja a
 * las que pisa. Quedan de izquierda a derecha en el orden en que vienen, así
 * después nadie cruza toda la figura para llegar a su lugar.
 */
export function scatter(radii: readonly number[], width: number, height: number, seed: number): [number, number][] {
  const random = seeded(seed)
  const n = radii.length
  const at = radii.map((_, i): [number, number] => {
    const x = ((i + 0.5) / n - 0.5) * width
    // Alturas de a tercios: una sucesión que no hace filas.
    const y = (((i * 0.618034 + random() * 0.12) % 1) - 0.5) * height
    return [x + (random() - 0.5) * 40, y]
  })
  for (let turn = 0; turn < 300; turn++) {
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const [a, b] = [at[i]!, at[j]!]
        const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
        const d = Math.hypot(dx, dy) || 1
        const over = radii[i]! + radii[j]! - d
        if (over <= 0) continue
        const push = (over / d) * 0.25
        a[0] -= dx * push
        a[1] -= dy * push
        b[0] += dx * push
        b[1] += dy * push
      }
    }
    at.forEach((p, i) => {
      // Un óvalo y no un rectángulo: las puntas no llegan a las esquinas.
      const r = radii[i]!
      const [rx, ry] = [Math.max(1, width / 2 - r), Math.max(1, height / 2 - r)]
      const out = Math.hypot(p[0] / rx, p[1] / ry) / 1.16
      if (out > 1) {
        p[0] /= out
        p[1] /= out
      }
    })
  }
  // La nube queda centrada, aunque los empujones la hayan corrido.
  const middle = (axis: 0 | 1) => {
    const low = Math.min(...at.map((p, i) => p[axis] - radii[i]!))
    return (low + Math.max(...at.map((p, i) => p[axis] + radii[i]!))) / 2
  }
  const [mx, my] = [middle(0), middle(1)]
  return at.map(([x, y]) => [x - mx, y - my])
}

/** Lo que en pantalla sube un px de diseño de alto, y lo que baja uno del piso hacia la cámara. */
const RISE = Math.cos(ELEVATION)
const SINK = Math.sin(ELEVATION)

/** El punto del mundo que en pantalla cae en (`x`, `y`) desde el centro de una vista a la altura `eye`, a `depth` px hacia la cámara. */
export function inView(x: number, y: number, eye: number, depth = 0): Vector3 {
  return onFloor(x, depth).setY(eye + (y + depth * SINK) / RISE)
}

/**
 * Acomoda la sombra del piso (un óvalo de `width` × `depth`, girado `yaw`
 * respecto de la cámara) para que se apague adentro del marco: si el piso queda
 * cerca del borde de abajo la corre hacia atrás, y si no entra a lo ancho la
 * achica. Así nunca se corta en una línea.
 */
export function settleShadow(shadow: Object3D, width: number, depth: number, yaw: number, view: View, frame: { width: number; height: number }) {
  const [a, b] = [width / 2, depth / 2]
  const across = Math.hypot(a * Math.cos(yaw), b * Math.sin(yaw))
  const toward = Math.hypot(a * Math.sin(yaw), b * Math.cos(yaw))
  const k = Math.min(1, frame.width / 2 / view.zoom / across)
  // Lo que queda en pantalla entre el centro del piso y donde el marco se desvanece.
  const room = frame.height / 2 / view.zoom - SHADOW_MARGIN - view.y * RISE
  const back = Math.max(0, toward * k - room / SINK)
  shadow.scale.set(width * k, depth * k, 1)
  // La sombra vive en un grupo girado: el corrimiento va hacia el fondo de la pantalla.
  shadow.position.set(-back * Math.sin(yaw), shadow.position.y, -back * Math.cos(yaw))
}
const SHADOW_MARGIN = 24
