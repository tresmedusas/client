/**
 * El proceso de Aplynaut: una mañana de ofertas de empleo. Las cards flotan
 * sueltas, se apilan por puntaje en un histograma, un corte lo recorre y hunde
 * lo que no llega, y las tres que pasan entran en un sobre. La solapa la
 * cierra el scroll: el sí es de la persona.
 *
 * El corte y el sobre son la misma pieza: el plano que eligió se acuesta y se
 * vuelve el papel que envuelve a las elegidas.
 */
import { Euler, Group, Matrix4, Quaternion, Vector3, type MeshBasicMaterial } from 'three'
import { clamp01, type HowState } from '../../how-work-look.js'
import { type Kit, onFloor } from '../kit.js'
import type { BuildFigure } from '../pieces.js'
import { accentSkin, Batch, block, join, lerp, mixSkin, moved, newSkin, paleSkin, paperSkin, prism, rect, rounded, seeded, shifted, span, strokes, type Point, type Solid } from './left-batch.js'

/** Cuántas ofertas hay en cada puntaje. Las dos últimas columnas pasan el corte: tres cards. */
const COLUMNS = { wide: [2, 4, 6, 8, 9, 7, 5, 4, 2, 2, 1], compact: [3, 6, 9, 8, 6, 5, 2, 1] } as const
/** Cuántas columnas pasan el corte. */
const PASS = 2
/** Una card, en px de diseño: ancho, fondo y espesor. */
const CARD = { w: 44, d: 58, h: 7, step: 11 } as const
/** El sobre: de la solapa al frente, a lo largo, y el espesor de lo que lleva adentro. */
const ENVELOPE = { w: 150, d: 212, h: 9 } as const
/** Radio del sello. */
const SEAL = 28
/** Giro de la figura en cada etapa, en rad: el eje del histograma va a la derecha y el sobre queda de frente. */
const YAW = [0.42, 0.42, 0.36, -0.5] as const

export interface Offer {
  column: number
  level: number
  /** Puesto entre las que pasan el corte (0 a 2), o −1. */
  winner: number
  /** Cuándo arranca respecto de las demás (0 a 1). */
  delay: number
  /** Dónde flota suelta y con qué giro. */
  loose: { p: Vector3; r: Euler }
}

const layout = (compact: boolean) => {
  const counts = compact ? COLUMNS.compact : COLUMNS.wide
  const pitch = compact ? 47 : 63
  const x = (column: number) => (column - (counts.length - 1) / 2) * pitch
  return { counts, pitch, x, cut: x(counts.length - PASS) - pitch / 2, size: compact ? 0.84 : 1 }
}

/** Las ofertas con su lugar en el histograma y su desorden. Determinista. */
export function offers(compact: boolean): Offer[] {
  const { counts } = layout(compact)
  const random = seeded(29)
  const slots = counts.flatMap((n, column) => Array.from({ length: n }, (_, level) => ({ column, level })))
  const back = new Matrix4().makeRotationY(-YAW[0])
  let winner = 0
  // El desorden se reparte parejo en la pantalla, y no por columna: cada card cruza de verdad.
  const order = slots.map((_, i) => i)
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[order[i], order[j]] = [order[j]!, order[i]!]
  }
  return slots.map(({ column, level }, i) => {
    const rank = order[i]!
    const angle = rank * 2.39996
    const radius = Math.sqrt((rank + 0.6) / slots.length)
    const s = Math.cos(angle) * radius * (compact ? 176 : 405)
    const v = 74 + Math.sin(angle) * radius * (compact ? 165 : 128)
    const y = 50 + random() * 130
    // La altura no cambia dónde se ve: se compensa con la profundidad (elevación de la cámara).
    const p = onFloor(s, (y * 0.847 - v) / 0.531).setY(y).applyMatrix4(back)
    return {
      column,
      level,
      winner: column >= counts.length - PASS ? winner++ : -1,
      delay: 0.55 * (column / counts.length) + 0.3 * (level / 9) + 0.15 * random(),
      loose: { p, r: new Euler(random() * 1.5 - 0.65, random() * 2.4 - 1.2, random() * 1.3 - 0.65) },
    }
  })
}

/** Cuánto se cerró la solapa (0 a 1): baja en la pausa de la última etapa, con el scroll. */
export const flapOf = ({ stage, dwell }: Pick<HowState, 'stage' | 'dwell'>) => (stage >= 3 ? span(dwell, 0.04, 0.5) : 0)
/** Cuánto bajó el sello (0 a 1): la última pieza, sobre la solapa ya cerrada. */
export const sealOf = ({ stage, dwell }: Pick<HowState, 'stage' | 'dwell'>) => (stage >= 3 ? span(dwell, 0.42, 0.84) : 0)

/** Una oferta: la cara, el recuadro de la empresa y sus renglones. Superficies: 0 la card, 1 el recuadro, 2 los renglones. */
function card(size: number): Solid {
  const y = CARD.h + 0.3
  const line = (x: number, z: number, w: number) => [x, y, z, x + w, y, z]
  const solid = join(
    prism(rounded(CARD.w, CARD.d, 5), CARD.h),
    shifted(prism(rounded(15, 15, 3), 0.8, { skin: 1 }), -9.5, CARD.h, -16.5),
    strokes([line(4, -21, 12), line(4, -15.5, 8), line(-17, 1, 34), line(-17, 7.5, 34), line(-17, 14, 34), line(-17, 20.5, 20)].flat(), 2),
  )
  return size === 1 ? solid : moved(solid, new Matrix4().makeScale(size, 1, size))
}

/** Una solapa triangular con la punta redonda: la bisagra está en x = 0 y sale hacia +x. */
function flap(width: number, length: number): Solid {
  const tip = 13
  const half = Math.atan2(width / 2, length)
  const points: Point[] = [[0, -width / 2], [0, width / 2]]
  const center = length - tip / Math.sin(half) + tip
  for (let i = 0; i <= 10; i++) {
    const a = lerp(Math.PI / 2 - half, half - Math.PI / 2, i / 10)
    points.push([center - tip + Math.cos(a) * tip, Math.sin(a) * tip])
  }
  return prism(points, 1.4)
}

/** El isotipo de Aplynaut (`static/casos/logos/aplynaut.svg`), en las unidades de su viewBox. */
const MARK = { x: 34, y: 31, scale: 0.86, orbit: { x: 30.49, y: 35.5, rx: 23, ry: 7, turn: (-27 * Math.PI) / 180, width: 4.5 } } as const

/** Una curva de Bézier: `ends` son los puntos que siguen al primero (dos la hacen cuadrática; tres, cúbica). */
function bezier([x, y]: Point, ...ends: Point[]): Point[] {
  const at = (points: readonly Point[], t: number): Point =>
    points.length === 1 ? points[0]! : at(points.slice(1).map(([bx, by], i): Point => [lerp(points[i]![0], bx, t), lerp(points[i]![1], by, t)]), t)
  return Array.from({ length: 6 }, (_, i) => at([[x, y], ...ends], (i + 1) / 6))
}

/** Un tramo de la órbita, de `from` a `to` grados, con las puntas redondas. */
function orbit(from: number, to: number): Point[] {
  const { x, y, rx, ry, turn, width } = MARK.orbit
  const n = Math.ceil(Math.abs(to - from) / 6)
  const path = Array.from({ length: n + 1 }, (_, i) => {
    const a = (lerp(from, to, i / n) * Math.PI) / 180
    const [u, v, du, dv] = [Math.cos(a) * rx, Math.sin(a) * ry, -Math.sin(a) * rx, Math.cos(a) * ry]
    const [c, s] = [Math.cos(turn), Math.sin(turn)]
    return { x: x + u * c - v * s, y: y + u * s + v * c, angle: Math.atan2(du * s + dv * c, du * c - dv * s) }
  })
  const off = (o: (typeof path)[number], turned: number): Point => [o.x + (Math.cos(o.angle + turned) * width) / 2, o.y + (Math.sin(o.angle + turned) * width) / 2]
  const cap = (o: (typeof path)[number], start: number) => Array.from({ length: 7 }, (_, i) => off(o, start + ((i + 1) / 8) * Math.PI))
  const quarter = Math.PI / 2
  return [...path.map((o) => off(o, -quarter)), ...cap(path.at(-1)!, -quarter), ...path.toReversed().map((o) => off(o, quarter)), ...cap(path[0]!, quarter)]
}

/** El sello del sí: el isotipo de Aplynaut. Superficies: 0 el disco, 1 la órbita, 2 la A y la estrella. */
function seal(): Solid {
  const ring = Array.from({ length: 56 }, (_, i): Point => [Math.cos((i / 56) * Math.PI * 2) * SEAL, Math.sin((i / 56) * Math.PI * 2) * SEAL])
  // Se lee desde el frente del sobre: a la derecha es −z y hacia arriba, −x.
  const layer = (points: readonly Point[], h: number, skin: number) =>
    prism(points.map(([x, y]): Point => [(y - MARK.y) * MARK.scale, (MARK.x - x) * MARK.scale]), h, { y0: 3, skin, outline: false })
  const letter: Point[] = [
    [14.8, 42.3], [26.5, 22.4], ...bezier([26.5, 22.4], [28.5, 19], [34.2, 19], [36.2, 23.5]), [49.2, 46.2],
    ...bezier([49.2, 46.2], [49.8, 47.4], [49.2, 48], [48, 48]), [41.6, 48], [31.9, 29.6],
    ...bezier([31.9, 29.6], [31.2, 28.2], [30.1, 28.2], [29.3, 29.6]), [22.8, 41],
    ...bezier([22.8, 41], [22.2, 42.1], [21.4, 42.6], [20, 42.6]), [15.6, 42.6], [14.7, 42.5],
  ]
  const star: Point[] = [
    ...bezier([50.5, 9.5], [52, 18], [60, 19.5]), ...bezier([60, 19.5], [52, 21], [50.5, 29.5]),
    ...bezier([50.5, 29.5], [49, 21], [41, 19.5]), ...bezier([41, 19.5], [49, 18], [50.5, 9.5]),
  ]
  // La órbita pasa por detrás de la A y vuelve por delante: cada capa, apenas más alta.
  return join(prism(ring, 3), layer(orbit(-111, -360), 0.3, 1), layer(letter, 0.55, 2), layer(star, 0.55, 2), layer(orbit(91.5, 0.5), 0.8, 1))
}

const placed = (x: number, y: number, z: number, r = new Euler(), sx = 1, sy = sx, sz = sx) =>
  new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(r), new Vector3(sx, sy, sz))

export const buildAplynaut: BuildFigure = (kit: Kit, _look, compact) => {
  const { counts, pitch, x: columnX, cut, size } = layout(compact)
  const data = offers(compact)
  const root = new Group()
  root.add(kit.dotGrid(compact ? 260 : 400))
  const shadow = kit.shadow(1, 1)
  root.add(shadow)

  // ── Superficies ──────────────────────────────────────────────
  const paper = paperSkin(kit)
  const accent = accentSkin(kit)
  const pale = paleSkin(kit, 0.42)
  const gone = paleSkin(kit, 0)
  /** Sobre el violeta, los detalles van en papel. */
  const light = { ...gone, line: kit.top.color.clone() }
  const ink = { ...paper, line: kit.mix(0.8) }
  const dark = { top: kit.mix(0.92), side: kit.mix(0.92), front: kit.mix(0.92), line: kit.mix(0.92) }

  // ── Cards ────────────────────────────────────────────────────
  const solid = card(size)
  const cards = new Batch(kit, data.map(() => solid))
  root.add(cards.root)
  const skins = data.map(() => [newSkin(), newSkin(), newSkin()])
  const floating = data.map(({ loose }) => new Quaternion().setFromEuler(loose.r))
  const flat = new Quaternion()

  // ── Eje del puntaje: una línea con una marca por columna ─────
  const reach = columnX(counts.length - 1) + pitch * 0.62
  const front = CARD.d * size * 0.5 + 16
  // Un tramo por columna: cada uno se apaga con la suya.
  const axis = new Batch(kit, counts.map((_, i) => {
    const from = i === 0 ? -reach : columnX(i) - pitch / 2
    const to = i === counts.length - 1 ? reach : columnX(i) + pitch / 2
    return strokes([from, 0.4, front, to, 0.4, front, columnX(i), 0.4, front, columnX(i), 0.4, front + 7])
  }))
  root.add(axis.root)
  const axisSkins = counts.map(() => newSkin())
  /** Cuánto se apaga una columna por lo lejos que quedó del corte (en `from`): la fila se pierde en el papel antes del borde. */
  const far = (column: number, from: number) => span(from - columnX(column), pitch * 0.4, compact ? 140 : 224)

  // ── El corte, que después es el sobre ────────────────────────
  const { w: W, d: D, h: H } = ENVELOPE
  const sheet = shifted(prism(rect(W, D), 1.4), 0, -1.4, 0)
  const walls = [H, H, H + 1.8, H + 3.6] as const
  /** Las cuatro solapas en el orden en que cierran: los costados, el frente y la que cierra el scroll. */
  const sides = [
    { angle: -Math.PI / 2, x: 0, z: D / 2, width: W, length: 98 },
    { angle: Math.PI / 2, x: 0, z: -D / 2, width: W, length: 98 },
    { angle: 0, x: W / 2, z: 0, width: D, length: 84 },
    { angle: Math.PI, x: -W / 2, z: 0, width: D, length: 96 },
  ] as const
  const envelope = new Batch(kit, [
    sheet,
    ...sides.flatMap(({ width, length }, i) => [block(walls[i]!, 1.4, width, { x: walls[i]! / 2 }), flap(width, length)]),
  ])
  const film = envelope.face as MeshBasicMaterial
  film.transparent = true
  root.add(envelope.root)
  const stamp = new Batch(kit, [seal()])
  root.add(stamp.root)

  const m = new Matrix4()
  const n = new Matrix4()
  const p = new Vector3()
  const q = new Quaternion()
  const s = new Vector3()
  const turn = new Matrix4()
  const zoom = compact ? [0.95, 0.94, 1.12, 1.08] : [1, 1.08, 1.5, 1.45]
  const eye = compact ? [74, 40, 58, 22] : [74, 46, 62, 30]
  /** Cuánto se corre la figura sobre el eje para que lo que importa quede en el centro. */
  const pan = compact ? [0, 0, -178, 0] : [0, 0, -340, 0]
  const between = (list: readonly number[], stage: number) => {
    const k = Math.min(2, Math.floor(stage))
    return lerp(list[k]!, list[k + 1]!, span(stage - k, 0, 1))
  }

  return {
    root,
    frame: compact ? { width: 392, height: 330 } : { width: 800, height: 330 },
    // El plano sube al acostarse y la solapa abierta es alta: la mirada los acompaña.
    view: (state) => ({ zoom: between(zoom, state.stage) - (compact ? 0.14 * span(state.stage, 2.1, 2.5) * (1 - span(state.stage, 2.66, 3)) : 0), y: (state.stage > 2 ? lerp(eye[2]!, eye[3]!, span(state.stage - 2, 0.2, 0.62)) : between(eye, state.stage)) + 16 * span(state.stage, 2.02, 2.22) * (1 - span(state.stage, 2.26, 2.5)) - 14 * flapOf(state) }),
    alive: ({ stage }) => stage < 0.6,
    update(state, time) {
      const { stage } = state
      const sort = clamp01(stage)
      const judge = clamp01(stage - 1)
      const pack = clamp01(stage - 2)
      const yaw = between(YAW, stage)
      root.rotation.y = yaw
      // Al armar el sobre, la figura vuelve al centro junto con el plano que se acuesta.
      const slide = stage > 2 ? pan[2]! * (1 - span(pack, 0.06, 0.52)) : between(pan, stage)
      root.position.set(slide * Math.cos(yaw), 0, -slide * Math.sin(yaw))
      const drift = 1 - span(sort, 0, 0.5)

      // El corte crece desde el piso y recorre el eje: cada columna se hunde cuando pasa.
      const rise = span(judge, 0, 0.22)
      const cutX = lerp(-reach - 6, cut, span(judge, 0.08, 0.86))
      const leave = span(pack, 0, 0.22)

      cards.begin(yaw)
      data.forEach(({ column, level, winner, delay, loose }, i) => {
        const t = span(sort, delay * 0.5, delay * 0.5 + 0.5)
        const [body, badge, text] = skins[i]!
        const home = columnX(column)
        const own = winner < 0 ? span(cutX - home, -pitch * 0.5, pitch * 0.48) * rise : 0
        const up = winner < 0 ? 0 : span(judge, 0.66 + winner * 0.06, 0.88 + winner * 0.06)

        p.copy(loose.p)
        p.y += drift * Math.sin(time * 0.7 + i * 1.9) * 5
        p.lerp(s.set(home, level * lerp(CARD.step, 1.6, own), 0), t)
        p.y += Math.sin(Math.PI * t) * (24 + 34 * delay)
        q.copy(floating[i]!).slerp(flat, span(t, 0, 0.92))
        s.set(1, lerp(1, 0.2, own), 1)

        if (winner >= 0) {
          // Suben en escalera, cada una con su aire.
          p.lerp(new Vector3(cut + pitch * (0.88 + winner * (compact ? 1.5 : 1.36)), 26 + winner * 28, 0), up)
          s.setScalar(lerp(1, 1.3, up))
          s.y = 1
          // Y entran en el sobre: giran, crecen a una hoja y se apoyan en abanico, una sobre la otra.
          const go = span(pack, 0.1 + winner * 0.06, 0.52 + winner * 0.06)
          const rest = new Vector3(3, 0.6 + winner * 2.7, (winner - 1) * 42)
          p.lerp(rest, go)
          p.y += Math.sin(Math.PI * go) * 66
          q.setFromEuler(new Euler(0, go * (Math.PI / 2), Math.sin(Math.PI * go) * 0.22))
          const grown = lerp(1.3, 2.3 / size, go)
          if (go > 0) s.set(grown, lerp(1, 0.36, go), grown)
          mixSkin(body!, paper, accent, up)
          mixSkin(body!, body!, paper, span(go, 0.2, 0.8))
          mixSkin(badge!, accent, light, up)
          mixSkin(badge!, badge!, accent, span(go, 0.2, 0.8))
          mixSkin(text!, paper, light, up)
          mixSkin(text!, text!, paper, span(go, 0.2, 0.8))
        } else {
          mixSkin(body!, paper, pale, own)
          mixSkin(badge!, accent, pale, own)
          mixSkin(text!, paper, pale, own)
          const lost = 1 - (1 - rise * far(column, cutX)) * (1 - leave)
          if (lost === 1) return
          if (lost > 0) for (const skin of skins[i]!) mixSkin(skin, skin, gone, lost)
        }
        cards.set(i, m.compose(p, q, s), skins[i]!)
      })
      cards.end()

      axis.begin(yaw)
      const drawn = span(sort, 0.3, 0.95)
      m.makeScale(drawn, 1, 1)
      if (drawn > 0 && leave < 1) axisSkins.forEach((skin, i) => axis.set(i, m, [mixSkin(skin, gone, ink, drawn * (1 - leave) * (1 - rise * far(i, cutX)) * 0.7)]))
      axis.end()

      envelope.begin(yaw)
      envelope.root.visible = stamp.root.visible = rise > 0
      if (rise > 0) {
        const lay = span(pack, 0.06, 0.48)
        film.opacity = lerp(0.2, 1, span(pack, 0, 0.36))
        // Parado mide lo que las columnas; acostado, lo que el sobre.
        const tall = (compact ? 112 : 120) * rise
        const deep = compact ? 84 : 104
        const height = lerp(tall, W, lay)
        const grow = span(pack, 0.16, 0.5)
        // Se acuesta apoyado en el piso: la punta de la solapa de abajo nunca lo atraviesa.
        q.setFromEuler(new Euler(0, 0, (lay - 1) * (Math.PI / 2)))
        p.set(lerp(cutX, 0, lay), (height / 2 + 94 * grow) * Math.cos(lay * (Math.PI / 2)) + 1.6, 0)
        turn.compose(p, q, s.set(height / W, 1, lerp(deep, D, lay) / D))
        envelope.set(0, turn, [accent])
        const close = [span(pack, 0.66, 0.9), span(pack, 0.7, 0.94), span(pack, 0.78, 1), flapOf(state)]
        sides.forEach(({ angle, x, z }, i) => {
          if (grow === 0) return
          // La última espera apenas levantada: se ve que falta.
          const fold = (i === 3 ? lerp(0.24 * span(pack, 0.7, 1), 1, close[3]!) : close[i]!) * (Math.PI / 2)
          m.copy(turn).multiply(n.makeTranslation(x, 0, z)).multiply(n.makeRotationY(angle)).multiply(n.makeRotationZ(fold))
          envelope.set(1 + i * 2, n.copy(m).scale(s.set(grow, 1, 1)), [accent])
          m.multiply(n.makeTranslation(walls[i]! * grow, 0, 0)).multiply(n.makeRotationZ(fold))
          envelope.set(2 + i * 2, n.copy(m).scale(s.set(grow, 1, 1)), [accent])
        })
        // El sello aparece en el aire y baja a la punta de la solapa.
        const land = sealOf(state)
        const born = stage >= 3 ? span(state.dwell, 0.22, 0.46) : 0
        stamp.begin(yaw)
        if (born > 0) stamp.set(0, placed(8, walls[3] + 1.6 + (1 - land) * 74, 0, new Euler(0, 0, (1 - land) * -0.35), born), [paper, accent, dark])
        stamp.end()
      }
      envelope.end()

      // La sombra acompaña lo que queda: del histograma entero a las tres elegidas.
      const kept = span(judge, 0.2, 0.95)
      shadow.position.x = lerp(0, -pan[2]!, kept) * (1 - span(pack, 0.06, 0.52))
      shadow.scale.set(lerp(lerp(lerp(compact ? 420 : 860, reach * 2.2, sort), pitch * 7.4, kept), W * 2.3, leave), lerp(lerp(380, 220, sort), D * 1.9, leave), 1)
    },
  }
}
