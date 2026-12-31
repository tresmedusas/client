<script lang="ts">
  import { Rect, Video } from 'essentia-primitives'
  import type { Project } from '$lib/content.js'
  import { FIGURE, FONT, PALETTE, caseTone } from '$lib/tokens.js'
  import { CASE_FRAME, caseCardLayout } from './case-card.js'
  import CaseMark from './case-mark.svelte'
  import { hasVideo } from './case-video.js'
  import MeasuredText from './measured-text.svelte'
  import Preview from './preview.svelte'
  import { testPreview } from '$lib/lab/warp-lab.js'
  import { lab } from '$lib/lab/warp-lab.svelte.js'

  /**
   * Un caso: la card con su previsualización (una captura o una imagen, en un
   * marco de radio 16, DESIGN.md §4). Sola (`frame` 0) lleva un borde de 1 px
   * de tinta y nada de texto: así va en la home y en la página del caso. En el
   * showcase (`frame` 1; pedido del usuario, 2026-12-30) va en un marco del
   * color del cliente, con su marca, su nombre y una línea debajo. La
   * transición pasa de una a la otra. Con `onopen`, la card se puede
   * clickear: abre la página del caso. Con el foco del teclado en su link de
   * la capa semántica, lleva el anillo de foco.
   */
  interface Props {
    project: Project
    /** Lugar en la lista: elige la previsualización de prueba del banco de pruebas. */
    index: number
    /** Centro x de la columna. */
    cx: number
    /** Borde de arriba de la card. */
    y: number
    /** Tamaño de la card entera, con su marco. */
    cardWidth: number
    cardHeight: number
    /** El marco del color del cliente: 0, la previsualización sola; 1, entero. @default 0 */
    frame?: number
    /** Opacidad de la card entera (la que viaja en la transición, al entrar). @default 1 */
    opacity?: number
    /** En un teléfono, la marca va arriba del texto. @default false */
    compact?: boolean
    /**
     * El video sobre la previsualización: `true`, corre; `false`, quieto en su
     * cuadro. Recién se descarga la primera vez que corre. @default false
     */
    playing?: boolean
    /** Aumento de la previsualización hacia `focusX`/`focusY` (px desde el centro, y hacia arriba): la lupa de la home. @default 1 */
    zoom?: number
    focusX?: number
    focusY?: number
    /** Tiene el foco en la capa semántica: se dibuja el anillo. @default false */
    focused?: boolean
    /** Click en la card: abre el caso. Sin él, la card no se puede clickear. */
    onopen?: () => void
  }

  let { project, index, cx, y, cardWidth, cardHeight, frame = 0, opacity = 1, compact = false, playing = false, zoom = 1, focusX = 0, focusY = 0, focused = false, onopen }: Props = $props()

  const cy = $derived(y - cardHeight / 2)
  // En desarrollo, el banco de pruebas puede cambiar los casos por colores (`$lib/lab`).
  const testing = $derived(import.meta.env.DEV && !!lab?.colorCases)
  const preview = $derived(testing ? { ...project.preview, src: testPreview(index), fit: 'cover' as const, video: undefined } : project.preview)
  const tone = $derived(caseTone(project.id))
  const background = $derived({ paper: PALETTE.paper, deep: PALETTE.brandDeep, client: tone.color }[preview.background ?? 'paper'])
  const layout = $derived(caseCardLayout(cardWidth, cardHeight, frame, compact))
  const mediaY = $derived(y - layout.media.top - layout.media.height / 2)

  /** El video se monta la primera vez que corre, si está, y queda en pausa en su cuadro. */
  let started = $state(false)
  $effect(() => {
    if (!playing || started || !preview.video) return
    let live = true
    void hasVideo(preview.video).then((found) => {
      if (live && found) started = true
    })
    return () => (live = false)
  })

  // ── Franja ─────────────────────────────────────────────────────
  // En escritorio, la ficha y el texto en una fila centrada como bloque; en un
  // teléfono, la ficha arriba y el texto centrado debajo.
  let nameSize = $state({ width: 0, height: 0 })
  let lineSize = $state({ width: 0, height: 0 })

  const mark = $derived(compact ? CASE_FRAME.compactMark : CASE_FRAME.mark)
  const gap = $derived(compact ? CASE_FRAME.compactMarkGap : CASE_FRAME.markGap)
  const textHeight = $derived(nameSize.height + CASE_FRAME.textGap + lineSize.height)
  const textWidth = $derived(Math.max(nameSize.width, lineSize.width))
  const bandY = $derived(y - layout.band.center)
  const place = $derived.by(() => {
    if (compact) {
      const top = bandY + (mark + gap + textHeight) / 2
      return { markX: cx, markY: top - mark / 2, textX: cx, textY: top - mark - gap }
    }
    const left = cx - (mark + gap + textWidth) / 2
    return { markX: left + mark / 2, markY: bandY, textX: left + mark + gap, textY: bandY + textHeight / 2 }
  })
  const textMax = $derived(Math.max(120, cardWidth - (compact ? 32 : 48 + mark + gap)))
  const anchorX = $derived(compact ? 0.5 : 0)
  const alignment = $derived(compact ? 'center' : 'left')
  const textOpacity = $derived(nameSize.width > 0 && lineSize.width > 0 ? layout.text * opacity : 0)
</script>

{#if focused}
  <!-- Anillo de foco del teclado: un halo de tinta alrededor de la card, como el de los botones. -->
  <Rect
    width={cardWidth + 12}
    height={cardHeight + 12}
    radius={layout.radius + 6}
    color={PALETTE.ink}
    opacity={0.3}
    x={cx}
    y={cy}
    z={-0.001}
  />
{/if}
{#if frame > 0}
  <!-- El marco: el color del cliente. -->
  <Rect width={cardWidth} height={cardHeight} radius={layout.radius} color={tone.color} {opacity} x={cx} y={cy} />
{/if}
{#if frame < 1 && preview.background !== 'client'}
  <!-- Sin marco: borde de 1 px de tinta al 10 %, sin sombra. Sobre el color del cliente se vería como una raya. -->
  <Rect
    width={layout.media.width + FIGURE.strokeWidth * 2}
    height={layout.media.height + FIGURE.strokeWidth * 2}
    radius={FIGURE.radius + FIGURE.strokeWidth}
    color={FIGURE.stroke}
    opacity={0.1 * (1 - frame) * opacity}
    x={cx}
    y={mediaY}
    z={0.0005}
  />
{/if}
<Preview
  src={preview.src}
  width={layout.media.width}
  height={layout.media.height}
  fit={preview.fit}
  align={preview.align}
  {background}
  {zoom}
  {focusX}
  {focusY}
  radius={FIGURE.radius}
  {opacity}
  x={cx}
  y={mediaY}
  z={0.001}
/>
{#if started && preview.video}
  <!-- Encima de la imagen: hasta su primer cuadro no se dibuja. -->
  <Video src={preview.video} width={layout.media.width} height={layout.media.height} {playing} radius={FIGURE.radius} x={cx} y={mediaY} z={0.0015} />
{/if}
{#if frame > 0}
  <CaseMark {project} size={mark} x={place.markX} y={place.markY} z={0.001} opacity={textOpacity} />
  <MeasuredText
    text={project.name}
    fontSize={compact ? CASE_FRAME.compactName : CASE_FRAME.name}
    font={FONT.black}
    color={tone.ink}
    lineHeight={1.25}
    maxWidth={textMax}
    {anchorX}
    {alignment}
    x={place.textX}
    y={place.textY}
    z={0.001}
    opacity={textOpacity}
    onmeasure={(width, height) => (nameSize = { width, height })}
  />
  <MeasuredText
    text={project.line}
    fontSize={compact ? CASE_FRAME.compactLine : CASE_FRAME.line}
    color={tone.ink}
    lineHeight={1.3}
    maxWidth={textMax}
    {anchorX}
    {alignment}
    x={place.textX}
    y={place.textY - nameSize.height - CASE_FRAME.textGap}
    z={0.001}
    opacity={textOpacity}
    onmeasure={(width, height) => (lineSize = { width, height })}
  />
{/if}
{#if onopen}
  <!-- Zona del click: invisible, sobre la card. -->
  <Rect
    width={cardWidth}
    height={cardHeight}
    radius={layout.radius}
    opacity={0}
    x={cx}
    y={cy}
    z={0.002}
    cursor="pointer"
    onclick={(e) => {
      // Un arrastre del deck que termina sobre la card no la abre.
      if (e.delta > 6) return
      onopen()
    }}
  />
{/if}
