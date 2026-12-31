import { describe, expect, it } from 'vitest'
import { caseCardLayout } from './case-card.js'
import { ASPECT } from './figures/hero.js'
import { sceneFrame } from './deck-logic.js'
import { SHOWCASE_WARP } from './edge-warp.js'
import { bandAir, balancedWidth, CASE_LOOK, CTA_HEIGHT, FOOTER_GAP, NAV_SPACE, SCENE_BOTTOM, caseCard, caseTrack, introBands, introScale, INTRO_PAD, showcaseBand, showcaseIntro, columnWidth, flow, footerHeight, footerReserve, footerTop, grid, heroLayout, rows, stack } from './layout.js'
import { PHONE_FILE } from './phone.js'

describe('columnWidth', () => {
  it('deja 24 px de margen en un teléfono', () => {
    expect(columnWidth(375)).toBe(327)
  })

  it('no pasa del máximo en una pantalla ancha', () => {
    expect(columnWidth(1920)).toBe(1080)
  })
})

describe('stack', () => {
  it('apila con separación entre secciones, no después de la última', () => {
    expect(stack([100, 50, 30], 10)).toEqual({ tops: [0, 110, 170], total: 200 })
  })

  it('sin secciones mide 0', () => {
    expect(stack([], 10)).toEqual({ tops: [], total: 0 })
  })
})

describe('grid', () => {
  it('reparte el ancho entre columnas iguales', () => {
    const g = grid(1000, 2, 20)
    expect(g.cellWidth).toBe(490)
    expect(g.x(0)).toBe(245)
    expect(g.x(1)).toBe(755)
    expect(g.x(2)).toBe(245)
  })
})

describe('rows', () => {
  it('cada fila mide lo que su celda más alta', () => {
    expect(rows([100, 140, 90, 60], 2, 20)).toEqual({ tops: [0, 160], heights: [140, 90], total: 250 })
  })

  it('en una columna, una fila por celda', () => {
    expect(rows([100, 140], 1, 10).heights).toEqual([100, 140])
  })
})

describe('heroLayout', () => {
  const TITLE = 'Construimos la identidad\nque tu emprendimiento necesita.'

  it('la figura llega al borde de abajo de la ventana, tan ancha como la columna', () => {
    for (const [vw, vh, compact] of [[1440, 900, false], [1920, 1080, false], [375, 812, true]] as const) {
      const width = columnWidth(vw)
      const text = 150
      const h = heroLayout(width, vh, compact, TITLE, text)
      expect(h.textWidth).toBeLessThanOrEqual(width)
      expect(h.figureWidth).toBe(Math.min(1100, width))
      expect(h.figureHeight).toBeLessThanOrEqual(Math.floor(h.figureWidth / ASPECT))
      expect(h.figureGap).toBeGreaterThanOrEqual(28)
      expect(h.textTop + text + h.gap + CTA_HEIGHT + h.figureGap + h.figureHeight).toBeCloseTo(vh)
      expect(h.textTop).toBeGreaterThanOrEqual(NAV_SPACE)
    }
  })

  it('con ventana detrás de la barra del navegador, la figura llega hasta ese borde', () => {
    const text = 150
    const h = heroLayout(columnWidth(402), 714, true, TITLE, text, undefined, undefined, 98)
    expect(h.textTop + text + h.gap + CTA_HEIGHT + h.figureGap + h.figureHeight).toBeCloseTo(714 + 98)
  })

  it('con poco alto recorta la figura por abajo, y si queda muy baja no la muestra', () => {
    const text = 150
    const short = heroLayout(columnWidth(1280), 560, false, TITLE, text)
    expect(short.figureHeight).toBeLessThan(Math.floor(short.figureWidth / ASPECT))
    expect(short.textTop).toBe(NAV_SPACE)
    const h = heroLayout(columnWidth(1440), 420, false, TITLE, text)
    expect(h.figureWidth).toBe(0)
    const bottom = h.textTop + text + h.gap + CTA_HEIGHT
    expect(h.textTop - NAV_SPACE).toBeCloseTo(420 - SCENE_BOTTOM - bottom)
  })

  it('en escritorio la línea más larga entra en el ancho', () => {
    const h = heroLayout(columnWidth(1440), 900, false, TITLE)
    expect(h.textWidth).toBe(960)
    expect('que tu emprendimiento necesita.'.length * 0.56 * h.titleSize).toBeLessThanOrEqual(h.textWidth + 0.01)
    expect(h.titleSize).toBeGreaterThanOrEqual(48)
  })

  it('en un teléfono las líneas se parten, pero la palabra más larga entra', () => {
    const width = columnWidth(375)
    const h = heroLayout(width, 812, true, TITLE)
    expect('emprendimiento'.length * 0.56 * h.titleSize).toBeLessThanOrEqual(width)
    expect(h.titleSize).toBeLessThanOrEqual(44)
  })
})

describe('flow', () => {
  it('pasa a la fila siguiente lo que no entra', () => {
    expect(flow([100, 100, 100], 250, 10)).toEqual({ x: [0, 110, 0], row: [0, 0, 1], rows: 2 })
  })

  it('una caja más ancha que la fila igual empieza en su fila', () => {
    expect(flow([300], 250, 10)).toEqual({ x: [0], row: [0], rows: 1 })
  })

  it('sin cajas no hay filas', () => {
    expect(flow([], 250, 10).rows).toBe(0)
  })

  it('centrado: cada fila queda al medio de la columna', () => {
    expect(flow([100, 100, 100], 250, 10, 'center')).toEqual({ x: [20, 130, 75], row: [0, 0, 1], rows: 2 })
  })
})

describe('footerTop', () => {
  it('con el contenido entero en la ventana, el pie queda pegado abajo', () => {
    // Contenido de 200 px con el tope a 100 px del borde, en una ventana de 900.
    expect(footerTop(-200, 100, 900, false)).toBe(100 - 900 + SCENE_BOTTOM + footerHeight(false))
  })

  it('si el contenido no entra, va FOOTER_GAP debajo de él', () => {
    expect(footerTop(-1200, 48, 700, false)).toBe(-1200 - FOOTER_GAP)
  })

  it('la reserva es el aire más el alto del pie: con el scroll interno al máximo, el pie termina en el borde de abajo', () => {
    expect(footerReserve(true)).toBe(FOOTER_GAP + footerHeight(true))
  })
})

describe('balancedWidth', () => {
  it('reparte las líneas parejas sin sumar filas', () => {
    // Cuatro palabras de 100 con 10 de espacio: en 330 caben tres y sobra una.
    const words = [100, 100, 100, 100]
    const width = balancedWidth(words, 330, 10)
    expect(flow(words, 330, 10).row).toEqual([0, 0, 0, 1])
    expect(flow(words, width, 10).row).toEqual([0, 0, 1, 1])
  })

  it('en una sola línea, el ancho no cambia', () => {
    expect(balancedWidth([100, 100], 330, 10)).toBe(330)
  })
})

describe('caseCard', () => {
  it('en escritorio, apaisada y tan alta como entre', () => {
    expect(caseCard(1280, 500, false)).toEqual({ width: 690, height: 500 })
    expect(CASE_LOOK.aspect).toBeGreaterThan(1)
  })

  it('no pasa del ancho máximo ni de su fracción de la ventana', () => {
    expect(caseCard(1920, NAV_SPACE + 2000, false).width).toBe(CASE_LOOK.maxWidth)
    expect(caseCard(900, 2000, false)).toEqual({ width: 810, height: 587 })
  })

  it('en un teléfono, el 80 % de la ventana, con la captura entera y sin estirarse', () => {
    for (const [vw, available] of [[375, 2000], [390, 520], [390, 360], [320, 100]] as const) {
      const card = caseCard(vw, available, true)
      expect(card.width).toBe(Math.round(vw * 0.8))
      const { media } = caseCardLayout(card.width, card.height, 1, true)
      expect(media.width / media.height).toBeGreaterThan(PHONE_FILE.square - 0.01)
      expect(media.width / media.height).toBeLessThan(1.41)
    }
    expect(caseCard(390, 900, true)).toEqual(caseCard(390, 500, true))
    expect(caseCard(390, 350, true).height).toBe(350)
  })

  it('la card centrada queda afuera de las franjas de los costados', () => {
    expect(caseCard(375, 2000, true, 60).width).toBe(375 - 2 * (60 + bandAir(true)))
    expect(caseCard(1100, 2000, false, 150).width).toBe(1100 - 2 * (150 + bandAir(false)))
  })

  it('nunca menos de 120 px de alto', () => {
    expect(caseCard(1280, 50, false).height).toBe(120)
  })

  it('acepta otro look (el del banco de pruebas)', () => {
    const square = caseCard(1280, 500, false, 0, { ...CASE_LOOK, aspect: 1 })
    expect(square).toEqual({ width: 500, height: 500 })
  })
})

describe('showcaseBand', () => {
  const band = (vw: number, vh: number, compact = false) => showcaseBand(SHOWCASE_WARP, CASE_LOOK, vw, vh, compact)

  it('con lugar de sobra, el tamaño del look', () => {
    expect(band(1920, 1080)).toBe(SHOWCASE_WARP.height)
  })

  it('en una ventana más angosta, se achican para que la card no pierda ancho', () => {
    expect(band(1120, 800)).toBe(Math.round((1120 - CASE_LOOK.maxWidth) / 2 - 12))
    const card = caseCard(1120, 800 - NAV_SPACE - SCENE_BOTTOM, false, band(1120, 800))
    expect(card.width).toBe(CASE_LOOK.maxWidth)
  })

  it('nunca menos del mínimo: ahí la card se achica', () => {
    expect(band(960, 768)).toBe(SHOWCASE_WARP.minHeight)
  })

  it('en un teléfono ceden ellas: la card conserva su ancho', () => {
    for (const [vw, vh] of [[375, 812], [390, 664], [320, 568]] as const) {
      expect(band(vw, vh, true)).toBeGreaterThan(20)
      expect(caseCard(vw, vh, true, band(vw, vh, true)).width).toBeGreaterThanOrEqual(Math.floor(vw * 0.8) - 1)
    }
  })
})

describe('showcaseIntro', () => {
  const area = (vh: number) => vh - NAV_SPACE - SCENE_BOTTOM

  it('las cards arrancan a la mitad de la ventana, con el título centrado arriba', () => {
    const { titleTop, cardTop } = showcaseIntro(800, 160, 672, 0.5)
    expect(NAV_SPACE + 8 + cardTop).toBe(400)
    expect(titleTop).toBe((cardTop - 160) / 2)
  })

  it('al final del scroll vertical, la card queda centrada entre la navbar y el pie', () => {
    for (const card of [672, 385]) {
      const { cardTop, height } = showcaseIntro(800, 160, card, 0.5)
      const { top, overflow } = sceneFrame(height, 800, NAV_SPACE, SCENE_BOTTOM)
      expect(overflow).toBeGreaterThan(0)
      expect(Math.abs(top - overflow + cardTop - (NAV_SPACE + (area(800) - card) / 2))).toBeLessThanOrEqual(0.5)
    }
  })

  it('un título alto empuja las cards', () => {
    expect(showcaseIntro(600, 300, 400, 0.5).cardTop).toBe(300 + 2 * INTRO_PAD)
  })
})

describe('introScale', () => {
  it('arranca en magnify y vuelve a 1 al terminar el scroll vertical', () => {
    expect(introScale(1.2, 0)).toBeCloseTo(1.2)
    expect(introScale(1.2, 0.5)).toBeCloseTo(1.1)
    expect(introScale(1.2, 1)).toBe(1)
    expect(introScale(1.2, 1.5)).toBe(1)
  })

  it('nunca achica la card', () => {
    expect(introScale(0.8, 0)).toBe(1)
  })
})

describe('introBands', () => {
  it('apagados con el título, encendidos al llegar a la fila', () => {
    expect(introBands(0)).toBe(0)
    expect(introBands(0.7)).toBe(0)
    expect(introBands(0.85)).toBeCloseTo(0.5)
    expect(introBands(1)).toBe(1)
  })
})

describe('caseTrack', () => {
  it('de la primera card centrada a la última', () => {
    expect(caseTrack(4, 400, 48)).toBe(3 * 448)
    expect(caseTrack(1, 400, 48)).toBe(0)
  })
})
