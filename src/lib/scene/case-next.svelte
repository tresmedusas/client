<script lang="ts">
  import { untrack } from 'svelte'
  import { T } from '@threlte/core'
  import { Rect } from 'essentia-primitives'
  import { NEXT_SECTION, nextCases } from '$lib/case-sections.js'
  import { SHOWCASE, type Project } from '$lib/content.js'
  import { PALETTE } from '$lib/tokens.js'
  import { blockEntrance } from './block-entrance.svelte.js'
  import { CASE_BODY_LOOK, nextCard, reached, type BlockView } from './case-body.js'
  import CaseCard from './case-card.svelte'
  import type { ScreenRect } from './case-transition.js'
  import { ENTRANCE_LOOK as ENTER, blockAt } from './entrance.js'
  import { grid } from './layout.js'
  import SectionHead from './section-head.svelte'

  /**
   * Otros casos, al final de la página de uno: los dos que siguen en el
   * showcase, con su misma card (en el color de cada cliente). Un click abre
   * el caso con la misma transición.
   */
  interface Props {
    project: Project
    width: number
    compact: boolean
    motion: boolean
    /** El bloque está cerca de la ventana: si no, no se dibuja y su reloj no corre. */
    visible: boolean
    /** Qué parte del bloque muestra la ventana. */
    view: BlockView
    /** La y en la ventana (origen en el centro, hacia arriba) del tope del bloque: de ahí sale la transición. */
    originY: number
    focusedHref: string | null
    onmeasure: (height: number) => void
    onopencase: (project: Project, index: number, href: string, from: ScreenRect) => void
    /** El foco del teclado llegó a una card: dónde está, desde el tope del bloque, para traerla a la vista. */
    onreveal: (top: number, height: number) => void
  }

  let { project, width, compact, motion, visible, view, originY, focusedHref, onmeasure, onopencase, onreveal }: Props = $props()

  const LOOK = CASE_BODY_LOOK.next
  const cases = $derived(nextCases(SHOWCASE.projects, project.id))
  const gap = $derived(compact ? LOOK.compactGap : LOOK.gap)
  const columns = $derived(compact ? 1 : Math.max(1, cases.length))
  const cells = $derived(grid(width, columns, gap))
  const card = $derived(nextCard(cells.cellWidth, compact))

  let headHeight = $state(0)
  const cardsTop = $derived(headHeight + (compact ? LOOK.compactHeadGap : LOOK.headGap))
  const cardTop = (i: number) => cardsTop + Math.floor(i / columns) * (card.height + gap)
  const rowCount = $derived(Math.ceil(cases.length / columns))

  $effect(() => {
    if (headHeight > 0) onmeasure(cardsTop + rowCount * card.height + Math.max(0, rowCount - 1) * gap)
  })

  const focused = $derived(cases.findIndex((item) => item.href === focusedHref))
  $effect(() => {
    if (focused >= 0 && headHeight > 0) untrack(() => onreveal(cardTop(focused), card.height))
  })

  /** Dónde está la card en la ventana: de ahí sale la transición. */
  const rectOf = (i: number): ScreenRect => ({
    x: cells.x(i) - width / 2,
    y: originY - cardTop(i) - card.height / 2,
    width: card.width,
    height: card.height,
    frame: 1,
  })

  // La entrada (DESIGN.md §5): las cards, de a una, después del título.
  const entrance = blockEntrance(() => ({ ready: headHeight > 0 && visible && reached(view, 0), visible, motion }))
  const cardIn = (i: number) => entrance.at(blockAt(CASE_BODY_LOOK.contentAt, i), ENTER.duration)

  // Las imágenes no se piden hasta que el bloque está cerca.
  let seen = $state(false)
  $effect(() => {
    if (visible) seen = true
  })
</script>

<T.Group {visible}>
  <SectionHead section={NEXT_SECTION} {width} {compact} align="center" balance onmeasure={(h) => (headHeight = h)} />

  {#if headHeight > 0 && seen}
    {#each cases as item, i (item.href)}
      {@const k = cardIn(i)}
      {@const y = -cardTop(i) - (1 - k) * ENTER.rise}
      <CaseCard
        project={item.project}
        index={item.index}
        cx={cells.x(i)}
        {y}
        cardWidth={card.width}
        cardHeight={card.height}
        frame={1}
        {compact}
        focused={i === focused}
        onopen={() => onopencase(item.project, item.index, item.href, rectOf(i))}
      />
      {#if k < 1}
        <!-- La card no tiene opacidad propia (son varias capas): entra desde el papel que la cubre. -->
        <Rect width={card.width + 4} height={card.height + 4} radius={0} color={PALETTE.paper} opacity={1 - k} x={cells.x(i)} y={y - card.height / 2} z={0.03} />
      {/if}
    {/each}
  {/if}
</T.Group>
