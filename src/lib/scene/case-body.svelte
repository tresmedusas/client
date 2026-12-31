<script lang="ts">
  import { T } from '@threlte/core'
  import { CASES } from '$lib/cases.js'
  import type { Project } from '$lib/content.js'
  import { caseTone } from '$lib/tokens.js'
  import { CASE_BODY_LOOK, inView, type BlockView } from './case-body.js'
  import CaseClosing from './case-closing.svelte'
  import CaseFaq from './case-faq.svelte'
  import CaseNext from './case-next.svelte'
  import CaseProcess from './case-process.svelte'
  import CaseStory from './case-story.svelte'
  import CaseSummary from './case-summary.svelte'
  import type { ScreenRect } from './case-transition.js'
  import { stack } from './layout.js'

  /**
   * El cuerpo de la página de un caso, sobre papel (pedido del usuario,
   * 2026-12-30): apila los bloques (resumen, historia, proceso, preguntas,
   * otros casos y cierre) y le dice a cada uno qué parte muestra la ventana.
   * Los que quedan lejos no se dibujan, y cada uno entra cuando le toca.
   */
  interface Props {
    project: Project
    width: number
    viewportWidth: number
    viewportHeight: number
    compact: boolean
    motion: boolean
    /** El cuerpo se puede ver: mientras la transición trae la card, ningún bloque entra. */
    active: boolean
    focusedHref: string | null
    /** La y en la ventana (origen en el centro, hacia arriba) del tope del cuerpo. */
    originY: number
    onmeasure: (height: number) => void
    onnavigate: (href: string) => void
    onopencase: (project: Project, index: number, href: string, from: ScreenRect) => void
    /** Algo recibió el foco del teclado: dónde está, desde el tope del cuerpo, para traerlo a la vista. */
    onreveal: (top: number, height: number) => void
  }

  let { project, width, viewportWidth, viewportHeight, compact, motion, active, focusedHref, originY, onmeasure, onnavigate, onopencase, onreveal }: Props = $props()

  /** Entre un bloque y el siguiente. */
  const GAP = $derived(compact ? 112 : 176)

  const body = $derived(CASES[project.id])
  const tone = $derived(caseTone(project.id))

  /** Alto de cada bloque, en orden: resumen, historia, proceso, preguntas, otros casos y cierre. */
  let heights = $state([0, 0, 0, 0, 0, 0])
  const layout = $derived(stack(heights, GAP))
  const measured = $derived(heights.every((h) => h > 0))

  $effect(() => {
    if (measured) onmeasure(layout.total)
  })

  const topOf = (i: number) => layout.tops[i] ?? 0

  /** Lo que muestra la ventana del bloque `i`. */
  function viewOf(i: number): BlockView {
    const top = originY - viewportHeight / 2 - topOf(i)
    return { top, bottom: top + viewportHeight }
  }

  /** Lo que recibe cada bloque. */
  function block(i: number) {
    const view = viewOf(i)
    return {
      width,
      compact,
      motion,
      view,
      visible: active && measured && inView(view, 0, heights[i] ?? 0, CASE_BODY_LOOK.margin),
      onmeasure: (h: number) => {
        if (heights[i] !== h) heights[i] = h
      },
    }
  }
  const reveal = (i: number) => (top: number, height: number) => onreveal(topOf(i) + top, height)
</script>

{#if body}
  <T.Group position.y={-topOf(0)}>
    <CaseSummary {project} {body} {...block(0)} />
  </T.Group>
  <T.Group position.y={-topOf(1)}>
    <CaseStory {body} color={tone.color} {...block(1)} />
  </T.Group>
  <T.Group position.y={-topOf(2)}>
    <CaseProcess {body} {tone} {viewportWidth} {...block(2)} />
  </T.Group>
  <T.Group position.y={-topOf(3)}>
    <CaseFaq id={project.id} {body} {...block(3)} onreveal={reveal(3)} />
  </T.Group>
  <T.Group position.y={-topOf(4)}>
    <CaseNext
      {project}
      {...block(4)}
      originY={originY - topOf(4)}
      {focusedHref}
      {onopencase}
      onreveal={reveal(4)}
    />
  </T.Group>
  <T.Group position.y={-topOf(5)}>
    <CaseClosing {...block(5)} {viewportWidth} {viewportHeight} {focusedHref} {onnavigate} onreveal={reveal(5)} />
  </T.Group>
{/if}
