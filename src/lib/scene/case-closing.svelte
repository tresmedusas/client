<script lang="ts">
  import { untrack } from 'svelte'
  import { T } from '@threlte/core'
  import { CASE_PAGE } from '$lib/content.js'
  import { blockEntrance } from './block-entrance.svelte.js'
  import { reached, type BlockView } from './case-body.js'
  import Closing from './closing.svelte'

  /**
   * El cierre de la página de un caso (pedido del usuario, 2026-12-30): el
   * del sitio (`closing.svelte`), con el título, la intro y el botón del hero,
   * que abre WhatsApp. Sin pie ni ventana entera: es un bloque más, y el pie
   * va debajo.
   */
  interface Props {
    width: number
    viewportWidth: number
    viewportHeight: number
    compact: boolean
    motion: boolean
    /** El bloque está cerca de la ventana: si no, no se dibuja y su reloj no corre. */
    visible: boolean
    view: BlockView
    focusedHref: string | null
    onmeasure: (height: number) => void
    onnavigate: (href: string) => void
    /** El foco del teclado llegó al botón: dónde está el bloque, para traerlo a la vista. */
    onreveal: (top: number, height: number) => void
  }

  let { width, viewportWidth, viewportHeight, compact, motion, visible, view, focusedHref, onmeasure, onnavigate, onreveal }: Props = $props()

  let height = $state(0)

  blockEntrance(() => ({ ready: height > 0 && visible && reached(view, 0), visible, motion }))

  const focused = $derived(focusedHref === CASE_PAGE.closing.primary.href)
  $effect(() => {
    if (focused && height > 0) untrack(() => onreveal(0, height))
  })
</script>

<T.Group {visible}>
  <!-- Los haces del botón corren solo mientras el bloque se ve. -->
  <Closing
    section={CASE_PAGE.closing.section}
    links={[CASE_PAGE.closing.primary]}
    align="center"
    size="section"
    balance
    prism
    motion={motion && visible}
    {width}
    {viewportWidth}
    {viewportHeight}
    {compact}
    {focusedHref}
    onmeasure={(h) => {
      height = h
      onmeasure(h)
    }}
    {onnavigate}
  />
</T.Group>
