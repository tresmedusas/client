<script lang="ts">
  import { bindTail } from '$lib/line-breaks.js'
  import { PALETTE } from '$lib/tokens.js'
  import { blockEntrance } from './block-entrance.svelte.js'
  import { CASE_BODY_LOOK } from './case-body.js'
  import CaseTick from './case-tick.svelte'
  import { stack } from './layout.js'
  import MeasuredText from './measured-text.svelte'

  /**
   * Los datos de una etapa del proceso, uno debajo del otro, que se tildan de
   * a uno. Tienen su propio reloj: en un teléfono las hojas ocupan varias
   * ventanas, y los tildes de cada una esperan a que se llegue a ella.
   */
  interface Props {
    facts: readonly string[]
    width: number
    compact: boolean
    motion: boolean
    /** El bloque está cerca de la ventana: si no, el reloj no corre. */
    visible: boolean
    /** El trazo ya llegó a la hoja y sus datos están en la ventana: arrancan los tildes. */
    ready: boolean
    opacity: number
    y: number
    onmeasure: (height: number) => void
  }

  let { facts, width, compact, motion, visible, ready, opacity, y, onmeasure }: Props = $props()

  const LOOK = CASE_BODY_LOOK.process

  let heights = $state<number[]>([])
  const measured = $derived(facts.every((_, j) => (heights[j] ?? 0) > 0))
  const layout = $derived(stack(facts.map((_, j) => LOOK.ruleHeight + LOOK.ruleGap + (heights[j] ?? 0)), LOOK.factGap))

  $effect(() => {
    if (measured) onmeasure(layout.total)
  })

  const entrance = blockEntrance(() => ({ ready, visible, motion }))
</script>

{#each facts as fact, j (fact)}
  {@const tick = entrance.at(j * LOOK.tickStep, LOOK.tick)}
  {@const top = y - (layout.tops[j] ?? 0)}
  <CaseTick {width} {tick} {opacity} x={0} y={top - LOOK.ruleHeight / 2} z={0} />
  <MeasuredText
    text={bindTail(fact)}
    fontSize={compact ? 15 : 14}
    color={PALETTE.ink}
    lineHeight={1.4}
    maxWidth={width}
    alignment="center"
    anchorX={0.5}
    y={top - LOOK.ruleHeight - LOOK.ruleGap}
    opacity={opacity * (LOOK.pending + (1 - LOOK.pending) * tick)}
    onmeasure={(_, h) => (heights[j] = h)}
  />
{/each}
