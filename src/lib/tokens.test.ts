import { describe, expect, it } from 'vitest'
import { SHOWCASE } from './content.js'
import { CASE_COLOR, PALETTE, caseTone, caseToneCss } from './tokens.js'

/** Luminancia relativa de un hex (WCAG 2). */
function luminance(hex: string): number {
  const [r, g, b] = [0, 1, 2].map((i) => {
    const c = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi! + 0.05) / (lo! + 0.05)
}

describe('CASE_COLOR', () => {
  it('cada caso tiene su color, y ninguno sobra', () => {
    expect(Object.keys(CASE_COLOR)).toEqual(SHOWCASE.projects.map((p) => p.id))
  })

  it('el texto se lee sobre el color: AA para texto chico, y para texto grande el tramo apagado', () => {
    for (const id of Object.keys(CASE_COLOR)) {
      const tone = caseTone(id)
      expect(contrast(tone.ink, tone.color), id).toBeGreaterThanOrEqual(4.5)
      expect(contrast(tone.muted, tone.color), id).toBeGreaterThanOrEqual(3)
    }
  })
})

describe('caseTone', () => {
  it('sin color propio, papel y tinta', () => {
    expect(caseTone('no-existe')).toEqual({ color: PALETTE.paper, ink: PALETTE.ink, muted: PALETTE.muted })
  })

  it('se publica como variables CSS', () => {
    expect(caseToneCss('pulso')).toMatch(/^--case-color:#F5C400;--case-ink:#111111;--case-muted:#[0-9a-f]{6}$/)
  })
})
