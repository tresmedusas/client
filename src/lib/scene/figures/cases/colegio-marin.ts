/**
 * El proceso del Colegio Marín: su edificio. Las partes de la fachada flotan
 * sueltas, se ordenan en el piso por tipo (cada tema, en su lugar), suben
 * planta por planta y, al final, el pórtico de entrada, en el azul del
 * colegio, entra con el scroll.
 *
 * La fachada sale de la foto del caso (`static/casos/colegio-marin.webp`): dos
 * plantas de tramos iguales entre pilastras, franjas de ladrillo, celosías
 * azules, un friso de arquitos bajo cada cornisa, almenas con pilares, el
 * frontón con el nombre y el cuerpo de entrada que sale hacia adelante.
 */
import { Euler, Group, Matrix4, Quaternion, Vector3, type PointsMaterial } from 'three'
import { clamp01, type HowState } from '../../how-work-look.js'
import { CAMERA_DIR, type Kit, RIGHT } from '../kit.js'
import type { BuildFigure } from '../pieces.js'
import { accentSkin, approach, Batch, block, join, lerp, panel, paperSkin, rect, seeded, shifted, span, strokes, tintSkin, type Point, type Solid } from './left-batch.js'

/** Medidas del edificio, en px de diseño. */
const BAY = 58
const DEPTH = 92
const PLINTH = 7
const LOW = 60
const HIGH = 56
const CORNICE = 5
const SKIN = 7
const PILASTER = 9
/** El cuerpo de entrada: ocupa dos tramos y sale hacia adelante. */
const HALL = { w: 108, d: 40, h: 58 } as const
const PORCH = { w: 84, d: 46, h: 46 } as const
/** Altura de la segunda planta y de la terraza. */
const SECOND = PLINTH + LOW + CORNICE
const ROOF = SECOND + HIGH + CORNICE

export const KINDS = ['slab', 'wall', 'hall', 'window', 'pilaster', 'frieze', 'merlon', 'pier', 'porch'] as const
export type Kind = (typeof KINDS)[number]

export interface Part {
  kind: Kind
  /** El cuerpo que lleva (varias partes comparten el mismo). */
  solid: string
  /** Lugar y giro (sobre y) en el edificio terminado. */
  home: Vector3
  turn: number
  /** Etapa en la que llega a su lugar (2 las plantas, 3 el remate) y cuándo, dentro de ella (0 a 1). */
  stage: 2 | 3
  order: number
  /** Desde dónde entra al apoyarse. */
  from: Vector3
  /** Radio aproximado, para repartir las sueltas. */
  size: number
}

const bays = (compact: boolean) => (compact ? 5 : 9)
/** Tramo donde empieza la entrada. */
const hallAt = (compact: boolean) => (compact ? 1 : 3)

/** Todas las partes del edificio. */
export function parts(compact: boolean): Part[] {
  const n = bays(compact)
  const width = n * BAY
  const x0 = -width / 2
  const front = DEPTH / 2
  const out: Part[] = []
  const add = (kind: Kind, solid: string, home: [number, number, number], order: number, size: number, { turn = 0, stage = 2 as 2 | 3, from = [0, 46, 0] as [number, number, number] } = {}) =>
    out.push({ kind, solid, home: new Vector3(...home), turn, stage, order, from: new Vector3(...from), size })
  const outward: [number, number, number] = [0, 10, 54]
  const sideways: [number, number, number] = [54, 10, 0]
  const hall = hallAt(compact)
  const hallX = x0 + (hall + 1) * BAY
  const right = width / 2
  const across = (i: number, count: number) => i / Math.max(1, count - 1)

  // Tres losas por nivel: zócalo, entrepiso y terraza.
  const slabs = compact ? 2 : 3
  for (const [level, y] of [0, PLINTH + LOW, SECOND + HIGH].entries()) {
    for (let i = 0; i < slabs; i++) add('slab', level === 0 ? 'plinth' : 'slab', [x0 + (width / slabs) * (i + 0.5), y, 0], [0, 0.42, 0.86][level]! + 0.03 * i, 60)
  }

  for (const [floor, y] of [PLINTH, SECOND].entries()) {
    const base = floor === 0 ? 0.1 : 0.5
    const tag = floor === 0 ? 'low' : 'high'
    const h = floor === 0 ? LOW : HIGH
    for (let i = 0; i < n; i++) {
      const x = x0 + (i + 0.5) * BAY
      const covered = floor === 0 && (i === hall || i === hall + 1)
      const at = base + 0.03 + across(i, n) * 0.07
      add('wall', `${tag}-wall`, [x, y, front - SKIN], at, 32)
      if (!covered) add('window', `${tag}-window`, [x, y, front], at + 0.1, 17, { from: outward })
      add('frieze', 'frieze', [x, y + h - 12, front], at + 0.17, 22, { from: outward })
    }
    for (let i = 0; i <= n; i++) add('pilaster', `${tag}-pilaster`, [x0 + i * BAY + (i === 0 ? PILASTER / 2 : i === n ? -PILASTER / 2 : 0), y, front], base + 0.1 + across(i, n + 1) * 0.07, 20, { from: outward })
    // El costado que se ve: dos tramos, un poco más angostos.
    for (let i = 0; i < 2; i++) {
      const z = front - SKIN - (i + 0.5) * ((DEPTH - SKIN * 2) / 2)
      add('wall', `${tag}-side`, [right - SKIN, y, z], base + 0.08 + i * 0.02, 28, { turn: Math.PI / 2 })
      add('window', `${tag}-window`, [right, y, z], base + 0.2 + i * 0.02, 17, { turn: Math.PI / 2, from: sideways })
      add('frieze', 'side-frieze', [right, y + h - 12, z], base + 0.26 + i * 0.02, 18, { turn: Math.PI / 2, from: sideways })
    }
    // El fondo y el otro costado, lisos.
    for (let i = 0; i < slabs; i++) add('slab', `${tag}-back`, [x0 + (width / slabs) * (i + 0.5), y, -front + SKIN / 2], base - 0.02 + i * 0.015, 50)
    add('slab', `${tag}-end`, [x0 + SKIN / 2, y, 0], base + 0.01, 40, { turn: Math.PI / 2 })
  }

  // El cuerpo de entrada llega con la planta baja, y su terraza con el remate.
  const hallZ = front + HALL.d / 2
  add('hall', 'hall', [hallX, 0, hallZ], 0.4, 60, { from: [0, 20, 70] })
  add('hall', 'hall-roof', [hallX, PLINTH + HALL.h, hallZ], 0.5, 50, { from: [0, 50, 20] })

  // El remate: almenas, pilares y el frontón con el nombre.
  const top = { stage: 3 as const, from: [0, 36, 0] as [number, number, number] }
  for (let i = 0; i < n; i++) {
    const x = x0 + (i + 0.5) * BAY
    add('merlon', 'merlon', [x, ROOF, -front + 5], 0.04 + across(i, n) * 0.2, 22, top)
    const titled = i === hall || i === hall + 1
    if (!titled) add('merlon', 'merlon', [x, ROOF, front - 5], 0.16 + across(i, n) * 0.24, 22, top)
  }
  add('hall', 'pediment', [hallX, ROOF, front - 5], 0.42, 40, top)
  for (let i = 0; i < 2; i++) add('merlon', 'side-merlon', [right - 5, ROOF, (i - 0.5) * (DEPTH / 2 - 4)], 0.36 + i * 0.05, 18, { ...top, turn: Math.PI / 2 })
  for (let i = 0; i <= n; i++) {
    const x = x0 + i * BAY + (i === 0 ? 5.5 : i === n ? -5.5 : 0)
    // El frontón ocupa el lugar del pilar del medio.
    if (i !== hall + 1) add('pier', 'pier', [x, ROOF, front - 5], 0.3 + across(i, n + 1) * 0.3, 11, top)
    add('pier', 'pier', [x, ROOF, -front + 5], 0.28, 11, top)
  }
  const hallTop = PLINTH + HALL.h + CORNICE
  add('merlon', 'hall-merlon', [hallX, hallTop, front + HALL.d - 4], 0.5, 30, top)
  for (const s of [-1, 1]) {
    add('merlon', 'hall-side', [hallX + s * (HALL.w / 2 - 4), hallTop, hallZ - 2], 0.54, 16, { ...top, turn: Math.PI / 2 })
    add('pier', 'pier', [hallX + s * (HALL.w / 2 - 4.5), hallTop, front + HALL.d - 4.5], 0.6, 11, top)
  }
  add('porch', 'porch', [hallX, 0, front + HALL.d], 1, 46, { stage: 3, from: [0, 0, 66] })
  return out
}

/** Cuánto entró el pórtico (0 a 1): encaja en la pausa de la última etapa, con el scroll. */
export const porchOf = ({ stage, dwell }: Pick<HowState, 'stage' | 'dwell'>) => (stage >= 3 ? span(dwell, 0.12, 0.8) : 0)

/** Dónde va cada parte en el piso, ordenada por tipo: su lugar y su giro. */
export function shelf(all: readonly Part[], compact: boolean): { p: Vector3; r: Euler }[] {
  /** Centro de cada grupo (x, z) en el piso. */
  const spot: Record<Kind, readonly [number, number]> = compact
    ? { slab: [-92, -204], wall: [84, -176], hall: [-88, 128], porch: [150, 262], window: [86, 124], pilaster: [-140, 262], frieze: [-66, 262], merlon: [8, 262], pier: [76, 262] }
    : { slab: [-304, -150], wall: [68, -150], hall: [214, -140], porch: [276, 160], window: [-268, 150], pilaster: [-142, 160], frieze: [-34, 156], merlon: [92, 156], pier: [188, 160] }
  const total = Object.fromEntries(KINDS.map((k) => [k, all.filter((p) => p.kind === k).length])) as Record<Kind, number>
  const seen = Object.fromEntries(KINDS.map((k) => [k, 0])) as Record<Kind, number>
  const pile = { flat: 0, lying: 0 }
  // Las que se van primero quedan arriba de la pila y adelante de su grupo: ninguna sale atravesando a otra.
  const lastFirst = all.map((_, i) => i).sort((a, b) => all[b]!.stage - all[a]!.stage || all[b]!.order - all[a]!.order || a - b)
  const out: { p: Vector3; r: Euler }[] = []
  for (const index of lastFirst) out[index] = place(all[index]!)
  return out

  function place(part: Part): { p: Vector3; r: Euler } {
    const i = seen[part.kind]++
    const count = total[part.kind]
    const [x, z] = spot[part.kind]
    const flat = new Euler()
    /** En filas de `cols`, centradas en el grupo. */
    const grid = (cols: number, dx: number, dz: number) => {
      const rows = Math.ceil(count / cols)
      return new Vector3(x + ((i % cols) - (cols - 1) / 2) * dx, 0, z + (Math.floor(i / cols) - (rows - 1) / 2) * dz)
    }
    switch (part.kind) {
      case 'slab': {
        // Las losas en una pila y los muros lisos, acostados, en otra: al lado o, en un teléfono, adelante.
        const lying = part.solid.endsWith('back') || part.solid.endsWith('end')
        const stack = lying ? 'lying' : 'flat'
        const y = pile[stack]
        pile[stack] += part.solid === 'plinth' || lying ? 7.6 : 5.6
        return lying ? { p: new Vector3(compact ? x : x + 192, y + SKIN / 2, (compact ? z + 88 : z) + (part.solid.startsWith('low') ? LOW : HIGH) / 2), r: new Euler(-Math.PI / 2, 0, 0) } : { p: new Vector3(x, y, z), r: flat }
      }
      case 'wall':
        return { p: grid(2, BAY + 12, 15), r: flat }
      case 'window':
        return { p: grid(compact ? 4 : 5, 30, 34), r: flat }
      case 'pilaster':
        return { p: grid(compact ? 3 : 4, 24, 24), r: flat }
      case 'frieze': {
        // Acostados, en pilas de cuatro.
        const stack = Math.floor(i / 4)
        const stacks = Math.ceil(count / 4)
        return { p: new Vector3(x + ((stack % 2) - 0.5) * (compact ? 0 : 58), (i % 4) * 4, z + (Math.floor(stack / (compact ? 1 : 2)) - ((compact ? stacks : Math.ceil(stacks / 2)) - 1) / 2) * 26 + 6), r: new Euler(-Math.PI / 2, 0, 0) }
      }
      case 'merlon':
        return { p: grid(compact ? 1 : 2, 56, compact ? 12 : 13), r: flat }
      case 'pier':
        return { p: grid(compact ? 2 : 3, 24, 26), r: flat }
      case 'hall':
        // El cuerpo, su terraza y el frontón, sin tocarse: el frontón espera lejos de donde sube el edificio.
        if (part.solid === 'pediment' && !compact) return { p: new Vector3(344, 0, -30), r: flat }
        return { p: new Vector3(x, 0, z + (part.solid === 'hall' ? 0 : part.solid === 'hall-roof' ? (compact ? -46 : 46) : 60)), r: flat }
      case 'porch':
        return { p: new Vector3(x, 0, z - PORCH.d / 2), r: flat }
    }
  }
}

// ── Cuerpos ────────────────────────────────────────────────────
/** Superficies: 0 la piedra, 1 el azul, 2 las franjas de ladrillo, 3 los frisos y las almenas. */
const BLUE = 1
const BRICK = 2
const TINT = 3

/** Un vano: rectangular, o con el arco rebajado de la planta baja. */
function opening(w: number, h: number, y: number, arch: number): Point[] {
  const out: Point[] = [[-w / 2, y], [w / 2, y]]
  if (!arch) return [...out, [w / 2, y + h], [-w / 2, y + h]]
  for (let i = 0; i <= 8; i++) {
    const t = i / 8
    out.push([lerp(w / 2, -w / 2, t), y + h - arch + Math.sin(Math.PI * t) * arch])
  }
  return out
}

const LOW_WINDOW = { w: 20, h: 35, y: 9, arch: 3.5 } as const
const HIGH_WINDOW = { w: 17, h: 31, y: 8, arch: 0 } as const
type Vano = typeof LOW_WINDOW | typeof HIGH_WINDOW

/** Un tramo de muro con su vano y las franjas de ladrillo. */
function wall(w: number, h: number, hole: Vano | null): Solid {
  const out = [panel(rect(w, h, 0, h / 2), SKIN, { holes: hole ? [opening(hole.w, hole.h, hole.y, hole.arch)] : [] })]
  for (let y = 5; y < h - 14; y += 10) {
    const open = hole && y + 5 > hole.y - 1 && y < hole.y + hole.h + 1 ? hole.w / 2 + 3.5 : 0
    if (!open) out.push(panel(rect(w, 5, 0, y + 2.5), 0.5, { z0: SKIN, skin: BRICK, outline: false }))
    else for (const s of [-1, 1]) out.push(panel(rect(w / 2 - open, 5, (s * (w / 2 + open)) / 2, y + 2.5), 0.5, { z0: SKIN, skin: BRICK, outline: false }))
  }
  return join(...out)
}

/** Un muro liso, con sus franjas del lado que se ve. */
function plain(w: number, h: number): Solid {
  const out = [block(w, h, SKIN)]
  for (let y = 5; y < h - 8; y += 10) out.push(panel(rect(w, 5, 0, y + 2.5), 0.4, { z0: SKIN / 2, skin: BRICK, outline: false }))
  return join(...out)
}

/** Una losa: su canto es la cornisa, una línea azul que recorre el edificio. */
const cornice = (w: number, h: number, d: number) =>
  join(block(w, h, d), panel(rect(w, h - 1.6, 0, h / 2), 0.4, { z0: d / 2, skin: TINT, outline: false }), shifted(block(0.4, h - 1.6, d, { skin: TINT }), w / 2 + 0.2, 0.8, 0))

/** Una ventana: la carpintería azul, la moldura que la corona y el alféizar. */
function windowUnit({ w, h, y, arch }: Vano): Solid {
  const leaf = panel(opening(w - 0.6, h - 0.3, y + 0.1, arch), 3, { z0: -2.4, skin: BLUE })
  const z = 0.9
  const lines = [0, y + 1, z, 0, y + h - 1, z]
  const step = arch ? 7.5 : 3.6
  for (let at = y + step; at < y + h - arch - 1; at += step) lines.push(-w / 2 + 2, at, z, -1.4, at, z, 1.4, at, z, w / 2 - 2, at, z)
  const m = 3
  const top = y + h
  const low = top - 9
  // La moldura baja apenas a los costados y se abre en dos hombros, como en la foto.
  const inner = arch
    ? Array.from({ length: 9 }, (_, i): Point => [lerp(w / 2, -w / 2, i / 8), top - arch + Math.sin((Math.PI * i) / 8) * arch])
    : ([[w / 2, top], [-w / 2, top]] as Point[])
  const outer = arch
    ? Array.from({ length: 9 }, (_, i): Point => [lerp(-w / 2 - m, w / 2 + m, i / 8), top - arch + m + Math.sin((Math.PI * i) / 8) * arch])
    : ([[-w / 2 - m, top + m], [w / 2 + m, top + m]] as Point[])
  const hood: Point[] = [[w / 2, low], ...inner, [-w / 2, low], [-w / 2 - m - 3, low], [-w / 2 - m - 3, low + 3], [-w / 2 - m, low + 3], ...outer, [w / 2 + m, low + 3], [w / 2 + m + 3, low + 3], [w / 2 + m + 3, low]]
  return join(leaf, strokes(lines, BLUE), panel(hood, 3), block(w + 7, 2.6, 4, { y: y - 2.6, z: 2 }))
}

/** Una tira de friso: los arquitos cuelgan bajo la cornisa. */
function frieze(w: number, arches: number): Solid {
  const pitch = w / arches
  const r = pitch * 0.33
  const points: Point[] = [[w / 2, 12], [-w / 2, 12], [-w / 2, 1]]
  for (let i = 0; i < arches; i++) {
    const cx = -w / 2 + (i + 0.5) * pitch
    points.push([cx - r, 1])
    for (let k = 0; k <= 6; k++) points.push([cx - Math.cos((k / 6) * Math.PI) * r, 4.6 + Math.sin((k / 6) * Math.PI) * r])
    points.push([cx + r, 1])
  }
  points.push([w / 2, 1])
  return panel(points, 3, { skin: TINT })
}

/** Un pretil con almenas. */
function merlons(w: number, count: number, skin = TINT): Solid {
  const pitch = w / count
  const points: Point[] = [[-w / 2, 0], [w / 2, 0], [w / 2, 5]]
  for (let i = count - 1; i >= 0; i--) {
    const cx = -w / 2 + (i + 0.5) * pitch
    const half = pitch * 0.29
    points.push([cx + half, 5], [cx + half, 11], [cx - half, 11], [cx - half, 5])
  }
  points.push([-w / 2, 5])
  return panel(points, 6, { z0: -3, skin })
}

/** Un pilar del pretil, con su remate dentado. */
function pier(): Solid {
  const teeth = [-1, 1].flatMap((sx) => [-1, 1].map((sz) => block(3.6, 3.4, 3.6, { x: sx * 4.2, y: 19.5, z: sz * 4.2 })))
  return join(block(9.6, 16, 9.6), block(12.4, 3.5, 12.4, { y: 16 }), ...teeth)
}

const pilaster = (h: number) => join(block(PILASTER, h, 4, { z: 2 }), block(PILASTER + 2.4, 6, 5.4, { z: 2.7 }))

/** El cuerpo de entrada, con su zócalo, la puerta y las ventanas angostas. */
function hall(): Solid {
  const { w, d, h } = HALL
  const out = [block(w + 6, PLINTH, d + 3, { z: 1.5 }), block(w, h, d, { y: PLINTH })]
  for (let y = PLINTH + 5; y < PLINTH + h - 14; y += 10) {
    out.push(panel(rect(w, 5, 0, y + 2.5), 0.5, { z0: d / 2, skin: BRICK, outline: false }))
    out.push(shifted(block(0.5, 5, d, { skin: BRICK }), w / 2 + 0.25, y, 0))
  }
  // Las esquinas de piedra.
  for (const s of [-1, 1]) out.push(block(11, h, 3, { x: s * (w / 2 - 4), y: PLINTH, z: d / 2 + 1.5 }))
  out.push(block(3, h, 11, { x: w / 2 + 1.5, y: PLINTH, z: d / 2 - 2.5 }))
  out.push(panel(opening(26, 38, PLINTH, 0), 2.4, { z0: d / 2, skin: BLUE }), strokes([0, PLINTH, d / 2 + 2.7, 0, PLINTH + 38, d / 2 + 2.7], BLUE))
  out.push(shifted(block(2.4, 34, 9, { skin: BLUE }), w / 2 + 1.2, PLINTH + 10, -3))
  return join(...out)
}

const hallRoof = () => shifted(cornice(HALL.w + 7, CORNICE, HALL.d + 5), 0, 0, 1)

/** El frontón con la placa del nombre. */
function pediment(): Solid {
  const w = BAY * 2 - 13
  const plate = (inset: number, z: number) => {
    const [l, r, b, t] = [-w / 2 + inset, w / 2 - inset, inset * 0.6 + 1, 25 - inset * 0.6]
    return [l, b, z, r, b, z, r, b, z, r, t, z, r, t, z, l, t, z, l, t, z, l, b, z]
  }
  const words = [[-26, 15.5, 26], [-19, 10, 19]].flatMap(([a, y, b]) => [a!, y!, 5.4, b!, y!, 5.4])
  return join(block(w, 26, 9), block(w + 5, 3.4, 12, { y: 26 }), panel(rect(w - 18, 13.2, 0, 13), 0.2, { z0: 4.5, skin: BRICK, outline: false }), strokes(plate(9, 4.8)), strokes(words))
}

/** El pórtico: cuatro pilares, la losa, el friso y sus almenas. Todo en el color del colegio. */
function porch(): Solid {
  const { w, d, h } = PORCH
  const pillars = [-1, 1].flatMap((s) => [d - 5.5, 5].map((z) => join(block(9, h, 9, { x: s * (w / 2 - 5.5), z }), block(11.5, 7, z > 10 ? 11.5 : 9, { x: s * (w / 2 - 5.5), z: z > 10 ? z : 5.5 }))))
  const beam = [block(w, 9, 7, { y: h, z: d - 5.5 }), ...[-1, 1].map((s) => block(7, 9, d - 9, { x: s * (w / 2 - 5.5), y: h, z: (d - 9) / 2 }))]
  return join(
    ...pillars,
    ...beam,
    block(w + 5, 4.4, d + 2, { y: h + 9, z: d / 2 + 0.4 }),
    shifted(merlons(w + 2, 9), 0, h + 13.4, d - 3),
    ...[-1, 1].map((s) => {
      const strip = Array.from({ length: 4 }, (_, i) => block(5, 6, 5, { x: s * (w / 2 - 2), y: h + 18.4, z: 4 + i * 9.4 }))
      return join(block(6, 5, d - 7, { x: s * (w / 2 - 2), y: h + 13.4, z: (d - 7) / 2 }), ...strip)
    }),
  )
}

function solids(compact: boolean): Record<string, Solid> {
  const run = (bays(compact) * BAY) / (compact ? 2 : 3)
  const side = (DEPTH - SKIN * 2) / 2
  return {
    plinth: cornice(run, PLINTH, DEPTH + 8),
    slab: cornice(run, CORNICE, DEPTH + 10),
    'low-wall': wall(BAY, LOW, LOW_WINDOW),
    'high-wall': wall(BAY, HIGH, HIGH_WINDOW),
    'low-side': wall(side, LOW, LOW_WINDOW),
    'high-side': wall(side, HIGH, HIGH_WINDOW),
    'low-window': windowUnit(LOW_WINDOW),
    'high-window': windowUnit(HIGH_WINDOW),
    'low-pilaster': pilaster(LOW),
    'high-pilaster': pilaster(HIGH),
    'low-back': plain(run, LOW),
    'high-back': plain(run, HIGH),
    'low-end': plain(DEPTH - SKIN * 2, LOW),
    'high-end': plain(DEPTH - SKIN * 2, HIGH),
    frieze: frieze(BAY - PILASTER, 5),
    'side-frieze': frieze(side - 2, 4),
    merlon: merlons(BAY - 12, 4),
    'side-merlon': merlons(DEPTH / 2 - 14, 3),
    'hall-merlon': merlons(HALL.w - 22, 8),
    'hall-side': merlons(HALL.d - 18, 2),
    pier: pier(),
    hall: hall(),
    'hall-roof': hallRoof(),
    pediment: pediment(),
    porch: porch(),
  }
}

/** Las partes sueltas: repartidas en la pantalla y cada una a su profundidad, así ninguna atraviesa a otra. */
export function scatter(all: readonly Part[], compact: boolean): { p: Vector3; r: Euler }[] {
  const random = seeded(17)
  const up = new Vector3().crossVectors(CAMERA_DIR, RIGHT).normalize()
  const taken: { s: number; v: number; r: number }[] = []
  const out: { p: Vector3; r: Euler }[] = []
  // Las grandes primero: las chicas llenan los huecos.
  const bySize = all.map((_, i) => i).sort((a, b) => all[b]!.size - all[a]!.size || a - b)
  bySize.forEach((i, rank) => {
    const r = all[i]!.size * 0.62
    let best = { s: 0, v: 0, free: -Infinity }
    for (let k = 0; k < 120; k++) {
      const angle = random() * Math.PI * 2
      const radius = Math.sqrt(random())
      const s = Math.cos(angle) * radius * (compact ? 200 : 432)
      const v = Math.sin(angle) * radius * (compact ? 175 : 138)
      let free = 60
      for (const o of taken) free = Math.min(free, Math.hypot(o.s - s, o.v - v) - o.r - r)
      if (free > best.free) best = { s, v, free }
    }
    taken.push({ s: best.s, v: best.v, r })
    // Las grandes atrás, las chicas adelante.
    const depth = -1000 + (rank / all.length) * 2000
    out[i] = {
      p: new Vector3(0, 60, 0).addScaledVector(RIGHT, best.s).addScaledVector(up, best.v).addScaledVector(CAMERA_DIR, depth),
      r: new Euler((random() - 0.5) * 1.5, (random() - 0.5) * 1.8, (random() - 0.5) * 1.5),
    }
  })
  return out
}

/** Giro de la figura en cada etapa, en rad: la fachada va de frente y al final se abre hacia la entrada. */
const YAW = [0.42, 0.42, 0.42, 0.34] as const

export const buildColegioMarin: BuildFigure = (kit: Kit, _look, compact) => {
  const all = parts(compact)
  const loose = scatter(all, compact)
  const sorted = shelf(all, compact)
  const bodies = solids(compact)
  const width = bays(compact) * BAY

  const root = new Group()
  const grid = kit.dotGrid(compact ? 280 : 420)
  const dots = grid.material as PointsMaterial
  dots.transparent = true
  root.add(grid)
  const shadow = kit.shadow(1, 1)
  root.add(shadow)

  const paper = paperSkin(kit)
  const accent = accentSkin(kit)
  /** El ladrillo: el azul del colegio, bien claro. */
  const brick = tintSkin(accent, 0.86)
  /** Los frisos y las almenas: un paso más claros que las celosías. */
  const soft = tintSkin(accent, 0.75)
  const skins = [paper, accent, brick, soft]
  const batch = new Batch(kit, all.map((part) => bodies[part.solid]!))
  root.add(batch.root)

  const back = new Matrix4().makeRotationY(-YAW[0])
  const undo = new Quaternion().setFromRotationMatrix(back)
  const poses = all.map((part, i) => ({
    air: { p: loose[i]!.p.clone().applyMatrix4(back), q: undo.clone().multiply(new Quaternion().setFromEuler(loose[i]!.r)) },
    floor: { p: sorted[i]!.p, q: new Quaternion().setFromEuler(sorted[i]!.r) },
    home: { p: part.home, q: new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), part.turn) },
  }))

  /** Puesto de cada parte, contado de atrás hacia adelante, al bajar al piso y al subir a su lugar: es su carril. */
  const away = CAMERA_DIR.clone().applyAxisAngle(new Vector3(0, 1, 0), -YAW[1])
  const ranks = (compare: (a: number, b: number) => number) => {
    const out: number[] = []
    // Un carril es tan ancho como su parte: las losas necesitan mucho más aire que un pilar.
    const lane = (i: number) => all[i]!.size ** 2
    const total = all.reduce((sum, _, i) => sum + lane(i), 0)
    let at = 0
    for (const i of all.map((_, i) => i).sort((a, b) => compare(a, b) || a - b)) {
      out[i] = at / total
      at += lane(i)
    }
    return out
  }
  const group = (i: number) => KINDS.indexOf(all[i]!.kind)
  const landing = ranks((a, b) => group(a) - group(b) || sorted[a]!.p.dot(away) - sorted[b]!.p.dot(away))
  const rising = ranks((a, b) => all[a]!.stage - all[b]!.stage || all[a]!.order - all[b]!.order)

  const toward = new Vector3()
  const from = new Vector3()
  const to = new Vector3()
  const m = new Matrix4()
  const p = new Vector3()
  const q = new Quaternion()
  const size = new Vector3()
  const UP = new Vector3(0, 1, 0)
  /** Sueltas van más chicas: se distingue cada parte, y crecen al bajar. */
  const small = compact ? 0.6 : 0.68
  const zoom = compact ? [0.86, 0.74, 0.9, 1.04] : [0.92, 0.84, 0.88, 1.06]
  const eye = compact ? [60, 12, 26, 72] : [60, 48, 40, 70]
  const between = (list: readonly number[], stage: number) => {
    const k = Math.min(2, Math.floor(stage))
    // En la última la cámara se acerca recién cuando el pórtico ya cruzó.
    return lerp(list[k]!, list[k + 1]!, span(stage - k, k === 2 ? 0.45 : 0, 1))
  }

  return {
    root,
    frame: compact ? { width: 392, height: 340 } : { width: 800, height: 330 },
    view: ({ stage }) => ({ zoom: between(zoom, stage), y: between(eye, stage) }),
    alive: ({ stage }) => stage < 0.6,
    update(state, time) {
      const { stage } = state
      const sort = clamp01(stage)
      const raise = clamp01(stage - 1)
      const crown = clamp01(stage - 2)
      const yaw = between(YAW, stage)
      root.rotation.y = yaw
      toward.copy(CAMERA_DIR).applyAxisAngle(UP, -yaw)
      const drift = 1 - span(sort, 0, 0.45)
      dots.opacity = span(sort, 0.2, 0.9)

      batch.begin(yaw)
      all.forEach((part, i) => {
        const { air, floor, home } = poses[i]!
        const last = part.kind === 'porch'
        // Por tipo, y dentro de cada tipo de atrás hacia adelante: lo que llega nunca baja a través de lo que ya está.
        const lag = landing[i]! * 0.42
        const t = span(sort, lag, lag + 0.5)
        from.copy(air.p)
        from.y += drift * Math.sin(time * 0.65 + i * 1.7) * 4
        approach(p, from, floor.p, toward, t, (160 + landing[i]! * 2700) * (1 - span(sort, lag + 0.26, lag + 0.58)))
        q.copy(air.q).slerp(floor.q, span(sort, lag, lag + 0.46))

        // Del piso a su lugar: primero viaja por arriba, después se apoya.
        const f = part.stage === 2 ? raise : crown
        const at = last ? 0.32 : part.order * 0.68
        const fly = span(f, at, at + (last ? 0.6 : 0.24))
        const land = last ? porchOf(state) : span(f, at + 0.13, at + 0.32)
        if (fly > 0) {
          to.copy(home.p).addScaledVector(part.from, 1 - land)
          // Cruza por delante de todo y se acerca al edificio cuando ya está a la altura de su lugar.
          const lift = last ? 0 : span(f, at, at + 0.07) * (1 - span(f, at + 0.13, at + 0.27))
          approach(from, p, to, toward, fly, lerp(p.dot(toward) - to.dot(toward), 0, fly) + lift * (300 + rising[i]! * 2600))
          p.copy(from)
          q.slerp(home.q, fly)
        }
        batch.set(i, m.compose(p, q, size.setScalar(lerp(small, 1, t))), last ? [accent, accent, accent, accent] : skins)
      })
      batch.end()

      const built = span(raise, 0, 1)
      shadow.scale.set(lerp(compact ? 440 : 900, width * 1.6, built), lerp(compact ? 560 : 480, 380, built), 1)
    },
  }
}
