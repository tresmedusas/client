import { describe, expect, it } from 'vitest'
import { CTA_HEIGHT, NAV_SPACE, SCENE_BOTTOM } from './layout.js'
import { CASES_LOOK, NO_LENS, casesLayout, glassSize, lensSettled, stepLens, type Lens } from './success-cases.js'

describe('casesLayout', () => {
  it('en escritorio, el título, la card y el botón llenan justo la ventana', () => {
    const { card, ctaTop, height } = casesLayout(1456, 900, 52, false, 150)
    expect(height).toBeLessThanOrEqual(900 - NAV_SPACE - SCENE_BOTTOM)
    expect(height).toBeGreaterThan(900 - NAV_SPACE - SCENE_BOTTOM - 2)
    expect(ctaTop + CTA_HEIGHT).toBe(height)
    expect(card.height).toBeGreaterThan(580)
  })

  it('en una ventana baja, la card se achica y todo sigue entrando', () => {
    expect(casesLayout(1280, 720, 52, false, 150).height).toBeLessThanOrEqual(720 - NAV_SPACE - SCENE_BOTTOM)
  })

  it('no pasa del ancho máximo del showcase', () => {
    expect(casesLayout(2560, 1440, 52, false, 150).card.width).toBeLessThanOrEqual(860)
  })

  it('por debajo del alto mínimo, la escena scrollea adentro', () => {
    expect(casesLayout(1280, 460, 52, false, 150).card.height).toBe(CASES_LOOK.minHeight)
  })

  it('en un teléfono la card toma el alto libre, sin cambiar de ancho', () => {
    const tall = casesLayout(390, 844, 67, true, 33)
    const low = casesLayout(390, 664, 67, true, 33)
    expect(low.card.width).toBe(tall.card.width)
    expect(low.card.height).toBeLessThan(tall.card.height)
    expect(tall.height).toBeGreaterThan(844 - NAV_SPACE - SCENE_BOTTOM - 40)
    expect(low.height).toBeLessThanOrEqual(664 - NAV_SPACE - SCENE_BOTTOM)
  })
})

describe('stepLens', () => {
  const media = { width: 800, height: 500 }
  const run = (lens: Lens, pointer: { x: number; y: number } | null, steps = 240) => {
    for (let i = 0; i < steps; i++) lens = stepLens(lens, media, pointer, 1 / 60, true)
    return lens
  }

  it('con el puntero encima aparece y agranda hacia él', () => {
    const lens = run(NO_LENS, { x: 200, y: 100 })
    expect(lens.level).toBeCloseTo(1)
    expect(lens.zoom).toBeCloseTo(CASES_LOOK.magnify)
    expect(lens.focus).toEqual({ x: 200, y: 100 })
    expect(lensSettled(lens, stepLens(lens, media, { x: 200, y: 100 }, 1 / 60, true))).toBe(true)
  })

  it('con `pull`, se corre apenas hacia el puntero', () => {
    expect(stepLens(NO_LENS, media, { x: 200, y: 100 }, 1 / 60, true, { ...CASES_LOOK, pull: 0.1 }).x).toBeCloseTo(20)
  })

  it('sin puntero se va, quieto donde estaba', () => {
    const from = run(NO_LENS, { x: 200, y: 100 })
    const end = run(from, null)
    expect(end.level).toBeCloseTo(0)
    expect(end.zoom).toBeCloseTo(1)
    expect(end.x).toBe(from.x)
  })

  it('no sale de la captura aunque el puntero esté afuera', () => {
    expect(stepLens(NO_LENS, media, { x: 5000, y: 0 }, 1 / 60, true).focus.x).toBe(400)
  })

  it('sin movimiento aparece de una vez', () => {
    expect(stepLens(NO_LENS, media, { x: 0, y: 0 }, 1 / 60, false)).toMatchObject({ level: 1, zoom: CASES_LOOK.magnify })
  })

  it('crece desde appearFrom mientras aparece', () => {
    expect(glassSize(800, 500, NO_LENS).width).toBeCloseTo((800 + 2 * CASES_LOOK.pad) * CASES_LOOK.appearFrom)
    expect(glassSize(800, 500, { ...NO_LENS, level: 1 }).width).toBeCloseTo(800 + 2 * CASES_LOOK.pad)
  })
})
