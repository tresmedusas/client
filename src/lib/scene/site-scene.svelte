<script lang="ts">
  import { T, useTask } from '@threlte/core'
  import { useEngine } from 'essentia-core'
  import { Rect } from 'essentia-primitives'
  import { HOME_SCENES, SHOWCASE, SUCCESS_CASES, type Page, type Project } from '$lib/content.js'
  import { PALETTE, caseTone } from '$lib/tokens.js'
  import CaseCard from './case-card.svelte'
  import { sideBands } from './case-row.js'
  import { cardFade, swallowBand, swallowLook, transitionView, type ScreenRect } from './case-transition.js'
  import type { CaseTransition } from './case-transition.svelte.js'
  import CaseScene from './case-scene.svelte'
  import type { Deck } from './deck.svelte.js'
  import HomeScene from './home-scene.svelte'
  import { CASE_LOOK, columnWidth, isCompact, showcaseBand } from './layout.js'
  import Nav from './nav.svelte'
  import Backdrop from './backdrop.svelte'
  import EdgeWarp from './edge-warp.svelte'
  import { HOME_WARP, SHOWCASE_WARP, bandHeight, type WarpAxis, type WarpCross } from './edge-warp.js'
  import { lab } from '$lib/lab/warp-lab.svelte.js'
  import SceneDots from './scene-dots.svelte'
  import ShowcaseScene from './showcase-scene.svelte'
  import TermsScene from './terms-scene.svelte'
  import type { WindowInsets } from './window-insets.js'

  interface Props {
    deck: Deck
    /** Qué página se dibuja. */
    page: Page
    /** En la página de un caso, cuál. */
    project: Project | null
    /** La transición al abrir un caso o al volver de él. */
    transition: CaseTransition
    /** En el showcase o en los casos de la home, la card en la que arranca (al volver de su caso); `null`, la de siempre. */
    returnCase: number | null
    /** El movimiento continuo (medusas, haces, nieve) está permitido. */
    motion: boolean
    /** Los videos de los casos pueden correr: hay movimiento y el visitante no pidió ahorrar datos. */
    videos: boolean
    focusedHref: string | null
    /** El foco está en un link de la navbar (si no, en uno del contenido). */
    focusInNav: boolean
    activeHref: string | null
    year: number
    /** Lo que tapan las barras del navegador: el contenido se acomoda en lo que queda libre. */
    insets: WindowInsets
    onnavigate: (href: string) => void
    /** Click en una card del showcase o de los casos de la home: `from`, dónde está en la ventana. */
    onopencase: (project: Project, index: number, href: string, from: ScreenRect) => void
    /** Click en una marca del indicador de escenas. */
    onselect: (index: number) => void
  }

  let { deck, page, project, transition, returnCase, motion, videos, focusedHref: focused, focusInNav, activeHref, year, insets, onnavigate, onopencase, onselect }: Props = $props()

  const engine = useEngine()

  /** El anillo de foco va solo donde está el foco: en la navbar o en el contenido. */
  const focusedHref = $derived(focusInNav ? null : focused)
  const navFocusedHref = $derived(focusInNav ? focused : null)

  const vw = $derived(engine.viewport.width)
  /** La ventana entera, también detrás de las barras del navegador: el fondo, el velo y los bordes. */
  const fullHeight = $derived(engine.viewport.height)
  /** La zona libre: el contenido y la navbar, en un grupo con el origen en su centro. */
  const vh = $derived(Math.max(1, fullHeight - insets.top - insets.bottom))
  const freeY = $derived((insets.bottom - insets.top) / 2)
  const compact = $derived(isCompact(vw))
  const width = $derived(columnWidth(vw))

  $effect(() => deck.setViewport(fullHeight, insets.top))

  // ── Reloj ──────────────────────────────────────────────────────
  // Corre solo mientras el hero está en pantalla y el movimiento está
  // permitido: en las demás escenas la escena se dibuja solo en las transiciones.
  const home = $derived(page === 'home')
  let time = $state(0)
  const running = $derived(motion && home && deck.position < 1)
  useTask((delta) => (time += delta), { running: () => running })
  useTask((delta) => deck.advance(delta), { running: () => deck.moving })
  useTask((delta) => transition.advance(delta), { running: () => transition.active })

  // ── Transición a un caso ───────────────────────────────────────
  const view = $derived(transitionView(transition.kind, transition.phase, transition.t, transition.from, transition.to, page === 'case'))
  /** El velo lleva el color del cliente cuando la card viaja; con los bordes que se tragan la página, es papel. */
  const veilColor = $derived(transition.kind === 'open' && transition.project ? caseTone(transition.project.id).color : PALETTE.paper)
  /** Un solo video a la vez, y ninguno mientras una card viaja. */
  const playing = $derived(videos && !transition.active)
  /**
   * La card que sale estaba en medio de su video: la del showcase o la de la
   * home, o la de la portada de un caso. La del siguiente caso no lleva video.
   */
  const fromVideo = $derived(videos && !!transition.project?.preview.video && (page === 'showcase' || home || (page === 'case' && transition.project === project)))
  /** «La card se abre», ya en la página nueva: la card viaja, así que la de la página no se dibuja hasta que llega. */
  const landing = $derived(transition.phase === 'in' && transition.kind === 'open' && transition.project !== null)

  // ── Bordes ─────────────────────────────────────────────────────
  // En el showcase, los bordes son protagonistas: los casos pasan en fila,
  // las franjas de los costados los estiran y los bordes de arriba y abajo
  // los reflejan (pedido del usuario, 2026-11-25). La fila de casos de la
  // home lleva los mismos (pedido del usuario, 2026-12-31): mientras su escena
  // llega, crecen las franjas de los costados y se achican las de arriba y
  // abajo, y al revés cuando se va. En desarrollo, los valores del banco de
  // pruebas (`$lib/lab`).
  const homeWarp = $derived(import.meta.env.DEV && lab ? lab.looks.home : HOME_WARP)
  const rowWarp = $derived(import.meta.env.DEV && lab ? lab.looks.showcase : SHOWCASE_WARP)
  const CASES_SCENE = HOME_SCENES.indexOf(SUCCESS_CASES.section.id)
  /** Cuánto son de costado las franjas de la home (0 a 1): todo en los casos, nada en las demás escenas. */
  const sides = $derived(home ? sideBands(deck.position - CASES_SCENE) : 0)
  const horizontal = $derived(page === 'showcase' || sides > 0)
  const baseWarp = $derived(horizontal ? rowWarp : homeWarp)
  /** La fase del líquido sigue al contenido: el paso de escena, el scroll interno y el reloj del hero. */
  const basePhase = $derived(time * 0.6 + deck.position * 2.4 + deck.innerOf(deck.index) * 0.012)
  /** Con la transición «los bordes se tragan el showcase», el look se exagera. */
  const warp = $derived(swallowLook(baseWarp, view.swallow))
  const axis = $derived<WarpAxis>(horizontal ? 'horizontal' : 'vertical')
  /**
   * Tamaño de las franjas. En el showcase, las de los costados se ajustan a
   * la ventana: le dejan lugar a la card centrada (`showcaseBand`).
   */
  const cases = $derived(import.meta.env.DEV && lab ? lab.cases : CASE_LOOK)
  const rowBand = $derived(showcaseBand(rowWarp, cases, vw, vh, compact))
  const homeBand = $derived(bandHeight(homeWarp, fullHeight, compact))
  const restBand = $derived(horizontal ? rowBand : homeBand)
  /**
   * Cuánto se encienden las franjas (0 a 1): en el showcase, lo informa la
   * entrada (nada con el título, enteras al llegar a la fila); en los casos de
   * la home, según cuánto llegó su escena; en las demás, siempre enteras.
   */
  let intro = $state(1)
  const bands = $derived(page === 'showcase' ? intro : horizontal ? sides : 1)
  /** Las cards se acomodan a las franjas de siempre; las de la transición solo se ven. */
  const band = $derived(swallowBand(restBand * bands, axis === 'horizontal' ? vw : fullHeight, view.swallow))
  /**
   * La franja de abajo se achica con lo que falta de página: al final no
   * queda contenido por entrar y el pie, pegado al borde, se ve sin deformar.
   */
  const endBand = $derived(axis === 'horizontal' ? band : swallowBand(Math.min(restBand, deck.remaining), fullHeight, view.swallow))
  /** Las de arriba y abajo de la home, mientras las de los costados las reemplazan. */
  const cross = $derived<WarpCross | undefined>(
    home && horizontal && sides < 1
      ? { look: homeWarp, band: homeBand * (1 - sides), endBand: Math.min(homeBand, deck.remaining) * (1 - sides), phase: basePhase }
      : undefined,
  )
  /** Cuánto se enciende el reflejo, y cuánto se corrió la fila (px): los informa la fila de casos. */
  let rowFocus = $state(0)
  let rowSlide = $state(0)
  const focus = $derived(horizontal ? rowFocus : 0)

  /** Sobre qué color cae cada marca del indicador de escenas: lo informa la página de un caso. */
  let inkAt = $state.raw<((y: number) => string) | undefined>()

  // ── Logo de la navbar ──────────────────────────────────────────
  // Mientras se ve el hero, que ya presenta la marca, la navbar va sin logo:
  // aparece a medida que el hero se va (posición 0.3 → 0.8).
  const navLogo = $derived.by(() => {
    if (!home) return 1
    const t = Math.min(1, Math.max(0, (deck.position - 0.3) / 0.5))
    return t * t * (3 - 2 * t)
  })
</script>

<Backdrop />

<!-- ── Capas (z) y niveles de captura ───────────────────────────
  -1    fondo: papel liso (fijo a la ventana)
   0    texto, líneas y placas del contenido
   1    vidrios del contenido: botones, paneles y lentes → nivel 1
   1.01 texto sobre los paneles
   9.9995 bordes: franjas arriba y abajo (a los costados en las filas de casos) con curva (o
          estirado), aberración, blur y líquido, y reflejo en los otros dos
          (en las filas) → nivel 2 (con la navbar)
  10    navbar fija (pastilla y burbuja del logo) → nivel 2; indicador de escenas
  11    lente del link activo de la navbar y vidrio de su botón → nivel 3 (el último)
-->
<T.Group position.y={freeY}>
  {#key `${page}:${project?.id ?? ''}`}
    {#if home}
      <HomeScene
        {deck}
        {width}
        viewportWidth={vw}
        viewportHeight={vh}
        {insets}
        {compact}
        {year}
        {focusedHref}
        {onnavigate}
        {onopencase}
        {motion}
        {playing}
        band={rowBand}
        look={rowWarp}
        startCase={returnCase}
        landingCase={landing ? transition.index : null}
        onanchor={(rect) => transition.anchor(rect, 'home')}
        onrow={(f, slide) => {
          rowFocus = f
          rowSlide = slide
        }}
      />
    {:else if page === 'showcase'}
      <ShowcaseScene
        {deck}
        {width}
        viewportWidth={vw}
        viewportHeight={vh}
        {compact}
        band={restBand}
        look={baseWarp}
        {motion}
        {playing}
        {focusedHref}
        {onnavigate}
        {onopencase}
        startCase={returnCase}
        landingCase={landing ? transition.index : null}
        onanchor={(rect) => transition.anchor(rect, 'showcase')}
        onfocus={(f) => (rowFocus = f)}
        onbands={(b) => (intro = b)}
      />
    {:else if page === 'case' && project}
      <CaseScene
        {deck}
        {project}
        {width}
        viewportWidth={vw}
        viewportHeight={vh}
        {insets}
        {compact}
        {year}
        hideCard={landing}
        flood={view.flood}
        {playing}
        {focusedHref}
        {motion}
        {onnavigate}
        {onopencase}
        onanchor={(rect) => transition.anchor(rect, 'case')}
        oninkat={(f) => (inkAt = f)}
      />
    {:else}
      <TermsScene {deck} {width} viewportHeight={vh} {compact} {year} {focusedHref} {motion} {onnavigate} />
    {/if}
  {/key}
</T.Group>

<!-- La transición a un caso (o de vuelta al showcase): el velo tapa el contenido (z 5) y la card viaja sobre él (z 6), debajo de los bordes. -->
{#if view.veil > 0}
  <Rect width={vw + 2} height={fullHeight + 2} color={veilColor} opacity={view.veil} z={5} />
{/if}
{#if view.card && transition.project}
  {@const r = view.card}
  {@const scale = r.scale ?? 1}
  <T.Group position.x={r.x} position.y={freeY + r.y} position.z={6} scale.x={scale} scale.y={scale}>
    <CaseCard
      project={transition.project}
      index={transition.index}
      cx={0}
      y={r.height / scale / 2}
      cardWidth={r.width / scale}
      cardHeight={r.height / scale}
      frame={r.frame}
      opacity={cardFade(transition.phase, transition.t, fromVideo)}
      {compact}
    />
  </T.Group>
{/if}

<!-- En los casos de la home, el líquido de los costados sigue también a la fila. -->
<EdgeWarp look={warp} {axis} {band} {endBand} {cross} {focus} phase={basePhase + (home && horizontal ? rowSlide * 0.012 : 0)} />

<T.Group position.y={freeY}>
  <Nav {width} viewportHeight={vh} {compact} logo={navLogo} focusedHref={navFocusedHref} {activeHref} cta={page === 'showcase' ? SHOWCASE.primary : undefined} overColor={page === 'case'} {onnavigate} />
  {#if !compact && deck.count > 1}
    <SceneDots count={deck.count} position={deck.position} x={vw / 2 - 22} inkAt={page === 'case' ? inkAt : undefined} plate={sides} {onselect} />
  {/if}
</T.Group>
