import { describe, expect, it } from 'vitest'
import { COUNT, DARK, UNIT, dropOf, pieceProgress, pieces, stackSpot } from './pieces.js'

const key = (p: readonly number[]) => p.map((v) => v.toFixed(2)).join()

describe('pieces', () => {
  it('siempre es el mismo desorden', () => {
    expect(pieces(false)).toEqual(pieces(false))
  })

  it('reparte las piezas en cuatro hitos de ocho', () => {
    const all = pieces(false)
    expect(all).toHaveLength(COUNT)
    for (const stack of [0, 1, 2, 3]) expect(all.filter((p) => p.stack === stack)).toHaveLength(8)
  })

  it('ordenadas, ninguna pieza ocupa el lugar de otra', () => {
    for (const compact of [false, true]) {
      for (const stage of [1, 2, 3] as const) {
        expect(new Set(pieces(compact).map((p) => key(p.poses[stage].p))).size).toBe(COUNT)
      }
    }
  })

  it('el bloque final es de 4 × 4 × 2, sin huecos', () => {
    const all = pieces(false).map((p) => p.poses[3].p)
    const span = (axis: 0 | 1 | 2) => Math.max(...all.map((p) => p[axis])) - Math.min(...all.map((p) => p[axis]))
    expect(span(0)).toBe(3 * UNIT)
    expect(span(1)).toBe(UNIT)
    expect(span(2)).toBe(3 * UNIT)
  })

  it('la pieza oscura cierra el bloque en la esquina de arriba y del frente', () => {
    const all = pieces(false)
    const dark = all[DARK]?.poses[3].p
    for (const axis of [0, 1, 2] as const) expect(dark?.[axis]).toBe(Math.max(...all.map((p) => p.poses[3].p[axis])))
  })
})

describe('stackSpot', () => {
  it('en fila en escritorio y en 2 × 2 en un teléfono', () => {
    expect(new Set([0, 1, 2, 3].map((s) => stackSpot(s, false).t)).size).toBe(1)
    expect(new Set([0, 1, 2, 3].map((s) => stackSpot(s, true).t)).size).toBe(2)
  })
})

describe('pieceProgress', () => {
  it('todas terminan el paso, hasta la que arranca última', () => {
    expect(pieceProgress(0, 0)).toBe(0)
    expect(pieceProgress(1, 0)).toBe(1)
    expect(pieceProgress(1, 1)).toBe(1)
  })
})

describe('dropOf', () => {
  it('la pieza oscura baja recién en la pausa de la última etapa', () => {
    expect(dropOf({ head: 0, stage: 2.9, dwell: 1 })).toBe(0)
    expect(dropOf({ head: 0, stage: 3, dwell: 0 })).toBe(0)
    expect(dropOf({ head: 0, stage: 3, dwell: 1 })).toBe(1)
  })
})
