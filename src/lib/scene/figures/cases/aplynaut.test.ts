import { describe, expect, it } from 'vitest'
import { flapOf, offers, sealOf } from './aplynaut.js'

describe('offers', () => {
  it('siempre es el mismo desorden', () => {
    expect(offers(false)).toEqual(offers(false))
  })

  it('son entre 40 y 60, y exactamente tres pasan el corte', () => {
    for (const compact of [false, true]) {
      const all = offers(compact)
      expect(all.length).toBeGreaterThanOrEqual(40)
      expect(all.length).toBeLessThanOrEqual(60)
      expect(all.filter((o) => o.winner >= 0).map((o) => o.winner)).toEqual([0, 1, 2])
    }
  })

  it('las que pasan son las de mejor puntaje', () => {
    const all = offers(false)
    const worst = Math.min(...all.filter((o) => o.winner >= 0).map((o) => o.column))
    for (const o of all) expect(o.winner >= 0).toBe(o.column >= worst)
  })

  it('en el histograma, ninguna ocupa el lugar de otra', () => {
    const all = offers(false)
    expect(new Set(all.map((o) => `${o.column}/${o.level}`)).size).toBe(all.length)
  })
})

describe('sealOf', () => {
  it('el sello se apoya en la pausa de la última etapa, con la solapa ya cerrada', () => {
    expect(flapOf({ stage: 2.9, dwell: 1 })).toBe(0)
    expect(sealOf({ stage: 3, dwell: 0 })).toBe(0)
    expect(sealOf({ stage: 3, dwell: 1 })).toBe(1)
    for (let dwell = 0; dwell <= 1; dwell += 0.05) expect(sealOf({ stage: 3, dwell })).toBeLessThanOrEqual(flapOf({ stage: 3, dwell }))
  })
})
