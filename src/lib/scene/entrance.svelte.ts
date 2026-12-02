import { getContext, setContext } from 'svelte'
import { entered } from './entrance.js'

const KEY = Symbol('entrance')

/**
 * El reloj de la entrada de una escena (ver `entrance.ts`). Lo crea
 * `scene-slot.svelte`, que lo arranca cuando la escena entra a la ventana y
 * lo avanza con un `useTask` que corre solo mientras `running`: la entrada
 * suma ~1 s de frames por escena, una vez, y después la escena vuelve a
 * reposo. El contenido lo lee con `useEntrance()`.
 */
export class Entrance {
  /** Segundos desde que arrancó. */
  time = $state(0)
  started = $state(false)
  /** Ya entró todo, o no hay movimiento: todo queda en su lugar. */
  done = $state(false)
  /** Hasta dónde corre el reloj: el elemento que termina último. No es estado: lo anotan los que leen. */
  private _end = 0

  get running(): boolean {
    return this.started && !this.done
  }

  start(): void {
    this.started = true
  }

  /** Todo en su lugar, sin animar (movimiento reducido, o una escena sin entrada). */
  finish(): void {
    this.started = true
    this.done = true
  }

  advance(delta: number): void {
    this.time += delta
    if (this.time >= this._end) this.done = true
  }

  /** Cuánto entró (0 a 1) un elemento que arranca en `delay` y tarda `duration`. */
  at(delay: number, duration: number): number {
    this._end = Math.max(this._end, delay + duration)
    if (this.done) return 1
    if (!this.started) return 0
    return entered(this.time, delay, duration)
  }
}

/** Fuera de una escena (o en una sin entrada), todo está en su lugar. */
const SETTLED = new Entrance()
SETTLED.finish()

export function provideEntrance(entrance: Entrance): void {
  setContext(KEY, entrance)
}

export function useEntrance(): Entrance {
  return getContext<Entrance | undefined>(KEY) ?? SETTLED
}
