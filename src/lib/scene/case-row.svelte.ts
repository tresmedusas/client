import { Spring } from 'essentia-core'
import { NO_WHEEL, WHEEL_GAP, lockWheel, rubber, settleVelocity, snapCard, type WheelLock } from './case-row.js'
import { SCROLL_STIFFNESS } from './deck-logic.js'
import { launch, type SideScroll } from './deck.svelte.js'

/** Rapidez (rad/s) con que la fila termina de centrar una card. */
const SETTLE_STIFFNESS = 9
/** Segundos que sigue de largo la velocidad de un arrastre al soltarlo. */
const DRAG_MOMENTUM = 0.25
/** Un dedo quieto más que esto (ms) antes de soltar no tira inercia. */
const RELEASE_STALE = 90
/** Sin eventos de rueda durante esto (s), el gesto terminó y la fila se acomoda. */
const WHEEL_IDLE = 0.12
/**
 * La inercia de un trackpad dura más de un segundo: en cuanto se nota
 * (`FALLS` eventos cada vez más chicos, ya por debajo de `FADE` del mayor), la
 * fila elige su card, contando `GLIDE` eventos más de recorrido, y lo que
 * queda de inercia no la mueve. Un impulso nuevo la vuelve a tomar.
 */
const FALLS = 3
const FADE = 0.7
const GLIDE = 8

/**
 * La fila de «Casos de éxito» de la home: se mueve solo de costado, con la
 * rueda o el arrastre que le pasa el deck (`SideScroll`), y siempre termina
 * con una card centrada. En reposo no hay frames de más: el `useTask` que la
 * avanza corre solo mientras `moving`.
 */
export class CaseRow implements SideScroll {
  /** La card centrada, con decimales mientras se mueve. */
  position = $state(0)
  /** `true` mientras la fila no llegó a su card. */
  moving = $state(false)
  /** `true` mientras un arrastre la lleva. */
  dragging = $state(false)
  /** La card centrada, o a la que va. */
  index = $state(0)
  /** Movimiento reducido: la fila sigue al dedo, pero se acomoda de una vez. */
  instant = false
  /** De una card a la siguiente (px CSS). */
  step = 1

  private readonly _count: number
  private readonly _active: () => boolean
  private readonly _spring = new Spring({ stiffness: SETTLE_STIFFNESS, precision: 0.0002 })
  /** Adónde llevó el gesto a la fila, sin la resistencia de las puntas. */
  private _raw = 0
  /** Dónde estaba la fila al empezar el gesto. */
  private _start = 0
  private _lock: WheelLock = NO_WHEEL
  /** El gesto de rueda en curso; con `settled`, ya eligió su card y lo que llega es inercia. */
  private _wheel: { idle: number; last: number; peak: number; size: number; falls: number; settled: boolean } | null = null
  private _drag: { x: number; from: number; last: number; lastT: number; velocity: number } | null = null

  /** `active`: la escena de la fila está en pantalla, así que un gesto de costado es suyo. */
  constructor(count: number, start: number, active: () => boolean) {
    this._count = count
    this._active = active
    this.goTo(start, true)
  }

  get active(): boolean {
    return this._active()
  }

  /** Centra la card `i`; con `jump` (o con `instant`), sin animar. */
  goTo(i: number, jump = this.instant): void {
    this._drag = null
    this.dragging = false
    this._wheel = null
    this.settle(Math.min(this._count - 1, Math.max(0, i)), jump)
  }

  wheel(dx: number, dy: number, now: number): number {
    const { lock, move } = lockWheel(this._lock, dx, dy, now)
    this._lock = lock
    if (!move) return 0
    if (move.axis === 'y') return move.delta
    this.push(move.delta, now)
    return 0
  }

  /** Un evento de rueda de costado (px, + hacia la card siguiente). */
  private push(delta: number, now: number): void {
    if (this._drag || delta === 0) return
    const size = Math.abs(delta)
    const old = this._wheel && now - this._wheel.last <= WHEEL_GAP ? this._wheel : null
    if (old?.settled && size <= old.size * 1.5 + 2) {
      // Inercia que sobra. `size` guarda la menor: un impulso nuevo se nota contra ella.
      old.size = Math.min(old.size, size)
      old.last = now
      return
    }
    const wheel = old && !old.settled ? old : { idle: 0, last: now, peak: 0, size: 0, falls: 0, settled: false }
    // Arranca de donde se ve la fila, también si venía acomodándose.
    if (wheel !== old) this._raw = this._start = this._spring.value
    if (size < wheel.size) wheel.falls += 1
    else if (size > wheel.size) wheel.falls = 0
    wheel.peak = Math.max(wheel.peak, size)
    wheel.size = size
    wheel.last = now
    wheel.idle = 0
    this._wheel = wheel

    this._raw += delta / this.step
    this._spring.stiffness = SCROLL_STIFFNESS
    this._spring.target = rubber(this._raw, this._count)
    if (this.instant) this._spring.set(this._spring.target)
    this.moving = true
    this.sync()
    if (wheel.falls >= FALLS && size < wheel.peak * FADE) {
      wheel.settled = true
      this.settle(snapCard(this.index, this._start, this._raw + (delta * GLIDE) / this.step, this._count))
    }
  }

  dragStart(x: number, now: number): void {
    this._wheel = null
    this._raw = this._start = this._spring.value
    this._spring.set(this._raw)
    this._drag = { x, from: this._raw, last: x, lastT: now, velocity: 0 }
    this.moving = false
    this.dragging = true
  }

  dragMove(x: number, now: number): void {
    const drag = this._drag
    if (!drag) return
    const dt = (now - drag.lastT) / 1000
    // Velocidad suavizada en cards/s, para que el último evento no decida sola.
    if (dt > 0) drag.velocity = drag.velocity * 0.6 + ((drag.last - x) / this.step / dt) * 0.4
    drag.last = x
    drag.lastT = now
    this._raw = drag.from + (drag.x - x) / this.step
    this._spring.set(rubber(this._raw, this._count))
    this.sync()
  }

  dragEnd(now?: number): void {
    const drag = this._drag
    if (!drag) return
    this._drag = null
    this.dragging = false
    const velocity = now !== undefined && now - drag.lastT > RELEASE_STALE ? 0 : drag.velocity
    this.settle(snapCard(this.index, this._start, this._raw + velocity * DRAG_MOMENTUM, this._count), this.instant, velocity)
  }

  /** Avanza la fila `dt` segundos. Lo llama el `useTask` mientras `moving`. */
  advance(dt: number): void {
    this._spring.step(dt)
    const wheel = this._wheel
    if (wheel && !wheel.settled) {
      // Con un frame colgado, los eventos que esperan todavía no llegaron: no es una pausa del gesto.
      wheel.idle += Math.min(dt, 1 / 30)
      if (wheel.idle > WHEEL_IDLE) {
        this._wheel = null
        this.settle(snapCard(this.index, this._start, this._raw, this._count))
      }
    }
    this.sync()
    this.moving = !this._spring.settled || (this._wheel !== null && !this._wheel.settled)
  }

  private settle(card: number, jump = this.instant, velocity = this._spring.velocity): void {
    this.index = card
    this._spring.stiffness = SETTLE_STIFFNESS
    this._spring.target = card
    if (jump) this._spring.set(card)
    else launch(this._spring, settleVelocity(card - this._spring.value, velocity, SETTLE_STIFFNESS))
    this._raw = card
    this.sync()
    this.moving = !this._spring.settled
  }

  private sync(): void {
    this.position = this._spring.value
  }
}
