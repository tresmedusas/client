<script lang="ts">
  import { onDestroy, untrack } from 'svelte'
  import { T, useTask } from '@threlte/core'
  import { Glass } from 'essentia-crystal'
  import { SHOWCASE, SUCCESS_CASES, caseHref, type Project } from '$lib/content.js'
  import { FIGURE } from '$lib/tokens.js'
  import { caseCardLayout } from './case-card.js'
  import Cards from './case-row.svelte'
  import { centeredCase, rowOffsets, rowPresence, rowRect } from './case-row.js'
  import { CaseRow } from './case-row.svelte.js'
  import type { ScreenRect } from './case-transition.js'
  import Cta from './cta.svelte'
  import type { Deck } from './deck.svelte.js'
  import { reflectFocus, type WarpLook } from './edge-warp.js'
  import { CASE_LOOK } from './layout.js'
  import SectionHead from './section-head.svelte'
  import { CASES_LOOK, NO_LENS, casesLayout, glassSize, lensSettled, stepLens, type Lens, type Point } from './success-cases.js'
  import { casesLab } from '$lib/lab/cases-lab.svelte.js'
  import { lab } from '$lib/lab/warp-lab.svelte.js'

  /**
   * Casos de éxito en la home: la misma fila del showcase (pedido del usuario,
   * 2026-12-31), con el título arriba y «Conocer más trabajos» debajo. Las
   * franjas de los costados y el reflejo los dibuja `site-scene.svelte`.
   *
   * La página scrollea siempre para abajo: la fila la mueve solo un gesto de
   * costado (rueda, trackpad o arrastre; `CaseRow`, que el deck conoce como
   * `side`), el foco del teclado o un click en una card del costado. Un click
   * en la centrada abre el caso con la transición del showcase, y al volver
   * aterriza en su lugar.
   *
   * Con el puntero sobre la card centrada, un vidrio (`Glass` a z 1, el nivel
   * de captura del contenido: no suma capturas) aparece sobre su captura.
   */
  interface Props {
    deck: Deck
    /** Corrimiento de la escena en escenas (0 = en pantalla). */
    d: number
    /** Ancho de la columna: su centro es el de la ventana. */
    width: number
    viewportWidth: number
    viewportHeight: number
    compact: boolean
    /** Tamaño de las franjas de los costados (px): la card centrada queda afuera. */
    band: number
    /** El look de los bordes: cuándo se enciende el reflejo. */
    look: WarpLook
    /** El movimiento está permitido: si no, la fila y el vidrio saltan a su lugar. */
    motion: boolean
    /** El video de la card centrada puede correr (uno solo a la vez). */
    playing: boolean
    /** Link de la capa semántica con el foco del teclado: su card se centra y lleva el anillo. */
    focusedHref: string | null
    /** La y en la ventana (origen en el centro, hacia arriba) del tope del contenido: de ahí sale la transición. */
    originY: number
    onmeasure: (height: number) => void
    /** Click en la card centrada: la transición a la página del caso, desde donde está la card. */
    onopencase: (project: Project, index: number, href: string, from: ScreenRect) => void
    /** El botón «Conocer más trabajos». */
    onnavigate: (href: string) => void
    /** Al volver de un caso: la card que arranca centrada; `null`, la primera. */
    startCase: number | null
    /** La card que trae la transición al volver de su caso: no se dibuja, e informa dónde queda (`onanchor`). */
    landingCase: number | null
    onanchor: (rect: ScreenRect) => void
    /** Cuánto se enciende el reflejo (0 a 1) y cuánto se corrió la fila (px). */
    onrow: (focus: number, slide: number) => void
  }

  let { deck, d, width, viewportWidth, viewportHeight, compact, band, look, motion, playing, focusedHref, originY, onmeasure, onopencase, onnavigate, startCase, landingCase, onanchor, onrow }: Props = $props()

  /** Los valores: en desarrollo, los de los bancos de pruebas (`$lib/lab`). */
  const glass = $derived(import.meta.env.DEV && casesLab ? casesLab.look : CASES_LOOK)
  const cases = $derived(import.meta.env.DEV && lab ? lab.cases : CASE_LOOK)

  const count = SHOWCASE.projects.length
  const cx = $derived(width / 2)

  let headHeight = $state(0)
  let ctaWidth = $state(0)
  const layout = $derived(casesLayout(viewportWidth, viewportHeight, headHeight, compact, band, cases, glass))

  $effect(() => {
    if (headHeight > 0) onmeasure(layout.height)
  })

  // ── La fila ────────────────────────────────────────────────────
  const row = untrack(() => new CaseRow(count, startCase ?? 0, () => Math.abs(d) < 0.5))
  untrack(() => (deck.side = row))
  onDestroy(() => {
    if (deck.side === row) deck.side = null
  })
  $effect(() => {
    row.step = layout.step
    row.instant = !motion
  })
  useTask((delta) => row.advance(delta), { running: () => row.moving })

  const slide = $derived(row.position * layout.step)
  const offsets = $derived(rowOffsets(count, layout.step, slide))
  const centered = $derived(centeredCase(offsets, layout.step))
  const playingCase = $derived(playing && Math.abs(d) < 0.5 ? centered : -1)
  const focus = $derived(headHeight === 0 ? 0 : reflectFocus(offsets, layout.card.width, look) * rowPresence(d))
  $effect(() => onrow(focus, slide))

  // Con el foco del teclado en el link de un caso, su card se centra.
  $effect(() => {
    const i = SHOWCASE.projects.findIndex((p) => caseHref(p.id) === focusedHref)
    if (i >= 0) untrack(() => row.goTo(i))
  })

  const rectOf = (i: number) => rowRect(offsets[i]!, originY - layout.cardTop, layout.card)

  // La card que vuelve de su caso: dónde queda, para que la transición la traiga.
  $effect(() => {
    if (landingCase !== null && headHeight > 0) onanchor(rectOf(landingCase))
  })

  function open(i: number) {
    // Un arrastre que termina sobre una card no es un click.
    if (deck.dragged) return
    // Todavía lejos del centro (un doble click en una del costado): primero llega.
    if (Math.abs(offsets[i]!) > layout.step * 0.1) {
      row.goTo(i)
      return
    }
    const project = SHOWCASE.projects[i]
    if (project) onopencase(project, i, caseHref(project.id), rectOf(i))
  }

  // ── El vidrio ──────────────────────────────────────────────────
  const media = $derived(caseCardLayout(layout.card.width, layout.card.height, 1, compact).media)
  /** Del centro de la card al de su captura (px, hacia arriba). */
  const mediaY = $derived(layout.card.height / 2 - media.top - media.height / 2)
  /** El puntero sobre la captura de la card centrada (px desde su centro); `null`, afuera. */
  let pointer = $state.raw<Point | null>(null)
  let lens = $state.raw<Lens>(NO_LENS)
  /** El vidrio todavía se mueve: el reloj corre (y la escena se redibuja) solo mientras tanto. */
  let lensMoving = $state(false)

  function track(i: number, point: Point | null) {
    const at = point && { x: point.x, y: point.y - mediaY }
    const over = at && i === centered && !row.moving && !row.dragging && Math.abs(at.x) <= media.width / 2 && Math.abs(at.y) <= media.height / 2
    if (!over && !pointer) return
    pointer = over ? at : null
    lensMoving = true
  }

  // La fila se mueve: la captura se va de abajo del puntero, y el vidrio con ella.
  $effect(() => {
    if (row.moving || row.dragging || deck.moving) untrack(() => track(-1, null))
  })

  useTask(
    (delta) => {
      const next = stepLens(lens, media, pointer, Math.min(delta, 1 / 20), motion, glass)
      if (lensSettled(lens, next)) lensMoving = false
      lens = next
    },
    { running: () => lensMoving },
  )
</script>

<T.Group position.y={-glass.headTop}>
  <SectionHead section={SUCCESS_CASES.section} {width} {compact} align="center" onmeasure={(h) => (headHeight = h)} />
</T.Group>

{#if headHeight > 0}
  <Cards
    {cx}
    y={-layout.cardTop}
    card={layout.card}
    {offsets}
    {compact}
    {playingCase}
    {focusedHref}
    {landingCase}
    lens={{ index: centered, zoom: lens.zoom, focus: lens.focus }}
    onopen={open}
    onpoint={track}
  />

  {#if lens.level > 0.01 && centered >= 0}
    {@const g = glassSize(media.width, media.height, lens, glass)}
    <Glass
      width={g.width}
      height={g.height}
      radius={FIGURE.radius + glass.pad}
      bevelWidth={glass.bevel}
      bevelDepth={glass.bevelDepth}
      refraction={glass.refraction * lens.level}
      dispersion={0}
      specular={glass.specular * lens.level}
      rim={glass.rim * lens.level}
      shadowOpacity={glass.shadow * lens.level}
      shadowSpread={glass.shadowSpread}
      shadowOffsetY={glass.shadowOffset}
      x={cx + offsets[centered]! + lens.x}
      y={-layout.cardTop - media.top - media.height / 2 + lens.y}
      z={1}
    />
  {/if}

  <!-- El resto de los casos, en el showcase: el botón secundario, como «Conocer nuestros trabajos» de Contacto, centrado bajo las cards. -->
  <Cta
    link={SUCCESS_CASES.more}
    variant="secondary"
    x={(width - ctaWidth) / 2}
    y={-layout.ctaTop}
    focused={focusedHref === SUCCESS_CASES.more.href}
    onmeasure={(w) => (ctaWidth = w)}
    {onnavigate}
  />
{/if}
