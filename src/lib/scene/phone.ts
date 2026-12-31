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
  return phone && /^\/casos\/(?!.*-(tall|square)\.)/.test(src) ? src.replace(/\.(webp|mp4)$/, '-small.$1') : src
}

/** Proporción (ancho / alto) de los dos archivos de teléfono de cada portada. */
export const PHONE_FILE = { tall: 0.8, square: 1.196 } as const

/**
 * Entre qué proporciones (ancho / alto) queda una previsualización suelta en
 * un teléfono (pedido del usuario, 2026-12-31): toma el alto que deja la
 * ventana, sin pasar de 4:5. Más alargada se ve rara; apaisada, un sitio de
 * escritorio se veía chico y con aire de sobra.
 */
export const PHONE_MEDIA = { tallest: 0.8, widest: 1.25 } as const

/** El tamaño de una previsualización de `width` de ancho con `room` px de alto libres. */
export function phoneMedia(width: number, room: number, widest: number = PHONE_MEDIA.widest): { width: number; height: number } {
  return { width, height: Math.round(Math.min(width / PHONE_MEDIA.tallest, Math.max(width / widest, room))) }
}

/**
 * La portada de la página de un caso, entera: se recorta desde el centro, así
 * que con otra proporción perdería el encabezado del sitio. La vertical, más
 * angosta que la columna si hace falta (hasta el 84 %); con menos alto, la
 * casi cuadrada.
 */
export function phoneHero(width: number, room: number): { width: number; height: number } {
  const tall = Math.min(width, room * PHONE_FILE.tall)
  if (tall >= width * 0.84) return { width: Math.round(tall), height: Math.round(tall / PHONE_FILE.tall) }
  return { width, height: Math.round(Math.max(width / 1.4, Math.min(width / PHONE_FILE.square, room))) }
}

/** La portada de un caso en un teléfono: `-tall` (4:5) o, en un lugar más bajo que ancho, `-square` (6:5). */
export function phoneCover(src: string, aspect: number): string {
  return src.startsWith('/casos/') ? src.replace(/\.(webp|mp4)$/, `-${aspect < 1 ? 'tall' : 'square'}.$1`) : src
}
