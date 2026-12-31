/**
 * El proceso de Pulso: una barra que se carga. Los discos flotan sueltos, se
 * paran en el piso por tamaño, entran en la barra de a pares y, cuando la
 * barra se levanta, el último seguro lo cierra el scroll.
 */
import { Group, Matrix4, Quaternion, Vector3 } from 'three'
import { clamp01, type HowState } from '../../how-work-look.js'
import { CAMERA_DIR, type Kit, onFloor } from '../kit.js'
import type { BuildFigure } from '../pieces.js'
import { accentSkin, approach, Batch, join, lerp, mixSkin, moved, newSkin, paperSkin, prism, seeded, span, turned, type Point, type Solid } from './left-batch.js'

/** Los pares de discos, del más grande al más chico: radio y medio espesor, en px de diseño. */
const PAIRS = [
  { r: 80, t: 9 },
  { r: 80, t: 9 },
  { r: 66, t: 8 },
  { r: 53, t: 7 },
  { r: 41, t: 6 },
  { r: 30, t: 5 },
] as const
/** Los pares que van en el color del cliente. */
const TINTED: readonly number[] = [0, 2, 4]
/** La barra: radio del agarre, del tope y de la manga donde entran los discos. */
const BAR = { grip: 4.4, stop: 13, stopWidth: 7, sleeve: 8.5, spare: 32 } as const
/** Aire entre un disco cargado y el siguiente. */
const GAP = 1
/** Giro de la figura en cada etapa, en rad: con 0 la barra viene a 45° y los discos muestran la cara. */
const YAW = [0.3, 0.38, 0.28, 0.12] as const

export interface Plate {
  /** Par (0 el más grande) y lado de la barra (−1 o 1). */
  pair: number
  side: number
  r: number
  /** Medio espesor. */
  t: number
  loose: { p: Vector3; q: Quaternion }
  /** Lugar en la fila, parado en el piso. */
  row: Vector3
  /** Lugar en la barra: distancia al centro, con signo. */
  slot: number
}

/** Medio largo del agarre. */
const gripOf = (compact: boolean) => (compact ? 72 : 150)
const scaleOf = (compact: boolean) => (compact ? 0.8 : 1)
/** Qué tan atrás va la fila: un disco entra a la barra sin rozar a los que esperan. */
const ROW = 172

/** Los discos con sus poses. Determinista. */
export function plates(compact: boolean): Plate[] {
  const random = seeded(7)
  const size = scaleOf(compact)
  const back = new Matrix4().makeRotationY(-YAW[0])
  const taken: { s: number; v: number; r: number }[] = []
  const sizes = PAIRS.flatMap(({ r, t }, pair) => [-1, 1].map((side) => ({ pair, side, r: r * size, t })))

  // La fila es un espejo: los grandes en las puntas y los chicos al medio, cada mitad del lado por el que carga.
  const tight = compact ? 0.3 : 0.46
  const xs = PAIRS.map(() => 0)
  for (let k = PAIRS.length - 1; k >= 0; k--) xs[k] = k === PAIRS.length - 1 ? PAIRS[k]!.r * size * tight + 5 : xs[k + 1]! + (PAIRS[k + 1]!.r + PAIRS[k]!.r) * size * tight + 6

  return sizes.map(({ pair, side, r, t }) => {
    // Cada disco cae donde más lejos queda de los que ya están.
    let best = { s: 0, v: 0, free: -Infinity }
    for (let k = 0; k < 260; k++) {
      const angle = random() * Math.PI * 2
      const radius = Math.sqrt(random())
      const s = Math.cos(angle) * radius * (compact ? 160 : 395)
      const v = Math.sin(angle) * radius * (compact ? 150 : 108)
      const free = Math.min(...taken.map((o) => Math.hypot(o.s - s, o.v - v) - o.r - r), 40)
      if (free > best.free) best = { s, v, free }
    }
    taken.push({ s: best.s, v: best.v, r })
    const y = r + 24 + random() * 60
    const p = onFloor(best.s, (y * 0.847 - best.v - 76) / 0.531).setY(y).applyMatrix4(back)
    // Todos muestran algo de la cara: el eje se abre alrededor de la cámara.
    const axis = CAMERA_DIR.clone().add(new Vector3(random() - 0.5, random() - 0.6, random() - 0.5).multiplyScalar(1.7)).normalize().applyMatrix4(back)
    const before = PAIRS.slice(0, pair).reduce((sum, o) => sum + o.t * 2 + GAP, 0)
    return {
      pair,
      side,
      r,
      t,
      loose: { p, q: new Quaternion().setFromUnitVectors(new Vector3(1, 0, 0), axis) },
      row: new Vector3(side * xs[pair]!, r, -ROW * size),
      slot: side * (gripOf(compact) + BAR.stopWidth + GAP + before + t),
    }
  })
}

/** Cuánto entró el último seguro (0 a 1): se cierra en la pausa de la última etapa, con el scroll. */
export const lockOf = ({ stage, dwell }: Pick<HowState, 'stage' | 'dwell'>) => (stage >= 3 ? span(dwell, 0.12, 0.76) : 0)

const TO_X = new Matrix4().makeRotationZ(-Math.PI / 2)
const circle = (r: number, n = 64): Point[] => Array.from({ length: n }, (_, i): Point => [Math.cos((i / n) * Math.PI * 2) * r, Math.sin((i / n) * Math.PI * 2) * r])

/** Un calado en arco, con las puntas redondas. */
function slot(r: number, half: number, width: number, at: number): Point[] {
  const out: Point[] = []
  const arc = (radius: number, from: number, to: number) => {
    for (let i = 0; i <= 14; i++) out.push([Math.cos(lerp(from, to, i / 14)) * radius, Math.sin(lerp(from, to, i / 14)) * radius])
  }
  const cap = (angle: number, turn: number) => {
    for (let i = 1; i < 8; i++) {
      const a = angle + turn * Math.PI + (i / 8) * Math.PI
      out.push([Math.cos(angle) * r + (Math.cos(a) * width) / 2, Math.sin(angle) * r + (Math.sin(a) * width) / 2])
    }
  }
  arc(r + width / 2, at - half, at + half)
  cap(at + half, 0)
  arc(r - width / 2, at + half, at - half)
  cap(at - half, 1)
  return out
}

/**
 * Un disco: aro con el canto biselado, alma más fina con tres agarres calados
 * y maza. Superficies: 0 el cuerpo, 1 la maza.
 */
function plate(r: number, t: number): Solid {
  const inner = r * 0.8
  const hub = Math.max(16, r * 0.27)
  const bore = BAR.sleeve + 0.6
  const bevel = 2.2
  const web = t * 0.5
  // Los discos chicos se ven redondos con menos tramos.
  const n = r > 58 ? 60 : 44
  const holes = r > 38 ? [0, 1, 2].map((i) => slot(lerp(hub, inner, 0.56), 0.5, (inner - hub) * 0.42, (i / 3) * Math.PI * 2 + Math.PI / 2)) : []
  return join(
    turned([[t, inner], [-t, inner]], { n, rings: false }),
    turned([[-t, inner], [-t, r - bevel], [-t + bevel, r], [t - bevel, r], [t, r - bevel], [t, inner]], { n }),
    moved(prism(circle(inner, n), web * 2, { y0: -web, holes: [circle(hub, 32), ...holes] }), TO_X),
    turned([[-t, bore], [-t, hub - 1.5], [-t + 1.5, hub], [t - 1.5, hub], [t, hub - 1.5], [t, bore]], { n: 32, skin: 1 }),
  )
}

/** La barra entera, centrada. Superficies: 0 el agarre, 1 topes y mangas. */
function bar(grip: number, end: number): Solid {
  const { grip: g, stop, stopWidth: w, sleeve: s } = BAR
  const marks = [-0.72, -0.24, 0.24, 0.72].map((at) => turned([[at * grip - 3, g + 0.3], [at * grip + 3, g + 0.3]], { n: 24 }))
  return join(
    turned([[-grip, g], [grip, g]], { n: 24, rings: false }),
    ...marks,
    ...[-1, 1].map((side) => {
      const profile: Point[] = [[grip, g], [grip, stop - 1], [grip + 1, stop], [grip + w - 1, stop], [grip + w, stop - 1], [grip + w, s], [end - 1.5, s], [end, s - 1.5], [end, 0]]
      // El lado izquierdo se recorre al revés para que las caras miren hacia afuera.
      return turned(side > 0 ? profile : profile.map(([x, r]): Point => [-x, r]).reverse(), { n: 32, skin: 1 })
    }),
  )
}

/** El seguro: un aro con su palanca. */
function lock(): Solid {
  const bore = BAR.sleeve + 0.6
  const ring = turned([[-8, bore], [-8, 17], [-6.5, 18.5], [6.5, 18.5], [8, 17], [8, bore]], { n: 40 })
  const lever: Point[] = [[-4, 15], [4, 15], [4, 31], [2.5, 33], [-2.5, 33], [-4, 31]]
  return join(ring, turned([[8, bore], [-8, bore]], { n: 40 }), moved(prism(lever, 7, { y0: -3.5 }), new Matrix4().makeRotationX(-Math.PI / 2)))
}

export const buildPulso: BuildFigure = (kit: Kit, _look, compact) => {
  const data = plates(compact)
  const size = scaleOf(compact)
  const grip = gripOf(compact)
  const load = PAIRS.reduce((sum, o) => sum + o.t * 2 + GAP, 0)
  const end = grip + BAR.stopWidth + GAP + load + BAR.spare
  /** Dónde queda el seguro: contra el último disco. */
  const locked = grip + BAR.stopWidth + GAP + load + 8.6
  const tall = PAIRS[0].r * size

  const root = new Group()
  root.add(kit.dotGrid(compact ? 260 : 400))
  const shadow = kit.shadow(1, 1)
  root.add(shadow)

  // ── Superficies ──────────────────────────────────────────────
  const paper = paperSkin(kit)
  const tinted = accentSkin(kit)
  // El amarillo se ensucia si se oscurece mucho: el frente queda a mitad de camino.
  const accent = { ...tinted, front: tinted.front.clone().lerp(tinted.side, 0.7) }
  /** El acero del agarre: la tinta de los lados, un paso más oscura. */
  const steel = { top: kit.mix(0.2), side: kit.mix(0.32), front: kit.mix(0.42), line: kit.mix(0.62) }
  // El papel de los discos lleva el trazo un poco más firme: son superficies grandes al lado del amarillo.
  const iron = mixSkin(newSkin(), paper, { ...paper, line: kit.mix(0.8) }, 0.4)

  const pieces = new Batch(kit, [...data.map(({ r, t }) => plate(r, t)), bar(grip, end), lock(), lock()])
  root.add(pieces.root)
  const BARBELL = data.length

  const m = new Matrix4()
  const n = new Matrix4()
  const p = new Vector3()
  const q = new Quaternion()
  const spin = new Quaternion()
  const one = new Vector3(1, 1, 1)
  const X = new Vector3(1, 0, 0)
  const UP = new Vector3(0, 1, 0)
  const back = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -YAW[0])
  const barLoose = {
    p: new Vector3(0, compact ? 150 : 120, compact ? 20 : 30),
    q: back.clone().multiply(new Quaternion().setFromUnitVectors(X, new Vector3(1, compact ? 0.75 : 0.34, compact ? -0.5 : -0.72).normalize())),
  }
  const flat = new Quaternion()
  const outside = new Vector3()
  const loose = new Vector3()
  /** Hacia la cámara, en los ejes de la figura. */
  const toward = new Vector3()
  /** La bajada de la pieza en el puesto `rank` (0 la de más atrás): cada una en su carril, y llegan de atrás hacia adelante. */
  const land = (rank: number, sort: number) => {
    const from = rank * 0.03
    const to = from + 0.56
    return { across: span(sort, from, from + 0.48), turn: span(sort, from, from + 0.44), depth: (240 + rank * 170) * (1 - span(sort, from + 0.24, to)) }
  }
  /** Los seguros: sueltos, y acostados en el piso con la palanca hacia adelante. */
  const spots = compact ? [[-124, 213], [181, 175]] : [[-58, 96], [313, 148]]
  const locks = [-1, 1].map((side, i) => ({
    air: {
      p: onFloor(spots[i]![0]!, spots[i]![1]).setY(compact ? 66 : 54).applyMatrix4(new Matrix4().makeRotationY(-YAW[0])),
      q: back.clone().multiply(new Quaternion().setFromUnitVectors(X, new Vector3(0.7, 0.5, 0.6 * side).normalize())),
    },
    floor: {
      p: new Vector3(side * (compact ? 26 : 34), 8, compact ? 66 : 78),
      q: new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), Math.PI / 2).multiply(new Quaternion().setFromAxisAngle(X, Math.PI / 2 + side * 0.5)),
    },
  }))

  const zoom = compact ? [0.84, 0.82, 0.92, 0.94] : [0.88, 0.84, 1.04, 1.08]
  const eye = compact ? [88, 74, 62, 100] : [94, 110, 72, 136]
  /** Cuánto se adelanta la figura para que la fila y la barra queden centradas. */
  const pan = [0, 74 * size, 0, 0]
  const between = (list: readonly number[], stage: number, from = 0, to = 1) => {
    const k = Math.min(2, Math.floor(stage))
    return lerp(list[k]!, list[k + 1]!, span(stage - k, from, to))
  }

  // En un teléfono la cámara se aleja mientras se carga: los discos entran por afuera de la barra.
  return {
    root,
    frame: compact ? { width: 392, height: 340 } : { width: 800, height: 330 },
    view: ({ stage }) => ({ zoom: between(zoom, stage) - (compact ? 0.14 * span(stage, 1, 1.22) * (1 - span(stage, 1.62, 2)) : 0), y: stage < 1 ? between(eye, stage, 0, 0.5) : between(eye, stage, stage < 2 ? 0 : 0.35) }),
    alive: ({ stage }) => stage < 0.6,
    update(state, time) {
      const { stage } = state
      const sort = clamp01(stage)
      const mount = clamp01(stage - 1)
      const lift = clamp01(stage - 2)
      const yaw = between(YAW, stage)
      root.rotation.y = yaw
      toward.copy(CAMERA_DIR).applyAxisAngle(UP, -yaw)
      root.position.set(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(stage < 1 ? between(pan, stage, 0, 0.5) : between(pan, stage))
      const drift = 1 - span(sort, 0, 0.45)

      // La barra: del aire al piso, delante de la fila; después sube a la altura del disco más grande y al final se levanta.
      const ready = span(mount, 0, 0.16)
      const up = span(lift, 0.1, 0.95)
      const barY = lerp(lerp(BAR.stop, tall, ready), tall + (compact ? 52 : 66), up)
      const axis = new Vector3(0, barY, 0)
      loose.copy(barLoose.p)
      loose.y += drift * Math.sin(time * 0.6) * 5
      const down = land(data.length, sort)
      approach(p, loose, axis, toward, down.across, down.depth)
      q.copy(barLoose.q).slerp(flat, down.turn)
      // Al levantarse, todo gira junto un cuarto de vuelta.
      const roll = up * 0.9
      const barbell = new Matrix4().compose(p, q.multiply(spin.setFromAxisAngle(X, roll)), one)

      pieces.begin(yaw)
      pieces.set(BARBELL, barbell, [steel, paper])

      data.forEach((it, i) => {
        const skin = TINTED.includes(it.pair) ? [accent, paper] : [iron, paper]
        // Se paran en la fila de izquierda a derecha, que es de atrás hacia adelante.
        const go = land(it.side < 0 ? it.pair : data.length - 1 - it.pair, sort)
        loose.copy(it.loose.p)
        loose.y += drift * Math.sin(time * 0.7 + i * 2.1) * 6
        approach(p, loose, it.row, toward, go.across, go.depth)
        q.copy(it.loose.q).slerp(flat, go.turn)

        // De a pares: corren por la fila hasta afuera de la barra, ruedan hacia adelante y entran. El par que sigue cruza cuando el anterior ya entra.
        const start = 0.03 + it.pair * 0.13
        const aside = span(mount, start, start + 0.14)
        const forth = span(mount, start + 0.08, start + 0.21)
        const slide = span(mount, start + 0.18, start + 0.32)
        if (aside > 0) {
          const outside = it.side * (end + (compact ? 14 : 34) + it.t)
          p.set(lerp(lerp(it.row.x, outside, aside), it.slot, slide), lerp(it.row.y, barY, forth), lerp(it.row.z, 0, forth))
          q.setFromAxisAngle(X, (forth * ROW * size) / it.r + roll)
        }
        pieces.set(i, m.compose(p, q, one), skin)
      })

      // Los seguros esperan en el piso, delante de la barra. El de atrás entra al terminar la carga; el de adelante queda en la punta y lo cierra el scroll.
      ;[span(lift, 0.45, 0.95), lockOf(state)].forEach((t, i) => {
        const side = i === 0 ? -1 : 1
        const { air, floor } = locks[i]!
        const sit = land(data.length + 1 + i, sort)
        loose.copy(air.p)
        loose.y += drift * Math.sin(time * 0.75 + i * 3) * 5
        approach(p, loose, floor.p, toward, sit.across, sit.depth)
        q.copy(air.q).slerp(floor.q, sit.turn)
        const go = span(lift, i * 0.06, 0.5 + i * 0.12)
        if (go > 0) {
          const x = side * lerp(end + (compact ? 20 : 48), locked, t)
          p.lerp(outside.set(x, barY, 0), go)
          // Por delante de los discos, sin rozarlos.
          p.z += Math.sin(Math.PI * go) * 96
          q.slerp(spin.setFromAxisAngle(X, (1 - t) * side * 2.6 - 0.5 + roll), go)
        }
        pieces.set(BARBELL + 1 + i, m.compose(p, q, one), [accent])
      })
      pieces.end()

      const low = 1 - 0.18 * up
      shadow.scale.set(lerp(lerp(compact ? 420 : 860, compact ? 460 : 760, sort), end * 2.5, mount) * low, lerp(lerp(400, 360, sort), 260, mount) * low, 1)
    },
  }
}
