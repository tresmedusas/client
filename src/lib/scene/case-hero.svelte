<script lang="ts">
  import { T } from '@threlte/core'
  import { useEngine } from 'essentia-core'
  import { Rect } from 'essentia-primitives'
  import { SHOWCASE, caseSection, type Project } from '$lib/content.js'
  import { caseOrigin } from '$lib/case-origin.svelte.js'
  import { caseTone } from '$lib/tokens.js'
  import BackButton from './back-button.svelte'
  import CaseCard from './case-card.svelte'
  import { CASE_HERO, caseHeroLayout, floodBottom } from './case-hero.js'
  import CaseMark from './case-mark.svelte'
  import type { ScreenRect } from './case-transition.js'
  import { ENTRANCE_LOOK as ENTER } from './entrance.js'
  import { useEntrance } from './entrance.svelte.js'
  import { CTA_HEIGHT, NAV_SPACE, SCENE_BOTTOM } from './layout.js'
  import SectionHead from './section-head.svelte'

  /**
   * La portada de un caso (pedido del usuario, 2026-12-30): el color del
   * cliente de lado a lado, desde el borde de arriba de la ventana (detrás de
   * la navbar), con poca información: la marca, el titular en dos tonos y una
   * línea, centrados (DESIGN.md §6). La previsualización sale del color y
   * apoya en el papel. El botón de volver va al costado izquierdo del título
   * (pedido del usuario, 2026-11-26); en un teléfono, donde le sacaría ancho
   * al titular, en el borde de la columna, a la altura de la marca. Entra
   * entera en una ventana (`caseHeroLayout`).
   */
  interface Props {
    project: Project
    width: number
    viewportWidth: number
    viewportHeight: number
    compact: boolean
    /** La y en la ventana (origen en el centro, hacia arriba) del tope del contenido. */
    originY: number
    /** La previsualización no se dibuja: la transición la trae volando. */
    hideCard: boolean
    /** Cuánto llena la ventana el color (la transición, al abrir el caso). */
    flood: number
    /** El video de la previsualización corre. */
    playing: boolean
    focusedHref: string | null
    onmeasure: (height: number) => void
    onnavigate: (href: string) => void
    /** Dónde termina el color, en la ventana. */
    onband: (bottom: number) => void
    /** Dónde está la previsualización en la ventana. */
    onanchor: (rect: ScreenRect) => void
  }

  let { project, width, viewportWidth, viewportHeight, compact, originY, hideCard, flood, playing, focusedHref, onmeasure, onnavigate, onband, onanchor }: Props = $props()

  const engine = useEngine()

  /** Del botón de volver al título. */
  const BACK_GAP = 24

  const section = $derived(caseSection(project))
  const tone = $derived(caseTone(project.id))
  /** Su lugar en el showcase: elige la previsualización de prueba del banco de pruebas. */
  const index = $derived(Math.max(0, SHOWCASE.projects.indexOf(project)))

  let headHeight = $state(0)
  let title = $state<{ width: number; top: number; line: number } | null>(null)
  const measured = $derived(headHeight > 0 && title !== null)

  const layout = $derived(caseHeroLayout(width, headHeight, compact, viewportHeight - NAV_SPACE - SCENE_BOTTOM))
  const cx = $derived(width / 2)

  /** En escritorio, el título deja lugar al botón a cada costado, así sigue centrado. */
  const titleMaxWidth = $derived(compact ? width : width - 2 * (CTA_HEIGHT + BACK_GAP))
  const back = $derived.by(() => {
    if (!title) return null
    if (compact) return { x: CTA_HEIGHT / 2, y: -layout.markY }
    // A la izquierda de la línea más larga del título y centrado en la primera.
    return { x: cx - title.width / 2 - BACK_GAP - CTA_HEIGHT / 2, y: -(layout.headTop + title.top + title.line / 2) }
  })

  // La marca entra en bloque, antes que el titular (DESIGN.md §5).
  const entrance = useEntrance()
  const markIn = $derived(entrance.at(0, ENTER.duration))

  /**
   * El color sigue una ventana más arriba (también detrás de la barra de
   * estado de un iPhone, y al estirar la página más allá del principio).
   */
  const bandTop = $derived(engine.viewport.height)
  /** El borde de abajo de la ventana entera, desde el tope del contenido y hacia abajo. */
  const windowBottom = $derived(originY + engine.viewport.height - viewportHeight / 2)
  const bandBottom = $derived(floodBottom(layout.bandBottom, windowBottom, flood))

  $effect(() => {
    if (measured) onmeasure(layout.height)
  })

  $effect(() => onband(originY - bandBottom))

  /** La previsualización en la ventana: el destino de la transición «la card se abre». */
  $effect(() => {
    if (measured) onanchor({ x: 0, y: originY - layout.mediaTop - layout.mediaHeight / 2, width: layout.mediaWidth, height: layout.mediaHeight })
  })
</script>

<Rect width={viewportWidth + 2} height={bandTop + bandBottom} radius={0} color={tone.color} x={cx} y={(bandTop - bandBottom) / 2} z={-0.02} />

<CaseMark {project} size={CASE_HERO.mark} x={cx} y={-layout.markY - (1 - markIn) * ENTER.rise} opacity={markIn} />

<T.Group position.y={-layout.headTop}>
  <SectionHead {section} {width} {compact} align="center" {titleMaxWidth} {tone} balance onmeasure={(h) => (headHeight = h)} ontitle={(t) => (title = t)} />
</T.Group>

{#if back}
  <!-- Vuelve a la página de la que se vino: los casos de la home o el showcase. -->
  <BackButton link={caseOrigin.back} x={back.x} y={back.y} focused={focusedHref === caseOrigin.back.href} {onnavigate} />
{/if}

<!-- Recién con el titular medido: antes, el lugar es otro y en un teléfono se bajaría también el archivo de esa proporción. -->
{#if !hideCard && measured}
  <CaseCard {project} {index} {cx} y={-layout.mediaTop} cardWidth={layout.mediaWidth} cardHeight={layout.mediaHeight} {compact} {playing} />
{/if}
