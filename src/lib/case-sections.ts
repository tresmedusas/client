import type { CaseBody } from './cases.js'
import { caseHref, type Project, type Section } from './content.js'

/**
 * Los títulos de los bloques de la página de un caso, iguales para todos los
 * casos (los datos de cada uno están en `cases.ts`). Los leen la capa
 * semántica (`case-body.svelte`) y la escena (`scene/case-*.svelte`).
 */

/** El resumen: el nombre del caso y su contexto. */
export function summarySection(project: Project, body: CaseBody): Section {
  return { id: 'resumen', title: `${project.name}, **en resumen.**`, intro: body.summary }
}

export const PROCESS_SECTION: Section = { id: 'proceso', title: 'Cómo lo **hicimos.**' }
export const FAQ_SECTION: Section = { id: 'preguntas', title: 'Preguntas **frecuentes.**' }
export const NEXT_SECTION: Section = { id: 'otros-casos', title: 'Otros **casos.**' }

/** Cuántos casos se ofrecen al final de la página. */
export const NEXT_COUNT = 2

/** Un caso con su lugar en el showcase, que es el que pide la transición. */
export interface NextCase {
  project: Project
  index: number
  href: string
}

/** Los `count` casos que siguen a `id` en el orden del showcase; después del último, vuelve al primero. */
export function nextCases(projects: readonly Project[], id: string, count: number = NEXT_COUNT): NextCase[] {
  const at = projects.findIndex((p) => p.id === id)
  const next: NextCase[] = []
  for (let k = 1; k < projects.length && next.length < count; k++) {
    const index = (at + k) % projects.length
    const project = projects[index]
    if (project && project.id !== id) next.push({ project, index, href: caseHref(project.id) })
  }
  return next
}
