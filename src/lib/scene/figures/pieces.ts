/**
 * La figura de «Cómo trabajamos»: un solo objeto que recorre las cuatro etapas.
 * 32 piezas sueltas y enredadas (la operación de hoy) se ordenan en cuatro
 * hitos, pasan la verificación y terminan en un bloque. La pieza oscura, el
 * único acento, es el problema: la lupa la encuentra en la primera etapa y es
 * la que cierra el bloque en la última, con el final del scroll (tu ok).
 *
 * Vive en un marco de diseño (`FRAME`) y se arma con el kit. `update` recibe
 * dónde va el scroll y el reloj: es una función de los dos, sin estado, así
 * que el recorrido se puede andar en los dos sentidos.
 */
import { CircleGeometry, Euler, Group, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, Quaternion, TorusGeometry, Vector3, type Material, type Object3D } from 'three'
import type { LineSegments2 } from 'three/addons/lines/LineSegments2.js'
import { FIGURE } from '$lib/tokens.js'
import { clamp01, ease, type HowState, type HowWorkLook } from '../how-work-look.js'
import { CAMERA_DIR, type Kit, onFloor, tint } from './kit.js'

/** Lo que `HowFigure` necesita de una figura que sigue al scroll. */
export interface StageFigure {
  root: Object3D
  /** Marco de diseño: la figura se escala para que entre en él. */
  frame: { width: number; height: number }
  update(state: HowState, time: number): void
  /** Escala y altura (px de diseño) a la que mira la cámara. */
  view(state: HowState): { zoom: number; y: number }
  /** En este punto algo se mueve solo, con el reloj: si no, la figura no se redibuja. */
  alive(state: HowState): boolean
  /** La lente que el vidrio de Essentia dibuja encima: centro en el mundo, radio y cuánto se ve. */
  lens?: { center: Vector3; radius: number; amount: number }
}

export type BuildFigure = (kit: Kit, look: HowWorkLook, compact: boolean) => StageFigure

/** Lado de una pieza ordenada, en px de diseño. */
export const UNIT = 38
export const COUNT = 32
/** La pieza oscura: arriba y adelante en el segundo hito, y en la esquina del frente del bloque. */
export const DARK = 15
/** El instante del reloj que mejor cuenta cada etapa: el cuadro con movimiento reducido y el de la capa semántica. */
export const REST_TIME = 4.42
/** Una vuelta del escáner y la pausa con los tildes, en s. */
const SCAN = 5.2
/** Cuánto se abre cada hito para que el escáner pase entre sus capas. */
const OPEN = 30

type Triple = [number, number, number]
interface Pose {
  p: Triple
  /** Tamaño. */
  d: Triple
  /** Giro, en rad. */
  r: Triple
}

export interface Piece {
  /** Las cuatro etapas. */
  poses: [Pose, Pose, Pose, Pose]
  /** Hito (0 a 3). */
  stack: number
  /** Cuándo arranca a moverse respecto de las demás (0 a 1). */
  delay: number
}

/** Formas de la operación de hoy: hojas, columnas, cajas y renglones. */
const LOOSE: readonly Triple[] = [
  [60, 3, 78],
  [18, 62, 18],
  [36, 36, 36],
  [74, 12, 24],
]
/** Dónde queda cada hito dentro del bloque. */
const CORNERS: readonly (readonly [number, number])[] = [
  [-1, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
]

/** Centro de cada hito en el piso: en fila, o en 2 × 2 si el marco es angosto. */
export function stackSpot(stack: number, compact: boolean): { s: number; t: number } {
  if (compact) return { s: (stack % 2 === 0 ? -1 : 1) * 92, t: (stack < 2 ? -1 : 1) * 150 }
  return { s: (stack - 1.5) * 156, t: 0 }
}

/** Las 32 piezas con sus cuatro poses. Determinista: siempre el mismo desorden. */
export function pieces(compact: boolean): Piece[] {
  // Generador lineal congruente: entra en un entero exacto de 53 bits.
  let seed = 11
  const random = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
  return Array.from({ length: COUNT }, (_, i) => {
    const stack = i >> 3
    const level = (i >> 1) & 1
    const q: Triple = [((i & 1) - 0.5) * UNIT, (level + 0.5) * UNIT, (((i >> 2) & 1) - 0.5) * UNIT]
    const dark = i === DARK

    const angle = i * 2.39996 + random() * 0.5
    const radius = 70 + Math.sqrt((i + 0.5) / COUNT) * 290
    const spread = compact ? 0.5 : 1
    const around = onFloor(Math.cos(angle) * radius * spread, Math.sin(angle) * radius * (compact ? 0.62 : 0.42))
    const up = 92 + (Math.sin(angle * 1.7) * 64 + (random() - 0.5) * 60) * (compact ? 1.5 : 1)
    const delay = random()
    const found = onFloor(compact ? 6 : 26, 210)
    const loose: Pose = dark
      ? { p: [found.x, 184, found.z], d: compact ? [34, 34, 34] : [46, 46, 46], r: [0.35, 0.5, 0.2] }
      : {
          p: [around.x, up, around.z],
          d: LOOSE[i % 4]!,
          r: [random() * 1.4 - 0.7, random() * 3, random() * 1.4 - 0.7],
        }

    const spot = stackSpot(stack, compact)
    const at = onFloor(spot.s, spot.t)
    const corner = CORNERS[stack]!
    const cube: Triple = [UNIT, UNIT, UNIT]
    const flat: Triple = [0, 0, 0]
    return {
      stack,
      delay,
      poses: [
        loose,
        { p: [at.x + q[0], q[1], at.z + q[2]], d: cube, r: flat },
        { p: [at.x + q[0], q[1] + level * OPEN, at.z + q[2]], d: cube, r: flat },
        { p: [corner[0] * UNIT + q[0], q[1], corner[1] * UNIT + q[2]], d: cube, r: flat },
      ],
    }
  })
}

/** Cuánto va (0 a 1) una pieza que arranca con `delay` de retraso, con el paso entre etapas en `f`. */
export const pieceProgress = (f: number, delay: number) => ease(clamp01(f * 1.5 - delay * 0.5))

/** Cuánto bajó la pieza oscura a su lugar (0 a 1): se apoya en la pausa de la última etapa, con el scroll. */
export const dropOf = ({ stage, dwell }: HowState) => (stage >= 3 ? ease(clamp01((dwell - 0.28) / 0.3)) : 0)

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
/** Cuánto pesa la etapa `k`: 1 en su pausa, 0 bien antes de la vecina. */
const weight = (stage: number, k: number) => clamp01(1 - Math.abs(stage - k) * 2.6)

/** Segmentos de una curva entre dos piezas sueltas, que hace un rulo en el camino. */
function thread(a: Vector3, b: Vector3, i: number): number[] {
  const c1 = a.clone().add(onFloor(i % 2 ? 120 : -90)).add(new Vector3(0, 60, 0))
  const c2 = b.clone().add(onFloor(i % 3 ? -110 : 80)).add(new Vector3(0, -60, 0))
  const flat: number[] = []
  let last: Vector3 | null = null
  const N = 20
  for (let k = 0; k <= N; k++) {
    const t = k / N
    const u = 1 - t
    const p = a
      .clone()
      .multiplyScalar(u * u * u)
      .addScaledVector(c1, 3 * u * u * t)
      .addScaledVector(c2, 3 * u * t * t)
      .addScaledVector(b, t * t * t)
    if (last) flat.push(last.x, last.y, last.z, p.x, p.y, p.z)
    last = p
  }
  return flat
}

export const buildPieces: BuildFigure = (kit, look, compact) => {
  const root = new Group()
  root.add(kit.dotGrid(compact ? 260 : 330))
  const shadow = kit.shadow(1, 1)
  ;(shadow.material as MeshBasicMaterial).opacity = 0.5
  // Más ancha que profunda, como la fila de hitos: su eje x va a la derecha en pantalla.
  const ground = new Group()
  ground.rotation.y = Math.PI / 4
  ground.add(shadow)
  root.add(ground)

  // ── Materiales propios ───────────────────────────────────────
  /** Sin verificar: caras blancas y trazo suave. Se mezclan con los del kit según cuánto pesa la etapa 3. */
  const draftSide = kit.face(kit.top.color.clone())
  const draftFront = kit.face(kit.top.color.clone())
  const draftLine = kit.line(FIGURE.strokeWidth, tint(0))
  const deepLine = kit.line(FIGURE.strokeWidth, kit.deep.color.clone().lerp(kit.top.color, 0.3))
  const deepTop = kit.face(kit.deep.color.clone().lerp(kit.top.color, 0.02))
  const plain = [kit.side, kit.side, kit.top, kit.top, kit.front, kit.front]
  const draft = [draftSide, draftSide, kit.top, kit.top, draftFront, draftFront]
  const fading = (width: number) => {
    const m = kit.line(width, kit.mix(1))
    m.transparent = true
    return m
  }

  // ── Piezas ───────────────────────────────────────────────────
  const data = pieces(compact)
  const meshes = data.map((_, i) => {
    const dark = i === DARK
    const g = dark ? kit.box(1, 1, 1, { line: deepLine, top: deepTop, side: kit.deep, front: kit.deep }) : kit.box(1, 1, 1)
    const [mesh, lines] = g.children as [Mesh, LineSegments2]
    g.rotation.order = 'ZYX'
    root.add(g)
    return { g, mesh, lines, dark }
  })

  // Los hilos: cómo se conecta hoy lo que está suelto.
  const linkLine = fading(FIGURE.strokeWidth)
  const spot = (i: number) => new Vector3(...data[i % COUNT]!.poses[0].p)
  const links = kit.segments(
    Array.from({ length: 17 }, (_, i) => thread(spot(i * 7 + 3), spot(i * 13 + 10), i)).flat(),
    linkLine,
  )
  root.add(links)

  // El camino que une los hitos.
  const pathLine = fading(FIGURE.strokeWidth)
  const path = compact
    ? [0, 1, 3, 2].map((s) => stackSpot(s, true)).map(({ s, t }) => onFloor(s, t))
    : [onFloor(-320), onFloor(320)]
  const way = kit.polyline(path, pathLine)
  root.add(way)

  // ── Escáner: un plano que baja por los hitos ─────────────────
  const reach = compact ? { s: 176, t: 236 } : { s: 312, t: 84 }
  const scan = new Group()
  const planeMaterial = kit.face(kit.top.color.clone())
  planeMaterial.transparent = true
  planeMaterial.depthWrite = false
  const plane = new Mesh(new PlaneGeometry(reach.s * 2, reach.t * 2), planeMaterial)
  plane.rotation.x = -Math.PI / 2
  const spin = new Group()
  // El eje x del plano va a la derecha en pantalla.
  spin.rotation.y = Math.PI / 4
  spin.add(plane)
  scan.add(spin)
  const scanLine = fading(FIGURE.strokeStrongWidth)
  const corners = [
    onFloor(-reach.s, -reach.t),
    onFloor(reach.s, -reach.t),
    onFloor(reach.s, reach.t),
    onFloor(-reach.s, reach.t),
  ]
  scan.add(kit.polyline(corners, scanLine, true))
  root.add(scan)

  // ── Tildes, de frente a la cámara ────────────────────────────
  const facing = new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(CAMERA_DIR, new Vector3(), new Vector3(0, 1, 0)))
  const discGeometry = new CircleGeometry(13, 40)
  const checks = [0, 1, 2, 3].map((s) => {
    const g = new Group()
    g.quaternion.copy(facing)
    g.add(new Mesh(discGeometry, kit.deep))
    g.add(kit.polyline([new Vector3(-5, 0, 0.6), new Vector3(-1.4, -3.8, 0.6), new Vector3(5.4, 4, 0.6)], kit.onDeep))
    const { s: at, t } = stackSpot(s, compact)
    g.position.copy(onFloor(at, t)).setY(150).addScaledVector(CAMERA_DIR, 40)
    root.add(g)
    return g
  })

  // ── La onda de la última pieza al apoyarse ───────────────────
  const waveLine = fading(FIGURE.strokeStrongWidth)
  const wave = kit.circle(0, 0, 1, 0.6, waveLine, 72)
  root.add(wave)

  // ── Lupa: el aro y el mango; el vidrio de Essentia va encima ──
  const R = look.lens / 2
  const loupe = new Group()
  loupe.quaternion.copy(facing)
  const rimGeometry = new TorusGeometry(R + 2, 3, 12, 72)
  loupe.add(new Mesh(rimGeometry, kit.deep))
  const handle = kit.box(R * 0.95, 11, 11, { line: kit.strong, top: kit.deep, side: kit.deep, front: kit.deep })
  const away = R + 4 + R * 0.475
  handle.position.set(away * Math.SQRT1_2, -away * Math.SQRT1_2, 0)
  handle.rotation.z = -Math.PI / 4
  loupe.add(handle)
  root.add(loupe)
  const lens = { center: new Vector3(), radius: R, amount: 1 }

  const euler = new Euler()
  const view = [
    { zoom: 1, y: compact ? 104 : 112 },
    { zoom: 1, y: compact ? 40 : 52 },
    { zoom: 1, y: compact ? 56 : 66 },
    { zoom: look.blockZoom, y: 52 },
  ]

  return {
    root,
    frame: compact ? { width: 420, height: 420 } : { width: 800, height: 312 },
    lens,
    view({ stage }) {
      const k = Math.min(2, Math.floor(stage))
      const f = ease(stage - k)
      return { zoom: lerp(view[k]!.zoom, view[k + 1]!.zoom, f), y: lerp(view[k]!.y, view[k + 1]!.y, f) }
    },
    alive({ stage }) {
      return stage < 0.4 || weight(stage, 2) > 0 || stage > 2.5
    },
    update(state, time) {
      const { stage, dwell } = state
      const k = Math.min(2, Math.floor(stage))
      const f = stage - k
      const loose = clamp01(1 - stage * 2.5)
      const check = weight(stage, 2)
      const close = clamp01((stage - 2.5) * 2)
      const drop = dropOf(state)
      const hit = stage >= 3 ? clamp01((dwell - 0.56) / 0.44) : 0

      const cycle = (time % SCAN) / SCAN
      const scanY = lerp(176, -12, ease(clamp01(cycle / 0.55)))

      draftSide.color.copy(kit.side.color).lerp(kit.top.color, check)
      draftFront.color.copy(kit.front.color).lerp(kit.top.color, check)
      draftLine.color.copy(kit.normal.color).lerp(kit.mix(look.stroke * 0.6), check)

      meshes.forEach(({ g, mesh, lines, dark }, i) => {
        const piece = data[i]!
        const a = piece.poses[k]!
        const b = piece.poses[k + 1]!
        const t = pieceProgress(f, piece.delay)
        g.position.set(lerp(a.p[0], b.p[0], t), lerp(a.p[1], b.p[1], t), lerp(a.p[2], b.p[2], t))
        // Viaja en un arco, y suelta flota apenas.
        g.position.y += Math.sin(Math.PI * t) * (26 + piece.delay * 30)
        g.position.y += loose * Math.sin(time * 0.8 + i * 1.7) * 5
        if (dark) g.position.y += close * (1 - drop) * (78 + Math.sin(time * 1.6) * 4)
        g.scale.set(lerp(a.d[0], b.d[0], t), lerp(a.d[1], b.d[1], t), lerp(a.d[2], b.d[2], t))
        euler.set(
          lerp(a.r[0], b.r[0], t),
          lerp(a.r[1], b.r[1], t) + loose * Math.sin(time * 0.35 + i) * 0.14 * (1 - t),
          lerp(a.r[2], b.r[2], t),
          'ZYX',
        )
        g.rotation.copy(euler)
        if (dark) {
          lens.center.copy(g.position)
          return
        }
        const verified = check === 0 || g.position.y > scanY
        mesh.material = (verified ? plain : draft) as Material[]
        lines.material = verified ? kit.normal : draftLine
      })

      shadow.scale.set(lerp(compact ? 400 : 780, 420, close), lerp(compact ? 520 : 400, 380, close), 1)

      linkLine.opacity = look.links * loose
      links.visible = loose > 0
      pathLine.opacity = look.stroke * clamp01(1.2 - Math.abs(stage - 1.5) * 1.6)
      way.visible = pathLine.opacity > 0

      scan.visible = check > 0 && scanY > -8
      scan.position.y = scanY
      planeMaterial.opacity = 0.55 * check
      scanLine.opacity = FIGURE.strokeStrongOpacity * check
      checks.forEach((g, s) => {
        const on = ease(clamp01((cycle - 0.55 - s * 0.06) / 0.05)) * clamp01((1 - cycle) / 0.06) * check
        g.visible = on > 0.01
        g.scale.setScalar(Math.max(0.001, on))
      })

      wave.visible = hit > 0 && hit < 1
      wave.scale.set(40 + hit * 260, 1, 40 + hit * 260)
      waveLine.opacity = 0.4 * (1 - hit)

      // La lupa queda entre la pieza y la cámara, con una deriva mínima.
      lens.amount = loose
      lens.center.addScaledVector(CAMERA_DIR, 260)
      lens.center.add(onFloor(Math.sin(time * 0.7) * 6 * loose))
      lens.center.y += Math.cos(time * 0.9) * 4 * loose
      loupe.visible = loose > 0.01
      loupe.position.copy(lens.center)
      loupe.scale.setScalar(Math.max(0.001, loose))
    },
  }
}
