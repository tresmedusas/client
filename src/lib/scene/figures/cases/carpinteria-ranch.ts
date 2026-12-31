/**
 * El proceso de Carpintería Ranch: un placard a medida. Tablas, cajones y
 * puertas sueltos en el aire (1) se acomodan en el piso como un plano de corte,
 * con sus cotas (2), se arman en el hueco de una pared (3) y el mueble se
 * estira hasta el ancho exacto de esa pared, que es la idea del cliente
 * («Muebles a medida, del ancho exacto de tu pared»): la puerta bordó se
 * cierra última, con el scroll (4).
 *
 * En el mundo, x va a lo ancho de la pared y z viene hacia adelante. Cada
 * tabla se dibuja acostada: x el largo, y el espesor, z el ancho.
 */
import { ExtrudeGeometry, Group, Quaternion, Vector3 } from 'three'
import { ease, type HowState } from '../../how-work-look.js'
import type { BuildFigure } from '../pieces.js'
import { between, inView, landing, legProgress, lerp, place, range, scatter, seeded, settleShadow, turn, viewAt, type Dips, type Leg, type Pose, type Travel, type Triple, type Views } from './right-motion.js'
import { dashes, Rig, Studio, type Paint, type Part } from './right-parts.js'
import { toShape, type Pt } from './right-stroke.js'

/** El hueco de la pared: ancho, alto y fondo. */
export const NICHE = { w: 340, h: 232, d: 70 } as const
/** Ancho del mueble recién armado, antes de estirarse. */
export const FIRST = 250
/** Espesor de una tabla, y alto del zócalo. */
const T = 7
const KICK = 14
/** Pared a los costados y arriba del hueco. */
const MARGIN = { side: 92, top: 40 } as const
const FRONT = NICHE.d / 2
/** La pared sale detrás del plano de corte, a esta distancia, y todo se corre junto hasta el centro: ninguna tabla la atraviesa. */
const BEHIND = 288
/** Fondo del cuerpo: el frente es de las puertas. */
const BODY = NICHE.d - T - 1
const BODY_Z = -NICHE.d / 2 + BODY / 2
const DOOR = { w: NICHE.w / 3 - 2, h: NICHE.h - KICK - 2 } as const
const DRAWER = { h: 35, step: 37 } as const

const LEFT = -NICHE.w / 2
/** Ancho de adentro del mueble, y de uno de sus tres cuerpos. */
const inner = (w: number) => w - 2 * T
const bay = (w: number) => (w - T) / 3 - T

type Kind = 'side' | 'divider' | 'base' | 'top' | 'kick' | 'shelf' | 'drawer' | 'door' | 'last'

export interface Board {
  kind: Kind
  /** Medidas acostada: largo, espesor y ancho. */
  size: Triple
  travel: Travel
}

/** El mueble se estira todo junto. */
const STRETCH: Leg = { delay: 0.05 }

const FLAT = turn(0, 0, 0)
/** Acostada, con el largo hacia adelante. */
const ALONG = turn(0, Math.PI / 2, 0)
/** Parada, de canto: el largo es el alto y el ancho, el fondo. */
const EDGE = turn(0, 0, Math.PI / 2)
/** Parada, de frente. */
const FACE = turn(Math.PI / 2, 0, 0)

/** La puerta bordó, abierta `angle` rad: la bisagra está contra la pared, a la derecha. */
export function hinged(angle: number): Pose {
  const swing = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), angle)
  const at = new Vector3(-DOOR.w / 2 - 1, 0, -T / 2).applyQuaternion(swing)
  return { p: [NICHE.w / 2 + at.x, KICK + 1 + DOOR.h / 2, FRONT + at.z], q: swing.multiply(FACE) }
}
/** Cuánto espera abierta. */
export const OPEN = 1.75

/** Cómo se reparte la nube: qué lugar le toca a cada tabla (de izquierda a derecha) y en qué turno baja. */
export interface Plan {
  order: readonly number[]
  turns: readonly number[]
}
/** Buscados para que en el camino al piso las tablas se tapen lo menos posible. */
const PLAN: { wide: Plan; compact: Plan } = {
  wide: {
    order: [11, 15, 5, 7, 1, 13, 0, 3, 8, 10, 9, 4, 17, 12, 2, 16, 6, 14],
    turns: [13, 8, 9, 12, 16, 6, 14, 15, 3, 2, 10, 4, 0, 5, 17, 11, 1, 7],
  },
  compact: {
    order: [7, 1, 4, 13, 5, 11, 2, 10, 16, 0, 15, 12, 6, 9, 3, 14, 8, 17],
    turns: [14, 16, 17, 6, 10, 8, 9, 12, 5, 2, 13, 3, 0, 1, 7, 4, 11, 15],
  },
}

/** Las tablas con sus cuatro poses. Determinista: siempre el mismo desorden. */
export function boards(compact: boolean, { order, turns }: Plan = PLAN[compact ? 'compact' : 'wide']): Board[] {
  /** El mueble de `w` de ancho: dónde va cada tabla, y su largo respecto del final. */
  const built = (kind: Kind, n: number, w: number): Pose => {
    const pitch = (w - T) / 3
    const cell = (i: number) => LEFT + T / 2 + (i + 0.5) * pitch
    const long: Triple = [inner(w) / inner(NICHE.w), 1, 1]
    const middle = LEFT + w / 2
    switch (kind) {
      case 'side':
        return { p: [LEFT + T / 2 + n * 3 * pitch, NICHE.h / 2, BODY_Z], q: EDGE }
      case 'divider':
        return { p: [LEFT + T / 2 + (n + 1) * pitch, (KICK + NICHE.h) / 2, BODY_Z], q: EDGE }
      case 'base':
        return { p: [middle, KICK + T / 2, BODY_Z], q: FLAT, s: long }
      case 'top':
        return { p: [middle, NICHE.h - T / 2, BODY_Z], q: FLAT, s: long }
      case 'kick':
        return { p: [middle, KICK / 2, FRONT - T - 10], q: FACE, s: long }
      case 'shelf': {
        const [column, height] = [[0, 0.36], [0, 0.68], [1, 0.58], [1, 0.79], [2, 0.36], [2, 0.68]][n] as [number, number]
        return { p: [cell(column), KICK + height * (NICHE.h - KICK), BODY_Z], q: FLAT, s: [bay(w) / bay(NICHE.w), 1, 1] }
      }
      case 'drawer':
        return { p: [cell(1), KICK + T + 1 + (n + 0.5) * DRAWER.step, FRONT - NICHE.d / 2], q: FLAT, s: [w / NICHE.w, 1, 1] }
      case 'door':
        return { p: [LEFT + 1 + DOOR.w / 2, KICK + 1 + DOOR.h / 2, FRONT - T / 2], q: FACE }
      case 'last':
        return hinged(OPEN)
    }
  }

  const y = T / 2 + 0.6
  /** El plano de corte: arriba, los seis largos; abajo, las puertas y nueve casilleros. */
  const laid = (kind: Kind, n: number): Pose => {
    const { s } = built(kind, n, FIRST)
    const row = (i: number): Pose => ({ p: [-212 + i * 84.8, y, -128], q: ALONG, s })
    const slot = (i: number, j: number, up = y): Pose => ({ p: [38 + i * 88, up, 34 + j * 75], q: FLAT, s })
    switch (kind) {
      case 'side':
        return row(n)
      case 'divider':
        return row(2 + n)
      case 'base':
        return row(4)
      case 'top':
        return row(5)
      case 'kick':
        return { p: [0, y, 238], q: FLAT, s }
      case 'shelf':
        return slot(n % 3, n < 3 ? 0 : 1)
      case 'drawer':
        return slot(n, 2, DRAWER.h / 2 + 0.6)
      case 'door':
        return { p: [-194.5, y, 109], q: FLAT }
      case 'last':
        return { p: [-73, y, 109], q: FLAT }
    }
  }

  /**
   * Cómo entra cada una al hueco, por tandas: sube el cuerpo de abajo
   * hacia arriba, las puertas se apartan, y al final los estantes y los cajones.
   */
  const entry: Record<Kind, (n: number) => Leg> = {
    last: () => ({ delay: 0.5, lift: 30, lane: 2600 }),
    door: () => ({ delay: 0.46, lift: 0, lane: 1400 }),
    kick: () => ({ delay: 0, lift: 60, from: [0, 60, 0] }),
    base: () => ({ delay: 0.08, lift: 50, from: [0, 0, 150] }),
    side: (n) => ({ delay: 0.16 + n * 0.06, lift: 20, from: [0, 0, 150] }),
    divider: (n) => ({ delay: 0.27 + n * 0.07, lift: 20, from: [0, 0, 150] }),
    top: () => ({ delay: 0.36, lift: 40, from: [0, 0, 150] }),
    shelf: (n) => ({ delay: 0.68 + n * 0.04, lift: 40, from: [0, 0, 150] }),
    drawer: (n) => ({ delay: 0.88 + n * 0.06, lift: 20, from: [0, 0, 150] }),
  }
  const lanes = (leg: Leg): Leg => ({ ...leg, span: 0.36, lane: leg.lane ?? 200 + leg.delay * 2200 })

  const list: { kind: Kind; n: number; size: Triple }[] = [
    { kind: 'side', n: 0, size: [NICHE.h, T, BODY] },
    { kind: 'door', n: 0, size: [DOOR.w, T, DOOR.h] },
    { kind: 'side', n: 1, size: [NICHE.h, T, BODY] },
    { kind: 'divider', n: 0, size: [NICHE.h - KICK - 2 * T, T, BODY] },
    { kind: 'kick', n: 0, size: [inner(NICHE.w), T, KICK] },
    { kind: 'last', n: 0, size: [DOOR.w, T, DOOR.h] },
    { kind: 'divider', n: 1, size: [NICHE.h - KICK - 2 * T, T, BODY] },
    { kind: 'drawer', n: 0, size: [DOOR.w, DRAWER.h, NICHE.d] },
    { kind: 'shelf', n: 0, size: [bay(NICHE.w), T, BODY] },
    { kind: 'shelf', n: 3, size: [bay(NICHE.w), T, BODY] },
    { kind: 'base', n: 0, size: [inner(NICHE.w), T, BODY] },
    { kind: 'drawer', n: 1, size: [DOOR.w, DRAWER.h, NICHE.d] },
    { kind: 'shelf', n: 1, size: [bay(NICHE.w), T, BODY] },
    { kind: 'shelf', n: 4, size: [bay(NICHE.w), T, BODY] },
    { kind: 'top', n: 0, size: [inner(NICHE.w), T, BODY] },
    { kind: 'drawer', n: 2, size: [DOOR.w, DRAWER.h, NICHE.d] },
    { kind: 'shelf', n: 2, size: [bay(NICHE.w), T, BODY] },
    { kind: 'shelf', n: 5, size: [bay(NICHE.w), T, BODY] },
  ]

  const random = seeded(7)
  const loose = list.map(() => ({ spin: turn((random() - 0.5) * 1.5, random() * 6, (random() - 0.5) * 1.3) }))
  const cloud = scatter(
    order.map((i) => list[i]!).map(({ size, kind }) => Math.hypot(size[0] * (kind === 'base' || kind === 'top' || kind === 'kick' ? FIRST / NICHE.w : 1), size[2]) * 0.37 + 6),
    compact ? 540 : 1040,
    compact ? 560 : 400,
    compact ? 4 : 9,
  )

  const behind = (pose: Pose): Pose => ({ ...pose, p: [pose.p[0], pose.p[1], pose.p[2] - BEHIND] })

  return list.map(({ kind, n, size }, i) => {
    const second = laid(kind, n)
    const third = built(kind, n, FIRST)
    const [x, h] = cloud[order.indexOf(i)]!
    const p = inView(x, h, VIEWS[compact ? 'compact' : 'wide'][0].y)
    const rank = turns.indexOf(i) / (list.length - 1)
    const lean = 0.14
    if (kind === 'door' || kind === 'last') {
      // Mientras se arma el cuerpo, las puertas esperan apoyadas en la pared, a los costados.
      const right = kind === 'last' ? 1 : -1
      const tilt = turn(Math.PI / 2 - lean, 0, 0)
      const foot = FRONT + 4 + Math.sin(lean) * DOOR.h
      third.p = [right * (NICHE.w / 2 + MARGIN.side - DOOR.w / 2 + (right > 0 ? 6 : 17)), (Math.cos(lean) * DOOR.h) / 2 + T * lean + 1, foot - (Math.sin(lean) * DOOR.h) / 2 + T / 2]
      third.q = tilt
    }
    if (kind === 'drawer') third.p = [third.p[0], third.p[1], third.p[2] + [16, 34, 0][n]!]
    return {
      kind,
      size,
      travel: {
        poses: [{ p: [p.x, p.y, p.z], q: loose[i]!.spin, s: second.s, near: 60 + rank * 3850 }, second, behind(third), behind(built(kind, n, NICHE.w))],
        legs: [
          // La que baja después viaja más cerca de la cámara: pasa por delante de las que ya llegaron.
          { delay: rank, lift: 20, span: 0.46 },
          lanes(entry[kind](n)),
          kind === 'door' ? { delay: 0.75, lift: 10, from: [0, 0, 60] } : kind === 'last' ? { delay: 0.9, lift: 0, from: [40, 0, 60] } : STRETCH,
        ],
      },
    }
  })
}

/** Cuánto va el estiramiento con el paso en `f`: el mismo tiempo que llevan las tablas del cuerpo. */
const stretchOf = (f: number) => ease(legProgress(f, STRETCH.delay))

/** La pared vista de frente, con el hueco abierto al piso, y su espesor. */
function wallShape() {
  const [w, h] = [NICHE.w / 2 + MARGIN.side, NICHE.h + MARGIN.top]
  const n = NICHE.w / 2 + 1
  const outline: Pt[] = [[-w, 0], [-n, 0], [-n, NICHE.h + 1], [n, NICHE.h + 1], [n, 0], [w, 0], [w, h], [-w, h]]
  return new ExtrudeGeometry(toShape(outline), { depth: NICHE.d, bevelEnabled: false }).translate(0, 0, -NICHE.d / 2)
}

const VIEWS: { wide: Views; compact: Views } = {
  wide: [
    { zoom: 0.98, y: 238 },
    { zoom: 1.02, y: 0 },
    { zoom: 0.94, y: 124 },
    { zoom: 0.96, y: 124 },
  ],
  compact: [
    { zoom: 0.79, y: 360 },
    { zoom: 0.68, y: 0 },
    { zoom: 0.84, y: 124 },
    { zoom: 0.86, y: 124 },
  ],
}

/** Mientras el mueble se arma, la cámara se aleja un poco. */
const DIPS: Dips = [0.12, 0.22, 0.05]

/** Un cajón: el frente y, detrás, la caja abierta. */
function drawerPart(part: Part, front: Paint, body: Paint): Part {
  const [w, h, d] = [DOOR.w, DRAWER.h, NICHE.d]
  const [iw, id, ih] = [bay(NICHE.w) - 6, BODY - 8, h - 10]
  const z = d / 2 - T - id / 2
  part.box(iw, 3, id, 0, -h / 2 + 3, z, body)
  for (const x of [-1, 1]) part.box(4, ih, id, x * (iw / 2 - 2), -h / 2 + 2 + ih / 2, z, body)
  part.box(iw - 8, ih, 4, 0, -h / 2 + 2 + ih / 2, d / 2 - T - id + 2, body)
  part.box(w, h, T, 0, 0, d / 2 - T / 2, front)
  // El tirador: un corte fino en el canto de arriba.
  part.box(w * 0.36, 2.4, 3, 0, h / 2 - 7, d / 2 + 1.5, front)
  return part
}

export const buildCarpinteriaRanch: BuildFigure = (kit, look, compact) => {
  const studio = new Studio(kit, look)
  const { paper, pale, accent } = studio
  const root = new Group()
  root.add(kit.dotGrid(compact ? 300 : 400))
  const ground = new Group()
  ground.rotation.y = Math.PI / 4
  const shadow = kit.shadow(1, 1)
  ground.add(shadow)
  root.add(ground)

  /** Todas las piezas. El grupo entero se corre del plano de corte al centro. */
  const rig = new Rig(studio)
  root.add(rig.root)

  // ── La pared, con su hueco ───────────────────────────────────
  const wallHeight = NICHE.h + MARGIN.top
  const wall = rig.add(
    studio
      .part()
      .box(NICHE.w + 2 * MARGIN.side, wallHeight, 8, 0, wallHeight / 2, -NICHE.d / 2 - 4, pale)
      .solid(wallShape(), pale),
  )
  wall.name = 'wall'
  wall.position.z = -BEHIND

  // ── Tablas ───────────────────────────────────────────────────
  const pieces = boards(compact).map(({ kind, size, travel }) => {
    const part = studio.part()
    if (kind === 'drawer') drawerPart(part, accent, paper)
    else {
      part.box(...size, 0, 0, 0, kind === 'last' ? accent : paper)
      if (kind === 'door' || kind === 'last') {
        // Listones finos, con la ranura en sombra, como los frentes que hace el taller.
        const ink = kit.mix(1).lerp(accent.side, 0.45)
        const flutes: number[] = []
        for (let u = -size[0] / 2 + 9; u < size[0] / 2 - 4; u += 9) flutes.push(u, size[1] / 2 + 0.2, -size[2] / 2, u, size[1] / 2 + 0.2, size[2] / 2)
        if (kind === 'last') part.segments(flutes, ink)
        const pull = (kind === 'last' ? -1 : 1) * (size[0] / 2 - 9)
        part.box(3, 4, 46, pull, size[1] / 2 + 2, 0, accent)
      }
    }
    const slot = rig.add(part)
    slot.name = kind
    return { slot, kind, travel }
  })

  // ── Cotas del plano de corte ─────────────────────────────────
  const plan = studio.part()
  const ink = accent.side
  const soft = kit.mix(look.stroke * 0.8)
  const at = (u: number, v: number) => new Vector3(u, 0.5, v)
  const measure = (marks: readonly number[], point: (u: number, off: number) => Vector3) => {
    marks.forEach((m, i) => {
      const next = marks[i + 1]
      plan.segments(dashes(point(m, -14), point(m, 5), 10), i === 0 || next === undefined ? ink : soft)
      if (next !== undefined) plan.segments(dashes(point(m, 0), point(next, 0)), ink)
    })
  }
  measure([-250, -139, -128.5, -17.5, 0, 76, 88, 164, 176, 252], (u, off) => at(u, 268 + off))
  measure([-246, -10, 1, 217, 231, 245], (v, off) => at(272 + off, -v))
  const cuts = rig.add(plan)

  // ── La regla de la pared ─────────────────────────────────────
  const ruler = studio.part()
  const top = NICHE.h + 18
  const onWall = (u: number, v: number) => new Vector3(LEFT + u, v, FRONT + 0.8 - BEHIND)
  const MARKS = 34
  for (let i = 0; i < MARKS; i++) {
    const [a, b] = [(i / MARKS) * NICHE.w, ((i + 1) / MARKS) * NICHE.w]
    ruler.path([onWall(a, top), onWall(b, top)], ink)
    ruler.path([onWall(a, top), onWall(a, top + (i % 5 === 0 ? 8 : 4))], ink)
  }
  const scale = rig.add(ruler, { width: 1.5 })
  const stop = () => rig.add(studio.part().path([onWall(0, NICHE.h + 2), onWall(0, top + 10)], ink).box(7, 7, 3, LEFT, top, FRONT + 1.5 - BEHIND, accent))
  const [start, end] = [stop(), stop()]
  rig.close()

  const views = VIEWS[compact ? 'compact' : 'wide']
  const frame = compact ? { width: 460, height: 470 } : { width: 900, height: 470 }
  const view = ({ stage }: HowState) => viewAt(views, stage, [[0.05, 0.8], [0, 0.5], [0, 1]], [[0.05, 0.8], [0, 0.7], [0, 1]], DIPS)
  return {
    root,
    frame,
    view,
    alive: () => false,
    update(state: HowState) {
      const { stage } = state
      const camera = view(state)
      const [assemble, stretch] = [between(stage, 1), between(stage, 2)]
      const glide = BEHIND * range(assemble, 0.2, 0.74)
      rig.root.position.z = glide
      // Lo que todavía flota baja con la cámara; lo que espera en el piso no se corre con la pared.
      const still: Triple = stage < 1 ? [0, camera.y - views[0].y, 0] : stage < 2 ? [0, 0, -glide] : [0, 0, 0]
      cuts.position.z = -glide

      for (const { slot, kind, travel } of pieces) {
        if (kind === 'last' && stage >= 3) {
          const { p, q } = hinged(OPEN * (1 - landing(state)))
          slot.position.set(p[0], p[1], p[2] - BEHIND)
          slot.quaternion.copy(q)
        } else place(slot, travel, stage, still)
      }

      const rise = range(assemble, 0.06, 0.39)
      wall.visible = rise > 0
      wall.scale.y = Math.max(0.001, rise)

      cuts.shown = range(between(stage, 0), 0.45, 1) * (1 - range(assemble, 0, 0.35))

      // La regla mide lo que mide el mueble: se estira con él.
      const width = lerp(FIRST, NICHE.w, stretchOf(stretch)) * range(assemble, 0.74, 1)
      scale.shown = width / NICHE.w
      start.visible = end.visible = width > 0
      end.position.x = width
      rig.commit()

      settleShadow(shadow, lerp(980, 760, assemble), lerp(560, 520, assemble), 0, camera, frame)
    },
  }
}
