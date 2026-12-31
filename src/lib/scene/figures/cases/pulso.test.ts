import { describe, expect, it } from 'vitest'
import { lockOf, plates } from './pulso.js'

describe('plates', () => {
  it('siempre es el mismo desorden', () => {
    expect(plates(false)).toEqual(plates(false))
  })

  it('cargan de a pares, simétricos', () => {
    const all = plates(false)
    expect(all).toHaveLength(12)
    for (let i = 0; i < all.length; i += 2) {
      expect(all[i]!.slot).toBeCloseTo(-all[i + 1]!.slot)
      expect(all[i]!.r).toBe(all[i + 1]!.r)
    }
  })

  it('en la barra no se atraviesan, y el más grande va adentro', () => {
    for (const compact of [false, true]) {
      const right = plates(compact).filter((p) => p.side > 0)
      right.slice(1).forEach((p, i) => {
        const inner = right[i]!
        expect(p.slot - p.t).toBeGreaterThan(inner.slot + inner.t)
        expect(p.r).toBeLessThanOrEqual(inner.r)
      })
    }
  })

  it('en la fila se apoyan en el piso, con los grandes en las puntas y sin tocarse', () => {
    for (const compact of [false, true]) {
      const all = plates(compact).sort((a, b) => a.row.x - b.row.x)
      all.forEach((p, i) => {
        expect(p.row.y).toBeCloseTo(p.r)
        expect(p.r).toBe(all[all.length - 1 - i]!.r)
      })
      expect(all[0]!.r).toBeGreaterThan(all[5]!.r)
      all.slice(1).forEach((p, i) => expect(p.row.x - p.t).toBeGreaterThan(all[i]!.row.x + all[i]!.t))
    }
  })
})

describe('lockOf', () => {
  it('el último seguro se cierra en la pausa de la última etapa', () => {
    expect(lockOf({ stage: 2.9, dwell: 1 })).toBe(0)
    expect(lockOf({ stage: 3, dwell: 0 })).toBe(0)
    expect(lockOf({ stage: 3, dwell: 1 })).toBe(1)
  })
})
