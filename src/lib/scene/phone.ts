/**
 * Un teléfono, por el lado corto de la pantalla: girarlo no cambia la
 * respuesta. Ahí la escena se dibuja a menos resolución (`stage.svelte`) y las
 * previsualizaciones se piden en su versión chica.
 */
export function isPhone(): boolean {
  return window.matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600
}

/** Lo mismo en CSS, para el `<source>` de las imágenes de la capa semántica: sin él, un teléfono bajaría las dos versiones. */
export const SMALL_SCREEN = '(pointer: coarse) and (max-width: 599px), (pointer: coarse) and (max-height: 599px)'

/**
 * El archivo de un caso para esta pantalla: en un teléfono, el de 960 px de
 * ancho (`<nombre>-small`), que alcanza para una card de punta a punta y pesa
 * bastante menos. Lo que no es de un caso queda igual.
 */
export function forScreen(src: string, phone = isPhone()): string {
  return phone && src.startsWith('/casos/') ? src.replace(/\.(webp|mp4)$/, '-small.$1') : src
}
