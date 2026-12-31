import { describe, expect, it } from 'vitest'
import { HOW_LOOK } from '../../how-work-look.js'
import { buildRezuma, items } from './rezuma.js'
import { CUP, WORDMARK } from './right-rezuma-art.js'
import { plainKit, snapshot } from './right-snapshot.js'
import { strokeOutline } from './right-stroke.js'

describe('items', () => {
  it('siempre es el mismo desorden', () => {
    expect(items(false)).toEqual(items(false))
  })

  it('son 14 piezas: cinco bolsas, el folleto y el stand', () => {
    for (const compact of [false, true]) {
      expect(items(compact)).toHaveLength(14)
      expect(items(compact).filter((i) => i.kind === 'pouch')).toHaveLength(5)
    }
  })

  it('la banda llega a cada pieza en su lugar: entre la segunda etapa y la tercera nada se muda', () => {
    for (const { travel } of items(false)) expect(travel.poses[2]).toEqual(travel.poses[1])
  })

  it('las bolsas quedan en fila sobre el mostrador', () => {
    const pouches = items(false).filter((i) => i.kind === 'pouch').map((i) => i.travel.poses[3].p)
    expect(new Set(pouches.map((p) => `${p[1]},${p[2]}`)).size).toBe(1)
    expect(new Set(pouches.map((p) => p[0])).size).toBe(5)
  })
})

describe('WORDMARK y CUP', () => {
  it('sus trazos tienen contorno, también donde se repite un punto', () => {
    for (const { lines, stroke } of [WORDMARK, CUP]) {
      for (const line of lines) expect(strokeOutline(line, stroke).flat().every(Number.isFinite)).toBe(true)
    }
  })
})

describe('buildRezuma', () => {
  it('es la misma figura en los dos sentidos del scroll, y el cartel calza al final', () => {
    const figure = buildRezuma(plainKit(), HOW_LOOK, false)
    const at = (stage: number, dwell: number) => snapshot(figure, { head: 0, stage, dwell })
    const before = at(2.5, 1)
    expect(at(3, 0)).not.toEqual(at(3, 1))
    expect(at(3, 0.9)).toEqual(at(3, 1))
    expect(at(2.5, 1)).toEqual(before)
  })
})
