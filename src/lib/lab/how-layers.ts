/**
 * «Capas», la otra propuesta de «Cómo trabajamos» (guardada a pedido del
 * usuario, 2026-11-30): una vista explotada que se construye hacia arriba, con
 * el problema de cimiento. Cada paso es una capa que baja sobre la anterior y,
 * al final del scroll, todo se cierra bajo el sello del ok.
 *
 * Vive en el banco de pruebas: se elige ahí y el sitio no la incluye. Usa el
 * mismo recorrido y el mismo texto que Piezas.
 */
import { CylinderGeometry, Group, Mesh, MeshBasicMaterial, Shape, ShapeGeometry, Vector3 } from 'three'
import { FIGURE } from '$lib/tokens.js'
import { clamp01, ease, type HowState } from '$lib/scene/how-work-look.js'
import { onFloor, roundedShape, type Kit } from '$lib/scene/figures/kit.js'
import type { BuildFigure } from '$lib/scene/figures/pieces.js'

/** Lado y alto de una capa, en px de diseño. */
const SIDE = 300
const THICK = 12
/** Separación entre capas abiertas y cerradas. */
const OPEN = 96
const CLOSED = 30
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** Cuánto se cerraron las capas (0 a 1), en la pausa de la última etapa. */
const closeOf = ({ stage, dwell }: HowState) => (stage >= 3 ? ease(clamp01((dwell - 0.45) / 0.4)) : 0)

/** Un tilde apoyado en el plano xz, que se lee de frente. */
const tick = (kit: Kit, x: number, z: number, y: number, size: number, material = kit.strong) =>
  kit.polyline(
    [onFloor(-size, 0), onFloor(-size * 0.28, size * 0.9), onFloor(size * 1.1, -size)].map((p) => p.add(new Vector3(x, y, z))),
    material,
  )

export const buildLayers: BuildFigure = (kit) => {
  const root = new Group()
  root.add(kit.dotGrid(300))
  root.add(kit.shadow(560, 560))

  const Y = THICK + 0.4
  const layer = () => {
    const g = new Group()
    g.add(kit.slab(SIDE, SIDE, THICK, { r: 30 }))
    root.add(g)
    return g
  }
  /** Conector en ángulo recto, en el plano de la capa. */
  const wire = (g: Group, points: [number, number][], material = kit.normal) =>
    g.add(kit.polyline(points.map(([x, z]) => new Vector3(x, Y, z)), material))

  // ── 1. La operación de hoy: nodos enredados; el oscuro es donde se pierde el tiempo ──
  const today = layer()
  wire(today, [[-92, -92], [-92, -10], [10, -10], [10, -92], [96, -92]])
  wire(today, [[-92, -92], [-30, -92], [-30, 92], [96, 92]])
  wire(today, [[-92, 92], [-92, 40], [60, 40], [60, -40], [96, -40], [96, -92]])
  wire(today, [[10, -10], [96, -10], [96, 92]])
  wire(today, [[-92, 92], [10, 92], [10, 20], [-60, 20], [-60, -92]])
  for (const [x, z] of [[-92, -92], [96, -92], [-92, 92], [96, 92]] as const) {
    const node = kit.slab(50, 38, 3, { r: 8 })
    node.position.set(x, THICK, z)
    today.add(node)
  }
  const problem = kit.box(60, 32, 60, { line: kit.strong, top: kit.deep, side: kit.deep, front: kit.deep })
  problem.position.set(8, THICK + 16, 0)
  today.add(problem)

  // ── 2. Los hitos ─────────────────────────────────────────────
  const plan = layer()
  wire(plan, [[-104, 40], [104, 40]], kit.strong)
  for (let i = 0; i < 4; i++) {
    const x = -96 + i * 64
    const h = 18 + i * 12
    const accent = i === 1
    const block = accent ? kit.box(42, h, 54, { line: kit.strong, top: kit.deep, side: kit.deep, front: kit.deep }) : kit.box(42, h, 54)
    block.position.set(x, THICK + h / 2, -18)
    plan.add(block)
    const mark = kit.slab(16, 16, 2, { r: 8, top: accent ? kit.deep : kit.top })
    mark.position.set(x, THICK, 40)
    plan.add(mark)
  }
  plan.add(kit.text(-110, 84, [150, 100], 16, Y))

  // ── 3. La verificación ───────────────────────────────────────
  const verify = layer()
  const tiles = Array.from({ length: 9 }, (_, i) => {
    const g = new Group()
    const x = -82 + (i % 3) * 82
    const z = -82 + Math.floor(i / 3) * 82
    g.position.set(x, THICK, z)
    const plain = kit.slab(64, 64, 5, { r: 12 })
    const current = kit.slab(64, 64, 5, { r: 12, line: kit.strong, top: kit.deep })
    const done = tick(kit, 0, 0, 5.4, 13)
    const doing = tick(kit, 0, 0, 5.4, 13, kit.onDeep)
    g.add(plain, current, done, doing)
    verify.add(g)
    return { g, plain, current, done, doing }
  })

  // ── 4. Tu ok ─────────────────────────────────────────────────
  const approve = layer()
  approve.add(kit.rrect(0, 0, 220, 220, 20, Y))
  const seal = new Group()
  const disc = new Mesh(new CylinderGeometry(62, 62, 8, 64), kit.deep)
  disc.position.y = 4
  seal.add(disc)
  seal.add(tick(kit, 0, 0, 8.6, 28, kit.onDeep))
  seal.position.y = THICK
  approve.add(seal)

  // ── Guías punteadas y velos ──────────────────────────────────
  const layers = [today, plan, verify, approve]
  const guides = layers.slice(1).map(() => {
    const m = kit.line(FIGURE.strokeWidth, kit.mix(1))
    m.transparent = true
    m.dashed = true
    m.dashSize = 3
    m.gapSize = 5
    const edge = SIDE / 2 - 10
    const g = kit.segments([-edge, 0, edge, -edge, 1, edge, edge, 0, -edge, edge, 1, -edge, edge, 0, edge, edge, 1, edge], m)
    root.add(g)
    return { g, m }
  })
  /** La capa ya hecha se aclara bajo un velo de papel. */
  const veils = layers.slice(0, 3).map((g) => {
    const m = new MeshBasicMaterial({ color: kit.top.color, transparent: true, depthWrite: false })
    const veil = new Mesh(new ShapeGeometry(roundedShape(SIDE - 6, SIDE - 6, 28) as Shape), m)
    veil.rotation.x = -Math.PI / 2
    veil.position.y = THICK + 0.9
    g.add(veil)
    return { veil, m }
  })

  const heightOf = (stage: number, close: number) => stage * lerp(OPEN, CLOSED, close)

  return {
    root,
    frame: { width: 430, height: 400 },
    view(state) {
      const close = closeOf(state)
      const zoom = lerp(lerp(1.3, 0.78, ease(clamp01(state.stage / 3))), 1.1, close)
      return { zoom, y: heightOf(state.stage, close) / 2 + 8 }
    },
    alive: ({ stage }) => stage > 1.2,
    update(state, time) {
      const { stage } = state
      const close = closeOf(state)
      const gap = lerp(OPEN, CLOSED, close)
      layers.forEach((g, i) => {
        // Cada capa baja sobre la anterior.
        const landed = i === 0 ? 1 : ease(clamp01(stage - i + 1))
        g.visible = landed > 0
        g.position.y = i * gap + (1 - landed) * 420
        const guide = guides[i - 1]
        if (guide) {
          const from = (i - 1) * gap + THICK
          guide.g.visible = landed > 0 && close < 1
          guide.g.position.y = from
          const length = Math.max(1, g.position.y - from)
          guide.g.scale.y = length
          guide.g.computeLineDistances()
          guide.m.dashScale = length
          guide.m.opacity = 0.4 * landed * (1 - close)
        }
        const veil = veils[i]
        if (veil) {
          veil.m.opacity = 0.42 * clamp01(stage - i)
          veil.veil.visible = veil.m.opacity > 0
        }
      })
      const on = (time * 1.6) % 12
      const current = Math.floor(on)
      tiles.forEach(({ g, plain, current: active, done, doing }, i) => {
        const now = i === current
        g.position.y = THICK + (now ? ease(clamp01((on % 1) * 3)) * 10 : 0)
        plain.visible = !now
        active.visible = now
        done.visible = i < current
        doing.visible = now
      })
      const grow = stage >= 3 ? ease(clamp01(state.dwell / 0.35)) : 0
      seal.visible = grow > 0.01
      seal.scale.setScalar(Math.max(0.001, grow))
    },
  }
}
