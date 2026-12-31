<script lang="ts">
  import { untrack } from 'svelte'
  import { useTask } from '@threlte/core'
  import { Glass } from 'essentia-crystal'
  import { Rect } from 'essentia-primitives'
  import { FEATURED, SUCCESS_CASES, caseHref, type Project } from '$lib/content.js'
  import { FIGURE } from '$lib/tokens.js'
  import CaseCard from './case-card.svelte'
  import type { ScreenRect } from './case-transition.js'
  import Cta from './cta.svelte'
  import { CTA_HEIGHT, NAV_SPACE, SCENE_BOTTOM } from './layout.js'
  import SectionHead from './section-head.svelte'
  import { CASES_LOOK, casesWall, cellAt, cellCenter, glassOf, lensSettled, panRange, restLens, stepLens, type Lens, type Point } from './success-cases.js'
  import { casesLab } from '$lib/lab/cases-lab.svelte.js'

  /**
   * Casos de éxito en la home («Lupa», pedido del usuario, 2026-12-02): el
   * título, los casos destacados del showcase (`FEATURED`) a la vista, en cards apaisadas (2 × 2;
   * una columna en un teléfono), sin texto, y debajo «Conocer más trabajos», que lleva al
   * showcase. Cada card tiene un vidrio con su forma, que aparece con el
   * puntero encima (pedido del usuario, 2026-12-02: aparece en la card, no
   * viaja de una a otra) y la agranda hacia donde apunta, sin salirse de
   * ella; al salir el puntero se va, y sin puntero no hay vidrio. Un click
   * abre el caso con la transición del showcase, y al volver la card aterriza
   * en su lugar.
   *
   * El vidrio es un `Glass` a z 1, el nivel de captura del contenido: no suma
   * capturas. El aumento lo hace la previsualización de la card (`zoom` de
   * `Preview`), así el vidrio no refracta de más. Solo se dibujan los vidrios
   * que se ven (dos como mucho, al pasar de una card a otra), y la escena se
   * redibuja solo mientras aparecen, se van o el aumento se mueve.
   *
   * Si las cards no entran en la ventana (ancho mínimo por card, pedido del
   * usuario, 2026-12-02), desbordan a los costados y se arrastran de costado,
   * con inercia, o con la rueda de costado (el swipe de dos dedos de un
   * trackpad) con el puntero encima; el foco del teclado trae a la vista la
   * card que lo tiene.
   */
  interface Props {
    /** Ancho de la columna: las cards se centran en ella, aunque pueden ser más anchas. */
    width: number
    viewportWidth: number
    viewportHeight: number
    compact: boolean
    /** El movimiento está permitido: si no, el vidrio salta de card en card. */
    motion: boolean
    /** Link de la capa semántica con el foco del teclado: el vidrio va a su card, con el anillo. */
    focusedHref: string | null
    /** La y en la ventana (origen en el centro, hacia arriba) del tope del contenido: de ahí sale la transición. */
    originY: number
    onmeasure: (height: number) => void
    /** Click en una card: la transición a la página del caso, desde donde está la card. */
    onopencase: (project: Project, index: number, href: string, from: ScreenRect) => void
    /** El botón «Conocer más trabajos». */
    onnavigate: (href: string) => void
    /** Al volver de un caso: la card sobre la que arranca el vidrio; `null`, la de siempre. */
    startCase: number | null
    /** La card que trae la transición al volver de su caso: no se dibuja, e informa dónde queda (`onanchor`). */
    landingCase: number | null
    onanchor: (rect: ScreenRect) => void
    /** Un arrastre de costado sobre las cards se queda con el gesto: la página no scrollea con él. */
    oncapture: () => void
  }

  let { width, viewportWidth, viewportHeight, compact, motion, focusedHref, originY, onmeasure, onopencase, onnavigate, startCase, landingCase, onanchor, oncapture }: Props = $props()

  /** Los valores: en desarrollo, los del banco de pruebas (`$lib/lab`). */
  const look = $derived(import.meta.env.DEV && casesLab ? casesLab.look : CASES_LOOK)

  const HEAD_GAP = 48
  const count = FEATURED.length

  let headHeight = $state(0)
  /** Alto que queda para las cards entre el encabezado y el botón, en el área de la escena. */
  const available = $derived(viewportHeight - NAV_SPACE - SCENE_BOTTOM - headHeight - HEAD_GAP - look.ctaGap - CTA_HEIGHT)
  const wall = $derived(casesWall(viewportWidth, available, compact, count, look))
  /** Cuánto se pueden correr las cards hacia cada lado (px): 0 si entran en la ventana. */
  const range = $derived(panRange(wall, viewportWidth))
  /** Corrimiento por el arrastre (px, positivo hacia la derecha), y adonde va al soltar. */
  let pan = $state(0)
  let panTarget = 0
  /** Al volver de un caso, su card queda entera a la vista (centrada, hasta donde llega el arrastre) hasta que alguien corre la fila. */
  let returned = untrack(() => startCase)
  let panning = $state(false)
  /** Las cards, centradas en la columna (pueden salir de ella) y corridas por el arrastre, bajo el encabezado. */
  const left = $derived((width - wall.width) / 2 + pan)
  const top = $derived(-(headHeight + HEAD_GAP))

  let ctaWidth = $state(0)

  $effect(() => {
    if (headHeight > 0) onmeasure(-top + wall.height + look.ctaGap + CTA_HEIGHT)
  })

  /** Sin aumento: la card que vuelve de su caso llega sin él, y el aumento entra cuando aterriza. */
  const flat = (l: Lens): Lens => ({ ...l, zooms: l.zooms.map(() => 1) })
  const rest = (w: typeof wall, i: number) => {
    const l = restLens(w, i, count, look)
    return landingCase !== null ? flat(l) : l
  }

  /** Dónde está el puntero sobre la fila (origen arriba a la izquierda, y hacia abajo); `null` sin puntero. */
  let pointer = $state<Point | null>(null)
  /** La card con el vidrio: la del puntero o el foco (al volver de un caso, la suya); -1, ninguna. */
  let active = $state(untrack(() => startCase ?? -1))
  let lens = $state<Lens>(untrack(() => rest(wall, active)))
  /** La card con el foco del teclado: el vidrio, encima, se enciende como un botón con foco. */
  const focusedCase = $derived(FEATURED.findIndex((p) => caseHref(p.id) === focusedHref))
  /** El vidrio todavía se mueve: el reloj corre (y la escena se redibuja) solo mientras tanto. */
  let moving = $state(false)
  // Cambió el tamaño de la fila (o el look del banco de pruebas): el vidrio vuelve quieto a su card.
  $effect(() => {
    const w = wall
    untrack(() => {
      active = Math.min(active, count - 1)
      lens = rest(w, active)
      pointer = null
      if (returned !== null) pan = w.width / 2 - cellCenter(w, returned).x
      pan = panTarget = clampPan(pan)
    })
  })

  // Aterrizó la card que volvía de su caso: el aumento entra.
  $effect(() => {
    if (landingCase === null) untrack(() => (moving = true))
  })

  // La card que vuelve de su caso: dónde queda, para que la transición la traiga.
  $effect(() => {
    if (landingCase !== null && headHeight > 0) onanchor(rectOf(landingCase))
  })

  /** El puntero está sobre las cards. */
  let hovered = false

  // Con el foco del teclado en el link de un caso, el vidrio aparece en su card; al irse el foco (y sin el
  // puntero encima), se va.
  $effect(() => {
    const i = focusedCase
    if (i < 0) {
      untrack(() => {
        if (!hovered && active >= 0) leave()
      })
      return
    }
    untrack(() => {
      active = i
      pointer = cellCenter(wall, i)
      moving = true
      // La card con el foco, a la vista: centrada, hasta donde llega el arrastre.
      glideTo(wall.width / 2 - pointer.x)
    })
  })

  useTask(
    (delta) => {
      const dt = Math.min(delta, 1 / 20)
      if (moving) {
        const next = stepLens(lens, wall, active, pointer, dt, motion, look)
        if (lensSettled(lens, next)) moving = false
        lens = next
      }
      if (panning) {
        pan += (panTarget - pan) * (1 - Math.exp(-dt * PAN_SPEED))
        if (Math.abs(panTarget - pan) < 0.1) {
          pan = panTarget
          panning = false
        }
      }
    },
    { running: () => (moving || panning) && landingCase === null },
  )

  /** Más allá de cada punta, el arrastre sigue con esta resistencia, y al soltar vuelve. */
  const PAN_RESISTANCE = 0.35
  /** Segundos de inercia al soltar: la velocidad del puntero por esto es lo que sigue de largo. */
  const PAN_MOMENTUM = 0.3
  /** Rapidez con que llega adonde va al soltar (1/s). */
  const PAN_SPEED = 9
  /** Px de puntero a partir de los cuales el gesto se decide: de costado es de las cards, si no, de la página. */
  const PAN_SLOP = 6

  const clampPan = (v: number) => Math.max(-range, Math.min(range, v))

  /** Las cards van a `to` (acotado a lo que da el arrastre): con movimiento, de a poco; si no, de una vez. */
  function glideTo(to: number) {
    returned = null
    panTarget = clampPan(to)
    if (motion) panning = panTarget !== pan
    else pan = panTarget
  }

  /** El arrastre en curso: dónde empezó el puntero y las cards, y la velocidad (px/s, suavizada). */
  let drag: { x: number; y: number; from: number; axis: 'x' | 'y' | null; last: number; lastT: number; velocity: number } | null = null
  let dragging = $state(false)

  function dragStart(e: PointerEvent) {
    if (range <= 0 || e.button !== 0) return
    returned = null
    panning = false
    drag = { x: e.clientX, y: e.clientY, from: pan, axis: null, last: e.clientX, lastT: e.timeStamp, velocity: 0 }
  }

  function dragMove(e: PointerEvent) {
    if (!drag) return
    if (drag.axis === null) {
      const dx = Math.abs(e.clientX - drag.x)
      const dy = Math.abs(e.clientY - drag.y)
      if (Math.max(dx, dy) <= PAN_SLOP) return
      drag.axis = dx > dy ? 'x' : 'y'
      if (drag.axis === 'y') {
        drag = null
        return
      }
      dragging = true
      oncapture()
    }
    const dt = (e.timeStamp - drag.lastT) / 1000
    if (dt > 0) drag.velocity = drag.velocity * 0.6 + ((e.clientX - drag.last) / dt) * 0.4
    drag.last = e.clientX
    drag.lastT = e.timeStamp
    const wanted = drag.from + e.clientX - drag.x
    const edge = clampPan(wanted)
    pan = edge + (wanted - edge) * PAN_RESISTANCE
  }

  /**
   * La rueda de costado (el trackpad) corre las cards 1:1, sin resistencia en
   * las puntas: la inercia ya la pone el sistema. La vertical sigue siendo de
   * la página (el deck descarta la de costado en la home).
   */
  function onWheel(e: WheelEvent) {
    if (range <= 0 || drag || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
    // Solo con el puntero sobre las cards (en la ventana, origen en el centro y la y hacia arriba).
    const x = e.clientX - viewportWidth / 2
    const y = viewportHeight / 2 - e.clientY
    const x0 = -width / 2 + left
    const y0 = originY + top
    if (x < x0 || x > x0 + wall.width || y > y0 || y < y0 - wall.height) return
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? viewportWidth : 1
    returned = null
    panning = false
    const from = pan
    pan = panTarget = clampPan(pan - e.deltaX * unit)
    // El puntero queda quieto y las cards pasan por debajo: el vidrio sigue a la que queda bajo él.
    track({ x: (x - x0 - (pan - from)) / wall.width, y: 1 - (y0 - y) / wall.height })
  }

  function dragEnd(e: PointerEvent) {
    if (!drag) return
    const stale = e.timeStamp - drag.lastT > 90
    if (drag.axis === 'x') glideTo(pan + (motion && !stale ? drag.velocity * PAN_MOMENTUM : 0))
    if (!motion) pan = panTarget
    drag = null
    dragging = false
  }

  /** El puntero sobre la fila, a partir del uv del quad que recibe los eventos (y hacia arriba). */
  function track(uv: { x: number; y: number } | undefined) {
    if (!uv) return
    pointer = { x: uv.x * wall.width, y: (1 - uv.y) * wall.height }
    active = cellAt(wall, pointer, count)
    moving = true
  }

  /** El puntero salió de las cards (y no hay foco en ninguna): el vidrio se va. */
  function leave() {
    hovered = false
    if (focusedCase >= 0) return
    active = -1
    pointer = null
    moving = true
  }

  /** Dónde está la card `i` en la ventana. */
  function rectOf(i: number): ScreenRect {
    const c = cellCenter(wall, i)
    return { x: -width / 2 + left + c.x, y: originY + top - c.y, width: wall.cardWidth, height: wall.cardHeight }
  }

  function open(i: number) {
    const project = FEATURED[i]
    if (project) onopencase(project, i, caseHref(project.id), rectOf(i))
  }
</script>

<svelte:window onpointermove={dragMove} onpointerup={dragEnd} onpointercancel={dragEnd} onwheel={onWheel} />

<SectionHead section={SUCCESS_CASES.section} {width} {compact} align="center" onmeasure={(h) => (headHeight = h)} />

{#if headHeight > 0}
  {#each FEATURED as project, i (project.id)}
    {@const c = cellCenter(wall, i)}
    {#if i !== landingCase}
      <!-- Hacia dónde agranda, en px desde el centro de la card (y hacia arriba). -->
      <CaseCard
        {project}
        index={i}
        cx={left + c.x}
        y={top - c.y + wall.cardHeight / 2}
        cardWidth={wall.cardWidth}
        cardHeight={wall.cardHeight}
        zoom={lens.zooms[i]}
        focusX={lens.focus.x - c.x}
        focusY={c.y - lens.focus.y}
        focused={focusedHref === caseHref(project.id)}
      />
    {/if}
  {/each}

  <!-- Los vidrios, uno por card: limpios, con canto y una sombra suave (DESIGN.md §5). Aparece con el puntero encima (sube el material y crece un poco) y se va al salir; solo se dibujan los que se ven. Tapa el anillo de foco de la card, así que con el foco se enciende el canto, como en los botones. -->
  {#each lens.levels as level, i (i)}
    {#if level > 0.002}
      {@const g = glassOf(wall, lens, i, active, compact, look)}
      <Glass
        width={g.width}
        height={g.height}
        radius={FIGURE.radius + (compact ? look.compactPad : look.pad)}
        bevelWidth={look.bevel}
        bevelDepth={look.bevelDepth}
        refraction={look.refraction * level}
        dispersion={0}
        specular={look.specular * level}
        brightness={focusedCase === i ? 0.06 * level : 0}
        rim={(focusedCase === i ? 0.9 : look.rim) * level}
        shadowOpacity={look.shadow * level}
        shadowSpread={look.shadowSpread}
        shadowOffsetY={look.shadowOffset}
        x={left + g.x}
        y={top - g.y}
        z={1}
      />
    {/if}
  {/each}

  <!-- Zona del puntero y del click: invisible, sobre toda la fila. -->
  <Rect
    width={wall.width}
    height={wall.height}
    opacity={0}
    x={left + wall.width / 2}
    y={top - wall.height / 2}
    z={0.003}
    cursor={dragging ? 'grabbing' : 'pointer'}
    onpointermove={(e) => track(e.uv)}
    onpointerenter={() => (hovered = true)}
    onpointerleave={leave}
    onpointerdown={(e) => {
      track(e.uv)
      dragStart(e.nativeEvent as PointerEvent)
    }}
    onclick={(e) => {
      // Un arrastre del deck que termina sobre la fila no abre nada.
      if (e.delta > 6 || !e.uv) return
      open(cellAt(wall, { x: e.uv.x * wall.width, y: (1 - e.uv.y) * wall.height }, count))
    }}
  />

  <!-- El resto de los casos, en el showcase: el botón secundario, como «Conocer nuestros trabajos» de Contacto, centrado bajo las cards. -->
  <Cta
    link={SUCCESS_CASES.more}
    variant="secondary"
    x={(width - ctaWidth) / 2}
    y={top - wall.height - look.ctaGap}
    focused={focusedHref === SUCCESS_CASES.more.href}
    onmeasure={(w) => (ctaWidth = w)}
    {onnavigate}
  />
{/if}
