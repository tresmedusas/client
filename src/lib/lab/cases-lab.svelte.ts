import { CASES_LOOK, type CasesLook } from '$lib/scene/success-cases.js'
import { diffValues, mergeValues } from './warp-lab.js'

/**
 * El estado del banco de pruebas de los casos de éxito de la home,
 * compartido por el panel y la escena. Solo existe en desarrollo: en el
 * build, la escena usa `CASES_LOOK` tal cual. Se guarda en localStorage
 * (solo lo que difiere de fábrica).
 */
const STORAGE_KEY = 'tres-medusas:cases-lab'

function load(): unknown {
  if (typeof localStorage === 'undefined') return {}
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')
  } catch {
    return {}
  }
}

class CasesLab {
  look = $state<CasesLook>({ ...CASES_LOOK })

  constructor() {
    this.look = mergeValues(CASES_LOOK, load())
  }

  reset() {
    this.look = { ...CASES_LOOK }
  }

  save() {
    if (typeof localStorage === 'undefined') return
    localStorage.setItem(STORAGE_KEY, JSON.stringify(diffValues(CASES_LOOK, $state.snapshot(this.look))))
  }
}

/** `null` fuera de desarrollo: así el build no lo incluye. */
export const casesLab = import.meta.env.DEV ? new CasesLab() : null
