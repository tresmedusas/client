<script lang="ts">
  import { untrack } from 'svelte'
  import { Rect } from 'essentia-primitives'
  import type { Item } from '$lib/content.js'
  import { PALETTE } from '$lib/tokens.js'
  import { stepOpacity, stepProgress, type HowState } from './how-work-look.js'
  import InlineHeadline from './inline-headline.svelte'
  import LeadInText from './lead-in-text.svelte'

  /**
   * El título y el texto de cada paso de una escena quieta que se recorre con
   * el scroll («Cómo trabajamos», y la historia y el proceso de un caso): se ve
   * uno a la vez, y un trazo por paso muestra el avance, sin números. El texto
   * que viene sube y el que se va sigue hacia arriba, con el scroll.
   */
  interface Props {
    steps: readonly Item[]
    /** Dónde va el recorrido (`howState`). */
    progress: HowState
    motion: boolean
    /** Todo lo que la escena necesita está medido: antes no se ve. */
    ready: boolean
    /** `center`: centrado en `x`; `left`: alineado a `x`. @default 'center' */
    align?: 'center' | 'left'
    x: number
    /** Borde de arriba de los títulos: todos los pasos arrancan a la misma altura. */
    y: number
    /** Centro de los trazos del avance. */
    threadY: number
    threadWidth: number
    titleSize: number
    titleWidth: number
    bodySize: number
    bodyWidth: number
    /** Los tonos sobre el color de un cliente (`caseTone`): el texto va entero en `ink`. @default los de `PALETTE` */
    tone?: { ink: string; muted: string }
    /** Alto del paso más alto, con su título. */
    onmeasure: (height: number) => void
  }

  let { steps, progress, motion, ready, align = 'center', x, y, threadY, threadWidth, titleSize, titleWidth, bodySize, bodyWidth, tone, onmeasure }: Props = $props()

  const TITLE_GAP = 12
  const THREAD = 2
  const THREAD_GAP = 6

  const N = $derived(steps.length)
  const centered = $derived(align === 'center')

  // Los pasos no cambian con la escena montada: las listas se fijan al montar.
  let titleHeights = $state<number[]>(untrack(() => steps.map(() => 0)))
  let bodyHeights = $state<number[]>(untrack(() => steps.map(() => 0)))

  $effect(() => {
    if ([titleHeights, bodyHeights].every((list) => list.every((h) => h > 0)))
      onmeasure(Math.max(...steps.map((_, k) => titleHeights[k]! + TITLE_GAP + bodyHeights[k]!)))
  })

  /** Borde izquierdo de los trazos. */
  const threadLeft = $derived(centered ? x - (N * threadWidth + (N - 1) * THREAD_GAP) / 2 : x)
  const ink = $derived(tone?.ink ?? PALETTE.ink)
</script>

{#each steps as item, k (item.title)}
  {@const opacity = ready ? stepOpacity(k, progress) : 0}
  <!-- Sin movimiento, solo el fundido. -->
  {@const top = y + (motion ? (progress.stage - k) * 24 : 0)}
  <InlineHeadline
    text={item.title}
    fontSize={titleSize}
    lineHeight={1.2}
    letterSpacing={-titleSize * 0.015}
    maxWidth={titleWidth}
    alignment={align}
    balance={!centered}
    {tone}
    {x}
    y={top}
    z={0.03}
    {opacity}
    onmeasure={(_, h) => (titleHeights[k] = h)}
  />
  <LeadInText
    text={item.body}
    fontSize={bodySize}
    lineHeight={1.55}
    maxWidth={bodyWidth}
    alignment={align}
    anchorX={centered ? 0.5 : 0}
    tone={tone ? { ink: tone.ink, muted: tone.ink } : undefined}
    {x}
    y={top - titleHeights[k]! - TITLE_GAP}
    z={0.03}
    {opacity}
    onmeasure={(_, h) => (bodyHeights[k] = h)}
  />

  <!-- El avance: un trazo por paso, que se llena en su pausa. Con un solo paso no hay nada que contar. -->
  {@const shown = ready && N > 1 ? 1 - progress.head : 0}
  {@const filled = stepProgress(k, progress) * threadWidth}
  {@const left = threadLeft + k * (threadWidth + THREAD_GAP)}
  {#if shown > 0}
    <Rect width={threadWidth} height={THREAD} radius={1} color={ink} opacity={(tone ? 0.28 : 0.12) * shown} x={left + threadWidth / 2} y={threadY} z={0.03} />
    {#if filled > 0.5}
      <Rect width={filled} height={THREAD} radius={1} color={ink} opacity={shown} x={left + filled / 2} y={threadY} z={0.04} />
    {/if}
  {/if}
{/each}
