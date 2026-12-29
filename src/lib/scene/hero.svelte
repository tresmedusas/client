<script lang="ts">
  import { untrack } from 'svelte'
  import { useTask } from '@threlte/core'
  import { HERO } from '$lib/content.js'
  import { heroLab } from '$lib/lab/hero-lab.svelte.js'
  import { LOOK as FIGURE_LOOK, figureAt } from './figures/hero.js'
  import { FONT, PALETTE } from '$lib/tokens.js'
  import type { SceneFrame } from './deck-logic.js'
  import { ENTRANCE_LOOK as ENTER, wordsTimeline } from './entrance.js'
  import { useEntrance } from './entrance.svelte.js'
  import { HEADLINE_TIMING, headlineAt, headlineWords, stepOf, widestHeadline, type HeadlineWord } from './headline.js'
  import { HERO_LOOK } from './hero-look.js'
  import HeroFigure from './hero-figure.svelte'
  import { CTA_HEIGHT, NAV_SPACE, SCENE_BOTTOM, TITLE_LINE, flow, heroLayout } from './layout.js'
  import MeasuredText from './measured-text.svelte'
  import PrismCta from './prism-cta.svelte'

  /**
   * Hero: el titular, el botón y, debajo, la figura de lo que nombra el
   * titular, centrados en la columna y en el alto libre, sobre el papel liso.
   * Sin logo ni luz de fondo (pedidos del usuario, 2026-11-24).
   *
   * El titular tiene palabras que rotan (`headline.ts`): el texto fijo va en
   * `muted` y regular, y las palabras que rotan, en `ink` y black. Cada
   * palabra es un texto aparte, acomodado como texto centrado (`flow`); al
   * cambiar una, el resto se corre suave a su nuevo lugar.
   *
   * Al llegar, el titular entra palabra por palabra y la figura después, en
   * bloque (`entrance.ts`); el botón es vidrio y ya está. La rotación espera
   * a que termine la entrada.
   */
  interface Props {
    width: number
    viewportHeight: number
    /** Lo que sigue de ventana detrás de la barra del navegador: hasta ahí llega la figura. @default 0 */
    insetBottom?: number
    compact: boolean
    /** Corrimiento de la escena (0 = en pantalla). */
    d: number
    /** No se usa: el hero ocupa toda la ventana. */
    frame?: SceneFrame
    focusedHref: string | null
    /** El movimiento continuo (las palabras que rotan, la figura y el botón) está permitido. @default true */
    motion?: boolean
    onmeasure: (height: number) => void
    onnavigate: (href: string) => void
  }

  let { width, viewportHeight, insetBottom = 0, compact, d, focusedHref, motion = true, onmeasure, onnavigate }: Props = $props()

  const H = HERO.headline

  // En desarrollo, el banco de pruebas ajusta estos valores en vivo (`$lib/lab`).
  const look = $derived(heroLab?.look ?? HERO_LOOK)
  const figureLook = $derived(heroLab?.figure ?? FIGURE_LOOK)
  const timing = $derived(heroLab?.timing ?? HEADLINE_TIMING)

  // Reloj del botón: corre solo con el hero a la vista.
  let time = $state(0)
  // Reloj de la rotación del titular y de la figura: arranca cuando terminó la entrada.
  let rotation = $state(0)
  const entrance = useEntrance()

  // Banco de pruebas: «Siguiente combinación» adelanta el reloj al próximo paso.
  let skipped = heroLab?.skips ?? 0
  $effect(() => {
    const skips = heroLab?.skips ?? 0
    if (skips === skipped) return
    skipped = skips
    untrack(() => {
      const step = stepOf(timing)
      rotation = (Math.floor(rotation / step) + 1) * step
    })
  })

  // ── Titular ──────────────────────────────────────────────────────
  // Con movimiento reducido, quieto en la primera combinación.
  const now = $derived<HeadlineWord[]>(motion ? headlineAt(H, rotation, timing) : headlineWords(H))
  // Las palabras cambian de texto cada tanto, la opacidad en cada frame: por
  // separado, para que el texto no se vuelva a maquetar en cada frame.
  const signature = $derived(now.map((w) => w.text).join(' '))
  const words = $derived.by(() => {
    void signature
    return untrack(() => now.map(({ key, text, accent, breakBefore }) => ({ key, text, accent, breakBefore })))
  })
  const opacity = $derived(Object.fromEntries(now.map((w) => [w.key, w.opacity])))
  /** Ancho medido de cada palabra, por su `key`. */
  let widths = $state<Record<string, number>>({})
  const ready = $derived(words.every((w) => widths[w.key] !== undefined))

  let titleHeight = $state(0)
  let ctaWidth = $state(0)
  const layout = $derived(
    heroLayout(width, viewportHeight, compact, widestHeadline(H), titleHeight || undefined, look, 1 / figureLook.height, insetBottom),
  )
  /** Entre líneas, y entre palabras (el espacio de Lato, con el interletrado). */
  const lineStep = $derived(layout.titleSize * TITLE_LINE)
  const space = $derived(layout.titleSize * look.wordSpace)

  /**
   * Dónde va cada palabra: en escritorio, una línea por cada corte del
   * titular; en una columna, todo seguido. Cada tramo se acomoda centrado y
   * se parte si no entra. x: borde izquierdo en la columna; y: fila.
   */
  const target = $derived.by(() => {
    const groups: (typeof words)[] = []
    for (const w of words) {
      if (groups.length === 0 || (w.breakBefore && !compact)) groups.push([])
      groups.at(-1)!.push(w)
    }
    const left = width / 2 - layout.textWidth / 2
    const at: Record<string, { x: number; row: number }> = {}
    let rows = 0
    for (const group of groups) {
      const f = flow(
        group.map((w) => widths[w.key] ?? 0),
        layout.textWidth,
        space,
        'center',
      )
      group.forEach((w, i) => (at[w.key] = { x: left + f.x[i]!, row: rows + f.row[i]! }))
      rows += f.rows
    }
    return { at, rows }
  })

  $effect(() => {
    if (ready) titleHeight = (target.rows - 1) * lineStep + layout.titleSize
  })

  // Lo que se ve: cada palabra (y el alto del titular) se acerca a su lugar.
  let shown = $state<Record<string, { x: number; row: number }>>({})
  let shownHeight = $state(0)
  function settle(delta: number) {
    const k = ready && motion ? 1 - Math.exp(-delta * look.ease) : 1
    const next: Record<string, { x: number; row: number }> = {}
    for (const [key, to] of Object.entries(target.at)) {
      const from = shown[key] ?? to
      next[key] = { x: from.x + (to.x - from.x) * k, row: from.row + (to.row - from.row) * k }
    }
    shown = next
    shownHeight = shownHeight === 0 ? titleHeight : shownHeight + (titleHeight - shownHeight) * k
  }
  useTask(
    (delta) => {
      // El banco de pruebas puede frenar la rotación para mirar una combinación.
      if (!heroLab?.paused) {
        time += delta
        if (entrance.done) rotation += delta
      }
      settle(delta)
    },
    { running: () => motion && Math.abs(d) < 1 },
  )
  // Sin movimiento (o fuera de la vista), todo va directo a su lugar.
  $effect(() => {
    if (!(motion && Math.abs(d) < 1)) {
      void target
      void titleHeight
      untrack(() => settle(1))
    }
  })

  // La escena ocupa toda la ventana (el slot la deja a `NAV_SPACE` del borde, bajo la navbar).
  const titleY = $derived(-(layout.textTop - NAV_SPACE))
  const ctaY = $derived(titleY - (shownHeight || layout.titleSize * TITLE_LINE) - layout.gap)

  // ── Figura ───────────────────────────────────────────────────────
  // Sigue al titular: cambia cuando cambia «qué construimos».
  const figure = $derived(motion ? figureAt(H, rotation, timing, figureLook.wipe) : { from: 0, to: 0, p: 1 })
  // La entrada: cada palabra en su orden de lectura, y la figura cuando la última va por la mitad.
  const enterTimes = $derived(wordsTimeline(words.length))
  const wordIn = (i: number) => entrance.at(enterTimes.words[i] ?? 0, ENTER.wordDuration)
  const figureIn = $derived(entrance.at(enterTimes.after, ENTER.duration))

  const figureY = $derived(ctaY - CTA_HEIGHT - layout.figureGap - layout.figureHeight / 2)

  $effect(() => {
    if (ready && ctaWidth > 0) onmeasure(viewportHeight - NAV_SPACE - SCENE_BOTTOM)
  })
</script>

{#each words as w, i (w.key)}
  {@const at = shown[w.key] ?? target.at[w.key]}
  {@const k = wordIn(i)}
  <MeasuredText
    text={w.text}
    fontSize={layout.titleSize}
    font={w.accent ? FONT.black : FONT.regular}
    color={w.accent ? PALETTE.ink : PALETTE.muted}
    lineHeight={TITLE_LINE}
    letterSpacing={-layout.titleSize * look.tracking}
    x={at?.x ?? 0}
    y={titleY - (at?.row ?? 0) * lineStep - (1 - k) * ENTER.wordRise}
    opacity={ready ? (opacity[w.key] ?? 1) * k : 0}
    onmeasure={(wd) => (widths[w.key] = wd)}
  />
{/each}
{#if layout.figureWidth > 0}
  <HeroFigure
    from={figure.from}
    to={figure.to}
    p={figure.p}
    width={layout.figureWidth}
    height={layout.figureHeight}
    x={width / 2}
    y={figureY - (1 - figureIn) * ENTER.rise}
    opacity={ready ? figureIn : 0}
    look={figureLook}
  />
{/if}
<PrismCta
  link={HERO.primary}
  x={width / 2 - ctaWidth / 2}
  y={ctaY}
  {time}
  focused={focusedHref === HERO.primary.href}
  {motion}
  onmeasure={(w) => (ctaWidth = w)}
  {onnavigate}
/>
