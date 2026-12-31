<script lang="ts">
  import { untrack } from 'svelte'
  import { T } from '@threlte/core'
  import { Rect } from 'essentia-primitives'
  import { PROCESS_SECTION } from '$lib/case-sections.js'
  import type { CaseBody } from '$lib/cases.js'
  import { headlineParts } from '$lib/inline-headline.js'
  import { bindTail } from '$lib/line-breaks.js'
  import { FONT, PALETTE, type CaseTone } from '$lib/tokens.js'
  import { blockEntrance } from './block-entrance.svelte.js'
  import { CASE_BODY_LOOK, lineAt, processTimeline, reached, readTo, sheetPose, type BlockView } from './case-body.js'
  import CaseFacts from './case-facts.svelte'
  import CaseSheet from './case-sheet.svelte'
  import { ENTRANCE_LOOK as ENTER } from './entrance.js'
  import { grid, stack } from './layout.js'
  import LeadInText from './lead-in-text.svelte'
  import MeasuredText from './measured-text.svelte'
  import SectionHead from './section-head.svelte'

  /**
   * Cómo se hizo un caso, la animación propia de su página (pedido del usuario,
   * 2026-12-30): una franja del color del cliente, de lado a lado de la
   * ventana como la portada, y sobre ella las etapas, que son hojas de papel:
   * llegan apiladas, van cada una a su lugar y se tildan de a un dato mientras
   * un trazo las recorre. Pasa una sola vez, con el reloj del bloque, y termina
   * quieta. En un teléfono las hojas van una debajo de la otra y el trazo las
   * cose por atrás, y cada una se tilda recién cuando se llega a ella. Con movimiento reducido, ya está todo en su lugar.
   */
  interface Props {
    body: CaseBody
    /** Los tonos del cliente (`caseTone`): la franja, el título y el trazo. */
    tone: CaseTone
    width: number
    viewportWidth: number
    compact: boolean
    motion: boolean
    /** El bloque está cerca de la ventana: si no, no se dibuja y su reloj no corre. */
    visible: boolean
    /** Qué parte del bloque muestra la ventana. */
    view: BlockView
    onmeasure: (height: number) => void
  }

  let { body, tone, width, viewportWidth, compact, motion, visible, view, onmeasure }: Props = $props()

  const LOOK = CASE_BODY_LOOK.process
  // El caso no cambia con la página montada: las etapas se fijan al montar.
  const STAGES = untrack(() => body.process)
  const N = STAGES.length

  let headHeight = $state(0)
  /**
   * El título de cada etapa, en dos renglones: lo apagado arriba y lo destacado
   * abajo. En una hoja angosta, el corte de línea partiría lo destacado.
   */
  const titles = STAGES.map((stage) => headlineParts(stage.title))
  let partHeights = $state(titles.map((parts) => parts.map(() => 0)))
  let bodyHeights = $state(STAGES.map(() => 0))
  let factsHeights = $state(STAGES.map(() => 0))
  const measured = $derived(
    headHeight > 0 && [...partHeights, bodyHeights, factsHeights].every((list) => list.every((h) => h > 0)),
  )

  // ── Medidas ────────────────────────────────────────────────────
  const columns = $derived(compact ? 1 : N)
  const gap = $derived(compact ? LOOK.compactGap : LOOK.gap)
  const cells = $derived(grid(width, columns, gap))
  const textWidth = $derived(Math.min(cells.cellWidth - LOOK.padX * 2, 320))
  const titleSize = $derived(compact ? 24 : LOOK.titleSize)

  const titleHeights = $derived(partHeights.map((heights) => stack(heights, 0).total))
  /** En fila, los textos arrancan a la misma altura en todas las hojas; apiladas, cada una con la suya. */
  const level = (heights: readonly number[], k: number) => (compact ? (heights[k] ?? 0) : Math.max(0, ...heights))
  const bodyTop = (k: number) => LOOK.padTop + level(titleHeights, k) + LOOK.titleGap
  const factsTop = (k: number) => bodyTop(k) + level(bodyHeights, k) + LOOK.factsGap

  const naturals = $derived(STAGES.map((_, k) => factsTop(k) + (factsHeights[k] ?? 0) + LOOK.padBottom))
  const sheetHeights = $derived(naturals.map((h) => (compact ? h : Math.max(...naturals))))
  const padBlock = $derived(compact ? LOOK.compactPadBlock : LOOK.padBlock)
  const lineTop = $derived(padBlock + headHeight + (compact ? LOOK.compactHeadGap : LOOK.headGap))
  const sheetsTop = $derived(compact ? lineTop : lineTop + LOOK.lineWidth + LOOK.lineGap)
  const column = $derived(stack(sheetHeights, gap))
  const sheetTop = (k: number) => sheetsTop + (compact ? (column.tops[k] ?? 0) : 0)
  const total = $derived(compact ? column.total : Math.max(0, ...sheetHeights))
  const height = $derived(sheetsTop + total + padBlock)

  $effect(() => {
    if (measured) onmeasure(height)
  })

  // ── Reloj ──────────────────────────────────────────────────────
  const entrance = blockEntrance(() => ({ ready: measured && visible && reached(view, padBlock), visible, motion }))
  const timeline = processTimeline(N, ENTER.start)
  const time = $derived.by(() => {
    // Anota hasta dónde tiene que correr el reloj.
    entrance.at(timeline.end, 0)
    return entrance.done ? timeline.end : entrance.time
  })
  /** El trazo llegó a la hoja `k` y la ventana, a sus datos. */
  const ticking = (k: number) => time >= (timeline.ticks[k] ?? 0) && reached(view, sheetTop(k) + factsTop(k))
  /**
   * En un teléfono las hojas no entran en la ventana: el trazo baja con el
   * scroll, hasta donde ya se leyó, y no vuelve atrás.
   */
  const readable = $derived(compact ? readTo(view, sheetsTop, total) : 1)
  let farthest = $state(0)
  $effect(() => {
    if (measured && readable > untrack(() => farthest)) farthest = readable
  })
  const progress = $derived(Math.min(lineAt(time, timeline), Math.max(farthest, readable)))
  /** El surco del trazo aparece con las hojas ya en camino. */
  const track = $derived(entrance.at((timeline.spread[0] ?? 0) + LOOK.spread * 0.4, 0.7))

  /** La pila: en el centro de la fila, o en el lugar de la primera hoja. */
  const pose = (k: number) => {
    const x = compact ? 0 : width / 2 - cells.x(k)
    const y = compact ? sheetTop(0) + sheetHeights[0]! / 2 - (sheetTop(k) + sheetHeights[k]! / 2) : 0
    return sheetPose(k, time, timeline, { x, y })
  }
</script>

<T.Group {visible}>
  {#if measured}
    <Rect width={viewportWidth + 2} height={height} radius={0} color={tone.color} x={width / 2} y={-height / 2} z={-0.03} />
  {/if}
  <T.Group position.y={-padBlock}>
    <SectionHead section={PROCESS_SECTION} {width} {compact} align="center" {tone} balance onmeasure={(h) => (headHeight = h)} />
  </T.Group>

  {#if measured}
    <!-- El trazo: a lo ancho, sobre las hojas; en un teléfono, por detrás de ellas, a la vista entre una y otra. -->
    {#if compact}
      {@const length = total * progress}
      <Rect width={1} height={total} radius={0} color={tone.ink} opacity={LOOK.trackOpacity * track} x={width / 2} y={-(sheetsTop + total / 2)} z={-0.02} />
      {#if length > 0.5}
        <Rect width={LOOK.lineWidth} height={length} radius={0} color={tone.ink} x={width / 2} y={-(sheetsTop + length / 2)} z={-0.01} />
      {/if}
    {:else}
      {@const length = width * progress}
      <Rect width={Math.max(1, width * track)} height={1} radius={0} color={tone.ink} opacity={LOOK.trackOpacity * track} x={width / 2} y={-(lineTop + LOOK.lineWidth / 2)} />
      {#if length > 0.5}
        <Rect width={length} height={LOOK.lineWidth} radius={1} color={tone.ink} x={length / 2} y={-(lineTop + LOOK.lineWidth / 2)} z={0.001} />
      {/if}
    {/if}
  {/if}

  {#each STAGES as stage, k (stage.title)}
    {@const h = sheetHeights[k] ?? 0}
    {@const p = pose(k)}
    {@const shown = measured ? p.opacity : 0}
    {@const text = shown * p.text}
    <!-- La de arriba de la pila es la primera: cada hoja, con lo suyo, en su propia franja de z. -->
    <T.Group position.x={cells.x(k) + p.dx} position.y={-(sheetTop(k) + h / 2 + p.dy)} position.z={(N - 1 - k) * 0.02} rotation.z={p.angle}>
      <CaseSheet width={cells.cellWidth} height={h} lift={p.lift} opacity={shown} />
      <T.Group position.y={h / 2} position.z={0.005}>
        {#each titles[k] ?? [] as part, p (p)}
          <MeasuredText
            text={part.text.trim()}
            fontSize={titleSize}
            color={part.accent ? PALETTE.ink : PALETTE.muted}
            font={part.accent ? FONT.black : FONT.regular}
            lineHeight={1.2}
            letterSpacing={-titleSize * 0.015}
            maxWidth={textWidth}
            alignment="center"
            anchorX={0.5}
            y={-LOOK.padTop - (p > 0 ? (partHeights[k]?.[0] ?? 0) : 0)}
            opacity={text}
            onmeasure={(_, th) => (partHeights[k]![p] = th)}
          />
        {/each}
        <LeadInText
          text={bindTail(stage.body)}
          fontSize={compact ? 16 : 15}
          lineHeight={1.5}
          maxWidth={textWidth}
          alignment="center"
          anchorX={0.5}
          y={-bodyTop(k)}
          opacity={text}
          onmeasure={(_, bh) => (bodyHeights[k] = bh)}
        />
        <CaseFacts
          facts={stage.facts}
          width={textWidth}
          {compact}
          {motion}
          {visible}
          ready={measured && ticking(k)}
          opacity={text}
          y={-factsTop(k)}
          onmeasure={(fh) => (factsHeights[k] = fh)}
        />
      </T.Group>
    </T.Group>
  {/each}
</T.Group>
