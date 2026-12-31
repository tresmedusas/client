<script lang="ts">
  import { T, useThrelte } from '@threlte/core'
  import { UNIT_QUAD } from 'essentia-primitives'
  import { Color, ShaderMaterial, Vector2 } from 'three'
  import { PALETTE } from '$lib/tokens.js'
  import { CASE_BODY_LOOK } from './case-body.js'
  import fragmentShader from './case-tick.frag.glsl'
  import vertexShader from './quad.vert.glsl'

  /** La línea sobre un dato del proceso, que se abre en el centro para su tilde. Un solo dibujo por dato. */
  interface Props {
    width: number
    /** Cuánto se dibujó el tilde (0 a 1). */
    tick: number
    opacity: number
    /** El centro de la línea. */
    x: number
    y: number
    z: number
  }

  let { width, tick, opacity, x, y, z }: Props = $props()

  const { invalidate } = useThrelte()
  const HEIGHT = CASE_BODY_LOOK.process.ruleHeight

  const uniforms = {
    u_size: { value: new Vector2(1, 1) },
    u_line: { value: CASE_BODY_LOOK.lineOpacity },
    u_tick: { value: 0 },
    u_opacity: { value: 1 },
    u_ink: { value: new Color(PALETTE.ink) },
  }
  const material = new ShaderMaterial({ vertexShader, fragmentShader, uniforms, transparent: true, depthWrite: false })

  $effect(() => {
    uniforms.u_size.value.set(width, HEIGHT)
    uniforms.u_tick.value = tick
    uniforms.u_opacity.value = opacity
    invalidate()
  })

  $effect(() => () => material.dispose())
</script>

<T.Mesh position.x={x} position.y={y} position.z={z} scale.x={width} scale.y={HEIGHT} visible={opacity > 0.001}>
  <T is={UNIT_QUAD} dispose={false} />
  <T is={material} />
</T.Mesh>
