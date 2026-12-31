/**
 * El proceso de rezuma: lo que se imprime para vender sopa. Bolsas, folleto y
 * planchas del stand sueltos en el aire (1) se ordenan de pie, cada cosa con
 * las suyas (2), reciben todos la misma banda verde con el mismo logo (3) y se
 * arman en el stand de las ferias, con las bolsas en fila sobre el mostrador:
 * el cartel de arriba calza último, con el scroll (4).
 *
 * En el mundo, el frente de cada pieza mira a +z, y su x va a lo ancho.
 */
import { type BufferGeometry, CircleGeometry, CylinderGeometry, ExtrudeGeometry, Group, PlaneGeometry, Vector3 } from 'three'
import { type HowState } from '../../how-work-look.js'
import { onFloor } from '../kit.js'
import type { BuildFigure } from '../pieces.js'
import { between, inView, landing, lerp, place, range, scatter, seeded, settleShadow, turn, viewAt, type Leg, type Pose, type Travel, type Triple, type Views } from './right-motion.js'
import { dashes, Rig, Studio, type Paint, type Part, type Slot } from './right-parts.js'
import { CUP, WORDMARK, type Drawing } from './right-rezuma-art.js'
import { ribbon, toShape, type Pt } from './right-stroke.js'

/** El mostrador: ancho, alto, fondo, y cuánto se curva su frente. */
const DESK = { w: 320, h: 150, d: 88, bow: 15, top: 8, base: 6 } as const
const PANEL_H = DESK.h - DESK.top - DESK.base
const SIDE_W = DESK.d - DESK.bow
/** Los palos, que entran `socket` px en el cartel, y el cartel. */
const POLE = { length: 106, socket: 14, r: 3.4, x: DESK.w / 2 - 34, z: -DESK.d / 2 + 16 } as const
const SIGN = { w: 290, h: 80, d: 9 } as const
const SIGN_Y = DESK.h + POLE.length - POLE.socket + SIGN.h / 2
/** Una bolsa: ancho, alto y espesor lleno; las puntas selladas quedan planas. */
const POUCH = { w: 50, h: 70, d: 17, seal: 7 } as const
/** Una cara del folleto, y cuánto está abierto (rad). */
const PAGE = { w: 33, h: 52, open: 1.9 } as const
/** Lo chico se ve más grande hasta que se pone en el mostrador. */
const CLOSE_UP = { wide: 1.6, compact: 1.2 } as const
/** Alto de la banda en las planchas, antes de cubrirlas enteras. */
const BAND = 0.56
/** Desde qué altura baja el cartel. */
const DROP = 40

export type Kind = 'pouch' | 'leaflet' | 'front' | 'side' | 'top' | 'base' | 'pole' | 'sign'

export interface Item {
  kind: Kind
  travel: Travel
}

const UPRIGHT = turn(0, 0, 0)

/** Cómo se reparte la nube: qué lugar le toca a cada pieza (de izquierda a derecha) y en qué turno baja. */
export interface Plan {
  order: readonly number[]
  turns: readonly number[]
}
/** Buscados para que en el camino al piso las piezas se tapen lo menos posible. */
const PLAN: { wide: Plan; compact: Plan } = {
  wide: { order: [2, 1, 0, 3, 6, 5, 4, 8, 11, 9, 13, 10, 12, 7], turns: [12, 11, 8, 5, 6, 2, 13, 1, 0, 9, 3, 4, 7, 10] },
  compact: { order: [2, 1, 0, 3, 10, 5, 6, 9, 7, 12, 8, 13, 4, 11], turns: [7, 2, 0, 5, 8, 11, 1, 12, 6, 3, 13, 9, 4, 10] },
}

/** Las piezas con sus cuatro poses. Determinista: siempre el mismo desorden. */
export function items(compact: boolean, { order, turns }: Plan = PLAN[compact ? 'compact' : 'wide']): Item[] {
  const big = compact ? CLOSE_UP.compact : CLOSE_UP.wide
  const large: Triple = [big, big, big]
  const list: { kind: Kind; n: number; radius: number }[] = [
    { kind: 'pouch', n: 0, radius: 56 },
    { kind: 'front', n: 0, radius: 150 },
    { kind: 'pouch', n: 1, radius: 56 },
    { kind: 'side', n: 0, radius: 66 },
    { kind: 'pole', n: 0, radius: 50 },
    { kind: 'pouch', n: 2, radius: 56 },
    { kind: 'side', n: 1, radius: 66 },
    { kind: 'leaflet', n: 0, radius: 48 },
    { kind: 'pouch', n: 3, radius: 56 },
    { kind: 'top', n: 0, radius: 116 },
    { kind: 'pole', n: 1, radius: 50 },
    { kind: 'pouch', n: 4, radius: 56 },
    { kind: 'sign', n: 0, radius: 116 },
    { kind: 'base', n: 0, radius: 116 },
  ]

  /** Ordenadas: las planchas atrás y lo que se vende adelante; en un teléfono, en tres filas. */
  const sorted = (kind: Kind, n: number): Pose => {
    const at = (s: number, t: number, y: number, pose: Partial<Pose> = {}): Pose => {
      const p = onFloor(s, t)
      return { p: [p.x, y, p.z], q: UPRIGHT, ...pose }
    }
    const lying = turn(0, 0, Math.PI / 2)
    const pile = compact ? onFloor(-108, 48) : onFloor(86, -165)
    switch (kind) {
      case 'pouch':
        return compact ? at(-200 + n * 66, 285, (POUCH.h * big) / 2, { s: large }) : at(-270 + n * 92, 176, (POUCH.h * big) / 2, { s: large })
      case 'leaflet':
        return compact ? at(158, 285, (PAGE.h * big) / 2, { s: large }) : at(204, 176, (PAGE.h * big) / 2, { s: large })
      case 'front':
        return compact ? at(-122, -200, PANEL_H / 2) : at(-338, -165, PANEL_H / 2)
      case 'side':
        return compact ? at(62 + n * 78, -200, PANEL_H / 2) : at(-180 + n * 72, -165, PANEL_H / 2)
      case 'base':
        return { p: [pile.x, DESK.base / 2 + 0.5, pile.z], q: UPRIGHT }
      case 'top':
        return { p: [pile.x, DESK.base + DESK.top / 2 + 1.5, pile.z], q: UPRIGHT }
      case 'pole':
        return { p: [pile.x, DESK.base + DESK.top + POLE.r + 2, pile.z + (n - 0.5) * 34], q: lying }
      case 'sign':
        return compact ? at(158, 48, SIGN.h / 2) : at(362, -165, SIGN.h / 2)
    }
  }

  const standing = (kind: Kind, n: number): Pose => {
    switch (kind) {
      case 'pouch':
        return { p: [-130 + n * 51, DESK.h + POUCH.h / 2 + 0.4, 6], q: turn(-0.06, 0.26, 0) }
      case 'leaflet':
        return { p: [128, DESK.h + PAGE.h / 2 + 0.4, 28], q: UPRIGHT }
      case 'front':
        return { p: [0, DESK.base + PANEL_H / 2, DESK.d / 2 - DESK.bow], q: UPRIGHT }
      case 'side':
        return { p: [(n ? 1 : -1) * (DESK.w / 2 - 3), DESK.base + PANEL_H / 2, -DESK.bow / 2 - 2], q: turn(0, ((n ? 1 : -1) * Math.PI) / 2, 0) }
      case 'base':
        return { p: [0, DESK.base / 2, 0], q: UPRIGHT }
      case 'top':
        return { p: [0, DESK.h - DESK.top / 2, 0], q: UPRIGHT }
      case 'pole':
        return { p: [(n ? 1 : -1) * POLE.x, DESK.h + POLE.length / 2, POLE.z], q: UPRIGHT }
      case 'sign':
        return { p: [0, SIGN_Y + DROP, POLE.z], q: UPRIGHT }
    }
  }

  /** El stand se arma de abajo hacia arriba, cada tanda por su carril. */
  const build: Record<Kind, (n: number) => Leg> = {
    base: () => ({ delay: 0, lane: 0 }),
    side: (n) => ({ delay: 0.1 + n * 0.08, lift: 40, from: [n ? 90 : -90, 0, 0] }),
    front: () => ({ delay: 0.28, lift: 40, from: [0, 90, 0], lane: 1100 }),
    top: () => ({ delay: 0.57, lift: 60, from: [0, 60, 0] }),
    pole: (n) => ({ delay: 0.6 + n * 0.08, lift: 60, from: [0, 60, 0] }),
    pouch: (n) => ({ delay: 0.76 + n * 0.05, lift: 60, from: [0, 30, 0] }),
    leaflet: () => ({ delay: 1, lift: 60, from: [0, 30, 0] }),
    sign: () => ({ delay: 0.84, lift: 24 }),
  }
  const lanes = (leg: Leg): Leg => ({ ...leg, span: 0.4, lane: leg.lane ?? 150 + leg.delay * 2200 })

  const random = seeded(17)
  // Casi de frente a la cámara: sueltas, pero se reconoce qué es cada una.
  const spins = list.map(() => turn(-0.3 + (random() - 0.5) * 1.1, Math.PI / 4 + (random() - 0.5) * 1.2, (random() - 0.5) * 1.7))
  const cloud = scatter(
    order.map((i) => list[i]!.radius * 0.82 + 6),
    compact ? 540 : 1040,
    compact ? 550 : 400,
    compact ? 6 : 12,
  )

  return list.map(({ kind, n }, i) => {
    const second = sorted(kind, n)
    const [x, h] = cloud[order.indexOf(i)]!
    const p = inView(x, h, VIEWS[compact ? 'compact' : 'wide'][0].y)
    const rank = turns.indexOf(i) / (list.length - 1)
    return {
      kind,
      travel: {
        poses: [{ p: [p.x, p.y, p.z], q: spins[i]!, s: second.s, near: 60 + rank * 3500 }, second, second, standing(kind, n)],
        // La que baja después viaja más cerca de la cámara: pasa por delante de las que ya llegaron.
        legs: [{ delay: rank, lift: 20, span: 0.46 }, { delay: 0 }, lanes(build[kind](n))],
      },
    }
  })
}

const VIEWS: { wide: Views; compact: Views } = {
  wide: [
    { zoom: 0.98, y: 246 },
    { zoom: 0.98, y: 74 },
    { zoom: 0.98, y: 74 },
    { zoom: 0.97, y: 172 },
  ],
  compact: [
    { zoom: 0.72, y: 350 },
    { zoom: 0.8, y: 62 },
    { zoom: 0.8, y: 62 },
    { zoom: 0.94, y: 172 },
  ],
}
/** Al calzar el cartel la cámara se acerca: el stand llena el marco. */
const LANDED = { zoom: 1.1, y: 154 } as const

// ── Superficies ────────────────────────────────────────────────

/** Una superficie que mira a +z: cuánto sobresale en cada punto. */
type Surface = (x: number, y: number) => number

/** Lleva una geometría plana a una superficie, `over` px por encima. */
function wrap(geometry: BufferGeometry, surface: Surface, over = 0): BufferGeometry {
  const p = geometry.getAttribute('position')
  for (let i = 0; i < p.count; i++) p.setZ(i, surface(p.getX(i), p.getY(i)) + over)
  geometry.computeVertexNormals()
  return geometry
}

const patch = (x: number, y: number, w: number, h: number, columns = 24, rows = 6) => new PlaneGeometry(w, h, columns, rows).translate(x, y, 0)

/** El frente curvo del mostrador, medido desde sus puntas. */
const bow: Surface = (x) => DESK.bow * (1 - ((2 * x) / DESK.w) ** 2)
const flat: Surface = () => 0

/** Cuánto está llena la bolsa en un punto (0 en los sellos y los bordes, 1 al medio). */
const full = (x: number, y: number) => {
  const u = Math.min(1, Math.abs((2 * x) / POUCH.w))
  const v = Math.min(1, Math.abs(y) / (POUCH.h / 2 - POUCH.seal))
  return ((1 - u ** 3) * (1 - v ** 4)) ** 0.5
}
const pillow: Surface = (x, y) => 0.5 + full(x, y) * (POUCH.d / 2 - 0.5)
/** Al llenarse, la bolsa se angosta un poco al medio. */
const waist = (y: number) => 1 - 0.07 * full(0, y)

/** En el frente del mostrador: el centro de la taza y dónde arranca el texto. */
const CUP_X = 84
const TEXT_X = -124

/** Un dibujo de trazos, de `width` px de ancho, con el centro en (`x`, `y`) de una superficie. */
function print(part: Part, { lines, stroke, width: natural }: Drawing, width: number, x: number, y: number, surface: Surface, paint: Paint, over: number) {
  const k = width / natural
  for (const line of lines) {
    const points = line.map(([a, b]): Pt => [x + a * k, y + b * k])
    part.solid(wrap(ribbon(points, stroke * k), surface, over), paint, false)
  }
}

/** El contorno de una tapa del mostrador: recto atrás y curvo adelante, `extra` px más grande. */
function deskShape(extra: number) {
  const [w, back] = [DESK.w / 2 + extra, -DESK.d / 2 - (extra ? 2 : 0)]
  const n = 18
  const curve = Array.from({ length: n + 1 }, (_, i): Pt => {
    const x = lerp(w, -w, i / n)
    return [x, -(DESK.d / 2 - DESK.bow + bow((x * DESK.w) / 2 / w, 0) + extra)]
  })
  return toShape([[-w, -back], [w, -back], ...curve])
}

export const buildRezuma: BuildFigure = (kit, look, compact) => {
  const studio = new Studio(kit, look)
  const { paper, accent } = studio
  const root = new Group()
  root.add(kit.dotGrid(compact ? 300 : 400))
  const ground = new Group()
  ground.rotation.y = Math.PI / 4
  const shadow = kit.shadow(1, 1)
  ground.add(shadow)
  root.add(ground)
  /** Lo impreso en blanco sobre el verde: sin sombra, para que se lea. */
  const white: Paint = { ...paper, side: paper.top, front: paper.top }
  const mint = studio.wash(0.42)
  /** Lo que se va a imprimir, antes de la banda: el verde apenas. */
  const pale = studio.wash(0.44)
  const primed: Paint = { ...pale, side: pale.top, front: pale.side }
  /** Papel con los cantos apenas verdes. */
  const board: Paint = { ...paper, side: pale.top, front: pale.side }
  /** La banda: el mismo verde en todas las caras de frente. */
  const green: Paint = { ...accent, front: accent.side }

  // ── Las filas, en el piso ────────────────────────────────────
  const rows = studio.part()
  const soft = kit.mix(look.stroke * 0.6)
  for (const [s, t] of (compact ? [[216, -190], [216, 40], [216, 270]] : [[430, -165], [330, 176]]) as [number, number][]) {
    rows.segments(dashes(onFloor(-s, t).setY(0.4), onFloor(s, t).setY(0.4)), soft)
  }
  const rig = new Rig(studio)
  root.add(rig.root)
  const rail = rig.add(rows)
  rail.name = 'print'

  // ── Piezas ───────────────────────────────────────────────────
  /** Lo impreso de una pieza: la banda, que puede crecer, y lo que va encima. */
  const build = (kind: Kind, n: number) => {
    const body = studio.part()
    const band = studio.part()
    const art = studio.part()
    const slab = (w: number, h: number, d: number) => body.box(w, h, d, 0, 0, 0, paper)
    let hasBand = true
    switch (kind) {
      case 'pouch': {
        // Cada sabor, con su tono; la etiqueta es siempre la misma.
        const tone = studio.wash([1, 0.87, 0.97, 0.82, 0.92][n]!)
        // La bolsa es brillante: de frente se oscurece menos que una plancha.
        const soup: Paint = { ...tone, front: tone.side.clone().lerp(tone.front, 0.35), side: tone.top }
        for (const side of [1, -1]) {
          const skin = wrap(patch(0, 0, POUCH.w, POUCH.h, side > 0 ? 14 : 6, side > 0 ? 20 : 8), pillow)
          const p = skin.getAttribute('position')
          for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * waist(p.getY(i)))
          if (side < 0) skin.rotateY(Math.PI)
          skin.computeVertexNormals()
          body.solid(skin, soup, false)
        }
        const edge = Array.from({ length: 25 }, (_, i) => (i / 24 - 0.5) * POUCH.h)
        const rim = (side: number) => edge.map((y) => new Vector3((side * POUCH.w * waist(y)) / 2, y, 0.2))
        body.path([...rim(1), ...rim(-1).reverse(), rim(1)[0]!], soup.line)
        for (const y of [-1, 1]) {
          const v = y * (POUCH.h / 2 - POUCH.seal + 1)
          body.path([new Vector3(-POUCH.w / 2, v, 1), new Vector3(POUCH.w / 2, v, 1)], soup.line)
        }
        // Los pliegues que el sello le hace al plástico.
        for (const y of [-1, 1]) for (const x of [-19, -11, -4, 5, 12.5, 19.5]) {
          const v = POUCH.h / 2 - POUCH.seal
          const length = 3 + Math.abs(Math.sin(x * 2.3 + y)) * 3
          body.path([v, v - length / 2, v - length].map((h) => new Vector3(x, y * h, pillow(x, y * h) + 0.4)), soup.line)
        }
        const [lw, lh] = [POUCH.w * 0.66, POUCH.h * 0.6]
        // La etiqueta llega con la banda: antes, la bolsa es solo sopa.
        band.solid(wrap(patch(0, 0, lw, lh, 24, 16), pillow, 0.5), white, false)
        band.solid(wrap(patch(0, lh / 2 - 8.5, lw, 15, 24, 4), pillow, 0.8), green, false)
        print(art, WORDMARK, lw * 0.8, 0, lh / 2 - 8.5, pillow, white, 1.1)
        // El sabor, en grande, y los datos.
        for (const [x, y, w, h] of [[-3.5, 2.4, 20, 5.2], [-6, -4.6, 15, 5.2], [0, -11.6, 27, 1.5], [-3.5, -15.4, 20, 1.5]] as const) {
          art.solid(wrap(patch(x, y, w, h, 8, 1), pillow, 0.9), h > 2 ? green : mint, false)
        }
        break
      }
      case 'leaflet': {
        // Dos caras unidas por el lomo, que queda adelante.
        for (const side of [-1, 1]) {
          const lean = (geometry: BufferGeometry) => geometry.translate((side * PAGE.w) / 2, 0, 0).rotateY((side * (Math.PI - PAGE.open)) / 2)
          body.solid(lean(slabGeometry(PAGE.w, PAGE.h, 0.9)), primed)
          band.solid(lean(patch(0, 11, PAGE.w - 0.6, 16, 12, 1).translate(0, 0, 0.8)), green, false)
          for (const [y, w] of [[-4, 0.7], [-9, 0.5], [-14, 0.62]] as const) {
            art.solid(lean(patch(0, y, PAGE.w * w, 1.6, 4, 1).translate(0, 0, 0.9)), mint, false)
          }
          if (side > 0) {
            const k = (PAGE.w * 0.78) / WORDMARK.width
            for (const line of WORDMARK.lines) art.solid(lean(ribbon(line.map(([a, b]): Pt => [a * k, 11 + b * k]), WORDMARK.stroke * k).translate(0, 0, 1.1)), white, false)
          }
        }
        break
      }
      case 'front': {
        const outline = Array.from({ length: 19 }, (_, i): Pt => {
          const x = lerp(DESK.w / 2, -DESK.w / 2, i / 18)
          return [x, -bow(x, 0)]
        })
        const back = [...outline].reverse().map(([x, z]): Pt => [x, z + 4])
        body.solid(new ExtrudeGeometry(toShape([...outline, ...back]), { depth: PANEL_H, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -PANEL_H / 2, 0), paper, 30)
        body.solid(wrap(patch(0, 0, DESK.w - 1, PANEL_H - 1, 32, 1), bow, 0.35), primed, false)
        band.solid(wrap(patch(0, 0, DESK.w - 1, PANEL_H, 32, 1), bow, 0.7), green, false)
        // La sopa, y encima el dibujo.
        art.solid(wrap(new CircleGeometry(1, 32).scale(22.5, 4.6, 1).translate(CUP_X + 9.6, 7.6, 0), bow, 1), mint, false)
        print(art, CUP, 74, CUP_X, 0, bow, white, 1.3)
        for (const [y, w] of [[14, 92], [-3, 118]] as const) art.solid(wrap(patch(TEXT_X + w / 2, y, w, 12, 10, 1), bow, 1.1), mint, false)
        for (const [y, w] of [[-17, 124], [-24, 84]] as const) art.solid(wrap(patch(TEXT_X + w / 2, y, w, 2.2, 10, 1), bow, 1.1), white, false)
        break
      }
      case 'side':
        slab(SIDE_W, PANEL_H, 5)
        body.solid(patch(0, 0, SIDE_W - 1, PANEL_H - 1, 1, 1).translate(0, 0, 2.75), primed, false)
        band.solid(wrap(patch(0, 0, SIDE_W - 1, PANEL_H, 16, 1), flat, 3), green, false)
        break
      case 'sign':
        slab(SIGN.w, SIGN.h, SIGN.d)
        body.solid(patch(0, 0, SIGN.w - 1, SIGN.h - 1, 1, 1).translate(0, 0, SIGN.d / 2 + 0.3), primed, false)
        band.solid(wrap(patch(0, 0, SIGN.w - 1, SIGN.h - 1, 32, 1), flat, SIGN.d / 2 + 0.6), green, false)
        print(art, WORDMARK, SIGN.w * 0.74, 0, 0, flat, white, SIGN.d / 2 + 1.1)
        break
      case 'top':
      case 'base': {
        const thick = kind === 'top' ? DESK.top : DESK.base
        body.solid(new ExtrudeGeometry(deskShape(kind === 'top' ? 5 : 2), { depth: thick, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -thick / 2, 0), board, 30)
        hasBand = false
        break
      }
      case 'pole':
        body.solid(new CylinderGeometry(POLE.r, POLE.r, POLE.length, 14), paper, 40)
        hasBand = false
        break
    }
    const slot = rig.add(body)
    slot.name = kind
    if (!hasBand) return { slot, prints: [] }
    const prints = [band, art].map((part) => rig.add(part, { sweep: true }))
    prints.forEach((s) => (s.name = 'print'))
    return { slot, prints }
  }

  const data = items(compact)
  const count: Partial<Record<Kind, number>> = {}
  const pieces = data.map(({ kind, travel }) => {
    const n = (count[kind] = (count[kind] ?? -1) + 1)
    const piece = build(kind, n)
    // La banda pasa por la mesa de izquierda a derecha.
    const [x, , z] = travel.poses[1].p
    return { ...piece, kind, travel, order: x - z }
  })
  const orders = pieces.map((p) => p.order)
  const [first, last] = [Math.min(...orders), Math.max(...orders)]
  rig.close()

  const views = VIEWS[compact ? 'compact' : 'wide']
  const frame = compact ? { width: 460, height: 470 } : { width: 940, height: 470 }
  const close = compact ? 0.92 : 1
  const view = (state: HowState) => {
    const { zoom, y } = viewAt(views, state.stage, [compact ? [0, 0.66] : [0.05, 0.8], [0, 1], compact ? [0.4, 0.95] : [0.1, 0.8]], undefined, [0.05, 0, compact ? 0.1 : 0.04])
    const t = landing(state)
    return { zoom: lerp(zoom, LANDED.zoom * close, t), y: lerp(y, LANDED.y, t) }
  }
  const stamp = (print: Slot | undefined, piece: Slot, shown: number, tall = 1) => {
    if (!print) return
    print.position.copy(piece.position)
    print.quaternion.copy(piece.quaternion)
    print.scale.copy(piece.scale)
    print.scale.y *= tall
    print.shown = shown
  }

  return {
    root,
    frame,
    view,
    alive: () => false,
    update(state: HowState) {
      const { stage } = state
      const camera = view(state)
      const still: Triple = stage < 1 ? [0, camera.y - views[0].y, 0] : [0, 0, 0]
      const [label, assemble] = [between(stage, 1), between(stage, 2)]

      for (const { slot, kind, travel, order, prints } of pieces) {
        place(slot, travel, stage, still)
        const from = ((order - first) / (last - first)) * 0.56
        // Da un saltito cuando la banda la toca.
        if (label > 0 && label < 1 && prints.length) slot.position.y += Math.sin(Math.PI * range(label, from, from + 0.44)) * 14
        if (kind === 'sign' && stage >= 3) slot.position.y -= DROP * landing(state)
        // En el stand, las planchas van verdes enteras.
        const tall = kind === 'front' || kind === 'side' ? lerp(BAND, 0.995, range(assemble, 0.4, 0.9)) : 1
        stamp(prints[0], slot, range(label, from, from + 0.34), tall)
        stamp(prints[1], slot, range(label, from + 0.1, from + 0.44))
      }

      rail.shown = range(between(stage, 0), 0.3, 0.9) * (1 - range(assemble, 0, 0.4))
      rig.commit()
      settleShadow(shadow, lerp(1040, 700, assemble), lerp(520, 480, assemble), 0, camera, frame)
    },
  }
}

function slabGeometry(w: number, h: number, d: number) {
  return new ExtrudeGeometry(toShape([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]), { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2)
}
