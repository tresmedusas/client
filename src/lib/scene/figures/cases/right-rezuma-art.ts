/**
 * El logo de rezuma y su taza con la cuchara, como líneas del medio de sus
 * trazos, medidos sobre las fotos del stand y de una etiqueta. La y crece
 * hacia arriba y el centro del dibujo está en 0.
 */
import { CatmullRomCurve3, Vector3 } from 'three'
import { arc, type Pt } from './right-stroke.js'

/** Un dibujo hecho de trazos de un solo ancho. */
export interface Drawing {
  lines: Pt[][]
  /** Ancho de los trazos. */
  stroke: number
  /** Ancho del dibujo entero. */
  width: number
}

const centered = (lines: Pt[][], stroke: number): Drawing => {
  const xs = lines.flat().map((p) => p[0])
  const ys = lines.flat().map((p) => p[1])
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  return {
    lines: lines.map((line) => line.map(([x, y]) => [x - (x0 + x1) / 2, y - (y0 + y1) / 2] as const)),
    stroke,
    width: x1 - x0 + stroke,
  }
}

/** «rezuma»: la línea de base está en 0 y las minúsculas miden 180. */
export const WORDMARK = centered(
  [
    // r: el palo, y el brazo que envuelve a la e
    [[78, 0], [78, 190]],
    arc(222, 93, 143, 166, 68),
    // e: el anillo abierto a la derecha, que vuelve al centro con el travesaño inclinado
    [...arc(222, 93, 97, 0, -330, 5), [152, 62]],
    arc(222, 93, 170, -103, -50),
    // z
    [[365, 169], [472, 169], [366, 11], [486, 11]],
    // u
    [[526, 180], [526, 64], ...arc(589, 64, 63, 180, 360, 9)],
    [[652, 180], [652, 0]],
    // m
    [[716, 180], [716, 0]],
    [...arc(775, 120, 59, 180, 0, 9), [834, 0]],
    [...arc(893, 120, 59, 180, 0, 9), [952, 0]],
    // a
    arc(1082, 91, 84, 0, 360, 6),
    [[1166, 180], [1166, 0]],
  ],
  22,
)

const smooth = (points: readonly Pt[], closed = false): Pt[] =>
  new CatmullRomCurve3(points.map(([x, y]) => new Vector3(x, y, 0)), closed).getPoints(points.length * 5).map((p) => [p.x, p.y] as const)

const oval = (x: number, y: number, rx: number, ry: number, from = 0, to = 360) =>
  arc(0, 0, 1, from, to, 8).map(([a, b]): Pt => [x + a * rx, y + b * ry])

/** La taza humeante y la cuchara. */
export const CUP = centered(
  [
    oval(815, -1135, 198, 48),
    oval(815, -1140, 200, 255, 180, 360),
    [[662, -1330], [598, -1345], ...oval(832, -1350, 234, 112, 180, 360), [968, -1330]],
    smooth([[742, -1048], [728, -1010], [752, -975], [742, -940]]),
    smooth([[822, -1010], [800, -965], [826, -925], [806, -890]]),
    smooth([[902, -1048], [886, -1010], [908, -975], [896, -940]]),
    smooth(
      [[575, -960], [590, -915], [630, -902], [672, -920], [685, -965], [668, -1015], [625, -1060], [590, -1120], [565, -1200], [548, -1300], [520, -1338], [495, -1320], [500, -1270], [530, -1200], [560, -1130], [578, -1060], [580, -1010]],
      true,
    ),
  ],
  13,
)
