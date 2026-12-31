import { describe, expect, it } from 'vitest'
import { CASES } from './cases.js'
import { SHOWCASE } from './content.js'
import { leadIn } from './lead-in.js'

const bodies = Object.entries(CASES)
/** Las imágenes que hay en `static/casos/`, sin cargarlas. */
const images = Object.keys(import.meta.glob('/static/casos/**/*.{webp,svg}'))

describe('CASES', () => {
  it('cada caso del showcase tiene su cuerpo, y ninguno sobra', () => {
    expect(Object.keys(CASES)).toEqual(SHOWCASE.projects.map((p) => p.id))
  })

  it('cada cuerpo tiene la forma que dibuja la página', () => {
    for (const [id, body] of bodies) {
      expect(body.numbers, id).toHaveLength(3)
      expect(body.process, id).toHaveLength(4)
      expect(body.facts.length, id).toBeGreaterThan(0)
      expect(body.faq.length, id).toBeGreaterThan(0)
      expect(body.story.length, id).toBeGreaterThanOrEqual(1)
      expect(body.story.length, id).toBeLessThanOrEqual(4)
      for (const { media } of body.story) {
        if (!media.crop) continue
        expect(media.crop.x + media.crop.width, media.src).toBeLessThanOrEqual(1600)
        expect(media.crop.y + media.crop.height, media.src).toBeLessThanOrEqual(1000)
      }
    }
  })

  it('los títulos destacan una parte y los párrafos abren con lead-in (DESIGN.md §3)', () => {
    for (const [id, body] of bodies) {
      expect(leadIn(body.summary).lead, id).not.toBe('')
      for (const item of [...body.story, ...body.process]) {
        expect(item.title, item.title).toMatch(/\*\*.+\*\*/)
        // Con una sola oración no hay lead-in: va entera en un tono.
        if (/[.?!:]\s/.test(item.body)) expect(leadIn(item.body).lead, item.body).not.toBe('')
      }
    }
  })

  it('cada imagen está en static/ (los videos no se versionan: sin ellos queda la imagen)', () => {
    const files = [
      ...bodies.flatMap(([, body]) => body.story.map((step) => step.media.src)),
      ...SHOWCASE.projects.flatMap((p) => [p.preview.src, ...(p.logo ? [p.logo.src] : [])]),
    ]
    for (const src of files) expect(images).toContain(`/static${src}`)
  })

  it('sin rayas largas', () => {
    expect(JSON.stringify([CASES, SHOWCASE.projects])).not.toContain('—')
  })
})
