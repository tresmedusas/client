<script lang="ts">
  import { CONTACT_SECTION, HOME_SCENES, HOW_WORK, type Project } from '$lib/content.js'
  import About from './about.svelte'
  import type { ScreenRect } from './case-transition.js'
  import Closing from './closing.svelte'
  import type { Deck } from './deck.svelte.js'
  import type { WarpLook } from './edge-warp.js'
  import Hero from './hero.svelte'
  import HowWork from './how-work.svelte'
  import SceneSlot from './scene-slot.svelte'
  import SuccessCases from './success-cases.svelte'
  import type { WindowInsets } from './window-insets.js'

  /** Las escenas de la home, en el orden de `HOME_SCENES`. */
  interface Props {
    deck: Deck
    width: number
    viewportWidth: number
    /** Alto de la zona libre de la ventana. */
    viewportHeight: number
    /** Lo que sigue de ventana detrás de las barras del navegador. */
    insets: WindowInsets
    compact: boolean
    year: number
    focusedHref: string | null
    onnavigate: (href: string) => void
    /** Click en un caso de éxito: la transición a la página del caso, desde donde está su card. */
    onopencase: (project: Project, index: number, href: string, from: ScreenRect) => void
    /** El video de la card centrada de los casos puede correr. */
    playing: boolean
    /** Las franjas de los costados de los casos (px) y su look. */
    band: number
    look: WarpLook
    /** Al volver de un caso: la card de los casos de éxito que arranca centrada. */
    startCase: number | null
    /** La card que trae la transición al volver de su caso: no se dibuja, e informa dónde queda (`onanchor`). */
    landingCase: number | null
    onanchor: (rect: ScreenRect) => void
    /** La fila de casos: cuánto se enciende su reflejo (0 a 1) y cuánto se corrió (px). */
    onrow: (focus: number, slide: number) => void
    /** El movimiento continuo está permitido. @default true */
    motion?: boolean
  }

  let { deck, width, viewportWidth, viewportHeight, insets, compact, year, focusedHref, onnavigate, onopencase, playing, band, look, startCase, landingCase, onanchor, onrow, motion = true }: Props = $props()

  let heights = $state(HOME_SCENES.map(() => 0))
  /** El recorrido de «Cómo trabajamos»: lo que mueve su figura con la escena quieta. */
  let howTrack = $state(0)
  const common = $derived({ deck, width, viewportHeight, motion })
</script>

<SceneSlot i={0} {...common} height={heights[0]!}>
  {#snippet children(d, frame)}
    <Hero {width} {viewportHeight} insetBottom={insets.bottom} {compact} {d} {frame} {focusedHref} {motion} onmeasure={(h) => (heights[0] = h)} {onnavigate} />
  {/snippet}
</SceneSlot>

<SceneSlot i={1} {...common} height={heights[1]!} track={howTrack}>
  {#snippet children(d, frame, slide, rise)}
    <!-- La escena queda quieta y el scroll interno (`slide`) recorre las etapas. -->
    <HowWork
      section={HOW_WORK.section}
      steps={HOW_WORK.steps}
      {width}
      {viewportWidth}
      {viewportHeight}
      {compact}
      {d}
      top={frame.top - deck.shift(1) - rise}
      {slide}
      {motion}
      onmeasure={(h) => (heights[1] = h)}
      ontrack={(t) => (howTrack = t)}
    />
  {/snippet}
</SceneSlot>

<SceneSlot i={2} {...common} height={heights[2]!}>
  {#snippet children(d, frame, _slide, rise)}
    <SuccessCases
      {deck}
      {d}
      {band}
      {look}
      {playing}
      {width}
      {viewportWidth}
      {viewportHeight}
      {compact}
      {motion}
      {focusedHref}
      originY={viewportHeight / 2 - frame.top + deck.shift(2) + rise}
      onmeasure={(h) => (heights[2] = h)}
      {onopencase}
      {onnavigate}
      {startCase}
      {landingCase}
      {onanchor}
      {onrow}
    />
  {/snippet}
</SceneSlot>

<SceneSlot i={3} {...common} height={heights[3]!}>
  {#snippet children()}
    <About {width} {viewportHeight} {compact} {focusedHref} onmeasure={(h) => (heights[3] = h)} />
  {/snippet}
</SceneSlot>

<!-- Contacto llega desempañándose (`CONTACT_FROST`): su contenido no entra aparte. -->
<SceneSlot i={4} {...common} height={heights[4]!} entrance={false}>
  {#snippet children(d)}
    <Closing
      section={CONTACT_SECTION.section}
      links={[CONTACT_SECTION.primary, CONTACT_SECTION.secondary]}
      align="center"
      size="section"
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
      onmeasure={(h) => (heights[4] = h)}
      {onnavigate}
    />
  {/snippet}
</SceneSlot>
