import { HOW_LOOK, type HowWorkLook } from '$lib/scene/how-work-look.js'
import { HOW_VARIANTS, type HowVariant } from './how-lab.js'
import {
  FIGURE_PLATES,
  SHEETS_LOOK,
  SHEETS_MODE,
  SHEETS_PLATE,
  SHEETS_SOLID,
  SHEET_MODES,
  type FigurePlate,
  type SheetMode,
  type SheetsLook,
} from './how-sheets/look.js'
import { diffValues, mergeValues } from './warp-lab.js'

/**
 * El estado del banco de pruebas de «Cómo trabajamos», compartido por el panel
 * y la escena. Solo existe en desarrollo: en el build, la escena usa los
 * valores de `how-work-look.ts` tal cual. Se guarda en localStorage (solo lo
 * que difiere de fábrica).
 */
const STORAGE_KEY = 'tres-medusas:how-lab'

interface Saved {
  variant?: string
  /** El look de Piezas y Capas. */
  how?: unknown
  /** El look de las hojas (la clave es de cuando eran las del sitio). */
  look?: unknown
  sheets?: string
  plate?: string
  solid?: boolean
}

function load(): Saved {
  if (typeof localStorage === 'undefined') return {}
  try {
    return (JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Saved) ?? {}
  } catch {
    return {}
  }
}

class HowLab {
  variant = $state<HowVariant>('pieces')
  look = $state<HowWorkLook>({ ...HOW_LOOK })

  // ── Hojas ──
  sheetsLook = $state<SheetsLook>({ ...SHEETS_LOOK })
  sheets = $state<SheetMode>(SHEETS_MODE)
  plate = $state<FigurePlate>(SHEETS_PLATE)
  solid = $state(SHEETS_SOLID)

  constructor() {
    const saved = load()
    this.variant = HOW_VARIANTS.find((v) => v.variant === saved.variant)?.variant ?? 'pieces'
    this.look = mergeValues(HOW_LOOK, saved.how)
    this.sheetsLook = mergeValues(SHEETS_LOOK, saved.look)
    this.sheets = SHEET_MODES.find((m) => m.mode === saved.sheets)?.mode ?? SHEETS_MODE
    this.plate = FIGURE_PLATES.find((p) => p.plate === saved.plate)?.plate ?? SHEETS_PLATE
    this.solid = saved.solid ?? SHEETS_SOLID
  }

  reset() {
    this.look = { ...HOW_LOOK }
  }

  resetSheets() {
    this.sheetsLook = { ...SHEETS_LOOK }
    this.sheets = SHEETS_MODE
    this.plate = SHEETS_PLATE
    this.solid = SHEETS_SOLID
  }

  save() {
    if (typeof localStorage === 'undefined') return
    const saved: Saved = {
      variant: this.variant !== 'pieces' ? this.variant : undefined,
      how: diffValues(HOW_LOOK, $state.snapshot(this.look)),
      look: diffValues(SHEETS_LOOK, $state.snapshot(this.sheetsLook)),
      // Solo lo que difiere de fábrica: así un cambio de fábrica llega a lo que no se tocó.
      sheets: this.sheets !== SHEETS_MODE ? this.sheets : undefined,
      plate: this.plate !== SHEETS_PLATE ? this.plate : undefined,
      solid: this.solid !== SHEETS_SOLID ? this.solid : undefined,
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved))
  }
}

/** `null` fuera de desarrollo: así el build no lo incluye. */
export const howLab = import.meta.env.DEV ? new HowLab() : null
