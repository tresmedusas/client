/**
 * Figuras de muchas piezas en dos llamadas de dibujo: una malla con todas las
 * caras y una con todos los trazos. Las geometrías se suben una sola vez y cada
 * vértice sabe de qué pieza es: lo que cambia por frame es una matriz por
 * pieza, así que moverlas casi no cuesta, tampoco en un teléfono.
 *
 * El color de cada parte va en los vértices, y la sombra sale de hacia dónde
 * mira cada cara en el mundo (arriba es luz, +x los lados, +z el frente, como
 * en el kit): una tabla que se da vuelta en el aire cambia de tono mientras
 * gira.
 */
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  EdgesGeometry,
  Float32BufferAttribute,
  Group,
  InstancedBufferAttribute,
  Mesh,
  Object3D,
  Vector2,
  type MeshBasicMaterial,
  type Vector3,
} from 'three'
import type { LineMaterial } from 'three/addons/lines/LineMaterial.js'
import { PALETTE } from '$lib/tokens.js'
import type { HowWorkLook } from '../../how-work-look.js'
import type { Kit } from '../kit.js'

/** Con qué se pinta una parte: arriba, de costado, de frente y sus bordes. */
export interface Paint {
  top: Color
  side: Color
  front: Color
  line: Color
}

export class Studio {
  readonly paper: Paint
  /** Papel casi sin sombra, para lo grande que no tiene que pesar (una pared). */
  readonly pale: Paint
  /** El color del cliente. */
  readonly accent: Paint
  /** Lo casi negro. */
  readonly dark: Paint

  /** `yaw` es cuánto está girada la figura respecto de los ejes: la luz gira con ella (rad). */
  constructor(
    readonly kit: Kit,
    look: HowWorkLook,
    readonly yaw = 0,
  ) {
    const line = kit.normal.color
    const { top, side, front, line: edge } = kit.accentBox
    const color = (m: unknown) => (m as MeshBasicMaterial).color
    this.paper = { top: kit.top.color, side: kit.side.color, front: kit.front.color, line }
    this.pale = { top: kit.top.color, side: kit.mix(0.03 * look.ink), front: kit.mix(0.028 * look.ink), line }
    this.accent = { top: color(top), side: color(side), front: color(front), line: edge!.color }
    this.dark = { top: kit.mix(0.93), side: kit.mix(0.985), front: kit.mix(1), line: kit.mix(0.7) }
  }

  /** El color del cliente mezclado con papel: `a` = 1 es el color entero. */
  wash(a: number): Paint {
    const over = (color: Color, k = a) => new Color(PALETTE.paper).lerp(color, k)
    const { top, side, front, line } = this.accent
    return { top: over(top), side: over(side), front: over(front), line: over(line, Math.min(1, a + 0.35)) }
  }

  part(): Part {
    return new Part()
  }
}

/** Una pieza en construcción: se le suman partes, y un `Rig` la dibuja. */
export class Part {
  readonly position: number[] = []
  readonly normal: number[] = []
  readonly color: number[] = []
  readonly side: number[] = []
  readonly front: number[] = []
  readonly stroke: number[] = []
  readonly ink: number[] = []

  /** Suma una geometría (y la libera). `edges` es el ángulo desde el que un borde lleva trazo, en grados. */
  solid(geometry: BufferGeometry, paint: Paint, edges: number | false = 20): this {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry
    const p = flat.getAttribute('position')
    const n = flat.getAttribute('normal')
    for (let i = 0; i < p.count; i++) {
      this.position.push(p.getX(i), p.getY(i), p.getZ(i))
      this.normal.push(n.getX(i), n.getY(i), n.getZ(i))
      this.color.push(paint.top.r, paint.top.g, paint.top.b)
      this.side.push(paint.side.r, paint.side.g, paint.side.b)
      this.front.push(paint.front.r, paint.front.g, paint.front.b)
    }
    if (edges !== false) {
      const e = new EdgesGeometry(geometry, edges)
      this.segments([...e.getAttribute('position').array], paint.line)
      e.dispose()
    }
    if (flat !== geometry) flat.dispose()
    geometry.dispose()
    return this
  }

  box(w: number, h: number, d: number, x: number, y: number, z: number, paint: Paint): this {
    return this.solid(new BoxGeometry(w, h, d).translate(x, y, z), paint)
  }

  segments(flat: readonly number[], color: Color): this {
    for (let i = 0; i < flat.length; i += 3) {
      this.stroke.push(flat[i]!, flat[i + 1]!, flat[i + 2]!)
      this.ink.push(color.r, color.g, color.b)
    }
    return this
  }

  path(points: readonly Vector3[], color: Color): this {
    const flat: number[] = []
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1]!, points[i]!]
      flat.push(a.x, a.y, a.z, b.x, b.y, b.z)
    }
    return this.segments(flat, color)
  }
}

/** Una pieza puesta en su lugar. Se mueve como cualquier objeto; con `visible` en falso no se dibuja. */
export class Slot extends Object3D {
  /** Qué parte se ve, de 0 a 1: los trazos en el orden en que se sumaron y, si es una impresión, las caras de izquierda a derecha. */
  shown = 1
}

interface SlotOptions {
  /** Es una impresión: sus caras aparecen de izquierda a derecha con `shown`. @default false */
  sweep?: boolean
  /** Grosor de sus trazos respecto del normal. @default 1 */
  width?: number
  /** Sus trazos van aparte, en `fading`, y se pueden desvanecer. @default false */
  fades?: boolean
}

/** Las matrices de todas las piezas, seguidas. El lugar 3 de cada una (siempre 0 en una matriz de movimiento) lleva `shown`. */
const LOCATE = /* glsl */ `
  uniform mat4 poses[SLOTS];
  mat4 poseOf(float slot, out float shown) {
    mat4 pose = poses[int(slot + 0.5)];
    shown = pose[0][3];
    pose[0][3] = 0.0;
    return pose;
  }
`

/** Las piezas de una figura. Se suman con `add`, `close` las sube y `commit` lleva sus lugares a la GPU. */
export class Rig {
  readonly root = new Group()
  /** Los trazos que se desvanecen: su material. */
  readonly fading: LineMaterial
  private readonly slots: { slot: Slot; part: Part; options: SlotOptions }[] = []
  private readonly poses = { value: new Float32Array(0) }

  constructor(private readonly studio: Studio) {
    this.fading = this.pen()
    this.fading.transparent = true
  }

  add(part: Part, options: SlotOptions = {}): Slot {
    const slot = new Slot()
    this.slots.push({ slot, part, options })
    return slot
  }

  close() {
    this.poses.value = new Float32Array(this.slots.length * 16)
    this.root.userData.slots = this.slots.map(({ slot }) => slot)
    const mesh = this.mesh()
    // Los lugares los pone el shader: el volumen que calcula three no sirve para descartar nada.
    mesh.frustumCulled = false
    this.root.add(mesh)
    for (const fades of [false, true]) {
      const own = this.slots.filter(({ part, options }) => part.stroke.length > 0 && !!options.fades === fades)
      if (own.length === 0) continue
      const lines = this.studio.kit.segments(own.flatMap(({ part }) => part.stroke), fades ? this.fading : this.pen())
      lines.geometry.setColors(own.flatMap(({ part }) => part.ink))
      const tag: number[] = []
      for (const { part, slot, options } of own) {
        const count = part.stroke.length / 6
        const at = this.slots.findIndex((s) => s.slot === slot)
        for (let i = 0; i < count; i++) tag.push(at, (i + 0.5) / count, options.width ?? 1)
      }
      lines.geometry.setAttribute('tag', new InstancedBufferAttribute(new Float32Array(tag), 3))
      lines.frustumCulled = false
      this.root.add(lines)
    }
  }

  commit() {
    this.slots.forEach(({ slot }, i) => {
      slot.updateMatrix()
      this.poses.value.set(slot.matrix.elements, i * 16)
      this.poses.value[i * 16 + 3] = slot.visible ? slot.shown : -1
    })
  }

  private mesh(): Mesh {
    const all = this.slots.map(({ part }) => part)
    const g = new BufferGeometry()
    const attribute = (name: string, of: (part: Part) => number[]) => g.setAttribute(name, new Float32BufferAttribute(all.flatMap(of), 3))
    attribute('position', (p) => p.position)
    attribute('normal', (p) => p.normal)
    attribute('color', (p) => p.color)
    attribute('sideColor', (p) => p.side)
    attribute('frontColor', (p) => p.front)
    const tag: number[] = []
    this.slots.forEach(({ part, options }, at) => {
      const count = part.position.length / 9
      const turns = options.sweep ? sweepOrder(part.position) : null
      for (let i = 0; i < count; i++) for (let v = 0; v < 3; v++) tag.push(at, turns ? (turns[i]! + 0.5) / count : 0)
    })
    g.setAttribute('tag', new Float32BufferAttribute(tag, 2))
    return new Mesh(g, this.shaded())
  }

  /** Un trazo que toma el color de sus vértices y el lugar de su pieza. */
  private pen(): LineMaterial {
    const { kit } = this.studio
    const m = kit.line(kit.normal.linewidth, new Color(PALETTE.white))
    m.vertexColors = true
    m.onBeforeCompile = (shader) => {
      shader.uniforms.poses = this.poses
      shader.vertexShader = shader.vertexShader
        .replace('attribute vec3 instanceStart;', `attribute vec3 instanceStart;\nattribute vec3 tag;\n${this.locate()}`)
        .replace('vec4 start = modelViewMatrix * vec4( instanceStart, 1.0 );', 'float shown;\nmat4 place = modelViewMatrix * poseOf(tag.x, shown);\nvec4 start = place * vec4( instanceStart, 1.0 );')
        .replace('vec4 end = modelViewMatrix * vec4( instanceEnd, 1.0 );', 'vec4 end = place * vec4( instanceEnd, 1.0 );')
        .replace('offset *= linewidth;', 'offset *= linewidth * tag.z;')
        .replace('gl_Position = clip;', 'gl_Position = tag.y > shown ? vec4(2.0, 2.0, 2.0, 1.0) : clip;')
    }
    m.customProgramCacheKey = () => `case-pen-${this.slots.length}`
    return m
  }

  private locate() {
    return LOCATE.replace('SLOTS', String(this.slots.length))
  }

  private shaded(): MeshBasicMaterial {
    const { kit, yaw } = this.studio
    const m = kit.face(new Color(PALETTE.white))
    m.vertexColors = true
    const axis = { value: new Vector2(Math.cos(yaw), Math.sin(yaw)) }
    m.onBeforeCompile = (shader) => {
      shader.uniforms.shadeAxis = axis
      shader.uniforms.poses = this.poses
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
          attribute vec2 tag;
          attribute vec3 sideColor;
          attribute vec3 frontColor;
          varying vec3 vSide;
          varying vec3 vFront;
          varying vec3 vFacing;
          ${this.locate()}`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float shown;
          mat4 pose = poseOf(tag.x, shown);
          transformed = (pose * vec4(position, 1.0)).xyz;
          vSide = sideColor;
          vFront = frontColor;
          // Con una escala despareja, la normal se corrige por su cuadrado.
          vec3 size = vec3(dot(pose[0], pose[0]), dot(pose[1], pose[1]), dot(pose[2], pose[2]));
          vFacing = mat3(modelMatrix) * (mat3(pose) * (normal / max(size, 1e-6)));`,
        )
        .replace(
          '#include <project_vertex>',
          `#include <project_vertex>
          if (tag.y > shown) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);`,
        )
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec2 shadeAxis;\nvarying vec3 vSide;\nvarying vec3 vFront;\nvarying vec3 vFacing;')
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          vec3 facing = normalize(vFacing);
          facing.xz = vec2(facing.x * shadeAxis.x - facing.z * shadeAxis.y, facing.x * shadeAxis.y + facing.z * shadeAxis.x);
          vec3 share = facing * facing;
          // Lo que mira hacia abajo queda en sombra, como el frente.
          diffuseColor.rgb = (facing.y > 0.0 ? diffuseColor.rgb : vFront) * share.y + vSide * share.x + vFront * share.z;`,
        )
    }
    m.customProgramCacheKey = () => `case-shaded-${this.slots.length}`
    return m
  }
}

/** En qué turno aparece cada triángulo: de izquierda a derecha. */
function sweepOrder(position: readonly number[]): number[] {
  const x = (i: number) => position[i * 9]! + position[i * 9 + 3]! + position[i * 9 + 6]!
  const turns = new Array<number>(position.length / 9)
  Array.from(turns.keys())
    .sort((a, b) => x(a) - x(b))
    .forEach((i, turn) => (turns[i] = turn))
  return turns
}

/** Un segmento partido en tramos cortos, para trazarlo de a poco con `shown`. */
export function dashes(a: Vector3, b: Vector3, step = 6): number[] {
  const n = Math.max(1, Math.round(a.distanceTo(b) / step))
  const flat: number[] = []
  for (let i = 0; i < n; i++) {
    const p = a.clone().lerp(b, i / n)
    const q = a.clone().lerp(b, (i + 1) / n)
    flat.push(p.x, p.y, p.z, q.x, q.y, q.z)
  }
  return flat
}
