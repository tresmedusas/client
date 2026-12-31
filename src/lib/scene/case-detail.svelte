<script lang="ts">
  import { T } from '@threlte/core'
  import { untrack } from 'svelte'
  import { FOOTER, type Project } from '$lib/content.js'
  import CaseBody from './case-body.svelte'
  import CaseHero from './case-hero.svelte'
  import type { ScreenRect } from './case-transition.js'
  import type { SceneFrame } from './deck-logic.js'
  import Footer from './footer.svelte'
  import { footerReserve, footerTop, NAV_SPACE, SCENE_BOTTOM } from './layout.js'

  /**
   * La página de un caso (pedido del usuario, 2026-11-25), que abre su card en
   * el showcase: la portada sobre el color del cliente (`case-hero.svelte`),
   * el cuerpo sobre papel (`case-body.svelte`; pedidos del usuario,
   * 2026-12-30) y el pie.
   */
  interface Props {
    project: Project
    width: number
    viewportWidth: number
    viewportHeight: number
    compact: boolean
    frame: SceneFrame
    /** La y en la ventana (origen en el centro, hacia arriba) del tope del contenido. */
    originY: number
    /** La previsualización no se dibuja: la transición la trae volando. */
    hideCard: boolean
    /** Cuánto llena la ventana el color de la portada (la transición, al abrir el caso). */
    flood: number
    /** Los videos pueden correr. */
    playing: boolean
    motion: boolean
    year: number
    focusedHref: string | null
    onmeasure: (height: number) => void
    onnavigate: (href: string) => void
    onopencase: (project: Project, index: number, href: string, from: ScreenRect) => void
    /** Dónde está la previsualización en la ventana. */
    onanchor: (rect: ScreenRect) => void
    /** Cuánto hay que scrollear (px, + hacia abajo) para ver lo que recibió el foco del teclado. */
    onscroll: (delta: number) => void
  }

  let { project, width, viewportWidth, viewportHeight, compact, frame, originY, hideCard, flood, playing, motion, year, focusedHref, onmeasure, onnavigate, onopencase, onanchor, onscroll }: Props = $props()

  /** De la portada al cuerpo. */
  const BODY_GAP = $derived(compact ? 88 : 144)

  let heroHeight = $state(0)
  let bodyHeight = $state(0)

  const bodyTop = $derived(heroHeight + BODY_GAP)
  const contentHeight = $derived(bodyTop + bodyHeight)

  $effect(() => {
    if (heroHeight > 0) onmeasure(contentHeight + footerReserve(compact))
  })

  /** El tope de la ventana (la zona libre), desde el tope del contenido y hacia abajo. */
  const windowTop = $derived(originY - viewportHeight / 2)
  /** La portada se ve: fuera de la ventana, su video no corre. */
  const heroVisible = $derived(windowTop < heroHeight)

  /**
   * Trae a la vista lo que recibió el foco: centrado en la zona libre si no
   * se ve entero. La página es una sola escena, así que el deck no sabe
   * adónde ir: su ancla es el principio.
   */
  function reveal(top: number, height: number) {
    const area = { top: windowTop + NAV_SPACE + 8, bottom: windowTop + viewportHeight - SCENE_BOTTOM }
    const inside = top >= area.top && top + height <= area.bottom
    onscroll(inside ? 0 : top + height / 2 - (area.top + area.bottom) / 2)
  }
  $effect(() => {
    // El link del pie: el final de la página.
    if (focusedHref === FOOTER.terms.href) untrack(() => reveal(contentHeight + footerReserve(compact), 0))
  })

  const footerY = $derived(footerTop(-contentHeight, frame.top, viewportHeight, compact))
</script>

<CaseHero
  {project}
  {width}
  {viewportWidth}
  {viewportHeight}
  {compact}
  {originY}
  {hideCard}
  {flood}
  playing={playing && heroVisible}
  {focusedHref}
  onmeasure={(h) => (heroHeight = h)}
  {onnavigate}
  {onanchor}
/>

{#if heroHeight > 0}
  <!-- Mientras el color se recoge, el cuerpo no se dibuja: entra cuando ya hay papel. -->
  <T.Group position.y={-bodyTop} visible={flood === 0}>
    <CaseBody
      {project}
      {width}
      {viewportWidth}
      {viewportHeight}
      {compact}
      {motion}
      {focusedHref}
      originY={originY - bodyTop}
      active={!hideCard}
      onmeasure={(h) => (bodyHeight = h)}
      {onnavigate}
      {onopencase}
      onreveal={(top, height) => reveal(bodyTop + top, height)}
    />
  </T.Group>
  <Footer {width} {compact} y={footerY} {year} {focusedHref} {onnavigate} />
{/if}
