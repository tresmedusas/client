<script lang="ts">
  import { T, useTask, useThrelte } from '@threlte/core'
  import { useEngine } from 'essentia-core'
  import { Rect, TextNode } from 'essentia-primitives'
  import { untrack } from 'svelte'
  import { Color, LinearFilter, Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, SRGBColorSpace, Texture, TextureLoader, Vector2, Vector3, WebGLRenderTarget } from 'three'
  import { initials, type Person } from '$lib/content.js'
  import type { ViewportRect } from '$lib/founder-open.js'
  import { FONT, PALETTE } from '$lib/tokens.js'
  import fragmentShader from './founder-card.frag.glsl'
  import vertexShader from './founder-card.vert.glsl'

  /**
   * Card de un fundador: oscura, con un tilt 3D hacia el puntero. La foto va
   * a sangre y el contenido, centrado
   * (DESIGN.md §6): «Fundador» arriba y el nombre y la profesión al pie. Un
   * clic en la card abre su modal.
   *
   * El texto se dibuja una vez en una textura (`content`) y la card entera es
   * un solo quad: así se inclina con perspectiva sin que sus partes se
   * reordenen ni crucen los niveles de captura de los vidrios.
   */
  interface Props {
    person: Person
    /** Centro de la card, en el espacio de la sección. */
    x: number
    y: number
    width: number
    height: number
    compact: boolean
    /** Tiene el foco del teclado (el link del nombre en la capa semántica). */
    focused: boolean
    /** Opacidad de la card entera, con su sombra (la entrada de la escena). @default 1 */
    opacity?: number
    /** Abre el modal, desde donde está la card en la ventana. */
    onopen: (id: string, from: ViewportRect | null) => void
  }

  let { person, x, y, width, height, compact, focused, opacity = 1, onopen }: Props = $props()

  /** Margen del quad alrededor de la card, para la sombra y el anillo de foco. */
  const MARGIN = 28
  const RADIUS = 20
  /** Borde interior del contenido: el pie y el ancho máximo del texto. */
  const INSET = 23
  /** Inclinación máxima, en radianes (~11°). */
  const MAX_TILT = 0.2
  const PERSPECTIVE = 900

  const { renderer, camera, invalidate } = useThrelte()
  const engine = useEngine()
  const dpr = $derived(engine.viewport.dpr)

  /** Gris sobre la card: el blanco de la marca hacia la superficie oscura. */
  const dim = (k: number) => `#${new Color(PALETTE.white).lerp(new Color(PALETTE.brandDeep), k).getHexString()}`

  // ── Contenido: texto dibujado en una textura ──────────────────
  const contentScene = new Scene()
  const contentCamera = new OrthographicCamera(0, 1, 0, -1, -10, 10)
  const target = new WebGLRenderTarget(1, 1, { depthBuffer: false })
  target.texture.generateMipmaps = false
  target.texture.minFilter = LinearFilter

  const nodes = untrack(() => {
    const center = { anchorX: 0.5, alignment: 'center', anchorY: 1 } as const
    return {
      label: new TextNode({ text: person.label, fontSize: 18, color: PALETTE.white, font: FONT.bold, letterSpacing: -0.2, anchorX: 0.5, anchorY: 0.5, dpr }),
      initials: new TextNode({ text: initials(person.name), fontSize: 30, color: PALETTE.white, font: FONT.bold, letterSpacing: 1, anchorX: 0.5, anchorY: 0.5, dpr }),
      name: new TextNode({ text: person.name, fontSize: 26, color: PALETTE.white, font: FONT.regular, lineHeight: 1.15, letterSpacing: -0.3, ...center, dpr }),
      role: new TextNode({ text: person.role, fontSize: 13, color: dim(0.4), font: FONT.regular, lineHeight: 1.35, ...center, dpr }),
    }
  })
  const all = Object.values(nodes)
  for (const node of all) contentScene.add(node.root)
  // Con foto, las iniciales no se dibujan.
  nodes.initials.root.visible = untrack(() => !person.photo)

  const rect: [number, number, number, number] = [0, 0, 0, 0]
  const heightOf = (node: TextNode) => (node.localRect(rect), rect[3] - rect[1])

  /** Ubica el texto (con los altos ya medidos) y lo dibuja en la textura. */
  function paint() {
    if (width <= 0 || height <= 0) return
    const roleBottom = -(height - INSET)
    const nameBottom = roleBottom + heightOf(nodes.role) + 6
    nodes.initials.setFontSize(Math.round(width * 0.28))

    nodes.label.setPosition(width / 2, -30, 0)
    nodes.initials.setPosition(width / 2, -height / 2, 0)
    nodes.name.setPosition(width / 2, nameBottom, 0)
    nodes.role.setPosition(width / 2, roleBottom, 0)

    const previous = renderer.getRenderTarget()
    const clearColor = renderer.getClearColor(new Color())
    const clearAlpha = renderer.getClearAlpha()
    renderer.setRenderTarget(target)
    renderer.setClearColor(clearColor, 0)
    renderer.clear()
    renderer.render(contentScene, contentCamera)
    renderer.setRenderTarget(previous)
    renderer.setClearColor(clearColor, clearAlpha)
    invalidate()
  }

  // Troika maqueta en un worker: cada texto avisa cuando está listo y se
  // vuelve a dibujar todo en el próximo frame (una vez aunque avisen varios).
  let queued = false
  function schedule() {
    if (queued) return
    queued = true
    requestAnimationFrame(() => {
      queued = false
      paint()
    })
  }
  const offs = all.map((node) => node.onSync(schedule))

  $effect(() => {
    target.setSize(Math.round(width * dpr), Math.round(height * dpr))
    contentCamera.right = width
    contentCamera.bottom = -height
    contentCamera.updateProjectionMatrix()
    for (const node of all) node.setDpr(dpr)
    nodes.name.setMaxWidth(width - INSET * 2)
    nodes.role.setMaxWidth(width - INSET * 2)
    nodes.name.setFontSize(compact ? 24 : 26)
    untrack(schedule)
  })

  // ── La card ───────────────────────────────────────────────────
  const geometry = new PlaneGeometry(1, 1)
  const uniforms = {
    u_quad: { value: new Vector2() },
    u_card: { value: new Vector2() },
    u_radius: { value: RADIUS },
    u_tilt: { value: new Vector2() },
    u_scale: { value: 1 },
    u_perspective: { value: PERSPECTIVE },
    u_base: { value: new Color(PALETTE.ink) },
    u_light: { value: new Color(PALETTE.white) },
    u_ink: { value: new Color(PALETTE.ink) },
    u_hover: { value: 0 },
    u_focus: { value: 0 },
    u_content: { value: target.texture as Texture },
    u_photo: { value: null as Texture | null },
    u_photoAspect: { value: 1 },
    u_hasPhoto: { value: 0 },
    /** La foto queda al 70 % de su brillo para que el texto se lea. */
    u_dim: { value: 0.3 },
    u_opacity: { value: 1 },
  }
  const material = new ShaderMaterial({ vertexShader, fragmentShader, uniforms, transparent: true, depthWrite: false })

  // La foto: hasta que carga, la superficie lisa.
  $effect(() => {
    const src = person.photo
    if (!src) return
    let alive = true
    const texture = new TextureLoader().load(src, () => {
      if (!alive) return
      uniforms.u_photo.value = texture
      uniforms.u_photoAspect.value = texture.image.width / texture.image.height
      uniforms.u_hasPhoto.value = 1
      invalidate()
    })
    texture.colorSpace = SRGBColorSpace
    return () => {
      alive = false
      uniforms.u_hasPhoto.value = 0
      texture.dispose()
    }
  })

  $effect(() => {
    uniforms.u_quad.value.set(width + MARGIN * 2, height + MARGIN * 2)
    uniforms.u_card.value.set(width, height)
    uniforms.u_focus.value = focused ? 1 : 0
    invalidate()
  })

  // Aparte: cambia en cada frame de la entrada.
  $effect(() => {
    uniforms.u_opacity.value = opacity
    invalidate()
  })

  // ── Puntero: tilt y hover, con un resorte suave ──────────────
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let hovering = $state(false)
  const aim = { u: 0.5, v: 0.5 }
  const now = { u: 0.5, v: 0.5, hover: 0 }
  let settling = $state(false)

  function point(uv: Vector2 | undefined) {
    if (!uv) return
    aim.u = uv.x
    aim.v = uv.y
    settling = true
  }

  useTask(
    (delta) => {
      const k = 1 - Math.exp(-delta * 9)
      const goal = hovering ? 1 : 0
      const u = hovering ? aim.u : 0.5
      const v = hovering ? aim.v : 0.5
      now.u += (u - now.u) * k
      now.v += (v - now.v) * k
      now.hover += (goal - now.hover) * k
      const tilt = reduced ? 0 : MAX_TILT * now.hover
      uniforms.u_tilt.value.set(-(now.v - 0.5) * 2 * tilt, (now.u - 0.5) * 2 * tilt)
      uniforms.u_scale.value = 1 + (reduced ? 0 : 0.025 * now.hover)
      uniforms.u_hover.value = now.hover
      if (Math.abs(u - now.u) + Math.abs(v - now.v) + Math.abs(goal - now.hover) < 0.002) settling = false
    },
    { running: () => settling },
  )

  // ── Dónde está la card en la ventana, para que el modal se abra desde ella ──
  let mesh = $state<Mesh>()
  const corner = new Vector3()

  function viewportRect(): ViewportRect | null {
    if (!mesh) return null
    const canvas = renderer.domElement.getBoundingClientRect()
    mesh.updateWorldMatrix(true, false)
    const toViewport = (cx: number, cy: number) => {
      corner.set(cx, cy, 0)
      mesh!.localToWorld(corner).project(camera.current)
      return { x: canvas.left + ((corner.x + 1) / 2) * canvas.width, y: canvas.top + ((1 - corner.y) / 2) * canvas.height }
    }
    const a = toViewport(-width / 2, height / 2)
    const b = toViewport(width / 2, -height / 2)
    return { left: a.x, top: a.y, width: b.x - a.x, height: b.y - a.y }
  }

  $effect(() => () => {
    for (const off of offs) off()
    for (const node of all) node.destroy()
    target.dispose()
    geometry.dispose()
    material.dispose()
  })
</script>

<!-- El quad: centrado en la card, con el margen de la sombra alrededor. -->
<T.Mesh bind:ref={mesh} position.x={x} position.y={y} position.z={0} frustumCulled={false}>
  <T is={geometry} />
  <T is={material} />
</T.Mesh>

<!--
  Zona del puntero: el rectángulo de la card sin inclinar (el raycast no
  entiende la perspectiva del shader). Invisible, por detrás.
-->
<Rect
  width={width}
  height={height}
  radius={RADIUS}
  opacity={0}
  x={x}
  y={y}
  z={-0.01}
  cursor="pointer"
  onpointerenter={(e) => {
    hovering = true
    point(e.uv)
  }}
  onpointermove={(e) => point(e.uv)}
  onpointerleave={() => {
    hovering = false
    settling = true
  }}
  onclick={(e) => {
    // Un arrastre del deck que termina sobre la card no la abre.
    if (e.delta > 6) return
    onopen(person.id, viewportRect())
  }}
/>
