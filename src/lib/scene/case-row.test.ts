import { describe, expect, it } from 'vitest'
import { NO_WHEEL, centeredCase, lockWheel, rowOffsets, rowRect, rubber, settleVelocity, sideBands, snapCard } from './case-row.js'

/** Pasa una serie de eventos de rueda y suma lo que le tocó a cada eje. */
function wheel(events: readonly (readonly [dx: number, dy: number, wait?: number])[]) {
  let lock = NO_WHEEL
  let now = 0
  const total = { x: 0, y: 0 }
  const axes: string[] = []
  for (const [dx, dy, wait = 16] of events) {
    now += wait
    const step = lockWheel(lock, dx, dy, now)
    lock = step.lock
    if (!step.move) continue
    total[step.move.axis] += step.move.delta
    if (axes.at(-1) !== step.move.axis) axes.push(step.move.axis)
  }
  return { total, axes }
}

describe('la fila', () => {
  it('ubica cada card según cuánto se corrió', () => {
    expect(rowOffsets(3, 100, 100)).toEqual([-100, 0, 100])
    expect(centeredCase(rowOffsets(3, 100, 130), 100)).toBe(1)
    expect(centeredCase(rowOffsets(3, 100, 400), 100)).toBe(-1)
  })

  it('el lugar de la card incluye la escala de la fila', () => {
    expect(rowRect(100, 50, { width: 200, height: 100 }, 2)).toEqual({ x: 200, y: -50, width: 400, height: 200, frame: 1, scale: 2 })
  })

  it('las franjas de los costados son solo de su escena', () => {
    expect(sideBands(0)).toBe(1)
    expect(sideBands(0.3)).toBeGreaterThan(0)
    expect(sideBands(0.3)).toBeLessThan(1)
    expect(sideBands(-1)).toBe(0)
    expect(sideBands(1)).toBe(0)
  })
})

describe('lockWheel', () => {
  it('lo vertical es de la página, entero', () => {
    expect(wheel([[0, 100], [0, 100]])).toEqual({ total: { x: 0, y: 200 }, axes: ['y'] })
  })

  it('no pierde lo que llega antes de decidir', () => {
    expect(wheel([[0, 1], [0, 2], [0, 5]]).total.y).toBe(8)
  })

  it('una diagonal que cambia de lado en cada evento no titila entre los dos ejes', () => {
    const zigzag = Array.from({ length: 40 }, (_, i) => (i % 2 ? ([12, 9] as const) : ([9, 12] as const)))
    expect(wheel(zigzag).axes).toHaveLength(1)
  })

  it('empatados, gana la página', () => {
    expect(wheel([[10, 10]]).axes).toEqual(['y'])
  })

  it('un gesto vertical encima de la inercia de costado vuelve a la página, sin perder nada', () => {
    const { total, axes } = wheel([[40, 0], [30, 1], [10, 2], [2, 10], [1, 20], [0, 30]])
    expect(axes).toEqual(['x', 'y'])
    expect(total.y).toBe(60)
  })

  it('después de una pausa, se decide de nuevo', () => {
    expect(wheel([[40, 0], [3, 8, 300]]).axes).toEqual(['x', 'y'])
  })
})

describe('dónde queda la fila', () => {
  it('en las puntas cede cada vez menos', () => {
    expect(rubber(2.4, 6)).toBe(2.4)
    expect(rubber(-0.1, 6)).toBeLessThan(0)
    expect(rubber(-0.1, 6)).toBeGreaterThan(-0.1)
    expect(rubber(50, 6)).toBeLessThan(5.25)
  })

  it('un gesto corto ya pasa de card; uno mínimo vuelve', () => {
    expect(snapCard(1, 1, 1.12, 6)).toBe(2)
    expect(snapCard(1, 1, 0.88, 6)).toBe(0)
    expect(snapCard(1, 1, 1.03, 6)).toBe(1)
  })

  it('uno largo llega hasta donde iba', () => {
    expect(snapCard(0, 0, 2.6, 6)).toBe(3)
  })

  it('un gesto más, con la fila todavía en camino, pasa a la que sigue', () => {
    expect(snapCard(1, 0.4, 0.7, 6)).toBe(2)
  })

  it('no sale de las puntas', () => {
    expect(snapCard(5, 5, 5.4, 6)).toBe(5)
    expect(snapCard(0, 0, -0.4, 6)).toBe(0)
  })

  it('la velocidad que trae no la hace pasarse', () => {
    expect(settleVelocity(1, 50, 9)).toBe(9)
    expect(settleVelocity(1, 2, 9)).toBe(2)
    expect(settleVelocity(1, -2, 9)).toBe(-2)
  })
})
