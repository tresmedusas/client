<script lang="ts">
  import { untrack } from 'svelte'
  import { Rect } from 'essentia-primitives'
  import { CASES } from '$lib/cases.js'
  import { PROCESS_SECTION, nextCase } from '$lib/case-sections.js'
  import { CASE_PAGE, CASE_SCENES, SHOWCASE, type Project } from '$lib/content.js'
  import { PARAGRAPH_TAIL_MIN, bindTail } from '$lib/line-breaks.js'
  import { PALETTE, caseTone } from '$lib/tokens.js'
  import CaseFaq from './case-faq.svelte'
  import CaseHero from './case-hero.svelte'
  import CaseNext from './case-next.svelte'
  import CaseStory from './case-story.svelte'
  import CaseSummary from './case-summary.svelte'
  import type { ScreenRect } from './case-transition.js'
  import Closing from './closing.svelte'
  import type { Deck } from './deck.svelte.js'
  import type { SceneFrame } from './deck-logic.js'
  import { CASE_FIGURES } from './figures/cases/index.js'
  import HowWork from './how-work.svelte'
  import SceneSlot from './scene-slot.svelte'
  import type { WindowInsets } from './window-insets.js'

  /**
   * Las escenas de la página de un caso, en el orden de `CASE_SCENES` (pedido
   * del usuario, 2026-12-30): un deck, como la home. El color del cliente
   * marca el ritmo: la portada y la historia van sobre él, el proceso lo lleva
   * en su propia figura, y el siguiente caso llega en el suyo.
   */
  interface Props {
    deck: Deck
    project: Project
    width: number
    viewportWidth: number
    /** Alto de la zona libre de la ventana. */
    viewportHeight: number
    /** Lo que sigue de ventana detrás de las barras del navegador. */
    insets: WindowInsets
    compact: boolean
    year: number
    /** La previsualización de la portada no se dibuja: la transición la trae volando. */
    hideCard: boolean
    /** Cuánto llena la ventana el color de la portada: la transición, al abrir el caso. */
    flood: number
    /** Los videos pueden correr. */
    playing: boolean
    focusedHref: string | null
    motion: boolean
    onnavigate: (href: string) => void
    /** Click en el siguiente caso: la transición a su página. */
    onopencase: (project: Project, index: number, href: string, from: ScreenRect) => void
    /** Dónde queda la previsualización de la portada en la ventana: el destino de la transición. */
    onanchor: (rect: ScreenRect) => void
    /** Qué tinta se lee en cada y de la ventana (origen en el centro, hacia arriba): para el indicador de escenas. */
    oninkat: (inkAt: (y: number) => string) => void
  }

  let { deck, project, width, viewportWidth, viewportHeight, insets, compact, year, hideCard, flood, playing, focusedHref, motion, onnavigate, onopencase, onanchor, oninkat }: Props = $props()

  // La escena se vuelve a montar con cada caso.
  const body = untrack(() => CASES[project.id])
  const stages = body?.process.map(({ title, body }) => ({ title, body: bindTail(body, PARAGRAPH_TAIL_MIN) })) ?? []
  const next = untrack(() => nextCase(SHOWCASE.projects, project.id))
  const tone = $derived(caseTone(project.id))
  const nextTone = $derived(next ? caseTone(next.project.id) : tone)

  let heights = $state(CASE_SCENES.map(() => 0))
  let storyTrack = $state(0)
  let processTrack = $state(0)
  const common = $derived({ deck, width, viewportHeight, motion })
  const STORY = CASE_SCENES.indexOf('historia')
  const NEXT = CASE_SCENES.indexOf('siguiente-caso')

  /** La página se empezó a recorrer: recién ahí se piden las imágenes de más abajo. */
  let near = $state(CASE_SCENES.map(() => false))
  $effect(() => {
    const at = deck.position
    untrack(() => near.forEach((seen, i) => !seen && Math.abs(at - i) < 2 && (near[i] = true)))
  })

  // ── Tinta del indicador ────────────────────────────────────────
  let heroBand = $state(0)
  const fullHeight = $derived(viewportHeight + insets.top + insets.bottom)
  $effect(() => {
    const windowTop = viewportHeight / 2 + insets.top
    const surfaces = [
      { top: Infinity, bottom: heroBand, ink: tone.ink },
      { top: windowTop + deck.shift(STORY), bottom: windowTop + deck.shift(STORY) - fullHeight, ink: tone.ink },
      { top: windowTop + deck.shift(NEXT), bottom: windowTop + deck.shift(NEXT) - fullHeight, ink: nextTone.ink },
    ]
    oninkat((y) => surfaces.find((s) => y < s.top && y > s.bottom)?.ink ?? PALETTE.ink)
  })
</script>

<!-- El color de un cliente en toda la ventana, también detrás de las barras del navegador. -->
{#snippet stage(color: string, frame: SceneFrame)}
  <Rect width={viewportWidth + 2} height={fullHeight} radius={0} {color} x={width / 2} y={frame.top + insets.top - fullHeight / 2} z={-0.03} />
{/snippet}

<SceneSlot i={0} {...common} height={heights[0]!}>
  {#snippet children(d, frame, _slide, rise)}
    <CaseHero
      {project}
      {width}
      {viewportWidth}
      {viewportHeight}
      {compact}
      originY={viewportHeight / 2 - frame.top + deck.shift(0) + rise}
      {hideCard}
      {flood}
      playing={playing && Math.abs(d) < 1}
      {focusedHref}
      onmeasure={(h) => (heights[0] = h)}
      onband={(bottom) => (heroBand = bottom)}
      {onnavigate}
      {onanchor}
    />
  {/snippet}
</SceneSlot>

{#if body}
  <SceneSlot i={1} {...common} height={heights[1]!}>
    {#snippet children()}
      <CaseSummary {project} {body} {width} {compact} onmeasure={(h) => (heights[1] = h)} />
    {/snippet}
  </SceneSlot>

  <SceneSlot i={2} {...common} height={heights[2]!} track={storyTrack}>
    {#snippet children(d, frame, slide)}
      {@render stage(tone.color, frame)}
      <CaseStory
        steps={body.story}
        {tone}
        {width}
        {viewportWidth}
        {viewportHeight}
        {compact}
        {d}
        {slide}
        {motion}
        near={near[2]!}
        onmeasure={(h) => (heights[2] = h)}
        ontrack={(t) => (storyTrack = t)}
      />
    {/snippet}
  </SceneSlot>

  <SceneSlot i={3} {...common} height={heights[3]!} track={processTrack}>
    {#snippet children(d, frame, slide, rise)}
      <HowWork
        section={PROCESS_SECTION}
        steps={stages}
        accent={tone.color}
        figure={CASE_FIGURES[project.id]}
        {width}
        {viewportWidth}
        {viewportHeight}
        {compact}
        {d}
        top={frame.top - deck.shift(3) - rise}
        {slide}
        {motion}
        onmeasure={(h) => (heights[3] = h)}
        ontrack={(t) => (processTrack = t)}
      />
    {/snippet}
  </SceneSlot>

  <SceneSlot i={4} {...common} height={heights[4]!}>
    {#snippet children()}
      <CaseFaq id={project.id} faq={body.faq} {width} {viewportHeight} {compact} {motion} onmeasure={(h) => (heights[4] = h)} />
    {/snippet}
  </SceneSlot>
{/if}

{#if next}
  <SceneSlot i={5} {...common} height={heights[5]!}>
    {#snippet children(d, frame, _slide, rise)}
      {@render stage(nextTone.color, frame)}
      <CaseNext
        {next}
        {width}
        {viewportWidth}
        {viewportHeight}
        {compact}
        {d}
        originY={viewportHeight / 2 - frame.top + deck.shift(5) + rise}
        {motion}
        near={near[5]!}
        {focusedHref}
        onmeasure={(h) => (heights[5] = h)}
        {onopencase}
      />
    {/snippet}
  </SceneSlot>
{/if}

<!-- El cierre de la home, que llega desempañándose. -->
<SceneSlot i={6} {...common} height={heights[6]!} entrance={false}>
  {#snippet children(d)}
    <Closing
      section={CASE_PAGE.closing.section}
      links={CASE_PAGE.closing.links}
      align="center"
      size="section"
      balance
      fullscreen
      prism
      {d}
      {motion}
      {width}
      {viewportWidth}
      {viewportHeight}
      {insets}
      {compact}
      {year}
      {focusedHref}
      onmeasure={(h) => (heights[6] = h)}
      {onnavigate}
    />
  {/snippet}
</SceneSlot>
