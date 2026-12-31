import { describe, expect, it } from 'vitest'
import { CASE_HERO, caseHeroLayout, floodBottom } from './case-hero.js'

describe('caseHeroLayout', () => {
  it('apila la marca, el titular y la previsualización, sin pisarse', () => {
    for (const compact of [false, true]) {
      const l = caseHeroLayout(compact ? 358 : 1080, 160, compact, 772)
      expect(l.headTop).toBeGreaterThan(l.markY + CASE_HERO.mark / 2)
      expect(l.mediaTop).toBeGreaterThan(l.headTop + 160)
      expect(l.height).toBe(l.mediaTop + l.mediaHeight)
    }
  })

  it('la previsualización va en 16:10, con tope de ancho, y el color termina adentro de ella', () => {
    const l = caseHeroLayout(1080, 160, false, 1000)
    expect(l.mediaWidth).toBe(CASE_HERO.mediaWidth)
    expect(l.mediaWidth / l.mediaHeight).toBeCloseTo(1.6)
    expect(l.bandBottom).toBeGreaterThan(l.mediaTop + l.mediaHeight / 2)
    expect(l.bandBottom).toBeLessThan(l.height)
    expect(caseHeroLayout(342, 120, true, 760).mediaWidth).toBe(342)
  })

  it('entra entera en la ventana: la previsualización toma lo que queda', () => {
    for (const area of [500, 592, 772, 1200]) expect(caseHeroLayout(1080, 110, false, area).height).toBeLessThanOrEqual(area + 1)
  })
})

describe('floodBottom', () => {
  it('va del borde de la ventana al de la portada', () => {
    expect(floodBottom(700, 900, 1)).toBe(900)
    expect(floodBottom(700, 900, 0)).toBe(700)
  })

  it('en una ventana más baja que la portada, el color ya la llena', () => {
    expect(floodBottom(700, 600, 1)).toBe(700)
  })
})
