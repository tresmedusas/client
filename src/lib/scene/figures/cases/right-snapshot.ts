/** Para los tests de las figuras: se arman y se miden sin canvas. */
import { Mesh, type Object3D } from 'three'
import type { HowState } from '../../how-work-look.js'
import { Kit } from '../kit.js'
import type { StageFigure } from '../pieces.js'
import type { Slot } from './right-parts.js'

/** Un kit sin la textura de la sombra, que necesita un `document`. */
export function plainKit(): Kit {
  const kit = new Kit()
  kit.shadow = () => new Mesh()
  return kit
}

/** Dónde quedó cada pieza visible de una figura, y cuánto se ve de ella, en un punto del recorrido. */
export function snapshot(figure: StageFigure, state: HowState): number[][] {
  figure.update(state, 0)
  figure.root.updateMatrixWorld(true)
  const all: number[][] = []
  const round = (v: number) => Math.round(v * 1e4) / 1e4 + 0
  const add = (o: Object3D, matrix: Object3D['matrix'], shown = 1) => o.visible && all.push([...matrix.elements.map(round), round(shown)])
  figure.root.traverse((o) => {
    add(o, o.matrixWorld)
    for (const slot of (o.userData.slots as Slot[] | undefined) ?? []) add(slot, slot.matrix, slot.shown)
  })
  return all
}
