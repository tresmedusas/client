<script lang="ts">
  import { untrack } from 'svelte'
  import { T } from '@threlte/core'
  import { Rect } from 'essentia-primitives'
  import { summarySection } from '$lib/case-sections.js'
  import type { CaseBody } from '$lib/cases.js'
  import type { Project } from '$lib/content.js'
  import { TAIL_MIN, bindTail } from '$lib/line-breaks.js'
  import { FONT, PALETTE } from '$lib/tokens.js'
  import { blockEntrance } from './block-entrance.svelte.js'
  import { CASE_BODY_LOOK, countAt, factGrid, reached, type BlockView } from './case-body.js'
  import { ENTRANCE_LOOK as ENTER, blockAt } from './entrance.js'
  import { rows } from './layout.js'
  import MeasuredText from './measured-text.svelte'
  import SectionHead from './section-head.svelte'

  /**
   * El resumen de un caso: el nombre, el contexto, tres números que cuentan
   * una sola vez y la ficha en una grilla de líneas finas. Todo centrado
   * (DESIGN.md §6), sin tarjetas: separan las líneas y el aire.
   */
  interface Props {
    project: Project
    body: CaseBody
    width: number
    compact: boolean
    motion: boolean
    /** El bloque está cerca de la ventana: si no, no se dibuja y su reloj no corre. */
    visible: boolean
    /** Qué parte del bloque muestra la ventana. */
    view: BlockView
    onmeasure: (height: number) => void
  }

  let { project, body, width, compact, motion, visible, view, onmeasure }: Props = $props()

  const LOOK = CASE_BODY_LOOK.summary
  /** Caracteres que entran en una línea bajo un número, en un tercio de un teléfono. */
  const COMPACT_LABEL_MAX = 14
  const section = $derived(summarySection(project, body))

  const headGap = $derived(compact ? LOOK.compactHeadGap : LOOK.headGap)
  const numberSize = $derived(compact ? LOOK.compactNumberSize : LOOK.numberSize)
  const labelSize = $derived(compact ? 13 : 15)
  const factsGap = $derived(compact ? LOOK.compactFactsGap : LOOK.factsGap)
  const factPad = $derived(compact ? LOOK.compactFactPad : LOOK.factPad)
  /** Aire a los costados de un texto dentro de su celda. */
  const cellPad = $derived(compact ? 10 : 20)

  let headHeight = $state(0)
  // El caso no cambia con la página montada: las listas se fijan al montar.
  let labelHeights = $state(untrack(() => body.numbers.map(() => 0)))
  let nameHeights = $state(untrack(() => body.facts.map(() => 0)))
  let valueHeights = $state(untrack(() => body.facts.map(() => 0)))
  const measured = $derived(headHeight > 0 && [labelHeights, nameHeights, valueHeights].every((list) => list.every((h) => h > 0)))

  // ── Números ────────────────────────────────────────────────────
  const numbersTop = $derived(headHeight + headGap)
  const numberWidth = $derived(width / Math.max(1, body.numbers.length))
  const numbersHeight = $derived(numberSize + LOOK.numberGap + Math.max(0, ...labelHeights))

  // ── Ficha ──────────────────────────────────────────────────────
  const FACT_GAP = 6
  const factsTop = $derived(numbersTop + numbersHeight + factsGap)
  const cells = $derived(factGrid(body.facts.length, compact ? 2 : 4, width))
  /** Cada fila, con su aire, hasta la línea de la siguiente. */
  const table = $derived.by(() => {
    const byRow: number[] = []
    cells.forEach((cell, i) => {
      byRow[cell.row] = Math.max(byRow[cell.row] ?? 0, nameHeights[i]! + FACT_GAP + valueHeights[i]! + factPad * 2)
    })
    return rows(byRow, 1, 0)
  })
  const height = $derived(factsTop + table.total)

  $effect(() => {
    if (measured) onmeasure(height)
  })

  // ── Entrada (DESIGN.md §5) ─────────────────────────────────────
  const entrance = blockEntrance(() => ({ ready: measured && visible && reached(view, 0), visible, motion }))
  const numberIn = (i: number) => entrance.at(blockAt(CASE_BODY_LOOK.contentAt, i), ENTER.duration)
  /** La cuenta: el reloj ya trae la curva, así que se lee derecha. */
  const counted = (i: number, value: number) => {
    const at = blockAt(CASE_BODY_LOOK.contentAt, i)
    // Anota hasta dónde tiene que correr el reloj.
    entrance.at(at, LOOK.count)
    return countAt(value, entrance.done ? 1 : (entrance.time - at) / LOOK.count)
  }
  /** La ficha, de a una fila. */
  const factsAt = blockAt(CASE_BODY_LOOK.contentAt, 1)
  const factIn = (i: number) => entrance.at(blockAt(factsAt, cells[i]?.row ?? 0), ENTER.duration)
  /** Las líneas se abren desde el centro. */
  const lineIn = (row: number) => entrance.at(blockAt(factsAt, row), ENTER.duration * 1.4)
</script>

<T.Group {visible}>
  <SectionHead {section} {width} {compact} align="center" balance onmeasure={(h) => (headHeight = h)} />

  {#if headHeight > 0}
    {#each body.numbers as number, i (number.label)}
      {@const k = numberIn(i)}
      {@const cx = numberWidth * (i + 0.5)}
      {@const y = -numbersTop - (1 - k) * ENTER.rise}
      <MeasuredText
        text={String(counted(i, number.value))}
        fontSize={numberSize}
        color={PALETTE.ink}
        font={FONT.black}
        lineHeight={1}
        letterSpacing={-numberSize * 0.03}
        alignment="center"
        anchorX={0.5}
        x={cx}
        {y}
        opacity={k}
      />
      <MeasuredText
        text={bindTail(number.label, TAIL_MIN, compact ? COMPACT_LABEL_MAX : Infinity)}
        fontSize={labelSize}
        color={PALETTE.muted}
        lineHeight={1.4}
        maxWidth={Math.min(240, numberWidth - cellPad * 2)}
        alignment="center"
        anchorX={0.5}
        x={cx}
        y={y - numberSize - LOOK.numberGap}
        opacity={k}
        onmeasure={(_, h) => (labelHeights[i] = h)}
      />
      {#if i > 0 && measured}
        <Rect width={1} height={Math.max(1, numbersHeight * k)} radius={0} color={PALETTE.ink} opacity={CASE_BODY_LOOK.lineOpacity * k} x={numberWidth * i} y={-numbersTop - numbersHeight / 2} />
      {/if}
    {/each}

    {#each body.facts as fact, i (fact.label)}
      {@const cell = cells[i]}
      {#if cell}
        {@const k = factIn(i)}
        {@const top = factsTop + (table.tops[cell.row] ?? 0)}
        {@const cx = cell.x + cell.width / 2}
        {@const y = -(top + factPad) - (1 - k) * ENTER.rise}
        <MeasuredText
          text={fact.label}
          fontSize={compact ? 13 : 14}
          color={PALETTE.muted}
          lineHeight={1.4}
          maxWidth={cell.width - cellPad * 2}
          alignment="center"
          anchorX={0.5}
          x={cx}
          {y}
          opacity={k}
          onmeasure={(_, h) => (nameHeights[i] = h)}
        />
        <MeasuredText
          text={bindTail(fact.value)}
          fontSize={compact ? 15 : 17}
          color={PALETTE.ink}
          lineHeight={1.4}
          maxWidth={Math.min(280, cell.width - cellPad * 2)}
          alignment="center"
          anchorX={0.5}
          x={cx}
          y={y - (nameHeights[i] ?? 0) - FACT_GAP}
          opacity={k}
          onmeasure={(_, h) => (valueHeights[i] = h)}
        />
        {#if !cell.first && measured}
          {@const line = Math.max(1, (table.heights[cell.row] ?? 0) - factPad * 2)}
          <Rect width={1} height={line} radius={0} color={PALETTE.ink} opacity={CASE_BODY_LOOK.lineOpacity * k} x={cell.x} y={-(top + factPad + line / 2)} />
        {/if}
      {/if}
    {/each}

    {#if measured}
      {#each table.tops as top, row (row)}
        {@const k = lineIn(row)}
        <Rect width={Math.max(1, width * k)} height={1} radius={0} color={PALETTE.ink} opacity={CASE_BODY_LOOK.lineOpacity * k} x={width / 2} y={-(factsTop + top)} />
      {/each}
    {/if}
  {/if}
</T.Group>
