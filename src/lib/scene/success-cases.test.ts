import { describe, expect, it } from 'vitest'
import { CASES_LOOK, PAN_MARGIN, casesWall, cellAt, cellCenter, glassOf, lensSettled, panRange, restLens, stepLens } from './success-cases.js'

/**
 * Un look fijo para los tests, que no cambia con lo que se ajusta en el banco:
 * 2 × 2 en 3:2, 1080 px de ancho máximo y sin ancho mínimo por card.
 */
const GRID = { ...CASES_LOOK, columns: 2, aspect: 1.5, maxWidth: 1080, widthFraction: 0.9, gap: 20, minCardWidth: 0, magnify: 1.32 }
/** El mismo, con 600 px de ancho mínimo por card. */
const MIN = { ...GRID, minCardWidth: 600 }

describe('casesWall', () => {
  it('en escritorio, 2 × 2 cards apaisadas (3:2) del ancho máximo si entran', () => {
    const wall = casesWall(1920, 2000, false, 4, GRID)
    expect(wall.columns).toBe(2)
    expect(wall.rows).toBe(2)
    expect(wall.width).toBe(GRID.maxWidth)
    expect(wall.cardWidth / wall.cardHeight).toBeCloseTo(GRID.aspect)
  })

  it('no pasa de su fracción de la ventana', () => {
    expect(casesWall(1000, 2000, false, 4, GRID).width).toBeCloseTo(1000 * GRID.widthFraction)
  })

  it('cada card mide por lo menos su ancho mínimo (600 px), aunque desborden la ventana', () => {
    const wall = casesWall(1024, 2000, false, 4, MIN)
    expect(wall.cardWidth).toBe(600)
    expect(wall.width).toBe(2 * 600 + 20)
  })

  it('si no entran en el alto, bajan de alto y el ancho queda', () => {
    const wall = casesWall(1920, 420, false, 4, GRID)
    expect(wall.width).toBe(GRID.maxWidth)
    expect(wall.height).toBeCloseTo(420)
    expect(wall.cardWidth / wall.cardHeight).toBeGreaterThan(GRID.aspect)
  })

  it('sin fitHeight, la proporción queda aunque no entren en el alto', () => {
    const wall = casesWall(1920, 420, false, 4, { ...GRID, fitHeight: 0 })
    expect(wall.cardWidth / wall.cardHeight).toBeCloseTo(GRID.aspect)
    expect(wall.height).toBeGreaterThan(420)
  })

  it('no bajan del alto mínimo: ahí la escena scrollea adentro', () => {
    expect(casesWall(1920, 100, false, 4, GRID).cardHeight).toBe(GRID.minHeight)
  })

  it('la proporción no cambia el ancho', () => {
    const wide = casesWall(1920, 2000, false, 4, { ...GRID, aspect: 2.4 })
    expect(wide.width).toBe(GRID.maxWidth)
    expect(wide.cardHeight).toBeCloseTo(wide.cardWidth / 2.4)
  })

  it('en un teléfono, el ancho mínimo propio', () => {
    expect(casesWall(390, 300, true, 4, { ...CASES_LOOK, compactMinCardWidth: 500 }).width).toBe(500)
  })

  it('en un teléfono, una columna del ancho de la ventana, sin achicarse', () => {
    const wall = casesWall(390, 300, true, 4)
    expect(wall.columns).toBe(1)
    expect(wall.rows).toBe(4)
    expect(wall.cardWidth).toBeCloseTo(390 * CASES_LOOK.compactFraction)
    expect(wall.height).toBeGreaterThan(300)
  })

  it('acepta otro look (el del banco de pruebas): cuatro en fila', () => {
    const wall = casesWall(1920, 2000, false, 4, ROW)
    expect(wall.rows).toBe(1)
    expect(wall.cardWidth).toBe((GRID.maxWidth - 3 * GRID.gap) / 4)
  })
})

describe('panRange', () => {
  it('0 si las cards entran en la ventana', () => {
    expect(panRange(casesWall(1920, 2000, false, 4, GRID), 1920)).toBe(0)
  })

  it('si desbordan, hasta ver cada punta con su margen', () => {
    const wall = casesWall(1024, 2000, false, 4, MIN)
    expect(panRange(wall, 1024)).toBe((wall.width - (1024 - 2 * PAN_MARGIN)) / 2)
  })
})

/** Cuatro en fila de 255 px de ancho (1080 de ancho máximo, 20 de separación). */
const ROW = { ...GRID, columns: 4 }

describe('cellAt', () => {
  const wall = casesWall(1920, 2000, false, 4, ROW)

  it('encuentra la card bajo el puntero', () => {
    expect(cellAt(wall, cellCenter(wall, 2), 4)).toBe(2)
  })

  it('reparte el espacio entre dos cards por la mitad', () => {
    expect(cellAt(wall, { x: 255 + 9, y: 200 }, 4)).toBe(0)
    expect(cellAt(wall, { x: 255 + 11, y: 200 }, 4)).toBe(1)
  })

  it('lo de afuera de la fila es de la card más cercana', () => {
    expect(cellAt(wall, { x: -50, y: -50 }, 4)).toBe(0)
    expect(cellAt(wall, { x: 5000, y: 200 }, 4)).toBe(3)
  })

  it('en 2 × 2 cuenta la fila', () => {
    const grid = casesWall(1920, 2000, false, 4, GRID)
    expect(cellAt(grid, cellCenter(grid, 3), 4)).toBe(3)
    expect(cellAt(grid, cellCenter(grid, 2), 4)).toBe(2)
  })
})

describe('stepLens', () => {
  const wall = casesWall(1920, 2000, false, 4, ROW)
  const run = (lens: ReturnType<typeof restLens>, active: number, steps: number) => {
    for (let i = 0; i < steps; i++) lens = stepLens(lens, wall, active, null, 1 / 60, true, ROW)
    return lens
  }

  it('sin card elegida no hay vidrio ni aumento', () => {
    const lens = restLens(wall, -1, 4, ROW)
    expect(lens.levels).toEqual([0, 0, 0, 0])
    expect(lens.zooms).toEqual([1, 1, 1, 1])
  })

  it('en reposo el vidrio cubre la card con su margen y solo agranda esa', () => {
    const lens = restLens(wall, 1, 4, ROW)
    expect(glassOf(wall, lens, 1, 1, false, ROW).width).toBe(255 + 2 * GRID.pad)
    expect(lens.zooms).toEqual([1, GRID.magnify, 1, 1])
  })

  it('no viaja: el vidrio de la card nueva aparece en su lugar y el de la anterior se va', () => {
    const one = stepLens(restLens(wall, 0, 4, ROW), wall, 3, null, 1 / 60, true, ROW)
    expect(one.x).toBeCloseTo(cellCenter(wall, 3).x)
    expect(one.levels[3]).toBeGreaterThan(0)
    expect(one.levels[0]).toBeLessThan(1)
    const end = run(one, 3, 240)
    expect(end.levels[3]).toBeCloseTo(1)
    expect(end.levels[0]).toBeCloseTo(0)
    expect(end.zooms[3]).toBeCloseTo(GRID.magnify)
    expect(lensSettled(end, stepLens(end, wall, 3, null, 1 / 60, true, ROW))).toBe(true)
  })

  it('al salir el puntero (-1) se van el vidrio y el aumento, sin moverse', () => {
    const from = restLens(wall, 2, 4, ROW)
    const end = run(from, -1, 240)
    expect(end.levels[2]).toBeCloseTo(0)
    expect(end.zooms[2]).toBeCloseTo(1)
    expect(end.x).toBe(from.x)
  })

  it('crece desde appearFrom mientras aparece', () => {
    const lens = { ...restLens(wall, 1, 4, ROW), levels: [0, 0.5, 0, 0] }
    expect(glassOf(wall, lens, 1, 1, false, ROW).width).toBeCloseTo((255 + 2 * GRID.pad) * (ROW.appearFrom + (1 - ROW.appearFrom) * 0.5))
  })

  it('se corre apenas hacia el puntero y agranda hacia él, sin salir de la card', () => {
    const c = cellCenter(wall, 1)
    const lens = stepLens(restLens(wall, 1, 4, ROW), wall, 1, { x: c.x + 1000, y: c.y }, 1 / 60, false, ROW)
    expect(lens.x).toBeCloseTo(c.x + (wall.cardWidth / 2) * GRID.pull)
    expect(lens.focus.x).toBe(c.x + wall.cardWidth / 2)
  })

  it('sin movimiento aparece de una vez', () => {
    const lens = stepLens(restLens(wall, -1, 4, ROW), wall, 2, null, 1 / 60, false, ROW)
    expect(lens.levels).toEqual([0, 0, 1, 0])
    expect(lens.zooms).toEqual([1, 1, GRID.magnify, 1])
  })
})
