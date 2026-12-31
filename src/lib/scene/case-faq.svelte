<script lang="ts">
  import { untrack } from 'svelte'
  import { T, useTask, useThrelte } from '@threlte/core'
  import { Spring } from 'essentia-core'
  import { Rect } from 'essentia-primitives'
  import { caseFaq } from '$lib/case-faq.svelte.js'
  import { FAQ_SECTION } from '$lib/case-sections.js'
  import type { CaseBody } from '$lib/cases.js'
  import { PARAGRAPH_TAIL_MIN, bindTail } from '$lib/line-breaks.js'
  import { FONT, PALETTE } from '$lib/tokens.js'
  import { blockEntrance } from './block-entrance.svelte.js'
  import { CASE_BODY_LOOK, answerOpacity, reached, type BlockView } from './case-body.js'
  import { ENTRANCE_LOOK as ENTER, blockAt } from './entrance.js'
  import { stack } from './layout.js'
  import MeasuredText from './measured-text.svelte'
  import SectionHead from './section-head.svelte'

  /**
   * Las preguntas de un caso: filas separadas por líneas finas, que se abren
   * con un click (acá) o con el teclado (en la capa semántica); las dos comparten
   * el estado en `case-faq.svelte.ts`. El alto de cada fila lo lleva un
   * `Spring`, que corre solo mientras algo se abre o se cierra, y el bloque
   * informa su alto en cada paso.
   */
  interface Props {
    /** El caso: de quién son las preguntas abiertas. */
    id: string
    body: CaseBody
    width: number
    compact: boolean
    motion: boolean
    /** El bloque está cerca de la ventana: si no, no se dibuja y su reloj no corre. */
    visible: boolean
    /** Qué parte del bloque muestra la ventana. */
    view: BlockView
    onmeasure: (height: number) => void
    /** El foco del teclado llegó a una fila: dónde está, desde el tope del bloque, para traerla a la vista. */
    onreveal: (top: number, height: number) => void
  }

  let { id, body, width, compact, motion, visible, view, onmeasure, onreveal }: Props = $props()

  const LOOK = CASE_BODY_LOOK.faq
  const { invalidate } = useThrelte()

  const rowWidth = $derived(Math.min(width, LOOK.width))
  const left = $derived((width - rowWidth) / 2)
  const pad = $derived(compact ? LOOK.compactPad : LOOK.pad)
  const side = $derived(compact ? LOOK.compactSide : LOOK.side)
  const signX = $derived(left + rowWidth - LOOK.sign / 2 - (compact ? 4 : 8))

  let headHeight = $state(0)
  // El caso no cambia con la página montada: las listas se fijan al montar.
  let questionHeights = $state(untrack(() => body.faq.map(() => 0)))
  let answerHeights = $state(untrack(() => body.faq.map(() => 0)))
  const measured = $derived(headHeight > 0 && [questionHeights, answerHeights].every((list) => list.every((h) => h > 0)))

  // ── Apertura ───────────────────────────────────────────────────
  const springs = untrack(() =>
    body.faq.map((_, i) => new Spring({ stiffness: LOOK.stiffness, precision: 0.001 }).set(caseFaq.isOpen(id, i) ? 1 : 0)),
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
  const rowsTop = $derived(headHeight + (compact ? LOOK.compactHeadGap : LOOK.headGap))
  const closed = (i: number) => (questionHeights[i] ?? 0) + pad * 2
  /** De la pregunta a la respuesta: menos que el aire de la fila, que ya las separa. */
  const answerTop = (i: number) => closed(i) - pad * 0.55
  const rowHeights = $derived(body.faq.map((_, i) => closed(i) + (opened[i] ?? 0) * ((answerHeights[i] ?? 0) + pad * 0.45)))
  const layout = $derived(stack(rowHeights, 0))
  const height = $derived(rowsTop + layout.total)

  $effect(() => {
    if (measured) onmeasure(height)
  })

  const focused = $derived(body.faq.findIndex((_, i) => caseFaq.isFocused(id, i)))
  /** Abierta entera: al abrirla con el teclado, la respuesta también queda a la vista. */
  const focusedOpen = $derived(focused >= 0 && caseFaq.isOpen(id, focused))
  // Solo con valores derivados: los props cambian en cada paso del scroll, y pedirlo de nuevo lo haría seguir de largo.
  $effect(() => {
    if (focused < 0 || !measured) return
    const open = focusedOpen
    untrack(() => onreveal(rowsTop + (layout.tops[focused] ?? 0), closed(focused) + (open ? (answerHeights[focused] ?? 0) + pad : 0)))
  })

  // ── Entrada (DESIGN.md §5) ─────────────────────────────────────
  const entrance = blockEntrance(() => ({ ready: measured && visible && reached(view, 0), visible, motion }))
  const rowIn = (i: number) => entrance.at(blockAt(CASE_BODY_LOOK.contentAt, i * 0.6), ENTER.duration)
</script>

{#snippet line(y: number, k: number, z: number)}
  <Rect width={Math.max(1, rowWidth * k)} height={1} radius={0} color={PALETTE.ink} opacity={CASE_BODY_LOOK.lineOpacity * k} x={width / 2} {y} {z} />
{/snippet}

<T.Group {visible}>
  <SectionHead section={FAQ_SECTION} {width} {compact} align="center" balance onmeasure={(h) => (headHeight = h)} />

  {#each body.faq as item, i (item.question)}
    {@const k = measured ? rowIn(i) : 0}
    {@const open = opened[i] ?? 0}
    {@const top = rowsTop + (layout.tops[i] ?? 0)}
    {@const rowHeight = rowHeights[i] ?? 0}
    {@const rise = (1 - k) * ENTER.rise}
    <!-- Cada fila va sobre papel y por delante de la anterior: al cerrarse, tapa la respuesta que se va. -->
    <T.Group position.y={-top - rise} position.z={i * 0.01}>
      {#if moving}
        <Rect width={rowWidth} height={rowHeight} radius={0} color={PALETTE.paper} x={width / 2} y={-rowHeight / 2} z={-0.002} />
      {/if}
      {#if caseFaq.isFocused(id, i)}
        <!-- Anillo de foco del teclado: un halo de tinta, como el de los botones. -->
        <Rect width={rowWidth + (compact ? 8 : 24)} height={rowHeight - 12} radius={12} color={PALETTE.ink} opacity={0.06} x={width / 2} y={-rowHeight / 2} z={-0.001} />
      {/if}
      {@render line(0, k, 0)}
      <MeasuredText
        text={bindTail(item.question)}
        fontSize={compact ? 17 : 19}
        color={PALETTE.ink}
        font={FONT.bold}
        lineHeight={1.35}
        maxWidth={rowWidth - side * 2}
        alignment="center"
        anchorX={0.5}
        x={width / 2}
        y={-pad}
        opacity={k}
        onmeasure={(_, h) => (questionHeights[i] = h)}
      />
      <!-- El signo: el trazo vertical gira hasta quedar sobre el otro, y el más pasa a menos. -->
      <T.Group position.x={signX} position.y={-closed(i) / 2}>
        <Rect width={LOOK.sign} height={LOOK.signWidth} radius={0} softness={0.5} color={PALETTE.ink} opacity={k} />
        <T.Group rotation.z={(1 - open) * (Math.PI / 2)}>
          <Rect width={LOOK.sign} height={LOOK.signWidth} radius={0} softness={0.5} color={PALETTE.ink} opacity={k} />
        </T.Group>
      </T.Group>
      <MeasuredText
        text={bindTail(item.answer, PARAGRAPH_TAIL_MIN)}
        fontSize={compact ? 16 : 17}
        color={PALETTE.muted}
        lineHeight={1.6}
        maxWidth={Math.min(rowWidth, LOOK.answerWidth)}
        alignment="center"
        anchorX={0.5}
        x={width / 2}
        y={-answerTop(i)}
        opacity={k * answerOpacity(open)}
        onmeasure={(_, h) => (answerHeights[i] = h)}
      />
      <Rect
        width={rowWidth}
        height={closed(i)}
        opacity={0}
        x={width / 2}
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
    {@const last = body.faq.length}
    <T.Group position.y={-height} position.z={last * 0.01}>
      {#if moving}
        <Rect width={rowWidth} height={(answerHeights[last - 1] ?? 0) + pad} radius={0} color={PALETTE.paper} x={width / 2} y={-((answerHeights[last - 1] ?? 0) + pad) / 2} z={-0.002} />
      {/if}
      {@render line(0, rowIn(last), 0)}
    </T.Group>
  {/if}
</T.Group>
