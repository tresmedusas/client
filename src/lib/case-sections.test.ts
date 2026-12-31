import { describe, expect, it } from 'vitest'
import { nextCase } from './case-sections.js'
import { SHOWCASE, type Project } from './content.js'

const project = (id: string): Project => ({ ...SHOWCASE.projects[0]!, id })
const PROJECTS = ['a', 'b', 'c'].map(project)

describe('nextCase', () => {
  it('es el que sigue en el orden del showcase, con su lugar', () => {
    expect(nextCase(PROJECTS, 'a')).toMatchObject({ project: { id: 'b' }, index: 1, href: '/showcase/b' })
  })

  it('después del último vuelve al primero', () => {
    expect(nextCase(PROJECTS, 'c')).toMatchObject({ project: { id: 'a' }, index: 0 })
  })

  it('nunca es el mismo caso', () => {
    expect(nextCase(PROJECTS.slice(0, 1), 'a')).toBeNull()
  })
})
