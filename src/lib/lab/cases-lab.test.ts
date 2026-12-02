import { describe, expect, it } from 'vitest'
import { CASES_LOOK } from '$lib/scene/success-cases.js'
import { CASES_CONTROLS, formatCasesLook } from './cases-lab.js'

describe('controles de los casos de la home', () => {
  it('cubren cada valor del look, una vez', () => {
    const keys = CASES_CONTROLS.flatMap((g) => g.controls.map((c) => c.key))
    expect([...keys].sort()).toEqual(Object.keys(CASES_LOOK).sort())
  })

  it('los valores de fábrica entran en el rango de su control', () => {
    for (const control of CASES_CONTROLS.flatMap((g) => g.controls)) {
      const value = CASES_LOOK[control.key]
      expect(value).toBeGreaterThanOrEqual(control.min)
      expect(value).toBeLessThanOrEqual(control.max)
    }
  })

  it('copia el look como código para pegar', () => {
    const code = formatCasesLook({ ...CASES_LOOK, magnify: 1.4 })
    expect(code).toContain('export const CASES_LOOK: CasesLook = {')
    expect(code).toContain('  magnify: 1.4,')
  })
})
