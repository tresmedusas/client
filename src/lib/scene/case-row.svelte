<script lang="ts">
  import { SHOWCASE, caseHref } from '$lib/content.js'
  import CaseCard from './case-card.svelte'

  /**
   * Los casos en fila, cada uno en su card con el marco del color de su
   * cliente: la misma en el showcase y en la home (pedido del usuario,
   * 2026-12-31). Quien la usa decide su tamaño, dónde va cada card y qué la mueve.
   */
  interface Props {
    /** Centro x de la ventana, en las coordenadas de la columna. */
    cx: number
    /** Borde de arriba de las cards. @default 0 */
    y?: number
    card: { width: number; height: number }
    /** Distancia de cada card al centro (`rowOffsets`). */
    offsets: readonly number[]
    compact: boolean
    /** La card que corre su video; -1, ninguna. */
    playingCase: number
    /** El link con el foco en la capa semántica: la card de ese caso lleva el anillo. */
    focusedHref: string | null
    /** La card que trae la transición al volver de su caso: no se dibuja. */
    landingCase: number | null
    /** La card agrandada bajo el vidrio de la home, cuánto y hacia dónde. */
    lens?: { index: number; zoom: number; focus: { x: number; y: number } }
    /** Click en la card `i`. */
    onopen: (i: number) => void
    /** El puntero sobre la card `i` (px desde su centro, y hacia arriba), o afuera (`null`). */
    onpoint?: (i: number, point: { x: number; y: number } | null) => void
  }

  let { cx, y = 0, card, offsets, compact, playingCase, focusedHref, landingCase, lens, onopen, onpoint }: Props = $props()
</script>

{#each SHOWCASE.projects as project, i (project.id)}
  {@const zoomed = lens?.index === i ? lens : undefined}
  {#if i !== landingCase}
    <CaseCard
      {project}
      index={i}
      cx={cx + offsets[i]!}
      {y}
      cardWidth={card.width}
      cardHeight={card.height}
      frame={1}
      {compact}
      playing={i === playingCase}
      zoom={zoomed?.zoom}
      focusX={zoomed?.focus.x}
      focusY={zoomed?.focus.y}
      focused={focusedHref === caseHref(project.id)}
      onopen={() => onopen(i)}
      onpoint={onpoint && ((point) => onpoint(i, point))}
    />
  {/if}
{/each}
