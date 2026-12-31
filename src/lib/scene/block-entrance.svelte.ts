import { useTask, useThrelte } from '@threlte/core'
import { Entrance, provideEntrance } from './entrance.svelte.js'

/**
 * El reloj de la entrada de un bloque, para una escena más alta que la
 * ventana (la página de un caso): cada bloque entra cuando le toca, no todos
 * al llegar la escena. Es el mismo reloj de `scene-slot.svelte`, así que lo
 * que el bloque tiene adentro (`section-head.svelte`) lo lee con
 * `useEntrance()`. Corre una sola vez y solo mientras el bloque se ve.
 *
 * `state` se lee de forma reactiva: `ready` (medido y adentro de la ventana),
 * `visible` y `motion` (el movimiento está permitido).
 */
export function blockEntrance(state: () => { ready: boolean; visible: boolean; motion: boolean }): Entrance {
  const { invalidate } = useThrelte()
  const entrance = new Entrance()
  provideEntrance(entrance)

  /** `motion` también se apaga con la pestaña oculta: el bloque espera a verse. */
  const hidden = () => document.visibilityState === 'hidden'

  $effect(() => {
    const { ready, motion } = state()
    if (entrance.done) return
    if (!motion && !hidden()) entrance.finish()
    else if (motion && ready && !entrance.started) entrance.start()
    else return
    // La escena se redibuja a demanda: sin un frame, el reloj no arranca.
    invalidate()
  })

  useTask((delta) => entrance.advance(Math.min(delta, 1 / 10)), {
    running: () => entrance.running && state().visible && state().motion,
  })

  return entrance
}
