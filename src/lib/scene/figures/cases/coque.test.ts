import { describe, expect, it } from 'vitest'
import { HOW_LOOK } from '../../how-work-look.js'
import { buildCoque, chain, HEART, LETTERS, SCALE, strokes } from './coque.js'
import { plainKit, snapshot } from './right-snapshot.js'

const area = (outline: readonly (readonly [number, number])[]) =>
  Math.abs(outline.reduce((sum, [x, y], i) => sum + x * outline[(i + 1) % outline.length]![1] - outline[(i + 1) % outline.length]![0] * y, 0)) / 2

describe('strokes', () => {
  it('son 14 trazos, repartidos en las cinco letras', () => {
    expect([0, 1, 2, 3, 4].map((letter) => strokes().filter((s) => s.letter === letter).length)).toEqual([2, 4, 3, 2, 3])
  })

  it('ningún punto queda sin calcular', () => {
    expect(strokes().every(({ outline }) => outline.flat().every(Number.isFinite))).toBe(true)
  })

  it('el corazón es simétrico y termina en punta abajo', () => {
    const points = strokes().filter((s) => s.letter === HEART).flatMap((s) => s.outline)
    const xs = points.map((p) => p[0])
    expect(Math.min(...xs)).toBeCloseTo(-Math.max(...xs), 6)
    const tip = points.reduce((low, p) => (p[1] < low[1] ? p : low))
    expect(tip[0]).toBeCloseTo(0, 6)
  })

  it('la C ocupa lo mismo que en el logo', () => {
    // Un anillo de 24 a cada lado de 102, abierto 80 grados.
    const c = strokes().filter((s) => s.letter === 0).reduce((sum, s) => sum + area(s.outline), 0)
    const open = 2 * Math.atan2(65.6, 78.1)
    expect(c / ((2 * Math.PI - open) * 102 * 48)).toBeCloseTo(1, 2)
  })
})

describe('chain', () => {
  it('empieza acostada, con las letras a su distancia, y termina vertical hacia arriba', () => {
    const [start, end] = [chain(0), chain(1)]
    LETTERS.forEach((x, j) => {
      const far = (x - LETTERS[0]) * SCALE
      expect(start[j]).toEqual({ x: expect.closeTo(far, 6), y: 0, angle: 0 })
      expect(end[j]!.x).toBeCloseTo(0, 6)
      expect(end[j]!.y).toBeCloseTo(far, 6)
      expect(end[j]!.angle).toBeCloseTo(Math.PI / 2, 6)
    })
  })
})

describe('buildCoque', () => {
  it('es la misma figura en los dos sentidos del scroll', () => {
    const figure = buildCoque(plainKit(), HOW_LOOK, false)
    const at = (stage: number, dwell: number) => snapshot(figure, { head: 0, stage, dwell })
    const before = at(1.4, 1)
    at(3, 1)
    expect(at(1.4, 1)).toEqual(before)
  })

  it('el corazón se apoya recién al final de la última pausa', () => {
    const figure = buildCoque(plainKit(), HOW_LOOK, false)
    const at = (dwell: number) => snapshot(figure, { head: 0, stage: 3, dwell })
    const [start, middle, end] = [at(0), at(0.4), at(1)]
    expect(middle).not.toEqual(start)
    expect(end).not.toEqual(middle)
    expect(at(0.9)).toEqual(end)
  })
})
