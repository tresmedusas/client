import { describe, expect, it } from 'vitest'
import { KINDS, parts, porchOf, scatter, shelf } from './colegio-marin.js'

describe('parts', () => {
  it('hay partes de todos los tipos y un solo pórtico', () => {
    for (const compact of [false, true]) {
      const all = parts(compact)
      expect(new Set(all.map((p) => p.kind))).toEqual(new Set(KINDS))
      expect(all.filter((p) => p.kind === 'porch')).toHaveLength(1)
    }
  })

  it('en el edificio, ninguna parte ocupa el lugar de otra del mismo tipo', () => {
    const all = parts(false)
    expect(new Set(all.map((p) => `${p.kind}/${p.home.toArray().map((v) => v.toFixed(1)).join()}`)).size).toBe(all.length)
  })

  it('la planta baja llega antes que la de arriba, y el remate al final', () => {
    const all = parts(false)
    const walls = (solid: string) => all.filter((p) => p.solid === solid).map((p) => p.order)
    expect(Math.max(...walls('low-wall'))).toBeLessThan(Math.min(...walls('high-wall')))
    for (const p of all) if (p.kind === 'pier' || p.kind === 'merlon') expect(p.stage).toBe(3)
  })
})

describe('scatter y shelf', () => {
  it('son deterministas y le dan un lugar a cada parte', () => {
    for (const compact of [false, true]) {
      const all = parts(compact)
      expect(scatter(all, compact)).toEqual(scatter(all, compact))
      const spots = shelf(all, compact)
      expect(spots).toHaveLength(all.length)
      expect(new Set(spots.map(({ p }) => p.toArray().map((v) => v.toFixed(1)).join())).size).toBe(all.length)
    }
  })
})

describe('porchOf', () => {
  it('el pórtico encaja en la pausa de la última etapa', () => {
    expect(porchOf({ stage: 2.9, dwell: 1 })).toBe(0)
    expect(porchOf({ stage: 3, dwell: 0 })).toBe(0)
    expect(porchOf({ stage: 3, dwell: 1 })).toBe(1)
  })
})
