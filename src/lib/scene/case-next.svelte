<script lang="ts">
  import { T } from '@threlte/core'
  import { Rect } from 'essentia-primitives'
  import type { NextCase } from '$lib/case-sections.js'
  import { FIGURE, caseTone } from '$lib/tokens.js'
  import CasePlane from './case-plane.svelte'
  import { fitMedia, planePose, stageLayout } from './case-stage.js'
  import type { ScreenRect } from './case-transition.js'
  import Cta from './cta.svelte'
  import { CTA_HEIGHT, NAV_SPACE, SCENE_BOTTOM } from './layout.js'
  import { PHONE_FILE, phoneCover, phoneMedia } from './phone.js'
  import SectionHead from './section-head.svelte'

  /**
   * El siguiente caso del showcase (pedido del usuario, 2026-12-30): la ventana
   * ya es de su color, con su nombre y su previsualización en grande. Un click
   * lo abre con la transición de siempre: el velo es de este mismo color, así
   * que la imagen queda sola y viaja a su portada.
   */
  interface Props {
    next: NextCase
    width: number
    viewportWidth: number
    viewportHeight: number
    compact: boolean
    /** Corrimiento de la escena (0 = en pantalla): al llegar, la imagen viene desde el fondo. */
    d: number
    /** La y en la ventana (origen en el centro, hacia arriba) del tope del contenido: de ahí sale la transición. */
    originY: number
    motion: boolean
    /** La escena está cerca: antes, la imagen no se pide. */
    near: boolean
    focusedHref: string | null
    onmeasure: (height: number) => void
    onopencase: (project: NextCase['project'], index: number, href: string, from: ScreenRect) => void
  }

  let { next, width, viewportWidth, viewportHeight, compact, d, originY, motion, near, focusedHref, onmeasure, onopencase }: Props = $props()

  const ACTION_GAP = 32
  const tone = $derived(caseTone(next.project.id))
  const focused = $derived(focusedHref === next.href)

  let headHeight = $state(0)
  /** El texto y el botón, como bloque. */
  const block = $derived(headHeight + ACTION_GAP + CTA_HEIGHT)
  const layout = $derived(stageLayout(width, viewportWidth, viewportHeight, compact, block))
  /** En un teléfono, la imagen y el texto van juntos, centrados en la ventana. */
  const GAP = 32
  const free = $derived(viewportHeight - NAV_SPACE - SCENE_BOTTOM)
  const room = $derived(free - GAP - block)
  // Entre las dos proporciones, la casi cuadrada entera: más alta, se recortaría a los costados.
  const size = $derived(compact ? phoneMedia(width, room < width ? Math.min(room, width / PHONE_FILE.square) : room, 1.4) : fitMedia(1.6, layout.media))
  const aspect = $derived(size.width / size.height)
  const mediaTop = $derived(compact ? NAV_SPACE + Math.max(0, (free - size.height - GAP - block) / 2) : layout.media.y - size.height / 2)
  const mediaY = $derived(mediaTop + size.height / 2)
  const blockTop = $derived(compact ? mediaTop + size.height + GAP : layout.media.y - block / 2)
  /** Una distancia desde el borde de arriba de la ventana, en el contenido. */
  const at = (y: number) => NAV_SPACE - y

  $effect(() => {
    if (headHeight > 0) onmeasure(Math.max(1, free))
  })

  const pose = $derived(planePose(0, 0, size.height, 0, 0, motion ? Math.max(0, -d) : 0))

  function open() {
    onopencase(next.project, next.index, next.href, {
      x: layout.media.x - width / 2,
      y: originY + at(mediaY),
      width: size.width,
      height: size.height,
    })
  }
</script>

{#if focused}
  <!-- Anillo de foco del teclado, en la tinta de su color. -->
  <Rect width={size.width + 12} height={size.height + 12} radius={FIGURE.radius + 6} color={tone.ink} opacity={0.5} x={layout.media.x} y={at(mediaY)} z={-0.001} />
{/if}
{#if near && headHeight > 0}
  <CasePlane src={compact ? phoneCover(next.project.preview.src, aspect) : next.project.preview.src} cover={compact ? (aspect < 1 ? PHONE_FILE.tall : PHONE_FILE.square) : undefined} align={compact && aspect < 1 ? 'top' : undefined} width={size.width} height={size.height} radius={FIGURE.radius} {pose} stage={tone.color} x={layout.media.x} y={at(mediaY)} z={0} />
{/if}
<!-- Zona del click: invisible, sobre la imagen. -->
<Rect
  width={size.width}
  height={size.height}
  opacity={0}
  x={layout.media.x}
  y={at(mediaY)}
  z={0.002}
  cursor="pointer"
  onclick={(e) => {
    // Un arrastre del deck que termina sobre la imagen no la abre.
    if (e.delta <= 6) open()
  }}
/>

<T.Group position.y={at(blockTop)}>
  <SectionHead section={next.section} width={layout.text.width} {compact} {tone} balance onmeasure={(h) => (headHeight = h)} />
  {#if headHeight > 0}
    <Cta link={next.open} variant="secondary" x={0} y={-headHeight - ACTION_GAP} {focused} onnavigate={open} />
  {/if}
</T.Group>
