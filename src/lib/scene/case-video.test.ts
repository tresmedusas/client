import { describe, expect, it, vi } from 'vitest'
import { hasVideo } from './case-video.js'

const reply = (status: number, type: string) => vi.fn(async () => new Response(null, { status, headers: { 'content-type': type } }))

describe('hasVideo', () => {
  it('pregunta una sola vez por video, sin descargarlo', async () => {
    const request = reply(200, 'video/mp4')
    expect(await hasVideo('/a.mp4', request)).toBe(true)
    expect(await hasVideo('/a.mp4', request)).toBe(true)
    expect(request).toHaveBeenCalledTimes(1)
    expect(request).toHaveBeenCalledWith('/a.mp4', { method: 'HEAD' })
  })

  it('uno que falta queda en la imagen, también si el servidor contesta con una página', async () => {
    expect(await hasVideo('/b.mp4', reply(404, 'text/html'))).toBe(false)
    expect(await hasVideo('/c.mp4', reply(200, 'text/html'))).toBe(false)
  })

  it('después de un corte de red, vuelve a preguntar', async () => {
    expect(await hasVideo('/d.mp4', vi.fn(async () => Promise.reject(new TypeError('sin red'))))).toBe(false)
    expect(await hasVideo('/d.mp4', reply(200, 'video/mp4'))).toBe(true)
  })
})
