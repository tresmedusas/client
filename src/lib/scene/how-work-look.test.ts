import { describe, expect, it } from 'vitest'
import { HOW_LOOK, howState, howTrack, stepOpacity, stepProgress, stillState } from './how-work-look.js'

const LOOK = { ...HOW_LOOK, head: 0.3, hold: 0.4, move: 0.6 }
const S = 1000

describe('howTrack', () => {
  it('suma el encabezado, una pausa por etapa y los pasos entre etapas', () => {
    expect(howTrack(4, S, LOOK)).toBe(300 + 4 * 400 + 3 * 600)
  })

  it('sin etapas no hay recorrido', () => {
    expect(howTrack(0, S, LOOK)).toBe(0)
  })
})

describe('howState', () => {
  it('arranca con el encabezado entero y la primera etapa', () => {
    expect(howState(0, 4, S, LOOK)).toEqual({ head: 1, stage: 0, dwell: 0 })
  })

  it('el encabezado se va antes de que corra la primera pausa', () => {
    expect(howState(300, 4, S, LOOK)).toEqual({ head: 0, stage: 0, dwell: 0 })
    expect(howState(500, 4, S, LOOK).dwell).toBeCloseTo(0.5)
  })

  it('después de la pausa pasa a la siguiente, 1:1 con el scroll', () => {
    expect(howState(300 + 400 + 300, 4, S, LOOK).stage).toBeCloseTo(0.5)
    expect(howState(300 + 400 + 300, 4, S, LOOK).dwell).toBe(1)
    expect(howState(300 + 1000, 4, S, LOOK).stage).toBeCloseTo(1)
  })

  it('termina en la última etapa con su pausa completa, y no se pasa', () => {
    const end = howTrack(4, S, LOOK)
    expect(howState(end, 4, S, LOOK).stage).toBe(3)
    expect(howState(end, 4, S, LOOK).dwell).toBeCloseTo(1)
    expect(howState(end + 900, 4, S, LOOK)).toEqual({ head: 0, stage: 3, dwell: 1 })
  })

  it('sin pausas ni encabezado no divide por cero', () => {
    const none = { ...LOOK, head: 0, hold: 0 }
    expect(howState(0, 4, S, none)).toEqual({ head: 0, stage: 0, dwell: 0 })
    expect(howState(300, 4, S, none).stage).toBeCloseTo(0.5)
    expect(howState(0, 4, 0, LOOK)).toEqual({ head: 1, stage: 0, dwell: 0 })
  })
})

describe('stepProgress', () => {
  it('los pasos hechos van completos, el actual sigue la pausa y los que faltan van vacíos', () => {
    const state = { head: 0, stage: 1, dwell: 0.4 }
    expect([0, 1, 2, 3].map((k) => stepProgress(k, state))).toEqual([1, 0.4, 0, 0])
  })

  it('con el encabezado a la vista no hay avance', () => {
    expect(stepProgress(0, { head: 0.5, stage: 0, dwell: 0 })).toBe(0)
  })
})

describe('stepOpacity', () => {
  it('un solo texto por vez: a mitad de camino no se ve ninguno', () => {
    const half = { head: 0, stage: 0.5, dwell: 1 }
    expect(stepOpacity(0, half)).toBe(0)
    expect(stepOpacity(1, half)).toBe(0)
    expect(stepOpacity(1, { head: 0, stage: 1, dwell: 0 })).toBe(1)
  })
})

describe('stillState', () => {
  it('con movimiento reducido muestra la etapa más cercana y se funde al cambiar', () => {
    expect(stillState({ head: 0, stage: 1.1, dwell: 1 }).state.stage).toBe(1)
    expect(stillState({ head: 0, stage: 1, dwell: 0 }).opacity).toBe(1)
    expect(stillState({ head: 0, stage: 1.5, dwell: 1 }).opacity).toBe(0)
  })
})
