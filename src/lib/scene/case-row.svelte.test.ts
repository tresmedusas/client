import { describe, expect, it } from 'vitest'
import { CaseRow } from './case-row.svelte.js'
import { Deck } from './deck.svelte.js'

const STEP = 900

function rowOf(start = 0): CaseRow {
  const row = new CaseRow(6, start, () => true)
  row.step = STEP
  return row
}

/** Pasa los eventos de rueda de costado, uno por frame, y sigue hasta que se detiene; devuelve las posiciones. */
function swipe(row: CaseRow, deltas: readonly number[], from = 0): number[] {
  const out: number[] = []
  let now = from
  for (const dx of deltas) {
    row.wheel(dx, 0, (now += 16))
    row.advance(0.016)
    out.push(row.position)
  }
  for (let i = 0; i < 300 && row.moving; i++) {
    row.advance(0.016)
    out.push(row.position)
  }
  return out
}

/** Un swipe de trackpad: sube, y decae durante más de un segundo. */
const trackpad = (peak: number, sign = 1) => [
  ...[0.2, 0.5, 0.8, 1].map((f) => sign * peak * f),
  ...Array.from({ length: 80 }, (_, i) => sign * Math.max(1, Math.round(peak * 0.94 ** (i + 1)))),
]

describe('CaseRow', () => {
  it('lo vertical es de la página y no mueve la fila', () => {
    const row = rowOf(2)
    expect(row.wheel(0, 120, 16)).toBe(120)
    expect(row.position).toBe(2)
    expect(row.moving).toBe(false)
  })

  it('una muesca de rueda con mayúsculas (100 px) pasa a la siguiente', () => {
    const row = rowOf()
    swipe(row, [100])
    expect(row.position).toBe(1)
  })

  it('la inercia de un trackpad no pelea con el centrado: llega sin volver atrás', () => {
    const row = rowOf(1)
    const path = swipe(row, trackpad(40))
    for (let i = 1; i < path.length; i++) expect(path[i]! - path[i - 1]!).toBeGreaterThan(-1e-3)
    expect(row.position).toBe(2)
    expect(row.moving).toBe(false)
  })

  it('un impulso nuevo sobre la inercia vuelve a mover la fila', () => {
    const row = rowOf()
    swipe(row, [...trackpad(40).slice(0, 40), ...trackpad(40)])
    expect(row.position).toBe(2)
  })

  it('en las puntas cede y vuelve', () => {
    const row = rowOf(5)
    const path = swipe(row, trackpad(60))
    expect(Math.max(...path)).toBeGreaterThan(5)
    expect(Math.max(...path)).toBeLessThan(5.25)
    expect(row.position).toBe(5)
  })

  it('con movimiento reducido se acomoda de una vez', () => {
    const row = rowOf()
    row.instant = true
    row.goTo(3)
    expect(row.position).toBe(3)
    expect(row.moving).toBe(false)
  })
})

describe('arrastre de costado con el deck', () => {
  function deckWith(row: CaseRow): Deck {
    const deck = new Deck()
    deck.reset(3)
    deck.setViewport(800)
    for (let i = 0; i < 3; i++) deck.setFrame(i, 100, 500, 0)
    deck.side = row
    return deck
  }

  it('de costado mueve la fila y no la página, y no cuenta como click', () => {
    const row = rowOf()
    const deck = deckWith(row)
    deck.dragStart(400, 0, 600)
    for (let k = 1; k <= 10; k++) deck.dragMove(400 + k * 4, k * 16, 600 - k * 20)
    expect(deck.position).toBe(0)
    expect(deck.dragged).toBe(true)
    expect(row.position).toBeGreaterThan(0.15)
    deck.dragEnd(170)
    while (row.moving) row.advance(0.016)
    expect(row.position).toBe(1)
  })

  it('en vertical mueve la página y no la fila, aunque después se incline', () => {
    const row = rowOf()
    const deck = deckWith(row)
    deck.dragStart(600, 0, 400)
    for (let k = 1; k <= 10; k++) deck.dragMove(600 - k * 20, k * 16, 400 - (k > 5 ? (k - 5) * 40 : 0))
    expect(deck.position).toBeCloseTo(200 / 800, 2)
    expect(row.position).toBe(0)
  })
})
