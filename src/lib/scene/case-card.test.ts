import { describe, expect, it } from 'vitest'
import { FIGURE } from '$lib/tokens.js'
import { CASE_FRAME, caseCardLayout } from './case-card.js'
import { NAV_SPACE, SCENE_BOTTOM, caseCard } from './layout.js'

describe('caseCardLayout', () => {
  it('sin marco, la previsualización ocupa la card entera', () => {
    const l = caseCardLayout(600, 400, 0, false)
    expect(l.media).toEqual({ width: 600, height: 400, top: 0 })
    expect(l.radius).toBe(FIGURE.radius)
    expect(l.text).toBe(0)
  })

  it('enmarcada, deja el borde a los costados y la franja abajo, con radios concéntricos', () => {
    const l = caseCardLayout(860, 623, 1, false)
    expect(l.media).toEqual({ width: 860 - 2 * CASE_FRAME.pad, height: 623 - CASE_FRAME.pad - CASE_FRAME.band, top: CASE_FRAME.pad })
    expect(l.radius - CASE_FRAME.pad).toBe(FIGURE.radius)
    expect(l.band.center).toBe(623 - CASE_FRAME.band / 2)
    expect(l.text).toBe(1)
  })

  it('en vuelo, el marco crece de a poco y el texto entra al final', () => {
    const half = caseCardLayout(860, 623, 0.5, false)
    expect(half.media.width).toBe(860 - CASE_FRAME.pad)
    expect(half.text).toBe(0)
  })

  it('en el showcase, la previsualización queda cerca de 16:10', () => {
    const media = (vw: number, vh: number) => {
      const card = caseCard(vw, vh - NAV_SPACE - SCENE_BOTTOM, false)
      const { width, height } = caseCardLayout(card.width, card.height, 1, false).media
      return width / height
    }
    for (const [vw, vh] of [[1456, 900], [1920, 1080], [1280, 720]] as const) {
      expect(media(vw, vh)).toBeGreaterThan(1.5)
      expect(media(vw, vh)).toBeLessThan(1.7)
    }
  })
})
