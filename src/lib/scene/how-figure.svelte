<script lang="ts">
  import { untrack } from 'svelte'
  import { T, useTask, useThrelte } from '@threlte/core'
  import { useEngine } from 'essentia-core'
  import { Glass } from 'essentia-crystal'
  import {
    Color,
    CustomBlending,
    Group,
    Mesh,
    OneFactor,
    OneMinusSrcAlphaFactor,
    OrthographicCamera,
    PlaneGeometry,
    Scene,
    ShaderMaterial,
    SRGBColorSpace,
    Vector2,
    Vector3,
    WebGLRenderTarget,
  } from 'three'
  import { CAMERA_DIR, Kit } from './figures/kit.js'
  import { REST_TIME, type BuildFigure } from './figures/pieces.js'
  import type { HowState, HowWorkLook } from './how-work-look.js'

  /**
   * La figura de «Cómo trabajamos» (DESIGN.md §4): una sola para las cuatro
   * etapas, que sigue al scroll. Se dibuja en su propio target, con
   * profundidad (las líneas de atrás quedan tapadas), y entra a la escena como
   * un quad transparente: se funde con `opacity` y los vidrios la refractan
   * como al resto del contenido.
   *
   * Se redibuja cuando el scroll la mueve, y con el reloj solo en las etapas
   * en las que algo se mueve solo (`alive`). El target se libera cuando la
   * escena no se ve: a pantalla completa y con MSAA pesa más de 100 MB.
   *
   * La lupa es un `<Glass>` de verdad, a z 1 como los demás vidrios del
   * contenido (mismo nivel de captura).
   */
  interface Props {
    /** La figura y cómo se dibuja (se leen al montar: para cambiarlos, se vuelve a montar). */
    build: BuildFigure
    look: HowWorkLook
    /** El color de la pieza que es el problema (el de un cliente). @default `brandDeep` */
    accent?: string
    compact: boolean
    /** Marco, en px CSS. */
    width: number
    height: number
    /** Centro del marco. */
    x: number
    y: number
    z?: number
    /** Dónde va el recorrido. */
    progress: HowState
    opacity?: number
    /** La escena está en pantalla: si no, no se dibuja y libera el target. */
    active: boolean
    /** El movimiento continuo está permitido. Si no, el reloj queda quieto. */
    motion: boolean
  }

  let { build, look, accent, compact, width, height, x, y, z = 0, progress, opacity = 1, active, motion }: Props = $props()

  /** Franja del borde del marco en la que la figura se desvanece, en px CSS. */
  const EDGE_FADE = 40

  const engine = useEngine()
  const { renderer, invalidate } = useThrelte()

  const kit = untrack(() => new Kit({ ink: look.ink, stroke: look.stroke, solid: true, accent }))
  const figure = untrack(() => build(kit, look, compact))
  const scene = new Scene()
  const pivot = new Group()
  pivot.add(figure.root)
  scene.add(pivot)

  const camera = new OrthographicCamera(-1, 1, 1, -1, -3000, 3000)
  const target = new Vector3()
  camera.position.copy(CAMERA_DIR).multiplyScalar(1200)
  camera.lookAt(target)

  // sRGB de 8 bits: la mitad de memoria que en media precisión, sin escalonar los grises claros. MSAA para los trazos.
  const targetRT = new WebGLRenderTarget(1, 1, { samples: 4 })
  targetRT.texture.colorSpace = SRGBColorSpace
  targetRT.texture.generateMipmaps = false

  // Al leerlo vuelve a lineal: el shader lo pasa a sRGB (el espacio en que el
  // canvas mezcla) y lo funde con `opacity`.
  const material = new ShaderMaterial({
    uniforms: { map: { value: targetRT.texture }, opacity: { value: 0 }, size: { value: new Vector2(1, 1) } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D map;
      uniform float opacity;
      uniform vec2 size;
      varying vec2 vUv;
      void main() {
        vec4 c = texture2D(map, vUv);
        vec3 rgb = c.a > 0.0 ? min(c.rgb / c.a, 1.0) : vec3(0.0);
        rgb = mix(rgb * 12.92, pow(rgb, vec3(1.0 / 2.4)) * 1.055 - 0.055, step(0.0031308, rgb));
        // Nada se corta en el borde del marco: lo que llega se desvanece en ${EDGE_FADE} px.
        vec2 p = vUv * size;
        float edge = min(min(p.x, size.x - p.x), min(p.y, size.y - p.y));
        float mask = smoothstep(0.0, ${EDGE_FADE.toFixed(1)}, edge);
        gl_FragColor = vec4(rgb * c.a, c.a) * opacity * mask;
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
    blendSrcAlpha: OneFactor,
    blendDstAlpha: OneMinusSrcAlphaFactor,
  })
  const quad = new Mesh(new PlaneGeometry(1, 1), material)

  // ── Reloj y dibujo ─────────────────────────────────────────────
  let time: number = REST_TIME
  let dirty = $state(true)
  /** La lente en pantalla: su centro respecto del centro del marco (y hacia arriba), su diámetro y cuánto se ve. */
  let lens = $state.raw({ x: 0, y: 0, size: 0, amount: 0 })

  /** Escala a la que el marco de diseño entra en el de la escena, con lugar para el desvanecido. */
  const fit = $derived(Math.max(0.1, Math.min(width / figure.frame.width, (height - EDGE_FADE) / figure.frame.height)))

  const clearColor = new Color()
  const projected = new Vector3()

  function draw() {
    figure.update(progress, motion ? time : REST_TIME)
    const view = figure.view(progress)
    const zoom = fit * view.zoom * (1 - 0.1 * progress.head)
    camera.zoom = zoom
    camera.position.copy(target.set(0, view.y, 0)).addScaledVector(CAMERA_DIR, 1200)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    scene.updateMatrixWorld()

    const previous = renderer.getRenderTarget()
    const previousAlpha = renderer.getClearAlpha()
    const previousAutoClear = renderer.autoClear
    renderer.getClearColor(clearColor)
    renderer.setClearColor(clearColor, 0)
    renderer.autoClear = true
    renderer.setRenderTarget(targetRT)
    renderer.render(scene, camera)
    renderer.setRenderTarget(previous)
    renderer.setClearColor(clearColor, previousAlpha)
    renderer.autoClear = previousAutoClear

    if (figure.lens) {
      projected.copy(figure.lens.center)
      figure.root.localToWorld(projected).project(camera)
      const { radius, amount } = figure.lens
      lens = { x: (projected.x * width) / 2, y: (projected.y * height) / 2, size: radius * 2 * amount * zoom, amount }
    }
  }

  const shown = $derived(active && opacity > 0)
  const playing = $derived(motion && figure.alive(progress))

  // Corre mientras algo se mueve solo, o una vez cuando algo cambió (el scroll, el tamaño).
  useTask(
    (delta) => {
      // Tope holgado: al volver de otra pestaña no salta segundos de golpe.
      if (playing) time += Math.min(delta, 0.5)
      draw()
      dirty = false
    },
    { running: () => shown && (playing || dirty) },
  )

  $effect(() => {
    const dpr = engine.viewport.dpr
    targetRT.setSize(Math.max(1, Math.round(width * dpr)), Math.max(1, Math.round(height * dpr)))
    camera.left = -width / 2
    camera.right = width / 2
    camera.top = height / 2
    camera.bottom = -height / 2
    kit.setResolution(width, height)
    material.uniforms.size!.value.set(width, height)
    dirty = true
    invalidate()
  })

  $effect(() => {
    void progress
    void motion
    dirty = true
    invalidate()
  })

  $effect(() => {
    material.uniforms.opacity!.value = opacity
    quad.visible = shown
    // Fuera de pantalla, la GPU recupera su memoria: three lo vuelve a crear al dibujar.
    if (!active) targetRT.dispose()
    else dirty = true
    invalidate()
  })

  $effect(() => () => {
    targetRT.dispose()
    material.dispose()
    quad.geometry.dispose()
    figure.root.traverse((o) => (o as Mesh).geometry?.dispose())
    kit.dispose()
  })
</script>

<T is={quad} position.x={x} position.y={y} position.z={z} scale.x={width} scale.y={height} />

{#if shown && lens.amount > 0.01}
  <!-- Al irse, la lente se achica y su refracción baja hasta 0. Sin dispersión: sobre la pieza oscura pintaría un borde de color. -->
  <Glass
    preset="lens"
    width={lens.size}
    height={lens.size}
    radius={lens.size / 2}
    magnify={1 + (look.magnify - 1) * lens.amount}
    refraction={lens.amount * opacity}
    dispersion={0}
    saturation={0}
    specular={0.28 * lens.amount}
    rim={0.05 * lens.amount}
    shadowOpacity={0}
    x={x + lens.x}
    y={y + lens.y}
    z={1}
  />
{/if}
