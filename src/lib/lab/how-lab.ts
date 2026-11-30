import type { HowWorkLook } from '$lib/scene/how-work-look.js'
import type { FigurePlate, SheetMode, SheetsLook } from './how-sheets/look.js'
import { formatConst, type ControlGroup } from './warp-lab.js'

/**
 * Banco de pruebas de «Cómo trabajamos» (solo en desarrollo): qué se puede
 * ajustar del recorrido y de la figura, y cómo se copia a `how-work-look.ts`.
 * Las propuestas que no quedaron se eligen acá.
 */

/**
 * Qué se ve:
 * - `pieces`: la del sitio, las piezas que terminan en un bloque.
 * - `layers`: la otra propuesta, guardada: la vista explotada (`how-layers.ts`).
 * - `sheets`: lo que hubo hasta 2026-11-30, las hojas (`how-sheets/`).
 */
export type HowVariant = 'pieces' | 'layers' | 'sheets'

export const HOW_VARIANTS: readonly { variant: HowVariant; label: string }[] = [
  { variant: 'pieces', label: 'Piezas (la del sitio)' },
  { variant: 'layers', label: 'Capas (guardada)' },
  { variant: 'sheets', label: 'Hojas (la anterior)' },
]

export const HOW_CONTROLS: readonly ControlGroup<keyof HowWorkLook>[] = [
  {
    title: 'Recorrido (fracciones de la ventana)',
    controls: [
      { key: 'head', label: 'Encabezado', min: 0, max: 1, step: 0.05, hint: 'Cuánto scroll tarda en irse.' },
      { key: 'hold', label: 'Pausa en cada etapa', min: 0, max: 1.5, step: 0.05 },
      { key: 'move', label: 'Paso entre etapas', min: 0.1, max: 1.5, step: 0.01 },
    ],
  },
  {
    title: 'Texto',
    controls: [{ key: 'titleMax', label: 'Título del paso, máximo (px)', min: 28, max: 64, step: 1 }],
  },
  {
    title: 'Figura',
    controls: [
      { key: 'ink', label: 'Tinta de los volúmenes (× 5 % y 9 %)', min: 0.5, max: 4, step: 0.05 },
      { key: 'stroke', label: 'Opacidad de los trazos', min: 0.1, max: 0.8, step: 0.01 },
      { key: 'links', label: 'Hilos que enredan las piezas', min: 0, max: 0.6, step: 0.01 },
      { key: 'lens', label: 'Diámetro de la lupa (px de diseño)', min: 80, max: 220, step: 2 },
      { key: 'magnify', label: 'Aumento de la lupa', min: 1, max: 2.5, step: 0.05 },
      { key: 'blockZoom', label: 'Escala del bloque final', min: 0.8, max: 1.8, step: 0.02 },
    ],
  },
]

/** Todo el look como código para pegar en `how-work-look.ts`. */
export const formatHowLook = (look: HowWorkLook): string => formatConst('HOW_LOOK', 'HowWorkLook', look, HOW_CONTROLS)

// ── Hojas ────────────────────────────────────────────────────────
export const SHEET_CONTROLS: readonly ControlGroup<keyof SheetsLook>[] = [
  {
    title: 'Hojas',
    controls: [
      { key: 'hold', label: 'Pausa antes de la siguiente (fracción de la ventana)', min: 0, max: 1.5, step: 0.05, hint: 'Cuánto scroll queda quieta cada hoja, para leerla.' },
      { key: 'sink', label: 'La de atrás se hunde hasta (escala)', min: 0.8, max: 1, step: 0.005 },
      { key: 'veil', label: 'Velo de tinta sobre la de atrás', min: 0, max: 0.3, step: 0.005 },
      { key: 'radius', label: 'Radio de la hoja (px)', min: 0, max: 64, step: 1 },
      { key: 'shadow', label: 'Sombra de la hoja que sube', min: 0, max: 0.2, step: 0.005, hint: 'DESIGN.md §5: 0.1 como mucho.' },
      { key: 'shadowSpread', label: 'Alcance de la sombra (px)', min: 0, max: 120, step: 1 },
    ],
  },
  {
    title: 'Hojas de vidrio',
    controls: [
      { key: 'glassBlur', label: 'Blur de lo de atrás (px)', min: 0, max: 29, step: 0.5 },
      { key: 'glassRefraction', label: 'Refracción', min: 0, max: 2, step: 0.05 },
      { key: 'glassTint', label: 'Papel al empezar a subir', min: 0, max: 1, step: 0.01, hint: 'Llega a 1 (papel) cuando la hoja termina de subir.' },
    ],
  },
]

export const SHEET_FIGURE_CONTROLS: readonly ControlGroup<keyof SheetsLook>[] = [
  {
    title: 'Figuras',
    controls: [
      { key: 'figureHeight', label: 'Alto en las hojas (fracción de la ventana)', min: 0.25, max: 0.75, step: 0.01 },
      { key: 'figureMax', label: 'Ancho máximo de corrido (px)', min: 400, max: 1100, step: 10 },
      { key: 'ink', label: 'Tinta de los volúmenes (× 5 % y 9 %)', min: 0.5, max: 3, step: 0.05 },
      { key: 'stroke', label: 'Opacidad de los trazos', min: 0.1, max: 0.6, step: 0.01, hint: 'De fábrica, 0.45 (el resto de las figuras, 0.22).' },
      { key: 'platePad', label: 'Margen de la placa (px)', min: -80, max: 80, step: 1, hint: 'Negativo: la placa queda más chica que el marco.' },
    ],
  },
]

export const SHEET_GROUPS = [...SHEET_CONTROLS, ...SHEET_FIGURE_CONTROLS]

/** El look de las hojas como código para pegar en `how-sheets/look.ts`. */
export function formatSheetsLook(look: SheetsLook, sheets: SheetMode, plate: FigurePlate, solid: boolean): string {
  return (
    formatConst('SHEETS_LOOK', 'SheetsLook', look, SHEET_GROUPS) +
    `\nexport const SHEETS_MODE: SheetMode = '${sheets}'\n` +
    `export const SHEETS_PLATE: FigurePlate = '${plate}'\n` +
    `export const SHEETS_SOLID = ${solid}\n`
  )
}
