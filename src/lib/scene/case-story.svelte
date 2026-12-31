<script lang="ts">
  import { untrack } from 'svelte'
  import { T } from '@threlte/core'
  import type { CaseBody } from '$lib/cases.js'
  import { CASE_BODY_LOOK, type BlockView } from './case-body.js'
  import CaseStep from './case-step.svelte'
  import { stack } from './layout.js'

  /**
   * La historia de un caso: sus pasos (de uno a cuatro), uno debajo del otro
   * y con mucho aire. Cada paso se dibuja y entra por su cuenta
   * (`case-step.svelte`).
   */
  interface Props {
    body: CaseBody
    /** El color del cliente (`CASE_COLOR`), detrás de cada imagen. */
    color: string
    width: number
    compact: boolean
    motion: boolean
    /** El bloque está cerca de la ventana: si no, no se dibuja ni corre ningún reloj. */
    visible: boolean
    /** Qué parte del bloque muestra la ventana. */
    view: BlockView
    onmeasure: (height: number) => void
  }

  let { body, color, width, compact, motion, visible, view, onmeasure }: Props = $props()

  const LOOK = CASE_BODY_LOOK.story

  // El caso no cambia con la página montada: la lista se fija al montar.
  let heights = $state(untrack(() => body.story.map(() => 0)))
  const layout = $derived(stack(heights, compact ? LOOK.compactStepGap : LOOK.stepGap))

  $effect(() => {
    if (heights.every((h) => h > 0)) onmeasure(layout.total)
  })
</script>

{#each body.story as step, i (step.title)}
  {@const top = layout.tops[i] ?? 0}
  <T.Group position.y={-top}>
    <CaseStep
      {step}
      {color}
      {width}
      {compact}
      {motion}
      visible={visible && (i === 0 || heights.slice(0, i).every((h) => h > 0))}
      view={{ top: view.top - top, bottom: view.bottom - top }}
      onmeasure={(h) => (heights[i] = h)}
    />
  </T.Group>
{/each}
