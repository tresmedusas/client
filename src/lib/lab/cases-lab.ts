import type { CasesLook } from '$lib/scene/success-cases.js'
import { formatConst, type ControlGroup } from './warp-lab.js'

/**
 * Banco de pruebas de los casos de éxito de la home (solo en desarrollo;
 * pedido del usuario, 2026-12-02): qué se puede ajustar de las cards y del
 * vidrio, y cómo se copia a `success-cases.ts`.
 */
export const CASES_CONTROLS: readonly ControlGroup<keyof CasesLook>[] = [
  {
    title: 'Ancho',
    controls: [
      { key: 'maxWidth', label: 'Ancho máximo de las cards juntas (px)', min: 400, max: 1600, step: 10, hint: 'La columna del sitio mide 1080: más ancho, las cards salen de ella.' },
      { key: 'widthFraction', label: 'Como mucho (fracción de la ventana)', min: 0.4, max: 1, step: 0.01 },
      { key: 'minCardWidth', label: 'Ancho mínimo de cada card (px)', min: 0, max: 1000, step: 10, hint: '0 = sin mínimo. Si no entran en la ventana, desbordan a los costados y se arrastran.' },
      { key: 'compactFraction', label: 'En un teléfono (fracción de la ventana)', min: 0.5, max: 1, step: 0.01 },
      { key: 'compactMinCardWidth', label: 'Ancho mínimo de cada card en un teléfono (px)', min: 0, max: 900, step: 10, hint: '0 = sin mínimo.' },
    ],
  },
  {
    title: 'Cards',
    controls: [
      { key: 'columns', label: 'Por fila en escritorio', min: 1, max: 4, step: 1 },
      { key: 'compactColumns', label: 'Por fila en un teléfono', min: 1, max: 4, step: 1 },
      { key: 'aspect', label: 'Proporción ancho / alto (1.5 = 3:2)', min: 0.6, max: 3, step: 0.01, hint: 'Solo decide el alto: el ancho sale de «Ancho». Menos de 1, verticales.' },
      { key: 'compactAspect', label: 'Proporción en un teléfono', min: 0.6, max: 3, step: 0.01 },
      { key: 'fitHeight', label: 'Bajar de alto si no entran (0 / 1)', min: 0, max: 1, step: 1, hint: '1: en una ventana baja, más apaisadas, con el mismo ancho. 0: la proporción queda y la escena scrollea adentro.' },
      { key: 'minHeight', label: 'Alto mínimo en escritorio (px)', min: 80, max: 400, step: 1, hint: 'Al bajar de alto, hasta acá; por debajo, la escena scrollea adentro.' },
      { key: 'gap', label: 'Separación (px)', min: 0, max: 80, step: 1 },
      { key: 'compactGap', label: 'Separación en un teléfono (px)', min: 0, max: 40, step: 1 },
      { key: 'ctaGap', label: 'Aire hasta el botón (px)', min: 8, max: 120, step: 1 },
    ],
  },
  {
    title: 'Vidrio',
    controls: [
      { key: 'appearSpeed', label: 'Rapidez con que aparece y se va (1/s)', min: 2, max: 40, step: 1 },
      { key: 'appearFrom', label: 'Tamaño al empezar a aparecer', min: 0.8, max: 1, step: 0.005, hint: '1 = no crece.' },
      { key: 'pad', label: 'Sobresale de la card (px por lado)', min: 0, max: 24, step: 1 },
      { key: 'compactPad', label: 'Sobresale en un teléfono (px)', min: 0, max: 16, step: 1 },
      { key: 'magnify', label: 'Aumento de la card de abajo', min: 1, max: 2.5, step: 0.01 },
      { key: 'pull', label: 'Se corre hacia el puntero', min: 0, max: 0.2, step: 0.005 },
      { key: 'zoomSpeed', label: 'Rapidez del aumento (1/s)', min: 2, max: 30, step: 0.5 },
    ],
  },
  {
    title: 'Material del vidrio',
    controls: [
      { key: 'bevel', label: 'Ancho del bisel (px)', min: 0, max: 60, step: 1 },
      { key: 'bevelDepth', label: 'Alto del bisel (px)', min: 0, max: 60, step: 1 },
      { key: 'refraction', label: 'Refracción', min: 0, max: 3, step: 0.05 },
      { key: 'specular', label: 'Brillo', min: 0, max: 1, step: 0.01 },
      { key: 'rim', label: 'Canto', min: 0, max: 1.5, step: 0.01 },
      { key: 'shadow', label: 'Sombra', min: 0, max: 0.3, step: 0.005, hint: 'DESIGN.md §5: 0.1 como mucho.' },
      { key: 'shadowSpread', label: 'Alcance de la sombra (px)', min: 0, max: 80, step: 1 },
      { key: 'shadowOffset', label: 'La sombra baja (px)', min: 0, max: 40, step: 1 },
    ],
  },
]

/** El look como código para pegar en `success-cases.ts`. */
export const formatCasesLook = (look: CasesLook): string => formatConst('CASES_LOOK', 'CasesLook', look, CASES_CONTROLS)
