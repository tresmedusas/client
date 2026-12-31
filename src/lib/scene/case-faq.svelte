<script lang="ts">
  import { untrack } from 'svelte'
  import { T, useTask, useThrelte } from '@threlte/core'
  import { Spring } from 'essentia-core'
  import { Rect } from 'essentia-primitives'
  import { caseFaq } from '$lib/case-faq.svelte.js'
  import { FAQ_SECTION } from '$lib/case-sections.js'
  import type { CaseQuestion } from '$lib/cases.js'
  import { PARAGRAPH_TAIL_MIN, bindTail } from '$lib/line-breaks.js'
  import { FONT, PALETTE } from '$lib/tokens.js'
  import { ENTRANCE_LOOK as ENTER, blockAt, headTimeline } from './entrance.js'
  import { useEntrance } from './entrance.svelte.js'
  import { NAV_SPACE, SCENE_BOTTOM, stack } from './layout.js'
  import MeasuredText from './measured-text.svelte'
  import SectionHead from './section-head.svelte'

  /**
   * Las preguntas de un caso, alineadas a la izquierda (pedido del usuario,
   * 2026-12-30; DESIGN.md §6): en escritorio, el título de un lado y las
   * preguntas del otro; en un teléfono, una debajo del otro. Son filas
   * separadas por líneas finas que se abren con un click (acá) o con el
   * teclado (en la capa semántica); las dos comparten el estado en
   * `case-faq.svelte.ts`. El alto de cada fila lo lleva un `Spring`, que
   * corre solo mientras algo se abre o se cierra.
   */
  interface Props {
    /** El caso: de quién son las preguntas abiertas. */
    id: string
    faq: readonly CaseQuestion[]
    width: number
    viewportHeight: number
    compact: boolean
    motion: boolean
    onmeasure: (height: number) => void
  }

  let { id, faq, width, viewportHeight, compact, motion, onmeasure }: Props = $props()

  const FAQ_LOOK = {
    /** Rapidez del resorte que abre y cierra una fila (rad/s). */
    stiffness: 17,
    /** El signo: largo y grosor de sus trazos (px). */
    sign: 14,
    signWidth: 1.5,
    lineOpacity: 0.12,
    /** Desde cuánto de abierta se lee la respuesta: antes, la fila todavía no le hizo lugar. */
    answerFrom: 0.35,
  } as const
  const { invalidate } = useThrelte()

  const GUTTER = 96
  const rowWidth = $derived(compact ? width : Math.round((width - GUTTER) * 0.6))
  const left = $derived(width - rowWidth)
  const headWidth = $derived(compact ? width : left - GUTTER)
  const pad = $derived(compact ? 20 : 26)
  /** Lo que se le deja al signo. */
  const SIDE = 48
  const signX = $derived(width - FAQ_LOOK.sign / 2 - 2)

  let headHeight = $state(0)
  // El caso no cambia con la página montada: las listas se fijan al montar.
  let questionHeights = $state(untrack(() => faq.map(() => 0)))
  let answerHeights = $state(untrack(() => faq.map(() => 0)))
  const measured = $derived(headHeight > 0 && [questionHeights, answerHeights].every((list) => list.every((h) => h > 0)))

  // ── Apertura ───────────────────────────────────────────────────
  const springs = untrack(() =>
    faq.map((_, i) => new Spring({ stiffness: FAQ_LOOK.stiffness, precision: 0.001 }).set(caseFaq.isOpen(id, i) ? 1 : 0)),
  )
  /** Cuánto se abrió cada fila (0 a 1). */
  let opened = $state(springs.map((spring) => spring.value))
  let moving = $state(false)

  $effect(() => {
    springs.forEach((spring, i) => {
      const target = caseFaq.isOpen(id, i) ? 1 : 0
      if (spring.target === target) return
      if (motion) {
        spring.target = target
        moving = true
        invalidate()
      } else {
        spring.set(target)
        opened[i] = target
      }
    })
  })

  useTask(
    (delta) => {
      const dt = Math.min(delta, 1 / 20)
      springs.forEach((spring, i) => (opened[i] = spring.step(dt)))
      if (springs.every((spring) => spring.settled)) moving = false
    },
    { running: () => moving },
  )

  // ── Medidas ────────────────────────────────────────────────────
  /** En escritorio, la primera línea cae a la altura de la mayúscula del título. */
  const rowsTop = $derived(compact ? headHeight + 28 : 0)
  const closed = (i: number) => (questionHeights[i] ?? 0) + pad * 2
  /** De la pregunta a la respuesta: menos que el aire de la fila, que ya las separa. */
  const answerTop = (i: number) => closed(i) - pad * 0.55
  const rowHeights = $derived(faq.map((_, i) => closed(i) + (opened[i] ?? 0) * ((answerHeights[i] ?? 0) + pad * 0.45)))
  const layout = $derived(stack(rowHeights, 0))
  const height = $derived(Math.max(headHeight, rowsTop + layout.total))
  /**
   * La escena ocupa siempre su área, así al abrir una pregunta el título no se
   * mueve: el bloque arranca donde queda centrado con una abierta, y crece
   * hacia abajo.
   */
  const area = $derived(viewportHeight - NAV_SPACE - SCENE_BOTTOM)
  const resting = $derived(rowsTop + faq.reduce((sum, _, i) => sum + closed(i), 0) + Math.max(...answerHeights) + pad * 0.45)
  const offset = $derived(Math.max(0, (area - resting) / 2))

  $effect(() => {
    if (measured) onmeasure(Math.max(area, offset + height))
  })

  // ── Entrada (DESIGN.md §5) ─────────────────────────────────────
  const entrance = useEntrance()
  const next = headTimeline(FAQ_SECTION).words[1] ?? ENTER.start
  const rowIn = (i: number) => (measured ? entrance.at(blockAt(next, i), ENTER.duration) : 0)
  const answerOpacity = (open: number) => Math.max(0, (open - FAQ_LOOK.answerFrom) / (1 - FAQ_LOOK.answerFrom))
</script>

{#snippet line(k: number)}
  <!-- Se abre desde la izquierda. -->
  <Rect width={Math.max(1, rowWidth * k)} height={1} radius={0} color={PALETTE.ink} opacity={FAQ_LOOK.lineOpacity * k} x={left + (rowWidth * k) / 2} />
{/snippet}

<T.Group position.y={-offset}>
  <SectionHead section={FAQ_SECTION} width={headWidth} {compact} onmeasure={(h) => (headHeight = h)} />

  {#each faq as item, i (item.question)}
    {@const k = rowIn(i)}
    {@const open = opened[i] ?? 0}
    {@const top = rowsTop + (layout.tops[i] ?? 0)}
    {@const rowHeight = rowHeights[i] ?? 0}
    {@const rise = (1 - k) * ENTER.rise}
    <!-- Cada fila va sobre papel y por delante de la anterior: al cerrarse, tapa la respuesta que se va. -->
    <T.Group position.y={-top - rise} position.z={i * 0.01}>
      {#if moving}
        <Rect width={rowWidth} height={rowHeight} radius={0} color={PALETTE.paper} x={left + rowWidth / 2} y={-rowHeight / 2} z={-0.002} />
      {/if}
      {#if caseFaq.isFocused(id, i)}
        <!-- Anillo de foco del teclado: un halo de tinta, como el de los botones. -->
        <Rect width={rowWidth + (compact ? 8 : 24)} height={rowHeight - 12} radius={12} color={PALETTE.ink} opacity={0.06} x={left + rowWidth / 2} y={-rowHeight / 2} z={-0.001} />
      {/if}
      {@render line(k)}
      <MeasuredText
        text={item.question}
        fontSize={compact ? 17 : 20}
        color={PALETTE.ink}
        font={FONT.bold}
        lineHeight={1.35}
        maxWidth={rowWidth - SIDE}
        x={left}
        y={-pad}
        opacity={k}
        onmeasure={(_, h) => (questionHeights[i] = h)}
      />
      <!-- El signo: el trazo vertical gira hasta quedar sobre el otro, y el más pasa a menos. -->
      <T.Group position.x={signX} position.y={-closed(i) / 2}>
        <Rect width={FAQ_LOOK.sign} height={FAQ_LOOK.signWidth} radius={0} softness={0.5} color={PALETTE.ink} opacity={k} />
        <T.Group rotation.z={(1 - open) * (Math.PI / 2)}>
          <Rect width={FAQ_LOOK.sign} height={FAQ_LOOK.signWidth} radius={0} softness={0.5} color={PALETTE.ink} opacity={k} />
        </T.Group>
      </T.Group>
      <MeasuredText
        text={bindTail(item.answer, PARAGRAPH_TAIL_MIN)}
        fontSize={compact ? 16 : 17}
        color={PALETTE.muted}
        lineHeight={1.6}
        maxWidth={Math.min(rowWidth - SIDE, 560)}
        x={left}
        y={-answerTop(i)}
        opacity={k * answerOpacity(open)}
        onmeasure={(_, h) => (answerHeights[i] = h)}
      />
      <Rect
        width={rowWidth}
        height={closed(i)}
        opacity={0}
        x={left + rowWidth / 2}
        y={-closed(i) / 2}
        z={0.002}
        cursor="pointer"
        onclick={(e) => {
          // Un arrastre del deck que termina sobre la fila no la abre.
          if (e.delta > 6) return
          caseFaq.toggle(id, i)
        }}
      />
    </T.Group>
  {/each}

  {#if measured}
    <!-- El cierre de la lista: también tapa la última respuesta cuando se va. -->
    {@const last = faq.length}
    <T.Group position.y={-rowsTop - layout.total} position.z={last * 0.01}>
      {#if moving}
        <Rect width={rowWidth} height={(answerHeights[last - 1] ?? 0) + pad} radius={0} color={PALETTE.paper} x={left + rowWidth / 2} y={-((answerHeights[last - 1] ?? 0) + pad) / 2} z={-0.002} />
      {/if}
      {@render line(rowIn(last))}
    </T.Group>
  {/if}
</T.Group>
