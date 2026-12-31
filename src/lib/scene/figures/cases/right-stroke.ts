/**
 * Trazos con ancho propio, en un plano (x a la derecha, y hacia arriba): de una
 * línea del medio sale el contorno, con las esquinas en inglete, como el
 * `stroke` de un SVG. Con esto se arman COQUE y el logo y la taza de rezuma.
 */
import { ShapeGeometry, Shape, Vector2 } from 'three'

export type Pt = readonly [number, number]

const RAD = Math.PI / 180

/** Puntos de un arco, de `from` a `to` grados (0 a la derecha, crece hacia arriba), con las dos puntas. */
export function arc(cx: number, cy: number, r: number, from: number, to: number, step = 6): Pt[] {
  const n = Math.max(2, Math.ceil(Math.abs(to - from) / step))
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = (from + ((to - from) * i) / n) * RAD
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as const
  })
}

/** La punta del inglete en `b`, a `half` hacia la izquierda de a → b → c. Sin vecino, corte recto. */
function miter(a: Pt | undefined, b: Pt, c: Pt | undefined, half: number): Pt {
  const normal = (p: Pt, q: Pt): Pt => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
    return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l]
  }
  const n1 = a ? normal(a, b) : normal(b, c!)
  const n2 = c ? normal(b, c) : n1
  const k = half / (1 + n1[0] * n2[0] + n1[1] * n2[1])
  return [b[0] + (n1[0] + n2[0]) * k, b[1] + (n1[1] + n2[1]) * k]
}

/**
 * Contorno de un trazo de `width` de ancho. `before` y `after` son los vecinos
 * que siguen de cada punta: la punta se corta en inglete con ellos, y dos
 * trazos que se tocan ahí cierran justo.
 */
export function strokeOutline(line: readonly Pt[], width: number, before?: Pt, after?: Pt): Pt[] {
  // Un punto repetido no tiene dirección, y el inglete daría NaN.
  const points = line.filter((p, i) => i === 0 || Math.hypot(p[0] - line[i - 1]![0], p[1] - line[i - 1]![1]) > 1e-6)
  const side = (half: number) => points.map((p, i) => miter(points[i - 1] ?? before, p, points[i + 1] ?? after, half))
  return [...side(-width / 2), ...side(width / 2).reverse()]
}

export const toShape = (outline: readonly Pt[]) => new Shape(outline.map(([x, y]) => new Vector2(x, y)))

/** Un trazo como superficie plana, mirando a +z. */
export const ribbon = (points: readonly Pt[], width: number) => new ShapeGeometry(toShape(strokeOutline(points, width)))
