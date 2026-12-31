<script lang="ts">
  import type { Component } from 'svelte'
  import { T } from '@threlte/core'
  import { Rect } from 'essentia-primitives'
  import type { Item, Section } from '$lib/content.js'
  import { howLab } from '$lib/lab/how-lab.svelte.js'
  import { buildPieces, type BuildFigure } from './figures/pieces.js'
  import HowFigure from './how-figure.svelte'
  import { HOW_LOOK, howState, howTrack, stillState } from './how-work-look.js'
  import { NAV_SPACE, SCENE_BOTTOM } from './layout.js'
  import SectionHead from './section-head.svelte'
  import StepCaptions from './step-captions.svelte'

  /**
   * Cómo trabajamos: un solo objeto que recorre las cuatro etapas (pedido del
   * usuario, 2026-11-30; DESIGN.md §5, `figures/pieces.ts`). La escena llena la
   * ventana y queda quieta: el scroll es un recorrido (`track` del deck) que
   * se lleva el encabezado y después mueve las piezas, 1:1 y en los dos
   * sentidos. Debajo, el título y el texto del paso, sin número, y un trazo
   * por paso que muestra el avance (`step-captions.svelte`). Todo centrado
   * (DESIGN.md §6). La página de un caso usa la misma escena para contar cómo
   * se hizo, con sus etapas y una figura propia (`figure`; pedido del
   * usuario, 2026-12-31).
   *
   * El contenido va en px de la ventana: su tope es el de la escena, bajo la
   * navbar.
   */
  interface Props {
    section: Section
    steps: readonly Item[]
    /** El color de la pieza que es el problema. @default `brandDeep` */
    accent?: string
    /** La figura de un caso (`figures/cases`). @default las piezas de la home */
    figure?: BuildFigure
    width: number
    viewportWidth: number
    viewportHeight: number
    compact: boolean
    d: number
    /** Distancia del borde de arriba de la ventana al tope del contenido, en px (crece hacia abajo). */
    top: number
    /** Cuánto va del recorrido (0 a lo que pide `ontrack`). */
    slide: number
    /** El movimiento continuo está permitido. */
    motion: boolean
    onmeasure: (height: number) => void
    /** El recorrido, en px de scroll. */
    ontrack: (track: number) => void
  }

  const props: Props = $props()
  const { section, steps, accent, figure, width, viewportWidth, viewportHeight, compact, d, slide, motion, onmeasure, ontrack } = $derived(props)

  const N = $derived(steps.length)

  // ── Banco de pruebas (solo en desarrollo) ──────────────────────
  const look = $derived(import.meta.env.DEV && howLab ? howLab.look : HOW_LOOK)
  /** Las otras demos son de la home: un caso lleva siempre las piezas. */
  const variant = $derived(import.meta.env.DEV && howLab && !accent ? howLab.variant : 'pieces')
  /** Las demos guardadas: entran con `import()`, así el build no las incluye. */
  let buildLayers = $state.raw<BuildFigure | null>(null)
  let Sheets = $state.raw<Component<Props> | null>(null)
  if (import.meta.env.DEV) {
    $effect(() => {
      if (variant === 'layers') void import('$lib/lab/how-layers.js').then((m) => (buildLayers = m.buildLayers))
      if (variant === 'sheets') void import('$lib/lab/how-sheets/how-sheets.svelte').then((m) => (Sheets = m.default))
    })
  }
  const build = $derived(figure ? figure : variant === 'layers' && buildLayers ? buildLayers : buildPieces)
  /** La figura se arma al montar: si cambia cómo se dibuja, se vuelve a montar. */
  const figureKey = $derived([variant, accent, build === buildPieces, compact, look.ink, look.stroke, look.links, look.lens, look.blockZoom].join())

  // ── Medidas (múltiplos de 8) ───────────────────────────────────
  const HEAD_TOP = $derived(compact ? 16 : 24)
  /** Los trazos del avance, sobre la franja del borde que deforma. */
  const THREAD_BOTTOM = 56
  const threadWidth = $derived(compact ? 28 : 44)
  const CAPTION_GAP = $derived(compact ? 24 : 32)
  /** Entre la figura y el título; el marco ya se desvanece en su borde. */
  const FIGURE_GAP = 8

  const titleSize = $derived(compact ? 28 : Math.round(Math.max(28, Math.min(look.titleMax, viewportHeight * 0.05, viewportWidth * 0.034))))
  const bodySize = $derived(compact ? 17 : 19)
  const textWidth = $derived(Math.min(width, compact ? 360 : 520))
  const cx = $derived(width / 2)
  /** Una distancia desde el borde de arriba de la ventana, en el contenido. */
  const at = (y: number) => NAV_SPACE - y

  let headHeight = $state(0)
  let captionHeight = $state(0)
  const measured = $derived(headHeight > 0 && captionHeight > 0)

  const threadY = $derived(viewportHeight - THREAD_BOTTOM)
  /** Los pasos arrancan a la misma altura: la que necesita el más alto. */
  const captionTop = $derived(threadY - CAPTION_GAP - captionHeight)

  // ── Recorrido ──────────────────────────────────────────────────
  const track = $derived(howTrack(N, viewportHeight, look))
  const scrolled = $derived(howState(slide, N, viewportHeight, look))
  const still = $derived(stillState(scrolled))
  /** Con movimiento reducido, la figura no viaja: cambia con un fundido. */
  const progress = $derived(motion ? scrolled : still.state)
  const figureOpacity = $derived(motion ? 1 : still.opacity)

  $effect(() => {
    if (!measured || variant === 'sheets') return
    onmeasure(Math.max(1, viewportHeight - NAV_SPACE - SCENE_BOTTOM))
    ontrack(track)
  })

  // ── Figura ─────────────────────────────────────────────────────
  const figureHeight = $derived(Math.max(160, captionTop - FIGURE_GAP - NAV_SPACE))
  /** Tope del marco, en la ventana: bajo la navbar y, con el encabezado, debajo de él. */
  const figureTop = $derived.by(() => {
    const below = NAV_SPACE + HEAD_TOP + headHeight
    const centered = below + Math.max(0, viewportHeight - below - figureHeight) / 2
    return NAV_SPACE + (centered - NAV_SPACE) * progress.head
  })
  const active = $derived(Math.abs(d) < 1)
</script>

{#if variant === 'sheets' && Sheets}
  <Sheets {...props} />
{:else}
  <T.Group position.y={-HEAD_TOP + (motion ? (1 - scrolled.head) * 48 : 0)} visible={scrolled.head > 0.001}>
    <SectionHead {section} {width} {compact} align="center" opacity={scrolled.head} onmeasure={(h) => (headHeight = h)} />
  </T.Group>

  {#if measured}
    {#key figureKey}
      <HowFigure
        {build}
        {look}
        {accent}
        {compact}
        width={viewportWidth}
        height={figureHeight}
        x={cx}
        y={at(figureTop + figureHeight / 2)}
        {progress}
        opacity={figureOpacity}
        {active}
        {motion}
      />
    {/key}
  {/if}

  <StepCaptions
    {steps}
    progress={scrolled}
    {motion}
    ready={measured}
    x={cx}
    y={at(captionTop)}
    threadY={at(threadY)}
    {threadWidth}
    {titleSize}
    titleWidth={Math.min(width, 760)}
    {bodySize}
    bodyWidth={textWidth}
    onmeasure={(h) => (captionHeight = h)}
  />
{/if}
