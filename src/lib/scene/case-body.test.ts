import { describe, expect, it } from 'vitest'
import { caseCardLayout } from './case-card.js'
import { CASE_BODY_LOOK, answerOpacity, countAt, countFrom, factGrid, inView, lineAt, nextCard, processTimeline, reached, readTo, sheetPose, storyMedia } from './case-body.js'

const LOOK = CASE_BODY_LOOK.process

describe('inView y reached', () => {
  const view = { top: 100, bottom: 1000 }

  it('lo leído va de 0 a 1 con lo que ya entró en la ventana', () => {
    expect(readTo(view, 1000, 500)).toBe(0)
    expect(readTo(view, 500, 500, 0)).toBe(1)
    expect(readTo(view, 750, 500, 0)).toBe(0.5)
    expect(readTo(view, 0, 0)).toBe(1)
  })

  it('ve lo que toca la ventana y, con margen, lo que está cerca', () => {
    expect(inView(view, 900, 300)).toBe(true)
    expect(inView(view, 1100, 300)).toBe(false)
    expect(inView(view, 1100, 300, 200)).toBe(true)
    expect(inView(view, 0, 90)).toBe(false)
  })

  it('entra cuando la ventana muestra lo bastante, y también si quedó arriba', () => {
    expect(reached(view, 950, 0.18)).toBe(false)
    expect(reached(view, 800, 0.18)).toBe(true)
    expect(reached(view, -500, 0.18)).toBe(true)
  })
})

describe('countAt', () => {
  it('termina en el valor y nunca se pasa', () => {
    for (const value of [1, 6, 12, 25, 342, 466, 1912]) {
      expect(countAt(value, 0)).toBe(countFrom(value))
      expect(countAt(value, 1)).toBe(value)
      expect(countAt(value, 0.5)).toBeLessThanOrEqual(value)
    }
  })

  it('cuenta siempre con las mismas cifras: el ancho no cambia', () => {
    for (const value of [2, 10, 12, 100, 342, 466, 1912]) expect(String(countFrom(value))).toHaveLength(String(value).length)
  })

  it('un año arranca cerca, no en mil', () => {
    expect(countFrom(1912)).toBe(1812)
  })
})

describe('factGrid', () => {
  const perRow = (count: number, columns: number) => {
    const rows: number[] = []
    factGrid(count, columns, 1200).forEach((c) => (rows[c.row] = (rows[c.row] ?? 0) + 1))
    return rows
  }

  it('reparte las filas parejas, sin un dato solo', () => {
    expect(perRow(5, 4)).toEqual([3, 2])
    expect(perRow(6, 4)).toEqual([3, 3])
    expect(perRow(7, 4)).toEqual([4, 3])
  })

  it('centra la última fila si le faltan', () => {
    const cells = factGrid(5, 4, 1200)
    expect(cells.map((c) => c.x)).toEqual([0, 400, 800, 200, 600])
    expect(cells.map((c) => c.first)).toEqual([true, false, false, true, false])
  })

  it('en dos columnas, el impar queda centrado', () => {
    const cells = factGrid(5, 2, 360)
    expect(cells.at(-1)).toEqual({ row: 2, x: 90, width: 180, first: true })
  })

  it('sin datos no hay grilla', () => {
    expect(factGrid(0, 4, 1200)).toEqual([])
  })
})

describe('processTimeline', () => {
  const timeline = processTimeline(4, 0.5)

  it('apila desde la hoja de abajo y reparte desde la de arriba', () => {
    expect(timeline.arrive[3]).toBe(0.5)
    expect(timeline.arrive[0]).toBeGreaterThan(timeline.arrive[3]!)
    expect(timeline.spread[0]).toBeLessThan(timeline.spread[3]!)
    expect(timeline.spread[0]).toBeGreaterThan(timeline.arrive[0]!)
  })

  it('tilda cada hoja en orden, con el trazo ya andando y antes de que termine', () => {
    expect(timeline.ticks).toHaveLength(4)
    expect(timeline.ticks).toEqual([...timeline.ticks].sort((a, b) => a - b))
    expect(timeline.ticks[0]).toBeGreaterThan(timeline.line)
    expect(timeline.ticks[3]).toBeLessThan(timeline.end)
  })

  it('termina con todo en su lugar', () => {
    for (let k = 0; k < 4; k++) {
      const pose = sheetPose(k, timeline.end, timeline, { x: 300, y: 0 })
      expect(pose).toMatchObject({ dx: 0, dy: 0, opacity: 1, lift: 0, text: 1 })
      expect(pose.angle).toBeCloseTo(0)
    }
    expect(lineAt(timeline.end, timeline)).toBe(1)
  })
})

describe('sheetPose', () => {
  const timeline = processTimeline(4, 0)

  it('en la pila está corrida y girada, y solo se lee la de arriba', () => {
    const time = timeline.spread[0]!
    const top = sheetPose(0, time, timeline, { x: 400, y: 0 })
    const second = sheetPose(1, time, timeline, { x: 130, y: 0 })
    expect(top.dx).toBe(400)
    expect(top.text).toBe(1)
    expect(second.dx).toBe(130 + LOOK.offsets[1][0])
    expect(second.angle).toBeCloseTo((LOOK.angles[1] * Math.PI) / 180)
    expect(second.text).toBe(0)
  })

  it('antes de llegar no se ve', () => {
    expect(sheetPose(0, -1, timeline, { x: 0, y: 0 }).opacity).toBe(0)
  })
})

describe('answerOpacity', () => {
  it('la respuesta entra cuando la fila ya le hizo lugar', () => {
    expect(answerOpacity(0)).toBe(0)
    expect(answerOpacity(0.4)).toBe(0)
    expect(answerOpacity(1)).toBe(1)
  })
})

describe('nextCard', () => {
  it('le da a la imagen su proporción adentro del marco', () => {
    for (const compact of [false, true]) {
      const card = nextCard(520, compact)
      const { media } = caseCardLayout(card.width, card.height, 1, compact)
      expect(media.width / media.height).toBeCloseTo(CASE_BODY_LOOK.next.aspect, 1)
    }
  })
})

describe('storyMedia', () => {
  it('pone la imagen adentro del campo, con el mismo margen en los cuatro lados', () => {
    const { field, image } = storyMedia(1080, false, false)
    expect(field).toEqual({ width: 960, height: 600 })
    expect(field.width - image.width).toBe(field.height - image.height)
  })

  it('una imagen sobre el color del cliente llena el campo', () => {
    const { field, image } = storyMedia(358, true, true)
    expect(image).toEqual(field)
    expect(field.width).toBe(358)
  })
})
