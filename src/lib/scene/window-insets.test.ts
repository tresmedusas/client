import { describe, expect, it } from 'vitest'
import { NO_INSETS, drawsBehindBars, windowInsets } from './window-insets.js'

const iphone = (version: string) =>
  `Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) ${version} Mobile/15E148 Safari/604.1`

describe('drawsBehindBars', () => {
  it('solo en Safari de iPhone desde iOS 26', () => {
    expect(drawsBehindBars(iphone('Version/26.0'))).toBe(true)
    expect(drawsBehindBars(iphone('Version/27.0'))).toBe(true)
    expect(drawsBehindBars(iphone('Version/18.6'))).toBe(false)
    expect(drawsBehindBars(iphone('CriOS/140.0'))).toBe(false)
    expect(drawsBehindBars('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/26.0 Safari/605.1.15')).toBe(false)
  })
})

describe('windowInsets', () => {
  it('vertical: la barra de estado arriba y la de Safari abajo', () => {
    // iPhone 18 Pro y 17e, iOS 27.
    expect(windowInsets(874, 714, 754, false)).toEqual({ top: 62, bottom: 98 })
    expect(windowInsets(844, 699, 739, false)).toEqual({ top: 47, bottom: 98 })
  })

  it('con la barra minimizada, arriba no cambia', () => {
    expect(windowInsets(874, 754, 754, false)).toEqual({ top: 62, bottom: 58 })
  })

  it('horizontal: todo arriba', () => {
    expect(windowInsets(402, 292, 402, true)).toEqual({ top: 110, bottom: 0 })
  })

  it('sin barras encima, nada', () => {
    expect(windowInsets(800, 800, 800, false)).toEqual(NO_INSETS)
    expect(windowInsets(700, 800, 800, false)).toEqual(NO_INSETS)
  })
})
