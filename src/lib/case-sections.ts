import type { CaseBody } from './cases.js'
import { caseHref, type Link, type Project, type Section } from './content.js'

/**
 * Los títulos de las escenas de la página de un caso, iguales para todos los
 * casos (los datos de cada uno están en `cases.ts`). Los leen la capa
 * semántica (`case-body.svelte`) y la escena (`scene/case-*.svelte`).
 */

/** El resumen: el nombre del caso y su contexto. */
export function summarySection(project: Project, body: CaseBody): Section {
  return { id: 'resumen', title: `${project.name}, **en resumen.**`, intro: body.summary }
}

export const PROCESS_SECTION: Section = { id: 'proceso', title: 'Cómo lo **hicimos.**' }
export const FAQ_SECTION: Section = { id: 'preguntas', title: 'Preguntas **frecuentes.**' }

/** El siguiente caso en el orden del showcase, con su lugar en él, que es el que pide la transición. */
export interface NextCase {
  project: Project
  index: number
  href: string
  section: Section
  open: Link
}

/** El caso que sigue a `id`; después del último, el primero. */
export function nextCase(projects: readonly Project[], id: string): NextCase | null {
  const index = (projects.findIndex((p) => p.id === id) + 1) % projects.length
  const project = projects[index]
  if (!project || project.id === id) return null
  const href = caseHref(project.id)
  return {
    project,
    index,
    href,
    section: { id: 'siguiente-caso', label: 'Siguiente caso', title: project.name, intro: project.line },
    open: { label: 'Ver el caso', href },
  }
}
