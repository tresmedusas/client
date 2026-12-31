import { describe, expect, it } from 'vitest'
import { CASES } from '$lib/cases.js'
import { SHOWCASE } from '$lib/content.js'
import { PHONE_MEDIA, forScreen, phoneCover, phoneHero, phoneMedia } from './phone.js'

const files = Object.keys(import.meta.glob('/static/casos/*.webp'))

describe('forScreen', () => {
  it('en un teléfono pide la versión chica de un caso', () => {
    expect(forScreen('/casos/pulso.webp', true)).toBe('/casos/pulso-small.webp')
    expect(forScreen('/casos/video/pulso.mp4', true)).toBe('/casos/video/pulso-small.mp4')
  })

  it('en escritorio, y con lo que no es de un caso, deja el archivo como está', () => {
    expect(forScreen('/casos/pulso.webp', false)).toBe('/casos/pulso.webp')
    expect(forScreen('/casos/pulso-tall.webp', true)).toBe('/casos/pulso-tall.webp')
    expect(forScreen('data:image/png;base64,AA', true)).toBe('data:image/png;base64,AA')
  })

  it('cada imagen de un caso tiene su versión chica', () => {
    const covers = SHOWCASE.projects.map((project) => project.preview.src)
    const steps = [...JSON.stringify(CASES).matchAll(/\/casos\/[\w-]+\.webp/g)].map(([src]) => src)
    expect(steps.length).toBeGreaterThan(0)
    for (const src of [...covers, ...steps]) expect(files).toContain(`/static${forScreen(src, true)}`)
  })
})

describe('phoneMedia', () => {
  it('toma el alto que haya, entre las dos proporciones', () => {
    expect(phoneMedia(300, 350)).toEqual({ width: 300, height: 350 })
    expect(phoneMedia(300, 900).height).toBe(300 / PHONE_MEDIA.tallest)
    expect(phoneMedia(300, 50).height).toBe(300 / PHONE_MEDIA.widest)
  })
})

describe('phoneHero', () => {
  it('nunca recorta la captura mientras haya lugar para una de las dos', () => {
    expect(phoneHero(342, 600)).toEqual({ width: 342, height: 428 })
    expect(phoneHero(342, 380)).toEqual({ width: 304, height: 380 })
    expect(phoneHero(342, 320)).toEqual({ width: 342, height: 286 })
  })
})

describe('phoneCover', () => {
  it('elige la vertical o la casi cuadrada, según el lugar', () => {
    expect(phoneCover('/casos/pulso.webp', 0.75)).toBe('/casos/pulso-tall.webp')
    expect(phoneCover('/casos/video/pulso.mp4', 1.2)).toBe('/casos/video/pulso-square.mp4')
  })

  it('las dos versiones de cada portada están, y la vertical de cada paso que la pide', () => {
    for (const { preview } of SHOWCASE.projects) for (const aspect of [0.75, 1.2]) expect(files).toContain(`/static${phoneCover(preview.src, aspect)}`)
    const tall = Object.values(CASES).flatMap((body) => body.story.filter((step) => step.media.tall))
    expect(tall.length).toBeGreaterThan(0)
    for (const { media } of tall) expect(files).toContain(`/static${phoneCover(media.src, 0)}`)
  })
})
