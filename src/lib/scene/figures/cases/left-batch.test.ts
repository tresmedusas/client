import { describe, expect, it } from 'vitest'
import { panel, prism, rect, rounded, seeded, span, turned } from './left-batch.js'

describe('prism', () => {
  it('una caja tiene seis caras y doce aristas', () => {
    const box = prism(rect(10, 20), 5)
    expect(box.positions).toHaveLength(12 * 9)
    expect(box.edges).toHaveLength(12 * 6)
  })

  it('las esquinas redondeadas no llevan arista vertical', () => {
    const { edges } = prism(rounded(40, 40, 8), 5)
    for (let i = 0; i < edges.length; i += 6) expect(edges[i + 1]).toBe(edges[i + 4])
  })

  it('los lados miran hacia afuera, sin importar el sentido del contorno', () => {
    for (const contour of [rect(10, 10), rect(10, 10).reverse()]) {
      const { positions: p, normals: n } = prism(contour, 5, { y0: -2.5 })
      for (let i = 0; i < p.length; i += 3) expect(p[i]! * n[i]! + p[i + 1]! * n[i + 1]! + p[i + 2]! * n[i + 2]!).toBeGreaterThan(0)
    }
  })
})

describe('panel', () => {
  it('queda parado, con el frente hacia +z', () => {
    const { positions } = panel(rect(10, 20, 0, 10), 4)
    const axis = (k: number) => positions.filter((_, i) => i % 3 === k)
    expect(Math.min(...axis(1))).toBeCloseTo(0)
    expect(Math.max(...axis(1))).toBeCloseTo(20)
    expect(Math.max(...axis(2))).toBeCloseTo(4)
  })
})

describe('turned', () => {
  it('solo los tramos de radio constante llevan silueta', () => {
    expect(turned([[0, 5], [10, 5], [12, 3], [12, 0]]).rounds.map((r) => r.r)).toEqual([5])
  })
})

describe('seeded', () => {
  it('repite la misma serie, entre 0 y 1', () => {
    const [a, b] = [seeded(3), seeded(3)]
    for (let i = 0; i < 50; i++) {
      const v = a()
      expect(v).toBe(b())
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(1)
    }
  })
})

describe('span', () => {
  it('queda quieto antes y después de su tramo', () => {
    expect(span(0.1, 0.2, 0.6)).toBe(0)
    expect(span(0.4, 0.2, 0.6)).toBeCloseTo(0.5)
    expect(span(0.9, 0.2, 0.6)).toBe(1)
  })
})
