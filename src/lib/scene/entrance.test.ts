import { describe, expect, it } from 'vitest'
import { ABOUT, HOW_WORK } from '$lib/content.js'
import { headlineTokens } from '$lib/inline-headline.js'
import { ENTRANCE_LOOK as L, blockAt, easeOut, entered, headTimeline, shouldEnter, wordsTimeline } from './entrance.js'
import { Entrance } from './entrance.svelte.js'

describe('entrance', () => {
  it('la curva va de 0 a 1 y se queda ahí', () => {
    expect(easeOut(-1)).toBe(0)
    expect(easeOut(0)).toBe(0)
    expect(easeOut(1)).toBe(1)
    expect(easeOut(2)).toBe(1)
    expect(easeOut(0.5)).toBeGreaterThan(0.5)
  })

  it('un elemento espera su turno y llega entero al final de su duración', () => {
    expect(entered(0.1, 0.2, 0.5)).toBe(0)
    expect(entered(0.7, 0.2, 0.5)).toBe(1)
    expect(entered(0.45, 0.2, 0.5)).toBeGreaterThan(0)
  })

  it('arranca cuando la escena está bastante adentro, desde abajo o desde arriba', () => {
    expect(shouldEnter(-0.9)).toBe(false)
    expect(shouldEnter(-0.5)).toBe(true)
    expect(shouldEnter(0)).toBe(true)
    expect(shouldEnter(0.5)).toBe(true)
    expect(shouldEnter(1)).toBe(false)
  })

  it('las palabras del título entran de a una, y la intro después de la última', () => {
    const t = headTimeline(HOW_WORK.section)
    expect(t.words).toHaveLength(headlineTokens(HOW_WORK.section.title).length)
    for (let i = 1; i < t.words.length; i++) expect(t.words[i]! - t.words[i - 1]!).toBeCloseTo(L.wordStep)
    expect(t.intro).toBeGreaterThan(t.words.at(-1)!)
    expect(t.next).toBeGreaterThan(t.intro)
    expect(t.end).toBeGreaterThanOrEqual(t.intro + L.duration)
  })

  it('con etiqueta, el título espera a que arranque la etiqueta', () => {
    const t = headTimeline({ label: 'Tu proyecto', title: 'Hola **mundo**' })
    expect(t.words[0]).toBeCloseTo(t.label + L.step)
  })

  it('sin intro, lo que sigue espera solo al título', () => {
    const t = headTimeline({ title: ABOUT.section.title })
    expect(t.next).toBeCloseTo(t.words.at(-1)! + L.step)
  })

  it('lo que sigue a un titular entra cuando su última palabra va por la mitad', () => {
    const t = wordsTimeline(4)
    expect(t.words[0]).toBe(L.start)
    expect(t.after).toBeCloseTo(t.words[3]! + L.wordDuration / 2)
    expect(t.end).toBeCloseTo(t.words[3]! + L.wordDuration)
  })

  it('los bloques que siguen al encabezado van de a uno', () => {
    expect(blockAt(1, 0)).toBe(1)
    expect(blockAt(1, 2)).toBeCloseTo(1 + 2 * L.step)
  })
})

describe('Entrance', () => {
  it('antes de arrancar no se ve nada; después de terminar, todo', () => {
    const e = new Entrance()
    expect(e.at(0, 0.5)).toBe(0)
    e.start()
    expect(e.running).toBe(true)
    e.advance(0.25)
    const mid = e.at(0, 0.5)
    expect(mid).toBeGreaterThan(0)
    expect(mid).toBeLessThan(1)
    e.advance(0.3)
    expect(e.done).toBe(true)
    expect(e.running).toBe(false)
    expect(e.at(0, 0.5)).toBe(1)
  })

  it('el reloj corre hasta el elemento que termina último', () => {
    const e = new Entrance()
    e.at(0, 0.5)
    e.at(0.4, 0.5)
    e.start()
    e.advance(0.6)
    expect(e.done).toBe(false)
    e.advance(0.35)
    expect(e.done).toBe(true)
  })

  it('sin movimiento, todo queda en su lugar sin animar', () => {
    const e = new Entrance()
    e.finish()
    expect(e.running).toBe(false)
    expect(e.at(10, 1)).toBe(1)
  })
})
