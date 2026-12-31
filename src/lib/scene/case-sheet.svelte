<script lang="ts">
  import { T, useThrelte } from '@threlte/core'
  import { UNIT_QUAD } from 'essentia-primitives'
  import { Color, ShaderMaterial, Vector2 } from 'three'
  import { FIGURE, PALETTE } from '$lib/tokens.js'
  import { CASE_BODY_LOOK } from './case-body.js'
  import fragmentShader from './case-sheet.frag.glsl'
  import vertexShader from './quad.vert.glsl'

  /** Una hoja del proceso de un caso, centrada en el origen de su grupo: papel, borde y sombra en un solo dibujo. */
  interface Props {
    width: number
    height: number
    /** Cuánto se despega del papel (0 a 1): su sombra. */
    lift: number
    opacity: number
  }

  let { width, height, lift, opacity }: Props = $props()

  const { invalidate } = useThrelte()

  /** Lo que ocupa la sombra más grande alrededor de la hoja (px). */
  const MARGIN = 48

  /** El borde: la tinta sobre el papel, mezcladas en sRGB como las demás líneas de la escena (en lineal queda más claro). */
  const edge = new Color(PALETTE.paper)
    .convertLinearToSRGB()
    .lerp(new Color(PALETTE.ink).convertLinearToSRGB(), CASE_BODY_LOOK.lineOpacity)
    .convertSRGBToLinear()

  const uniforms = {
    u_size: { value: new Vector2(1, 1) },
    u_margin: { value: MARGIN },
    u_radius: { value: FIGURE.radius },
    u_lift: { value: 0 },
    u_opacity: { value: 1 },
    u_paper: { value: new Color(PALETTE.paper) },
    u_ink: { value: new Color(PALETTE.ink) },
    u_edge: { value: edge },
  }
  const material = new ShaderMaterial({ vertexShader, fragmentShader, uniforms, transparent: true, depthWrite: false })

  $effect(() => {
    uniforms.u_size.value.set(width, height)
    uniforms.u_lift.value = lift
    uniforms.u_opacity.value = opacity
    invalidate()
  })

  $effect(() => () => material.dispose())
</script>

<T.Mesh scale.x={width + MARGIN * 2} scale.y={height + MARGIN * 2} visible={opacity > 0.001}>
  <T is={UNIT_QUAD} dispose={false} />
  <T is={material} />
</T.Mesh>
