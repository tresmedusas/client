/**
 * Muchos cuerpos rígidos en dos llamadas de dibujo: una malla con todas las
 * caras y un trazo con todas las aristas. Las figuras de Aplynaut, el Colegio
 * Marín y Pulso mueven entre 15 y 150 piezas; con un `kit.box` por pieza serían
 * cientos de llamadas por frame.
 *
 * Las posiciones se calculan en la CPU, así que cada cara toma su luz de hacia
 * dónde mira en ese momento (arriba papel, los lados un desvanecido de la
 * tinta, como en el kit): una pieza que gira no arrastra su sombra, y un
 * cilindro sale con el borde modelado. También por eso los cilindros llevan su
 * silueta, que depende de la cámara y `EdgesGeometry` no la da.
 */
import {
  BufferGeometry,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  Float32BufferAttribute,
  Group,
  Matrix4,
  Mesh,
  ShapeUtils,
  Vector2,
  Vector3,
  type InterleavedBufferAttribute,
  type MeshBasicMaterial,
  SRGBColorSpace,
} from 'three'
import type { LineMaterial } from 'three/addons/lines/LineMaterial.js'
import type { LineSegments2 } from 'three/addons/lines/LineSegments2.js'
import { FIGURE } from '$lib/tokens.js'
import { CAMERA_DIR, type Kit } from '../kit.js'

/** Los colores de una superficie según hacia dónde mira, y el de sus aristas. */
export interface Skin {
  top: Color
  side: Color
  front: Color
  line: Color
}

/** Un cilindro que necesita silueta: los centros de sus tapas y el radio. */
interface Round {
  a: Vector3
  b: Vector3
  r: number
  skin: number
}

/** Un cuerpo en su propio espacio. `skins` y `edgeSkins` dicen qué superficie lleva cada vértice y cada arista. */
export interface Solid {
  positions: number[]
  normals: number[]
  skins: number[]
  edges: number[]
  edgeSkins: number[]
  rounds: Round[]
}

export type Point = readonly [number, number]

const empty = (): Solid => ({ positions: [], normals: [], skins: [], edges: [], edgeSkins: [], rounds: [] })

export function join(...solids: Solid[]): Solid {
  const out = empty()
  for (const s of solids) {
    // De a uno: con `push(...)` un cuerpo grande desborda la pila.
    for (const v of s.positions) out.positions.push(v)
    for (const v of s.normals) out.normals.push(v)
    for (const v of s.skins) out.skins.push(v)
    for (const v of s.edges) out.edges.push(v)
    for (const v of s.edgeSkins) out.edgeSkins.push(v)
    out.rounds.push(...s.rounds)
  }
  return out
}

/** El mismo cuerpo, movido o girado (sin escalas desparejas). */
export function moved(solid: Solid, m: Matrix4): Solid {
  const v = new Vector3()
  const each = (flat: number[], dir: boolean) => {
    const out: number[] = []
    for (let i = 0; i < flat.length; i += 3) {
      v.set(flat[i]!, flat[i + 1]!, flat[i + 2]!)
      if (dir) v.transformDirection(m)
      else v.applyMatrix4(m)
      out.push(v.x, v.y, v.z)
    }
    return out
  }
  return {
    ...solid,
    positions: each(solid.positions, false),
    normals: each(solid.normals, true),
    edges: each(solid.edges, false),
    rounds: solid.rounds.map((r) => ({ ...r, a: r.a.clone().applyMatrix4(m), b: r.b.clone().applyMatrix4(m) })),
  }
}

export const shifted = (solid: Solid, x: number, y: number, z: number) => moved(solid, new Matrix4().makeTranslation(x, y, z))

/** Trazos sueltos sobre un cuerpo: pares de puntos. */
export function strokes(flat: number[], skin = 0): Solid {
  return { ...empty(), edges: flat, edgeSkins: Array.from({ length: flat.length / 6 }, () => skin) }
}

/** Una curva como trazos; `closed` la cierra. */
export function curve(points: readonly Vector3[], closed = false, skin = 0): Solid {
  const flat: number[] = []
  const n = closed ? points.length : points.length - 1
  for (let i = 0; i < n; i++) {
    const a = points[i]!
    const b = points[(i + 1) % points.length]!
    flat.push(a.x, a.y, a.z, b.x, b.y, b.z)
  }
  return strokes(flat, skin)
}

/** Más cerrado que esto (coseno), un quiebre del contorno es una esquina con su arista. */
const SMOOTH = Math.cos(0.7)

/** Un contorno del plano xz (y sus agujeros), levantado de `y0` a `y0 + h`. */
export function prism(contour: readonly Point[], h: number, { holes = [], y0 = 0, skin = 0, outline = true }: { holes?: readonly (readonly Point[])[]; y0?: number; skin?: number; outline?: boolean } = {}): Solid {
  const out = empty()
  const vertex = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => {
    out.positions.push(x, y, z)
    out.normals.push(nx, ny, nz)
    out.skins.push(skin)
  }
  const edge = (...p: number[]) => {
    out.edges.push(...p)
    out.edgeSkins.push(skin)
  }
  const y1 = y0 + h
  const outer = contour.map(([x, z]) => new Vector2(x, z))
  const inner = holes.map((hole) => hole.map(([x, z]) => new Vector2(x, z)))
  if (ShapeUtils.isClockWise(outer)) outer.reverse()
  for (const hole of inner) if (!ShapeUtils.isClockWise(hole)) hole.reverse()

  const all = [outer, ...inner].flat()
  for (const face of ShapeUtils.triangulateShape(outer, inner)) {
    for (const i of face) vertex(all[i]!.x, y1, all[i]!.y, 0, 1, 0)
    for (const i of face) vertex(all[i]!.x, y0, all[i]!.y, 0, -1, 0)
  }
  for (const ring of [outer, ...inner]) {
    const n = ring.length
    const normal = ring.map((p, i) => {
      const q = ring[(i + 1) % n]!
      return new Vector2(q.y - p.y, p.x - q.x).normalize()
    })
    for (let i = 0; i < n; i++) {
      const p = ring[i]!
      const q = ring[(i + 1) % n]!
      const own = normal[i]!
      const before = normal[(i + n - 1) % n]!
      const after = normal[(i + 1) % n]!
      const np = own.dot(before) > SMOOTH ? own.clone().add(before).normalize() : own
      const nq = own.dot(after) > SMOOTH ? own.clone().add(after).normalize() : own
      vertex(p.x, y0, p.y, np.x, 0, np.y)
      vertex(q.x, y0, q.y, nq.x, 0, nq.y)
      vertex(q.x, y1, q.y, nq.x, 0, nq.y)
      vertex(p.x, y0, p.y, np.x, 0, np.y)
      vertex(q.x, y1, q.y, nq.x, 0, nq.y)
      vertex(p.x, y1, p.y, np.x, 0, np.y)
      if (!outline) continue
      edge(p.x, y0, p.y, q.x, y0, q.y)
      edge(p.x, y1, p.y, q.x, y1, q.y)
      if (np === own) edge(p.x, y0, p.y, p.x, y1, p.y)
    }
  }
  return out
}

/** Un contorno del plano xy (de frente, z hacia quien mira), de `z0` a `z0 + depth`. */
export function panel(contour: readonly Point[], depth: number, { z0 = 0, holes = [], skin = 0, outline = true }: { z0?: number; holes?: readonly (readonly Point[])[]; skin?: number; outline?: boolean } = {}): Solid {
  // Acostado, el alto es −z; al pararlo (girar 90° sobre x) vuelve a ser y.
  const lay = (points: readonly Point[]): Point[] => points.map(([x, y]) => [x, -y])
  return moved(prism(lay(contour), depth, { y0: z0, holes: holes.map(lay), skin, outline }), new Matrix4().makeRotationX(Math.PI / 2))
}

export const rect = (w: number, h: number, cx = 0, cy = 0): Point[] => [
  [cx - w / 2, cy - h / 2],
  [cx + w / 2, cy - h / 2],
  [cx + w / 2, cy + h / 2],
  [cx - w / 2, cy + h / 2],
]

/** Rectángulo redondeado, con `n` tramos por esquina. */
export function rounded(w: number, h: number, r: number, n = 4): Point[] {
  const out: Point[] = []
  const corner = (cx: number, cy: number, from: number) => {
    for (let i = 0; i <= n; i++) {
      const a = from + (i / n) * (Math.PI / 2)
      out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r])
    }
  }
  corner(w / 2 - r, h / 2 - r, 0)
  corner(-w / 2 + r, h / 2 - r, Math.PI / 2)
  corner(-w / 2 + r, -h / 2 + r, Math.PI)
  corner(w / 2 - r, -h / 2 + r, Math.PI * 1.5)
  return out
}

/** Caja apoyada en `y0`, centrada en x y z. */
export const block = (w: number, h: number, d: number, { x = 0, y = 0, z = 0, skin = 0 } = {}): Solid => shifted(prism(rect(w, d), h, { skin }), x, y, z)

/**
 * Un cuerpo torneado alrededor del eje x: el perfil son puntos (x, radio). Los
 * tramos de radio constante llevan silueta, y cada quiebre, su aro.
 */
export function turned(profile: readonly Point[], { n = 56, skin = 0, rings = true }: { n?: number; skin?: number; rings?: boolean } = {}): Solid {
  const out = empty()
  const at = (i: number) => ((i % n) / n) * Math.PI * 2
  const vertex = (x: number, r: number, a: number, nx: number, nr: number) => {
    out.positions.push(x, Math.cos(a) * r, Math.sin(a) * r)
    out.normals.push(nx, Math.cos(a) * nr, Math.sin(a) * nr)
    out.skins.push(skin)
  }
  for (let k = 0; k + 1 < profile.length; k++) {
    const [x0, r0] = profile[k]!
    const [x1, r1] = profile[k + 1]!
    const length = Math.hypot(x1 - x0, r1 - r0)
    if (length === 0) continue
    // Hacia afuera, con el perfil recorrido de izquierda a derecha.
    const nx = -(r1 - r0) / length
    const nr = (x1 - x0) / length
    for (let i = 0; i < n; i++) {
      const a = at(i)
      const b = at(i + 1)
      vertex(x0, r0, a, nx, nr)
      vertex(x1, r1, a, nx, nr)
      vertex(x1, r1, b, nx, nr)
      vertex(x0, r0, a, nx, nr)
      vertex(x1, r1, b, nx, nr)
      vertex(x0, r0, b, nx, nr)
    }
    if (Math.abs(r1 - r0) < 0.01 && r0 > 0) out.rounds.push({ a: new Vector3(x0, 0, 0), b: new Vector3(x1, 0, 0), r: r0, skin })
  }
  if (rings) {
    for (const [x, r] of profile) {
      if (r <= 0) continue
      for (let i = 0; i < n; i++) {
        const a = at(i)
        const b = at(i + 1)
        out.edges.push(x, Math.cos(a) * r, Math.sin(a) * r, x, Math.cos(b) * r, Math.sin(b) * r)
        out.edgeSkins.push(skin)
      }
    }
  }
  return out
}

// ── Superficies ────────────────────────────────────────────────
export const skinOf = (top: Color, side: Color, front: Color, line: Color): Skin => ({ top, side, front, line })
export const newSkin = (): Skin => skinOf(new Color(), new Color(), new Color(), new Color())

/** Papel con trazos de tinta: las caras del kit. */
export const paperSkin = (kit: Kit): Skin => skinOf(kit.top.color.clone(), kit.side.color.clone(), kit.front.color.clone(), kit.normal.color.clone())

/** El color del cliente, como `kit.accentBox`. */
export function accentSkin(kit: Kit): Skin {
  const { top, side, front, line } = kit.accentBox
  const color = (m: unknown, fallback: Color) => ((m as MeshBasicMaterial | undefined)?.color ?? fallback).clone()
  return skinOf(color(top, kit.deep.color), color(side, kit.deep.color), color(front, kit.deep.color), line?.color.clone() ?? kit.normal.color.clone())
}

/** Lo que quedó afuera: papel con un trazo apenas visible. `amount` 0 desaparece en el papel. */
export const paleSkin = (kit: Kit, amount: number): Skin => {
  const paper = kit.top.color
  const toward = (c: Color, t: number) => paper.clone().lerp(c, t)
  return skinOf(paper.clone(), toward(kit.side.color, amount), toward(kit.front.color, amount), toward(kit.normal.color, amount))
}

/** Un tono claro del color del cliente: su matiz limpio, sin el gris que deja mezclarlo con papel. `light` es la luz de la cara de arriba. */
export function tintSkin(accent: Skin, light: number): Skin {
  const { h, s } = accent.front.getHSL({ h: 0, s: 0, l: 0 }, SRGBColorSpace)
  const tone = (l: number) => new Color().setHSL(h, s * 0.52, l, SRGBColorSpace)
  return skinOf(tone(light), tone(light - 0.07), tone(light - 0.03), tone(light - 0.34))
}

export function mixSkin(out: Skin, a: Skin, b: Skin, t: number): Skin {
  out.top.lerpColors(a.top, b.top, t)
  out.side.lerpColors(a.side, b.side, t)
  out.front.lerpColors(a.front, b.front, t)
  out.line.lerpColors(a.line, b.line, t)
  return out
}

/** El generador del repo: lineal congruente, entra en un entero exacto de 53 bits. */
export function seeded(seed: number): () => number {
  let state = seed
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296
    return state / 4294967296
  }
}

/** Avance de `t` entre `from` y `to`, de 0 a 1 y suavizado en las dos puntas (sin tirón: quinta potencia). */
export function span(t: number, from: number, to: number): number {
  const u = Math.min(1, Math.max(0, (t - from) / (to - from)))
  return u * u * u * (u * (u * 6 - 15) + 10)
}

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/**
 * De `from` a `to` sin atravesar a nadie: `across` (0 a 1) es lo que ya cruzó
 * en la pantalla y `depth`, cuánto flota hacia quien mira. Con una cámara
 * ortográfica esa altura no se ve, así que cada pieza viaja en su carril y el
 * cruce queda siempre por delante o por detrás.
 */
export function approach(out: Vector3, from: Vector3, to: Vector3, toward: Vector3, across: number, depth: number): Vector3 {
  out.subVectors(from, to)
  out.addScaledVector(toward, -out.dot(toward)).multiplyScalar(1 - across)
  return out.add(to).addScaledVector(toward, depth)
}

const ORIGIN = new Vector3()

/** Los cuerpos de una figura. `begin`, `set` para cada uno que se ve, y `end`. */
export class Batch {
  readonly root = new Group()
  readonly face: MeshBasicMaterial
  readonly stroke: LineMaterial
  private readonly mesh: Mesh
  private readonly lines: LineSegments2
  private readonly position: Float32BufferAttribute
  private readonly color: Float32BufferAttribute
  private readonly from: { vertex: number; edge: number }[] = []
  private readonly view = new Vector3()
  private cos = 1
  private sin = 0

  constructor(kit: Kit, private readonly solids: readonly Solid[]) {
    let vertex = 0
    let edge = 0
    for (const s of solids) {
      this.from.push({ vertex, edge })
      vertex += s.positions.length / 3
      edge += s.edges.length / 6 + s.rounds.length * 2
    }
    this.face = kit.face(new Color(1, 1, 1))
    this.face.vertexColors = true
    // Las tapas y los lados se arman sin cuidar el sentido de cada triángulo.
    this.face.side = DoubleSide
    this.position = new Float32BufferAttribute(vertex * 3, 3).setUsage(DynamicDrawUsage)
    this.color = new Float32BufferAttribute(vertex * 3, 3).setUsage(DynamicDrawUsage)
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', this.position)
    geometry.setAttribute('color', this.color)
    this.mesh = new Mesh(geometry, this.face)
    this.stroke = kit.line(FIGURE.strokeWidth, new Color(1, 1, 1))
    this.stroke.vertexColors = true
    this.lines = kit.segments(Array.from({ length: edge * 6 }, () => 0), this.stroke)
    this.lines.geometry.setColors(new Float32Array(edge * 6))
    // Se mueven en la CPU: el volumen que three calcula una vez no sirve para descartarlos.
    this.mesh.frustumCulled = this.lines.frustumCulled = false
    this.root.add(this.mesh, this.lines)
  }

  /** `yaw` es el giro de la figura entera: la luz y la silueta quedan fijas a la cámara. */
  begin(yaw = 0) {
    this.cos = Math.cos(yaw)
    this.sin = Math.sin(yaw)
    this.view.copy(CAMERA_DIR).applyAxisAngle(UP, -yaw)
    ;(this.position.array as Float32Array).fill(0)
    this.segments('instanceStart').fill(0)
  }

  private segments(name: 'instanceStart' | 'instanceColorStart'): Float32Array {
    return (this.lines.geometry.getAttribute(name) as InterleavedBufferAttribute).data.array as Float32Array
  }

  /** Dibuja el cuerpo `i` con la matriz `m`; `skins`, una por cada superficie que usa. */
  set(i: number, m: Matrix4, skins: readonly Skin[]) {
    const solid = this.solids[i]!
    const { vertex, edge } = this.from[i]!
    const e = m.elements
    const { cos, sin } = this
    const position = this.position.array as Float32Array
    const color = this.color.array as Float32Array
    const p = solid.positions
    const q = solid.normals
    for (let k = 0, at = vertex * 3; k < p.length; k += 3, at += 3) {
      const x = p[k]!
      const y = p[k + 1]!
      const z = p[k + 2]!
      position[at] = e[0]! * x + e[4]! * y + e[8]! * z + e[12]!
      position[at + 1] = e[1]! * x + e[5]! * y + e[9]! * z + e[13]!
      position[at + 2] = e[2]! * x + e[6]! * y + e[10]! * z + e[14]!
      const a = q[k]!
      const b = q[k + 1]!
      const c = q[k + 2]!
      const nx = e[0]! * a + e[4]! * b + e[8]! * c
      const ny = e[1]! * a + e[5]! * b + e[9]! * c
      const nz = e[2]! * a + e[6]! * b + e[10]! * c
      const size = nx * nx + ny * ny + nz * nz || 1
      const wx = nx * cos + nz * sin
      const up = (ny * ny) / size
      const side = (wx * wx) / size
      const front = 1 - up - side
      const skin = skins[solid.skins[k / 3]!] ?? skins[0]!
      // Lo que mira hacia abajo no recibe luz: va como el frente.
      const top = ny > 0 ? skin.top : skin.front
      color[at] = top.r * up + skin.side.r * side + skin.front.r * front
      color[at + 1] = top.g * up + skin.side.g * side + skin.front.g * front
      color[at + 2] = top.b * up + skin.side.b * side + skin.front.b * front
    }

    const segment = this.segments('instanceStart')
    const tone = this.segments('instanceColorStart')
    const paint = (at: number, c: Color) => {
      tone[at] = tone[at + 3] = c.r
      tone[at + 1] = tone[at + 4] = c.g
      tone[at + 2] = tone[at + 5] = c.b
    }
    const g = solid.edges
    let at = edge * 6
    for (let k = 0; k < g.length; k += 6, at += 6) {
      for (const o of [0, 3]) {
        const x = g[k + o]!
        const y = g[k + o + 1]!
        const z = g[k + o + 2]!
        segment[at + o] = e[0]! * x + e[4]! * y + e[8]! * z + e[12]!
        segment[at + o + 1] = e[1]! * x + e[5]! * y + e[9]! * z + e[13]!
        segment[at + o + 2] = e[2]! * x + e[6]! * y + e[10]! * z + e[14]!
      }
      paint(at, (skins[solid.edgeSkins[k / 6]!] ?? skins[0]!).line)
    }
    for (const round of solid.rounds) {
      A.copy(round.a).applyMatrix4(m)
      B.copy(round.b).applyMatrix4(m)
      U.copy(B).sub(A).cross(this.view)
      // De punta no hay silueta: el aro ya es el borde.
      const seen = U.length() > 1e-4
      const scale = Math.hypot(e[4]!, e[5]!, e[6]!)
      U.normalize().multiplyScalar(seen ? round.r * scale : 0)
      for (const s of [1, -1]) {
        const start = seen ? A : ORIGIN
        const end = seen ? B : ORIGIN
        segment[at] = start.x + U.x * s
        segment[at + 1] = start.y + U.y * s
        segment[at + 2] = start.z + U.z * s
        segment[at + 3] = end.x + U.x * s
        segment[at + 4] = end.y + U.y * s
        segment[at + 5] = end.z + U.z * s
        paint(at, (skins[round.skin] ?? skins[0]!).line)
        at += 6
      }
    }
  }

  end() {
    this.position.needsUpdate = true
    this.color.needsUpdate = true
    for (const name of ['instanceStart', 'instanceColorStart'] as const) {
      ;(this.lines.geometry.getAttribute(name) as InterleavedBufferAttribute).data.needsUpdate = true
    }
  }
}

const UP = new Vector3(0, 1, 0)
const A = new Vector3()
const B = new Vector3()
const U = new Vector3()
