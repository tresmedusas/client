<script lang="ts">
  import { T, useLoader, useThrelte } from '@threlte/core'
  import { UNIT_QUAD } from 'essentia-primitives'
  import { Color, SRGBColorSpace, ShaderMaterial, TextureLoader, Vector2, Vector3, Vector4, type Texture } from 'three'
  import type { CaseCrop } from '$lib/cases.js'
  import vertexShader from './case-plane.vert.glsl'
  import fragmentShader from './case-plane.frag.glsl'
  import { STAGE_LOOK, type PlanePose } from './case-stage.js'
  import { forScreen } from './phone.js'

  /**
   * Una imagen que se mueve en profundidad (`planePose`): un paso de la
   * historia de un caso, o la previsualización del siguiente. Es un quad, sin
   * render target ni captura: la perspectiva la hace el vertex shader.
   */
  interface Props {
    src: string
    /** La parte de la imagen que se ve. @default entera */
    crop?: CaseCrop
    /** La proporción (ancho / alto) de la imagen, si no es la del plano: lo llena y recorta. */
    cover?: number
    /** Qué parte queda al recortar. @default 'top' */
    align?: 'top' | 'center'
    width: number
    height: number
    radius: number
    pose: PlanePose
    /** El color del fondo, en el que se hunde con la distancia. */
    stage: string
    x: number
    y: number
    z: number
  }

  let { src, crop, cover, align = 'top', width, height, radius, pose, stage, x, y, z }: Props = $props()

  const { invalidate } = useThrelte()
  const loader = useLoader(TextureLoader)
  /** Muestras en diagonal: un plano volcado se lee sin volverse borroso. */
  const ANISOTROPY = 8

  const uniforms = {
    u_texture: { value: null as Texture | null },
    u_ready: { value: 0 },
    u_crop: { value: new Vector4(0, 0, 1, 1) },
    u_size: { value: new Vector2(1, 1) },
    u_radius: { value: 0 },
    u_pose: { value: new Vector3() },
    u_camera: { value: STAGE_LOOK.camera },
    u_stage: { value: new Color() },
    u_fog: { value: 0 },
  }
  const material = new ShaderMaterial({ vertexShader, fragmentShader, uniforms, transparent: true, depthWrite: false })

  $effect(() => {
    const file = forScreen(src)
    const store = loader.load(file, {
      transform: (texture) => {
        texture.colorSpace = SRGBColorSpace
        texture.anisotropy = ANISOTROPY
        texture.needsUpdate = true
        return texture
      },
    })
    const unsubscribe = store.subscribe((texture) => {
      uniforms.u_texture.value = texture ?? null
      uniforms.u_ready.value = texture ? 1 : 0
      if (texture) invalidate()
    })
    return () => {
      unsubscribe()
      // Suelta la memoria de la GPU; la imagen queda en el cache y se sube de nuevo si vuelve.
      uniforms.u_texture.value?.dispose()
    }
  })

  $effect(() => {
    uniforms.u_size.value.set(width, height)
    uniforms.u_radius.value = radius
    uniforms.u_pose.value.set(pose.y, pose.z, pose.tilt)
    uniforms.u_fog.value = pose.fog
    uniforms.u_stage.value.set(stage)
    if (crop) uniforms.u_crop.value.set(crop.x / 1600, 1 - (crop.y + crop.height) / 1000, crop.width / 1600, crop.height / 1000)
    else if (cover) {
      const slot = width / height
      const w = Math.min(1, slot / cover)
      const h = Math.min(1, cover / slot)
      uniforms.u_crop.value.set((1 - w) / 2, align === 'top' ? 1 - h : (1 - h) / 2, w, h)
    } else uniforms.u_crop.value.set(0, 0, 1, 1)
    invalidate()
  })

  $effect(() => () => material.dispose())
</script>

<!-- Sin frustum culling: el quad se agranda en el shader y three no lo sabe. -->
<T.Mesh position.x={x} position.y={y} position.z={z} visible={pose.visible} frustumCulled={false}>
  <T is={UNIT_QUAD} dispose={false} />
  <T is={material} />
</T.Mesh>
