<script lang="ts">
  import { T } from '@threlte/core'
  import { useCursor } from '@threlte/extras'
  import { useEngine } from 'essentia-core'
  import { Image, Rect } from 'essentia-primitives'
  import { FOOTER } from '$lib/content.js'
  import { LOGO, PALETTE } from '$lib/tokens.js'
  import { footerHeight, SCENE_BOTTOM } from './layout.js'
  import MeasuredText from './measured-text.svelte'

  /**
   * Pie de la última escena de cada página: una sola fila sobre una franja
   * apenas más gris que el papel (`paperFooter`), a todo el ancho de la ventana
   * y con el contenido en la columna. «Powered by Essentia» y, del otro lado, el
   * copyright y los términos.
   *
   * En escritorio va a los costados (pedido por el usuario, ver DESIGN.md §6);
   * en una columna, apilado y centrado.
   */
  interface Props {
    /** Ancho de la columna. */
    width: number
    compact: boolean
    /** Tope del pie, en la y de la escena (`footerTop`). */
    y: number
    year: number
    focusedHref: string | null
    onnavigate: (href: string) => void
  }

  let { width, compact, y, year, focusedHref, onnavigate }: Props = $props()

  const engine = useEngine()
  const { onPointerEnter, onPointerLeave } = useCursor()

  const FONT_SIZE = $derived(compact ? 14 : 16)
  const ESSENTIA_WIDTH = $derived(compact ? 107 : 122)
  const essentiaHeight = $derived(ESSENTIA_WIDTH / LOGO.essentia.aspect)
  /** Aire entre «Powered by» y el logo de Essentia. */
  const POWERED_GAP = $derived(compact ? 8 : 12)
  /** Aire entre el copyright y los términos. */
  const LEGAL_GAP = $derived(compact ? 24 : 32)

  let copyrightWidth = $state(0)
  let linkWidth = $state(0)
  let linkHeight = $state(0)
  let poweredWidth = $state(0)

  const mid = $derived(width / 2)
  /** El pie llega hasta el borde de la ventana: cubre el margen de abajo de la escena. */
  const FOOTER_HEIGHT = $derived(footerHeight(compact) + SCENE_BOTTOM)
  const bandHeight = $derived(FOOTER_HEIGHT + engine.viewport.height)

  // Centro vertical de cada fila: en una columna, el copyright y los términos arriba y Essentia abajo.
  const legalY = $derived(compact ? y - 38 : y - FOOTER_HEIGHT / 2)
  const poweredY = $derived(compact ? y - 74 : y - FOOTER_HEIGHT / 2)

  /** Copyright + términos: a la derecha en escritorio, centrados en una columna. */
  const legalWidth = $derived(copyrightWidth + LEGAL_GAP + linkWidth)
  const legalLeft = $derived(compact ? mid - legalWidth / 2 : width - legalWidth)
  const linkX = $derived(legalLeft + copyrightWidth + LEGAL_GAP + linkWidth / 2)
  /** «Powered by» + logo: a la izquierda en escritorio, centrado en una columna. */
  const poweredLeft = $derived(compact ? mid - (poweredWidth + POWERED_GAP + ESSENTIA_WIDTH) / 2 : 0)

  /**
   * Las letras de «essentia» caen debajo del centro de su caja (la t y el
   * punto de la i suben hasta arriba): se sube la caja para que queden
   * centradas con las de «Powered by».
   */
  const essentiaLift = $derived(essentiaHeight * 0.115)

  const focused = $derived(focusedHref === FOOTER.terms.href)
</script>

<!-- La franja, por detrás del texto (z = 0). Sigue una pantalla más abajo: al estirar la página más allá del final no se asoma el papel. -->
<Rect
  width={engine.viewport.width + 4}
  height={bandHeight}
  color={PALETTE.paperFooter}
  x={mid}
  y={y - bandHeight / 2}
  z={-0.03}
/>

<MeasuredText
  text={FOOTER.poweredBy}
  fontSize={FONT_SIZE}
  color={PALETTE.muted}
  lineHeight={1.2}
  anchorY={0.5}
  x={poweredLeft}
  y={poweredY}
  onmeasure={(w) => (poweredWidth = w)}
/>
<Image
  src={LOGO.essentia.src}
  width={ESSENTIA_WIDTH}
  height={essentiaHeight}
  x={poweredLeft + poweredWidth + POWERED_GAP + ESSENTIA_WIDTH / 2}
  y={poweredY + essentiaLift}
/>

<MeasuredText
  text={FOOTER.copyright(year)}
  fontSize={FONT_SIZE}
  color={PALETTE.muted}
  lineHeight={1.2}
  anchorY={0.5}
  x={legalLeft}
  y={legalY}
  onmeasure={(w) => (copyrightWidth = w)}
/>

<!-- Términos: el texto entero recibe el click; el foco del teclado le dibuja un halo. -->
{#if focused && linkWidth > 0}
  <Rect width={linkWidth + 20} height={linkHeight + 14} radius={10} color={PALETTE.ink} opacity={0.08} x={linkX} y={legalY} z={-0.01} />
{/if}
<T.Group onclick={() => onnavigate(FOOTER.terms.href)} onpointerenter={onPointerEnter} onpointerleave={onPointerLeave}>
  <Rect width={linkWidth + 20} height={linkHeight + 20} color={PALETTE.ink} opacity={0} x={linkX} y={legalY} z={-0.005} />
  <MeasuredText
    text={FOOTER.terms.label}
    fontSize={FONT_SIZE}
    color={PALETTE.muted}
    lineHeight={1.2}
    anchorX={0.5}
    anchorY={0.5}
    x={linkX}
    y={legalY}
    onmeasure={(w, h) => {
      linkWidth = w
      linkHeight = h
    }}
  />
</T.Group>
