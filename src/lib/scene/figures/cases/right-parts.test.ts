import type { Object3D } from 'three'
import { describe, expect, it } from 'vitest'
import { HOW_LOOK } from '../../how-work-look.js'
import { ELEVATION } from '../kit.js'
import { buildCarpinteriaRanch } from './carpinteria-ranch.js'
import { buildCoque } from './coque.js'
import { buildRezuma } from './rezuma.js'
import { settleShadow } from './right-motion.js'
import { plainKit } from './right-snapshot.js'

describe('Rig', () => {
  for (const [name, build] of Object.entries({ buildCarpinteriaRanch, buildRezuma, buildCoque })) {
    it(`${name} se dibuja en pocas llamadas, y sus lugares entran en cualquier teléfono`, () => {
      const { root } = build(plainKit(), HOW_LOOK, true)
      const drawn: Object3D[] = []
      let slots = 0
      root.traverse((o) => {
        if ('geometry' in o) drawn.push(o)
        slots += ((o.userData.slots as unknown[] | undefined) ?? []).length
      })
      // La grilla, la sombra, las caras, los trazos y, a lo sumo, los que se funden.
      expect(drawn.length).toBeLessThanOrEqual(5)
      // Cuatro vectores por pieza: hay GPUs con solo 256 para todo el shader.
      expect(slots * 4).toBeLessThan(200)
    })
  }
})

describe('settleShadow', () => {
  it('la sombra se apaga adentro del marco, también con la cámara arriba', () => {
    const frame = { width: 460, height: 470 }
    for (const view of [{ zoom: 0.79, y: 360 }, { zoom: 0.98, y: 238 }, { zoom: 0.9, y: 0 }]) {
      const shadow = plainKit().shadow(1, 1)
      settleShadow(shadow, 980, 560, 0, view, frame)
      const low = (shadow.position.z + shadow.scale.y / 2) * Math.sin(ELEVATION) + view.y * Math.cos(ELEVATION)
      expect(low * view.zoom).toBeLessThan(frame.height / 2)
      expect((shadow.scale.x / 2) * view.zoom).toBeLessThanOrEqual(frame.width / 2 + 1e-6)
    }
  })
})
