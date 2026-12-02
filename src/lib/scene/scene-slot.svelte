<script lang="ts">
  import { untrack, type Snippet } from 'svelte'
  import { T, useTask, useThrelte } from '@threlte/core'
  import type { Deck } from './deck.svelte.js'
  import { sceneFrame, type SceneFrame } from './deck-logic.js'
  import { shouldEnter } from './entrance.js'
  import { Entrance, provideEntrance } from './entrance.svelte.js'
  import { NAV_SPACE, SCENE_BOTTOM } from './layout.js'

  /**
   * Una escena del deck. Ubica su contenido en la ventana (centrado bajo la
   * navbar, o arriba con scroll interno si no entra) y lo corre lo que diga el
   * deck: la escena que viene sube desde abajo y la que se va sale por arriba.
   * El contenido recibe el corrimiento en escenas (`d`) para su propio parallax.
   *
   * Con `track`, la escena tiene además un recorrido horizontal (la fila de
   * casos del showcase): el deck lo scrollea como parte del scroll interno,
   * después del vertical, pero el contenido no sube: lo recibe como `slide`
   * y lo corre hacia la izquierda. («Cómo trabajamos» usa el mismo
   * recorrido para mover su figura con la escena quieta.)
   *
   * La escena lleva el reloj de la entrada de su contenido (`entrance.ts`):
   * arranca una sola vez, cuando la escena entra a la ventana, y el contenido
   * lo lee con `useEntrance()`.
   */
  interface Props {
    i: number
    deck: Deck
    /** Ancho de la columna. */
    width: number
    viewportHeight: number
    /** Alto del contenido medido; 0 hasta medir (la escena no se dibuja). */
    height: number
    /** Recorrido horizontal (px) que se scrollea después del vertical. @default 0 */
    track?: number
    /** El movimiento está permitido: sin él, el contenido ya está en su lugar. */
    motion: boolean
    /** El contenido entra al llegar (`entrance.ts`). Contacto tiene su propia llegada. @default true */
    entrance?: boolean
    /**
     * `d`: corrimiento en escenas (0 = en pantalla); `frame`: dónde quedó el
     * contenido; `slide`: cuánto del recorrido horizontal va (0 a `track`);
     * `rise`: cuánto subió con el scroll interno (0 a `frame.overflow`).
     */
    children: Snippet<[number, SceneFrame, number, number]>
  }

  let { i, deck, width, viewportHeight, height, track = 0, motion, entrance = true, children }: Props = $props()

  const d = $derived(deck.position - i)
  const frame = $derived(sceneFrame(height, viewportHeight, NAV_SPACE, SCENE_BOTTOM))

  $effect(() => {
    if (height <= 0) return
    const { top, overflow } = frame
    // El recorrido horizontal suma scroll interno y alto por igual: para el
    // deck, el borde de abajo de la escena en pantalla queda donde está.
    const extra = Math.max(0, track)
    untrack(() => deck.setFrame(i, top, height + extra, overflow + extra))
  })

  const { invalidate } = useThrelte()
  const arrival = new Entrance()
  provideEntrance(arrival)

  /**
   * `motion` también se apaga con la pestaña oculta: una página abierta en
   * segundo plano espera a verse para que su contenido entre. Solo el
   * movimiento reducido deja todo en su lugar sin animar.
   */
  const hidden = () => document.visibilityState === 'hidden'

  // Arranca una sola vez, con la escena medida (se dibuja) y adentro de la ventana.
  $effect(() => {
    if (arrival.started || height <= 0) return
    if (!entrance || (!motion && !hidden())) arrival.finish()
    else if (motion && shouldEnter(d)) arrival.start()
    else return
    // La escena se redibuja a demanda: sin un frame, el reloj no arranca.
    invalidate()
  })
  // Si el movimiento reducido se enciende a mitad de camino, todo va a su lugar.
  $effect(() => {
    if (!motion && arrival.running && !hidden()) arrival.finish()
  })
  useTask((delta) => arrival.advance(delta), { running: () => arrival.running })

  /** El scroll interno: primero el vertical (lo que no entra), después el horizontal. */
  const rise = $derived(Math.min(deck.innerOf(i), frame.overflow))
  const slide = $derived(Math.max(0, deck.innerOf(i) - frame.overflow))
</script>

<!-- Fuera de pantalla no se dibuja: con |d| ≥ 1 la escena ya salió (el parallax solo la aleja más). -->
<T.Group
  position.x={-width / 2}
  position.y={viewportHeight / 2 - frame.top + deck.shift(i) + rise}
  visible={height > 0 && Math.abs(d) < 1.6}
>
  {@render children(d, frame, slide, rise)}
</T.Group>
