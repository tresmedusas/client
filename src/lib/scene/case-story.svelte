<script lang="ts">
  import type { CaseStep } from '$lib/cases.js'
  import { PARAGRAPH_TAIL_MIN, bindTail } from '$lib/line-breaks.js'
  import type { CaseTone } from '$lib/tokens.js'
  import CasePlane from './case-plane.svelte'
  import { STAGE_LOOK, fitMedia, planePose, stageLayout, type PlanePose } from './case-stage.js'
  import { howState, howTrack, stillState, type HowWorkLook } from './how-work-look.js'
  import { NAV_SPACE, SCENE_BOTTOM } from './layout.js'
  import { PHONE_MEDIA, phoneCover, phoneMedia } from './phone.js'
  import StepCaptions from './step-captions.svelte'

  /**
   * La historia de un caso (pedido del usuario, 2026-12-30), quieta como
   * «Cómo trabajamos»: la ventana es del color del cliente y el scroll recorre
   * los pasos, 1:1 y en los dos sentidos. Cada captura es un plano: la que
   * está adelante se va por arriba, volcándose, y la que asomaba detrás avanza
   * a su lugar. A la izquierda (debajo, en un teléfono), el título y el texto
   * del paso y el avance.
   */
  interface Props {
    steps: readonly CaseStep[]
    /** Los tonos del cliente. */
    tone: CaseTone
    width: number
    viewportWidth: number
    viewportHeight: number
    compact: boolean
    /** Corrimiento de la escena (0 = en pantalla): al llegar, los planos vienen desde el fondo. */
    d: number
    /** Cuánto va del recorrido (0 a lo que pide `ontrack`). */
    slide: number
    motion: boolean
    /** La escena está cerca: antes, las imágenes no se piden. */
    near: boolean
    onmeasure: (height: number) => void
    /** El recorrido, en px de scroll. */
    ontrack: (track: number) => void
  }

  let { steps, tone, width, viewportWidth, viewportHeight, compact, d, slide, motion, near, onmeasure, ontrack }: Props = $props()

  // ── Medidas (múltiplos de 8) ───────────────────────────────────
  const THREAD_BOTTOM = 56
  const THREAD_GAP = 32
  const peek = $derived(steps.length > 1 ? (compact ? STAGE_LOOK.compactPeek : STAGE_LOOK.peek) : 0)
  let captionHeight = $state(0)
  /** Del borde de arriba del texto al trazo. */
  const block = $derived(captionHeight + THREAD_GAP)
  const layout = $derived(stageLayout(width, viewportWidth, viewportHeight, compact, block + THREAD_BOTTOM - SCENE_BOTTOM, peek))
  const captionTop = $derived(compact ? viewportHeight - THREAD_BOTTOM - block : layout.media.y - block / 2)
  /** Una distancia desde el borde de arriba de la ventana, en el contenido. */
  const at = (y: number) => NAV_SPACE - y

  const captions = $derived(steps.map(({ title, body }) => ({ title, body: bindTail(body, PARAGRAPH_TAIL_MIN) })))

  // ── Recorrido ──────────────────────────────────────────────────
  const look = STAGE_LOOK.track as HowWorkLook
  const scrolled = $derived(howState(slide, steps.length, viewportHeight, look))
  /** Con movimiento reducido los planos no viajan: se ve el del paso más cercano. */
  const stage = $derived(motion ? scrolled.stage : stillState(scrolled).state.stage)
  const arrive = $derived(motion ? Math.max(0, -d) : 0)

  $effect(() => {
    if (captionHeight === 0) return
    onmeasure(Math.max(1, viewportHeight - NAV_SPACE - SCENE_BOTTOM))
    ontrack(howTrack(steps.length, viewportHeight, look))
  })

  const FULL = { width: 1600, height: 1000 }
  const RADIUS = 16
  const planes = $derived(
    steps.map(({ media }) => {
      const tall = compact ? media.tall : undefined
      const image = media.crop ?? FULL
      return { tall, size: tall ? phoneMedia(width, layout.media.height, 1.6) : fitMedia(image.width / image.height, layout.media) }
    }),
  )
  /**
   * En un teléfono, un plano más ancho que el de adelante asomaría por los
   * costados: espera hundido del todo en el color y aparece al avanzar.
   */
  function poseOf(k: number): PlanePose {
    const { size } = planes[k]!
    const pose = planePose(k, stage, size.height, layout.media.y, peek, arrive)
    if (!compact || k === 0 || size.width <= planes[k - 1]!.size.width + 1) return pose
    const fog = Math.min(1, Math.max(0, k - stage))
    return { ...pose, fog, visible: pose.visible && fog < 1 }
  }
</script>

{#if near && captionHeight > 0}
  {#each steps as { media, title }, k (title)}
    {@const { tall, size } = planes[k]!}
    <CasePlane
      src={tall ? phoneCover(media.src, 0) : media.src}
      crop={tall ? undefined : media.crop}
      cover={tall ? PHONE_MEDIA.tallest : undefined}
      align={tall}
      width={size.width}
      height={size.height}
      radius={media.crop ? (media.crop.radius * size.width) / media.crop.width : RADIUS}
      pose={poseOf(k)}
      stage={tone.color}
      x={layout.media.x}
      y={at(layout.media.y)}
      z={0.01 * (steps.length - k) - 0.01}
    />
  {/each}
{/if}

<StepCaptions
  steps={captions}
  progress={scrolled}
  {motion}
  ready={captionHeight > 0}
  align="left"
  x={0}
  y={at(captionTop)}
  threadY={at(captionTop + block)}
  threadWidth={compact ? 28 : 44}
  titleSize={compact ? 28 : 40}
  titleWidth={layout.text.width}
  bodySize={compact ? 17 : 19}
  bodyWidth={layout.text.width}
  {tone}
  onmeasure={(h) => (captionHeight = h)}
/>
