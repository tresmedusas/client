import { describe, expect, it } from 'vitest'
import { STAGE_LOOK, fitMedia, planePose, stageLayout } from './case-stage.js'
import { SCENE_BOTTOM, columnWidth } from './layout.js'

describe('stageLayout', () => {
  it('en escritorio, la imagen va a la derecha del texto y no llega al indicador de escenas', () => {
    for (const vw of [800, 1280, 1456, 1920, 2560]) {
      const width = columnWidth(vw)
      const l = stageLayout(width, vw, 900, false, 200)
      expect(l.media.x - l.media.width / 2).toBeGreaterThan(l.text.width)
      expect((vw - width) / 2 + l.media.x + l.media.width / 2).toBeLessThanOrEqual(vw - STAGE_LOOK.right)
      expect(l.media.width).toBeGreaterThan(l.text.width)
    }
  })

  it('en un teléfono, la imagen va arriba y le deja su lugar al texto', () => {
    const l = stageLayout(358, 390, 844, true, 220)
    expect(l.media.width).toBe(358)
    expect(l.media.y + l.media.height / 2).toBeLessThan(844 - SCENE_BOTTOM - 220)
  })
})

describe('fitMedia', () => {
  it('entra entera, con su proporción', () => {
    expect(fitMedia(1.6, { width: 800, height: 700 })).toEqual({ width: 800, height: 500 })
    expect(fitMedia(0.5, { width: 800, height: 600 })).toEqual({ width: 300, height: 600 })
  })
})

describe('planePose', () => {
  const pose = (k: number, stage: number, arrive = 0) => planePose(k, stage, 500, 450, 30, arrive)

  it('en la pausa de un paso, su plano queda de frente y en su lugar', () => {
    for (const k of [0, 1, 3]) expect(pose(k, k)).toMatchObject({ y: 0, z: -0, fog: 0, visible: true })
  })

  it('el que espera asoma por arriba del de adelante, más lejos y hundido en el color', () => {
    const p = pose(1, 0)
    const scale = STAGE_LOOK.camera / (STAGE_LOOK.camera - p.z)
    expect((p.y + 250) * scale).toBeCloseTo(280)
    expect(p.fog).toBeGreaterThan(0)
  })

  it('el que se va termina afuera de la ventana y no se dibuja más', () => {
    const last = pose(0, 0.999)
    expect(last.y).toBeGreaterThan(450 + 250)
    expect(pose(0, 1).visible).toBe(false)
  })

  it('no salta entre un paso y el siguiente', () => {
    for (const [k, stage] of [[1, 1], [2, 1], [0, 0], [1, 2]] as const) {
      const a = pose(k, stage - 1e-6 < 0 ? 0 : stage - 1e-6)
      const b = pose(k, stage)
      if (a.visible && b.visible) expect(a.z).toBeCloseTo(b.z, 1)
    }
  })

  it('al llegar la escena viene de atrás, y se asienta', () => {
    expect(pose(0, 0, 1).z).toBeLessThan(0)
    expect(pose(0, 0, 0).tilt).toBeCloseTo(0)
  })
})
