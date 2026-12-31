/**
 * El proceso de Coque: su propio logo, con volumen. Los trazos sueltos en el
 * aire (1) se acomodan en el piso sobre los círculos con los que se construye
 * cada letra (2), se cierran y se paran como un cartel sobre una base oscura
 * (3), y la palabra gira y queda vertical, como en el flyer: el corazón, que
 * es la O, se apoya último, con el scroll (4).
 *
 * Las medidas son las del logo de la marca: los trazos de su SVG, de 48 de
 * ancho, en un lienzo que va de x 37 a x 1364. Acá la y crece hacia arriba,
 * desde el centro de las letras (su y 166).
 */
import { EdgesGeometry, ExtrudeGeometry, Group, PlaneGeometry, Quaternion, Vector3 } from 'three'
import { clamp01, ease, type HowState } from '../../how-work-look.js'
import type { BuildFigure } from '../pieces.js'
import { between, inView, landing, lerp, place, range, scatter, seeded, settleShadow, turn, viewAt, type Travel, type Triple, type Views } from './right-motion.js'
import { dashes, Rig, Studio } from './right-parts.js'
import { arc, strokeOutline, toShape, type Pt } from './right-stroke.js'

/** Ancho de los trazos y radio de los círculos, en unidades del SVG. */
const STROKE = 48
const RADIUS = 102
const LOBE = Math.hypot(37, 37)
const OUTER = RADIUS + STROKE / 2
const INNER = RADIUS - STROKE / 2
/** Px de diseño por unidad del SVG. */
export const SCALE = 0.62
/** Cuánto gira la palabra hacia la cámara respecto de los ejes, en rad: casi de frente, para que COQUE se lea de un vistazo. */
const YAW = 0.52
/** Volumen de las letras, en px de diseño: fino, para que ninguna tape a la de al lado. */
const DEPTH = 18

/** Centro de cada letra en x: C, corazón, Q, U, E. */
export const LETTERS = [163, 415, 710, 988, 1262] as const
export const HEART = 1
/** Lo que mide la palabra: del borde de la C a las puntas de la E. */
const WORD = { left: 37, right: 1364 }
/** Largo de la palabra, en px de diseño. */
export const WORD_LENGTH = (WORD.right - WORD.left) * SCALE
const MIDDLE = (WORD.left + WORD.right) / 2

export interface Stroke {
  letter: number
  /** Contorno, en unidades del SVG con la y hacia arriba, desde el centro de su letra. */
  outline: Pt[]
}

const DEG = 180 / Math.PI

/** Un sector del anillo de una letra redonda, con las puntas cortadas derecho. Los ángulos del medio fuerzan un punto ahí. */
const ring = (...angles: number[]) => {
  const along = (r: number) => angles.slice(1).flatMap((to, i) => arc(0, 0, r, angles[i]!, to, 4).slice(i ? 1 : 0))
  return [...along(OUTER), ...along(INNER).reverse()]
}

/** Los trazos de cada letra. Juntos calzan sin huecos ni superposiciones. */
export function strokes(): Stroke[] {
  // C y E: el SVG las corta en (241.1, 100.4), a 78.1 y 65.6 del centro.
  const open = Math.atan2(65.6, 78.1) * DEG
  // U: el mismo anillo, abierto arriba, en (921.1, 89).
  const cup = Math.atan2(77, 66.9) * DEG

  // Corazón: cada mitad se corta en el eje, en inglete con la otra.
  const top: Pt = [-30, 75]
  const lobe = arc(-67, 38, LOBE, 45, 225, 5)
  const half = (points: readonly Pt[], before?: Pt, after?: Pt) => {
    const left = strokeOutline(points, STROKE, before, after)
    return [left, left.map(([x, y]) => [-x, y] as const).reverse()]
  }
  const [lobeL, lobeR] = half([[0, 47], top, ...lobe.slice(1)], [30, 75])
  const [tipL, tipR] = half([[-104, 1], [0, -103]], undefined, [104, 1])

  // Q: la barra es entera y corta el anillo en dos, por sus bordes.
  // Lleva un punto donde cruza cada borde del anillo: entre ellos está la junta.
  const shift = Math.SQRT2
  const edge = (d: number, sign: 1 | -1) =>
    [Math.sqrt(OUTER ** 2 - d ** 2), Math.sqrt(INNER ** 2 - d ** 2)].flatMap((u) => [u, -u]).sort((a, b) => sign * (a - b))
      .map((u): Pt => [(u + sign * d) * Math.SQRT1_2, (-u + sign * d) * Math.SQRT1_2])
  const [endA, endB, endC, endD] = strokeOutline([[-108, 106], [108, -110]], STROKE) as [Pt, Pt, Pt, Pt]
  const bar = [endA, ...edge(STROKE / 2 + shift, -1).reverse(), endB, endC, ...edge(STROKE / 2 - shift, 1).reverse(), endD]
  const cut = (r: number, d: number) => Math.asin(d / r) * DEG
  // La barra pasa a 1.4 del centro: de un lado el borde queda más lejos que del otro.
  const side = (from: number, d: number): Pt[] => [
    ...arc(0, 0, OUTER, from + cut(OUTER, d), from + 180 - cut(OUTER, d), 4),
    ...arc(0, 0, INNER, from + 180 - cut(INNER, d), from + cut(INNER, d), 4),
  ]

  // E: la barra del medio arranca en la cara de adentro del anillo.
  const reach = Math.asin(STROKE / 2 / INNER) * DEG
  const arm: Pt[] = [...arc(0, 0, INNER, 180 - reach, 180 + reach, 4), [-16, -STROKE / 2], [-16, STROKE / 2]]

  const of = (letter: number, ...outlines: (Pt[] | undefined)[]) => outlines.map((outline) => ({ letter, outline: outline! }))
  return [
    ...of(0, ring(open, 180), ring(180, 360 - open)),
    ...of(HEART, lobeL, lobeR, tipL, tipR),
    ...of(2, side(-45, STROKE / 2 - shift), side(135, STROKE / 2 + shift), bar),
    ...of(3, ring(-90, cup), ring(180 - cup, 270)),
    ...of(4, ring(open, 180 - reach, 180), ring(180, 180 + reach, 360 - open), arm),
  ]
}

/** Si el punto cae en el borde o adentro de un contorno. */
function touches(outline: readonly Pt[], [x, y]: Pt): boolean {
  let inside = false
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [ax, ay] = outline[i]!
    const [bx, by] = outline[j]!
    const l = (bx - ax) ** 2 + (by - ay) ** 2 || 1
    const t = clamp01(((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l)
    if (Math.hypot(ax + (bx - ax) * t - x, ay + (by - ay) * t - y) < 0.8) return true
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside
  }
  return inside
}

/** Dónde va cada letra acostada en el piso: en zigzag, para que sus círculos entren enteros. En px de diseño, z hacia la cámara. */
const FLOOR = { wide: { pitch: 160, z: 80 }, compact: { pitch: 112, z: 138 } } as const
const onRow = (compact: boolean, letter: number) => {
  const { pitch, z } = FLOOR[compact ? 'compact' : 'wide']
  return { x: (letter - 2) * pitch, z: letter % 2 ? -z : z }
}
/** Cuánto se separan los trazos de cada letra en el piso, en px de diseño. */
const EXPLODE = 23

/** La base sobre la que se para la palabra y el flyer en el que termina: la misma pieza oscura. */
const BASE = { size: [WORD_LENGTH + 44, 14, 62], at: [0, 7, 0] } as const
const FLYER = { size: [560, WORD_LENGTH + 76, 14], at: [0, WORD_LENGTH / 2 + 38, -17] } as const
/** Altura del centro de las letras paradas: se apoyan en la base, y la punta del corazón, que el logo baja un poco más, entra apenas en ella. */
const STAND = BASE.size[1] + 127 * SCALE
/** La palabra en el flyer: contra su borde izquierdo, y con menos volumen. */
const COLUMN = { x: -FLYER.size[0] / 2 + 118, y: 38 + OUTER * SCALE, relief: 0.8 }

/** Dónde espera el corazón mientras la palabra gira: grande, sobre lo que en el flyer queda libre. */
const WAIT = { at: [100, WORD_LENGTH * 0.6, 26], scale: 1.7 } as const

/**
 * La palabra mientras gira hacia el flyer (`f` de 0 a 1): dónde queda cada
 * letra respecto de la C, y su ángulo. Cada una sigue a la anterior, como una
 * cadena, y termina derecha.
 */
export function chain(f: number): { x: number; y: number; angle: number }[] {
  const at: { x: number; y: number; angle: number }[] = []
  LETTERS.forEach((x, j) => {
    const angle = (Math.PI / 2) * ease(clamp01((f - j * 0.05) / 0.8))
    const last = at[j - 1]
    if (!last) {
      at.push({ x: 0, y: 0, angle })
      return
    }
    // Se separan apenas en el camino: así las letras no se tocan al doblar.
    const gap = (x - LETTERS[j - 1]!) * SCALE * (1 + 0.12 * Math.sin(Math.PI * f))
    const mid = (angle + last.angle) / 2
    at.push({ x: last.x + Math.cos(mid) * gap, y: last.y + Math.sin(mid) * gap, angle })
  })
  return at
}

/** Un trazo listo para moverse: su centro y hacia dónde se aparta, en px de diseño y respecto de su letra. */
interface Glyph extends Stroke {
  center: Pt
  at: Vector3
  out: Vector3
  size: Triple
}

function glyphs(): Glyph[] {
  return strokes().map((stroke) => {
    const xs = stroke.outline.map((p) => p[0])
    const ys = stroke.outline.map((p) => p[1])
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    const center: Pt = [(x0 + x1) / 2, (y0 + y1) / 2]
    // La barra de la E está adentro del anillo: se aparta hacia la abertura.
    const arm = stroke.letter === 4 && Math.abs(center[1]) < 1
    const away = Math.hypot(...center) || 1
    // La Q necesita más lugar: la barra la cruza entera.
    const far = stroke.letter === 2 ? EXPLODE * 1.6 : EXPLODE
    return {
      ...stroke,
      center,
      at: new Vector3(center[0] * SCALE, center[1] * SCALE, 0),
      out: new Vector3(arm ? far * 0.8 : (center[0] / away) * far, arm ? 0 : (center[1] / away) * far, 0),
      size: [(x1 - x0) * SCALE, (y1 - y0) * SCALE, DEPTH],
    }
  })
}

/** Cómo se reparte la nube: qué lugar le toca a cada trazo (de izquierda a derecha) y en qué turno baja. */
export interface Plan {
  order: readonly number[]
  turns: readonly number[]
}
/** Buscados para que en el camino al piso los trazos se tapen lo menos posible. */
const PLAN: { wide: Plan; compact: Plan } = {
  wide: { order: [1, 3, 0, 10, 2, 4, 6, 5, 7, 9, 8, 11, 13, 12], turns: [2, 1, 0, 7, 5, 12, 13, 4, 11, 9, 6, 3, 10, 8] },
  compact: { order: [0, 2, 13, 4, 7, 1, 3, 5, 6, 10, 8, 9, 11, 12], turns: [0, 8, 1, 12, 5, 13, 10, 11, 2, 3, 9, 4, 6, 7] },
}

const VIEWS: { wide: Views; compact: Views } = {
  wide: [{ zoom: 0.98, y: 236 }, { zoom: 1.08, y: 0 }, { zoom: 1.08, y: 84 }, { zoom: 0.46, y: 448 }],
  compact: [{ zoom: 0.86, y: 290 }, { zoom: 0.72, y: 0 }, { zoom: 0.56, y: 84 }, { zoom: 0.45, y: 448 }],
}

/** Giro del renglón en el mundo: x sube apenas a la derecha en pantalla, y la cara de las letras mira a +z. */
const LINE = turn(0, Math.PI / 2 - YAW, 0)
const LYING = turn(-Math.PI / 2, 0, 0)

/** De la nube al piso, en el mundo. Determinista: siempre el mismo desorden. */
export function gather(compact: boolean, { order, turns }: Plan = PLAN[compact ? 'compact' : 'wide']): { size: Triple; travel: Travel }[] {
  const random = seeded(29)
  const all = glyphs()
  /** De frente a la cámara. */
  const facing = turn(0, Math.PI / 4, 0)
  const spins = all.map(() => facing.clone().multiply(turn(random() * 1.5 - 0.9, random() * 1.4 - 0.7, random() * 6)))
  const cloud = scatter(
    order.map((i) => (Math.hypot(all[i]!.size[0], all[i]!.size[1]) / 2) * 0.98 + 8),
    compact ? 500 : 960,
    compact ? 500 : 385,
    compact ? 3 : 5,
  )
  return all.map(({ letter, at, out, size }, i) => {
    const [x, y] = cloud[order.indexOf(i)]!
    const p = inView(x, y, VIEWS[compact ? 'compact' : 'wide'][0].y)
    const rank = turns.indexOf(i) / (all.length - 1)
    const row = onRow(compact, letter)
    const laid = new Vector3(row.x + at.x + out.x, DEPTH / 2, row.z - at.y - out.y).applyQuaternion(LINE)
    const floor = { p: [laid.x, laid.y, laid.z] as const, q: LINE.clone().multiply(LYING) }
    return {
      size,
      travel: {
        poses: [{ p: [p.x, p.y, p.z], q: spins[i]!, near: 60 + rank * 3000 }, floor, floor, floor],
        // El que baja después viaja más cerca de la cámara: pasa por delante de los que ya llegaron.
        legs: [{ delay: rank, lift: 20, span: 0.46 }, { delay: 0 }, { delay: 0 }],
      },
    }
  })
}

const X = new Vector3(1, 0, 0)
const Z = new Vector3(0, 0, 1)

export const buildCoque: BuildFigure = (kit, look, compact) => {
  const studio = new Studio(kit, look, YAW)
  const root = new Group()
  root.add(kit.dotGrid(compact ? 260 : 380))

  const ground = new Group()
  ground.quaternion.copy(LINE)
  const shadow = kit.shadow(1, 1)
  ground.add(shadow)
  root.add(ground)
  /** El renglón: todo lo que sigue va en su marco. */
  const rig = new Rig(studio)
  rig.root.quaternion.copy(LINE)
  root.add(rig.root)

  // ── La construcción, en el piso ──────────────────────────────
  const guides = studio.part()
  const soft = kit.mix(look.stroke * 0.7)
  const warm = studio.wash(0.62).top
  const rows = FLOOR[compact ? 'compact' : 'wide']
  const reach = (OUTER + 34) * SCALE
  const edge = 2 * rows.pitch + reach + 14
  const flat = (x: number, z: number) => new Vector3(x, 0.5, z)
  // Los renglones que tocan a cada fila de letras.
  for (const z of [-1, 1].flatMap((row) => [row * rows.z - OUTER * SCALE, row * rows.z + OUTER * SCALE])) guides.segments(dashes(flat(-edge, z), flat(edge, z), 12), soft)
  LETTERS.forEach((_, letter) => {
    const { x, z } = onRow(compact, letter)
    const circle = (cx: number, cy: number, r: number) => guides.path(arc(cx, cy, r, 90, 450, 5).map(([a, b]) => flat(x + a * SCALE, z - b * SCALE)), warm)
    guides.segments(dashes(flat(x, z - reach), flat(x, z + reach)), soft)
    if (letter === HEART) {
      for (const side of [-1, 1]) for (const r of [LOBE + STROKE / 2, LOBE - STROKE / 2]) circle(side * 67, 38, r)
      return
    }
    guides.segments(dashes(flat(x - reach, z), flat(x + reach, z)), soft)
    circle(0, 0, OUTER)
    circle(0, 0, INNER)
  })
  const plan = rig.add(guides)
  plan.name = 'print'

  // ── La base, que después es el flyer ─────────────────────────
  const slab = rig.add(studio.part().box(1, 1, 1, 0, 0, 0, studio.dark))
  slab.name = 'slab'
  /** Los renglones impresos del flyer. */
  const print = [150, 104, 128].map((width, i) => {
    const bar = rig.add(studio.part().solid(new PlaneGeometry(width, 9).translate(width / 2, 0, 0), studio.accent, false))
    bar.name = 'print'
    bar.position.set(FLYER.size[0] / 2 - 40 - 150, 104 - i * 26, FLYER.at[2] + FLYER.size[2] / 2 + 0.6)
    return bar
  })

  /** El plano del corazón, impreso donde esperó: la regla queda por escrito. */
  const sheet = studio.part()
  const faint = studio.accent.side.clone().lerp(studio.dark.side, 0.45)
  const onSheet = ([x, y]: Pt) => new Vector3(WAIT.at[0] + x * SCALE * WAIT.scale, WAIT.at[1] + y * SCALE * WAIT.scale, FLYER.at[2] + FLYER.size[2] / 2 + 0.5)
  for (const side of [-1, 1]) for (const r of [LOBE + STROKE / 2, LOBE - STROKE / 2]) sheet.path(arc(side * 67, 38, r, 90, 450, 5).map(onSheet), faint)
  for (const side of [-1, 1]) for (const d of [-STROKE / 2, STROKE / 2]) {
    const c = -103 + d * Math.SQRT2
    sheet.segments(dashes(onSheet([-side * 24, c - 24]), onSheet([side * 150, c + 150])), faint)
  }
  sheet.segments(dashes(onSheet([0, 128]), onSheet([0, -160])), faint)
  const drawing = rig.add(sheet)
  drawing.name = 'print'

  // ── Trazos ───────────────────────────────────────────────────
  const loose = gather(compact)
  const all = glyphs()
  const pieces = all.map(({ letter, outline, center, at, out }, i) => {
    const shape = toShape(outline.map(([x, y]) => [(x - center[0]) * SCALE, (y - center[1]) * SCALE] as const))
    const geometry = new ExtrudeGeometry(shape, { depth: DEPTH, bevelEnabled: false }).translate(0, 0, -DEPTH / 2)
    const edges = new EdgesGeometry(geometry, 20)
    const flat = edges.getAttribute('position').array
    // Las juntas entre trazos van aparte: se ven mientras están sueltos y se funden al cerrar la letra.
    const [whole, seams] = [studio.part().solid(geometry, studio.accent, false), studio.part()]
    const others = all.filter((other, k) => k !== i && other.letter === letter)
    for (let e = 0; e < flat.length; e += 6) {
      const middle: Pt = [(flat[e]! + flat[e + 3]!) / 2 / SCALE + center[0], (flat[e + 1]! + flat[e + 4]!) / 2 / SCALE + center[1]]
      const seam = others.some((other) => touches(other.outline, middle))
      ;(seam ? seams : whole).segments([...flat.slice(e, e + 6)], studio.accent.line)
    }
    edges.dispose()
    const slot = rig.add(whole)
    slot.name = `letter${letter}`
    const joint = rig.add(seams, { fades: true })
    joint.name = 'print'
    return { slot, joint, letter, at, out, travel: loose[i]!.travel }
  })
  rig.close()

  const views = VIEWS[compact ? 'compact' : 'wide']
  const frame = compact ? { width: 480, height: 480 } : { width: 900, height: 450 }
  // Hacia el flyer la cámara se aleja antes, para que la palabra tenga lugar al girar.
  const view = ({ stage }: HowState) => viewAt(views, stage, [[0, 0.62], [0, 1], [0.16, 0.74]], [[0, 0.62], compact ? [0, 0.5] : [0, 1], [0, 0.5]], [0.05, 0, 0])

  const inverse = LINE.clone().invert()
  const q = new Quaternion()
  const roll = new Quaternion()
  const center = new Vector3()
  return {
    root,
    frame,
    view,
    alive: () => false,
    update(state: HowState) {
      const { stage } = state
      const camera = view(state)
      const still: Triple = [0, camera.y - views[0].y, 0]
      const [raise, tilt] = [between(stage, 1), between(stage, 2)]
      const last = 1 - landing(state)
      const swing = chain(range(tilt, 0.06, 1))
      const move = range(tilt, 0, 0.9)
      // Primero se cierra cada letra, después se alinean y recién ahí se paran, de a una.
      const line = range(raise, 0.12, 0.6)

      const letters = LETTERS.map((at, j) => {
        const row = onRow(compact, j)
        const up = (Math.PI / 2) * range(raise, 0.3 + j * 0.06, 0.7 + j * 0.075)
        const first = (LETTERS[0] - MIDDLE) * SCALE
        const x = tilt > 0 ? lerp(first, COLUMN.x, move) + swing[j]!.x : lerp(row.x, (at - MIDDLE) * SCALE, line)
        // Se para sobre su borde de abajo, como una tapa que se levanta.
        const y = lerp(DEPTH / 2, STAND, Math.sin(up)) + (tilt > 0 ? lerp(0, COLUMN.y - STAND, move) + swing[j]!.y : 0)
        return { x, y, z: row.z * (1 - line), up, angle: swing[j]!.angle }
      })

      // Cuando la palabra ya subió, el corazón pasa por debajo hacia la derecha y después sube: no tapa a nadie. Vuelve último.
      const ahead = range(tilt, 0.42, 0.8) * last
      const above = range(tilt, 0.52, 0.94) * last
      rig.fading.opacity = 1 - range(raise, 0.2, 0.42)

      for (const { slot, joint, letter, at, out, travel } of pieces) {
        if (stage < 1) {
          place(slot, travel, stage, still)
          slot.position.applyQuaternion(inverse)
          slot.quaternion.premultiply(inverse)
        } else {
          const { x, y, z, up, angle } = letters[letter]!
          const heart = letter === HEART ? ahead : 0
          // Mientras espera va derecho, como en el logo, y grande.
          const size = lerp(1, WAIT.scale, heart)
          roll.setFromAxisAngle(Z, lerp(angle, 0, heart))
          q.setFromAxisAngle(X, up - Math.PI / 2).multiply(roll)
          center.copy(at).addScaledVector(out, 1 - range(raise, 0, 0.3)).multiplyScalar(size).applyQuaternion(q)
          center.x += lerp(x, WAIT.at[0], heart)
          center.y += lerp(y, WAIT.at[1], letter === HEART ? above : 0)
          center.z += z + WAIT.at[2] * heart + Math.sin(Math.PI * heart) * 120
          slot.position.copy(center)
          slot.quaternion.copy(q)
          slot.scale.set(size, size, size * lerp(1, COLUMN.relief, move))
        }
        joint.visible = rig.fading.opacity > 0
        joint.position.copy(slot.position)
        joint.quaternion.copy(slot.quaternion)
        joint.scale.copy(slot.scale)
      }

      const laid = range(raise, 0.42, 1)
      const thin = range(tilt, 0, 0.3)
      const tall = range(tilt, 0.22, 1)
      slab.visible = laid > 0
      slab.scale.set(
        lerp(Math.max(0.001, BASE.size[0] * laid), FLYER.size[0], tall),
        lerp(BASE.size[1], FLYER.size[1], tall),
        lerp(BASE.size[2], FLYER.size[2], thin),
      )
      slab.position.set((-BASE.size[0] / 2) * (1 - laid), slab.scale.y / 2, lerp(BASE.at[2], FLYER.at[2], thin))

      print.forEach((bar, i) => {
        const on = range(tilt, 0.78 + i * 0.05, 0.9 + i * 0.05)
        bar.visible = on > 0
        bar.scale.x = Math.max(0.001, on)
      })

      drawing.shown = range(tilt, 0.7, 1)
      plan.shown = range(between(stage, 0), 0.25, 1) * (1 - range(raise, 0.05, 0.5))
      rig.commit()
      settleShadow(shadow, lerp(1000, 760, tall), lerp(440, 300, Math.max(raise, tall)), YAW - Math.PI / 4, camera, frame)
    },
  }
}
