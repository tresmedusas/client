import { describe, expect, it } from 'vitest'
import { CASES } from '$lib/cases.js'
import { SHOWCASE } from '$lib/content.js'
import { forScreen } from './phone.js'

const files = Object.keys(import.meta.glob('/static/casos/*-small.webp'))

describe('forScreen', () => {
  it('en un teléfono pide la versión chica de un caso', () => {
    expect(forScreen('/casos/pulso.webp', true)).toBe('/casos/pulso-small.webp')
    expect(forScreen('/casos/video/pulso.mp4', true)).toBe('/casos/video/pulso-small.mp4')
  })

  it('en escritorio, y con lo que no es de un caso, deja el archivo como está', () => {
    expect(forScreen('/casos/pulso.webp', false)).toBe('/casos/pulso.webp')
    expect(forScreen('data:image/png;base64,AA', true)).toBe('data:image/png;base64,AA')
  })

  it('cada imagen de un caso tiene su versión chica', () => {
    const covers = SHOWCASE.projects.map((project) => project.preview.src)
    const steps = [...JSON.stringify(CASES).matchAll(/\/casos\/[\w-]+\.webp/g)].map(([src]) => src)
    expect(steps.length).toBeGreaterThan(0)
    for (const src of [...covers, ...steps]) expect(files).toContain(`/static${forScreen(src, true)}`)
  })
})
