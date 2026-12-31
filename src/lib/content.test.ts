import { describe, expect, it } from 'vitest'
import { ABOUT, CASE_PAGE, CASE_SCENES, CONTACT_SECTION, HOME_SCENES, FEATURED, caseHref, caseIndex, caseOf, caseSection, HOW_WORK, pageOf, scenesOf, SHOWCASE, SHOWCASE_SCENES, TERMS_SCENES, type Section } from './content.js'
import { headlineParts } from './inline-headline.js'
import { leadIn } from './lead-in.js'

describe('pageOf', () => {
  it('reconoce cada página, con o sin barra final', () => {
    expect(pageOf('/')).toBe('home')
    expect(pageOf('/showcase/')).toBe('showcase')
    expect(pageOf('/terminos')).toBe('terms')
  })
})

describe('scenesOf', () => {
  it('da las escenas de cada página', () => {
    expect(scenesOf('/')).toBe(HOME_SCENES)
    expect(scenesOf('/showcase')).toBe(SHOWCASE_SCENES)
    expect(scenesOf('/terminos/')).toBe(TERMS_SCENES)
  })

  it('cada caso tiene su página en /showcase/{id}', () => {
    for (const project of SHOWCASE.projects) {
      expect(pageOf(caseHref(project.id))).toBe('case')
      expect(scenesOf(`${caseHref(project.id)}/`)).toBe(CASE_SCENES)
      expect(caseOf(caseHref(project.id))).toBe(project)
    }
    expect(caseOf('/showcase/no-existe')).toBeUndefined()
    expect(pageOf('/showcase/no-existe')).toBe('home')
  })
})

describe('CASE_SCENES', () => {
  it('termina en el cierre y no repite anclas', () => {
    expect(CASE_SCENES.at(-1)).toBe(CASE_PAGE.closing.section.id)
    expect(new Set(CASE_SCENES).size).toBe(CASE_SCENES.length)
  })
})

describe('encabezados de sección', () => {
  const sections: Section[] = [HOW_WORK.section, ABOUT.section, CONTACT_SECTION.section, SHOWCASE.section, SHOWCASE.closing.section]

  it('llevan titular inline (tramos destacados y apagados) y lead-in en la intro, si la tienen (DESIGN.md §3)', () => {
    for (const section of sections) {
      const parts = headlineParts(section.title)
      expect(parts.some((p) => p.accent), section.title).toBe(true)
      expect(parts.some((p) => !p.accent && p.text.trim() !== ''), section.title).toBe(true)
      if (section.intro) expect(leadIn(section.intro).lead, section.intro).not.toBe('')
    }
  })

  it('la página de un caso: titular inline en dos tonos y una sola línea, sin etiqueta', () => {
    for (const project of SHOWCASE.projects) {
      const section = caseSection(project)
      expect(section.label).toBeUndefined()
      const parts = headlineParts(section.title)
      expect(parts.some((p) => p.accent), section.title).toBe(true)
      expect(parts.some((p) => !p.accent && p.text.trim() !== ''), section.title).toBe(true)
      // Una sola oración, sin lead-in: va en un solo tono sobre el color.
      expect(leadIn(section.intro!).lead).toBe('')
    }
  })

  it('los pasos de Cómo trabajamos destacan una parte del título', () => {
    for (const step of HOW_WORK.steps) expect(step.title, step.title).toMatch(/\*\*.+\*\*/)
  })
})

describe('casos de éxito', () => {
  it('la home lleva cuatro destacados, en el orden del showcase', () => {
    expect(FEATURED.map((p) => p.id)).toEqual(['aplynaut', 'colegio-marin', 'pulso', 'carpinteria-ranch'])
  })

  it('caseIndex da el lugar del caso en cada página', () => {
    const last = SHOWCASE.projects.at(-1)!
    expect(caseIndex('showcase', last)).toBe(SHOWCASE.projects.length - 1)
    // No está destacado: en la home no tiene card.
    expect(caseIndex('home', last)).toBe(-1)
    expect(caseIndex('home', FEATURED[2]!)).toBe(2)
  })
})
