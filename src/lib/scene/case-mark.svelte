<script lang="ts">
  import { Image, Rect } from 'essentia-primitives'
  import type { Project } from '$lib/content.js'
  import { FONT, PALETTE, caseTone } from '$lib/tokens.js'
  import MeasuredText from './measured-text.svelte'

  /**
   * La marca del cliente, en una ficha cuadrada sobre su color (pedido del
   * usuario, 2026-12-30): el logo sobre papel o, sin logo, la inicial del
   * nombre en el color del cliente sobre el del texto.
   */
  interface Props {
    project: Project
    /** Lado de la ficha (px). */
    size: number
    /** Centro. */
    x: number
    y: number
    z?: number
    opacity?: number
  }

  let { project, size, x, y, z = 0, opacity = 1 }: Props = $props()

  /** Lo que ocupa el logo de la ficha, en su lado más largo. */
  const FILL = 0.68

  const tone = $derived(caseTone(project.id))
  const logo = $derived(project.logo)
  const logoWidth = $derived(logo ? size * FILL * Math.min(1, logo.aspect) : 0)
  const logoHeight = $derived(logo ? size * FILL * Math.min(1, 1 / logo.aspect) : 0)
</script>

<Rect width={size} height={size} radius={size * 0.26} color={logo ? PALETTE.paper : tone.ink} {opacity} {x} {y} {z} />
{#if logo}
  <Image src={logo.src} width={logoWidth} height={logoHeight} {opacity} {x} {y} z={z + 0.001} />
{:else}
  <MeasuredText
    text={project.name.charAt(0)}
    fontSize={size * 0.56}
    font={FONT.black}
    color={tone.color}
    lineHeight={1}
    anchorX={0.5}
    anchorY={0.5}
    {x}
    {y}
    z={z + 0.001}
    {opacity}
  />
{/if}
