<script lang="ts">
  import { Rect } from 'essentia-primitives'
  import { PALETTE } from '$lib/tokens.js'

  /**
   * Indicador de escenas: una marca por escena en el borde derecho de la
   * ventana. Cada marca es un punto redondo; la de la escena que se ve se
   * estira en una píldora y se oscurece (los extremos siempre redondos). El
   * click lleva a esa escena. La capa semántica no lo necesita: tiene las
   * anclas.
   */
  interface Props {
    count: number
    /** Escena que se ve, con decimales durante la transición. */
    position: number
    /** Centro x de la columna de marcas. */
    x: number
    /** La tinta de una marca según su y (px, desde el centro de la columna): sobre el color de un caso, la suya. @default la de `PALETTE` */
    inkAt?: (y: number) => string
    /** Cuánto se ve la placa de papel detrás de las marcas (0 a 1): sobre las franjas de los casos de la home, que cambian de color con cada uno. @default 0 */
    plate?: number
    onselect: (index: number) => void
  }

  let { count, position, x, inkAt = () => PALETTE.ink, plate = 0, onselect }: Props = $props()

  const GAP = 22
  /** Ancho de la marca: lo bastante para que sus extremos se lean redondos. */
  const WIDTH = 6
  /** Cuánto se estira la marca activa. */
  const STRETCH = 18
  const HIT = 24

  /** Cuánto está activa la marca `i`: 1 en su escena, 0 a una escena de distancia. */
  const active = (i: number) => Math.max(0, 1 - Math.abs(position - i))
</script>

{#if plate > 0}
  <Rect width={WIDTH + 12} height={(count - 1) * GAP + WIDTH + STRETCH + 12} radius={(WIDTH + 12) / 2} color={PALETTE.paper} opacity={0.85 * plate} {x} z={10.03} />
{/if}
{#each Array.from({ length: count }, (_, i) => i) as i (i)}
  {@const a = active(i)}
  {@const y = ((count - 1) / 2 - i) * GAP}
  <Rect
    width={WIDTH}
    height={WIDTH + a * STRETCH}
    radius={WIDTH / 2}
    softness={0.4}
    color={inkAt(y)}
    opacity={0.35 + a * 0.65}
    {x}
    {y}
    z={10.05}
  />
  <!-- Blanco del click, más grande que la marca. -->
  <Rect width={HIT} height={GAP} color={PALETTE.black} opacity={0} {x} {y} z={10.04} cursor="pointer" onclick={() => onselect(i)} />
{/each}
