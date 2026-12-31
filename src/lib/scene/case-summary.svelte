<script lang="ts">
  import { untrack } from 'svelte'
  import { Rect } from 'essentia-primitives'
  import { summarySection } from '$lib/case-sections.js'
  import type { CaseBody } from '$lib/cases.js'
  import type { Project } from '$lib/content.js'
  import { PARAGRAPH_TAIL_MIN, bindTail } from '$lib/line-breaks.js'
  import { FONT, PALETTE } from '$lib/tokens.js'
  import { ENTRANCE_LOOK as ENTER, blockAt, headTimeline } from './entrance.js'
  import { useEntrance } from './entrance.svelte.js'
  import { stack } from './layout.js'
  import LeadInText from './lead-in-text.svelte'
  import MeasuredText from './measured-text.svelte'
  import SectionHead from './section-head.svelte'

  /**
   * El resumen de un caso, en una ventana y alineado a la izquierda (pedido del
   * usuario, 2026-12-30; DESIGN.md §6): en escritorio, el nombre, el contexto
   * y los números de un lado, y la ficha del otro, en filas separadas por
   * líneas finas. En un teléfono, una sola columna.
   */
  interface Props {
    project: Project
    body: CaseBody
    width: number
    compact: boolean
    onmeasure: (height: number) => void
  }

  let { project, body, width, compact, onmeasure }: Props = $props()

  const section = $derived({ ...summarySection(project, body), intro: undefined })

  // ── Columnas ───────────────────────────────────────────────────
  const GUTTER = 96
  const LINE_OPACITY = 0.12
  const factsWidth = $derived(compact ? width : Math.round((width - GUTTER) * 0.48))
  const leftWidth = $derived(compact ? width : width - GUTTER - factsWidth)
  const factsX = $derived(width - factsWidth)

  let headHeight = $state(0)
  let summaryHeight = $state(0)
  // El caso no cambia con la escena montada: las listas se fijan al montar.
  let labelHeights = $state(untrack(() => body.numbers.map(() => 0)))
  let valueHeights = $state(untrack(() => body.facts.map(() => 0)))
  const measured = $derived(headHeight > 0 && summaryHeight > 0 && [labelHeights, valueHeights].every((list) => list.every((h) => h > 0)))

  // ── Texto ──────────────────────────────────────────────────────
  const summaryTop = $derived(headHeight + (compact ? 12 : 28))
  const summaryBottom = $derived(summaryTop + summaryHeight)

  // ── Números ────────────────────────────────────────────────────
  const numberSize = $derived(compact ? 28 : 40)
  const NUMBER_GAP = 6
  const numberColumn = $derived(compact ? 16 : 24)
  const numberWidth = $derived((leftWidth - numberColumn * (body.numbers.length - 1)) / body.numbers.length)
  const numbersHeight = $derived(numberSize + NUMBER_GAP + Math.max(...labelHeights))

  // ── Ficha ──────────────────────────────────────────────────────
  const factPad = $derived(compact ? 7 : 17)
  const factSize = $derived(compact ? 15 : 17)
  const nameWidth = $derived(compact ? 116 : 152)
  const table = $derived(stack(valueHeights.map((h) => h + factPad * 2), 0))

  /** Aire entre bloques en un teléfono: el resumen entra en la ventana con las barras del navegador a la vista. */
  const COMPACT_GAP = 20
  /** En escritorio los números apoyan en la última línea de la ficha; en un teléfono van entre el texto y ella. */
  const height = $derived(
    compact ? summaryBottom + COMPACT_GAP + numbersHeight + COMPACT_GAP + table.total : Math.max(table.total, summaryBottom + 56 + numbersHeight),
  )
  const numbersTop = $derived(compact ? summaryBottom + COMPACT_GAP : height - numbersHeight)
  const factsTop = $derived(compact ? height - table.total : 0)

  $effect(() => {
    if (measured) onmeasure(height)
  })

  // ── Entrada (DESIGN.md §5) ─────────────────────────────────────
  const entrance = useEntrance()
  const next = $derived(headTimeline(section).next)
  const blockIn = (i: number) => (measured ? entrance.at(blockAt(next, i), ENTER.duration) : 0)
</script>

<SectionHead {section} width={leftWidth} {compact} balance onmeasure={(h) => (headHeight = h)} />

<LeadInText
  text={bindTail(body.summary, PARAGRAPH_TAIL_MIN)}
  fontSize={compact ? 17 : 22}
  lineHeight={1.5}
  maxWidth={leftWidth}
  y={-summaryTop - (1 - blockIn(0)) * ENTER.rise}
  opacity={blockIn(0)}
  onmeasure={(_, h) => (summaryHeight = h)}
/>

{#each body.numbers as number, i (number.label)}
  {@const k = blockIn(1 + i)}
  {@const x = i * (numberWidth + numberColumn)}
  {@const y = -numbersTop - (1 - k) * ENTER.rise}
  <MeasuredText text={String(number.value)} fontSize={numberSize} color={PALETTE.ink} font={FONT.black} lineHeight={1} letterSpacing={-numberSize * 0.02} {x} {y} opacity={k} />
  <MeasuredText
    text={number.label}
    fontSize={compact ? 13 : 15}
    color={PALETTE.muted}
    lineHeight={1.4}
    maxWidth={numberWidth}
    {x}
    y={y - numberSize - NUMBER_GAP}
    opacity={k}
    onmeasure={(_, h) => (labelHeights[i] = h)}
  />
{/each}

{#each body.facts as fact, i (fact.label)}
  {@const k = blockIn(i)}
  {@const top = factsTop + (table.tops[i] ?? 0)}
  {@const y = -top - factPad - (1 - k) * ENTER.rise}
  <!-- La línea se abre desde la izquierda. -->
  <Rect width={Math.max(1, factsWidth * k)} height={1} radius={0} color={PALETTE.ink} opacity={LINE_OPACITY * k} x={factsX + (factsWidth * k) / 2} y={-top} />
  <MeasuredText text={fact.label} fontSize={factSize} color={PALETTE.muted} lineHeight={1.4} x={factsX} {y} opacity={k} />
  <MeasuredText
    text={fact.value}
    fontSize={factSize}
    color={PALETTE.ink}
    lineHeight={1.4}
    maxWidth={factsWidth - nameWidth}
    x={factsX + nameWidth}
    {y}
    opacity={k}
    onmeasure={(_, h) => (valueHeights[i] = h)}
  />
{/each}
{#if measured}
  {@const k = blockIn(body.facts.length)}
  <Rect width={Math.max(1, factsWidth * k)} height={1} radius={0} color={PALETTE.ink} opacity={LINE_OPACITY * k} x={factsX + (factsWidth * k) / 2} y={-factsTop - table.total} />
{/if}
