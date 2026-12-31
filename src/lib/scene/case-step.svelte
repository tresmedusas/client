<script lang="ts">
  import { T } from '@threlte/core'
  import { Rect } from 'essentia-primitives'
  import type { CaseStep } from '$lib/cases.js'
  import { headlineTokens } from '$lib/inline-headline.js'
  import { PARAGRAPH_TAIL_MIN, bindTail } from '$lib/line-breaks.js'
  import { PALETTE } from '$lib/tokens.js'
  import { blockEntrance } from './block-entrance.svelte.js'
  import { CASE_BODY_LOOK, inView, reached, storyMedia, type BlockView } from './case-body.js'
  import { ENTRANCE_LOOK as ENTER, wordsTimeline } from './entrance.js'
  import InlineHeadline from './inline-headline.svelte'
  import LeadInText from './lead-in-text.svelte'
  import Preview from './preview.svelte'

  /**
   * Un paso de la historia de un caso: la imagen y, debajo, su título y su
   * texto, centrados (DESIGN.md §6). Tiene su propia entrada: los pasos son
   * más altos que la ventana y cada uno entra cuando se llega a él.
   */
  interface Props {
    step: CaseStep
    /** El color del cliente (`CASE_COLOR`): el campo sobre el que va la imagen. */
    color: string
    width: number
    compact: boolean
    motion: boolean
    visible: boolean
    /** Qué parte del paso muestra la ventana (desde su tope). */
    view: BlockView
    onmeasure: (height: number) => void
  }

  let { step, color, width, compact, motion, visible, view, onmeasure }: Props = $props()

  const LOOK = CASE_BODY_LOOK.story

  /** La imagen ya viene sobre el color del cliente: se funde con su campo. */
  const bleed = $derived(step.media.background === 'client')
  const media = $derived(storyMedia(width, compact, bleed))
  const titleSize = $derived(compact ? 26 : 36)
  const captionTop = $derived(media.field.height + (compact ? LOOK.compactCaptionGap : LOOK.captionGap))

  let titleHeight = $state(0)
  let bodyHeight = $state(0)
  const measured = $derived(titleHeight > 0 && bodyHeight > 0)
  const bodyTop = $derived(captionTop + titleHeight + LOOK.titleGap)
  const height = $derived(bodyTop + bodyHeight)

  $effect(() => {
    if (measured) onmeasure(height)
  })

  /** Se dibuja solo cerca de la ventana. */
  const near = $derived(visible && inView(view, 0, Math.max(height, media.field.height), CASE_BODY_LOOK.margin))
  /** La imagen se pide un poco antes, así ya está cuando el paso entra. */
  let wanted = $state(false)
  $effect(() => {
    if (measured && inView(view, 0, height, LOOK.preload)) wanted = true
  })

  const entrance = blockEntrance(() => ({ ready: measured && near && reached(view, 0), visible: near, motion }))
  const words = $derived(wordsTimeline(headlineTokens(step.title).length, ENTER.start))
  const mediaIn = $derived(entrance.at(ENTER.start, LOOK.duration))
  const bodyIn = $derived(entrance.at(CASE_BODY_LOOK.contentAt, ENTER.duration))
  const wordIn = (w: number) => entrance.at(words.words[w] ?? words.after, ENTER.wordDuration)
</script>

<T.Group visible={near}>
  {#if wanted}
    {@const y = -media.field.height / 2 - (1 - mediaIn) * ENTER.rise}
    {#if !bleed}
      <Rect width={media.field.width} height={media.field.height} radius={media.fieldRadius} {color} x={width / 2} {y} />
    {/if}
    <Preview
      src={step.media.src}
      width={media.image.width}
      height={media.image.height}
      background={bleed ? color : PALETTE.paper}
      radius={media.imageRadius}
      zoom={LOOK.zoom + (1 - LOOK.zoom) * mediaIn}
      x={width / 2}
      {y}
      z={0.001}
      release
    />
    {#if mediaIn < 1}
      <!-- Son dos capas: con opacidad se vería el campo a través de la imagen. Entran desde el papel que las cubre. -->
      <Rect width={media.field.width + 4} height={media.field.height + 4} radius={0} color={PALETTE.paper} opacity={1 - mediaIn} x={width / 2} {y} z={0.002} />
    {/if}
  {/if}
  <InlineHeadline
    text={step.title}
    fontSize={titleSize}
    lineHeight={1.15}
    letterSpacing={-titleSize * 0.018}
    maxWidth={Math.min(width, 720)}
    balance
    x={width / 2}
    y={-captionTop}
    enter={wordIn}
    onmeasure={(_, h) => (titleHeight = h)}
  />
  <LeadInText
    text={bindTail(step.body, PARAGRAPH_TAIL_MIN)}
    fontSize={compact ? 17 : 19}
    lineHeight={1.55}
    maxWidth={Math.min(width, 520)}
    alignment="center"
    anchorX={0.5}
    x={width / 2}
    y={-bodyTop - (1 - bodyIn) * ENTER.rise}
    opacity={bodyIn}
    onmeasure={(_, h) => (bodyHeight = h)}
  />
</T.Group>
