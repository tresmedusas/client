import type { CasesLook } from '$lib/scene/success-cases.js'
import { formatConst, type ControlGroup } from './warp-lab.js'

/**
 * Banco de pruebas de los casos de éxito de la home (solo en desarrollo;
 * pedido del usuario, 2026-12-02): qué se puede ajustar de la escena y del
 * vidrio, y cómo se copia a `success-cases.ts`.
 */
export const CASES_CONTROLS: readonly ControlGroup<keyof CasesLook>[] = [
  {
    title: 'Escena',
    controls: [
      { key: 'headTop', label: 'Aire sobre el título (px)', min: 0, max: 80, step: 1 },
      { key: 'headGap', label: 'Aire bajo el título (px)', min: 8, max: 120, step: 1 },
      { key: 'ctaGap', label: 'Aire hasta el botón (px)', min: 8, max: 120, step: 1 },
      { key: 'compactHeadGap', label: 'Aire bajo el título en un teléfono (px)', min: 8, max: 120, step: 1 },
      { key: 'compactCtaGap', label: 'Aire hasta el botón en un teléfono (px)', min: 8, max: 120, step: 1 },
      { key: 'minHeight', label: 'Alto mínimo de la card en escritorio (px)', min: 160, max: 600, step: 1, hint: 'Por debajo, la escena scrollea adentro. El resto del tamaño es el de las cards del showcase.' },
    ],
  },
  {
    title: 'Vidrio',
    controls: [
      { key: 'appearSpeed', label: 'Rapidez con que aparece y se va (1/s)', min: 2, max: 40, step: 1 },
      { key: 'appearFrom', label: 'Tamaño al empezar a aparecer', min: 0.8, max: 1, step: 0.005, hint: '1 = no crece.' },
      { key: 'pad', label: 'Sobresale de la captura (px por lado)', min: 0, max: 24, step: 1 },
      { key: 'magnify', label: 'Aumento de la captura de abajo', min: 1, max: 2.5, step: 0.01 },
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
