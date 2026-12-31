import { Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { HOW_LOOK } from '../../how-work-look.js'
import { boards, buildCarpinteriaRanch, FIRST, hinged, NICHE, OPEN } from './carpinteria-ranch.js'
import { plainKit, snapshot } from './right-snapshot.js'

describe('boards', () => {
  it('siempre es el mismo desorden', () => {
    expect(boards(false)).toEqual(boards(false))
  })

  it('son 18 piezas, con una sola puerta bordó', () => {
    for (const compact of [false, true]) {
      expect(boards(compact)).toHaveLength(18)
      expect(boards(compact).filter((b) => b.kind === 'last')).toHaveLength(1)
    }
  })

  it('en el plano de corte ninguna tabla pisa a otra', () => {
    const rects = boards(false).map(({ size, travel }) => {
      const { p, q, s } = travel.poses[1]
      const half = new Vector3((size[0] * (s?.[0] ?? 1)) / 2, 0, size[2] / 2).applyQuaternion(q)
      return { x: p[0], z: p[2], w: Math.abs(half.x), d: Math.abs(half.z) }
    })
    rects.forEach((a, i) => {
      for (const b of rects.slice(i + 1)) expect(Math.abs(a.x - b.x) >= a.w + b.w || Math.abs(a.z - b.z) >= a.d + b.d).toBe(true)
    })
  })

  it('el mueble se estira hasta el ancho exacto del hueco', () => {
    const span = (stage: 2 | 3) => {
      const xs = boards(false).filter((b) => b.kind === 'side').map((b) => b.travel.poses[stage].p[0])
      return Math.max(...xs) - Math.min(...xs) + 7
    }
    expect(span(2)).toBeCloseTo(FIRST, 6)
    expect(span(3)).toBeCloseTo(NICHE.w, 6)
  })
})

describe('hinged', () => {
  it('cerrada queda al ras de la pared, contra el costado derecho', () => {
    const { p } = hinged(0)
    expect(p[0]).toBeLessThan(NICHE.w / 2)
    expect(p[2] + 3.5).toBeCloseTo(NICHE.d / 2, 6)
  })

  it('abierta sale hacia adelante', () => {
    expect(hinged(OPEN).p[2]).toBeGreaterThan(NICHE.d / 2)
  })
})

describe('buildCarpinteriaRanch', () => {
  it('es la misma figura en los dos sentidos del scroll, y la puerta se cierra al final', () => {
    const figure = buildCarpinteriaRanch(plainKit(), HOW_LOOK, false)
    const at = (stage: number, dwell: number) => snapshot(figure, { head: 0, stage, dwell })
    const before = at(1.6, 1)
    expect(at(3, 0)).not.toEqual(at(3, 1))
    expect(at(3, 0.9)).toEqual(at(3, 1))
    expect(at(1.6, 1)).toEqual(before)
  })
})
