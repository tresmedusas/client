import { describe, expect, it } from 'vitest'
import { nextCases } from './case-sections.js'
import { SHOWCASE, type Project } from './content.js'

const project = (id: string): Project => ({ ...SHOWCASE.projects[0]!, id })
const PROJECTS = ['a', 'b', 'c', 'd'].map(project)
const ids = (list: ReturnType<typeof nextCases>) => list.map((n) => n.project.id)

describe('nextCases', () => {
  it('ofrece los que siguen en el orden del showcase, con su lugar', () => {
    const next = nextCases(PROJECTS, 'a')
    expect(ids(next)).toEqual(['b', 'c'])
    expect(next.map((n) => n.index)).toEqual([1, 2])
    expect(next[0]!.href).toBe('/showcase/b')
  })

  it('después del último vuelve al primero', () => {
    expect(ids(nextCases(PROJECTS, 'c'))).toEqual(['d', 'a'])
    expect(ids(nextCases(PROJECTS, 'd'))).toEqual(['a', 'b'])
  })

  it('nunca ofrece el mismo caso ni repite', () => {
    expect(ids(nextCases(PROJECTS.slice(0, 2), 'a'))).toEqual(['b'])
    expect(nextCases(PROJECTS.slice(0, 1), 'a')).toEqual([])
  })
})
